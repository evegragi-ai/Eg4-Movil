import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, Plus, Trash2, X, Check, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';
import { calcWeightedAverageCost } from '../../utils/inventoryHelpers';

interface MobilePurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSupplierId?: string;
}

interface DraftLine {
  productId: string;
  quantity: string;
  unitCostUSD: string;
  updatePrice1USD: string;
  updatePrice2USD: string;
}

export const MobilePurchaseModal: React.FC<MobilePurchaseModalProps> = ({
  isOpen,
  onClose,
  defaultSupplierId,
}) => {
  const { suppliers, products, config, addPurchase } = useApp();

  const [supplierId, setSupplierId] = useState<string>(defaultSupplierId || suppliers[0]?.id || '');
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [productPickerId, setProductPickerId] = useState<string>('');
  const [taxUSD, setTaxUSD] = useState<string>('0');
  const [paymentStatus, setPaymentStatus] = useState<'pagada' | 'credito_pendiente'>('pagada');
  const [paidAmountUSD, setPaidAmountUSD] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('efectivo_usd');
  const [paymentReference, setPaymentReference] = useState('');
  const [registerExpense, setRegisterExpense] = useState<boolean>(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSupplierId(defaultSupplierId || suppliers[0]?.id || '');
      setError(null);
    }
  }, [isOpen, defaultSupplierId, suppliers]);

  const simpleProducts = useMemo(() => products.filter((p) => !p.isComposite), [products]);

  const subtotalUSD = useMemo(
    () =>
      Number(
        lines
          .reduce((acc, l) => acc + (parseFloat(l.quantity) || 0) * (parseFloat(l.unitCostUSD) || 0), 0)
          .toFixed(2)
      ),
    [lines]
  );
  const taxNum = Math.max(0, parseFloat(taxUSD) || 0);
  const totalUSD = Number((subtotalUSD + taxNum).toFixed(2));
  const totalBS = toBs(totalUSD, config.exchangeRate);

  if (!isOpen) return null;

  const handleAddLine = () => {
    const pid = productPickerId || simpleProducts[0]?.id;
    const prod = products.find((p) => p.id === pid);
    if (!prod) return;
    setLines((prev) => [
      ...prev,
      {
        productId: prod.id,
        quantity: '1',
        unitCostUSD: String(prod.costUSD || 0),
        updatePrice1USD: '',
        updatePrice2USD: '',
      },
    ]);
    setProductPickerId('');
  };

  const handleUpdateLine = (idx: number, field: keyof DraftLine, value: string) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  };

  const handleRemoveLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const activeSupplierId = supplierId || suppliers[0]?.id;
    if (!activeSupplierId) {
      setError('Debe crear o seleccionar un proveedor primero.');
      return;
    }
    const validItems = lines
      .map((l) => ({
        productId: l.productId,
        quantity: parseFloat(l.quantity) || 0,
        unitCostUSD: parseFloat(l.unitCostUSD) || 0,
        updatePrice1USD: l.updatePrice1USD ? parseFloat(l.updatePrice1USD) : undefined,
        updatePrice2USD: l.updatePrice2USD ? parseFloat(l.updatePrice2USD) : undefined,
      }))
      .filter((i) => i.quantity > 0);

    if (validItems.length === 0) {
      setError('Agregue al menos un producto con cantidad mayor a 0.');
      return;
    }

    addPurchase({
      supplierId: activeSupplierId,
      supplierInvoiceNumber,
      items: validItems,
      taxUSD: taxNum,
      paymentStatus,
      paidAmountUSD: paymentStatus === 'pagada' ? totalUSD : Math.max(0, parseFloat(paidAmountUSD) || 0),
      paymentMethod,
      paymentReference: paymentReference.trim() || undefined,
      registerExpense,
      notes: notes.trim() || undefined,
    });

    setLines([]);
    setSupplierInvoiceNumber('');
    setTaxUSD('0');
    setPaidAmountUSD('0');
    setPaymentReference('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-lg max-h-[94vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="bg-[#02998a] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-black leading-tight">Registrar Compra</h3>
              <span className="text-[10px] text-teal-100 font-bold">
                Costo promedio ponderado automático
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-3.5 space-y-3 overflow-y-auto flex-1 bg-slate-50 text-xs">
          {error && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Supplier & invoice number */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Proveedor *
              </label>
              <select
                value={supplierId || suppliers[0]?.id || ''}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl outline-none font-bold"
              >
                {suppliers.length === 0 ? (
                  <option value="">— Cree un proveedor primero —</option>
                ) : (
                  suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.rif})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  N° Factura / Nota Prov.
                </label>
                <input
                  type="text"
                  value={supplierInvoiceNumber}
                  onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                  placeholder="Ej: 000412"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Impuestos / Flete ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={taxUSD}
                  onChange={(e) => setTaxUSD(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono outline-none"
                />
              </div>
            </div>
          </div>

          {/* Add product line */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Productos de la Compra ({lines.length})
            </span>
            <div className="flex gap-1.5">
              <select
                value={productPickerId || simpleProducts[0]?.id || ''}
                onChange={(e) => setProductPickerId(e.target.value)}
                className="flex-1 p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none min-w-0"
              >
                {simpleProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stock})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddLine}
                className="px-3 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl font-bold flex items-center gap-1 flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </div>

            {lines.length > 0 && (
              <div className="space-y-2 pt-1 max-h-56 overflow-y-auto">
                {lines.map((line, idx) => {
                  const prod = products.find((p) => p.id === line.productId);
                  if (!prod) return null;
                  const qty = parseFloat(line.quantity) || 0;
                  const cost = parseFloat(line.unitCostUSD) || 0;
                  const previewAvg = calcWeightedAverageCost(prod.stock, prod.costUSD, qty, cost);
                  return (
                    <div
                      key={`${line.productId}-${idx}`}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 block truncate">{prod.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Costo act: {formatUSD(prod.costUSD)} → Promedio:{' '}
                            <strong className="text-[#02998a]">{formatUSD(previewAvg)}</strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        <div>
                          <label className="text-[9px] text-slate-400 font-bold block">Cant.</label>
                          <input
                            type="number"
                            step="any"
                            min="0.001"
                            value={line.quantity}
                            onChange={(e) => handleUpdateLine(idx, 'quantity', e.target.value)}
                            className="w-full p-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 font-bold block">Costo $</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.unitCostUSD}
                            onChange={(e) => handleUpdateLine(idx, 'unitCostUSD', e.target.value)}
                            className="w-full p-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 font-bold block">Nuevo P1</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder={String(prod.priceUSD)}
                            value={line.updatePrice1USD}
                            onChange={(e) => handleUpdateLine(idx, 'updatePrice1USD', e.target.value)}
                            className="w-full p-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 font-bold block">Nuevo P2</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder={prod.price2USD ? String(prod.price2USD) : '-'}
                            value={line.updatePrice2USD}
                            onChange={(e) => handleUpdateLine(idx, 'updatePrice2USD', e.target.value)}
                            className="w-full p-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment status & auto-expense */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPaymentStatus('pagada')}
                className={`py-2 rounded-xl font-bold border text-xs ${
                  paymentStatus === 'pagada'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                Pagada de Contado
              </button>
              <button
                type="button"
                onClick={() => setPaymentStatus('credito_pendiente')}
                className={`py-2 rounded-xl font-bold border text-xs ${
                  paymentStatus === 'credito_pendiente'
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                A Crédito / Parcial
              </button>
            </div>

            {paymentStatus === 'credito_pendiente' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Abono Inicial ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={paidAmountUSD}
                  onChange={(e) => setPaidAmountUSD(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Método Pago
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
                >
                  <option value="efectivo_usd">Efectivo ($)</option>
                  <option value="zelle">Zelle ($)</option>
                  <option value="efectivo_bs">Efectivo (Bs)</option>
                  <option value="pago_movil">Pago Móvil (Bs)</option>
                  <option value="punto_venta">Punto / Tarjeta</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Referencia
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Opcional"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={registerExpense}
                onChange={(e) => setRegisterExpense(e.target.checked)}
                className="w-4 h-4 accent-[#02998a]"
              />
              <span className="font-bold text-slate-700 text-[11px]">
                Registrar automáticamente como egreso (GAS-) en Finanzas
              </span>
            </label>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas u observaciones..."
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl outline-none"
            />
          </div>

          {/* Totals summary */}
          <div className="bg-slate-900 text-white rounded-2xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Compra</span>
              <span className="font-mono font-black text-lg text-emerald-400">{formatUSD(totalUSD)}</span>
            </div>
            <div className="text-right font-mono">
              <span className="text-[10px] text-amber-300 font-bold block">{formatBS(totalBS)}</span>
              {paymentStatus === 'credito_pendiente' && (
                <span className="text-[10px] text-rose-300 font-bold">
                  Por pagar: {formatUSD(Math.max(0, totalUSD - (parseFloat(paidAmountUSD) || 0)))}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={lines.length === 0 || suppliers.length === 0}
              className="py-2.5 bg-[#02998a] hover:bg-teal-700 disabled:opacity-50 text-white font-black rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Ingresar Stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
