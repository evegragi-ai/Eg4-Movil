import React, { useRef, useState, useEffect } from 'react';
import {
  Printer,
  Share2,
  X,
  FileText,
  CheckCircle,
  LayoutList,
  Table as TableIcon,
  Store,
  Mail,
  Smartphone,
  Send,
  Download,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Sale, Quote, CashShift } from '../../types';
import { formatBS, formatUSD, formatDateTime, formatDate, toBs, openExternalUrl } from '../../utils/formatters';
import { buildDocumentPdf, downloadPdfBlob, sharePdfFile, DocumentPdfData } from '../../utils/pdfGenerator';
import { printHtmlInIsolatedIframe } from '../../utils/thermalPrint';

interface MobilePrintDocumentModalProps {
  sale?: Sale | null;
  quote?: Quote | null;
  creditPaymentReceipt?: any | null;
  shift?: CashShift | null;
  forcedFormat?: 'ticket' | 'carta';
  onClose: () => void;
}

export const MobilePrintDocumentModal: React.FC<MobilePrintDocumentModalProps> = ({
  sale,
  quote,
  creditPaymentReceipt,
  shift,
  forcedFormat,
  onClose,
}) => {
  const { config, customers } = useApp();
  const printAreaRef = useRef<HTMLDivElement>(null);

  // Manage print modal class on body to ensure background is 100% hidden on print
  useEffect(() => {
    document.body.classList.add('has-print-modal');
    return () => {
      document.body.classList.remove('has-print-modal');
    };
  }, []);

  // Default format: if forcedFormat is provided use it; otherwise 'carta' for invoice/quote, 'ticket' for receipts
  const [format, setFormat] = useState<'ticket' | 'carta'>(
    forcedFormat ||
      (sale?.docType === 'factura' || quote || config.defaultPrintFormat === 'carta' ? 'carta' : 'ticket')
  );

  const [mobileTableView, setMobileTableView] = useState<boolean>(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const ticketWidth = config.ticketWidth || '80mm';

  const title = shift
    ? shift.status === 'cerrada'
      ? 'CORTE Z (CIERRE DEFINITIVO)'
      : 'CORTE X (ARQUEO PARCIAL)'
    : sale
    ? sale.docType === 'factura'
      ? 'FACTURA COMERCIAL'
      : sale.docType === 'nota_entrega'
      ? 'NOTA DE ENTREGA'
      : 'TICKET DE VENTA'
    : quote
    ? 'PRESUPUESTO / COTIZACIÓN'
    : 'COMPROBANTE DE ABONO';

  const docNumber = shift
    ? `TURNO-${shift.id.slice(-6).toUpperCase()}`
    : sale
    ? sale.invoiceNumber
    : quote
    ? quote.quoteNumber
    : 'ABONO';
  const docDate = shift
    ? shift.closedAt || shift.openedAt
    : sale
    ? sale.date
    : quote
    ? quote.date
    : creditPaymentReceipt?.date || new Date().toISOString();
  const customerName = shift
    ? `Cajero: ${shift.cashierName}`
    : sale
    ? sale.customerName
    : quote
    ? quote.customerName
    : creditPaymentReceipt?.customerName || '';
  const customerDoc = shift
    ? shift.status === 'cerrada'
      ? 'TURNO CERRADO'
      : 'TURNO ACTIVO'
    : sale
    ? sale.customerDoc
    : quote
    ? quote.customerDoc
    : creditPaymentReceipt?.customerDoc || '';
  const customerPhone = sale?.customerPhone || quote?.customerPhone || '';
  const customerAddress = sale?.customerAddress || quote?.customerAddress || '';

  const totalUSD = shift
    ? shift.expectedUSD.efectivo + shift.expectedUSD.zelle
    : sale
    ? sale.totalUSD
    : quote
    ? quote.totalUSD
    : creditPaymentReceipt?.amountUSD || 0;
  const subtotalUSD = sale ? sale.subtotalUSD : quote ? quote.subtotalUSD : totalUSD;
  const taxUSD = sale ? sale.taxUSD || 0 : quote ? quote.totalTaxUSD || 0 : 0;
  const discountUSD = sale ? sale.discountUSD || 0 : 0;

  const rate = shift ? shift.exchangeRateStart : sale ? sale.exchangeRate : quote ? quote.exchangeRate : config.exchangeRate;
  const totalBS = shift
    ? shift.expectedBS.efectivo + shift.expectedBS.pagoMovil + shift.expectedBS.puntoVenta + shift.expectedBS.biopago
    : sale
    ? sale.totalBS
    : quote
    ? quote.totalBS
    : toBs(totalUSD, rate);

  const items = sale ? sale.items : quote ? quote.items : [];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  const getDocumentPdfData = (): DocumentPdfData => {
    return {
      title,
      docNumber,
      docDate: formatDateTime(docDate),
      format,
      ticketWidthMm: ticketWidth === '58mm' ? 58 : 80,
      business: {
        name: config.businessName,
        legalName: config.legalName,
        rif: config.rif,
        address: config.address,
        phone: config.phone,
        footerMessage: config.receiptFooterMessage,
      },
      customer: {
        name: customerName,
        doc: customerDoc,
        phone: customerPhone,
        address: customerAddress,
        condition: sale?.isCredit ? 'Venta a Crédito' : quote ? 'Presupuesto' : 'Contado',
      },
      rate,
      items: items.map((it) => ({
        code: it.code,
        name: it.name,
        quantity: it.quantity,
        unit: it.unit,
        priceUSD: it.priceUSD,
        subtotalUSD: it.subtotalUSD,
      })),
      subtotalUSD,
      taxUSD,
      discountUSD,
      totalUSD,
      totalBS,
      payments: sale?.payments?.map((p) => ({
        method: p.method,
        amountUSD: p.amountUSD,
        amountBS: p.amountBS,
      })),
      cashierName: sale?.cashierName,
      validUntil: quote?.validUntil ? formatDate(quote.validUntil) : undefined,
    };
  };

  const handleDownloadPdf = () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    showToast('Generando archivo PDF...');
    try {
      const data = getDocumentPdfData();
      const { blob, filename } = buildDocumentPdf(data);
      downloadPdfBlob(blob, filename);
      showToast(`¡Documento PDF descargado: ${filename}!`);
    } catch (err) {
      console.error('Error al generar PDF:', err);
      showToast('Error al generar PDF. Intente nuevamente.');
    } finally {
      setIsGeneratingPdf(false);
      setIsShareMenuOpen(false);
    }
  };

  const handleSharePdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    showToast('Generando PDF para compartir...');
    try {
      const data = getDocumentPdfData();
      const { blob, filename } = buildDocumentPdf(data);
      const shareResult = await sharePdfFile(
        blob,
        filename,
        `${title}: ${docNumber}`,
        `${title} ${docNumber} de ${config.businessName} (Total: $${totalUSD.toFixed(2)} / ${formatBS(totalBS)})`
      );

      if (shareResult.method === 'native') {
        if (shareResult.shared) {
          showToast('¡Documento PDF compartido!');
        }
      } else {
        showToast('PDF descargado. Ahora puede adjuntarlo directamente en WhatsApp o Correo.');
      }
    } catch (err) {
      console.error('Error compartiendo PDF:', err);
      showToast('Descargando archivo PDF...');
      handleDownloadPdf();
    } finally {
      setIsGeneratingPdf(false);
      setIsShareMenuOpen(false);
    }
  };

  const handlePrint = () => {
    if (printAreaRef.current) {
      printHtmlInIsolatedIframe(printAreaRef.current, {
        paperWidth: format === 'carta' ? 'carta' : ticketWidth,
        title: `${title} - ${docNumber}`,
      });
      return;
    }
    window.print();
  };

  const generateDocumentText = () => {
    let itemsText = '';
    if (items.length > 0) {
      itemsText = items.map((i) => `• ${i.quantity}x ${i.name} = $${i.subtotalUSD.toFixed(2)}`).join('\n');
    }

    return (
      `*${title}: ${docNumber}*\n` +
      `*Comercio:* ${config.businessName}\n` +
      `*Cliente:* ${customerName} (${customerDoc})\n` +
      `*Fecha:* ${formatDateTime(docDate)}\n\n` +
      (itemsText ? `*ARTÍCULOS:*\n${itemsText}\n\n` : '') +
      `*TOTAL USD:* $${totalUSD.toFixed(2)}\n` +
      `*TOTAL BOLÍVARES:* ${formatBS(totalBS)} (Tasa: Bs. ${rate.toFixed(2)})\n\n` +
      (quote?.validUntil ? `*Válido hasta:* ${formatDate(quote.validUntil)}\n\n` : '') +
      (config.receiptFooterMessage ? `_${config.receiptFooterMessage}_` : '')
    );
  };

  const handleShareWhatsApp = () => {
    const text = generateDocumentText();
    const encoded = encodeURIComponent(text);
    openExternalUrl(`https://api.whatsapp.com/send?text=${encoded}`);
  };

  const handleShareEmail = () => {
    const matchedCustomer = customers.find(
      (c) => (customerDoc && c.docNumber === customerDoc) || (customerName && c.name === customerName)
    );
    const recipient = matchedCustomer?.email || '';
    const subject = encodeURIComponent(`${title} ${docNumber} - ${config.businessName}`);
    // Replace markdown asterisks for clean email body
    const emailBody = encodeURIComponent(
      generateDocumentText().replace(/\*/g, '').replace(/_/g, '')
    );
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${emailBody}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto select-none print-modal-overlay">
      <div className="bg-white border-2 border-slate-300 w-full max-w-2xl max-h-[96vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 print-modal-card relative">
        {/* Floating toast notification */}
        {toastMsg && (
          <div className="no-print absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-2 max-w-[90%]">
            {isGeneratingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
            ) : (
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            <span className="truncate">{toastMsg}</span>
          </div>
        )}

        {/* Top Header Bar */}
        <div className="no-print px-3 py-2 sm:px-4 sm:py-2.5 bg-[#1e5aa0] text-white shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center shrink-0">
                <Printer className="w-3.5 h-3.5 text-amber-300" />
              </div>
              <span className="font-bold text-xs sm:text-sm truncate">Vista de Comprobante</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 sm:w-8 sm:h-8 bg-white/20 hover:bg-white/30 active:scale-90 rounded-lg text-white flex items-center justify-center font-bold text-xs transition cursor-pointer shrink-0"
              title="Cerrar vista previa"
              aria-label="Cerrar vista de comprobante"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Action controls row: Formats toggle on left, Action buttons on right */}
          <div className="flex items-center justify-between gap-2 pt-2 mt-1.5 border-t border-white/15">
            {/* Format toggle: Ticket / Carta */}
            <div className="flex bg-white/10 p-0.5 rounded-lg border border-white/20 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setFormat('ticket')}
                className={`px-2 sm:px-2.5 py-1 rounded-md font-bold transition cursor-pointer text-xs ${
                  format === 'ticket' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-white/90 hover:text-white'
                }`}
              >
                Ticket <span className="hidden sm:inline">({ticketWidth})</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat('carta')}
                className={`px-2 sm:px-2.5 py-1 rounded-md font-bold transition cursor-pointer text-xs ${
                  format === 'carta' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-white/90 hover:text-white'
                }`}
              >
                Carta
              </button>
            </div>

            {/* Actions: Compartir & Imprimir */}
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              {/* Share dropdown button */}
              <div className="relative">
                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => setIsShareMenuOpen(!isShareMenuOpen)}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer active:scale-95"
                  title="Compartir comprobante emitido en PDF"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartir</span>
                </button>

                {isShareMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-slate-300 rounded-xl shadow-2xl z-50 p-1.5 space-y-1 text-slate-800 animate-in fade-in zoom-in-95">
                    {/* 1. Compartir PDF directamente */}
                    <button
                      type="button"
                      onClick={handleSharePdf}
                      className="w-full px-2.5 py-2 text-left rounded-lg bg-emerald-50/80 hover:bg-emerald-100 text-emerald-950 text-xs font-bold flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block leading-tight text-xs font-black">Compartir PDF</span>
                        <span className="text-[10px] text-emerald-700 font-medium">WhatsApp, Telegram o Apps</span>
                      </div>
                    </button>

                    {/* 2. Descargar PDF */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsShareMenuOpen(false);
                        handleDownloadPdf();
                      }}
                      className="w-full px-2.5 py-1.5 text-left rounded-lg hover:bg-rose-50 text-slate-800 hover:text-rose-900 text-xs font-bold flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <Download className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block leading-tight text-xs">Descargar PDF</span>
                        <span className="text-[10px] text-slate-500 font-normal">Guardar en el dispositivo</span>
                      </div>
                    </button>

                    {/* 3. Vía Correo / Email */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsShareMenuOpen(false);
                        handleShareEmail();
                      }}
                      className="w-full px-2.5 py-1.5 text-left rounded-lg hover:bg-blue-50 text-slate-800 hover:text-[#1e5aa0] text-xs font-bold flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#1e5aa0] text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <Mail className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block leading-tight text-xs">Vía Correo / Email</span>
                        <span className="text-[10px] text-slate-500 font-normal">Gmail / Outlook</span>
                      </div>
                    </button>

                    {/* 4. WhatsApp solo texto */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsShareMenuOpen(false);
                        handleShareWhatsApp();
                      }}
                      className="w-full px-2.5 py-1.5 text-left rounded-lg hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-2.5 transition border-t border-slate-100 pt-1.5 cursor-pointer"
                    >
                      <div className="w-7 h-7 rounded-lg bg-slate-600 text-white flex items-center justify-center shrink-0">
                        <Send className="w-3 h-3" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block leading-tight text-xs font-medium">WhatsApp (Solo Texto)</span>
                        <span className="text-[10px] text-slate-400 font-normal">Resumen rápido sin PDF</span>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handlePrint}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Canvas Area: Flex column with items-center, NO justify-center with overflow to avoid clipping bug */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-5 bg-slate-200/90 flex flex-col items-center w-full min-w-0 print-canvas-area">
          <div
            ref={printAreaRef}
            id="printable-document"
            className={`bg-white text-slate-900 shadow-xl transition-all h-fit w-full mx-auto min-w-0 ${
              format === 'ticket'
                ? ticketWidth === '58mm'
                  ? 'is-ticket-58mm max-w-[58mm] p-3 text-[10px] font-mono leading-tight rounded-xl border border-slate-200'
                  : 'is-ticket-80mm max-w-[80mm] p-3.5 sm:p-4 text-[11px] font-mono leading-snug rounded-xl border border-slate-200'
                : 'is-carta max-w-[700px] p-3 sm:p-7 text-xs font-sans leading-normal rounded-xl sm:rounded-2xl border border-slate-200 sm:min-h-[220mm]'
            }`}
          >
            {/* TICKET FORMAT */}
            {format === 'ticket' ? (
              <div className="space-y-2.5 text-slate-900 font-mono w-full min-w-0">
                {/* Header */}
                <div className="text-center pb-2 border-b border-dashed border-slate-400 space-y-0.5">
                  {config.logoUrl && config.showLogoOnReceipts !== false && (
                    <div className="text-center pb-1">
                      <img
                        src={config.logoUrl}
                        alt="Logo"
                        className="max-h-12 max-w-[80%] mx-auto mb-1 object-contain filter grayscale"
                      />
                    </div>
                  )}
                  <h2 className="font-black text-xs sm:text-sm uppercase tracking-tight">{config.businessName}</h2>
                  {config.legalName && <p className="text-[10px] text-slate-600">{config.legalName}</p>}
                  <p className="font-bold text-[10px]">RIF: {config.rif}</p>
                  {config.address && <p className="text-[9px] text-slate-600">{config.address}</p>}
                  {config.phone && <p className="text-[9px] text-slate-600">Tel: {config.phone}</p>}
                </div>

                {/* Doc metadata */}
                <div className="text-[10px] space-y-0.5 border-b border-dashed border-slate-400 pb-2">
                  <div className="flex justify-between font-bold">
                    <span>{title}</span>
                    <span>{docNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Fecha:</span>
                    <span>{formatDateTime(docDate)}</span>
                  </div>
                  {quote?.validUntil && (
                    <div className="flex justify-between text-slate-600">
                      <span>Válido hasta:</span>
                      <span>{formatDate(quote.validUntil)}</span>
                    </div>
                  )}
                  {sale?.cashierName && (
                    <div className="flex justify-between text-slate-600">
                      <span>Cajero:</span>
                      <span>{sale.cashierName}</span>
                    </div>
                  )}
                  {shift ? (
                    <div className="pt-0.5 text-[10px]">
                      <div><strong>Cajero Responsable:</strong> {shift.cashierName}</div>
                      <div><strong>Apertura de Turno:</strong> {formatDateTime(shift.openedAt)}</div>
                      {shift.closedAt && <div><strong>Cierre de Turno:</strong> {formatDateTime(shift.closedAt)}</div>}
                    </div>
                  ) : (
                    <div className="pt-0.5">
                      <div><strong>Cliente:</strong> {customerName}</div>
                      <div><strong>Doc:</strong> {customerDoc}</div>
                    </div>
                  )}
                  <div className="pt-1 flex justify-between font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                    <span>TASA OFICIAL:</span>
                    <span>Bs. {rate.toFixed(2)} / $</span>
                  </div>
                </div>

                {/* Shift Audit Breakdown (when printing a shift) */}
                {shift && (
                  <div className="space-y-2 border-b border-dashed border-slate-400 pb-2 text-[10px]">
                    <div className="bg-slate-50 p-2 rounded border border-slate-300 space-y-0.5">
                      <span className="font-bold text-slate-800 uppercase block text-[9px] border-b border-slate-200 pb-0.5">FONDOS INICIALES EN GAVETA:</span>
                      <div className="flex justify-between">
                        <span>Fondo Inicial ($):</span>
                        <span className="font-mono font-bold">{formatUSD(shift.initialCashUSD)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fondo Inicial (Bs):</span>
                        <span className="font-mono font-bold">{formatBS(shift.initialCashBS)}</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2 rounded border border-slate-300 space-y-0.5">
                      <span className="font-bold text-slate-800 uppercase block text-[9px] border-b border-slate-200 pb-0.5">VENTAS EN EL TURNO:</span>
                      <div className="flex justify-between">
                        <span>Efectivo Divisas ($):</span>
                        <span className="font-mono font-bold">{formatUSD(shift.expectedUSD.efectivo)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Zelle ($):</span>
                        <span className="font-mono font-bold">{formatUSD(shift.expectedUSD.zelle)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Efectivo Bolívares (Bs):</span>
                        <span className="font-mono font-bold">{formatBS(shift.expectedBS.efectivo)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Pago Móvil (Bs):</span>
                        <span className="font-mono font-bold">{formatBS(shift.expectedBS.pagoMovil)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Punto de Venta / Tarjetas:</span>
                        <span className="font-mono font-bold">{formatBS(shift.expectedBS.puntoVenta)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>BioPago BDV:</span>
                        <span className="font-mono font-bold">{formatBS(shift.expectedBS.biopago)}</span>
                      </div>
                    </div>

                    {shift.status === 'cerrada' && shift.countedUSD !== undefined && (
                      <div className="bg-emerald-50 p-2 rounded border border-emerald-300 space-y-0.5">
                        <span className="font-bold text-emerald-900 uppercase block text-[9px] border-b border-emerald-200 pb-0.5">ARQUEO FÍSICO CONTADO:</span>
                        <div className="flex justify-between">
                          <span>Declarado en Efectivo ($):</span>
                          <span className="font-mono font-bold">{formatUSD(shift.countedUSD)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Declarado en Efectivo (Bs):</span>
                          <span className="font-mono font-bold">{formatBS(shift.countedBS || 0)}</span>
                        </div>
                        <div className="flex justify-between font-bold pt-1 border-t border-emerald-200 text-xs">
                          <span>DIFERENCIA ($):</span>
                          <span className={Math.abs(shift.differenceUSD || 0) < 0.005 ? 'text-emerald-700' : 'text-rose-700 font-black'}>
                            {Math.abs(shift.differenceUSD || 0) < 0.005 ? 'Cuadrada (0.00)' : formatUSD(shift.differenceUSD || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-xs">
                          <span>DIFERENCIA (Bs.):</span>
                          <span className={Math.abs(shift.differenceBS || 0) < 0.01 ? 'text-emerald-700' : 'text-rose-700 font-black'}>
                            {Math.abs(shift.differenceBS || 0) < 0.01 ? 'Cuadrada (0.00)' : formatBS(shift.differenceBS || 0)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Items */}
                {items.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-bold border-b border-slate-800 pb-0.5 flex justify-between text-[9px] uppercase">
                      <span className="w-7">Cant.</span>
                      <span className="flex-1 px-1">Descripción</span>
                      <span className="w-12 text-right">P.U.($)</span>
                      <span className="w-12 text-right">Total($)</span>
                    </div>

                    <div className="divide-y divide-dashed divide-slate-300 space-y-1 py-0.5">
                      {items.map((item, idx) => (
                        <div key={idx} className="pt-1 text-[10px]">
                          <div className="flex justify-between font-medium">
                            <span className="w-7 text-slate-700">{item.quantity}</span>
                            <span className="flex-1 px-1 truncate font-semibold">{item.name}</span>
                            <span className="w-12 text-right text-slate-500">${item.priceUSD.toFixed(2)}</span>
                            <span className="w-12 text-right font-bold">${item.subtotalUSD.toFixed(2)}</span>
                          </div>
                          <div className="text-[9px] text-slate-500 text-right">
                            ({formatBS(toBs(item.subtotalUSD, rate))})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Totals */}
                <div className="border-t-2 border-slate-900 pt-1.5 space-y-1 text-right text-[11px]">
                  {subtotalUSD > 0 && subtotalUSD !== totalUSD && (
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-mono">{formatUSD(subtotalUSD)}</span>
                    </div>
                  )}

                  {taxUSD > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Impuestos:</span>
                      <span className="font-mono">+{formatUSD(taxUSD)}</span>
                    </div>
                  )}

                  {discountUSD > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Descuento:</span>
                      <span className="font-mono">-{formatUSD(discountUSD)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm font-black border-t border-slate-400 pt-1">
                    <span>TOTAL USD:</span>
                    <span className="font-mono">{formatUSD(totalUSD)}</span>
                  </div>

                  <div className="flex justify-between text-xs font-black text-slate-800">
                    <span>TOTAL BOLÍVARES:</span>
                    <span className="font-mono">{formatBS(totalBS)}</span>
                  </div>
                </div>

                {/* Payments breakdown */}
                {sale && sale.payments.length > 0 && (
                  <div className="border-t border-dashed border-slate-400 pt-1.5 text-[9px] space-y-0.5">
                    <span className="font-bold block text-slate-800">FORMAS DE PAGO:</span>
                    {sale.payments.map((p, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>{p.method}:</span>
                        <span>{formatUSD(p.amountUSD)} ({formatBS(p.amountBS)})</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer notes */}
                {config.receiptFooterMessage && (
                  <div className="text-center pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-600 space-y-0.5">
                    <p>{config.receiptFooterMessage}</p>
                  </div>
                )}
              </div>
            ) : (
              /* CARTA / INVOICE FULL FORMAT */
              <div className="space-y-3.5 sm:space-y-5 text-slate-800 w-full min-w-0">
                {/* Header row: Business information + Document Box */}
                <div className="flex flex-col sm:flex-row items-start justify-between border-b-2 border-slate-800 pb-3 gap-2.5 sm:gap-4 w-full min-w-0">
                  {/* Left: Company identity */}
                  <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                    {config.logoUrl && config.showLogoOnInvoices !== false ? (
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-slate-300 p-1 flex items-center justify-center bg-white shadow-2xs shrink-0">
                        <img src={config.logoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
                      </div>
                    ) : (
                      <div className="w-11 h-11 sm:w-13 sm:h-13 bg-[#1e5aa0] text-white rounded-xl flex items-center justify-center shrink-0 shadow-2xs">
                        <Store className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm sm:text-lg font-black text-slate-900 uppercase tracking-tight truncate leading-tight">
                        {config.businessName}
                      </h2>
                      {config.legalName && (
                        <p className="text-[11px] sm:text-xs text-slate-600 truncate">{config.legalName}</p>
                      )}
                      <p className="text-[11px] sm:text-xs font-mono font-bold text-slate-800 mt-0.5">
                        RIF: {config.rif}
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 truncate mt-0.5">
                        {config.address ? `${config.address} • ` : ''}Tel: {config.phone || '0424-0000000'}
                      </p>
                    </div>
                  </div>

                  {/* Right: Document badge box */}
                  <div className="border border-slate-300 rounded-xl p-2.5 sm:p-3 bg-slate-50 w-full sm:w-auto sm:min-w-[190px] shrink-0 text-left sm:text-right shadow-2xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block leading-tight">
                      {title}
                    </span>
                    <span className="text-sm sm:text-base font-mono font-black text-slate-900 block mt-0.5">
                      {docNumber}
                    </span>
                    <div className="text-[10px] sm:text-[11px] text-slate-600 mt-1 space-y-0.5">
                      <div>Fecha: {formatDateTime(docDate)}</div>
                      {quote?.validUntil && (
                        <div className="font-semibold text-amber-900">
                          Válido hasta: {formatDate(quote.validUntil)}
                        </div>
                      )}
                      {sale?.cashierName && (
                        <div>Cajero: {sale.cashierName}</div>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-800 font-mono font-bold bg-amber-100/90 border border-amber-300/60 px-1.5 py-0.5 rounded mt-1.5 inline-block sm:block text-center">
                      Tasa: Bs. {rate.toFixed(2)} / $
                    </div>
                  </div>
                </div>

                {/* Customer card / Shift header card */}
                {shift ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 text-xs flex flex-col sm:flex-row justify-between gap-3 w-full min-w-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Datos del Turno y Auditoría:
                      </span>
                      <div className="font-black text-slate-900 text-sm sm:text-base">
                        Cajero Responsable: {shift.cashierName}
                      </div>
                      <div className="text-slate-600 font-mono text-xs flex flex-wrap gap-x-4">
                        <span>Apertura: <strong>{formatDateTime(shift.openedAt)}</strong></span>
                        {shift.closedAt && <span>Cierre: <strong>{formatDateTime(shift.closedAt)}</strong></span>}
                      </div>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                        Estado del Turno:
                      </span>
                      <span className={`inline-block font-bold text-xs px-2.5 py-1 rounded-md border ${
                        shift.status === 'cerrada'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}>
                        {shift.status === 'cerrada' ? 'Corte Z (Cerrado)' : 'Corte X (En Curso)'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 sm:p-3 text-xs flex flex-col sm:flex-row justify-between gap-2 w-full min-w-0">
                    <div className="min-w-0 flex-1">
                      <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                        Datos del Cliente / Receptor:
                      </span>
                      <div className="font-black text-slate-900 text-xs sm:text-sm truncate">
                        {customerName}
                      </div>
                      <div className="text-slate-600 font-mono text-[11px] sm:text-xs mt-0.5 flex flex-wrap gap-x-3">
                        <span>Doc / RIF: <strong>{customerDoc}</strong></span>
                        {customerPhone && <span>Tel: {customerPhone}</span>}
                      </div>
                      {customerAddress && (
                        <div className="text-slate-500 text-[10px] sm:text-[11px] truncate mt-0.5">
                          Dir: {customerAddress}
                        </div>
                      )}
                    </div>
                    <div className="sm:text-right shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                      <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                        Condición Comercial:
                      </span>
                      <span className="inline-block font-bold text-xs px-2 py-0.5 rounded-md bg-blue-50 text-[#1e5aa0] border border-blue-200">
                        {sale?.isCredit ? 'Venta a Crédito' : quote ? 'Cotización / Presupuesto' : 'Contado'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Shift Tables in Carta format */}
                {shift && (
                  <div className="w-full min-w-0 space-y-3">
                    <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
                      <table className="w-full text-left text-xs min-w-[460px]">
                        <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Concepto / Forma de Pago</th>
                            <th className="py-2.5 px-3 text-right">Monto USD ($)</th>
                            <th className="py-2.5 px-3 text-right">Monto Bolívares (Bs.)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                          <tr className="bg-slate-50/70 font-semibold">
                            <td className="py-2 px-3">Fondo Inicial en Gaveta</td>
                            <td className="py-2 px-3 text-right font-mono font-bold">{formatUSD(shift.initialCashUSD)}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800">{formatBS(shift.initialCashBS)}</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas Efectivo Divisas ($)</td>
                            <td className="py-2 px-3 text-right font-mono font-bold">{formatUSD(shift.expectedUSD.efectivo)}</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas Zelle ($)</td>
                            <td className="py-2 px-3 text-right font-mono font-bold">{formatUSD(shift.expectedUSD.zelle)}</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas Efectivo Bolívares (Bs)</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800">{formatBS(shift.expectedBS.efectivo)}</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas Pago Móvil (Bs)</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800">{formatBS(shift.expectedBS.pagoMovil)}</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas Punto de Venta / Tarjetas (Bs)</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800">{formatBS(shift.expectedBS.puntoVenta)}</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3">Ventas BioPago BDV (Bs)</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-400">-</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-amber-800">{formatBS(shift.expectedBS.biopago)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {shift.status === 'cerrada' && shift.countedUSD !== undefined && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">
                        <span className="font-bold uppercase text-[10px] text-emerald-900 block border-b border-emerald-200 pb-1">
                          Resultado de Arqueo y Cierre Físico
                        </span>
                        <div className="flex justify-between py-0.5">
                          <span>Dinero Efectivo Declarado en Divisas:</span>
                          <span className="font-mono font-bold">{formatUSD(shift.countedUSD)}</span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span>Dinero Efectivo Declarado en Bolívares:</span>
                          <span className="font-mono font-bold">{formatBS(shift.countedBS || 0)}</span>
                        </div>
                        <div className="flex justify-between py-1 border-t border-emerald-200 font-bold text-sm">
                          <span>Diferencia de Caja ($):</span>
                          <span className={Math.abs(shift.differenceUSD || 0) < 0.005 ? 'text-emerald-700' : 'text-rose-700 font-black'}>
                            {Math.abs(shift.differenceUSD || 0) < 0.005 ? 'Caja Cuadrada Exacta (0.00)' : formatUSD(shift.differenceUSD || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between py-0.5 font-bold text-sm">
                          <span>Diferencia de Caja (Bs.):</span>
                          <span className={Math.abs(shift.differenceBS || 0) < 0.01 ? 'text-emerald-700' : 'text-rose-700 font-black'}>
                            {Math.abs(shift.differenceBS || 0) < 0.01 ? 'Caja Cuadrada Exacta (0.00)' : formatBS(shift.differenceBS || 0)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Items Section */}
                {items.length > 0 && (
                  <div className="w-full min-w-0 space-y-2">
                    {/* Mobile helper toolbar */}
                    <div className="no-print sm:hidden flex items-center justify-between text-[11px] pb-1 px-0.5 border-b border-slate-200">
                      <span className="font-bold text-slate-700">
                        Artículos ({items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setMobileTableView(!mobileTableView)}
                        className="text-[10px] font-bold text-[#1e5aa0] hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md flex items-center gap-1 border border-blue-200 transition"
                      >
                        {mobileTableView ? (
                          <>
                            <LayoutList className="w-3 h-3" />
                            <span>Ver Lista Móvil</span>
                          </>
                        ) : (
                          <>
                            <TableIcon className="w-3 h-3" />
                            <span>Ver Tabla Completa</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* 1) MOBILE SCREEN CARD LIST: Renders by default on phones, guarantees 100% visible text without cutoffs */}
                    <div className={`space-y-1.5 no-print ${mobileTableView ? 'hidden' : 'sm:hidden'}`}>
                      {items.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-50/80 border border-slate-200 rounded-xl p-2.5 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 text-xs leading-snug">
                              <span className="inline-block bg-slate-200 text-slate-800 px-1.5 py-0.2 rounded font-mono text-[10px] mr-1.5 font-black">
                                {item.quantity} {item.unit || 'und'}
                              </span>
                              {item.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                              <span>Cód: {item.code}</span>
                              <span>•</span>
                              <span>P.U: ${item.priceUSD.toFixed(2)}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-black font-mono text-xs text-slate-900">
                              ${item.subtotalUSD.toFixed(2)}
                            </div>
                            <div className="text-[10px] font-mono font-bold text-amber-700">
                              {formatBS(toBs(item.subtotalUSD, rate))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 2) FORMAL TABLE: Displayed on Tablets/Desktop, in Print mode, or when user toggles table mode on phone */}
                    <div
                      className={`w-full overflow-x-auto rounded-xl border border-slate-200 shadow-2xs ${
                        !mobileTableView ? 'hidden sm:block print:block' : 'block print:block'
                      }`}
                    >
                      <table className="w-full text-left text-xs min-w-[460px]">
                        <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[9px] sm:text-[10px] border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-2.5">Código</th>
                            <th className="py-2 px-2.5">Descripción</th>
                            <th className="py-2 px-2 text-center">Cant.</th>
                            <th className="py-2 px-2.5 text-right">P. Unitario ($)</th>
                            <th className="py-2 px-2.5 text-right">Total ($)</th>
                            <th className="py-2 px-2.5 text-right">Total (Bs.)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {items.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="py-2 px-2.5 font-mono text-slate-500 text-[11px]">{item.code}</td>
                              <td className="py-2 px-2.5 font-bold text-slate-900 text-xs">{item.name}</td>
                              <td className="py-2 px-2 text-center font-bold text-xs">
                                {item.quantity} {item.unit || ''}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono text-slate-600 text-[11px]">
                                ${item.priceUSD.toFixed(2)}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900 text-xs">
                                ${item.subtotalUSD.toFixed(2)}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-bold text-amber-800 text-[11px]">
                                {formatBS(toBs(item.subtotalUSD, rate))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Bottom Totals and Payments summary */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-3 pt-2">
                  {/* Left: Payments detail (if sale) */}
                  <div className="w-full sm:flex-1 min-w-0">
                    {sale && sale.payments.length > 0 && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs space-y-1">
                        <span className="font-bold text-[10px] uppercase text-slate-600 block">
                          Detalle de Pago:
                        </span>
                        <div className="space-y-0.5">
                          {sale.payments.map((p, idx) => (
                            <div key={idx} className="flex justify-between text-slate-700 text-[11px]">
                              <span>{p.method}:</span>
                              <span className="font-mono font-bold">
                                {formatUSD(p.amountUSD)} ({formatBS(p.amountBS)})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Totals summary card */}
                  <div className="w-full sm:w-72 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs shrink-0 shadow-2xs">
                    {subtotalUSD > 0 && subtotalUSD !== totalUSD && (
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal:</span>
                        <span className="font-mono">{formatUSD(subtotalUSD)}</span>
                      </div>
                    )}

                    {taxUSD > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Impuestos (IVA):</span>
                        <span className="font-mono">+{formatUSD(taxUSD)}</span>
                      </div>
                    )}

                    {discountUSD > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Descuento Aplicado:</span>
                        <span className="font-mono">-{formatUSD(discountUSD)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-baseline font-black text-sm sm:text-base border-t border-slate-300 pt-1.5">
                      <span className="text-slate-900">TOTAL USD:</span>
                      <span className="font-mono text-emerald-700">{formatUSD(totalUSD)}</span>
                    </div>

                    <div className="flex justify-between items-baseline font-bold text-xs sm:text-sm text-amber-800">
                      <span>TOTAL BOLÍVARES:</span>
                      <span className="font-mono">{formatBS(totalBS)}</span>
                    </div>
                  </div>
                </div>

                {/* Signatures block */}
                <div className="grid grid-cols-2 gap-4 sm:gap-12 pt-6 sm:pt-10 border-t border-slate-200 text-center text-xs">
                  <div>
                    <div className="border-t border-slate-400 w-28 sm:w-40 mx-auto mb-1" />
                    <span className="font-bold text-slate-800 block text-[10px] sm:text-xs">Emitido Conforme</span>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 truncate block">{config.businessName}</span>
                  </div>
                  <div>
                    <div className="border-t border-slate-400 w-28 sm:w-40 mx-auto mb-1" />
                    <span className="font-bold text-slate-800 block text-[10px] sm:text-xs">Recibido Conforme</span>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 truncate block">{customerName}</span>
                  </div>
                </div>

                {/* Footer notes */}
                {config.receiptFooterMessage && (
                  <div className="text-center pt-2 text-[10px] text-slate-500 border-t border-dashed border-slate-200">
                    <p>{config.receiptFooterMessage}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
