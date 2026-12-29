import React, { useState } from 'react';
import { Calculator, X, ArrowLeftRight, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBS, formatUSD, toBs, toUSD } from '../../utils/formatters';

interface QuickCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickCalculatorModal: React.FC<QuickCalculatorModalProps> = ({ isOpen, onClose }) => {
  const { config, updateExchangeRate } = useApp();
  const [usdInput, setUsdInput] = useState<string>('10');
  const [bsInput, setBsInput] = useState<string>((10 * config.exchangeRate).toFixed(2));
  const [editingRate, setEditingRate] = useState<boolean>(false);
  const [rateVal, setRateVal] = useState<string>(config.exchangeRate.toString());

  if (!isOpen) return null;

  const handleUsdChange = (val: string) => {
    setUsdInput(val);
    const n = parseFloat(val);
    if (!isNaN(n)) {
      setBsInput((n * config.exchangeRate).toFixed(2));
    } else {
      setBsInput('0');
    }
  };

  const handleBsChange = (val: string) => {
    setBsInput(val);
    const n = parseFloat(val);
    if (!isNaN(n) && config.exchangeRate > 0) {
      setUsdInput((n / config.exchangeRate).toFixed(2));
    } else {
      setUsdInput('0');
    }
  };

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const r = parseFloat(rateVal);
    if (!isNaN(r) && r > 0) {
      updateExchangeRate(r, 'manual');
      setEditingRate(false);
      const u = parseFloat(usdInput) || 0;
      setBsInput((u * r).toFixed(2));
    }
  };

  const setPresetUSD = (val: number) => {
    handleUsdChange(val.toString());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none">
      <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-800">
        <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-300" />
            <span className="font-bold text-sm">Conversor Rápido ($ / Bs.)</span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 bg-slate-50 text-xs">
          {/* Rate card */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between shadow-2xs">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Tasa Activa:</span>
              <span className="font-mono font-black text-amber-800 text-sm">
                Bs. {config.exchangeRate.toFixed(2)} / USD
              </span>
            </div>
            {!editingRate ? (
              <button
                type="button"
                onClick={() => {
                  setRateVal(config.exchangeRate.toString());
                  setEditingRate(true);
                }}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-[11px] font-bold"
              >
                Editar Tasa
              </button>
            ) : (
              <form onSubmit={handleSaveRate} className="flex items-center gap-1">
                <input
                  type="number"
                  step="any"
                  value={rateVal}
                  onChange={(e) => setRateVal(e.target.value)}
                  className="w-20 px-2 py-0.5 border border-amber-500 rounded text-xs font-mono font-bold text-slate-900 bg-white"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 bg-[#02998a] text-white rounded text-xs font-bold"
                >
                  OK
                </button>
              </form>
            )}
          </div>

          {/* Currency inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Monto en Dólares ($):</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-emerald-600 font-mono">$</span>
                <input
                  type="number"
                  step="any"
                  value={usdInput}
                  onChange={(e) => handleUsdChange(e.target.value)}
                  className="w-full pl-7 pr-3 py-2 bg-white border border-slate-300 focus:border-[#02998a] rounded-xl font-mono text-base font-bold text-emerald-800 outline-none"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="flex items-center justify-center -my-1">
              <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center shadow-inner">
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Monto en Bolívares (Bs.):</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-amber-600 font-mono">Bs.</span>
                <input
                  type="number"
                  step="any"
                  value={bsInput}
                  onChange={(e) => handleBsChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-[#02998a] rounded-xl font-mono text-base font-bold text-amber-800 outline-none"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1.5">
              Valores Rápidos en Divisas:
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 5, 10, 20, 50, 100].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPresetUSD(num)}
                  className="py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg font-mono font-bold text-xs text-slate-800 transition active:scale-95"
                >
                  ${num}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs shadow-xs"
            >
              Listo / Volver
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
