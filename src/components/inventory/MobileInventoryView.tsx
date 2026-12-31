import React, { useState, useMemo, useRef } from 'react';
import {
  Package,
  Plus,
  Search,
  FileSpreadsheet,
  Upload,
  Download,
  AlertTriangle,
  RotateCcw,
  TrendingDown,
  Edit2,
  Trash2,
  SlidersHorizontal,
  ChevronRight,
  Eye,
  Camera,
  X,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';
import { getEffectiveProductCost, roundStock } from '../../utils/inventoryHelpers';
import { ProductImage } from '../common/ProductImage';
import { MobileProductModal } from './MobileProductModal';
import { MobileStockAdjustmentModal } from './MobileStockAdjustmentModal';
import { MobileStockLossModal } from './MobileStockLossModal';
import { MobileSaleReturnModal } from './MobileSaleReturnModal';

export const MobileInventoryView: React.FC = () => {
  const {
    products,
    deleteProduct,
    config,
    currentCashier,
    handleExportInventoryExcel,
    handleImportInventoryExcel,
    stockLosses,
    saleReturns,
    deleteStockLoss,
    deleteSaleReturn,
  } = useApp();

  const isSingleCurrency = config.currencyMode === 'single';
  const currencySymbol = isSingleCurrency
    ? config.singleCurrencySymbol || '$'
    : config.currencySymbolUSD || '$';

  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'losses' | 'returns'>('catalog');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [isLossModalOpen, setIsLossModalOpen] = useState(false);
  const [lossProduct, setLossProduct] = useState<Product | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returnProduct, setReturnProduct] = useState<Product | null>(null);

  const [notice, setNotice] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteLossId, setConfirmDeleteLossId] = useState<string | null>(null);
  const [confirmDeleteReturnId, setConfirmDeleteReturnId] = useState<string | null>(null);
  const [pendingExcelFile, setPendingExcelFile] = useState<File | null>(null);
  const [isImportingExcel, setIsImportingExcel] = useState(false);

  const excelInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ text, type });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4500);
  };

  const canEdit = currentCashier.role === 'admin' || currentCashier.permissions.canEditProducts;
  const canCreate = currentCashier.role === 'admin' || currentCashier.permissions.canCreateProducts;
  const canDelete = currentCashier.role === 'admin' || currentCashier.permissions.canDeleteProducts;
  const canAdjust = currentCashier.role === 'admin' || currentCashier.permissions.canAdjustStock;
  const canViewCost = currentCashier.role === 'admin' || currentCashier.permissions.canViewCosts;

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['Todos', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term);

      let matchStock = true;
      if (stockFilter === 'low') matchStock = p.stock > 0 && p.stock <= p.minStock;
      if (stockFilter === 'out') matchStock = p.stock <= 0;

      return matchCat && matchSearch && matchStock;
    });
  }, [products, searchTerm, selectedCategory, stockFilter]);

  const valuation = useMemo(() => {
    let totalItems = 0;
    let totalUnits = 0;
    let costUSD = 0;
    let priceUSD = 0;
    let lowCount = 0;
    let outCount = 0;

    products.forEach((p) => {
      totalItems++;
      totalUnits += p.stock;
      const effectiveCost = getEffectiveProductCost(p, products);
      costUSD += effectiveCost * p.stock;
      priceUSD += p.priceUSD * p.stock;
      if (p.stock <= 0) outCount++;
      else if (p.stock <= p.minStock) lowCount++;
    });

    return {
      totalItems,
      totalUnits: roundStock(totalUnits),
      costUSD: Number(costUSD.toFixed(2)),
      priceUSD: Number(priceUSD.toFixed(2)),
      profitUSD: Number((priceUSD - costUSD).toFixed(2)),
      lowCount,
      outCount,
    };
  }, [products]);

  const handleDeleteProduct = (p: Product) => {
    if (!canDelete) {
      showNotice('Acceso restringido: se requieren permisos de Administrador para eliminar productos.', 'err');
      return;
    }
    if (confirmDeleteId === p.id) {
      deleteProduct(p.id);
      setConfirmDeleteId(null);
      showNotice(`Producto "${p.name}" eliminado.`);
    } else {
      setConfirmDeleteId(p.id);
    }
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingExcelFile(file);
    e.target.value = '';
  };

  const handleConfirmExcelImport = async (mode: 'merge' | 'replace') => {
    if (!pendingExcelFile) return;
    setIsImportingExcel(true);
    const res = await handleImportInventoryExcel(pendingExcelFile, mode);
    setIsImportingExcel(false);
    setPendingExcelFile(null);
    if (res.success) {
      showNotice(`Importación lista: ${res.createdCount} creados y ${res.updatedCount} actualizados.`);
    } else {
      showNotice(`Error al procesar Excel: ${res.errors.join(' | ')}`, 'err');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Inline notice banner */}
      {notice && (
        <div
          className={`p-3 rounded-xl shadow-md flex items-center justify-between text-xs font-bold animate-in fade-in ${
            notice.type === 'err' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {notice.type === 'err' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="break-words">{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-white/80 hover:text-white shrink-0 ml-2 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Excel import confirmation bar */}
      {pendingExcelFile && (
        <div className="p-3 bg-blue-50 border border-blue-300 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-black text-[#1e5aa0] block">Importar catálogo desde Excel</span>
            <span className="text-slate-600 truncate block">{pendingExcelFile.name}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={() => handleConfirmExcelImport('merge')}
              className="px-3 py-1.5 bg-[#02998a] hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold cursor-pointer"
            >
              {isImportingExcel ? 'Importando...' : 'Fusionar'}
            </button>
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={() => handleConfirmExcelImport('replace')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold cursor-pointer"
            >
              Reemplazar todo
            </button>
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={() => setPendingExcelFile(null)}
              className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-xl font-bold cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Top Header & Actions */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Inventario y Existencias
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Control táctil de catálogo, precios en divisas, mermas y existencias
            </p>
          </div>
        </div>

        {/* Buttons Bar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportInventoryExcel}
            className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="Exportar a Excel (.xlsx)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Excel</span>
          </button>

          <button
            type="button"
            onClick={() => excelInputRef.current?.click()}
            className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="Cargar catálogo desde Excel (.xlsx)"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden xs:inline">Cargar Excel</span>
          </button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              if (!canCreate) {
                showNotice('Acceso restringido: se requieren permisos de Administrador para crear productos.', 'err');
                return;
              }
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Sub Tabs Selector */}
      <div className="flex items-center gap-1.5 border-b border-slate-300 pb-1.5 overflow-x-auto no-scrollbar text-xs font-bold w-full">
        <button
          type="button"
          onClick={() => setActiveSubTab('catalog')}
          className={`py-1.5 px-3 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'catalog'
              ? 'bg-[#1e5aa0] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Catálogo ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('losses')}
          className={`py-1.5 px-3 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'losses'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TrendingDown className="w-3.5 h-3.5" />
          <span>Mermas ({stockLosses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('returns')}
          className={`py-1.5 px-3 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'returns'
              ? 'bg-[#1e5aa0] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Devoluciones ({saleReturns.length})</span>
        </button>
      </div>

      {/* Subtab Content */}
      {activeSubTab === 'catalog' && (
        <div className="space-y-3.5">
          {/* Valuation Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">
                Total Artículos
              </span>
              <div className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5 truncate">
                {valuation.totalItems} <span className="text-xs font-normal text-slate-400">ítems</span>
              </div>
              <span className="text-[10px] text-slate-400 truncate block">{valuation.totalUnits} unidades</span>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
              <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider block truncate">
                Valor a Venta (PVP)
              </span>
              <div className="text-base sm:text-lg font-black text-emerald-700 font-mono mt-0.5 truncate">
                {formatUSD(valuation.priceUSD)}
              </div>
              <span className="text-[10px] text-amber-700 font-mono font-semibold truncate block">
                {formatBS(toBs(valuation.priceUSD, config.exchangeRate))}
              </span>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
              <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">
                Valoración Costo
              </span>
              <div className="text-base sm:text-lg font-black text-[#1e5aa0] font-mono mt-0.5 truncate">
                {canViewCost ? formatUSD(valuation.costUSD) : '••••••'}
              </div>
              <span className="text-[10px] text-slate-400 font-mono truncate block">
                {canViewCost ? `Margen: ${formatUSD(valuation.profitUSD)}` : 'Protegido'}
              </span>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">
                Alertas de Stock
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 truncate">
                <span className={`font-mono font-black text-base sm:text-lg truncate ${valuation.lowCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {valuation.lowCount} <span className="text-[10px] font-normal text-slate-400">bajos</span>
                </span>
                <span className="text-slate-300">/</span>
                <span className={`font-mono font-black text-base sm:text-lg truncate ${valuation.outCount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                  {valuation.outCount} <span className="text-[10px] font-normal text-slate-400">agotados</span>
                </span>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-white border border-slate-300 rounded-2xl p-3 shadow-xs space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, código de barras o categoría..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              {/* Category selector */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-auto py-1.5 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {/* Stock status filter buttons */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start sm:self-auto overflow-x-auto max-w-full shrink-0">
                <button
                  type="button"
                  onClick={() => setStockFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    stockFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setStockFilter('low')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    stockFilter === 'low' ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Bajos
                </button>
                <button
                  type="button"
                  onClick={() => setStockFilter('out')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    stockFilter === 'out' ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Agotados
                </button>
              </div>
            </div>
          </div>

          {/* Product Items List formatted for Mobile */}
          <div className="space-y-2.5">
            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs">
                No se encontraron productos con los filtros aplicados.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isOut = p.stock <= 0;
                const isLow = p.stock > 0 && p.stock <= p.minStock;
                const priceBs = toBs(p.priceUSD, config.exchangeRate);

                return (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-300 hover:border-[#1e5aa0] rounded-2xl p-3 shadow-xs space-y-2.5 transition min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2.5 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                          <ProductImage src={p.imageUrl} alt={p.name} category={p.category} unit={p.unit} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-[10px] text-slate-500 truncate">{p.code}</span>
                            <span className="text-[9px] bg-slate-100 text-slate-600 font-semibold px-1.5 py-0.2 rounded border border-slate-200 shrink-0">
                              {p.category}
                            </span>
                          </div>
                          <h3 className="font-bold text-xs text-slate-900 truncate leading-snug mt-0.5">{p.name}</h3>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5 flex-wrap">
                            {canViewCost && <span className="shrink-0">Costo: ${p.costUSD.toFixed(2)}</span>}
                            {canViewCost && <span>•</span>}
                            <span
                              className={`font-bold px-1.5 rounded shrink-0 ${
                                isOut
                                  ? 'bg-rose-100 text-rose-700'
                                  : isLow
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              Stock: {roundStock(p.stock)} {p.unit}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Prices right */}
                      <div className="text-right flex-shrink-0 ml-1.5">
                        <div className="text-sm font-black font-mono text-emerald-700 leading-tight">
                          {isSingleCurrency ? `${currencySymbol} ${p.priceUSD.toFixed(2)}` : formatUSD(p.priceUSD)}
                        </div>
                        {!isSingleCurrency && (
                          <div className="text-[10px] font-mono font-bold text-amber-700">
                            {formatBS(priceBs)}
                          </div>
                        )}
                        {p.price2USD && p.price2USD > 0 && (
                          <span className="text-[9px] bg-blue-50 text-[#1e5aa0] font-bold px-1.5 py-0.2 rounded block mt-0.5">
                            {p.price2Name || 'P2'}: ${p.price2USD.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick action buttons row with flex-wrap */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs flex-wrap gap-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setLossProduct(p);
                            setIsLossModalOpen(true);
                          }}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          title="Registrar merma o daño"
                        >
                          <TrendingDown className="w-3 h-3 text-amber-600" />
                          <span>Merma</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setReturnProduct(p);
                            setIsReturnModalOpen(true);
                          }}
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-[#1e5aa0] border border-blue-200 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          title="Registrar devolución de producto"
                        >
                          <RotateCcw className="w-3 h-3 text-[#1e5aa0]" />
                          <span>Devolución</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            if (!canAdjust) {
                              showNotice('Acceso restringido: se requieren permisos para ajustar existencias.', 'err');
                              return;
                            }
                            setAdjustingProduct(p);
                            setIsAdjustModalOpen(true);
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                          title="Ajuste manual de stock (+ / -)"
                        >
                          <SlidersHorizontal className="w-3 h-3 text-slate-600" />
                          <span>Ajustar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!canEdit) {
                              showNotice('Acceso restringido: se requieren permisos para editar productos.', 'err');
                              return;
                            }
                            setEditingProduct(p);
                            setIsProductModalOpen(true);
                          }}
                          className="p-1.5 bg-slate-100 hover:bg-blue-50 text-[#1e5aa0] rounded-lg transition cursor-pointer"
                          title="Editar producto"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 bg-slate-100 hover:bg-rose-50 text-rose-600 rounded-lg transition cursor-pointer"
                            title="Eliminar producto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Losses Subtab */}
      {activeSubTab === 'losses' && (
        <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <span className="font-bold text-xs text-slate-800 uppercase">
              Historial de Mermas y Bajas ({stockLosses.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setLossProduct(null);
                setIsLossModalOpen(true);
              }}
              className="px-3 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-bold"
            >
              + Nueva Merma
            </button>
          </div>

          <div className="space-y-2">
            {stockLosses.length === 0 ? (
              <p className="text-center py-6 text-slate-400 text-xs">No hay mermas registradas.</p>
            ) : (
              stockLosses.map((l) => (
                <div key={l.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-900">{l.productName}</span>
                    <span className="font-mono text-rose-600 font-black">-{formatUSD(l.totalLossUSD)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Cant: -{l.quantity} • {l.reason}
                    </span>
                    <span>{new Date(l.date).toLocaleDateString()}</span>
                  </div>
                  {l.notes && <p className="text-[10px] text-slate-400 italic">{l.notes}</p>}
                  <div className="flex justify-end pt-1">
                    {confirmDeleteLossId === l.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!canDelete) {
                              showNotice('Acceso restringido: se requieren permisos para revertir mermas.', 'err');
                              setConfirmDeleteLossId(null);
                              return;
                            }
                            deleteStockLoss(l.id);
                            setConfirmDeleteLossId(null);
                            showNotice('Merma eliminada y stock restaurado.');
                          }}
                          className="px-2 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          Confirmar y restaurar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLossId(null)}
                          className="px-2 py-1 bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!canDelete) {
                            showNotice('Acceso restringido: se requieren permisos para revertir mermas.', 'err');
                            return;
                          }
                          setConfirmDeleteLossId(l.id);
                        }}
                        className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Returns Subtab */}
      {activeSubTab === 'returns' && (
        <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <span className="font-bold text-xs text-slate-800 uppercase">
              Historial de Devoluciones ({saleReturns.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setReturnProduct(null);
                setIsReturnModalOpen(true);
              }}
              className="px-3 py-1.5 bg-[#1e5aa0] text-white rounded-xl text-xs font-bold"
            >
              + Nueva Devolución
            </button>
          </div>

          <div className="space-y-2">
            {saleReturns.length === 0 ? (
              <p className="text-center py-6 text-slate-400 text-xs">No hay devoluciones registradas.</p>
            ) : (
              saleReturns.map((r) => (
                <div key={r.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-900 font-mono text-[11px]">{r.returnNumber}</span>
                    <span className="font-mono text-emerald-700 font-black">
                      {r.type === 'devolucion_proveedor' ? '-' : '+'}{formatUSD(r.totalRefundUSD)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span>{r.customerName}</span>
                    <span>{new Date(r.date).toLocaleDateString()}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {r.items.map((i) => `${r.type === 'devolucion_proveedor' ? '-' : '+'}${i.quantity} ${i.productName}`).join(', ')}
                  </div>
                  <div className="flex justify-end pt-1">
                    {confirmDeleteReturnId === r.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!canDelete) {
                              showNotice('Acceso restringido: se requieren permisos para revertir devoluciones.', 'err');
                              setConfirmDeleteReturnId(null);
                              return;
                            }
                            deleteSaleReturn(r.id);
                            setConfirmDeleteReturnId(null);
                            showNotice('Devolución eliminada y saldos ajustados.');
                          }}
                          className="px-2 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          Confirmar y revertir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReturnId(null)}
                          className="px-2 py-1 bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!canDelete) {
                            showNotice('Acceso restringido: se requieren permisos para revertir devoluciones.', 'err');
                            return;
                          }
                          setConfirmDeleteReturnId(r.id);
                        }}
                        className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <MobileProductModal
        isOpen={isProductModalOpen}
        productToEdit={editingProduct}
        onClose={() => setIsProductModalOpen(false)}
      />

      <MobileStockAdjustmentModal
        product={adjustingProduct}
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
      />

      <MobileStockLossModal
        isOpen={isLossModalOpen}
        preselectedProduct={lossProduct}
        onClose={() => setIsLossModalOpen(false)}
      />

      <MobileSaleReturnModal
        isOpen={isReturnModalOpen}
        preselectedProduct={returnProduct}
        onClose={() => setIsReturnModalOpen(false)}
      />
    </div>
  );
};
