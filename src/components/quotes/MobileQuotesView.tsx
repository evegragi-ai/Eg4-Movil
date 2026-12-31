import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Search,
  ShoppingCart,
  Printer,
  Trash2,
  Calendar,
  CheckCircle,
  Plus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Quote } from '../../types';
import { formatBS, formatUSD, formatDate, formatDateTime, toBs } from '../../utils/formatters';

export const MobileQuotesView: React.FC = () => {
  const {
    quotes,
    convertQuoteToSale,
    deleteQuote,
    setActiveTab,
    setPrintPreviewQuote,
    config,
    customers,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredQuotes = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return quotes.filter((q) => {
      return (
        !term ||
        q.quoteNumber.toLowerCase().includes(term) ||
        q.customerName.toLowerCase().includes(term) ||
        q.customerDoc.toLowerCase().includes(term)
      );
    });
  }, [quotes, searchTerm]);



  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Top Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Presupuestos y Cotizaciones
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Emita propuestas en USD y Bs, compártalas por WhatsApp y conviértalas a venta en 1 toque
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('pos')}
          className="px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Cotización (POS)</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por número de cotización o cliente..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none"
          />
        </div>
      </div>

      {/* Quotes Cards List */}
      <div className="space-y-3">
        {filteredQuotes.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-10 text-center text-slate-400 text-xs shadow-xs space-y-2">
            <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto stroke-1" />
            <p className="font-bold text-slate-600 text-sm">No hay presupuestos guardados</p>
            <p className="text-slate-400 max-w-xs mx-auto">
              Para generar una cotización, cargue los artículos en el carrito del Punto de Venta (Caja) y pulse el botón "Cotizar".
            </p>
          </div>
        ) : (
          filteredQuotes.map((quote) => {
            const isConverted = quote.status === 'convertida';

            return (
              <div
                key={quote.id}
                className="bg-white border border-slate-300 hover:border-[#1e5aa0] rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3 transition min-w-0"
              >
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-sm text-slate-900 shrink-0">{quote.quoteNumber}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.2 rounded-full border shrink-0 ${
                          isConverted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}
                      >
                        {isConverted ? '✓ Convertida a Venta' : '⏳ Pendiente / Vigente'}
                      </span>
                    </div>

                    <h3 className="font-bold text-xs text-slate-800 mt-1 truncate">
                      {quote.customerName} <span className="font-mono text-slate-400">({quote.customerDoc})</span>
                    </h3>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 truncate">
                      <span className="truncate">Emisión: {formatDate(quote.date)}</span>
                      <span>•</span>
                      <span className="truncate">Vence: {formatDate(quote.validUntil)}</span>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 ml-1.5">
                    <div className="text-base font-black font-mono text-emerald-700 leading-tight">
                      {formatUSD(quote.totalUSD)}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-amber-700">
                      {formatBS(quote.totalBS)}
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5 truncate">
                      {quote.items.length} {quote.items.length === 1 ? 'ítem' : 'ítems'}
                    </span>
                  </div>
                </div>

                {/* Items preview snippet */}
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-[11px] text-slate-600 truncate">
                  {quote.items.map((i) => `${i.quantity}x ${i.name}`).join(' • ')}
                </div>

                {/* Action buttons: Ver/Imprimir, Cargar al POS y Papelera en una sola línea */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintPreviewQuote({ quote, format: 'carta' })}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 active:scale-95 text-[#1e5aa0] rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                    title="Ver, Compartir e Imprimir Presupuesto (Carta o Ticket)"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Ver / Imprimir</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {!isConverted && (
                      <button
                        type="button"
                        onClick={() => convertQuoteToSale(quote.id)}
                        className="px-3.5 py-1.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                        title="Cargar productos en la caja para cobrar"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Cargar al POS</span>
                      </button>
                    )}

                    {confirmDeleteId === quote.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                        <span className="text-[10px] font-bold text-rose-700">¿Eliminar?</span>
                        <button
                          type="button"
                          onClick={() => {
                            deleteQuote(quote.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
                        >
                          Sí
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 rounded text-[10px] font-bold"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(quote.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Eliminar cotización"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
