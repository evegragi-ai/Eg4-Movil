import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight, ArrowDownRight, RefreshCw, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';

interface MobileStockAdjustmentModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export const MobileStockAdjustmentModal: React.FC<MobileStockAdjustmentModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  const { adjustStock, currentCashier } = useApp();
  const [mode, setMode] = useState<'add' | 'remove' | 'set'>('add');
  const [quantity, setQuantity] = useState<string>('1');
  const [reason, setReason] = useState<string>('Entrada por compra');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && product) {
      setMode('add');
      setQuantity('1');
      setReason('Entrada por compra');
      setErrorMsg(null);
    }
  }, [isOpen, product?.id]);

  if (!isOpen || !product) return null;

  const canAdjust = currentCashier.role === 'admin' || currentCashier.permissions.canAdjustStock;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!canAdjust) {
      setErrorMsg('Acceso restringido: Su usuario no tiene autorización para ajustar existencias.');
      return;
    }

    const qty = parseFloat(quantity);
    if (isNaN(qty) || (mode === 'set' ? qty < 0 : qty <= 0)) {
      setErrorMsg(mode === 'set' ? 'Ingrese un conteo válido (0 o mayor).' : 'La cantidad debe ser mayor a 0.');
      return;
    }

    if (mode === 'add') {
      adjustStock(product.id, qty, reason);
    } else if (mode === 'remove') {
      adjustStock(product.id, -qty, reason);
    } else if (mode === 'set') {
      const delta = qty - product.stock;
      adjustStock(product.id, delta, reason);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm">Ajuste Rápido de Stock</h3>
            <p className="text-[10px] text-blue-200 truncate max-w-[220px]">
              {product.name} ({product.code})
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium">Stock actual registrado:</span>
          <span className="font-black font-mono text-emerald-700 text-sm">
            {product.stock} {product.unit}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('add');
                setReason('Entrada por compra');
              }}
              className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 transition ${
                mode === 'add'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              <span className="text-[10px]">Entrada (+)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('remove');
                setReason('Salida o merma');
              }}
              className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 transition ${
                mode === 'remove'
                  ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
              <span className="text-[10px]">Salida (-)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('set');
                setReason('Conteo físico');
              }}
              className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 transition ${
                mode === 'set'
                  ? 'bg-blue-50 border-[#1e5aa0] text-[#1e5aa0] shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <RefreshCw className="w-4 h-4 text-[#1e5aa0]" />
              <span className="text-[10px]">Conteo Fijo</span>
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {mode === 'set' ? 'Nuevo Stock Total' : 'Cantidad a Ajustar'} ({product.unit}):
            </label>
            <input
              type="number"
              step="any"
              min={mode === 'set' ? '0' : '0.001'}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-lg font-black text-slate-900 outline-none focus:border-[#02998a]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Motivo / Justificación:</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none focus:border-[#02998a]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl font-bold text-xs shadow-xs active:scale-95"
            >
              Aplicar Ajuste
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
