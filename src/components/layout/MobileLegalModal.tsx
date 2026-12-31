import React from 'react';
import { ShieldCheck, Copyright, X, CheckCircle, FileText } from 'lucide-react';
import { SECURITY_INFO } from '../../utils/security';

interface MobileLegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileLegalModal: React.FC<MobileLegalModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-300" />
            <h3 className="font-bold text-sm sm:text-base">Términos, Licencia y Autoría Oficial</h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-600 leading-relaxed">
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm">
              <Copyright className="w-4 h-4 text-[#1e5aa0]" />
              <span>{SECURITY_INFO.legalCopyright}</span>
            </div>
            <p className="text-[11px] text-slate-700">
              Sistema: <strong>{SECURITY_INFO.title}</strong>. Todos los derechos de propiedad intelectual, marcas,
              algoritmos de cálculo dual y arquitectura móvil táctil están legalmente reservados.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider border-b border-slate-200 pb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#02998a]" />
              <span>Condiciones de Uso del Software Móvil</span>
            </h4>

            <div className="space-y-2 text-[11px] text-slate-600">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <p>
                  <strong>Titularidad y Autoría:</strong> Este sistema es obra de{' '}
                  <strong>{SECURITY_INFO.author} ({SECURITY_INFO.brand})</strong>.
                  Para soporte oficial, consultas y licencias de uso:{' '}
                  <a href="mailto:egragiventas@gmail.com" className="font-mono font-bold text-[#1e5aa0] underline">
                    egragiventas@gmail.com
                  </a>.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <p>
                  <strong>Uso Autorizado:</strong> Licencia comercial para operaciones de venta, punto de venta táctil,
                  carga de facturas de compra, inventario en Excel y control financiero del negocio.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <p>
                  <strong>Operación 100% Autónoma:</strong> No requiere internet para su funcionamiento básico ni para
                  impresión en punto de venta móvil.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[10px] text-slate-500 text-center font-mono">
            {SECURITY_INFO.title} • Versión Móvil Oficial 2.0 • Venezuela 2027
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
