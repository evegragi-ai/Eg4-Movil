import React, { useState, useMemo } from 'react';
import {
  Truck,
  ShoppingBag,
  Plus,
  Search,
  Wallet,
  Edit2,
  Trash2,
  Ban,
  Phone,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Supplier } from '../../types';
import { formatBS, formatDateTime, formatUSD, toBs } from '../../utils/formatters';
import { MobileSupplierModal } from './MobileSupplierModal';
import { MobilePurchaseModal } from './MobilePurchaseModal';
import { MobileSupplierLedgerModal } from './MobileSupplierLedgerModal';

export const MobilePurchasesView: React.FC = () => {
  const { suppliers, purchases, config, deleteSupplier, voidPurchase } = useApp();

  const [subTab, setSubTab] = useState<'purchases' | 'suppliers'>('purchases');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [ledgerSupplier, setLedgerSupplier] = useState<Supplier | null>(null);
  const [confirmVoidId, setConfirmVoidId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const totalPayableUSD = useMemo(
    () => Number(suppliers.reduce((acc, s) => acc + (s.currentPayableUSD || 0), 0).toFixed(2)),
    [suppliers]
  );

  const totalPurchasesMonthUSD = useMemo(() => {
    const now = new Date();
    return Number(
      purchases
        .filter((p) => {
          if (p.paymentStatus === 'anulada') return false;
          const d = new Date(p.date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((acc, p) => acc + p.totalUSD, 0)
        .toFixed(2)
    );
  }, [purchases]);

  const filteredSuppliers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return suppliers.filter(
      (s) =>
        !term ||
        s.name.toLowerCase().includes(term) ||
        s.rif.toLowerCase().includes(term) ||
        (s.phone && s.phone.includes(term))
    );
  }, [suppliers, searchTerm]);

  const filteredPurchases = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return purchases.filter(
      (p) =>
        !term ||
        p.purchaseNumber.toLowerCase().includes(term) ||
        p.supplierName.toLowerCase().includes(term) ||
        (p.supplierInvoiceNumber && p.supplierInvoiceNumber.toLowerCase().includes(term))
    );
  }, [purchases, searchTerm]);

  const liveLedgerSupplier = ledgerSupplier
    ? suppliers.find((s) => s.id === ledgerSupplier.id) || ledgerSupplier
    : null;

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 pb-20 safe-bottom overflow-hidden">
      {/* Header summary */}
      <div className="bg-white border-b border-slate-300 p-3 space-y-2.5 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5">
              <Truck className="w-5 h-5 text-[#1e5aa0]" />
              <span>Compras y Proveedores</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Costo promedio ponderado y cuentas por pagar
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingSupplier(null);
                setIsSupplierModalOpen(true);
              }}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl text-[11px] font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Proveedor</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (suppliers.length === 0) {
                  setEditingSupplier(null);
                  setIsSupplierModalOpen(true);
                  return;
                }
                setIsPurchaseModalOpen(true);
              }}
              className="px-2.5 py-1.5 bg-[#02998a] hover:bg-teal-700 text-white rounded-xl text-[11px] font-black flex items-center gap-1 shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Compra</span>
            </button>
          </div>
        </div>

        {/* Summary KPI cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
            <span className="text-[10px] font-bold uppercase text-teal-800 block">
              Compras del Mes
            </span>
            <span className="font-mono font-black text-base text-teal-900">
              {formatUSD(totalPurchasesMonthUSD)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
            <span className="text-[10px] font-bold uppercase text-rose-800 block">
              Por Pagar Proveedores
            </span>
            <span className="font-mono font-black text-base text-rose-700">
              {formatUSD(totalPayableUSD)}
            </span>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setSubTab('purchases')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
              subTab === 'purchases' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-slate-500'
            }`}
          >
            Compras ({purchases.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('suppliers')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
              subTab === 'suppliers' ? 'bg-white text-[#1e5aa0] shadow-xs' : 'text-slate-500'
            }`}
          >
            Proveedores ({suppliers.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={subTab === 'purchases' ? 'Buscar compra o proveedor...' : 'Buscar proveedor o RIF...'}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:border-[#02998a]"
          />
        </div>

        {notice && (
          <div className="p-2 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-[11px] font-bold">
            {notice}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {subTab === 'purchases' ? (
          filteredPurchases.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ShoppingBag className="w-12 h-12 mx-auto mb-2 stroke-1 text-slate-300" />
              <p className="font-bold text-slate-600 text-sm">Sin compras registradas</p>
              <p className="text-xs mt-1">Registre una compra para actualizar stock y costos promedio.</p>
            </div>
          ) : (
            filteredPurchases.map((pur) => (
              <div
                key={pur.id}
                className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-[#1e5aa0]">{pur.purchaseNumber}</span>
                      {pur.supplierInvoiceNumber && (
                        <span className="font-mono text-[10px] text-slate-500">
                          Fact: {pur.supplierInvoiceNumber}
                        </span>
                      )}
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          pur.paymentStatus === 'pagada'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pur.paymentStatus === 'anulada'
                            ? 'bg-slate-200 text-slate-500 line-through'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {pur.paymentStatus === 'pagada'
                          ? 'Pagada'
                          : pur.paymentStatus === 'anulada'
                          ? 'Anulada'
                          : 'Por Pagar'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-800 truncate mt-0.5">{pur.supplierName}</h4>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDateTime(pur.date)} • {pur.items.length} ítems
                    </span>
                  </div>
                  <div className="text-right font-mono flex-shrink-0">
                    <div className="font-black text-sm text-slate-900">{formatUSD(pur.totalUSD)}</div>
                    <div className="text-[10px] text-amber-800 font-bold">{formatBS(pur.totalBS)}</div>
                    {pur.dueAmountUSD > 0 && pur.paymentStatus !== 'anulada' && (
                      <div className="text-[10px] text-rose-600 font-bold">
                        Saldo: {formatUSD(pur.dueAmountUSD)}
                      </div>
                    )}
                  </div>
                </div>

                {pur.paymentStatus !== 'anulada' && (
                  <div className="flex justify-end pt-1 border-t border-slate-100">
                    {confirmVoidId === pur.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-rose-700 font-bold">¿Anular y revertir stock?</span>
                        <button
                          type="button"
                          onClick={() => {
                            voidPurchase(pur.id);
                            setConfirmVoidId(null);
                            showTempNotice(`Compra ${pur.purchaseNumber} anulada y existencias revertidas.`);
                          }}
                          className="px-2 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-bold"
                        >
                          Sí, Anular
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmVoidId(null)}
                          className="px-2 py-1 bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmVoidId(pur.id)}
                        className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-[10px] font-bold flex items-center gap-1"
                      >
                        <Ban className="w-3 h-3" /> Anular Compra
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )
        ) : filteredSuppliers.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Truck className="w-12 h-12 mx-auto mb-2 stroke-1 text-slate-300" />
            <p className="font-bold text-slate-600 text-sm">Sin proveedores registrados</p>
            <p className="text-xs mt-1">Agregue su primer proveedor para cargar compras.</p>
          </div>
        ) : (
          filteredSuppliers.map((sup) => (
            <div
              key={sup.id}
              className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-black text-slate-900 truncate">{sup.name}</h4>
                  <span className="text-[10px] font-mono text-slate-500 block">{sup.rif}</span>
                  {sup.phone && (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" /> {sup.phone}
                    </span>
                  )}
                </div>
                <div className="text-right font-mono flex-shrink-0">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Por pagar</span>
                  <span className={`font-black text-sm ${sup.currentPayableUSD > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatUSD(sup.currentPayableUSD)}
                  </span>
                  {sup.currentPayableUSD > 0 && (
                    <span className="text-[9px] text-amber-800 block">
                      {formatBS(toBs(sup.currentPayableUSD, config.exchangeRate))}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLedgerSupplier(sup)}
                  className="flex-1 py-1.5 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl font-bold flex items-center justify-center gap-1"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Cuenta / Abonar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSupplier(sup);
                    setIsSupplierModalOpen(true);
                  }}
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ok = deleteSupplier(sup.id);
                    if (!ok) {
                      showTempNotice('No puede eliminar un proveedor con compras pendientes por pagar.');
                    }
                  }}
                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <MobileSupplierModal
        isOpen={isSupplierModalOpen}
        supplierToEdit={editingSupplier}
        onClose={() => setIsSupplierModalOpen(false)}
      />

      <MobilePurchaseModal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
      />

      <MobileSupplierLedgerModal
        supplier={liveLedgerSupplier}
        onClose={() => setLedgerSupplier(null)}
      />
    </div>
  );
};
