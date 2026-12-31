import React, { useState, useMemo } from 'react';
import { Wallet, X, Check, Clock, Receipt } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Supplier } from '../../types';
import { formatBS, formatDateTime, formatUSD, PAYMENT_METHOD_NAMES, toBs } from '../../utils/formatters';

interface MobileSupplierLedgerModalProps {
  supplier: Supplier | null;
  onClose: () => void;
}

export const MobileSupplierLedgerModal: React.FC<MobileSupplierLedgerModalProps> = ({
  supplier,
  onClose,
}) => {
  const { purchases, supplierPayments, registerSupplierPayment, config } = useApp();

  const [amountUSD, setAmountUSD] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo_usd');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [registerExpense, setRegisterExpense] = useState(true);

  const supPurchases = useMemo(
    () =>
      supplier
        ? purchases.filter((p) => p.supplierId === supplier.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        : [],
    [purchases, supplier]
  );

  const supPayments = useMemo(
    () =>
      supplier
        ? supplierPayments.filter((p) => p.supplierId === supplier.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        : [],
    [supplierPayments, supplier]
  );

  if (!supplier) return null;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountUSD) || 0;
    if (amt <= 0) return;
    registerSupplierPayment({
      supplierId: supplier.id,
      amountUSD: amt,
      paymentMethod,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
      registerExpense,
    });
    setAmountUSD('');
    setReference('');
    setNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-md max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="bg-[#1e5aa0] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Wallet className="w-5 h-5 text-amber-300 flex-shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase text-blue-200 block">
                Cuenta Corriente Proveedor
              </span>
              <h3 className="text-sm font-black truncate">{supplier.name}</h3>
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

        <div className="p-3.5 overflow-y-auto flex-1 space-y-3 bg-slate-50 text-xs">
          {/* Payable balance */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Saldo por Pagar
              </span>
              <span className={`font-mono font-black text-xl ${supplier.currentPayableUSD > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatUSD(supplier.currentPayableUSD)}
              </span>
            </div>
            <div className="text-right font-mono text-[11px] font-bold text-amber-800">
              {formatBS(toBs(supplier.currentPayableUSD, config.exchangeRate))}
            </div>
          </div>

          {/* Register payment form */}
          {supplier.currentPayableUSD > 0 && (
            <form onSubmit={handlePay} className="bg-amber-50 border border-amber-300 rounded-2xl p-3 space-y-2">
              <span className="font-black text-amber-900 uppercase text-[10px] block">
                Registrar Abono (FIFO a compras antiguas)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-amber-900 block">Monto ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amountUSD}
                    onChange={(e) => setAmountUSD(e.target.value)}
                    placeholder={supplier.currentPayableUSD.toFixed(2)}
                    className="w-full p-2 bg-white border border-amber-300 rounded-xl font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-amber-900 block">Método</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full p-2 bg-white border border-amber-300 rounded-xl outline-none"
                  >
                    <option value="efectivo_usd">Efectivo $</option>
                    <option value="zelle">Zelle $</option>
                    <option value="efectivo_bs">Efectivo Bs</option>
                    <option value="pago_movil">Pago Móvil</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Referencia"
                  className="w-full p-2 bg-white border border-amber-300 rounded-xl font-mono outline-none"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Nota"
                  className="w-full p-2 bg-white border border-amber-300 rounded-xl outline-none"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={registerExpense}
                  onChange={(e) => setRegisterExpense(e.target.checked)}
                  className="w-4 h-4 accent-[#1e5aa0]"
                />
                <span className="text-[11px] font-bold text-amber-950">
                  Generar gasto automático en Finanzas
                </span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAmountUSD(supplier.currentPayableUSD.toFixed(2))}
                  className="px-3 py-2 bg-white border border-amber-400 text-amber-900 rounded-xl font-bold text-[11px]"
                >
                  Total
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Registrar Abono</span>
                </button>
              </div>
            </form>
          )}

          {/* Purchases list */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
              <Receipt className="w-3 h-3" /> Historial de Compras ({supPurchases.length})
            </span>
            {supPurchases.length === 0 ? (
              <p className="text-center text-slate-400 py-3">Sin compras registradas.</p>
            ) : (
              supPurchases.map((p) => (
                <div key={p.id} className="bg-white rounded-xl p-2.5 border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-[#1e5aa0]">{p.purchaseNumber}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          p.paymentStatus === 'pagada'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.paymentStatus === 'anulada'
                            ? 'bg-slate-200 text-slate-500 line-through'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {p.paymentStatus === 'pagada' ? 'Pagada' : p.paymentStatus === 'anulada' ? 'Anulada' : 'Pendiente'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                      <Clock className="w-3 h-3" /> {formatDateTime(p.date)}
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-black text-slate-800">{formatUSD(p.totalUSD)}</div>
                    {p.dueAmountUSD > 0 && p.paymentStatus !== 'anulada' && (
                      <div className="text-[10px] font-bold text-rose-600">
                        Debe: {formatUSD(p.dueAmountUSD)}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payments list */}
          {supPayments.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-slate-500">
                Abonos Realizados ({supPayments.length})
              </span>
              {supPayments.map((pay) => (
                <div key={pay.id} className="bg-emerald-50 rounded-xl p-2 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-emerald-900 block">
                      {PAYMENT_METHOD_NAMES[pay.paymentMethod] || pay.paymentMethod}
                    </span>
                    <span className="text-[10px] text-emerald-700">{formatDateTime(pay.date)}</span>
                  </div>
                  <div className="text-right font-mono font-black text-emerald-700">
                    -{formatUSD(pay.amountUSD)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
