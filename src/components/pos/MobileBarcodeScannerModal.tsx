import React, { useState, useEffect, useRef } from 'react';
import { Camera, X, Barcode, CheckCircle, Search, RefreshCw, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { playScanBeep } from '../../utils/formatters';

interface MobileBarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (product: Product) => void;
}

export const MobileBarcodeScannerModal: React.FC<MobileBarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
}) => {
  const { products } = useApp();
  const [manualCode, setManualCode] = useState<string>('');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          setCameraActive(true);
          setCameraError(null);
        }
      } else {
        setCameraError('Cámara no compatible en este navegador.');
      }
    } catch (err: any) {
      setCameraError('No se pudo acceder a la cámara o se denegaron los permisos.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  if (!isOpen) return null;

  const handleProductSelect = (product: Product) => {
    playScanBeep();
    onScan(product);
    setFeedback(`¡Escaneado: ${product.name}!`);
    setTimeout(() => {
      setFeedback(null);
      onClose();
    }, 600);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualCode.trim().toLowerCase();
    if (!clean) return;

    const match = products.find(
      (p) => p.code.toLowerCase() === clean || p.name.toLowerCase().includes(clean)
    );

    if (match) {
      handleProductSelect(match);
      setManualCode('');
    } else {
      setFeedback('Código no encontrado en catálogo');
      setTimeout(() => setFeedback(null), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Barcode className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm">Escáner de Código de Barras</h3>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          {/* Scanner view area */}
          <div className="relative aspect-video w-full rounded-2xl bg-black overflow-hidden flex items-center justify-center border-2 border-slate-700 shadow-inner">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />

            {/* Red Laser Scanning overlay line */}
            <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-0.5 bg-red-500 shadow-[0_0_12px_rgba(239,68,68,1)] animate-pulse" />

            {/* Viewfinder brackets */}
            <div className="absolute inset-8 border-2 border-teal-400/60 rounded-xl pointer-events-none flex flex-col justify-between p-2">
              <div className="flex justify-between">
                <div className="w-4 h-4 border-t-2 border-l-2 border-teal-400" />
                <div className="w-4 h-4 border-t-2 border-r-2 border-teal-400" />
              </div>
              <div className="flex justify-between">
                <div className="w-4 h-4 border-b-2 border-l-2 border-teal-400" />
                <div className="w-4 h-4 border-b-2 border-r-2 border-teal-400" />
              </div>
            </div>

            {cameraError && (
              <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-4 text-center">
                <Camera className="w-8 h-8 text-slate-500 mb-1" />
                <span className="text-[11px] text-slate-400">{cameraError}</span>
                <span className="text-[10px] text-teal-400 mt-1">
                  Use el simulador rápido o tipee el código abajo.
                </span>
              </div>
            )}

            {feedback && (
              <div className="absolute inset-0 bg-emerald-950/90 flex items-center justify-center p-3 text-center text-emerald-300 font-bold text-xs animate-in zoom-in-95">
                <CheckCircle className="w-6 h-6 mr-1.5" />
                <span>{feedback}</span>
              </div>
            )}
          </div>

          {/* Manual input */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Escriba código o nombre..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-teal-400 font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl font-bold text-xs transition active:scale-95"
            >
              OK
            </button>
          </form>

          {/* Quick Barcode Simulator Chips */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Simular Lectura de Producto (1 Toque):
            </span>
            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {products.slice(0, 6).map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => handleProductSelect(prod)}
                  className="p-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-teal-400/60 rounded-xl text-left transition flex flex-col justify-between active:scale-95 group"
                >
                  <span className="font-bold text-[11px] text-slate-200 group-hover:text-teal-300 truncate block">
                    {prod.name}
                  </span>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-1">
                    <span>{prod.code.slice(-6)}</span>
                    <span className="text-emerald-400 font-bold">${prod.priceUSD.toFixed(2)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
