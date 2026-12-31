import React, { useState, useEffect } from 'react';
import { Clock, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatBS, formatUSD, toBs, toUSD, PAYMENT_METHOD_NAMES, formatDateTime } from '../../utils/formatters';

interface MobileCreditLedgerModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onReceiptReady?: (receiptData: any) => void;
}

export const MobileCreditLedgerModal: React.FC<MobileCreditLedgerModalProps> = ({
  customer,
  isOpen,
  onClose,
  onReceiptReady,
}) => {
  const { config, sales, creditPayments, registerCreditPayment } = useApp();

  const [amountInput, setAmountInput] = useState<string>('');
  const [currencyMode, setCurrencyMode] = useState<'USD' | 'BS'>('USD');
  const [paymentMethod, setPaymentMethod] = useState<string>('efectivo_usd');
  const [reference, setReference] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [confirmOverpay, setConfirmOverpay] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setAmountInput('');
      setReference('');
      setNotes('');
      setConfirmOverpay(false);
    }
  }, [isOpen, customer?.id]);

  if (!isOpen || !customer) return null;

  const debtUSD = customer.currentDebtUSD;
  const debtBS = toBs(debtUSD, config.exchangeRate);
  const customerPayments = creditPayments.filter((cp) => cp.customerId === customer.id);

  const commitPayment = (amountUSD: number, amountBS: number) => {
    const prevDebt = debtUSD;
    const nextDebt = Math.max(0, Number((prevDebt - amountUSD).toFixed(2)));

    registerCreditPayment(customer.id, amountUSD, paymentMethod, reference.trim() || undefined, notes.trim() || undefined);

    if (onReceiptReady) {
      onReceiptReady({
        customerName: customer.name,
        customerDoc: `${customer.docType}-${customer.docNumber}`,
        amountUSD,
        amountBS,
        method: PAYMENT_METHOD_NAMES[paymentMethod] || paymentMethod,
        reference: reference.trim() || undefined,
        date: new Date().toISOString(),
        previousDebtUSD: prevDebt,
        newDebtUSD: nextDebt,
      });
    }

    setConfirmOverpay(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amountInput);
    if (isNaN(val) || val <= 0) return;

    const amountUSD = currencyMode === 'USD' ? val : toUSD(val, config.exchangeRate);
    const amountBS = toBs(amountUSD, config.exchangeRate);

    if (amountUSD > debtUSD + 0.009 && !confirmOverpay) {
      setConfirmOverpay(true);
      return;
    }

    commitPayment(amountUSD, amountBS);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-lg max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">Cuenta de Crédito & Abonos</h3>
              <p className="text-[10px] text-blue-200 truncate max-w-[240px]">
                {customer.name} ({customer.docType}-{customer.docNumber})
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

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs bg-slate-50 flex-1">
          {/* Debt Summary Banner */}
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                Deuda Total Pendiente:
              </span>
              <div className="text-2xl font-black text-rose-600 font-mono mt-0.5">
                {formatUSD(debtUSD)}
              </div>
              <div className="text-xs font-bold text-amber-800 font-mono">
                {formatBS(debtBS)}
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Límite Aprobado:</span>
              <span className="font-bold font-mono text-slate-700 text-sm">
                {formatUSD(customer.creditLimitUSD)}
              </span>
            </div>
          </div>

          {/* Abono Form if debt > 0 */}
          {debtUSD > 0 ? (
            <form onSubmit={handleSubmit} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800 uppercase">Registrar Nuevo Abono</span>
                <button
                  type="button"
                  onClick={() => setAmountInput(currencyMode === 'USD' ? debtUSD.toFixed(2) : debtBS.toFixed(2))}
                  className="text-[10px] text-[#02998a] font-bold hover:underline"
                >
                  Pagar Total ({formatUSD(debtUSD)})
                </button>
              </div>

              {/* Currency toggle */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-600">Moneda a recibir:</span>
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrencyMode('USD');
                      const v = parseFloat(amountInput);
                      if (v && currencyMode === 'BS') setAmountInput(toUSD(v, config.exchangeRate).toFixed(2));
                    }}
                    className={`px-3 py-1 rounded text-[10px] font-bold transition ${
                      currencyMode === 'USD' ? 'bg-[#1e5aa0] text-white shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    $ Dólares
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrencyMode('BS');
                      const v = parseFloat(amountInput);
                      if (v && currencyMode === 'USD') setAmountInput(toBs(v, config.exchangeRate).toFixed(2));
                    }}
                    className={`px-3 py-1 rounded text-[10px] font-bold transition ${
                      currencyMode === 'BS' ? 'bg-[#02998a] text-white shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Bs. Bolívares
                  </button>
                </div>
              </div>

              {/* Amount input */}
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs font-bold text-slate-400 font-mono">
                  {currencyMode === 'USD' ? '$' : 'Bs.'}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  placeholder="0.00"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-lg font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              {/* Payment method */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Método</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="efectivo_usd">Efectivo Divisas ($)</option>
                    <option value="efectivo_bs">Efectivo Bolívares (Bs)</option>
                    <option value="pago_movil">Pago Móvil (Bs)</option>
                    <option value="punto_venta">Punto de Venta (Bs)</option>
                    <option value="zelle">Zelle ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Referencia</label>
                  <input
                    type="text"
                    placeholder="Ref. o recibo..."
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Notas (Opcional)</label>
                <input
                  type="text"
                  placeholder="Observación del abono..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              {confirmOverpay && (
                <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-[11px] text-amber-900 space-y-2">
                  <div className="flex items-start gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>El monto supera la deuda pendiente ({formatUSD(debtUSD)}). ¿Desea registrar el abono de todas formas?</span>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setConfirmOverpay(false)}
                      className="px-3 py-1 bg-white border border-amber-300 rounded-lg font-bold text-slate-700"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-amber-500 text-slate-950 rounded-lg font-black"
                    >
                      Sí, Registrar
                    </button>
                  </div>
                </div>
              )}

              {!confirmOverpay && (
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#02998a] hover:bg-[#008779] text-white font-bold rounded-xl text-xs shadow-xs transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-200" />
                  <span>Registrar Abono y Emitir Comprobante</span>
                </button>
              )}
            </form>
          ) : (
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 text-center text-emerald-800 space-y-1">
              <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
              <span className="font-bold text-sm block">¡Cliente Solvente!</span>
              <p className="text-[11px] text-emerald-700">No presenta saldos pendientes por cobrar en este momento.</p>
            </div>
          )}

          {/* History of Payments & Credit Sales */}
          <div className="space-y-3">
            <span className="font-bold text-xs text-slate-700 uppercase tracking-wide block">
              Historial de Abonos Recibidos ({customerPayments.length}):
            </span>

            {customerPayments.length === 0 ? (
              <p className="text-slate-400 text-xs italic">No hay abonos registrados para este cliente.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {customerPayments.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-800">{PAYMENT_METHOD_NAMES[p.paymentMethod] || p.paymentMethod}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {formatDateTime(p.date)} {p.reference ? `• Ref: ${p.reference}` : ''}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="font-black text-emerald-700 block">+{formatUSD(p.amountUSD)}</span>
                      <span className="text-[10px] text-amber-700">{formatBS(p.amountBS)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
