import React, { useState } from 'react';
import {
  ShoppingCart,
  Package,
  FileText,
  Users,
  Menu,
  X,
  Receipt,
  BarChart3,
  DollarSign,
  TrendingUp,
  FileSpreadsheet,
  Settings,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  Database,
  ArrowRight,
} from 'lucide-react';
import { useApp, AppTab } from '../../context/AppContext';

export const MobileBottomNav: React.FC<{ onOpenLegal: () => void }> = ({ onOpenLegal }) => {
  const {
    activeTab,
    setActiveTab,
    cartTotals,
    customers,
    sales,
    isLandscape,
  } = useApp();

  const [isMoreDrawerOpen, setIsMoreDrawerOpen] = useState(false);

  const debtorsCount = customers.filter((c) => c.currentDebtUSD > 0).length;

  const handleTabClick = (tab: AppTab) => {
    setActiveTab(tab);
    setIsMoreDrawerOpen(false);
  };

  const moreMenuItems: { id: AppTab; label: string; icon: React.FC<any>; badge?: string; desc: string }[] = [
    {
      id: 'cash_shifts',
      label: 'Cortes de Caja (X / Z)',
      icon: Receipt,
      desc: 'Aperturas de turno, fondos iniciales y arqueos',
    },
    {
      id: 'finances',
      label: 'Finanzas, Gastos y Préstamos',
      icon: DollarSign,
      desc: 'Control de egresos, ingresos varios y deudas',
    },
    {
      id: 'executive_reports',
      label: 'Informes Gerenciales (P&L)',
      icon: TrendingUp,
      desc: 'Estado de Resultados, rentabilidad y utilidades netas',
    },
    {
      id: 'quotes',
      label: 'Presupuestos / Cotizaciones',
      icon: FileSpreadsheet,
      desc: 'Emisión de cotizaciones y conversión a venta',
    },
    {
      id: 'settings',
      label: 'Configuración y Empresa',
      icon: Settings,
      desc: 'Datos de negocio, logo, tasas, cajeros y respaldos',
    },
    {
      id: 'manual',
      label: 'Manual de Uso de Módulos',
      icon: BookOpen,
      desc: 'Instrucciones paso a paso y atajos de teclado',
    },
  ];

  // In landscape mode, render a sleek left navigation rail to maximize vertical space
  if (isLandscape) {
    return (
      <>
        <aside className="no-print w-14 sm:w-16 bg-white border-r border-slate-300 flex flex-col items-center justify-between py-1.5 px-0.5 z-30 select-none flex-shrink-0 shadow-xs">
          <div className="flex flex-col items-center gap-1.5 w-full">
            {/* 1. Caja / POS */}
            <button
              type="button"
              onClick={() => handleTabClick('pos')}
              className={`w-full py-2 flex flex-col items-center justify-center rounded-xl transition cursor-pointer relative ${
                activeTab === 'pos'
                  ? 'bg-blue-50 text-[#1e5aa0] font-black'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
              title="Punto de Venta / Caja"
            >
              <div className="relative">
                <ShoppingCart
                  className={`w-5 h-5 transition-transform ${activeTab === 'pos' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
                />
                {cartTotals.itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-amber-400 text-slate-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                    {cartTotals.itemCount}
                  </span>
                )}
              </div>
              <span className="text-[9px] mt-0.5 tracking-tight">Caja</span>
            </button>

            {/* 2. Inventario */}
            <button
              type="button"
              onClick={() => handleTabClick('inventory')}
              className={`w-full py-2 flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-blue-50 text-[#1e5aa0] font-black'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
              title="Inventario de Productos"
            >
              <Package
                className={`w-5 h-5 transition-transform ${activeTab === 'inventory' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
              />
              <span className="text-[9px] mt-0.5 tracking-tight">Stock</span>
            </button>

            {/* 3. Ventas */}
            <button
              type="button"
              onClick={() => handleTabClick('reports')}
              className={`w-full py-2 flex flex-col items-center justify-center rounded-xl transition cursor-pointer relative ${
                activeTab === 'reports'
                  ? 'bg-blue-50 text-[#1e5aa0] font-black'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
              title="Ventas y Facturación"
            >
              <div className="relative">
                <BarChart3
                  className={`w-5 h-5 transition-transform ${activeTab === 'reports' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
                />
                {sales.length > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-[#1e5aa0] text-white font-bold text-[8px] px-1 rounded-full flex items-center justify-center shadow">
                    {sales.length}
                  </span>
                )}
              </div>
              <span className="text-[9px] mt-0.5 tracking-tight font-bold">Ventas</span>
            </button>

            {/* 4. Clientes */}
            <button
              type="button"
              onClick={() => handleTabClick('customers')}
              className={`w-full py-2 flex flex-col items-center justify-center rounded-xl transition cursor-pointer relative ${
                activeTab === 'customers'
                  ? 'bg-blue-50 text-[#1e5aa0] font-black'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
              title="Clientes y Créditos"
            >
              <div className="relative">
                <Users
                  className={`w-5 h-5 transition-transform ${activeTab === 'customers' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
                />
                {debtorsCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-rose-500 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                    {debtorsCount}
                  </span>
                )}
              </div>
              <span className="text-[9px] mt-0.5 tracking-tight">Clientes</span>
            </button>
          </div>

          {/* Bottom Rail button: Más */}
          <button
            type="button"
            onClick={() => setIsMoreDrawerOpen(true)}
            className={`w-full py-2 flex flex-col items-center justify-center rounded-xl transition cursor-pointer ${
              !['pos', 'inventory', 'reports', 'customers'].includes(activeTab)
                ? 'bg-slate-100 text-[#1e5aa0] font-black'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
            title="Más Opciones y Módulos"
          >
            <Menu className="w-5 h-5 text-slate-500" />
            <span className="text-[9px] mt-0.5 tracking-tight">Más</span>
          </button>
        </aside>

        {/* Slide-up "Más Módulos" Drawer for Mobile */}
        {isMoreDrawerOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
            <div className="bg-white rounded-t-3xl border-t border-slate-300 w-full max-w-lg mx-auto max-h-[88vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
              <div className="px-4 py-3 bg-[#1e5aa0] text-white flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm leading-tight">Módulos Administrativos</h3>
                  <p className="text-[10px] text-blue-200">Menú de Navegación</p>
                </div>
                <button
                  onClick={() => setIsMoreDrawerOpen(false)}
                  className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-full text-white flex items-center justify-center font-bold text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 overflow-y-auto space-y-1.5 flex-1 bg-slate-50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {moreMenuItems.map((item) => {
                    const Icon = item.icon;
                    const isCurrent = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTabClick(item.id)}
                        className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                          isCurrent
                            ? 'bg-blue-50/80 border-[#1e5aa0] text-[#1e5aa0] shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              isCurrent ? 'bg-[#1e5aa0] text-white' : 'bg-slate-100 text-[#1e5aa0]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <span className="font-bold text-xs block text-slate-900 truncate">
                              {item.label}
                            </span>
                            <span className="text-[9px] text-slate-500 block truncate leading-tight">
                              {item.desc}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-slate-200 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreDrawerOpen(false);
                      onOpenLegal();
                    }}
                    className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-center text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 transition"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Términos y Licencia</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Portrait bottom bar
  return (
    <>
      <nav className="no-print relative shrink-0 w-full z-40 bg-white border-t border-slate-300 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] safe-bottom select-none">
        <div className="max-w-md mx-auto flex items-center justify-around px-1 py-1">
          {/* 1. Caja / POS */}
          <button
            type="button"
            onClick={() => handleTabClick('pos')}
            className={`flex-1 py-1.5 px-1 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
              activeTab === 'pos' ? 'text-[#1e5aa0] font-black' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div className="relative">
              <ShoppingCart
                className={`w-5 h-5 transition-transform ${activeTab === 'pos' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
              />
              {cartTotals.itemCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-amber-400 text-slate-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                  {cartTotals.itemCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight">Caja</span>
          </button>

          {/* 2. Inventario */}
          <button
            type="button"
            onClick={() => handleTabClick('inventory')}
            className={`flex-1 py-1.5 px-1 flex flex-col items-center justify-center transition-all cursor-pointer ${
              activeTab === 'inventory' ? 'text-[#1e5aa0] font-black' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package
              className={`w-5 h-5 transition-transform ${activeTab === 'inventory' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
            />
            <span className="text-[10px] mt-0.5 tracking-tight">Inventario</span>
          </button>

          {/* 3. Ventas y Facturación */}
          <button
            type="button"
            onClick={() => handleTabClick('reports')}
            className={`flex-1 py-1.5 px-1 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
              activeTab === 'reports' ? 'text-[#1e5aa0] font-black' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div className="relative">
              <BarChart3
                className={`w-5 h-5 transition-transform ${activeTab === 'reports' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
              />
              {sales.length > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-[#1e5aa0] text-white font-black text-[9px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow">
                  {sales.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-bold">Ventas</span>
          </button>

          {/* 4. Clientes */}
          <button
            type="button"
            onClick={() => handleTabClick('customers')}
            className={`flex-1 py-1.5 px-1 flex flex-col items-center justify-center transition-all cursor-pointer relative ${
              activeTab === 'customers' ? 'text-[#1e5aa0] font-black' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <div className="relative">
              <Users
                className={`w-5 h-5 transition-transform ${activeTab === 'customers' ? 'scale-110 text-[#1e5aa0]' : 'text-slate-500'}`}
              />
              {debtorsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-rose-500 text-white font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                  {debtorsCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight">Clientes</span>
          </button>

          {/* 5. Más Módulos */}
          <button
            type="button"
            onClick={() => setIsMoreDrawerOpen(true)}
            className={`flex-1 py-1.5 px-1 flex flex-col items-center justify-center transition-all cursor-pointer ${
              !['pos', 'inventory', 'reports', 'customers'].includes(activeTab)
                ? 'text-[#1e5aa0] font-black'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Menu className="w-5 h-5 text-slate-500" />
            <span className="text-[10px] mt-0.5 tracking-tight">Más</span>
          </button>
        </div>
      </nav>

      {/* Slide-up "Más Módulos" Drawer for Portrait */}
      {isMoreDrawerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in">
          <div className="bg-white rounded-t-3xl border-t border-slate-300 w-full max-w-lg mx-auto max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="px-5 py-4 bg-[#1e5aa0] text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm sm:text-base leading-tight">Módulos Administrativos</h3>
                <p className="text-[10px] text-blue-200">Menú de Navegación</p>
              </div>
              <button
                onClick={() => setIsMoreDrawerOpen(false)}
                className="w-7 h-7 bg-white/20 hover:bg-white/30 rounded-full text-white flex items-center justify-center font-bold text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 overflow-y-auto space-y-1.5 flex-1 bg-slate-50">
              {moreMenuItems.map((item) => {
                const Icon = item.icon;
                const isCurrent = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabClick(item.id)}
                    className={`w-full p-3 rounded-2xl border text-left transition flex items-center justify-between cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-50/80 border-[#1e5aa0] text-[#1e5aa0] shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isCurrent ? 'bg-[#1e5aa0] text-white' : 'bg-slate-100 text-[#1e5aa0]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-xs block text-slate-900 truncate">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate leading-tight">
                          {item.desc}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  </button>
                );
              })}

              <div className="pt-2 border-t border-slate-200 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreDrawerOpen(false);
                    onOpenLegal();
                  }}
                  className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-center text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 transition"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Términos y Licencia</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
