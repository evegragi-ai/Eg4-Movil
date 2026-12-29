import React, { useState } from 'react';
import {
  KeyRound,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
  Clock,
  X,
  ClipboardPaste,
} from 'lucide-react';
import {
  LicenseCheckResult,
  activateLicenseKey,
  formatLicenseExpiration,
} from '../../utils/license';
import { SECURITY_INFO } from '../../utils/security';

interface LicenseActivationScreenProps {
  licenseState: LicenseCheckResult;
  onActivated: (result: LicenseCheckResult) => void;
  /** When opened as a renewal modal from Settings while already activated */
  isRenewalModal?: boolean;
  onClose?: () => void;
}

export const LicenseActivationScreen: React.FC<LicenseActivationScreenProps> = ({
  licenseState,
  onActivated,
  isRenewalModal = false,
  onClose,
}) => {
  const [licenseInput, setLicenseInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const isExpired = licenseState.status === 'expired';
  const isClockTampered = licenseState.status === 'clock_tampered';

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(licenseState.installationId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Fallback for older webviews
      const el = document.createElement('textarea');
      el.value = licenseState.installationId;
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
      } catch {
        // Ignore
      }
      document.body.removeChild(el);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setLicenseInput(text.trim());
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Mantén presionado el campo y selecciona "Pegar".');
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleaned = licenseInput.trim();
    if (!cleaned) {
      setErrorMsg('Pega tu código de licencia antes de activar.');
      return;
    }

    setIsVerifying(true);
    try {
      const result = await activateLicenseKey(cleaned);
      if (result.valid) {
        setSuccessMsg(result.message);
        setTimeout(() => {
          onActivated(result);
        }, 650);
      } else {
        setErrorMsg(result.message);
      }
    } catch {
      setErrorMsg('Ocurrió un error al verificar el código de licencia.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      className={`${
        isRenewalModal
          ? 'fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto flex items-center justify-center'
          : 'min-h-[100dvh] w-full bg-gradient-to-br from-[#0e3566] via-[#1e5aa0] to-[#02857b] p-4 flex items-center justify-center overflow-y-auto'
      }`}
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-white/30 overflow-hidden text-slate-800 relative">
        {/* Top brand bar */}
        <div className="bg-gradient-to-r from-[#1e5aa0] to-[#02998a] px-5 pt-6 pb-5 text-white relative">
          {isRenewalModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          )}

          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="EG4 Lite Movil"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl shadow-lg border-2 border-white/30 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-lg font-black tracking-tight leading-tight">
                EG4 Lite Movil
              </h1>
              <p className="text-xs text-blue-100 font-medium mt-0.5">
                {isRenewalModal
                  ? 'Renovar o actualizar licencia'
                  : 'Activación de Licencia'}
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Expiration / clock alert banner when applicable */}
          {!isRenewalModal && (isExpired || isClockTampered) && (
            <div
              className={`rounded-2xl p-3.5 border flex items-start gap-2.5 text-xs ${
                isExpired
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <Clock
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isExpired ? 'text-amber-600' : 'text-rose-600'
                }`}
              />
              <div className="leading-snug">
                <p className="font-bold">
                  {isExpired
                    ? `Licencia vencida el ${formatLicenseExpiration(licenseState.payload?.exp)}`
                    : 'Fecha del equipo incorrecta'}
                </p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  {licenseState.message}
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Installation ID */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              1. ID de instalación de este equipo
            </label>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-2">
              <code className="font-mono font-black text-sm sm:text-base tracking-wider text-[#1e5aa0] select-all truncate">
                {licenseState.installationId}
              </code>
              <button
                type="button"
                onClick={handleCopyId}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0 cursor-pointer ${
                  copiedId
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#1e5aa0] hover:bg-[#174880] text-white'
                }`}
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Envía este ID al proveedor para recibir tu código de activación único para este dispositivo.
            </p>
          </div>

          {/* Step 2: License Key Form */}
          <form onSubmit={handleActivate} className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="eg4-license-input"
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  2. Código de licencia
                </label>
                <button
                  type="button"
                  onClick={handlePaste}
                  className="text-[11px] font-bold text-[#02998a] hover:text-[#02786c] flex items-center gap-1 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Pegar</span>
                </button>
              </div>
              <textarea
                id="eg4-license-input"
                rows={4}
                value={licenseInput}
                onChange={(e) => {
                  setLicenseInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="EGRAGI1...."
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full rounded-2xl border-2 border-slate-200 focus:border-[#02998a] bg-slate-50 focus:bg-white p-3 font-mono text-xs text-slate-900 outline-none resize-none transition break-all"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="leading-snug font-medium">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-snug font-bold">{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifying || !licenseInput.trim()}
              className="w-full py-3 rounded-2xl bg-[#02998a] hover:bg-[#028275] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black text-sm shadow-md transition active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isVerifying ? 'Verificando firma...' : 'Activar Aplicación'}</span>
            </button>
          </form>

          {/* Footer metadata */}
          <div className="pt-2 border-t border-slate-100 text-center space-y-1">
            <p className="text-[10px] text-slate-400 font-medium">
              Verificación criptográfica 100% sin internet • No requiere datos personales
            </p>
            <p className="text-[10px] text-slate-400 font-semibold">
              {SECURITY_INFO.brand} © {SECURITY_INFO.year}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
