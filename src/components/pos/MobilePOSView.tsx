import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Barcode,
  Camera,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  User,
  Receipt,
  Printer,
  ChevronUp,
  X,
  CheckCircle,
  FileText,
  DollarSign,
  Coins,
  ArrowRight,
  PauseCircle,
  Scale,
  Layers,
  Percent,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';
import { getEffectiveProductStock, shouldUseWeightScale } from '../../utils/inventoryHelpers';
import { ProductImage } from '../common/ProductImage';
import { MobilePaymentModal } from './MobilePaymentModal';
import { MobileCustomerSelectModal } from '../customers/MobileCustomerSelectModal';
import { MobileBarcodeScannerModal } from './MobileBarcodeScannerModal';
import { MobileWeightScaleModal } from './MobileWeightScaleModal';
import { MobileOnHoldModal } from './MobileOnHoldModal';

export const MobilePOSView: React.FC = () => {
  const {
    products,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    updateCartItemPriceType,
    updateCartItemDiscount,
    onHoldTickets,
    clearCart,
    cartTotals,
    selectedCustomer,
    config,
    applyTax1,
    applyTax2,
    setTaxMode,
    addQuote,
    isLandscape,
  } = useApp();

  const isSingleCurrency = config.currencyMode === 'single';
  const currencySymbol = isSingleCurrency
    ? config.singleCurrencySymbol || '$'
    : config.currencySymbolUSD || '$';

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState<boolean>(false);
  const [isScannerModalOpen, setIsScannerModalOpen] = useState<boolean>(false);
  const [isOnHoldModalOpen, setIsOnHoldModalOpen] = useState<boolean>(false);
  const [weighProduct, setWeighProduct] = useState<Product | null>(null);
  const [quoteSuccessNotice, setQuoteSuccessNotice] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Category chips list
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['Todos', ...Array.from(set)];
  }, [products]);

  // Filtered products list
  const filteredProducts = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term));
      return matchCat && matchSearch;
    });
  }, [products, searchTerm, selectedCategory]);

  const handleProductTap = (product: Product) => {
    if (shouldUseWeightScale(product)) {
      setWeighProduct(product);
      return;
    }
    addToCart(product, 1);
  };

  const handleCreateQuote = () => {
    if (cart.length === 0) return;
    addQuote({
      customer: selectedCustomer,
      items: cart,
      validDays: 15,
      notes: 'Cotización generada desde punto de venta móvil',
    });
    setQuoteSuccessNotice(true);
    setTimeout(() => setQuoteSuccessNotice(false), 3000);
  };

  // Reusable Ticket / Cart component
  const CartTicketContent = ({ compact = false }: { compact?: boolean }) => (
    <div className="flex flex-col h-full bg-white text-xs">
      {/* Customer selector bar */}
      <div className={`p-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs flex-shrink-0`}>
        <div className="flex items-center gap-1.5 truncate min-w-0">
          <User className="w-3.5 h-3.5 text-[#1e5aa0] flex-shrink-0" />
          <div className="truncate">
            <span className="font-bold text-slate-900 block truncate text-[11px]">{selectedCustomer.name}</span>
            <span className="text-[9px] text-slate-500 font-mono">
              {selectedCustomer.docType}-{selectedCustomer.docNumber}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCustomerModalOpen(true)}
          className="px-2 py-0.5 bg-white hover:bg-slate-100 text-[#1e5aa0] border border-slate-300 rounded text-[10px] font-bold transition flex-shrink-0"
        >
          Cambiar
        </button>
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 bg-slate-100 min-h-0">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
            <ShoppingCart className="w-8 h-8 text-slate-300 mb-1 stroke-1" />
            <span className="font-bold text-xs text-slate-600">Ticket vacío</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Toque los productos a la izquierda para agregarlos</span>
          </div>
        ) : (
          cart.map((item) => {
            const disc = Math.min(100, Math.max(0, item.discountPercent || 0));
            const netUnit = item.priceUSD * (1 - disc / 100);
            const subtotal = item.quantity * netUnit;
            const isPrice2Active = item.selectedPriceType === 'price2' || (item.product.price2USD && item.priceUSD === item.product.price2USD && item.selectedPriceType !== 'price1');
            return (
              <div
                key={item.product.id}
                className="p-2 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">{item.product.name}</span>
                    <div className="flex items-center gap-1 text-[9px] text-slate-400 font-mono">
                      <span>{item.product.code}</span>
                      {item.product.isComposite && (
                        <span className="px-1 rounded bg-purple-100 text-purple-700 font-bold">Combo</span>
                      )}
                      {disc > 0 && (
                        <span className="px-1 rounded bg-amber-100 text-amber-800 font-bold">-{disc}%</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-mono font-black text-xs text-emerald-700">
                      {isSingleCurrency ? `${currencySymbol} ${subtotal.toFixed(2)}` : formatUSD(subtotal)}
                    </div>
                    {!isSingleCurrency && (
                      <div className="text-[9px] font-mono text-amber-800">
                        {formatBS(toBs(subtotal, config.exchangeRate))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Steppers, Price Selection & Item Discount % */}
                <div className="flex items-center justify-between gap-1 flex-wrap pt-1 border-t border-slate-100">
                  {item.product.price2USD && item.product.price2USD > 0 ? (
                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => updateCartItemPriceType(item.product.id, 'price1')}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition ${
                          !isPrice2Active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        P1 (${item.product.priceUSD.toFixed(2)})
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCartItemPriceType(item.product.id, 'price2')}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition ${
                          isPrice2Active
                            ? 'bg-purple-700 text-white border-purple-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.product.price2Name || 'P2'} (${item.product.price2USD.toFixed(2)})
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-[100px]">
                      {isSingleCurrency ? `${currencySymbol} ${item.priceUSD.toFixed(2)}` : formatUSD(item.priceUSD)} c/u
                    </span>
                  )}

                  {/* Per-item discount % */}
                  <div className="flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded px-1 py-0.5" title="Descuento %">
                    <Percent className="w-2.5 h-2.5 text-slate-400" />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={disc || ''}
                      onChange={(e) => updateCartItemDiscount(item.product.id, Number(e.target.value))}
                      placeholder="0"
                      className="w-7 text-[10px] font-mono font-bold text-slate-700 bg-transparent outline-none text-center"
                    />
                  </div>

                  {/* Stepper buttons */}
                  <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
                    <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-300">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity - (shouldUseWeightScale(item.product) ? 0.25 : 1))}
                        className="w-6 h-6 flex items-center justify-center rounded text-slate-700 hover:bg-slate-200 font-bold active:scale-95"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="min-w-[26px] px-0.5 text-center font-mono font-bold text-[11px]">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity + (shouldUseWeightScale(item.product) ? 0.25 : 1))}
                        className="w-6 h-6 flex items-center justify-center rounded text-slate-700 hover:bg-slate-200 font-bold active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-1 text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Taxes & Totals bottom bar */}
      <div className="p-2 sm:p-2.5 bg-white border-t border-slate-300 space-y-1.5 flex-shrink-0">
        {/* Taxes selector pills */}
        <div className="flex items-center justify-between gap-1 text-[9px] font-bold">
          <span className="text-slate-500">Impuesto:</span>
          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setTaxMode('none')}
              className={`px-1.5 py-0.5 rounded border ${
                !applyTax1 && !applyTax2
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              0%
            </button>
            <button
              type="button"
              onClick={() => setTaxMode('tax1')}
              className={`px-1.5 py-0.5 rounded border ${
                applyTax1 && !applyTax2
                  ? 'bg-[#1e5aa0] text-white border-[#1e5aa0]'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              IVA 16%
            </button>
            <button
              type="button"
              onClick={() => setTaxMode('tax2')}
              className={`px-1.5 py-0.5 rounded border ${
                !applyTax1 && applyTax2
                  ? 'bg-[#02998a] text-white border-[#02998a]'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              IGTF 3%
            </button>
            <button
              type="button"
              onClick={() => setTaxMode('both')}
              className={`px-1.5 py-0.5 rounded border ${
                applyTax1 && applyTax2
                  ? 'bg-purple-700 text-white border-purple-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              Ambos (19%)
            </button>
          </div>
        </div>

        {/* Big Total Box */}
        <div className="p-2 sm:p-2.5 bg-[#00e600] border-2 border-[#00c000] rounded-xl flex items-center justify-between text-[#002b5e] overflow-hidden">
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-black uppercase tracking-wider block leading-none">TOTAL A COBRAR</span>
            <div className="text-lg sm:text-xl font-black font-mono mt-0.5 truncate">
              {isSingleCurrency ? `${currencySymbol} ${cartTotals.totalUSD.toFixed(2)}` : formatUSD(cartTotals.totalUSD)}
            </div>
          </div>

          {!isSingleCurrency && (
            <div className="text-right flex-shrink-0 ml-1">
              <span className="text-[8px] font-extrabold uppercase block leading-none text-[#004a20]">TOTAL BS.</span>
              <div className="text-xs sm:text-sm font-black font-mono text-[#003810] mt-0.5 truncate">
                {formatBS(cartTotals.totalBS)}
              </div>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-12 gap-1.5 pt-0.5">
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => setIsPaymentModalOpen(true)}
            className="col-span-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1 shadow-md active:scale-95 cursor-pointer"
          >
            <CheckCircle className="w-4 h-4 text-emerald-200" />
            <span>Cobrar ({cartTotals.itemCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOnHoldModalOpen(true)}
            className="col-span-2 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs flex flex-col items-center justify-center relative"
            title="Tickets en Espera"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span className="text-[8px]">Espera</span>
            {onHoldTickets.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow">
                {onHoldTickets.length}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleCreateQuote}
            className="col-span-2 py-2.5 bg-white hover:bg-slate-100 disabled:opacity-50 text-[#1e5aa0] border border-slate-300 rounded-xl font-bold text-xs flex flex-col items-center justify-center"
            title="Guardar como Cotización"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="text-[8px]">Cotizar</span>
          </button>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={clearCart}
            className="col-span-2 py-2.5 bg-white hover:bg-rose-50 disabled:opacity-50 text-rose-600 border border-slate-300 rounded-xl font-bold text-xs flex flex-col items-center justify-center"
            title="Vaciar ticket"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="text-[8px]">Vaciar</span>
          </button>
        </div>

        {quoteSuccessNotice && (
          <div className="p-1.5 bg-blue-50 text-blue-800 rounded-lg text-center text-[10px] font-bold border border-blue-200">
            ✓ Cotización guardada exitosamente
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`flex h-full w-full bg-slate-100 overflow-hidden relative ${isLandscape ? 'flex-row' : 'flex-col pb-16 safe-bottom'}`}>
      {/* 
        ========================================================================
        HORIZONTAL / LANDSCAPE MODE: 2 COLUMNS SIDE-BY-SIDE (CATALOG + TICKET)
        ========================================================================
      */}
      {isLandscape ? (
        <div className="flex-1 flex flex-row overflow-hidden min-h-0 w-full">
          {/* Left Column: Product Catalog (58% width) */}
          <div className="w-[58%] border-r border-slate-300 flex flex-col h-full bg-slate-100 overflow-hidden min-w-0">
            {/* Search and Category Bar */}
            <div className="p-2 bg-white border-b border-slate-300 shadow-2xs space-y-1.5 flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar producto..."
                    className="w-full bg-slate-50 border border-slate-300 focus:border-[#02998a] focus:bg-white rounded-lg pl-8 pr-6 py-1 text-xs text-slate-900 outline-none"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2 top-1.5 text-xs text-slate-400"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsOnHoldModalOpen(true)}
                  className="p-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg shadow-xs transition cursor-pointer active:scale-95 flex items-center justify-center flex-shrink-0 relative"
                  title="Tickets en Espera"
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  {onHoldTickets.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">
                      {onHoldTickets.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsScannerModalOpen(true)}
                  className="p-1.5 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-lg shadow-xs transition cursor-pointer active:scale-95 flex items-center justify-center flex-shrink-0"
                  title="Escanear con cámara"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-300" />
                </button>
              </div>

              {/* Category Carousel */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar text-xs">
                {categories.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition border cursor-pointer ${
                        isSelected
                          ? 'bg-[#02998a] text-white border-[#02998a]'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Products Grid in Landscape Mode */}
            <div className="flex-1 overflow-y-auto p-2 min-h-0">
              {filteredProducts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
                  <ShoppingCart className="w-8 h-8 text-slate-300 mb-1 stroke-1" />
                  <p className="text-xs font-bold text-slate-600">No hay productos coincidentes</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredProducts.map((product) => {
                    const priceBs = toBs(product.priceUSD, config.exchangeRate);
                    const effStock = getEffectiveProductStock(product, products);
                    const isOut = effStock <= 0;
                    const isLow = effStock > 0 && effStock <= product.minStock;

                    return (
                      <div
                        key={product.id}
                        onClick={() => handleProductTap(product)}
                        className={`bg-white rounded-xl p-2 border border-slate-200 hover:border-[#02998a] flex flex-col justify-between cursor-pointer transition shadow-2xs select-none active:scale-[0.98] ${
                          isOut ? 'opacity-65 border-dashed border-red-300' : ''
                        }`}
                      >
                        <div className="relative aspect-square w-full rounded-lg bg-slate-50 overflow-hidden mb-1 flex items-center justify-center border border-slate-100">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            category={product.category}
                            unit={product.unit}
                          />

                          {(product.isComposite || shouldUseWeightScale(product)) && (
                            <div className="absolute top-0.5 left-0.5 flex flex-col gap-0.5">
                              {product.isComposite && (
                                <span className="bg-purple-700 text-white text-[7px] font-bold px-1 rounded flex items-center gap-0.5 shadow">
                                  <Layers className="w-2.5 h-2.5" /> Combo
                                </span>
                              )}
                              {shouldUseWeightScale(product) && (
                                <span className="bg-[#02998a] text-white text-[7px] font-bold px-1 rounded flex items-center gap-0.5 shadow">
                                  <Scale className="w-2.5 h-2.5" /> Peso
                                </span>
                              )}
                            </div>
                          )}

                          <div className="absolute top-0.5 right-0.5">
                            {isOut ? (
                              <span className="bg-red-600 text-white text-[8px] font-bold px-1 rounded shadow">
                                Agotado
                              </span>
                            ) : isLow ? (
                              <span className="bg-amber-500 text-slate-900 text-[8px] font-bold px-1 rounded shadow">
                                {effStock}
                              </span>
                            ) : (
                              <span className="bg-white/95 text-slate-700 text-[8px] font-bold px-1 rounded border border-slate-200">
                                {effStock}
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-[9px] text-slate-400 font-mono block truncate">{product.code}</span>
                          <h3 className="font-bold text-[11px] text-slate-800 line-clamp-1 leading-tight">{product.name}</h3>

                          <div className="mt-1 flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-emerald-700 font-mono leading-none">
                                {isSingleCurrency ? `${currencySymbol} ${product.priceUSD.toFixed(2)}` : formatUSD(product.priceUSD)}
                              </div>
                              {!isSingleCurrency && (
                                <div className="text-[9px] font-bold text-amber-700 font-mono leading-none mt-0.5">
                                  {formatBS(priceBs)}
                                </div>
                              )}
                            </div>

                            <div className="w-5 h-5 rounded bg-teal-50 text-[#02998a] border border-[#02998a]/30 flex items-center justify-center font-bold text-xs">
                              +
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Permanent Live Ticket / Cart (42% width) */}
          <div className="w-[42%] flex flex-col h-full bg-white shadow-sm overflow-hidden min-w-0">
            <CartTicketContent compact={true} />
          </div>
        </div>
      ) : (
        /* 
          ========================================================================
          PORTRAIT / VERTICAL MODE: FULL CATALOG + FLOATING BOTTOM BAR & DRAWER
          ========================================================================
        */
        <>
          {/* Search & Barcode Scanner Bar */}
          <div className="p-2.5 sm:p-3 bg-white border-b border-slate-300 shadow-2xs space-y-2 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar producto o escanear..."
                  className="w-full bg-slate-50 border border-slate-300 focus:border-[#02998a] focus:bg-white rounded-xl pl-9 pr-8 py-2 text-xs text-slate-900 outline-none transition font-medium"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-700"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsOnHoldModalOpen(true)}
                className="p-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl shadow-xs transition cursor-pointer active:scale-95 flex items-center justify-center flex-shrink-0 relative"
                title="Tickets en Espera"
              >
                <PauseCircle className="w-4 h-4" />
                {onHoldTickets.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow">
                    {onHoldTickets.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsScannerModalOpen(true)}
                className="p-2.5 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl shadow-xs transition cursor-pointer active:scale-95 flex items-center justify-center flex-shrink-0"
                title="Escanear con cámara del smartphone"
              >
                <Camera className="w-4 h-4 text-amber-300" />
              </button>
            </div>

            {/* Category Carousel */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition border cursor-pointer ${
                      isSelected
                        ? 'bg-[#02998a] text-white border-[#02998a] shadow-xs'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Products Grid Area */}
          <div className={`flex-1 overflow-y-auto p-2 sm:p-3 min-h-0 ${cart.length > 0 ? 'pb-32' : 'pb-6'}`}>
            {filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                <ShoppingCart className="w-12 h-12 text-slate-300 mb-2 stroke-1" />
                <p className="text-sm font-bold text-slate-600">No se encontraron productos</p>
                <p className="text-xs text-slate-400 mt-1">Pruebe con otro término de búsqueda o seleccione otra categoría.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {filteredProducts.map((product) => {
                  const priceBs = toBs(product.priceUSD, config.exchangeRate);
                  const effStock = getEffectiveProductStock(product, products);
                  const isOut = effStock <= 0;
                  const isLow = effStock > 0 && effStock <= product.minStock;

                  return (
                    <div
                      key={product.id}
                      onClick={() => handleProductTap(product)}
                      className={`bg-white rounded-2xl p-2.5 border border-slate-200 hover:border-[#02998a] flex flex-col justify-between cursor-pointer transition shadow-2xs hover:shadow-md select-none active:scale-[0.98] ${
                        isOut ? 'opacity-65 border-dashed border-red-300' : ''
                      }`}
                    >
                      <div className="relative aspect-square w-full rounded-xl bg-slate-50 overflow-hidden mb-2 flex items-center justify-center border border-slate-100">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          category={product.category}
                          unit={product.unit}
                        />

                        {(product.isComposite || shouldUseWeightScale(product)) && (
                          <div className="absolute top-1 left-1 flex flex-col gap-0.5">
                            {product.isComposite && (
                              <span className="bg-purple-700 text-white text-[8px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 shadow">
                                <Layers className="w-2.5 h-2.5" /> Combo
                              </span>
                            )}
                            {shouldUseWeightScale(product) && (
                              <span className="bg-[#02998a] text-white text-[8px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 shadow">
                                <Scale className="w-2.5 h-2.5" /> Peso
                              </span>
                            )}
                          </div>
                        )}

                        {/* Stock pill */}
                        <div className="absolute top-1 right-1">
                          {isOut ? (
                            <span className="bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded shadow">
                              Agotado
                            </span>
                          ) : isLow ? (
                            <span className="bg-amber-500 text-slate-900 text-[9px] font-bold px-1.5 py-0.2 rounded shadow">
                              {effStock} {product.unit}
                            </span>
                          ) : (
                            <span className="bg-white/95 text-slate-700 text-[9px] font-bold px-1.5 py-0.2 rounded border border-slate-200 shadow-2xs">
                              {effStock} {product.unit}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">{product.code}</div>
                          <h3 className="font-bold text-xs text-slate-800 line-clamp-2 leading-tight mt-0.5">
                            {product.name}
                          </h3>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-end justify-between">
                          <div>
                            <div className="text-sm font-black text-emerald-700 font-mono leading-none">
                              {isSingleCurrency ? `${currencySymbol} ${product.priceUSD.toFixed(2)}` : formatUSD(product.priceUSD)}
                            </div>
                            {!isSingleCurrency && (
                              <div className="text-[10px] font-bold text-amber-700 font-mono leading-none mt-1">
                                {formatBS(priceBs)}
                              </div>
                            )}
                            {product.price2USD && product.price2USD > 0 && (
                              <span className="text-[9px] bg-blue-50 text-[#1e5aa0] font-bold px-1 rounded block mt-0.5 truncate max-w-[90px]">
                                {product.price2Name || 'P2'}: ${product.price2USD.toFixed(2)}
                              </span>
                            )}
                          </div>

                          <div className="w-7 h-7 rounded-lg bg-teal-50 text-[#02998a] border border-[#02998a]/30 flex items-center justify-center font-bold text-sm shadow-2xs">
                            +
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Floating Bottom Cart Bar */}
          {cart.length > 0 && (
            <div className="fixed bottom-14 inset-x-0 z-30 p-2 sm:p-3 pointer-events-none">
              <div className="max-w-md mx-auto bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-2.5 shadow-2xl border border-slate-700 flex items-center justify-between gap-3 pointer-events-auto">
                <div
                  onClick={() => setIsCartDrawerOpen(true)}
                  className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0"
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-xl bg-[#02998a] text-white flex items-center justify-center font-bold">
                      <ShoppingCart className="w-5 h-5" />
                    </div>
                    <span className="absolute -top-1 -right-1.5 bg-amber-400 text-slate-950 font-black text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                      {cartTotals.itemCount}
                    </span>
                  </div>

                  <div className="truncate">
                    <div className="text-sm font-black font-mono text-emerald-400 leading-tight">
                      {isSingleCurrency ? `${currencySymbol} ${cartTotals.totalUSD.toFixed(2)}` : formatUSD(cartTotals.totalUSD)}
                    </div>
                    {!isSingleCurrency && (
                      <div className="text-[10px] text-amber-300 font-mono font-bold truncate">
                        {formatBS(cartTotals.totalBS)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCartDrawerOpen(true)}
                    className="py-2 px-3 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ver Ticket</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(true)}
                    className="py-2 px-4 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl text-xs font-black shadow-md transition active:scale-95 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Cobrar</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Slide-up Drawer for Portrait Mode */}
          {isCartDrawerOpen && (
            <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
              <div className="bg-white rounded-t-3xl border-t border-slate-300 w-full max-w-xl mx-auto max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
                <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-amber-300" />
                    <span className="font-bold text-sm">
                      Ticket de Venta ({cartTotals.itemCount} ítems)
                    </span>
                  </div>
                  <button
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-full text-white flex items-center justify-center font-bold text-xs"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-hidden">
                  <CartTicketContent compact={false} />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Payment Modal */}
      <MobilePaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={() => {
          setIsPaymentModalOpen(false);
          setIsCartDrawerOpen(false);
        }}
      />

      {/* Customer select modal */}
      <MobileCustomerSelectModal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
      />

      {/* Barcode scanner camera simulator modal */}
      <MobileBarcodeScannerModal
        isOpen={isScannerModalOpen}
        onClose={() => setIsScannerModalOpen(false)}
        onScan={(product) => {
          handleProductTap(product);
        }}
      />

      {/* Weight Scale Modal (grams / kg / monto) */}
      <MobileWeightScaleModal
        product={weighProduct}
        exchangeRate={config.exchangeRate}
        isSingleCurrency={isSingleCurrency}
        currencySymbol={currencySymbol}
        onConfirm={(product, qtyKg) => addToCart(product, qtyKg)}
        onClose={() => setWeighProduct(null)}
      />

      {/* On-hold tickets modal */}
      <MobileOnHoldModal
        isOpen={isOnHoldModalOpen}
        onClose={() => setIsOnHoldModalOpen(false)}
      />
    </div>
  );
};
