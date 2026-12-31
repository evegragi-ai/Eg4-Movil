import React, { useState } from 'react';
import {
  Receipt,
  Clock,
  Printer,
  Lock,
  Plus,
  Coins,
  DollarSign,
  AlertCircle,
  CheckCircle,
  X,
  CreditCard,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CashShift } from '../../types';
import { formatBS, formatUSD, formatDateTime, toBs } from '../../utils/formatters';

interface MobileCashShiftsViewProps {
  onPrintShift: (shift: CashShift) => void;
}

export const MobileCashShiftsView: React.FC<MobileCashShiftsViewProps> = ({ onPrintShift }) => {
  const {
    currentShift,
    openNewShift,
    closeCurrentShift,
    shifts,
    currentCashier,
    config,
  } = useApp();

  const [initialUSD, setInitialUSD] = useState<string>('50');
  const [initialBS, setInitialBS] = useState<string>((50 * config.exchangeRate).toFixed(2));

  // Closing modal state
  const [isCloseModalOpen, setIsCloseModalOpen] = useState<boolean>(false);
  const [countedUSD, setCountedUSD] = useState<string>('');
  const [countedBS, setCountedBS] = useState<string>('');
  const [closingNotes, setClosingNotes] = useState<string>('');

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    openNewShift(parseFloat(initialUSD) || 0, parseFloat(initialBS) || 0);
  };

  const handleConfirmClose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShift) return;

    const cUSD = parseFloat(countedUSD) || 0;
    const cBS = parseFloat(countedBS) || 0;

    closeCurrentShift(cUSD, cBS, closingNotes.trim() || undefined);
    setIsCloseModalOpen(false);

    // Print closing Z report
    onPrintShift({
      ...currentShift,
      status: 'cerrada',
      closedAt: new Date().toISOString(),
      countedUSD: cUSD,
      countedBS: cBS,
      differenceUSD: Number((cUSD - currentShift.expectedUSD.efectivo).toFixed(2)),
      differenceBS: Number((cBS - currentShift.expectedBS.efectivo).toFixed(2)),
      notes: closingNotes,
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Top Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Arqueo y Cierre de Caja
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Control de turnos, fondos en gaveta, arqueo parcial (Corte X) y cierre definitivo (Corte Z)
            </p>
          </div>
        </div>
      </div>

      {/* Active Shift Card or Open Shift Box */}
      {currentShift ? (
        <div className="bg-white border-2 border-[#02998a] rounded-2xl p-3.5 sm:p-5 space-y-4 shadow-sm min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#02998a]/15 text-[#02998a] flex items-center justify-center font-bold shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate">Turno de Caja en Curso</h3>
                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300 shrink-0">
                    ACTIVO
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Cajero: <strong>{currentShift.cashierName}</strong> • Desde: {formatDateTime(currentShift.openedAt)}
                </p>
              </div>
            </div>

            {/* Quick Actions for active shift */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onPrintShift(currentShift)}
                className="px-3 sm:px-3.5 py-1.5 sm:py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
                title="Imprimir comprobante de arqueo parcial"
              >
                <Printer className="w-4 h-4" />
                <span>Corte X</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCountedUSD(currentShift.expectedUSD.efectivo.toString());
                  setCountedBS(currentShift.expectedBS.efectivo.toString());
                  setIsCloseModalOpen(true);
                }}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>Cerrar Turno (Z)</span>
              </button>
            </div>
          </div>

          {/* Expected breakdown widgets */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 sm:p-3 min-w-0 overflow-hidden">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Fondo Inicial</span>
              <div className="text-base sm:text-lg font-black font-mono text-slate-800 mt-0.5 truncate">
                {formatUSD(currentShift.initialCashUSD)}
              </div>
              <span className="text-[10px] text-slate-500 font-mono truncate block">{formatBS(currentShift.initialCashBS)}</span>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 sm:p-3 min-w-0 overflow-hidden">
              <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block truncate">
                Efectivo $ Esperado
              </span>
              <div className="text-base sm:text-lg font-black font-mono text-emerald-700 mt-0.5 truncate">
                {formatUSD(currentShift.expectedUSD.efectivo)}
              </div>
              <span className="text-[10px] text-emerald-700 font-mono font-bold truncate block">
                Zelle: {formatUSD(currentShift.expectedUSD.zelle || 0)}
              </span>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 sm:p-3 min-w-0 overflow-hidden">
              <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block truncate">
                Efectivo Bs. Esperado
              </span>
              <div className="text-base sm:text-lg font-black font-mono text-amber-800 mt-0.5 truncate">
                {formatBS(currentShift.expectedBS.efectivo)}
              </div>
              <span className="text-[10px] text-amber-700 font-medium truncate block">
                Ventas en turno: <strong>{currentShift.salesCount || 0}</strong>
              </span>
            </div>

            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-2.5 sm:p-3 min-w-0 overflow-hidden">
              <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">
                Cobros Digitales (Bs.)
              </span>
              <div className="space-y-0.5 font-mono text-[10px] text-slate-700 mt-0.5 truncate">
                <div className="truncate">PM: <strong>{formatBS(currentShift.expectedBS.pagoMovil)}</strong></div>
                <div className="truncate">PV: <strong>{formatBS(currentShift.expectedBS.puntoVenta)}</strong></div>
                <div className="truncate">BioPago: <strong>{formatBS(currentShift.expectedBS.biopago || 0)}</strong></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-300 rounded-2xl p-6 text-center max-w-md mx-auto space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900">No hay turno de caja abierto</h3>
            <p className="text-xs text-slate-500 mt-1">
              Ingrese el fondo inicial en divisas y bolívares para iniciar operaciones con <strong>{currentCashier.name}</strong>.
            </p>
          </div>

          <form onSubmit={handleOpenShift} className="space-y-3 text-left pt-1 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fondo Inicial ($):</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-xs font-bold text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={initialUSD}
                    onChange={(e) => setInitialUSD(e.target.value)}
                    className="w-full pl-7 pr-2 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Fondo Inicial (Bs.):</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-xs font-bold text-slate-400 font-mono">Bs.</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={initialBS}
                    onChange={(e) => setInitialBS(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#02998a] hover:bg-[#008779] text-white font-bold rounded-xl text-xs shadow-xs transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Abrir Turno de Caja</span>
            </button>
          </form>
        </div>
      )}

      {/* History of Past Shifts */}
      <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Historial de Turnos y Cierres ({shifts.length}):
        </h3>

        <div className="space-y-2">
          {shifts.map((shift) => {
            const isClosed = shift.status === 'cerrada';
            return (
              <div
                key={shift.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2 hover:bg-white hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{shift.cashierName}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.2 rounded-full ${
                          isClosed
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isClosed ? 'Cerrado (Corte Z)' : 'En Curso (Corte X)'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Apertura: {formatDateTime(shift.openedAt)}
                      {shift.closedAt ? ` • Cierre: ${formatDateTime(shift.closedAt)}` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPrintShift(shift)}
                    className="p-1.5 bg-white hover:bg-slate-100 text-[#1e5aa0] border border-slate-300 rounded-lg flex items-center gap-1 text-xs font-bold transition flex-shrink-0"
                    title="Imprimir comprobante del arqueo"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-200/70 text-[11px] font-mono">
                  <div>
                    <span className="text-[9px] text-slate-400 font-sans block">Fondo Inicial:</span>
                    <span className="font-bold text-slate-700">{formatUSD(shift.initialCashUSD)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 font-sans block">Efectivo $ Total:</span>
                    <span className="font-bold text-emerald-700">
                      {formatUSD(isClosed && shift.countedUSD !== undefined ? shift.countedUSD : shift.expectedUSD.efectivo)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 font-sans block">Efectivo Bs Total:</span>
                    <span className="font-bold text-amber-700">
                      {formatBS(isClosed && shift.countedBS !== undefined ? shift.countedBS : shift.expectedBS.efectivo)}
                    </span>
                  </div>
                  {isClosed && shift.differenceUSD !== undefined && (
                    <div>
                      <span className="text-[9px] text-slate-400 font-sans block">Diferencia $ / Bs.:</span>
                      <span
                        className={`font-bold block ${
                          shift.differenceUSD < 0
                            ? 'text-rose-600'
                            : shift.differenceUSD > 0
                            ? 'text-emerald-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {shift.differenceUSD === 0 ? '✓ $ Cuadrado' : `${shift.differenceUSD < 0 ? 'Faltan' : 'Sobran'} ${formatUSD(Math.abs(shift.differenceUSD))}`}
                      </span>
                      {shift.differenceBS !== undefined && (
                        <span
                          className={`text-[10px] font-bold block ${
                            shift.differenceBS < 0
                              ? 'text-rose-600'
                              : shift.differenceBS > 0
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {shift.differenceBS === 0 ? '✓ Bs. Cuadrado' : `${shift.differenceBS < 0 ? 'Faltan' : 'Sobran'} ${formatBS(Math.abs(shift.differenceBS))}`}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Close Shift Modal */}
      {isCloseModalOpen && currentShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white border-2 border-slate-300 w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
            <div className="px-5 py-3.5 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-rose-200" />
                <h3 className="font-bold text-sm sm:text-base">Cierre Definitivo de Caja (Corte Z)</h3>
              </div>
              <button
                onClick={() => setIsCloseModalOpen(false)}
                className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmClose} className="p-4 sm:p-5 space-y-3.5 text-xs bg-slate-50">
              <div className="bg-white border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-3 shadow-2xs">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Esperado en $:</span>
                  <span className="font-black font-mono text-emerald-700 text-sm">
                    {formatUSD(currentShift.expectedUSD.efectivo)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Esperado en Bs:</span>
                  <span className="font-black font-mono text-amber-800 text-sm">
                    {formatBS(currentShift.expectedBS.efectivo)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Efectivo Físico en Dólares ($) Contado en Gaveta *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={countedUSD}
                  onChange={(e) => setCountedUSD(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Efectivo Físico en Bolívares (Bs.) Contado en Gaveta *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={countedBS}
                  onChange={(e) => setCountedBS(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Observaciones / Notas del Cierre:
                </label>
                <textarea
                  rows={2}
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  placeholder="Incidencias, billetes deteriorados..."
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCloseModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-xs active:scale-95"
                >
                  Confirmar y Cerrar Caja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
