import React, { useState } from 'react';
import { PauseCircle, Play, Trash2, X, Clock, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBS, formatDateTime, formatUSD } from '../../utils/formatters';

interface MobileOnHoldModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileOnHoldModal: React.FC<MobileOnHoldModalProps> = ({ isOpen, onClose }) => {
  const {
    cart,
    onHoldTickets,
    holdCurrentCart,
    resumeHeldTicket,
    deleteHeldTicket,
    clearHeldTickets,
    config,
  } = useApp();

  const [note, setNote] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const isSingleCurrency = config.currencyMode === 'single';
  const currencySymbol = isSingleCurrency
    ? config.singleCurrencySymbol || '$'
    : config.currencySymbolUSD || '$';

  if (!isOpen) return null;

  const handleHoldNow = () => {
    if (cart.length === 0) return;
    holdCurrentCart(note);
    setNote('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-md max-h-[88vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="bg-amber-500 text-slate-950 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PauseCircle className="w-5 h-5" />
            <div>
              <h3 className="text-sm font-black leading-tight">Tickets en Espera</h3>
              <span className="text-[10px] font-bold opacity-80">
                {onHoldTickets.length} {onHoldTickets.length === 1 ? 'venta pausada' : 'ventas pausadas'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-950/15 hover:bg-slate-950/25 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 overflow-y-auto flex-1 space-y-3 bg-slate-50 text-xs">
          {/* Park current cart box */}
          {cart.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 space-y-2">
              <span className="font-black text-amber-900 text-[11px] uppercase block">
                Pausar Ticket Actual ({cart.length} productos)
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota opcional (ej: Sra. Carmen busca tarjeta)..."
                className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-xl text-xs outline-none focus:border-amber-600"
              />
              <button
                type="button"
                onClick={handleHoldNow}
                className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
              >
                <PauseCircle className="w-4 h-4" />
                <span>Poner en Espera y Limpiar Caja</span>
              </button>
            </div>
          )}

          {/* List of held tickets */}
          {onHoldTickets.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <PauseCircle className="w-10 h-10 mx-auto mb-1.5 stroke-1 text-slate-300" />
              <p className="font-bold text-slate-600">No hay tickets en espera</p>
              <p className="text-[11px] mt-0.5">
                Puede pausar un carrito para atender a otro cliente sin perder los productos.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  Ventas pausadas
                </span>
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-[10px] font-bold text-rose-600 hover:underline"
                  >
                    Vaciar todos
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        clearHeldTickets();
                        setConfirmClear(false);
                      }}
                      className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>

              {onHoldTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white border border-slate-200 rounded-2xl p-3 shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded text-[10px]">
                          {ticket.code}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(ticket.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1 font-bold text-slate-800 truncate">
                        <User className="w-3 h-3 text-[#1e5aa0] flex-shrink-0" />
                        <span className="truncate">{ticket.customerName}</span>
                      </div>
                      {ticket.note && (
                        <p className="text-[10px] text-slate-500 italic mt-0.5">{ticket.note}</p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0 font-mono">
                      <div className="font-black text-emerald-700 text-sm">
                        {isSingleCurrency
                          ? `${currencySymbol} ${ticket.totalUSD.toFixed(2)}`
                          : formatUSD(ticket.totalUSD)}
                      </div>
                      {!isSingleCurrency && (
                        <div className="text-[10px] text-amber-800 font-bold">
                          {formatBS(ticket.totalBS)}
                        </div>
                      )}
                      <span className="text-[9px] text-slate-400">{ticket.items.length} líneas</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        resumeHeldTicket(ticket.id);
                        onClose();
                      }}
                      className="flex-1 py-2 bg-[#1e5aa0] hover:bg-blue-800 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Reanudar Ticket</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHeldTicket(ticket.id)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200"
                      title="Eliminar ticket pausado"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
