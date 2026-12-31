import React, { useState, useMemo, useRef } from 'react';
import {
  FileText,
  Upload,
  Camera,
  Search,
  Receipt,
  FileSpreadsheet,
  CreditCard,
  Building2,
  Calendar,
  CheckCircle,
  Eye,
  Trash2,
  Share2,
  Mail,
  Printer,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Clock,
  ArrowUpRight,
  X,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CommercialDocument } from '../../types';
import { formatBS, formatUSD, formatDate, formatDateTime, toBs, openExternalUrl } from '../../utils/formatters';
import { QuickDocumentUploadModal } from './QuickDocumentUploadModal';

export const DocumentManagerView: React.FC = () => {
  const {
    documents,
    addDocument,
    deleteDocument,
    processDocumentToInventory,
    config,
    handleImportInventoryExcel,
    handleDownloadInventoryTemplate,
    handleExportInventoryExcel,
    products,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [uploadModalType, setUploadModalType] = useState<CommercialDocument['docType']>('factura_proveedor');
  const [previewDoc, setPreviewDoc] = useState<CommercialDocument | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pendingExcelFile, setPendingExcelFile] = useState<File | null>(null);
  const [isImportingExcel, setIsImportingExcel] = useState(false);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage((prev) => (prev?.text === text ? null : prev)), 4500);
  };

  const excelInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return documents.filter((doc) => {
      const matchType = filterType === 'all' || doc.docType === filterType;
      const matchStatus = filterStatus === 'all' || doc.status === filterStatus;
      const matchSearch =
        !term ||
        doc.docNumber.toLowerCase().includes(term) ||
        doc.title.toLowerCase().includes(term) ||
        doc.entityName.toLowerCase().includes(term) ||
        (doc.entityDoc && doc.entityDoc.toLowerCase().includes(term)) ||
        (doc.notes && doc.notes.toLowerCase().includes(term)) ||
        (doc.paymentReference && doc.paymentReference.toLowerCase().includes(term));
      return matchType && matchStatus && matchSearch;
    });
  }, [documents, searchTerm, filterType, filterStatus]);

  const stats = useMemo(() => {
    let totalPurchasesUSD = 0;
    let pendingToProcess = 0;
    let invoicesCount = 0;
    let vouchersCount = 0;

    documents.forEach((d) => {
      if (d.docType === 'factura_proveedor' || d.docType === 'nota_entrega_proveedor') {
        totalPurchasesUSD += d.totalUSD;
        invoicesCount++;
        if (d.status === 'cargado' && d.items && d.items.length > 0) {
          pendingToProcess++;
        }
      }
      if (d.docType === 'comprobante_pago') {
        vouchersCount++;
      }
    });

    return {
      totalDocs: documents.length,
      totalPurchasesUSD: Number(totalPurchasesUSD.toFixed(2)),
      totalPurchasesBS: toBs(totalPurchasesUSD, config.exchangeRate),
      pendingToProcess,
      invoicesCount,
      vouchersCount,
    };
  }, [documents, config.exchangeRate]);

  const handleProcessToStock = async (doc: CommercialDocument) => {
    if (!doc.items || doc.items.length === 0) {
      showToast('Este documento no tiene productos especificados para ingresar al stock.', 'err');
      return;
    }
    setProcessingId(doc.id);
    const res = await processDocumentToInventory(doc.id);
    setProcessingId(null);
    showToast(res.message, res.success ? 'ok' : 'err');
  };

  const handleDelete = (doc: CommercialDocument) => {
    if (confirmDeleteId === doc.id) {
      deleteDocument(doc.id);
      setConfirmDeleteId(null);
      showToast(`Documento ${doc.docNumber} eliminado.`);
    } else {
      setConfirmDeleteId(doc.id);
    }
  };

  const handleShareWhatsApp = (doc: CommercialDocument) => {
    const text = `*DOCUMENTO: ${doc.docNumber}*\n` +
      `*Tipo:* ${doc.title}\n` +
      `*Emisor:* ${doc.entityName} ${doc.entityDoc ? `(${doc.entityDoc})` : ''}\n` +
      `*Fecha:* ${formatDate(doc.date)}\n` +
      `*Monto:* $${doc.totalUSD.toFixed(2)} (Bs. ${toBs(doc.totalUSD, config.exchangeRate).toLocaleString('es-VE')})\n` +
      (doc.paymentReference ? `*Referencia:* ${doc.paymentReference}\n` : '') +
      (doc.notes ? `*Notas:* ${doc.notes}\n` : '');

    const encoded = encodeURIComponent(text);
    openExternalUrl(`https://api.whatsapp.com/send?text=${encoded}`);
  };

  const handleShareEmail = (doc: CommercialDocument) => {
    const subject = encodeURIComponent(`${doc.title} - ${doc.docNumber} (${doc.entityName})`);
    const bodyText = `DOCUMENTO: ${doc.docNumber}\n` +
      `Tipo: ${doc.title}\n` +
      `Emisor/Proveedor: ${doc.entityName} ${doc.entityDoc ? `(${doc.entityDoc})` : ''}\n` +
      `Fecha: ${formatDate(doc.date)}\n` +
      `Monto: $${doc.totalUSD.toFixed(2)} (Bs. ${toBs(doc.totalUSD, config.exchangeRate).toLocaleString('es-VE')})\n` +
      (doc.paymentReference ? `Referencia de Pago: ${doc.paymentReference}\n` : '') +
      (doc.notes ? `Notas: ${doc.notes}\n` : '') +
      (doc.items && doc.items.length > 0
        ? `\nArtículos (${doc.items.length}):\n` + doc.items.map(it => `• ${it.name}: ${it.quantity} ${it.unit || 'und'} x $${(it.costUSD || it.priceUSD || 0).toFixed(2)}`).join('\n')
        : '');

    window.location.href = `mailto:?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingExcelFile(file);
    e.target.value = '';
  };

  const handleConfirmExcelImport = async () => {
    if (!pendingExcelFile) return;
    setIsImportingExcel(true);
    const file = pendingExcelFile;
    const res = await handleImportInventoryExcel(file, 'merge');
    setIsImportingExcel(false);
    setPendingExcelFile(null);
    if (res.success) {
      addDocument({
        docNumber: `EXCEL-${Date.now().toString().slice(-4)}`,
        docType: 'documento_inventario',
        title: `Carga de Inventario Excel (${file.name})`,
        entityName: 'Importación de Archivo',
        date: new Date().toISOString(),
        totalUSD: 0,
        totalBS: 0,
        exchangeRate: config.exchangeRate,
        status: 'procesado_a_inventario',
        fileName: file.name,
        notes: `Se crearon ${res.createdCount} productos nuevos y se actualizaron ${res.updatedCount}.`,
        uploadedBy: 'Usuario Móvil',
      });
      showToast(`Archivo procesado: ${res.createdCount} productos creados y ${res.updatedCount} actualizados.`);
    } else {
      showToast(`Error al procesar Excel: ${res.errors.join(' | ')}`, 'err');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Alert toast message */}
      {alertMessage && (
        <div
          className={`p-3 rounded-xl shadow-lg flex items-center justify-between text-xs font-bold animate-in fade-in ${
            alertMessage.type === 'err' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {alertMessage.type === 'err' ? (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span className="break-words">{alertMessage.text}</span>
          </div>
          <button type="button" onClick={() => setAlertMessage(null)} className="text-white/80 hover:text-white shrink-0 ml-2 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Excel import confirmation bar */}
      {pendingExcelFile && (
        <div className="p-3 bg-blue-50 border border-blue-300 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-black text-[#1e5aa0] block">Importar inventario desde Excel</span>
            <span className="text-slate-600 truncate block">{pendingExcelFile.name} — se actualizarán existencias y precios.</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={handleConfirmExcelImport}
              className="px-3 py-1.5 bg-[#02998a] hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold cursor-pointer"
            >
              {isImportingExcel ? 'Importando...' : 'Confirmar Importación'}
            </button>
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={() => setPendingExcelFile(null)}
              className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-xl font-bold cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Title & Quick Actions */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1e5aa0] to-[#02998a] text-white flex items-center justify-center shadow-xs shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Carga y Gestión de Documentos</span>
              <span className="text-[10px] bg-teal-100 text-[#02998a] font-bold px-2 py-0.5 rounded-full border border-teal-200 hidden sm:inline-flex shrink-0">
                Móvil
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Fotografíe facturas, cargue notas de entrega y procese mercancía al inventario
            </p>
          </div>
        </div>

        {/* Primary action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setUploadModalType('factura_proveedor');
              setIsUploadModalOpen(true);
            }}
            className="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer active:scale-95 shrink-0"
          >
            <Camera className="w-4 h-4 text-amber-300" />
            <span>Foto / Cargar Factura</span>
          </button>

          <button
            type="button"
            onClick={() => excelInputRef.current?.click()}
            className="px-3 sm:px-3.5 py-2 sm:py-2.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer active:scale-95 shrink-0"
            title="Cargar catálogo completo desde archivo Excel .xlsx"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden xs:inline">Cargar Excel</span>
          </button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Quick stats banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Total Documentos</span>
          <div className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5 truncate">{stats.totalDocs}</div>
          <span className="text-[10px] text-slate-400 truncate block">Archivados en sistema</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">Compras a Proveedor</span>
          <div className="text-base sm:text-lg font-black text-[#1e5aa0] font-mono mt-0.5 truncate">{formatUSD(stats.totalPurchasesUSD)}</div>
          <span className="text-[10px] text-amber-700 font-mono font-semibold truncate block">
            {formatBS(stats.totalPurchasesBS)}
          </span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider block truncate">Por Ingresar a Stock</span>
          <div className="text-base sm:text-lg font-black text-amber-600 font-mono mt-0.5 truncate">{stats.pendingToProcess}</div>
          <span className="text-[10px] text-amber-700 truncate block">Facturas con mercancía</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-purple-700 font-bold uppercase tracking-wider block truncate">Comprobantes de Pago</span>
          <div className="text-base sm:text-lg font-black text-purple-700 font-mono mt-0.5 truncate">{stats.vouchersCount}</div>
          <span className="text-[10px] text-slate-400 truncate block">Captures y transferencias</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por número de factura, proveedor, cliente, referencia..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none focus:bg-white transition"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-700"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs font-bold">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'factura_proveedor', label: 'Facturas Proveedor' },
            { id: 'nota_entrega_proveedor', label: 'Notas de Entrega' },
            { id: 'comprobante_pago', label: 'Comprobantes de Pago' },
            { id: 'documento_inventario', label: 'Excel / Inventario' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition cursor-pointer border ${
                filterType === tab.id
                  ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Document Cards List */}
      <div className={filteredDocs.length === 0 ? "space-y-3" : "grid grid-cols-1 md:grid-cols-2 gap-3"}>
        {filteredDocs.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-10 text-center text-slate-400 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <FileText className="w-6 h-6 stroke-1" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-700">No hay documentos registrados</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {searchTerm || filterType !== 'all'
                  ? 'No se encontraron documentos con los filtros seleccionados.'
                  : 'Fotografíe o cargue facturas de proveedores y notas de entrega para abastecer su inventario.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUploadModalType('factura_proveedor');
                setIsUploadModalOpen(true);
              }}
              className="px-5 py-2.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-xs transition"
            >
              <Camera className="w-4 h-4 text-amber-300" />
              <span>Tomar Foto / Cargar Primer Documento</span>
            </button>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const isInvoice = doc.docType === 'factura_proveedor';
            const isDeliveryNote = doc.docType === 'nota_entrega_proveedor';
            const isPaymentVoucher = doc.docType === 'comprobante_pago';
            const isExcel = doc.docType === 'documento_inventario';
            const hasItems = doc.items && doc.items.length > 0;
            const isProcessed = doc.status === 'procesado_a_inventario';

            return (
              <div
                key={doc.id}
                className="bg-white border border-slate-300 hover:border-[#1e5aa0] rounded-2xl p-3.5 sm:p-4 shadow-xs transition space-y-3 min-w-0"
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {/* Thumbnail / Icon */}
                    <div
                      onClick={() => doc.fileUrl && setPreviewDoc(doc)}
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 border cursor-pointer overflow-hidden ${
                        doc.fileUrl
                          ? 'border-teal-300 bg-slate-100'
                          : isInvoice
                          ? 'bg-blue-50 text-[#1e5aa0] border-blue-200'
                          : isDeliveryNote
                          ? 'bg-teal-50 text-[#02998a] border-teal-200'
                          : isPaymentVoucher
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                      title={doc.fileUrl ? 'Clic para ver imagen en grande' : ''}
                    >
                      {doc.fileUrl && doc.fileType?.startsWith('image/') ? (
                        <img src={doc.fileUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      ) : isInvoice ? (
                        <Receipt className="w-5 h-5 sm:w-6 sm:h-6" />
                      ) : isDeliveryNote ? (
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                      ) : isPaymentVoucher ? (
                        <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
                      ) : (
                        <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-xs text-slate-900 shrink-0">{doc.docNumber}</span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border shrink-0 ${
                            isInvoice
                              ? 'bg-blue-50 text-[#1e5aa0] border-blue-200'
                              : isDeliveryNote
                              ? 'bg-teal-50 text-[#02998a] border-teal-200'
                              : isPaymentVoucher
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {isInvoice
                            ? 'Factura Compra'
                            : isDeliveryNote
                            ? 'Nota de Entrega'
                            : isPaymentVoucher
                            ? 'Comprobante Pago'
                            : 'Excel Inventario'}
                        </span>

                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                            isProcessed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isProcessed ? '✓ En Inventario' : '⏳ Registrado'}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs sm:text-sm text-slate-800 truncate mt-0.5">{doc.title}</h4>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        {doc.entityName} {doc.entityDoc ? `• ${doc.entityDoc}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Amount badge */}
                  <div className="text-right flex-shrink-0 ml-1.5">
                    <div className="text-sm sm:text-base font-black font-mono text-slate-900 leading-tight">
                      {formatUSD(doc.totalUSD)}
                    </div>
                    {doc.totalUSD > 0 && (
                      <div className="text-[10px] text-amber-800 font-mono font-bold">
                        {formatBS(doc.totalBS)}
                      </div>
                    )}
                    <span className="text-[9px] text-slate-400 font-mono block mt-0.5 truncate">{formatDate(doc.date)}</span>
                  </div>
                </div>

                {/* Items summary pill if present */}
                {hasItems && (
                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                      <span>Artículos en este documento ({doc.items!.length}):</span>
                      <span className="font-mono text-emerald-700 font-bold">
                        Total {doc.items!.reduce((acc, i) => acc + i.quantity, 0)} unids.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-24 overflow-y-auto pr-1">
                      {doc.items!.map((it, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-[11px] bg-white p-1.5 rounded border border-slate-200"
                        >
                          <span className="truncate text-slate-800 font-medium">{it.name}</span>
                          <span className="font-mono font-bold text-slate-700 flex-shrink-0 ml-2">
                            +{it.quantity} {it.unit || 'Und'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes or Ref if present */}
                {(doc.paymentReference || doc.notes) && (
                  <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap bg-slate-50/50 p-2 rounded-lg">
                    {doc.paymentReference && (
                      <span className="font-mono font-bold text-slate-700">Ref: {doc.paymentReference}</span>
                    )}
                    {doc.notes && <span className="italic">{doc.notes}</span>}
                  </div>
                )}

                {/* Action buttons bar */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {doc.fileUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1e5aa0] font-bold text-xs rounded-lg flex items-center gap-1 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Foto / Archivo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(doc)}
                      className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-lg flex items-center gap-1 transition"
                      title="Compartir resumen por WhatsApp"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareEmail(doc)}
                      className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-lg flex items-center gap-1 transition"
                      title="Enviar resumen por Correo Electrónico"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Email</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Process to stock button */}
                    {hasItems && !isProcessed && (
                      <button
                        type="button"
                        disabled={processingId === doc.id}
                        onClick={() => handleProcessToStock(doc)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-2xs transition active:scale-95"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{processingId === doc.id ? 'Ingresando...' : 'Cargar a Inventario'}</span>
                      </button>
                    )}

                    {confirmDeleteId === doc.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(doc)}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Eliminar documento"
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

      {/* Upload document modal */}
      <QuickDocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        initialType={uploadModalType}
      />

      {/* Document Photo / File Fullscreen Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs sm:text-sm">{previewDoc.title}</h4>
                <p className="text-[10px] text-slate-400 font-mono">
                  {previewDoc.docNumber} • {previewDoc.entityName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 flex items-center justify-center bg-slate-100">
              {previewDoc.fileUrl && previewDoc.fileType?.startsWith('image/') ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.title}
                  className="max-h-[65vh] w-auto object-contain rounded-lg shadow-md border"
                />
              ) : (
                <div className="p-8 text-center space-y-3">
                  <FileText className="w-16 h-16 text-[#1e5aa0] mx-auto" />
                  <p className="font-bold text-slate-800 text-sm">{previewDoc.fileName || 'Archivo digital'}</p>
                  <a
                    href={previewDoc.fileUrl}
                    download={previewDoc.fileName || 'documento'}
                    className="inline-block px-4 py-2 bg-[#1e5aa0] text-white font-bold rounded-xl text-xs shadow-xs"
                  >
                    Descargar Archivo Adjunto
                  </a>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-600">
                Total: <strong>{formatUSD(previewDoc.totalUSD)}</strong> ({formatBS(previewDoc.totalBS)})
              </span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
