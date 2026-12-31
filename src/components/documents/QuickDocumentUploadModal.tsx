import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Camera,
  Upload,
  X,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  Receipt,
  CreditCard,
  Building2,
  Calendar,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CommercialDocument, DocumentItem } from '../../types';
import { formatBS, formatUSD, padNumber, toBs } from '../../utils/formatters';

interface QuickDocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: CommercialDocument['docType'];
}

export const QuickDocumentUploadModal: React.FC<QuickDocumentUploadModalProps> = ({
  isOpen,
  onClose,
  initialType = 'factura_proveedor',
}) => {
  const { config, currentCashier, products, addDocument, processDocumentToInventory, isLandscape } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [docType, setDocType] = useState<CommercialDocument['docType']>(initialType);
  const [docNumber, setDocNumber] = useState<string>(() => {
    const prefix = initialType === 'factura_proveedor' ? 'FAC-PROV' : initialType === 'nota_entrega_proveedor' ? 'NOTA-ENT' : 'COMP';
    return `${prefix}-${padNumber((config.nextDocNumber || 101), 4)}`;
  });
  const [title, setTitle] = useState<string>('');
  const [entityName, setEntityName] = useState<string>('');
  const [entityDoc, setEntityDoc] = useState<string>('');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [totalUSD, setTotalUSD] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('pago_movil');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [autoProcessStock, setAutoProcessStock] = useState<boolean>(true);

  // File / Image
  const [fileUrl, setFileUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [fileType, setFileType] = useState<string>('');

  // Items for invoice / delivery note
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [itemQuantity, setItemQuantity] = useState<string>('1');
  const [itemCost, setItemCost] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prefix =
      initialType === 'factura_proveedor'
        ? 'FAC-PROV'
        : initialType === 'nota_entrega_proveedor'
        ? 'NOTA-ENT'
        : 'COMP';
    setDocType(initialType);
    setDocNumber(`${prefix}-${padNumber(config.nextDocNumber || 101, 4)}`);
    setTitle('');
    setEntityName('');
    setEntityDoc('');
    setDate(new Date().toISOString().slice(0, 10));
    setTotalUSD('');
    setPaymentReference('');
    setNotes('');
    setAutoProcessStock(true);
    setFileUrl('');
    setFileName('');
    setFileType('');
    setItems([]);
    setSelectedProductId('');
    setItemQuantity('1');
    setItemCost('');
    setFormError(null);
  }, [isOpen, initialType, config.nextDocNumber]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileType(file.type);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFileUrl(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      // PDF or Excel marker
      setFileUrl(URL.createObjectURL(file));
    }
  };

  const handleAddItem = () => {
    const qty = parseFloat(itemQuantity);
    if (!qty || qty <= 0) return;

    if (selectedProductId) {
      const prod = products.find((p) => p.id === selectedProductId);
      if (prod) {
        const cost = parseFloat(itemCost) || prod.costUSD;
        setItems((prev) => [
          ...prev,
          {
            code: prod.code,
            name: prod.name,
            quantity: qty,
            costUSD: cost,
            priceUSD: prod.priceUSD,
            unit: prod.unit,
          },
        ]);
        setSelectedProductId('');
        setItemQuantity('1');
        setItemCost('');
        return;
      }
    }
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const calculateItemsTotal = () => {
    return items.reduce((acc, i) => acc + i.quantity * (i.costUSD || 0), 0);
  };

  const handleSyncItemsTotal = () => {
    const sum = calculateItemsTotal();
    if (sum > 0) {
      setTotalUSD(sum.toFixed(2));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!docNumber.trim() || !entityName.trim()) {
      setFormError('Por favor ingrese el número de documento y el nombre del emisor o proveedor.');
      return;
    }

    const tUSD = parseFloat(totalUSD) || calculateItemsTotal();
    const tBS = toBs(tUSD, config.exchangeRate);

    const newDoc = addDocument({
      docNumber: docNumber.trim(),
      docType,
      title: title.trim() || `${docType === 'factura_proveedor' ? 'Factura' : docType === 'nota_entrega_proveedor' ? 'Nota de Entrega' : 'Comprobante'} - ${entityName.trim()}`,
      entityName: entityName.trim(),
      entityDoc: entityDoc.trim() || undefined,
      date: new Date(`${date}T12:00:00`).toISOString(),
      totalUSD: tUSD,
      totalBS: tBS,
      exchangeRate: config.exchangeRate,
      paymentMethod,
      paymentReference: paymentReference.trim() || undefined,
      status: 'cargado',
      items: items.length > 0 ? items : undefined,
      fileUrl: fileUrl || undefined,
      fileName: fileName || undefined,
      fileType: fileType || undefined,
      notes: notes.trim() || undefined,
      uploadedBy: currentCashier.name,
    });

    // If auto process to stock and has items
    if (autoProcessStock && items.length > 0) {
      await processDocumentToInventory(newDoc.id);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div
        className={`bg-white border-2 border-slate-300 w-full rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 transition-all ${
          isLandscape ? 'max-w-4xl max-h-[96vh]' : 'max-w-xl max-h-[92vh]'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">
                Carga Rápida de Documento {isLandscape ? '• Horizontal' : ''}
              </h3>
              <p className="text-[10px] text-blue-200">Factura proveedor, nota de entrega o comprobante</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className={`p-3 sm:p-4 overflow-y-auto text-xs bg-slate-50 flex-1 ${
            isLandscape ? 'grid grid-cols-2 gap-3.5 space-y-0' : 'space-y-3.5'
          }`}
        >
          {/* COLUMN 1: Type, Attachment & Metadata */}
          <div className="space-y-3">
            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {/* Document Type Selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-1 uppercase tracking-wide">
                Tipo de Documento:
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDocType('factura_proveedor');
                    setDocNumber(`FAC-PROV-${padNumber(config.nextDocNumber || 101, 4)}`);
                  }}
                  className={`py-1.5 px-1.5 rounded-xl font-bold border transition flex flex-col items-center gap-1 cursor-pointer ${
                    docType === 'factura_proveedor'
                      ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Factura Compra</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDocType('nota_entrega_proveedor');
                    setDocNumber(`NOTA-ENT-${padNumber(config.nextDocNumber || 101, 4)}`);
                  }}
                  className={`py-1.5 px-1.5 rounded-xl font-bold border transition flex flex-col items-center gap-1 cursor-pointer ${
                    docType === 'nota_entrega_proveedor'
                      ? 'bg-[#02998a] text-white border-[#02998a] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Nota de Entrega</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDocType('comprobante_pago');
                    setDocNumber(`COMP-${padNumber(config.nextDocNumber || 101, 4)}`);
                  }}
                  className={`py-1.5 px-1.5 rounded-xl font-bold border transition flex flex-col items-center gap-1 cursor-pointer ${
                    docType === 'comprobante_pago'
                      ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Comprobante Pago</span>
                </button>
              </div>
            </div>

            {/* Camera / File Attachment section */}
            <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
              <span className="text-[10px] font-bold text-slate-700 block uppercase">
                Foto o Archivo del Documento:
              </span>

              {fileUrl ? (
                <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center gap-2.5 truncate">
                    {fileType.startsWith('image/') ? (
                      <img src={fileUrl} alt="Preview" className="w-10 h-10 object-cover rounded border" />
                    ) : (
                      <div className="w-10 h-10 rounded bg-blue-100 text-[#1e5aa0] flex items-center justify-center font-bold text-xs">
                        DOC
                      </div>
                    )}
                    <div className="truncate">
                      <span className="font-bold text-slate-800 block truncate text-xs">{fileName || 'Documento adjunto'}</span>
                      <span className="text-[10px] text-emerald-600 font-semibold">✓ Archivo cargado</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFileUrl('');
                      setFileName('');
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    title="Quitar archivo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-2.5 px-2 bg-teal-50 hover:bg-teal-100 text-[#02998a] border border-teal-300 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                  >
                    <Camera className="w-4 h-4 text-[#02998a]" />
                    <span className="text-xs">Tomar Foto</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2.5 px-2 bg-blue-50 hover:bg-blue-100 text-[#1e5aa0] border border-blue-300 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                  >
                    <Upload className="w-4 h-4 text-[#1e5aa0]" />
                    <span className="text-xs">Subir Archivo</span>
                  </button>
                </div>
              )}

              {/* Hidden mobile camera and file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Document metadata */}
            <div className="grid grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">N° Documento *</label>
                <input
                  type="text"
                  required
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  placeholder="FAC-00918"
                  className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Fecha Emisión *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                  {docType === 'comprobante_pago' ? 'Cliente / Pagador *' : 'Proveedor / Emisor *'}
                </label>
                <input
                  type="text"
                  required
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder="Nombre o Empresa..."
                  className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">RIF / Cédula</label>
                <input
                  type="text"
                  value={entityDoc}
                  onChange={(e) => setEntityDoc(e.target.value)}
                  placeholder="J-12345678-0"
                  className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                />
              </div>
            </div>
          </div>

          {/* COLUMN 2: Items, Amount & Actions */}
          <div className="space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Items entry for stock replenishment */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                  <span className="text-[10px] font-bold text-slate-800 uppercase flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-[#1e5aa0]" />
                    Ítems / Mercancía:
                  </span>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSyncItemsTotal}
                      className="text-[10px] text-[#1e5aa0] font-bold hover:underline cursor-pointer"
                    >
                      Sumar Total ({formatUSD(calculateItemsTotal())})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-12 gap-1.5 items-end bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div className="col-span-6">
                    <label className="block text-[9px] font-bold text-slate-600 mb-0.5">Producto:</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        const p = products.find((prod) => prod.id === e.target.value);
                        if (p) setItemCost(p.costUSD.toString());
                      }}
                      className="w-full p-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    >
                      <option value="">-- Buscar producto --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Stk: {p.stock})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-3">
                    <label className="block text-[9px] font-bold text-slate-600 mb-0.5">Cant:</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(e.target.value)}
                      placeholder="1"
                      className="w-full p-1 bg-white border border-slate-300 rounded text-[11px] font-mono font-bold outline-none"
                    />
                  </div>

                  <div className="col-span-3">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      disabled={!selectedProductId}
                      className="w-full py-1 px-1 bg-[#02998a] hover:bg-[#008779] disabled:opacity-50 text-white font-bold rounded text-[11px] flex items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>

                {/* List of items */}
                {items.length > 0 && (
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-1.5 bg-slate-50 border border-slate-200 rounded text-xs"
                      >
                        <div className="truncate">
                          <span className="font-bold text-slate-800 block truncate text-[11px]">{item.name}</span>
                          <span className="text-[9px] text-slate-500 font-mono">
                            {item.quantity} {item.unit || 'Und'} {item.costUSD ? `• $${item.costUSD.toFixed(2)}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-emerald-700 text-xs">
                            {formatUSD((item.quantity || 0) * (item.costUSD || 0))}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-0.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {items.length > 0 && (
                  <label className="flex items-center gap-1.5 p-1.5 bg-emerald-50 rounded border border-emerald-200 text-[10px] font-bold text-emerald-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoProcessStock}
                      onChange={(e) => setAutoProcessStock(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-0 w-3.5 h-3.5"
                    />
                    <span>✓ Sumar inmediatamente al inventario</span>
                  </label>
                )}
              </div>

              {/* Amount & payment details */}
              <div className="grid grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Total en Divisas ($) *</label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-xs font-bold text-emerald-600 font-mono">$</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={totalUSD}
                      onChange={(e) => setTotalUSD(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-6 pr-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono font-bold text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                    />
                  </div>
                  {parseFloat(totalUSD) > 0 && (
                    <span className="text-[9px] text-amber-800 font-mono font-semibold block mt-0.5">
                      ≈ {formatBS(toBs(parseFloat(totalUSD), config.exchangeRate))}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Ref Bancaria / Comprobante</label>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="REF-492019"
                    className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Observaciones</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Observaciones de entrega o crédito..."
                    className="w-full p-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-none focus:border-[#1e5aa0]"
                  />
                </div>
              </div>
            </div>

            {/* Submit buttons */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl font-bold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Guardar y Cargar Documento</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
