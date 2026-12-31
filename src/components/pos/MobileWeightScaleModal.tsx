import React, { useState, useEffect } from 'react';
import { Scale, X, Check, DollarSign } from 'lucide-react';
import { Product } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';

type ScaleMode = 'grams' | 'kg' | 'amount';

interface MobileWeightScaleModalProps {
  product: Product | null;
  exchangeRate: number;
  isSingleCurrency?: boolean;
  currencySymbol?: string;
  onConfirm: (product: Product, quantityKg: number) => void;
  onClose: () => void;
}

export const MobileWeightScaleModal: React.FC<MobileWeightScaleModalProps> = ({
  product,
  exchangeRate,
  isSingleCurrency = false,
  currencySymbol = '$',
  onConfirm,
  onClose,
}) => {
  const [mode, setMode] = useState<ScaleMode>('grams');
  const [amountCurrency, setAmountCurrency] = useState<'usd' | 'bs'>('usd');
  const [inputVal, setInputVal] = useState<string>('250');

  useEffect(() => {
    if (product) {
      setMode('grams');
      setAmountCurrency('usd');
      setInputVal('250');
    }
  }, [product]);

  if (!product) return null;

  const num = Math.max(0, parseFloat(inputVal) || 0);
  const unitPrice = product.priceUSD > 0 ? product.priceUSD : 0;
  const safeRate = exchangeRate > 0 ? exchangeRate : 1;

  // Calculate quantity in Kg based on active mode
  let qtyKg = 0;
  if (mode === 'grams') {
    qtyKg = Number((num / 1000).toFixed(3));
  } else if (mode === 'kg') {
    qtyKg = Number(num.toFixed(3));
  } else {
    // By money amount (e.g. "dame $2 de queso" or "dame 100 Bs. de jamón")
    if (unitPrice > 0 && num > 0) {
      const targetUSD =
        !isSingleCurrency && amountCurrency === 'bs' ? num / safeRate : num;
      qtyKg = Number((targetUSD / unitPrice).toFixed(3));
      if (qtyKg <= 0) qtyKg = 0.001;
    }
  }

  const totalGrams = Math.round(qtyKg * 1000);
  const subtotalUSD = Number((qtyKg * unitPrice).toFixed(2));
  const subtotalBS = toBs(subtotalUSD, safeRate);

  const presetsGrams = [100, 200, 250, 500, 750, 1000, 1500, 2000];
  const presetsKg = [0.25, 0.5, 1, 1.5, 2, 3, 5, 10];
  const presetsAmountUSD = [1, 2, 3, 5, 10, 15, 20, 25];
  const presetsAmountBS = [50, 100, 200, 300, 500, 1000, 1500, 2000];

  const switchMode = (nextMode: ScaleMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'grams') {
      setInputVal(qtyKg > 0 ? String(Math.round(qtyKg * 1000)) : '250');
    } else if (nextMode === 'kg') {
      setInputVal(qtyKg > 0 ? String(qtyKg) : '1');
    } else {
      if (!isSingleCurrency && amountCurrency === 'bs') {
        setInputVal(subtotalBS > 0 ? String(Number(subtotalBS.toFixed(2))) : '100');
      } else {
        setInputVal(subtotalUSD > 0 ? String(Number(subtotalUSD.toFixed(2))) : '2');
      }
    }
    setMode(nextMode);
  };

  const handleSwitchCurrency = (nextCurr: 'usd' | 'bs') => {
    if (nextCurr === amountCurrency) return;
    if (nextCurr === 'bs') {
      setInputVal(num > 0 ? String(Number(toBs(num, safeRate).toFixed(2))) : '');
    } else {
      setInputVal(num > 0 ? String(Number((num / safeRate).toFixed(2))) : '');
    }
    setAmountCurrency(nextCurr);
  };

  const handleConfirm = () => {
    if (qtyKg <= 0) return;
    onConfirm(product, qtyKg);
    onClose();
  };

  const formattedUnitPrice = isSingleCurrency
    ? `${currencySymbol} ${unitPrice.toFixed(2)}`
    : formatUSD(unitPrice);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden text-slate-800">
        {/* Header */}
        <div className="bg-[#02998a] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Scale className="w-5 h-5 text-amber-300 flex-shrink-0" />
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-100 block">
                Balanza / Pesaje
              </span>
              <h3 className="text-sm font-black truncate">{product.name}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar balanza"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {/* 3 Mode Switcher: Gramos / Kilos / Por Monto */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => switchMode('grams')}
              className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                mode === 'grams' ? 'bg-white text-[#02998a] shadow-xs' : 'text-slate-500'
              }`}
            >
              Gramos (g)
            </button>
            <button
              type="button"
              onClick={() => switchMode('kg')}
              className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                mode === 'kg' ? 'bg-white text-[#02998a] shadow-xs' : 'text-slate-500'
              }`}
            >
              Kilos (Kg)
            </button>
            <button
              type="button"
              onClick={() => switchMode('amount')}
              className={`py-2 rounded-lg font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                mode === 'amount' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Por Monto</span>
            </button>
          </div>

          {/* Input Label + Dual Currency Toggle in Amount mode */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase truncate">
                {mode === 'grams' && 'Peso en Gramos'}
                {mode === 'kg' && 'Peso en Kilogramos'}
                {mode === 'amount' && '¿Cuánto pidió el cliente?'}
              </label>
              <span className="text-[10px] font-mono font-bold text-slate-600 shrink-0">
                {formattedUnitPrice} / {product.unit}
              </span>
            </div>

            {mode === 'amount' && !isSingleCurrency && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchCurrency('usd')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-black transition cursor-pointer ${
                    amountCurrency === 'usd'
                      ? 'bg-amber-500 text-white border-amber-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  En Dólares ($)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchCurrency('bs')}
                  className={`flex-1 py-1.5 rounded-lg border text-[11px] font-black transition cursor-pointer ${
                    amountCurrency === 'bs'
                      ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  En Bolívares (Bs.)
                </button>
              </div>
            )}

            <div className="relative">
              {mode === 'amount' && (
                <span className="absolute left-3 top-3 text-sm font-black text-amber-700 font-mono">
                  {isSingleCurrency
                    ? currencySymbol
                    : amountCurrency === 'bs'
                      ? 'Bs.'
                      : '$'}
                </span>
              )}
              <input
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                autoFocus
                className={`w-full py-2.5 px-3 bg-slate-50 border-2 rounded-xl font-mono text-2xl font-black text-slate-900 outline-none text-center ${
                  mode === 'amount' ? 'border-amber-500 pl-10' : 'border-[#02998a]'
                }`}
                placeholder="0"
              />
              {mode !== 'amount' && (
                <span className="absolute right-3 top-3.5 text-xs font-bold text-slate-400">
                  {mode === 'grams' ? 'g' : 'Kg'}
                </span>
              )}
            </div>

            {mode === 'amount' && (
              <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium leading-snug">
                Ejemplo: si piden &ldquo;dame {isSingleCurrency ? `${currencySymbol}2` : amountCurrency === 'bs' ? 'Bs. 100' : '$2'} de {product.name}&rdquo;, el sistema calcula los gramos exactos a pesar.
              </p>
            )}
          </div>

          {/* Quick Touch Presets */}
          {mode === 'grams' && (
            <div className="grid grid-cols-4 gap-1.5">
              {presetsGrams.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setInputVal(String(g))}
                  className={`py-2 rounded-lg border font-mono text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                    num === g
                      ? 'bg-[#02998a] text-white border-[#02998a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {g >= 1000 ? `${g / 1000}kg` : `${g}g`}
                </button>
              ))}
            </div>
          )}

          {mode === 'kg' && (
            <div className="grid grid-cols-4 gap-1.5">
              {presetsKg.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setInputVal(String(k))}
                  className={`py-2 rounded-lg border font-mono text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                    num === k
                      ? 'bg-[#02998a] text-white border-[#02998a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {k}kg
                </button>
              ))}
            </div>
          )}

          {mode === 'amount' && (
            <div className="grid grid-cols-4 gap-1.5">
              {(!isSingleCurrency && amountCurrency === 'bs'
                ? presetsAmountBS
                : presetsAmountUSD
              ).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setInputVal(String(amt))}
                  className={`py-2 rounded-lg border font-mono text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                    num === amt
                      ? 'bg-amber-600 text-white border-amber-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {isSingleCurrency
                    ? `${currencySymbol}${amt}`
                    : amountCurrency === 'bs'
                      ? `${amt}`
                      : `$${amt}`}
                </button>
              ))}
            </div>
          )}

          {/* Result Preview */}
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                {mode === 'amount' ? 'Pesar en balanza' : 'Cantidad a descontar'}
              </span>
              <span className="font-mono font-black text-base text-slate-900 block leading-tight">
                {totalGrams} g
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-600">
                ({qtyKg.toFixed(3)} {product.unit})
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                Total a cobrar
              </span>
              <div className="font-mono font-black text-lg text-emerald-700 leading-tight">
                {isSingleCurrency
                  ? `${currencySymbol} ${subtotalUSD.toFixed(2)}`
                  : formatUSD(subtotalUSD)}
              </div>
              {!isSingleCurrency && (
                <div className="font-mono text-[10px] font-bold text-amber-800">
                  {formatBS(subtotalBS)}
                </div>
              )}
            </div>
          </div>

          {unitPrice <= 0 && mode === 'amount' && (
            <p className="text-[11px] text-rose-700 font-bold text-center">
              Configure un precio válido para calcular por monto.
            </p>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={qtyKg <= 0}
              onClick={handleConfirm}
              className="py-2.5 bg-[#02998a] hover:bg-teal-700 disabled:opacity-50 text-white font-black rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Agregar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
