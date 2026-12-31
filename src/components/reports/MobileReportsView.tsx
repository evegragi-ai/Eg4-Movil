import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Search,
  Printer,
  Share2,
  RotateCcw,
  Eye,
  Trash2,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  TrendingUp,
  Mail,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Sale } from '../../types';
import { formatBS, formatUSD, formatDateTime, toBs, openExternalUrl } from '../../utils/formatters';
import { MobileSaleReturnModal } from '../inventory/MobileSaleReturnModal';

export const MobileReportsView: React.FC = () => {
  const {
    sales,
    voidSale,
    config,
    setPrintPreviewSale,
    customers,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [period, setPeriod] = useState<'today' | '7days' | 'month' | 'all'>('today');
  const [returnSale, setReturnSale] = useState<Sale | null>(null);
  const [confirmVoidSaleId, setConfirmVoidSaleId] = useState<string | null>(null);

  const filterDateRange = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    if (period === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      return { start, end: endOfToday };
    }
    if (period === '7days') {
      return { start: new Date(now.getTime() - 7 * 86400000), end: endOfToday };
    }
    if (period === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
      return { start, end: endOfToday };
    }
    return { start: new Date(2000, 0, 1), end: endOfToday };
  }, [period]);

  const filteredSales = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return sales.filter((s) => {
      const d = new Date(s.date);
      const inDate = d >= filterDateRange.start && d <= filterDateRange.end;
      const matchSearch =
        !term ||
        s.invoiceNumber.toLowerCase().includes(term) ||
        s.customerName.toLowerCase().includes(term) ||
        s.customerDoc.toLowerCase().includes(term) ||
        s.cashierName.toLowerCase().includes(term);
      return inDate && matchSearch;
    });
  }, [sales, filterDateRange, searchTerm]);

  const summary = useMemo(() => {
    let totalUSD = 0;
    let units = 0;
    let taxUSD = 0;

    filteredSales.forEach((s) => {
      if (s.status !== 'anulada') {
        totalUSD += s.totalUSD;
        taxUSD += s.taxUSD || 0;
        s.items.forEach((i) => (units += i.quantity));
      }
    });

    return {
      totalUSD: Number(totalUSD.toFixed(2)),
      totalBS: toBs(totalUSD, config.exchangeRate),
      taxUSD: Number(taxUSD.toFixed(2)),
      units,
      count: filteredSales.filter((s) => s.status !== 'anulada').length,
    };
  }, [filteredSales, config.exchangeRate]);

  const handleShareWhatsApp = (sale: Sale) => {
    const itemsList = sale.items.map((i) => `• ${i.quantity}x ${i.name} = $${i.subtotalUSD.toFixed(2)}`).join('\n');
    const text =
      `*COMPROBANTE DE COMPRA: ${sale.invoiceNumber}*\n` +
      `*Comercio:* ${config.businessName}\n` +
      `*Cliente:* ${sale.customerName} (${sale.customerDoc})\n` +
      `*Fecha:* ${formatDateTime(sale.date)}\n\n` +
      `*ARTÍCULOS:*\n${itemsList}\n\n` +
      `*Subtotal:* $${sale.subtotalUSD.toFixed(2)}\n` +
      (sale.taxUSD > 0 ? `*Impuesto:* $${sale.taxUSD.toFixed(2)}\n` : '') +
      `*TOTAL USD:* $${sale.totalUSD.toFixed(2)}\n` +
      `*TOTAL BOLÍVARES:* ${formatBS(sale.totalBS)} (Tasa: Bs. ${sale.exchangeRate.toFixed(2)})\n\n` +
      `_¡Gracias por su compra!_`;

    const encoded = encodeURIComponent(text);
    openExternalUrl(`https://api.whatsapp.com/send?text=${encoded}`);
  };

  const handleShareEmail = (sale: Sale) => {
    const itemsList = sale.items.map((i) => `• ${i.quantity}x ${i.name} = $${i.subtotalUSD.toFixed(2)}`).join('\n');
    const text =
      `COMPROBANTE DE COMPRA: ${sale.invoiceNumber}\n` +
      `Comercio: ${config.businessName}\n` +
      `Cliente: ${sale.customerName} (${sale.customerDoc})\n` +
      `Fecha: ${formatDateTime(sale.date)}\n\n` +
      `ARTÍCULOS:\n${itemsList}\n\n` +
      `Subtotal: $${sale.subtotalUSD.toFixed(2)}\n` +
      (sale.taxUSD > 0 ? `Impuesto: $${sale.taxUSD.toFixed(2)}\n` : '') +
      `TOTAL USD: $${sale.totalUSD.toFixed(2)}\n` +
      `TOTAL BOLÍVARES: ${formatBS(sale.totalBS)} (Tasa: Bs. ${sale.exchangeRate.toFixed(2)})\n\n` +
      (config.receiptFooterMessage ? `${config.receiptFooterMessage}\n` : '¡Gracias por su compra!');

    const subject = encodeURIComponent(`Comprobante ${sale.invoiceNumber} - ${config.businessName}`);
    const body = encodeURIComponent(text);
    const matchedCustomer = customers.find(
      (c) => (sale.customerDoc && c.docNumber === sale.customerDoc) || (sale.customerName && c.name === sale.customerName)
    );
    const to = matchedCustomer?.email || '';
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  };

  const handleVoidSale = (sale: Sale) => {
    voidSale(sale.id);
    setConfirmVoidSaleId(null);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Ventas y Facturas
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Historial de ventas, reimpresión, comprobantes WhatsApp y devoluciones
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <Printer className="w-4 h-4 text-amber-300" />
          <span>Imprimir Resumen</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Facturado Total</span>
          <div className="text-base sm:text-lg font-black text-emerald-700 font-mono mt-0.5 truncate">{formatUSD(summary.totalUSD)}</div>
          <span className="text-[10px] text-amber-700 font-mono font-bold truncate block">{formatBS(summary.totalBS)}</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Tickets / Ventas</span>
          <div className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5 truncate">{summary.count}</div>
          <span className="text-[10px] text-slate-400 font-medium truncate block">{summary.units} unidades vendidas</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">Ticket Promedio</span>
          <div className="text-base sm:text-lg font-black text-[#1e5aa0] font-mono mt-0.5 truncate">
            {formatUSD(summary.count > 0 ? summary.totalUSD / summary.count : 0)}
          </div>
          <span className="text-[10px] text-slate-400 truncate block">Por cliente</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-purple-700 font-bold uppercase tracking-wider block truncate">Impuesto (IVA)</span>
          <div className="text-base sm:text-lg font-black text-purple-700 font-mono mt-0.5 truncate">{formatUSD(summary.taxUSD)}</div>
          <span className="text-[10px] text-slate-400 truncate block">Recaudado</span>
        </div>
      </div>

      {/* Period Filter & Search */}
      <div className="no-print bg-white border border-slate-300 rounded-2xl p-3 shadow-xs space-y-2.5">
        {/* Period Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs font-bold">
          {[
            { id: 'today', label: 'Hoy' },
            { id: '7days', label: '7 Días' },
            { id: 'month', label: 'Este Mes' },
            { id: 'all', label: 'Todo' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl border transition ${
                period === tab.id
                  ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-xs'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por factura, cliente, cédula o cajero..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none"
          />
        </div>
      </div>

      {/* Sales Cards List for Smartphones */}
      <div className="space-y-2.5">
        {filteredSales.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs">
            No se encontraron ventas registradas en el período seleccionado.
          </div>
        ) : (
          filteredSales.map((sale) => {
            const isVoid = sale.status === 'anulada';
            return (
              <div
                key={sale.id}
                className={`bg-white border rounded-2xl p-3.5 shadow-xs transition space-y-2.5 ${
                  isVoid
                    ? 'border-dashed border-red-300 bg-red-50/20 opacity-75'
                    : 'border-slate-300 hover:border-[#1e5aa0]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-xs text-[#1e5aa0] shrink-0">{sale.invoiceNumber}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border shrink-0 ${
                          isVoid
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : sale.isCredit
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {isVoid ? 'Anulada' : sale.isCredit ? 'Crédito' : 'Contado'}
                      </span>
                    </div>

                    <h3 className="font-bold text-xs text-slate-900 mt-0.5 truncate">{sale.customerName}</h3>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                      {formatDateTime(sale.date)} • Cajero: {sale.cashierName}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 ml-1.5">
                    <div className="text-sm sm:text-base font-black font-mono text-emerald-700 leading-tight">
                      {formatUSD(sale.totalUSD)}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-amber-700">
                      {formatBS(sale.totalBS)}
                    </div>
                    {!isVoid && sale.isCredit && sale.dueAmountUSD > 0.009 && (
                      <div className="text-[9px] font-mono font-bold text-rose-600">
                        Debe: {formatUSD(sale.dueAmountUSD)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Items preview snippet */}
                <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 text-[11px] text-slate-600 truncate">
                  {sale.items.map((i) => `${i.quantity}x ${i.name}`).join(' • ')}
                </div>

                {/* Actions bottom row */}
                <div className="no-print flex items-center justify-between pt-2 border-t border-slate-100 gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPrintPreviewSale({ sale, format: sale.docType === 'factura' ? 'carta' : 'ticket' })}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 active:scale-95 text-[#1e5aa0] rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                      title={sale.docType === 'factura' ? 'Ver e Imprimir Factura Comercial' : 'Ver e Imprimir Ticket'}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{sale.docType === 'factura' ? 'Factura' : 'Ticket'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(sale)}
                      className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200 transition active:scale-95 cursor-pointer"
                      title="Compartir comprobante por WhatsApp"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isVoid && confirmVoidSaleId !== sale.id && (
                      <button
                        type="button"
                        onClick={() => setReturnSale(sale)}
                        className="px-2.5 sm:px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer"
                        title="Registrar devolución de esta venta"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                        <span>Devolución</span>
                      </button>
                    )}

                    {!isVoid && (confirmVoidSaleId === sale.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                        <span className="text-[10px] font-bold text-rose-700">¿Anular?</span>
                        <button
                          type="button"
                          onClick={() => handleVoidSale(sale)}
                          className="px-2 py-0.5 bg-rose-600 text-white rounded-lg text-[10px] font-bold"
                        >
                          Sí
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmVoidSaleId(null)}
                          className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-[10px] font-bold"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmVoidSaleId(sale.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 rounded-lg transition cursor-pointer"
                        title="Anular factura"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sale return modal if triggered */}
      {returnSale && (
        <MobileSaleReturnModal
          isOpen={Boolean(returnSale)}
          preselectedSale={returnSale}
          onClose={() => setReturnSale(null)}
        />
      )}
    </div>
  );
};
