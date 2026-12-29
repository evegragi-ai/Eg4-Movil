import React, { useState } from 'react';
import { RotateCcw, X, AlertTriangle, CheckCircle } from 'lucide-react';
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

  const [type, setType] = useState<'devolucion_cliente' | 'devolucion_proveedor'>('devolucion_cliente');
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
    if (!activeProduct) return;
    if (qty <= 0) {
      alert('La cantidad a devolver debe ser mayor a 0');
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
        },
      ],
      totalRefundUSD,
      totalRefundBS,
      refundMethod,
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
              <p className="text-[10px] text-blue-200">Reintegra stock al catálogo</p>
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
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl text-center font-bold">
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
              onClick={() => setType('devolucion_proveedor')}
              className={`py-1.5 rounded-lg transition ${
                type === 'devolucion_proveedor' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-slate-500'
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
                min="0.01"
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
              Restablecer Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
