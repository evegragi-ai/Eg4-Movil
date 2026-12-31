import React, { useState, useRef, useMemo } from 'react';
import { Package, X, Layers, Plus, Trash2, Scale, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductComponent } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';
import { compressImageFile } from '../../utils/imageCompressor';
import { mediaSet } from '../../utils/indexedDb';
import { getAllCategories, getEffectiveProductCost, getEffectiveProductStock } from '../../utils/inventoryHelpers';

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
  const { products, addProduct, updateProduct, config, currentCashier, isLandscape } = useApp();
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
  const [allowWeighGrams, setAllowWeighGrams] = useState<boolean>(Boolean(productToEdit?.allowWeighGrams));
  const [isComposite, setIsComposite] = useState<boolean>(Boolean(productToEdit?.isComposite));
  const [components, setComponents] = useState<ProductComponent[]>(productToEdit?.components || []);
  const [compPickerId, setCompPickerId] = useState<string>('');
  const [description, setDescription] = useState(productToEdit?.description || '');
  const [imageUrl, setImageUrl] = useState(productToEdit?.imageUrl || '');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const categoriesList = useMemo(
    () => getAllCategories(products, config.customCategories),
    [products, config.customCategories]
  );

  const ingredientOptions = useMemo(
    () => products.filter((p) => !p.isComposite && p.id !== productToEdit?.id),
    [products, productToEdit]
  );

  const comboPreview = useMemo(() => {
    const mock: Product = {
      id: productToEdit?.id || 'draft',
      code: code || '0',
      name: name || 'Combo',
      category,
      costUSD: 0,
      priceUSD: 0,
      stock: 0,
      minStock: 0,
      unit,
      isComposite: true,
      components,
      createdAt: '',
      updatedAt: '',
    };
    return {
      cost: getEffectiveProductCost(mock, products),
      stock: getEffectiveProductStock(mock, products),
    };
  }, [components, products, productToEdit, code, name, category, unit]);

  if (!isOpen) return null;

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 360,
        quality: 0.72,
        preserveTransparency: false,
      });
      setImageUrl(compressed);
    } catch (err: any) {
      setUploadError(err?.message || 'Error procesando la imagen.');
    }
  };

  const handleAddComponent = () => {
    const pid = compPickerId || ingredientOptions[0]?.id;
    if (!pid) return;
    setComponents((prev) => {
      if (prev.some((c) => c.productId === pid)) return prev;
      return [...prev, { productId: pid, quantity: 1 }];
    });
    setCompPickerId('');
  };

  const handleGenerateCode = () => {
    const randomCode = '759' + Math.floor(100000000 + Math.random() * 900000000).toString();
    setCode(randomCode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    if (productToEdit && !canEdit) {
      setUploadError('Acceso restringido: No posee permisos para modificar productos o precios.');
      return;
    }
    if (!productToEdit && !canCreate) {
      setUploadError('Acceso restringido: No posee permisos para registrar productos.');
      return;
    }

    const cUSD = isComposite
      ? comboPreview.cost
      : canViewCost
      ? parseFloat(costUSD) || 0
      : productToEdit?.costUSD || 0;
    const pUSD = parseFloat(priceUSD) || 0;
    const p2USD = enablePrice2 && parseFloat(price2USD) > 0 ? parseFloat(price2USD) : undefined;
    const p2Name = enablePrice2 && p2USD ? price2Name.trim() || 'Precio al Mayor' : undefined;
    const s = isComposite ? comboPreview.stock : parseFloat(stock) || 0;
    const ms = parseFloat(minStock) || 0;
    const cleanComponents = isComposite ? components.filter((c) => c.quantity > 0) : undefined;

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
        allowWeighGrams,
        isComposite,
        components: cleanComponents,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
      });
      if (imageUrl && imageUrl.startsWith('data:')) {
        void mediaSet(`prod:${productToEdit.id}`, imageUrl);
      }
    } else {
      const created = addProduct({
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
        allowWeighGrams,
        isComposite,
        components: cleanComponents,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
      });
      if (imageUrl && imageUrl.startsWith('data:')) {
        void mediaSet(`prod:${created.id}`, imageUrl);
      }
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

          {uploadError && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold text-[11px] sm:col-span-2">
              {uploadError}
            </div>
          )}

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
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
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
                <option value="Combo">Combo / Kit</option>
              </select>
            </div>

            <label className="col-span-2 flex items-center gap-2 pt-1 border-t border-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={allowWeighGrams}
                onChange={(e) => setAllowWeighGrams(e.target.checked)}
                className="w-4 h-4 accent-[#02998a]"
              />
              <Scale className="w-3.5 h-3.5 text-[#02998a]" />
              <span className="text-[11px] font-bold text-slate-700">
                Permitir pesaje por gramos en caja (Balanza)
              </span>
            </label>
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
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isComposite}
                onChange={(e) => setIsComposite(e.target.checked)}
                className="w-4 h-4 accent-purple-700"
              />
              <Layers className="w-3.5 h-3.5 text-purple-700" />
              <span className="text-xs font-bold text-slate-800">
                Producto Compuesto (Combo / Kit)
              </span>
            </label>

            {isComposite ? (
              <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-2.5 space-y-2">
                <div className="flex gap-1.5">
                  <select
                    value={compPickerId || ingredientOptions[0]?.id || ''}
                    onChange={(e) => setCompPickerId(e.target.value)}
                    className="flex-1 p-1.5 bg-white border border-purple-200 rounded-lg text-xs outline-none min-w-0"
                  >
                    {ingredientOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stock: {p.stock})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddComponent}
                    className="px-2.5 bg-purple-700 text-white rounded-lg font-bold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Añadir
                  </button>
                </div>

                {components.length === 0 ? (
                  <p className="text-[10px] text-purple-700 italic">
                    Agregue los ingredientes que se descontarán automáticamente al vender este combo.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {components.map((c) => {
                      const ing = products.find((p) => p.id === c.productId);
                      if (!ing) return null;
                      return (
                        <div key={c.productId} className="flex items-center justify-between gap-2 bg-white p-1.5 rounded-lg border border-purple-200">
                          <span className="text-[11px] font-bold text-slate-800 truncate flex-1">
                            {ing.name}
                          </span>
                          <input
                            type="number"
                            step="any"
                            min="0.001"
                            value={c.quantity}
                            onChange={(e) =>
                              setComponents((prev) =>
                                prev.map((x) =>
                                  x.productId === c.productId
                                    ? { ...x, quantity: parseFloat(e.target.value) || 0 }
                                    : x
                                )
                              )
                            }
                            className="w-16 p-1 bg-slate-50 border border-slate-300 rounded font-mono text-xs text-center"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setComponents((prev) => prev.filter((x) => x.productId !== c.productId))
                            }
                            className="p-1 text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-between text-[10px] font-bold pt-1 border-t border-purple-200 text-purple-900">
                  <span>Stock calculado: {comboPreview.stock}</span>
                  <span>Costo calculado: {formatUSD(comboPreview.cost)}</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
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
            )}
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
