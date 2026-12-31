import React, { useState, useRef } from 'react';
import {
  Settings,
  Store,
  Upload,
  Download,
  Coins,
  Receipt,
  User,
  Database,
  Save,
  CheckCircle,
  ShieldCheck,
  Percent,
  Plus,
  CreditCard,
  FileSpreadsheet,
  HardDrive,
  RotateCcw,
  Tag,
  Hash,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppConfig } from '../../types';
import { SECURITY_INFO } from '../../utils/security';
import { compressImageFile } from '../../utils/imageCompressor';
import { mediaSet, mediaDelete } from '../../utils/indexedDb';
import { CashierManagerSection } from './CashierManagerSection';
import { PWAInstallButton } from '../common/PWAInstallButton';

export const MobileSettingsView: React.FC<{ onOpenLegal: () => void }> = ({ onOpenLegal }) => {
  const {
    config,
    updateConfig,
    storageDiagnostics,
    handleExportBackup,
    handleImportBackup,
    handleExportInventoryExcel,
    resetAllData,
  } = useApp();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<AppConfig>({
    ...config,
    customCategories: config.customCategories || [],
    rateSource: config.rateSource || 'manual',
    nextPurchaseNumber: config.nextPurchaseNumber ?? 1,
    nextReturnNumber: config.nextReturnNumber ?? 1,
    nextExpenseNumber: config.nextExpenseNumber ?? 1,
    nextIncomeNumber: config.nextIncomeNumber ?? 1,
    nextLoanNumber: config.nextLoanNumber ?? 1,
    nextHoldNumber: config.nextHoldNumber ?? 1,
  });
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isCompressingLogo, setIsCompressingLogo] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [pendingBackupFile, setPendingBackupFile] = useState<File | null>(null);
  const [isRestoringBackup, setIsRestoringBackup] = useState(false);
  const [confirmResetStep, setConfirmResetStep] = useState<0 | 1 | 2>(0);
  const [isResetting, setIsResetting] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4000);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showNotice('error', 'El logotipo no debe superar los 10 MB.');
      return;
    }
    setIsCompressingLogo(true);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 360,
        quality: 0.82,
        preserveTransparency: true,
      });
      await mediaSet('config:logo', compressed);
      setFormData((prev) => ({ ...prev, logoUrl: compressed }));
      showNotice('success', 'Logotipo optimizado y guardado en el almacén multimedia.');
    } catch {
      showNotice('error', 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setIsCompressingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    try {
      await mediaDelete('config:logo');
    } catch {}
    setFormData((prev) => ({ ...prev, logoUrl: '' }));
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    const current = formData.customCategories || [];
    if (current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showNotice('error', 'Esa categoría ya existe.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      customCategories: [...(prev.customCategories || []), trimmed],
    }));
    setNewCategoryInput('');
  };

  const handleRemoveCategory = (cat: string) => {
    setFormData((prev) => ({
      ...prev,
      customCategories: (prev.customCategories || []).filter((c) => c !== cat),
    }));
  };

  const handleConfirmRestoreBackup = async () => {
    if (!pendingBackupFile) return;
    setIsRestoringBackup(true);
    try {
      const ok = await handleImportBackup(pendingBackupFile);
      if (ok) {
        setPendingBackupFile(null);
        showNotice('success', 'Base de datos restaurada con éxito. Recargando...');
        setTimeout(() => window.location.reload(), 900);
      } else {
        showNotice('error', 'Error al leer o procesar el archivo de respaldo.');
      }
    } finally {
      setIsRestoringBackup(false);
    }
  };

  const handleExecuteFactoryReset = async () => {
    setIsResetting(true);
    try {
      await resetAllData();
      setConfirmResetStep(0);
      showNotice('success', 'Sistema restaurado a valores de fábrica.');
      setTimeout(() => window.location.reload(), 800);
    } catch {
      showNotice('error', 'No se pudo restablecer la base de datos.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfig(formData);
    setSaveSuccessNotice(true);
    setTimeout(() => setSaveSuccessNotice(false), 3000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex items-center justify-between min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Configuración EG4
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Datos comerciales, logo, tasa de cambio, modalidades de moneda e impresión
            </p>
          </div>
        </div>
      </div>

      {/* PWA Install & App Icon Card */}
      <PWAInstallButton variant="card" />

      {/* IndexedDB Local Database Status Card */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-xs text-[#1e5aa0] uppercase tracking-wider">
            <HardDrive className="w-4 h-4 text-emerald-600" />
            <span>Base de Datos Local</span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-[#1e5aa0] border border-blue-200">
            {storageDiagnostics.engine}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Protección persistente:</span>
            <span className={`font-bold ${storageDiagnostics.persisted ? 'text-emerald-700' : 'text-slate-700'}`}>
              {storageDiagnostics.persisted ? 'Activada' : 'Estándar del navegador'}
            </span>
          </div>
          {typeof storageDiagnostics.usageBytes === 'number' && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Espacio utilizado:</span>
              <span className="font-mono font-bold text-slate-900">
                {(storageDiagnostics.usageBytes / (1024 * 1024)).toFixed(2)} MB
                {typeof storageDiagnostics.quotaBytes === 'number' && storageDiagnostics.quotaBytes > 0
                  ? ` / ${(storageDiagnostics.quotaBytes / (1024 * 1024)).toFixed(0)} MB`
                  : ''}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-500 leading-snug">
          Los datos se guardan localmente de forma asíncrona para operar 100% sin internet con alta capacidad.
        </p>
      </div>

      {saveSuccessNotice && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-md text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>¡Configuración del sistema actualizada y guardada con éxito!</span>
        </div>
      )}

      {notice && (
        <div
          className={`p-3 text-white rounded-xl shadow-md text-xs font-bold flex items-center justify-between gap-2 animate-in fade-in ${
            notice.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="opacity-80 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Business identity */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Store className="w-4 h-4" />
            <span>Identidad y Datos Comerciales</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-bold text-slate-700 mb-1 self-start">Logotipo:</span>
              <div
                onClick={() => logoInputRef.current?.click()}
                className="w-24 h-24 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 hover:border-[#02998a] flex items-center justify-center cursor-pointer overflow-hidden p-2 relative"
                title="Subir logotipo"
              >
                {isCompressingLogo ? (
                  <span className="text-[10px] font-bold text-[#1e5aa0] text-center">Optimizando...</span>
                ) : formData.logoUrl ? (
                  <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <div className="text-center text-slate-400">
                    <Upload className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-[10px] block font-bold">Subir logo</span>
                    <span className="text-[8px] block text-slate-400">Hasta 10 MB</span>
                  </div>
                )}
              </div>
              <input ref={logoInputRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              {formData.logoUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="text-[10px] text-rose-600 font-bold hover:underline mt-1"
                >
                  Quitar logo
                </button>
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre Comercial *:</label>
                <input
                  type="text"
                  required
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  placeholder="Ej. MI NEGOCIO"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Razón Social Legal:</label>
                <input
                  type="text"
                  value={formData.legalName || ''}
                  onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                  placeholder="Ej. MI NEGOCIO, C.A."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">RIF o Cédula Fiscal *:</label>
                <input
                  type="text"
                  required
                  value={formData.rif}
                  onChange={(e) => setFormData({ ...formData, rif: e.target.value })}
                  placeholder="J-0000000-0"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Teléfono / WhatsApp:</label>
                <input
                  type="text"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0424-0000000"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Dirección Comercial:</label>
                <input
                  type="text"
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Calle, Local, Centro Comercial..."
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Currency mode: Dual vs Single */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Coins className="w-4 h-4 text-amber-500" />
            <span>Moneda y Divisas</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, currencyMode: 'dual' })}
              className={`p-3 rounded-2xl border-2 text-left transition ${
                formData.currencyMode === 'dual'
                  ? 'border-[#02998a] bg-teal-50/50 shadow-2xs font-bold'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <span className="block text-xs text-slate-900">Multimoneda Dual ($ y Bs)</span>
              <span className="text-[10px] text-slate-500 font-normal">Calcula paridad en vivo con tasa de cambio</span>
            </button>

            <button
              type="button"
              onClick={() => setFormData({ ...formData, currencyMode: 'single' })}
              className={`p-3 rounded-2xl border-2 text-left transition ${
                formData.currencyMode === 'single'
                  ? 'border-[#1e5aa0] bg-blue-50/50 shadow-2xs font-bold'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <span className="block text-xs text-slate-900">Moneda Única</span>
              <span className="text-[10px] text-slate-500 font-normal">Trabaja con 1 solo tipo de moneda sin tasa</span>
            </button>
          </div>

          {formData.currencyMode === 'dual' ? (
            <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  Tasa de Cambio (Bs. por 1 USD) *:
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-400 font-mono">Bs.</span>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={formData.exchangeRate}
                    onChange={(e) => setFormData({ ...formData, exchangeRate: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-amber-800 outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  Fuente de la Tasa:
                </label>
                <select
                  value={formData.rateSource || 'manual'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      rateSource: e.target.value as 'manual' | 'bcv' | 'paralelo',
                    })
                  }
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="manual">Manual / Personalizada</option>
                  <option value="bcv">BCV (Oficial)</option>
                  <option value="paralelo">Paralelo / Referencial</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 bg-blue-50/70 p-3 rounded-xl border border-blue-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre de Moneda:</label>
                <input
                  type="text"
                  value={formData.singleCurrencyName || 'Dólares ($)'}
                  onChange={(e) => setFormData({ ...formData, singleCurrencyName: e.target.value })}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Símbolo:</label>
                <input
                  type="text"
                  value={formData.singleCurrencySymbol || '$'}
                  onChange={(e) => setFormData({ ...formData, singleCurrencySymbol: e.target.value })}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold"
                />
              </div>
            </div>
          )}
        </div>

        {/* Taxes */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Percent className="w-4 h-4 text-[#02998a]" />
            <span>Impuestos y Alícuotas</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Impuesto 1 (IVA)</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.tax1.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tax1: { ...formData.tax1, enabled: e.target.checked },
                      })
                    }
                    className="rounded text-[#02998a] focus:ring-0"
                  />
                  <span className="text-[10px] text-slate-600">Activo por defecto</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={formData.tax1.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tax1: { ...formData.tax1, name: e.target.value },
                    })
                  }
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.tax1.ratePercent}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tax1: { ...formData.tax1, ratePercent: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold pr-6"
                  />
                  <span className="absolute right-2 top-1.5 text-slate-400 font-bold">%</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Impuesto 2 (IGTF / Adicional)</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.tax2.enabled}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tax2: { ...formData.tax2, enabled: e.target.checked },
                      })
                    }
                    className="rounded text-[#02998a] focus:ring-0"
                  />
                  <span className="text-[10px] text-slate-600">Activo por defecto</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={formData.tax2.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tax2: { ...formData.tax2, name: e.target.value },
                    })
                  }
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.tax2.ratePercent}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        tax2: { ...formData.tax2, ratePercent: parseFloat(e.target.value) || 0 },
                      })
                    }
                    className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold pr-6"
                  />
                  <span className="absolute right-2 top-1.5 text-slate-400 font-bold">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Print & Paper settings */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Receipt className="w-4 h-4 text-[#02998a]" />
            <span>Formatos de Impresión</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Ancho Ticket Térmico:</label>
              <select
                value={formData.ticketWidth}
                onChange={(e) => setFormData({ ...formData, ticketWidth: e.target.value as any })}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="80mm">80mm (Punto de Venta Estándar)</option>
                <option value="58mm">58mm (Impresora Móvil / Portátil Bluetooth)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Modo de Emisión Predeterminado:</label>
              <select
                value={formData.defaultPrintFormat}
                onChange={(e) => setFormData({ ...formData, defaultPrintFormat: e.target.value as any })}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="ticket">Ticket Térmico</option>
                <option value="carta">Factura Tamaño Carta</option>
                <option value="sin_imprimir">Sin Imprimir (Ahorro de papel / Venta digital)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Pie de Página del Recibo:</label>
              <textarea
                rows={2}
                value={formData.receiptFooterMessage}
                onChange={(e) => setFormData({ ...formData, receiptFooterMessage: e.target.value })}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs resize-none"
              />
            </div>
          </div>
        </div>

        {/* Custom Categories */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Tag className="w-4 h-4 text-[#02998a]" />
            <span>Categorías Personalizadas de Inventario</span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newCategoryInput}
              onChange={(e) => setNewCategoryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCategory();
                }
              }}
              placeholder="Ej. Carnicería, Repuestos, Servicios..."
              className="flex-1 p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#02998a]"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-4 py-2 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir</span>
            </button>
          </div>

          {(formData.customCategories || []).length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {(formData.customCategories || []).map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 border border-teal-200 text-teal-900 rounded-full text-[11px] font-bold"
                >
                  <span>{cat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-teal-600 hover:text-rose-600 cursor-pointer"
                    title="Eliminar categoría"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              Agregue categorías propias para complementar las categorías base del sistema.
            </p>
          )}
        </div>

        {/* Correlatives */}
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200 text-xs font-bold text-[#1e5aa0] uppercase tracking-wider">
            <Hash className="w-4 h-4 text-indigo-600" />
            <span>Correlativos de Documentos</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                ['nextInvoiceNumber', 'Próxima Factura'],
                ['nextQuoteNumber', 'Próxima Cotización'],
                ['nextPurchaseNumber', 'Próxima Compra'],
                ['nextReturnNumber', 'Próxima Devolución'],
                ['nextExpenseNumber', 'Próximo Gasto (GAS-)'],
                ['nextIncomeNumber', 'Próximo Ingreso'],
                ['nextLoanNumber', 'Próximo Préstamo'],
                ['nextHoldNumber', 'Próximo En Espera'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-[10px] font-bold text-slate-600 mb-1 truncate">
                  {label}
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={formData[field] ?? 1}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      [field]: Math.max(1, parseInt(e.target.value, 10) || 1),
                    })
                  }
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs font-bold text-slate-900 outline-none focus:border-[#02998a]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold shadow-md transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Toda la Configuración</span>
          </button>
        </div>
      </form>

      {/* Cashiers, Users & Permissions Matrix Section */}
      <CashierManagerSection />

      {/* Backup and restore section */}
      <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200 font-bold text-[#1e5aa0] uppercase tracking-wider">
          <Database className="w-4 h-4 text-emerald-600" />
          <span>Copias de Seguridad (100% Autónomo)</span>
        </div>

        <p className="text-slate-500">
          Descargue un respaldo en archivo JSON o gestione su catálogo en Excel (.xlsx) para resguardar la base de datos de su comercio.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-800 text-left transition flex items-center gap-2.5"
          >
            <Download className="w-4 h-4 text-[#1e5aa0]" />
            <div>
              <span className="block text-xs">Descargar Respaldo</span>
              <span className="text-[10px] text-slate-400 font-normal">Archivo .json completo</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-800 text-left transition flex items-center gap-2.5"
          >
            <Upload className="w-4 h-4 text-[#02998a]" />
            <div>
              <span className="block text-xs">Restaurar Respaldo</span>
              <span className="text-[10px] text-slate-400 font-normal">Cargar archivo .json</span>
            </div>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setPendingBackupFile(file);
              }
              e.target.value = '';
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportInventoryExcel}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-800 text-left transition flex items-center gap-2.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="block text-xs">Excel Inventario</span>
              <span className="text-[10px] text-slate-400 font-normal">Descargar catálogo .xlsx</span>
            </div>
          </button>
        </div>

        {pendingBackupFile && (
          <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2 text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold text-xs">¿Restaurar respaldo &ldquo;{pendingBackupFile.name}&rdquo;?</p>
                <p className="text-[10px] text-amber-800">Esto reemplazará todos los datos actuales del sistema.</p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPendingBackupFile(null)}
                disabled={isRestoringBackup}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRestoreBackup}
                disabled={isRestoringBackup}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-60"
              >
                {isRestoringBackup ? 'Restaurando...' : 'Sí, restaurar'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Factory Reset Card */}
      <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-rose-200 font-bold text-rose-700 uppercase tracking-wider">
          <RotateCcw className="w-4 h-4" />
          <span>Restablecimiento de Fábrica</span>
        </div>

        <p className="text-[11px] text-rose-900/80 leading-relaxed">
          Elimina todos los productos, ventas, compras, clientes, proveedores, préstamos, imágenes y configuración para dejar la base de datos completamente limpia. Descargue un respaldo JSON antes de continuar.
        </p>

        {confirmResetStep === 0 && (
          <button
            type="button"
            onClick={() => setConfirmResetStep(1)}
            className="px-4 py-2.5 bg-white hover:bg-rose-100 border border-rose-300 text-rose-700 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer transition"
          >
            <Trash2 className="w-4 h-4" />
            <span>Restablecer Base de Datos</span>
          </button>
        )}

        {confirmResetStep === 1 && (
          <div className="p-3 bg-white border border-rose-300 rounded-xl space-y-2.5">
            <p className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Paso 1 de 2: ¿Seguro que desea borrar todos los datos locales?</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetStep(0)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStep(2)}
                className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
              >
                Continuar
              </button>
            </div>
          </div>
        )}

        {confirmResetStep === 2 && (
          <div className="p-3 bg-rose-600 text-white rounded-xl space-y-2.5">
            <p className="text-xs font-bold">
              Paso 2 de 2: Esta acción es irreversible. Confirme el borrado definitivo.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetStep(0)}
                disabled={isResetting}
                className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-[11px] font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExecuteFactoryReset}
                disabled={isResetting}
                className="px-3 py-1.5 bg-white text-rose-700 rounded-lg text-[11px] font-black cursor-pointer disabled:opacity-60"
              >
                {isResetting ? 'Restableciendo...' : 'Borrar Todo y Reiniciar'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Official Copyright & Security notice */}
      <div className="bg-gradient-to-r from-blue-50/80 via-white to-slate-50 border-2 border-[#1e5aa0]/30 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <h4 className="font-bold text-slate-900">{SECURITY_INFO.legalCopyright}</h4>
        </div>
        <p className="text-slate-600 leading-relaxed text-[11px]">
          Titularidad exclusiva de autor: <strong>{SECURITY_INFO.author}</strong>. Sello comercial {SECURITY_INFO.brand} 2027.
          Contacto y soporte oficial: <a href="mailto:egragiventas@gmail.com" className="font-mono font-bold text-[#1e5aa0] underline">egragiventas@gmail.com</a>
        </p>
        <button
          type="button"
          onClick={onOpenLegal}
          className="text-xs text-[#1e5aa0] font-bold hover:underline"
        >
          Ver Términos y Condiciones de Licencia
        </button>
      </div>
    </div>
  );
};
