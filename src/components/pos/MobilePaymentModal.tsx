import React, { useState, useMemo, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  Coins,
  Smartphone,
  Clock,
  CheckCircle,
  X,
  Share2,
  Printer,
  FileText,
  AlertCircle,
  Plus,
  Trash2,
  Receipt,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentEntry } from '../../types';
import {
  formatBS,
  formatUSD,
  PAYMENT_METHOD_NAMES,
  toBs,
  toUSD,
} from '../../utils/formatters';

interface MobilePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const MobilePaymentModal: React.FC<MobilePaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    cartTotals,
    config,
    selectedCustomer,
    completeSale,
    setPrintPreviewSale,
    applyTax1,
    applyTax2,
    setTaxMode,
    isLandscape,
  } = useApp();

  const isSingleCurrency = config.currencyMode === 'single';
  const currencySymbol = isSingleCurrency
    ? config.singleCurrencySymbol || '$'
    : config.currencySymbolUSD || '$';

  const totalUSD = cartTotals.totalUSD;
  const rate = config.exchangeRate;

  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<string>('efectivo_usd');
  const [amountInput, setAmountInput] = useState<string>(totalUSD.toFixed(2));
  const [currencyMode, setCurrencyMode] = useState<'USD' | 'BS'>('USD');
  const [reference, setReference] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [isCreditSale, setIsCreditSale] = useState<boolean>(false);
  const [docFormat, setDocFormat] = useState<'ticket' | 'factura' | 'nota_entrega' | 'sin_imprimir'>(
    config.defaultPrintFormat === 'carta' ? 'factura' : config.defaultPrintFormat === 'sin_imprimir' ? 'sin_imprimir' : 'ticket'
  );
  const [discountUSD, setDiscountUSD] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const finalTotalUSD = Math.max(0, Number((totalUSD - discountUSD).toFixed(2)));
  const finalTotalBS = toBs(finalTotalUSD, rate);

  const totalPaidUSD = useMemo(
    () => Number(payments.reduce((acc, p) => acc + p.amountUSD, 0).toFixed(2)),
    [payments]
  );
  const totalPaidBS = toBs(totalPaidUSD, rate);

  const remainingUSD = Math.max(0, Number((finalTotalUSD - totalPaidUSD).toFixed(2)));
  const remainingBS = toBs(remainingUSD, rate);

  const numericInputVal = parseFloat(amountInput) || 0;
  const currentTenderUSD = currencyMode === 'USD' ? numericInputVal : toUSD(numericInputVal, rate);
  const effectivePaidUSD = payments.length > 0 ? totalPaidUSD : Number(currentTenderUSD.toFixed(2));

  const changeUSD = Math.max(0, Number((effectivePaidUSD - finalTotalUSD).toFixed(2)));
  const changeBS = toBs(changeUSD, rate);

  // Available payment methods
  const paymentMethodsList = useMemo(() => {
    const base = [
      { id: 'efectivo_usd', label: 'Efectivo $', currency: 'USD', icon: DollarSign },
      { id: 'efectivo_bs', label: 'Efectivo Bs.', currency: 'BS', icon: Coins },
      { id: 'pago_movil', label: 'Pago Móvil', currency: 'BS', icon: Smartphone },
      { id: 'punto_venta', label: 'Punto Venta', currency: 'BS', icon: CreditCard },
      { id: 'zelle', label: 'Zelle $', currency: 'USD', icon: DollarSign },
      { id: 'biopago', label: 'BioPago', currency: 'BS', icon: Smartphone },
    ];

    const configured = config.paymentMethods || [];
    const filtered = base
      .map((b) => {
        const found = configured.find((c) => c.id === b.id);
        return found ? { ...b, label: found.name || b.label, enabled: found.enabled } : b;
      })
      .filter((b: any) => b.enabled !== false);

    if (selectedCustomer && !selectedCustomer.isGeneric) {
      filtered.push({
        id: 'credito',
        label: 'A Crédito',
        currency: 'USD',
        icon: Clock,
      });
    }

    return filtered;
  }, [config.paymentMethods, selectedCustomer]);

  useEffect(() => {
    if (paymentMethodsList.length > 0 && !paymentMethodsList.some((m) => m.id === selectedMethod)) {
      setSelectedMethod(paymentMethodsList[0].id);
    }
  }, [paymentMethodsList, selectedMethod]);

  if (!isOpen) return null;

  const handleSelectMethod = (methodId: string, cur: string) => {
    setSelectedMethod(methodId);
    setErrorMessage(null);
    const balance = payments.length > 0 ? remainingUSD : finalTotalUSD;
    if (cur === 'USD') {
      setCurrencyMode('USD');
      setAmountInput(balance.toFixed(2));
    } else {
      setCurrencyMode('BS');
      setAmountInput(toBs(balance, rate).toFixed(2));
    }
  };

  const handleAddPaymentToMix = () => {
    setErrorMessage(null);
    const val = parseFloat(amountInput);
    if (isNaN(val) || val <= 0) {
      setErrorMessage('Por favor ingrese un monto mayor a 0 para agregar al desglose.');
      return;
    }

    let amtUSD = 0;
    let amtBS = 0;

    if (currencyMode === 'USD') {
      amtUSD = Number(val.toFixed(2));
      amtBS = toBs(amtUSD, rate);
    } else {
      amtBS = Number(val.toFixed(2));
      amtUSD = Number(toUSD(amtBS, rate).toFixed(2));
    }

    if (selectedMethod === 'credito') {
      setIsCreditSale(true);
    }

    const newPayment: PaymentEntry = {
      method: selectedMethod,
      amountUSD: amtUSD,
      amountBS: amtBS,
      reference: reference.trim() || undefined,
      notes: paymentNote.trim() || undefined,
    };

    const nextPayments = [...payments, newPayment];
    setPayments(nextPayments);

    const nextTotalPaid = Number(nextPayments.reduce((acc, p) => acc + p.amountUSD, 0).toFixed(2));
    const nextRemaining = Math.max(0, Number((finalTotalUSD - nextTotalPaid).toFixed(2)));

    if (nextRemaining > 0) {
      setAmountInput(currencyMode === 'USD' ? nextRemaining.toFixed(2) : toBs(nextRemaining, rate).toFixed(2));
    } else {
      setAmountInput('0.00');
    }

    setReference('');
    setPaymentNote('');
  };

  const handleRemovePayment = (index: number) => {
    setErrorMessage(null);
    setPayments((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((p) => p.method === 'credito')) {
        setIsCreditSale(false);
      }
      const paid = Number(next.reduce((acc, p) => acc + p.amountUSD, 0).toFixed(2));
      const rem = Math.max(0, Number((finalTotalUSD - paid).toFixed(2)));
      setAmountInput(currencyMode === 'USD' ? rem.toFixed(2) : toBs(rem, rate).toFixed(2));
      return next;
    });
  };

  const handleQuickKeypad = (char: string) => {
    setErrorMessage(null);
    if (char === 'C') {
      setAmountInput('');
      return;
    }
    if (char === 'EXACT') {
      const balance = payments.length > 0 ? remainingUSD : finalTotalUSD;
      setAmountInput(currencyMode === 'USD' ? balance.toFixed(2) : toBs(balance, rate).toFixed(2));
      return;
    }
    if (char === '.' && amountInput.includes('.')) return;
    setAmountInput((prev) => (prev === '0.00' || prev === '0' ? char : prev + char));
  };

  const handleQuickPresetCash = (valUSD: number) => {
    if (currencyMode === 'USD') {
      setAmountInput(valUSD.toString());
    } else {
      setAmountInput(toBs(valUSD, rate).toString());
    }
  };

  const handleProcessSale = (forcedFormat?: 'ticket' | 'factura' | 'nota_entrega' | 'sin_imprimir') => {
    setErrorMessage(null);
    let finalPayments = [...payments];

    if (finalPayments.length === 0) {
      const isUSD = currencyMode === 'USD';
      const amtUSD = isUSD ? numericInputVal : toUSD(numericInputVal, rate);
      const amtBS = isUSD ? toBs(numericInputVal, rate) : numericInputVal;

      if (amtUSD <= 0) {
        setErrorMessage('Ingrese un monto válido para procesar el cobro.');
        return;
      }

      finalPayments = [
        {
          method: selectedMethod,
          amountUSD: Number(amtUSD.toFixed(2)),
          amountBS: Number(amtBS.toFixed(2)),
          reference: reference.trim() || undefined,
          notes: paymentNote.trim() || undefined,
        },
      ];
    }

    const realMoneyPaid = Number(
      finalPayments
        .filter((p) => p.method !== 'credito')
        .reduce((acc, p) => acc + p.amountUSD, 0)
        .toFixed(2)
    );

    if (realMoneyPaid < finalTotalUSD - 0.009 && (!selectedCustomer || selectedCustomer.isGeneric)) {
      setErrorMessage(
        `El monto pagado (${formatUSD(realMoneyPaid)}) no cubre el total (${formatUSD(finalTotalUSD)}). El crédito solo está disponible para clientes registrados.`
      );
      return;
    }

    const formatToUse = forcedFormat !== undefined ? forcedFormat : docFormat;
    const completed = completeSale({
      payments: finalPayments,
      isCredit: isCreditSale || (realMoneyPaid < finalTotalUSD - 0.009 && !selectedCustomer.isGeneric),
      docType: formatToUse,
      notes: notes.trim() || undefined,
      discountUSD,
    });

    if (formatToUse !== 'sin_imprimir') {
      setPrintPreviewSale({
        sale: completed,
        format: formatToUse === 'factura' ? 'carta' : 'ticket',
      });
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div
        className={`bg-white border-2 border-slate-300 w-full rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 transition-all ${
          isLandscape ? 'max-w-4xl max-h-[96vh]' : 'max-w-lg max-h-[96vh]'
        }`}
      >
        {/* Top Header */}
        <div className="bg-[#1e5aa0] text-white p-3 sm:p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-blue-200 block">
                Cobro Móvil Rápido {isLandscape ? '• Modo Horizontal' : ''}
              </span>
              <div className="text-xl sm:text-2xl font-black font-mono leading-tight">
                {isSingleCurrency ? `${currencySymbol} ${finalTotalUSD.toFixed(2)}` : formatUSD(finalTotalUSD)}
                {!isSingleCurrency && (
                  <span className="text-xs font-mono font-bold text-amber-300 ml-2">
                    ({formatBS(finalTotalBS)})
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-sm transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content body: 2 columns in landscape, 1 column in portrait */}
        <div
          className={`p-3 sm:p-4 overflow-y-auto flex-1 bg-slate-50 text-xs ${
            isLandscape ? 'grid grid-cols-2 gap-4' : 'space-y-3.5'
          }`}
        >
          {errorMessage && (
            <div className={`p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-2 text-xs font-bold animate-in fade-in ${isLandscape ? 'col-span-2' : ''}`}>
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* LEFT COLUMN (or top section in portrait) */}
          <div className="space-y-3">
            {/* Payment Methods Touch Carousel */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                1. Forma de Pago:
              </label>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {paymentMethodsList.map((m) => {
                  const Icon = m.icon;
                  const isSelected = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMethod(m.id, m.currency)}
                      className={`min-w-[76px] py-1.5 px-2 rounded-xl text-center font-bold text-xs transition flex flex-col items-center justify-center gap-1 border cursor-pointer active:scale-95 flex-shrink-0 ${
                        isSelected
                          ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-sm ring-2 ring-blue-300'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-300'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-300' : 'text-slate-500'}`} />
                      <span className="text-[10px] truncate max-w-[72px] block">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount input + currency switch */}
            <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">Monto Recibido:</span>
                {!isSingleCurrency && (
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-300">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrencyMode('USD');
                        const num = parseFloat(amountInput) || 0;
                        if (currencyMode === 'BS') setAmountInput(toUSD(num, rate).toFixed(2));
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono transition cursor-pointer ${
                        currencyMode === 'USD' ? 'bg-[#1e5aa0] text-white' : 'text-slate-600'
                      }`}
                    >
                      $ USD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrencyMode('BS');
                        const num = parseFloat(amountInput) || 0;
                        if (currencyMode === 'USD') setAmountInput(toBs(num, rate).toFixed(2));
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono transition cursor-pointer ${
                        currencyMode === 'BS' ? 'bg-[#02998a] text-white' : 'text-slate-600'
                      }`}
                    >
                      Bs.
                    </button>
                  </div>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-3 top-2 font-mono font-bold text-slate-400 text-sm">
                  {isSingleCurrency ? currencySymbol : currencyMode === 'USD' ? '$' : 'Bs.'}
                </span>
                <input
                  type="number"
                  step="any"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border-2 border-slate-300 focus:border-[#02998a] rounded-xl font-mono text-lg font-black text-slate-900 outline-none shadow-inner"
                  placeholder="0.00"
                />
              </div>

              {/* Quick cash presets buttons */}
              <div className="grid grid-cols-6 gap-1 pt-0.5">
                {(currencyMode === 'BS' && !isSingleCurrency ? [50, 100, 200, 500, 1000, 2000] : [1, 5, 10, 20, 50, 100]).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleQuickPresetCash(num)}
                    className="py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-[10px] font-mono font-bold text-slate-700 transition active:scale-95 cursor-pointer"
                  >
                    {currencyMode === 'BS' && !isSingleCurrency ? `Bs${num}` : `${isSingleCurrency ? currencySymbol : '$'}${num}`}
                  </button>
                ))}
              </div>

              {/* Quick Numeric keypad toggle */}
              <div className="grid grid-cols-4 gap-1 pt-0.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '.'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleQuickKeypad(k)}
                    className={`py-1.5 rounded-lg font-mono font-bold text-xs transition active:scale-95 cursor-pointer ${
                      k === 'C'
                        ? 'bg-rose-100 text-rose-700 border border-rose-300'
                        : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              {/* Add to mixed payment */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={handleAddPaymentToMix}
                  className="w-full py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 border border-amber-500 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Agregar al Pago Mixto (Combinar)</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (or lower section in portrait) */}
          <div className="space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              {/* Mixed payments breakdown if any */}
              {payments.length > 0 && (
                <div className="bg-white rounded-2xl p-2.5 border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <span className="font-bold text-xs text-[#1e5aa0] uppercase">
                      Desglose de Pagos ({payments.length}):
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Abonado: {formatUSD(totalPaidUSD)}
                    </span>
                  </div>

                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {payments.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-800">{PAYMENT_METHOD_NAMES[p.method] || p.method}</span>
                          {p.reference && (
                            <span className="text-[10px] text-slate-400 font-mono block">Ref: {p.reference}</span>
                          )}
                          {p.notes && (
                            <span className="text-[10px] text-blue-700 italic block">{p.notes}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right font-mono">
                            <span className="font-black text-emerald-700 block">{formatUSD(p.amountUSD)}</span>
                            <span className="text-[10px] text-amber-700">{formatBS(p.amountBS)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePayment(idx)}
                            className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 flex items-center justify-between text-xs font-bold border-t border-slate-200">
                    <span>Resta por Cobrar:</span>
                    <span className={`font-mono ${remainingUSD > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                      {remainingUSD > 0 ? `${formatUSD(remainingUSD)} (${formatBS(remainingBS)})` : '✓ 100% Cubierto'}
                    </span>
                  </div>
                </div>
              )}

              {/* Reference & optional note for payment line */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {['pago_movil', 'punto_venta', 'zelle', 'biopago'].includes(selectedMethod) && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                      Referencia Bancaria:
                    </label>
                    <input
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Ej. 129034"
                      className="w-full p-1.5 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                    />
                  </div>
                )}
                <div className={['pago_movil', 'punto_venta', 'zelle', 'biopago'].includes(selectedMethod) ? '' : 'sm:col-span-2'}>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Nota del Pago (Opcional):
                  </label>
                  <input
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="Ej. Billete serial / Banco..."
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                  />
                </div>
              </div>

              {/* Change / Vuelto Card */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-2.5 flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[9px] font-black uppercase text-emerald-800 block">Cambio / Vuelto:</span>
                  <div className="text-lg font-black font-mono text-emerald-700 leading-tight">
                    {formatUSD(changeUSD)}
                  </div>
                </div>
                {!isSingleCurrency && (
                  <div className="text-right font-mono font-bold text-xs text-amber-800">
                    {formatBS(changeBS)}
                  </div>
                )}
              </div>

              {/* Notes field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                  Comentario del Ticket (Opcional):
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Nota en el recibo (ej: Empaque para regalo)..."
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                />
              </div>
            </div>

            {/* In landscape mode, action buttons integrated into right column */}
            {isLandscape && (
              <div className="pt-2 border-t border-slate-200">
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Procesar Transacción:
                </span>
                <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleProcessSale('sin_imprimir')}
                    className="py-2.5 px-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-1 shadow-xs transition active:scale-95 cursor-pointer text-center"
                    title="Cobrar inmediatamente sin imprimir recibo"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-200 flex-shrink-0" />
                    <span className="truncate">Sin Imp.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProcessSale('ticket')}
                    className="py-2.5 px-1 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl flex items-center justify-center gap-1 shadow-xs transition active:scale-95 cursor-pointer text-center"
                    title="Cobrar e imprimir ticket térmico"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                    <span className="truncate">Ticket</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProcessSale('nota_entrega')}
                    className="py-2.5 px-1 bg-[#02998a] hover:bg-teal-700 text-white rounded-xl flex items-center justify-center gap-1 shadow-xs transition active:scale-95 cursor-pointer text-center"
                    title="Cobrar con Nota de Entrega"
                  >
                    <Receipt className="w-3.5 h-3.5 text-teal-100 flex-shrink-0" />
                    <span className="truncate">Nota Ent.</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProcessSale('factura')}
                    className="py-2.5 px-1 bg-slate-800 hover:bg-slate-900 text-white rounded-xl flex items-center justify-center gap-1 shadow-xs transition active:scale-95 cursor-pointer text-center"
                    title="Cobrar e imprimir factura tamaño carta"
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-300 flex-shrink-0" />
                    <span className="truncate">Factura</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions for Portrait mode */}
        {!isLandscape && (
          <div className="p-3 sm:p-4 bg-slate-100 border-t border-slate-300 space-y-2">
            <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleProcessSale('sin_imprimir')}
                className="py-2.5 px-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-xs transition active:scale-95 cursor-pointer text-center"
              >
                <CheckCircle className="w-4 h-4 text-emerald-200" />
                <span className="truncate">Sin Imp.</span>
              </button>

              <button
                type="button"
                onClick={() => handleProcessSale('ticket')}
                className="py-2.5 px-1 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-xs transition active:scale-95 cursor-pointer text-center"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                <span className="truncate">Ticket</span>
              </button>

              <button
                type="button"
                onClick={() => handleProcessSale('nota_entrega')}
                className="py-2.5 px-1 bg-[#02998a] hover:bg-teal-700 text-white rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-xs transition active:scale-95 cursor-pointer text-center"
              >
                <Receipt className="w-4 h-4 text-teal-100" />
                <span className="truncate">Nota Ent.</span>
              </button>

              <button
                type="button"
                onClick={() => handleProcessSale('factura')}
                className="py-2.5 px-1 bg-slate-800 hover:bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-xs transition active:scale-95 cursor-pointer text-center"
              >
                <FileText className="w-4 h-4 text-teal-300" />
                <span className="truncate">Factura</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
