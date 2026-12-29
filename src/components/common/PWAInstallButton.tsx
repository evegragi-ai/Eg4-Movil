import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle, Share, MoreVertical, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const guideModal = showGuide ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl text-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt="Icono EG4 Lite Movil"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl shadow-md border border-slate-200 shrink-0"
            />
            <div>
              <h3 className="text-sm font-black text-slate-900">Instalar EG4 Lite</h3>
              <p className="text-[11px] text-slate-500">Funciona 100% sin internet</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Cerrar instrucciones"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="text-xs text-slate-600 space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1e5aa0] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                En Safari, toca el botón <strong>Compartir</strong>{' '}
                <Share className="inline w-3.5 h-3.5 text-[#1e5aa0] -mt-0.5" /> en la barra inferior.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1e5aa0] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Desliza y selecciona <strong>Agregar a inicio</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#02998a] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Toca <strong>Agregar</strong> para crear el ícono en tu pantalla principal.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="text-xs text-slate-600 space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1e5aa0] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Abre este enlace en <strong>Google Chrome</strong> (no dentro del navegador interno de WhatsApp).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1e5aa0] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Toca el menú <MoreVertical className="inline w-3.5 h-3.5 text-[#1e5aa0] -mt-0.5" /> en la esquina superior derecha.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-[#02998a] text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Selecciona <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="w-full py-2.5 rounded-xl bg-[#1e5aa0] hover:bg-[#174880] text-white text-xs font-bold transition cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </div>
  ) : null;

  // Compact header variant (auto-hides when already installed in standalone mode)
  if (variant === 'header') {
    if (isInstalled) return null;

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 border border-emerald-400/60 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold text-white transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
          title="Instalar EG4 Lite en este dispositivo (modo sin internet)"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xs:inline">Instalar</span>
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-1 bg-emerald-500/90 hover:bg-emerald-600 border border-emerald-400/60 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold text-white transition shadow-2xs cursor-pointer shrink-0"
            title="Cómo instalar EG4 Lite en iPhone / iPad"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xs:inline">Instalar</span>
          </button>
          {guideModal}
        </>
      );
    }

    return null;
  }

  // Settings card variant (shows the EG4 Lite icon and one-tap install or instructions)
  return (
    <>
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
            alt="Icono EG4 Lite Movil"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-2xl shadow-sm border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 flex-wrap">
              <span>Aplicación Instalable (PWA Offline)</span>
              {isInstalled && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  <CheckCircle className="w-3 h-3" /> Instalada
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-snug">
              {isInstalled
                ? 'EG4 Lite ya está instalada con su ícono en este dispositivo y opera sin conexión.'
                : 'Instala EG4 Lite en la pantalla de inicio con su ícono para usarla sin internet.'}
            </p>
          </div>
        </div>

        {!isInstalled && (
          <div className="flex items-center gap-2 shrink-0">
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#02998a] hover:bg-[#028275] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Instalar App</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-[#1e5aa0] hover:bg-[#174880] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Cómo Instalar</span>
              </button>
            )}
          </div>
        )}
      </div>
      {guideModal}
    </>
  );
};
