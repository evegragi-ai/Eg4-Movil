import React, { useState, useEffect } from 'react';
import { TrendingDown, X, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, StockLoss } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';

interface MobileStockLossModalProps {
  isOpen: boolean;
  preselectedProduct?: Product | null;
  onClose: () => void;
}

export const MobileStockLossModal: React.FC<MobileStockLossModalProps> = ({
  isOpen,
  preselectedProduct,
  onClose,
}) => {
  const { products, addStockLoss, config } = useApp();

  const [selectedProductId, setSelectedProductId] = useState<string>(
    preselectedProduct?.id || products[0]?.id || ''
  );
  const [quantity, setQuantity] = useState<string>('1');
  const [reason, setReason] = useState<StockLoss['reason']>('rotura_dano');
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedProductId(preselectedProduct?.id || products[0]?.id || '');
      setQuantity('1');
      setReason('rotura_dano');
      setNotes('');
      setErrorMsg(null);
    }
  }, [isOpen, preselectedProduct?.id]);

  if (!isOpen) return null;

  const activeProduct = products.find((p) => p.id === selectedProductId) || preselectedProduct || products[0];
  const qty = parseFloat(quantity) || 0;
  const cost = activeProduct ? activeProduct.costUSD : 0;
  const totalLossUSD = Number((qty * cost).toFixed(2));
  const totalLossBS = toBs(totalLossUSD, config.exchangeRate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!activeProduct) return;
    if (qty <= 0) {
      setErrorMsg('La cantidad debe ser mayor a 0.');
      return;
    }

    addStockLoss({
      productId: activeProduct.id,
      productCode: activeProduct.code,
      productName: activeProduct.name,
      quantity: qty,
      costUSD: activeProduct.costUSD,
      totalLossUSD,
      totalLossBS,
      reason,
      notes: notes.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs select-none animate-in fade-in">
      <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800">
        <div className="px-4 py-3 bg-gradient-to-r from-amber-700 to-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-amber-200" />
            <div>
              <h3 className="font-bold text-sm">Registrar Merma / Pérdida</h3>
              <p className="text-[10px] text-amber-100">Desincorpora stock y registra pérdida</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-lg text-white flex items-center justify-center font-bold text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs bg-slate-50">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Producto a Desincorporar:</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.stock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Cantidad ({activeProduct?.unit || 'Und'}):
              </label>
              <input
                type="number"
                step="any"
                min="0.001"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Motivo:</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as StockLoss['reason'])}
                className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 outline-none"
              >
                <option value="rotura_dano">Rotura o Daño</option>
                <option value="vencimiento">Vencimiento</option>
                <option value="merma_natural">Merma Natural</option>
                <option value="defecto_fabrica">Defecto Fábrica</option>
                <option value="robo_extravio">Faltante / Robo</option>
                <option value="consumo_interno">Uso Interno</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>

          {/* Value loss card */}
          <div className="p-3 bg-slate-900 text-white rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] text-amber-400 font-bold uppercase block">Pérdida Económica:</span>
              <span className="text-sm font-black font-mono text-rose-400">-{formatUSD(totalLossUSD)}</span>
            </div>
            <div className="text-right font-mono text-xs text-amber-300 font-bold">
              -{formatBS(totalLossBS)}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Notas u Observaciones:</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalle de rotura o causa..."
              className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs shadow-xs active:scale-95"
            >
              Registrar Merma
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
