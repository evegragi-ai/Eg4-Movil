import React, { useState, useEffect } from 'react';
import { RotateCcw, X, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, Sale } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';

interface MobileSaleReturnModalProps {
  isOpen: boolean;
  preselectedSale?: Sale | null;
  preselectedProduct?: Product | null;
  onClose: () => void;
}

export const MobileSaleReturnModal: React.FC<MobileSaleReturnModalProps> = ({
  isOpen,
  preselectedSale,
  preselectedProduct,
  onClose,
}) => {
  const { products, sales, addSaleReturn, config } = useApp();

  const [type, setType] = useState<'devolucion_cliente' | 'devolucion_proveedor' | 'cambio_mercancia'>('devolucion_cliente');
  const [saleId, setSaleId] = useState<string>(preselectedSale?.id || '');
  const [productId, setProductId] = useState<string>(preselectedProduct?.id || products[0]?.id || '');
  const [customerName, setCustomerName] = useState<string>(preselectedSale?.customerName || '');
  const [quantity, setQuantity] = useState<string>('1');
  const [priceUSD, setPriceUSD] = useState<string>(
    preselectedProduct ? preselectedProduct.priceUSD.toString() : '0'
  );
  const [refundMethod, setRefundMethod] = useState<string>('efectivo_usd');
  const [reason, setReason] = useState<string>('Producto con defecto o falla');
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setType('devolucion_cliente');
      setSaleId(preselectedSale?.id || '');
      if (preselectedSale && preselectedSale.items.length > 0) {
        const first = preselectedSale.items[0];
        setProductId(first.productId);
        setPriceUSD(first.priceUSD.toString());
        setQuantity(first.quantity.toString());
        setCustomerName(preselectedSale.customerName);
      } else {
        const fallbackProd = preselectedProduct || products[0];
        setProductId(fallbackProd?.id || '');
        setPriceUSD(fallbackProd ? fallbackProd.priceUSD.toString() : '0');
        setQuantity('1');
        setCustomerName('');
      }
      setRefundMethod('efectivo_usd');
      setReason('Producto con defecto o falla');
      setNotes('');
      setErrorMsg(null);
    }
  }, [isOpen, preselectedSale?.id, preselectedProduct?.id]);

  if (!isOpen) return null;

  const activeSale = sales.find((s) => s.id === saleId) || preselectedSale;
  const activeProduct = products.find((p) => p.id === productId) || preselectedProduct || products[0];

  const qty = parseFloat(quantity) || 0;
  const unitPrice = parseFloat(priceUSD) || activeProduct?.priceUSD || 0;
  const totalRefundUSD = Number((qty * unitPrice).toFixed(2));
  const totalRefundBS = toBs(totalRefundUSD, config.exchangeRate);

  const handleSaleSelect = (id: string) => {
    setSaleId(id);
    const s = sales.find((sale) => sale.id === id);
    if (s) {
      setCustomerName(s.customerName);
      if (s.items.length > 0) {
        setProductId(s.items[0].productId);
        setPriceUSD(s.items[0].priceUSD.toString());
        setQuantity(s.items[0].quantity.toString());
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!activeProduct) return;
    if (qty <= 0) {
      setErrorMsg('La cantidad a devolver debe ser mayor a 0.');
      return;
    }

    addSaleReturn({
      type,
      saleId: activeSale?.id,
      invoiceNumber: activeSale?.invoiceNumber,
      customerId: activeSale?.customerId,
      customerName: customerName.trim() || activeSale?.customerName || 'Cliente mostrador',
      items: [
        {
          productId: activeProduct.id,
          productCode: activeProduct.code,
          productName: activeProduct.name,
          quantity: qty,
          priceUSD: unitPrice,
          subtotalUSD: totalRefundUSD,
          unit: activeProduct.unit,
          isComposite: activeProduct.isComposite,
          components: activeProduct.components,
        },
      ],
      totalRefundUSD,
      totalRefundBS,
      refundMethod: type === 'cambio_mercancia' ? 'cambio_producto' : refundMethod,
      reason,
      notes: notes.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-bold text-sm">Registrar Devolución</h3>
              <p className="text-[10px] text-blue-200">
                {type === 'devolucion_proveedor' ? 'Descuenta stock hacia proveedor' : 'Reintegra stock al catálogo'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs bg-slate-50">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl text-center font-bold text-[11px]">
            <button
              type="button"
              onClick={() => setType('devolucion_cliente')}
              className={`py-1.5 rounded-lg transition ${
                type === 'devolucion_cliente' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-slate-500'
              }`}
            >
              Cliente
            </button>
            <button
              type="button"
              onClick={() => {
                setType('cambio_mercancia');
                setRefundMethod('cambio_producto');
              }}
              className={`py-1.5 rounded-lg transition ${
                type === 'cambio_mercancia' ? 'bg-white text-[#02998a] shadow-xs' : 'text-slate-500'
              }`}
            >
              Cambio
            </button>
            <button
              type="button"
              onClick={() => setType('devolucion_proveedor')}
              className={`py-1.5 rounded-lg transition ${
                type === 'devolucion_proveedor' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              Proveedor
            </button>
          </div>

          {/* Previous sale picker if client return */}
          {sales.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Factura o Ticket Previo (Opcional):
              </label>
              <select
                value={saleId}
                onChange={(e) => handleSaleSelect(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 outline-none"
              >
                <option value="">-- Sin vincular (Directo) --</option>
                {sales.slice(0, 20).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.invoiceNumber} • {s.customerName} (${s.totalUSD.toFixed(2)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Producto a Reintegrar:</label>
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                const p = products.find((prod) => prod.id === e.target.value);
                if (p) setPriceUSD(p.priceUSD.toString());
              }}
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad Devuelta:</label>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Precio Reembolso ($):</label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={priceUSD}
                onChange={(e) => setPriceUSD(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          {/* Total refund banner */}
          <div className="p-3 bg-slate-900 text-white rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] text-teal-400 font-bold uppercase block">Reembolso Total:</span>
              <span className="text-sm font-black font-mono text-emerald-400">{formatUSD(totalRefundUSD)}</span>
            </div>
            <div className="text-right font-mono text-xs text-amber-300 font-bold">
              {formatBS(totalRefundBS)}
            </div>
          </div>

          {type === 'devolucion_cliente' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Método de Reembolso:</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs outline-none"
              >
                <option value="efectivo_usd">Efectivo ($)</option>
                <option value="efectivo_bs">Efectivo (Bs)</option>
                <option value="pago_movil">Pago Móvil (Bs)</option>
                <option value="credito_favor">Saldo / Abono a Deuda del Cliente</option>
                <option value="cambio_producto">Cambio de Mercancía</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Motivo:</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Notas (Opcional):</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalle adicional..."
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl font-bold text-xs shadow-xs active:scale-95"
            >
              {type === 'devolucion_proveedor' ? 'Descontar Stock' : 'Restablecer Stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
