import React, { useState } from 'react';
import {
  Calculator,
  Coins,
  User,
  ChevronDown,
  Smartphone,
  Monitor,
  RotateCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { QuickCalculatorModal } from '../common/QuickCalculatorModal';
import { PWAInstallButton } from '../common/PWAInstallButton';

export const MobileHeader: React.FC = () => {
  const {
    config,
    updateExchangeRate,
    currentCashier,
    cashiers,
    switchCashier,
    setActiveTab,
    isMobileSimulator,
    setIsMobileSimulator,
    screenOrientation,
    toggleScreenOrientation,
    isLandscape,
  } = useApp();

  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isCashierMenuOpen, setIsCashierMenuOpen] = useState(false);
  const [isRateEditOpen, setIsRateEditOpen] = useState(false);
  const [rateInput, setRateInput] = useState(config.exchangeRate.toString());

  const isSingleCurrency = config.currencyMode === 'single';

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(rateInput);
    if (!isNaN(parsed) && parsed > 0) {
      updateExchangeRate(parsed, 'manual');
      setIsRateEditOpen(false);
    }
  };

  return (
    <header className="no-print select-none bg-[#1e5aa0] text-white flex-shrink-0 z-40 shadow-md">
      {/* Primary Top Bar - Compact in horizontal mode */}
      <div className={`px-2.5 sm:px-4 ${isLandscape ? 'py-1' : 'py-2'} flex items-center justify-between gap-1.5 sm:gap-2 safe-top transition-all`}>
        {/* Brand / Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <div className="h-7 px-1.5 sm:px-2 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center font-black text-white text-[10px] sm:text-[11px] shadow-xs shrink-0 tracking-tight">
            EG4
          </div>

          {config.logoUrl && (
            <div className="h-7 w-7 max-h-7 max-w-7 rounded-lg bg-white p-0.5 shadow-xs flex items-center justify-center overflow-hidden shrink-0 border border-white/30">
              <img src={config.logoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
            </div>
          )}

          <div
            onClick={() => setActiveTab('settings')}
            className="leading-tight cursor-pointer truncate min-w-0 flex-1"
            title="Clic para ver configuración de empresa"
          >
            <h1 className="font-bold text-xs sm:text-sm tracking-wide uppercase truncate drop-shadow-xs max-w-[95px] xs:max-w-[130px] sm:max-w-[220px]">
              {config.businessName || 'MI NEGOCIO'}
            </h1>
            <p className="text-[9px] text-blue-200 font-mono truncate max-w-[95px] xs:max-w-[130px] sm:max-w-[220px]">
              {config.rif || 'J-0000000-0'}
            </p>
          </div>
        </div>

        {/* Right Action Widgets */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
          {/* PWA Install Button (hidden automatically once installed) */}
          <PWAInstallButton variant="header" />

          {/* Orientation Toggle Button */}
          <button
            type="button"
            onClick={toggleScreenOrientation}
            className={`flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer border shrink-0 ${
              isLandscape
                ? 'bg-amber-400 text-slate-950 border-amber-500 font-black'
                : 'bg-white/15 text-white border-white/30 hover:bg-white/25'
            }`}
            title={
              isLandscape
                ? 'Modo Horizontal activo (clic para vertical)'
                : 'Modo Vertical activo (clic para horizontal)'
            }
          >
            <RotateCw className={`w-3.5 h-3.5 ${isLandscape ? 'text-slate-950 animate-spin-once' : 'text-amber-300'}`} />
            <span className="text-[9px] sm:text-[10px] font-sans whitespace-nowrap hidden xs:inline">
              {isLandscape ? 'Horiz' : 'Vert'}
            </span>
          </button>

          {/* Quick Rate Pill */}
          {!isSingleCurrency && (
            <div className="relative shrink-0">
              {!isRateEditOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setRateInput(config.exchangeRate.toString());
                    setIsRateEditOpen(true);
                  }}
                  className="flex items-center gap-1 bg-white/15 hover:bg-white/25 border border-white/30 px-1.5 sm:px-2 py-1 rounded-lg text-xs font-mono font-bold text-amber-300 transition shadow-2xs cursor-pointer"
                  title="Clic para editar tasa de cambio"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                  <span className="text-[10px] sm:text-[11px] truncate">
                    Bs. {config.exchangeRate.toFixed(0)}
                  </span>
                </button>
              ) : (
                <form
                  onSubmit={handleRateSubmit}
                  className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-amber-400 shadow-md absolute right-0 top-0 z-50"
                >
                  <input
                    type="number"
                    step="any"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    autoFocus
                    className="w-16 px-1.5 py-0.5 text-xs text-slate-900 font-mono font-bold bg-slate-50 border border-slate-300 rounded outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 bg-[#02998a] text-white font-bold rounded text-[10px]"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRateEditOpen(false)}
                    className="px-1 text-slate-500 font-bold text-xs"
                  >
                    ✕
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Currency Calculator Button */}
          <button
            type="button"
            onClick={() => setIsCalculatorOpen(true)}
            className="p-1 sm:p-1.5 bg-white/15 hover:bg-white/25 border border-white/30 rounded-lg text-white transition shadow-2xs cursor-pointer"
            title="Conversor rápido $ ⇄ Bs."
          >
            <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          </button>

          {/* Cashier profile avatar */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCashierMenuOpen((prev) => !prev)}
              className="flex items-center gap-1 bg-white/15 hover:bg-white/25 border border-white/30 px-1.5 sm:px-2 py-1 rounded-lg text-white font-bold text-xs transition cursor-pointer"
              title="Cambiar cajero activo"
            >
              <User className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-[10px] uppercase truncate max-w-[60px] sm:max-w-[90px]">
                {currentCashier.name.split(' ')[0]}
              </span>
              <ChevronDown className="w-3 h-3 text-blue-200" />
            </button>

            {isCashierMenuOpen && (
              <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-300 rounded-xl shadow-xl py-1 z-50 text-slate-800 animate-in fade-in">
                <div className="px-3 py-1.5 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Cambiar Cajero
                </div>
                <div className="max-h-44 overflow-y-auto">
                  {cashiers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        switchCashier(c.id);
                        setIsCashierMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-100 ${
                        c.id === currentCashier.id
                          ? 'bg-teal-50 font-bold text-[#02998a]'
                          : 'text-slate-700'
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-[9px] bg-slate-200 px-1.5 py-0.2 rounded capitalize font-mono">
                        {c.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Simulator Frame Toggle (only visible on wide screens) */}
          <button
            type="button"
            onClick={() => setIsMobileSimulator((prev) => !prev)}
            className="hidden lg:flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/20 px-2 py-1 rounded-lg text-[10px] font-bold text-white transition"
            title={
              isMobileSimulator
                ? 'Ver en pantalla completa fluida'
                : 'Ver marco de simulación de smartphone'
            }
          >
            {isMobileSimulator ? (
              <>
                <Monitor className="w-3.5 h-3.5 text-blue-200" />
                <span>Fluido</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-amber-300" />
                <span>Marco Móvil</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick Calculator Modal */}
      <QuickCalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />
    </header>
  );
};
