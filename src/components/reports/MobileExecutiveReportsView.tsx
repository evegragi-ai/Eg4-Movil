import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  FileSpreadsheet,
  Printer,
  Calendar,
  DollarSign,
  Package,
  CreditCard,
  PieChart,
  BarChart2,
  CheckCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useApp } from '../../context/AppContext';
import { formatBS, formatUSD, formatDate, toBs } from '../../utils/formatters';

export const MobileExecutiveReportsView: React.FC = () => {
  const {
    sales,
    products,
    expenses,
    otherIncomes,
    saleReturns,
    stockLosses,
    config,
  } = useApp();

  const [period, setPeriod] = useState<'month' | 'today' | '7days' | 'year' | 'all'>('month');

  const filterDate = (dateStr: string) => {
    if (period === 'all') return true;
    const d = new Date(dateStr);
    const now = new Date();
    if (period === 'today') return d.toDateString() === now.toDateString();
    if (period === '7days') {
      const past = new Date(now.getTime() - 7 * 86400000);
      return d >= past;
    }
    if (period === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === 'year') return d.getFullYear() === now.getFullYear();
    return true;
  };

  const periodSales = useMemo(() => sales.filter((s) => s.status === 'completada' && filterDate(s.date)), [sales, period]);
  const grossSalesUSD = useMemo(() => periodSales.reduce((acc, s) => acc + s.totalUSD, 0), [periodSales]);
  const returnsUSD = useMemo(() => saleReturns.filter((r) => filterDate(r.date)).reduce((acc, r) => acc + r.totalRefundUSD, 0), [saleReturns, period]);
  const netSalesUSD = Math.max(0, Number((grossSalesUSD - returnsUSD).toFixed(2)));

  const cogsUSD = useMemo(() => {
    let sum = 0;
    periodSales.forEach((s) => {
      s.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId || p.code === item.code);
        const unitCost = prod ? prod.costUSD : item.priceUSD * 0.7;
        sum += unitCost * item.quantity;
      });
    });
    return Number(sum.toFixed(2));
  }, [periodSales, products]);

  const grossProfitUSD = Number((netSalesUSD - cogsUSD).toFixed(2));
  const grossMarginPercent = netSalesUSD > 0 ? Number(((grossProfitUSD / netSalesUSD) * 100).toFixed(1)) : 0;

  const expensesUSD = useMemo(() => expenses.filter((e) => filterDate(e.date)).reduce((acc, e) => acc + e.amountUSD, 0), [expenses, period]);
  const incomesUSD = useMemo(() => otherIncomes.filter((i) => filterDate(i.date)).reduce((acc, i) => acc + i.amountUSD, 0), [otherIncomes, period]);
  const lossesUSD = useMemo(() => stockLosses.filter((l) => filterDate(l.date)).reduce((acc, l) => acc + l.totalLossUSD, 0), [stockLosses, period]);

  const netProfitUSD = Number((grossProfitUSD + incomesUSD - expensesUSD - lossesUSD).toFixed(2));
  const netMarginPercent = netSalesUSD > 0 ? Number(((netProfitUSD / netSalesUSD) * 100).toFixed(1)) : 0;

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const plRows = [
      { Concepto: 'ESTADO DE RESULTADOS (P&L)', 'Monto ($)': '', 'Monto (Bs.)': '', 'Margen %': '' },
      { Concepto: `Período: ${period.toUpperCase()}`, 'Monto ($)': '', 'Monto (Bs.)': '', 'Margen %': '' },
      { Concepto: '(+) Ventas Brutas', 'Monto ($)': grossSalesUSD, 'Monto (Bs.)': toBs(grossSalesUSD, config.exchangeRate), 'Margen %': '100%' },
      { Concepto: '(-) Devoluciones en Ventas', 'Monto ($)': returnsUSD, 'Monto (Bs.)': toBs(returnsUSD, config.exchangeRate), 'Margen %': '' },
      { Concepto: '(=) VENTAS NETAS REALES', 'Monto ($)': netSalesUSD, 'Monto (Bs.)': toBs(netSalesUSD, config.exchangeRate), 'Margen %': '100%' },
      { Concepto: '(-) Costo de Mercancía Vendida (COGS)', 'Monto ($)': cogsUSD, 'Monto (Bs.)': toBs(cogsUSD, config.exchangeRate), 'Margen %': `${(cogsUSD / (netSalesUSD || 1) * 100).toFixed(1)}%` },
      { Concepto: '(=) UTILIDAD BRUTA', 'Monto ($)': grossProfitUSD, 'Monto (Bs.)': toBs(grossProfitUSD, config.exchangeRate), 'Margen %': `${grossMarginPercent}%` },
      { Concepto: '(+) Ingresos Varios / Extraordinarios', 'Monto ($)': incomesUSD, 'Monto (Bs.)': toBs(incomesUSD, config.exchangeRate), 'Margen %': '' },
      { Concepto: '(-) Gastos Operativos de Administración', 'Monto ($)': expensesUSD, 'Monto (Bs.)': toBs(expensesUSD, config.exchangeRate), 'Margen %': '' },
      { Concepto: '(-) Pérdidas por Mermas', 'Monto ($)': lossesUSD, 'Monto (Bs.)': toBs(lossesUSD, config.exchangeRate), 'Margen %': '' },
      { Concepto: '(=) UTILIDAD NETA FINAL DEL NEGOCIO', 'Monto ($)': netProfitUSD, 'Monto (Bs.)': toBs(netProfitUSD, config.exchangeRate), 'Margen %': `${netMarginPercent}%` },
    ];

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(plRows), 'Estado_Resultados');
    XLSX.writeFile(wb, `Estado_Resultados_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-8 overflow-y-auto min-w-0">
      {/* Top Header */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Informes Gerenciales (P&L)</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300 hidden sm:inline-flex shrink-0">
                F8
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Estado de Resultados, rentabilidad neta real y márgenes de ganancia
            </p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs active:scale-95 cursor-pointer shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel P&L</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Period Selector Tabs */}
      <div className="no-print flex items-center gap-1 bg-white border border-slate-300 p-1 rounded-2xl text-xs font-bold shadow-2xs overflow-x-auto no-scrollbar w-full">
        {[
          { id: 'today', label: 'Hoy' },
          { id: '7days', label: '7 Días' },
          { id: 'month', label: 'Este Mes' },
          { id: 'year', label: 'Este Año' },
          { id: 'all', label: 'Histórico' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id as any)}
            className={`flex-1 py-1.5 px-2.5 rounded-xl transition cursor-pointer text-center whitespace-nowrap text-[11px] sm:text-xs shrink-0 ${
              period === tab.id
                ? 'bg-[#1e5aa0] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Key KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block truncate">Ventas Netas</span>
          <div className="text-base sm:text-lg font-black text-slate-900 font-mono mt-0.5 truncate">
            {formatUSD(netSalesUSD)}
          </div>
          <span className="text-[10px] text-slate-500 font-mono truncate block">{formatBS(toBs(netSalesUSD, config.exchangeRate))}</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider block truncate">Utilidad Bruta</span>
          <div className="text-base sm:text-lg font-black text-emerald-700 font-mono mt-0.5 truncate">
            {formatUSD(grossProfitUSD)}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold truncate block">{grossMarginPercent}% Margen</span>
        </div>

        <div className="bg-white border border-slate-300 rounded-xl p-2.5 sm:p-3 shadow-2xs min-w-0 overflow-hidden">
          <span className="text-[10px] text-rose-700 font-bold uppercase tracking-wider block truncate">Gastos Operativos</span>
          <div className="text-base sm:text-lg font-black text-rose-600 font-mono mt-0.5 truncate">
            -{formatUSD(expensesUSD)}
          </div>
          <span className="text-[10px] text-slate-400 truncate block">Total egresos</span>
        </div>

        <div className={`rounded-xl p-2.5 sm:p-3 shadow-2xs border-2 min-w-0 overflow-hidden ${netProfitUSD >= 0 ? 'bg-emerald-50 border-emerald-400' : 'bg-rose-50 border-rose-400'}`}>
          <span className="text-[10px] font-black uppercase tracking-wider block truncate">Utilidad Neta Real</span>
          <div className={`text-base sm:text-lg font-black font-mono mt-0.5 truncate ${netProfitUSD >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
            {formatUSD(netProfitUSD)}
          </div>
          <span className={`text-[10px] font-bold block truncate ${netProfitUSD >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {netMarginPercent}% Rendimiento
          </span>
        </div>
      </div>

      {/* Detailed P&L Statement */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-5 shadow-xs space-y-3 min-w-0">
        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-200">
          Estado Detallado de Ganancias y Pérdidas ({period.toUpperCase()})
        </h3>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 font-bold gap-2 min-w-0">
            <span className="text-slate-800 truncate min-w-0 flex-1">(+) Ventas Brutas Totales:</span>
            <span className="font-mono text-slate-900 shrink-0 text-right">{formatUSD(grossSalesUSD)}</span>
          </div>

          {returnsUSD > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-rose-50/50 text-rose-700 font-medium gap-2 min-w-0">
              <span className="truncate min-w-0 flex-1">(-) Devoluciones en Ventas:</span>
              <span className="font-mono font-bold shrink-0 text-right">-{formatUSD(returnsUSD)}</span>
            </div>
          )}

          <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 text-[#1e5aa0] font-black gap-2 min-w-0">
            <span className="truncate min-w-0 flex-1">(=) VENTAS NETAS:</span>
            <span className="font-mono text-sm shrink-0 text-right">{formatUSD(netSalesUSD)}</span>
          </div>

          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-rose-600 font-medium gap-2 min-w-0">
            <span className="truncate min-w-0 flex-1">(-) Costo de Mercancía Vendida (COGS):</span>
            <span className="font-mono font-bold shrink-0 text-right">-{formatUSD(cogsUSD)}</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 text-emerald-900 font-black gap-2 min-w-0">
            <span className="truncate min-w-0 flex-1">(=) UTILIDAD BRUTA:</span>
            <span className="font-mono text-sm shrink-0 text-right">{formatUSD(grossProfitUSD)} ({grossMarginPercent}%)</span>
          </div>

          {incomesUSD > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/50 text-emerald-700 font-medium gap-2 min-w-0">
              <span className="truncate min-w-0 flex-1">(+) Ingresos Extraordinarios:</span>
              <span className="font-mono font-bold shrink-0 text-right">+{formatUSD(incomesUSD)}</span>
            </div>
          )}

          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-rose-600 font-medium gap-2 min-w-0">
            <span className="truncate min-w-0 flex-1">(-) Gastos de Operación:</span>
            <span className="font-mono font-bold shrink-0 text-right">-{formatUSD(expensesUSD)}</span>
          </div>

          {lossesUSD > 0 && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-rose-600 font-medium gap-2 min-w-0">
              <span className="truncate min-w-0 flex-1">(-) Pérdidas por Mermas:</span>
              <span className="font-mono font-bold shrink-0 text-right">-{formatUSD(lossesUSD)}</span>
            </div>
          )}

          <div
            className={`flex items-center justify-between p-3 sm:p-3.5 rounded-xl border-2 mt-2 gap-2 min-w-0 ${
              netProfitUSD >= 0
                ? 'bg-emerald-100/70 border-emerald-500 text-emerald-950 font-black'
                : 'bg-rose-100/70 border-rose-500 text-rose-950 font-black'
            }`}
          >
            <div className="min-w-0 flex-1">
              <span className="text-xs uppercase block truncate">(=) BENEFICIO NETO REAL:</span>
              <span className="text-[10px] text-slate-600 font-normal truncate block">Resultado final del negocio</span>
            </div>
            <div className="text-right shrink-0">
              <div className="text-lg sm:text-xl font-mono leading-none">{formatUSD(netProfitUSD)}</div>
              <span className="text-xs font-mono font-bold block mt-0.5">
                {formatBS(toBs(netProfitUSD, config.exchangeRate))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
