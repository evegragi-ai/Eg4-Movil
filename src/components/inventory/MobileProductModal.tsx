import React, { useState, useRef } from 'react';
import { Package, X, Upload, Barcode, CheckCircle, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';

interface MobileProductModalProps {
  isOpen: boolean;
  productToEdit?: Product | null;
  onClose: () => void;
}

export const MobileProductModal: React.FC<MobileProductModalProps> = ({
  isOpen,
  productToEdit,
  onClose,
}) => {
  const { addProduct, updateProduct, config, currentCashier, isLandscape } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canEdit = currentCashier.role === 'admin' || currentCashier.permissions.canEditProducts;
  const canCreate = currentCashier.role === 'admin' || currentCashier.permissions.canCreateProducts;
  const canViewCost = currentCashier.role === 'admin' || currentCashier.permissions.canViewCosts;

  const [code, setCode] = useState(productToEdit?.code || '');
  const [name, setName] = useState(productToEdit?.name || '');
  const [category, setCategory] = useState(productToEdit?.category || 'Víveres');
  const [costUSD, setCostUSD] = useState(productToEdit?.costUSD.toString() || '0');
  const [priceUSD, setPriceUSD] = useState(productToEdit?.priceUSD.toString() || '0');
  const [enablePrice2, setEnablePrice2] = useState(Boolean(productToEdit?.price2USD && productToEdit.price2USD > 0));
  const [price2USD, setPrice2USD] = useState(productToEdit?.price2USD?.toString() || '');
  const [price2Name, setPrice2Name] = useState(productToEdit?.price2Name || 'Precio al Mayor');
  const [stock, setStock] = useState(productToEdit?.stock.toString() || '0');
  const [minStock, setMinStock] = useState(productToEdit?.minStock.toString() || '5');
  const [unit, setUnit] = useState(productToEdit?.unit || 'Und');
  const [description, setDescription] = useState(productToEdit?.description || '');
  const [imageUrl, setImageUrl] = useState(productToEdit?.imageUrl || '');

  if (!isOpen) return null;

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('La imagen no debe superar los 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setImageUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateCode = () => {
    const randomCode = '759' + Math.floor(100000000 + Math.random() * 900000000).toString();
    setCode(randomCode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    if (productToEdit && !canEdit) {
      alert('Acceso restringido: No posee permisos para modificar productos o precios.');
      return;
    }
    if (!productToEdit && !canCreate) {
      alert('Acceso restringido: No posee permisos para registrar productos.');
      return;
    }

    const cUSD = canViewCost ? parseFloat(costUSD) || 0 : productToEdit?.costUSD || 0;
    const pUSD = parseFloat(priceUSD) || 0;
    const p2USD = enablePrice2 && parseFloat(price2USD) > 0 ? parseFloat(price2USD) : undefined;
    const p2Name = enablePrice2 && p2USD ? price2Name.trim() || 'Precio al Mayor' : undefined;
    const s = parseFloat(stock) || 0;
    const ms = parseFloat(minStock) || 0;

    if (productToEdit) {
      updateProduct(productToEdit.id, {
        code: code.trim(),
        name: name.trim(),
        category: category.trim(),
        costUSD: cUSD,
        priceUSD: pUSD,
        price2USD: p2USD,
        price2Name: p2Name,
        stock: s,
        minStock: ms,
        unit,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
      });
    } else {
      addProduct({
        code: code.trim(),
        name: name.trim(),
        category: category.trim(),
        costUSD: cUSD,
        priceUSD: pUSD,
        price2USD: p2USD,
        price2Name: p2Name,
        stock: s,
        minStock: ms,
        unit,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
      });
    }

    onClose();
  };

  const isSingleCurrency = config.currencyMode === 'single';
  const currencySymbol = isSingleCurrency
    ? config.singleCurrencySymbol || '$'
    : config.currencySymbolUSD || '$';

  const priceBs = toBs(parseFloat(priceUSD) || 0, config.exchangeRate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div
        className={`bg-white border-2 border-slate-300 w-full rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 transition-all ${
          isLandscape ? 'max-w-3xl max-h-[96vh]' : 'max-w-lg max-h-[92vh]'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-sm sm:text-base">
              {productToEdit ? 'Editar Producto' : 'Nuevo Producto en Inventario'} {isLandscape ? '• Horizontal' : ''}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className={`flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50 text-xs ${
            isLandscape ? 'grid grid-cols-2 gap-3 space-y-0' : 'space-y-3.5'
          }`}
        >
          {/* Photo + Basic info */}
          <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-20 h-20 rounded-xl bg-slate-100 border-2 border-dashed border-slate-300 hover:border-[#02998a] flex flex-col items-center justify-center cursor-pointer overflow-hidden transition relative flex-shrink-0"
              title="Subir foto del producto"
            >
              {imageUrl ? (
                <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-1 text-slate-400">
                  <ImageIcon className="w-5 h-5 mx-auto mb-0.5" />
                  <span className="text-[9px] font-bold block">Foto</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFile}
              className="hidden"
            />

            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Nombre del Producto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Harina PAN 1Kg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-slate-600">Código de Barras *</label>
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    className="text-[9px] text-[#1e5aa0] font-bold hover:underline"
                  >
                    Generar código
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="759..."
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>
            </div>
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-2 gap-2.5 bg-white p-3 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Categoría</label>
              <input
                type="text"
                list="mobile-cat-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Víveres, Bebidas..."
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#02998a]"
              />
              <datalist id="mobile-cat-list">
                <option value="Víveres" />
                <option value="Charcutería" />
                <option value="Bebidas" />
                <option value="Limpieza" />
                <option value="Ferretería" />
                <option value="Snacks" />
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Unidad de Medida</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs outline-none focus:border-[#02998a]"
              >
                <option value="Und">Und (Unidad)</option>
                <option value="Kg">Kg (Kilogramo)</option>
                <option value="Gr">Gr (Gramos)</option>
                <option value="Paq">Paq (Paquete)</option>
                <option value="Ltr">Ltr (Litro)</option>
                <option value="Bot">Bot (Botella)</option>
                <option value="Caja">Caja</option>
              </select>
            </div>
          </div>

          {/* Pricing section */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <span className="text-xs font-bold text-slate-800 uppercase block">
              Precios de Venta y Costo
            </span>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Costo ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={costUSD}
                  onChange={(e) => setCostUSD(e.target.value)}
                  disabled={!canViewCost}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-emerald-700 mb-1">
                  Precio 1 Detal ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={priceUSD}
                  onChange={(e) => setPriceUSD(e.target.value)}
                  className="w-full p-2 bg-slate-50 border-2 border-emerald-500 rounded-lg text-xs font-mono font-bold text-emerald-800 outline-none"
                />
              </div>
            </div>

            {!isSingleCurrency && (
              <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 flex justify-between items-center text-xs">
                <span className="text-amber-900 font-medium">Equivalente en Bolívares (Precio 1):</span>
                <span className="font-mono font-bold text-amber-800">{formatBS(priceBs)}</span>
              </div>
            )}

            {/* Price 2 checkbox */}
            <div className="pt-1 border-t border-slate-100 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePrice2}
                  onChange={(e) => setEnablePrice2(e.target.checked)}
                  className="rounded text-[#02998a] focus:ring-0 w-4 h-4"
                />
                <span className="text-xs font-bold text-slate-800">
                  Habilitar 2do tipo de precio (Mayorista / Especial)
                </span>
              </label>

              {enablePrice2 && (
                <div className="grid grid-cols-2 gap-2 bg-blue-50/70 p-2.5 rounded-lg border border-blue-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">Nombre 2do Precio:</label>
                    <input
                      type="text"
                      value={price2Name}
                      onChange={(e) => setPrice2Name(e.target.value)}
                      placeholder="Precio al Mayor..."
                      className="w-full p-1.5 bg-white border border-slate-300 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#1e5aa0] mb-1">Monto ({currencySymbol}):</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={price2USD}
                      onChange={(e) => setPrice2USD(e.target.value)}
                      placeholder="0.00"
                      className="w-full p-1.5 bg-white border-2 border-[#1e5aa0] rounded text-xs font-mono font-bold text-[#1e5aa0]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stock & alerts */}
          <div className="grid grid-cols-2 gap-2.5 bg-white p-3 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Stock Actual</label>
              <input
                type="number"
                step="any"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#02998a]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Alerta Stock Mínimo</label>
              <input
                type="number"
                step="any"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 outline-none focus:border-[#02998a]"
              />
            </div>
          </div>

          {/* Actions */}
          <div className={`pt-2 flex items-center justify-end gap-2 border-t border-slate-200 ${isLandscape ? 'col-span-2' : ''}`}>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl font-bold text-xs shadow-xs active:scale-95"
            >
              {productToEdit ? 'Guardar Cambios' : 'Registrar Producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
