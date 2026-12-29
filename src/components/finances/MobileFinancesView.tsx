import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  FileSpreadsheet,
  Coins,
  CheckCircle,
  Clock,
  ChevronRight,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useApp } from '../../context/AppContext';
import { Expense, OtherIncome, Loan } from '../../types';
import { formatBS, formatUSD, formatDate, formatDateTime, toBs } from '../../utils/formatters';

const EXPENSE_CATEGORIES = [
  { id: 'alquiler', label: 'Alquiler de Local' },
  { id: 'servicios', label: 'Servicios (Luz, Agua, Net)' },
  { id: 'nomina', label: 'Nómina y Sueldos' },
  { id: 'mantenimiento', label: 'Mantenimiento' },
  { id: 'transporte', label: 'Transporte y Flete' },
  { id: 'suministros', label: 'Suministros y Bolsas' },
  { id: 'proveedores_mercancia', label: 'Pago Proveedor' },
  { id: 'otro', label: 'Otros Gastos' },
];

export const MobileFinancesView: React.FC = () => {
  const {
    expenses,
    addExpense,
    deleteExpense,
    otherIncomes,
    addOtherIncome,
    deleteOtherIncome,
    loans,
    addLoan,
    deleteLoan,
    addLoanPayment,
    sales,
    config,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'expenses' | 'incomes' | 'loans' | 'flow'>('expenses');

  // Expense modal state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState('alquiler');
  const [expDescription, setExpDescription] = useState('');
  const [expAmountUSD, setExpAmountUSD] = useState('');
  const [expMethod, setExpMethod] = useState('efectivo_usd');
  const [expBeneficiary, setExpBeneficiary] = useState('');
  const [expRef, setExpRef] = useState('');

  // Loan modal state
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [loanType, setLoanType] = useState<'tomado' | 'otorgado'>('tomado');
  const [loanCounterparty, setLoanCounterparty] = useState('');
  const [loanAmountUSD, setLoanAmountUSD] = useState('');
  const [loanNotes, setLoanNotes] = useState('');

  // Loan payment modal state
  const [selectedLoanForPayment, setSelectedLoanForPayment] = useState<Loan | null>(null);
  const [loanPayAmountUSD, setLoanPayAmountUSD] = useState('');
  const [loanPayMethod, setLoanPayMethod] = useState('efectivo_usd');

  const totals = useMemo(() => {
    const totalExpUSD = expenses.reduce((acc, e) => acc + e.amountUSD, 0);
    const totalIncUSD = otherIncomes.reduce((acc, i) => acc + i.amountUSD, 0);
    const salesIncomeUSD = sales.filter((s) => s.status === 'completada').reduce((acc, s) => acc + s.totalUSD, 0);
    const loansPayableUSD = loans.filter((l) => l.type === 'tomado' && l.status === 'activo').reduce((acc, l) => acc + l.remainingAmountUSD, 0);
    const loansReceivableUSD = loans.filter((l) => l.type === 'otorgado' && l.status === 'activo').reduce((acc, l) => acc + l.remainingAmountUSD, 0);
    const netFlowUSD = Number((salesIncomeUSD + totalIncUSD - totalExpUSD).toFixed(2));

    return {
      totalExpUSD: Number(totalExpUSD.toFixed(2)),
      totalExpBS: toBs(totalExpUSD, config.exchangeRate),
      totalIncUSD: Number(totalIncUSD.toFixed(2)),
      totalIncBS: toBs(totalIncUSD, config.exchangeRate),
      salesIncomeUSD,
      loansPayableUSD,
      loansReceivableUSD,
      netFlowUSD,
      netFlowBS: toBs(netFlowUSD, config.exchangeRate),
    };
  }, [expenses, otherIncomes, sales, loans, config.exchangeRate]);

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmountUSD);
    if (!amt || amt <= 0 || !expDescription.trim()) return;

    addExpense({
      category: expCategory,
      description: expDescription.trim(),
      amountUSD: amt,
      amountBS: toBs(amt, config.exchangeRate),
      exchangeRate: config.exchangeRate,
      paymentMethod: expMethod,
      beneficiary: expBeneficiary.trim() || undefined,
      reference: expRef.trim() || undefined,
      date: new Date().toISOString(),
    });

    setExpDescription('');
    setExpAmountUSD('');
    setExpBeneficiary('');
    setExpRef('');
    setIsExpenseModalOpen(false);
  };

  const handleCreateLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(loanAmountUSD);
    if (!amt || amt <= 0 || !loanCounterparty.trim()) return;

    addLoan({
      type: loanType,
      counterparty: loanCounterparty.trim(),
      originalAmountUSD: amt,
      originalAmountBS: toBs(amt, config.exchangeRate),
      exchangeRate: config.exchangeRate,
      startDate: new Date().toISOString(),
      notes: loanNotes.trim() || undefined,
    });

    setLoanCounterparty('');
    setLoanAmountUSD('');
    setLoanNotes('');
    setIsLoanModalOpen(false);
  };

  const handleCreateLoanPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoanForPayment) return;
    const amt = parseFloat(loanPayAmountUSD);
    if (!amt || amt <= 0) return;

    addLoanPayment(selectedLoanForPayment.id, {
      amountUSD: amt,
      amountBS: toBs(amt, config.exchangeRate),
      paymentMethod: loanPayMethod,
    });

    setSelectedLoanForPayment(null);
    setLoanPayAmountUSD('');
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const expRows = expenses.map((e) => ({
      'N° Gasto': e.expenseNumber,
      'Fecha': formatDate(e.date),
      'Categoría': e.category,
      'Descripción': e.description,
      'Beneficiario': e.beneficiary || '',
      'Monto ($)': e.amountUSD,
      'Monto (Bs.)': e.amountBS,
      'Método': e.paymentMethod,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), 'Gastos');

    const loansRows = loans.map((l) => ({
      'N° Préstamo': l.loanNumber,
      'Tipo': l.type === 'tomado' ? 'Por Pagar' : 'Por Cobrar',
      'Contraparte': l.counterparty,
      'Monto Original ($)': l.originalAmountUSD,
      'Saldo Pendiente ($)': l.remainingAmountUSD,
      'Estado': l.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(loansRows), 'Prestamos');

    XLSX.writeFile(wb, `Finanzas_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Top Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Finanzas y Gastos</span>
              <span className="text-[10px] bg-blue-100 text-[#1e5aa0] font-bold px-2 py-0.5 rounded-full border border-blue-200 hidden sm:inline-flex shrink-0">
                F7
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Control de egresos operativos, préstamos y flujo de caja neto
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Excel</span>
          </button>

          {activeTab === 'expenses' && (
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Gasto</span>
            </button>
          )}

          {activeTab === 'loans' && (
            <button
              type="button"
              onClick={() => setIsLoanModalOpen(true)}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#1e5aa0] hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Préstamo</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Gastos Registrados</span>
          <div className="text-base sm:text-lg font-black text-rose-600 font-mono mt-0.5 truncate">-{formatUSD(totals.totalExpUSD)}</div>
          <span className="text-[10px] text-slate-400 font-mono truncate block">-{formatBS(totals.totalExpBS)}</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider block truncate">Ingresos Varios</span>
          <div className="text-base sm:text-lg font-black text-emerald-700 font-mono mt-0.5 truncate">+{formatUSD(totals.totalIncUSD)}</div>
          <span className="text-[10px] text-slate-400 font-mono truncate block">+{formatBS(totals.totalIncBS)}</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider block truncate">Deudas por Pagar</span>
          <div className="text-base sm:text-lg font-black text-amber-600 font-mono mt-0.5 truncate">{formatUSD(totals.loansPayableUSD)}</div>
          <span className="text-[10px] text-slate-400 truncate block">Préstamos tomados</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-[#1e5aa0] font-bold uppercase tracking-wider block truncate">Saldo Flujo Neto</span>
          <div className={`text-base sm:text-lg font-black font-mono mt-0.5 truncate ${totals.netFlowUSD >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {formatUSD(totals.netFlowUSD)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono truncate block">{formatBS(totals.netFlowBS)}</span>
        </div>
      </div>

      {/* Tab Selector */}
      <div className="flex items-center gap-1.5 border-b border-slate-300 pb-1 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('expenses')}
          className={`py-2 px-3.5 rounded-xl transition ${
            activeTab === 'expenses'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Gastos ({expenses.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('loans')}
          className={`py-2 px-3.5 rounded-xl transition ${
            activeTab === 'loans'
              ? 'bg-[#1e5aa0] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Préstamos ({loans.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('flow')}
          className={`py-2 px-3.5 rounded-xl transition ${
            activeTab === 'flow'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Flujo de Caja
        </button>
      </div>

      {/* Expenses Tab */}
      {activeTab === 'expenses' && (
        <div className="space-y-2.5">
          {expenses.length === 0 ? (
            <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs shadow-xs">
              No hay gastos operativos registrados aún.
            </div>
          ) : (
            expenses.map((exp) => (
              <div
                key={exp.id}
                className="bg-white border border-slate-300 hover:border-slate-400 rounded-2xl p-3.5 shadow-xs transition space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-700 text-xs">{exp.expenseNumber}</span>
                      <span className="text-[9px] font-bold px-2 py-0.2 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {EXPENSE_CATEGORIES.find((c) => c.id === exp.category)?.label || exp.category}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 mt-1">{exp.description}</h4>
                    {exp.beneficiary && (
                      <span className="text-[11px] text-slate-500 block">Pagado a: {exp.beneficiary}</span>
                    )}
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-base font-black font-mono text-rose-600 block leading-tight">
                      -{formatUSD(exp.amountUSD)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono block">-{formatBS(exp.amountBS)}</span>
                    <span className="text-[9px] text-slate-400 font-mono block mt-0.5">{formatDate(exp.date)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400">
                    Método: <strong>{exp.paymentMethod}</strong> {exp.reference ? `• Ref: ${exp.reference}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Eliminar gasto ${exp.expenseNumber}?`)) {
                        deleteExpense(exp.id);
                      }
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Loans Tab */}
      {activeTab === 'loans' && (
        <div className="space-y-2.5">
          {loans.length === 0 ? (
            <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs shadow-xs">
              No hay préstamos activos ni registrados.
            </div>
          ) : (
            loans.map((loan) => {
              const isPayable = loan.type === 'tomado';
              return (
                <div
                  key={loan.id}
                  className="bg-white border border-slate-300 hover:border-slate-400 rounded-2xl p-3.5 shadow-xs transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-700">{loan.loanNumber}</span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.2 rounded-full border ${
                            isPayable
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-blue-100 text-[#1e5aa0] border-blue-300'
                          }`}
                        >
                          {isPayable ? 'Por Pagar' : 'Por Cobrar'}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 rounded ${
                            loan.status === 'activo' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {loan.status}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 mt-1">{loan.counterparty}</h4>
                      <span className="text-[10px] text-slate-400">
                        Original: {formatUSD(loan.originalAmountUSD)} • Inicio: {formatDate(loan.startDate)}
                      </span>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="text-[9px] font-bold text-slate-400 uppercase block">Saldo Pendiente</span>
                      <span className="text-base font-black font-mono text-slate-900 block leading-tight">
                        {formatUSD(loan.remainingAmountUSD)}
                      </span>
                      <span className="text-[10px] font-mono text-amber-700 font-bold">
                        {formatBS(loan.remainingAmountBS)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-[10px] text-slate-500">
                      Abonos realizados: <strong>{loan.payments.length}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      {loan.status === 'activo' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLoanForPayment(loan);
                            setLoanPayAmountUSD('');
                          }}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs active:scale-95"
                        >
                          Abonar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`¿Eliminar préstamo ${loan.loanNumber}?`)) {
                            deleteLoan(loan.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Flow Tab */}
      {activeTab === 'flow' && (
        <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-200">
            Resumen de Flujo de Fondos
          </h3>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="font-bold text-slate-800">(+) Ventas de Mercancía en Caja (POS)</span>
              <span className="font-mono font-bold text-emerald-700">{formatUSD(totals.salesIncomeUSD)}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="font-bold text-slate-800">(+) Ingresos Varios / Extraordinarios</span>
              <span className="font-mono font-bold text-emerald-700">{formatUSD(totals.totalIncUSD)}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-rose-50 rounded-xl border border-rose-200">
              <span className="font-bold text-slate-800">(-) Gastos Operativos Totales</span>
              <span className="font-mono font-bold text-rose-600">-{formatUSD(totals.totalExpUSD)}</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-900 text-white rounded-xl border-2 mt-2">
              <div>
                <span className="font-black text-xs uppercase block text-teal-400">Saldo Neto de Tesorería:</span>
                <span className="text-[10px] text-slate-400">Fondos libres consolidados</span>
              </div>
              <div className="text-right">
                <div className="text-xl font-black font-mono text-emerald-400 leading-tight">
                  {formatUSD(totals.netFlowUSD)}
                </div>
                <div className="text-xs font-mono text-amber-300 font-bold">{formatBS(totals.netFlowBS)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-800">
            <div className="px-4 py-3 bg-rose-600 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Registrar Nuevo Gasto</h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="w-6 h-6 text-white">✕</button>
            </div>

            <form onSubmit={handleCreateExpense} className="p-4 space-y-3 text-xs bg-slate-50">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Categoría:</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción del Gasto *:</label>
                <input
                  type="text"
                  required
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Ej. Alquiler del local, rollos de papel..."
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Monto ($) *:</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={expAmountUSD}
                    onChange={(e) => setExpAmountUSD(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-xs text-rose-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Método:</label>
                  <select
                    value={expMethod}
                    onChange={(e) => setExpMethod(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="efectivo_usd">Efectivo ($)</option>
                    <option value="efectivo_bs">Efectivo (Bs)</option>
                    <option value="pago_movil">Pago Móvil</option>
                    <option value="punto_venta">Punto Venta</option>
                    <option value="zelle">Zelle</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Beneficiario (Opcional):</label>
                <input
                  type="text"
                  value={expBeneficiary}
                  onChange={(e) => setExpBeneficiary(e.target.value)}
                  placeholder="Persona o empresa..."
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-3 py-2 bg-slate-200 text-slate-700 rounded-xl font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold active:scale-95 shadow-xs"
                >
                  Guardar Gasto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Loan Modal */}
      {isLoanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-800">
            <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Nuevo Préstamo</h3>
              <button onClick={() => setIsLoanModalOpen(false)} className="w-6 h-6 text-white">✕</button>
            </div>

            <form onSubmit={handleCreateLoan} className="p-4 space-y-3 text-xs bg-slate-50">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl text-center font-bold">
                <button
                  type="button"
                  onClick={() => setLoanType('tomado')}
                  className={`py-1.5 rounded-lg transition ${
                    loanType === 'tomado' ? 'bg-amber-500 text-white' : 'text-slate-600'
                  }`}
                >
                  Por Pagar
                </button>
                <button
                  type="button"
                  onClick={() => setLoanType('otorgado')}
                  className={`py-1.5 rounded-lg transition ${
                    loanType === 'otorgado' ? 'bg-[#1e5aa0] text-white' : 'text-slate-600'
                  }`}
                >
                  Por Cobrar
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {loanType === 'tomado' ? 'Acreedor / Prestamista *:' : 'Deudor / Beneficiario *:'}
                </label>
                <input
                  type="text"
                  required
                  value={loanCounterparty}
                  onChange={(e) => setLoanCounterparty(e.target.value)}
                  placeholder="Nombre de la entidad o persona..."
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Monto Original ($) *:</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={loanAmountUSD}
                  onChange={(e) => setLoanAmountUSD(e.target.value)}
                  placeholder="0.00"
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-sm"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLoanModalOpen(false)}
                  className="px-3 py-2 bg-slate-200 text-slate-700 rounded-xl font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1e5aa0] text-white rounded-xl font-bold active:scale-95 shadow-xs"
                >
                  Guardar Préstamo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Loan Payment Modal */}
      {selectedLoanForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white border-2 border-slate-300 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-800">
            <div className="px-4 py-3 bg-emerald-600 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Abonar a {selectedLoanForPayment.loanNumber}</h3>
              <button onClick={() => setSelectedLoanForPayment(null)} className="w-6 h-6 text-white">✕</button>
            </div>

            <form onSubmit={handleCreateLoanPayment} className="p-4 space-y-3 text-xs bg-slate-50">
              <div className="p-2.5 bg-slate-100 rounded-xl flex justify-between items-center font-bold">
                <span>Saldo Pendiente:</span>
                <span className="font-mono text-emerald-700 text-sm">
                  {formatUSD(selectedLoanForPayment.remainingAmountUSD)}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Monto a Abonar ($) *:</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  max={selectedLoanForPayment.remainingAmountUSD}
                  required
                  value={loanPayAmountUSD}
                  onChange={(e) => setLoanPayAmountUSD(e.target.value)}
                  placeholder="0.00"
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Método de Pago:</label>
                <select
                  value={loanPayMethod}
                  onChange={(e) => setLoanPayMethod(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="efectivo_usd">Efectivo ($)</option>
                  <option value="efectivo_bs">Efectivo (Bs)</option>
                  <option value="pago_movil">Pago Móvil (Bs)</option>
                  <option value="zelle">Zelle ($)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLoanForPayment(null)}
                  className="px-3 py-2 bg-slate-200 text-slate-700 rounded-xl font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold active:scale-95 shadow-xs"
                >
                  Registrar Abono
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
