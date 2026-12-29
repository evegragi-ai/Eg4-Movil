import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Clock,
  Phone,
  MapPin,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  DollarSign,
  TrendingDown,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Customer } from '../../types';
import { formatBS, formatUSD, toBs } from '../../utils/formatters';
import { MobileCreditLedgerModal } from './MobileCreditLedgerModal';
import { MobileCustomerSelectModal } from './MobileCustomerSelectModal';

export const MobileCustomersView: React.FC = () => {
  const { customers, config } = useApp();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [onlyDebtors, setOnlyDebtors] = useState<boolean>(false);
  const [isNewCustModalOpen, setIsNewCustModalOpen] = useState<boolean>(false);
  const [selectedLedgerCust, setSelectedLedgerCust] = useState<Customer | null>(null);

  const stats = useMemo(() => {
    let totalDebtUSD = 0;
    let debtorsCount = 0;
    let totalCreditAssigned = 0;

    customers.forEach((c) => {
      if (c.currentDebtUSD > 0) {
        totalDebtUSD += c.currentDebtUSD;
        debtorsCount++;
      }
      totalCreditAssigned += c.creditLimitUSD;
    });

    return {
      totalCustomers: customers.length,
      debtorsCount,
      totalDebtUSD: Number(totalDebtUSD.toFixed(2)),
      totalDebtBS: toBs(totalDebtUSD, config.exchangeRate),
      totalCreditAssigned,
    };
  }, [customers, config.exchangeRate]);

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return customers.filter((c) => {
      const matchSearch =
        !term ||
        c.name.toLowerCase().includes(term) ||
        c.docNumber.toLowerCase().includes(term) ||
        (c.phone && c.phone.includes(term)) ||
        (c.address && c.address.toLowerCase().includes(term));
      const matchDebtor = !onlyDebtors || c.currentDebtUSD > 0;
      return matchSearch && matchDebtor;
    });
  }, [customers, searchTerm, onlyDebtors]);

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Top Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Clientes y Créditos</span>
              <span className="text-[10px] bg-blue-100 text-[#1e5aa0] font-bold px-2 py-0.5 rounded-full border border-blue-200 hidden sm:inline-flex shrink-0">
                F3
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Control de saldos deudores, abonos, historial de pagos y cupos de crédito
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsNewCustModalOpen(true)}
          className="px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#02998a] hover:bg-[#008779] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      {/* Stats Summary Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">
            Directorio Clientes
          </span>
          <div className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5 truncate">{stats.totalCustomers}</div>
          <span className="text-[10px] text-slate-400 truncate block">Registrados</span>
        </div>

        <div className="bg-white border border-rose-200 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-rose-700 font-bold uppercase tracking-wider block truncate">
            Cartera por Cobrar ($)
          </span>
          <div className="text-base sm:text-lg font-black text-rose-600 font-mono mt-0.5 truncate">{formatUSD(stats.totalDebtUSD)}</div>
          <span className="text-[10px] text-amber-700 font-mono font-bold truncate block">
            {formatBS(stats.totalDebtBS)}
          </span>
        </div>

        <div className="bg-white border border-amber-200 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider block truncate">
            Clientes Deudores
          </span>
          <div className="text-base sm:text-lg font-black text-amber-600 font-mono mt-0.5 truncate">{stats.debtorsCount}</div>
          <span className="text-[10px] text-slate-500 truncate block">Con saldo pendiente</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">
            Línea de Crédito
          </span>
          <div className="text-base sm:text-lg font-black text-[#1e5aa0] font-mono mt-0.5 truncate">
            {formatUSD(stats.totalCreditAssigned)}
          </div>
          <span className="text-[10px] text-slate-400 truncate block">Cupo total otorgado</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3 shadow-xs space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, cédula, RIF o teléfono..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOnlyDebtors((prev) => !prev)}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              onlyDebtors
                ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-2xs'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-rose-600" />
            <span>Solo con Deuda ({stats.debtorsCount})</span>
          </button>

          <span className="text-[11px] text-slate-400 font-medium truncate">
            Mostrando {filteredCustomers.length} clientes
          </span>
        </div>
      </div>

      {/* Customer Cards List */}
      <div className="space-y-2.5">
        {filteredCustomers.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs">
            No se encontraron clientes con los filtros seleccionados.
          </div>
        ) : (
          filteredCustomers.map((c) => {
            const hasDebt = c.currentDebtUSD > 0;
            return (
              <div
                key={c.id}
                className="bg-white border border-slate-300 hover:border-[#1e5aa0] rounded-2xl p-3.5 shadow-xs space-y-2.5 transition min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate leading-tight">
                        {c.name}
                      </h3>
                      {c.isGeneric && (
                        <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold border border-slate-200 shrink-0">
                          Público
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[#1e5aa0] font-bold block mt-0.5 truncate">
                      {c.docType}-{c.docNumber}
                    </span>
                  </div>

                  <div className="text-right flex-shrink-0 ml-1.5">
                    {hasDebt ? (
                      <span className="bg-rose-50 text-rose-700 border border-rose-300 text-[10px] font-black px-2 py-0.5 rounded-full block whitespace-nowrap">
                        Debe {formatUSD(c.currentDebtUSD)}
                      </span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full block whitespace-nowrap">
                        Solvente
                      </span>
                    )}
                  </div>
                </div>

                {/* Details */}
                {(c.phone || c.address) && (
                  <div className="text-[11px] text-slate-600 space-y-0.5 bg-slate-50 p-2 rounded-lg">
                    {c.phone && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{c.phone}</span>
                      </div>
                    )}
                    {c.address && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer action button */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] text-slate-400 truncate">
                    Cupo: <strong>{formatUSD(c.creditLimitUSD)}</strong>
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedLedgerCust(c)}
                    className="px-3 py-1.5 bg-[#1e5aa0] hover:bg-[#184880] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-300" />
                    <span>Ver Cuenta & Abonar</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Credit Ledger Modal */}
      <MobileCreditLedgerModal
        customer={selectedLedgerCust}
        isOpen={Boolean(selectedLedgerCust)}
        onClose={() => setSelectedLedgerCust(null)}
      />

      {/* New customer modal */}
      <MobileCustomerSelectModal
        isOpen={isNewCustModalOpen}
        onClose={() => setIsNewCustModalOpen(false)}
      />
    </div>
  );
};
