import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  ShoppingCart,
  Package,
  FileText,
  Users,
  Receipt,
  DollarSign,
  TrendingUp,
  Settings,
  Camera,
  ChevronDown,
  ChevronUp,
  Printer,
  ArrowRight,
  FileSpreadsheet,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Truck,
} from 'lucide-react';
import { useApp, AppTab } from '../../context/AppContext';

interface ManualSection {
  id: AppTab;
  shortLabel: string;
  title: string;
  category: 'operaciones' | 'inventario' | 'finanzas' | 'sistema';
  badge: string;
  badgeColor: string;
  icon: React.FC<any>;
  iconBg: string;
  description: string;
  steps: { title: string; detail: string }[];
}

export const MobileUserManualView: React.FC = () => {
  const { setActiveTab } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedSection, setExpandedSection] = useState<string | null>('reports');

  const sections: ManualSection[] = [
    {
      id: 'pos',
      shortLabel: 'Caja / POS',
      title: 'Punto de Venta Móvil (Caja & POS)',
      category: 'operaciones',
      badge: 'Venta Táctil',
      badgeColor: 'bg-blue-50 text-[#1e5aa0] border-blue-200',
      icon: ShoppingCart,
      iconBg: 'bg-[#1e5aa0]',
      description:
        'Cobro táctil rápido: buscador inteligente, escáner con la cámara del teléfono, balanza (gramos, kilos o por monto), tickets en espera, precios duales y pagos combinados.',
      steps: [
        {
          title: 'Escanear Código de Barras con la Cámara',
          detail:
            'Toque el icono de cámara junto a la barra de búsqueda para leer códigos de barras directamente desde la cámara del celular.',
        },
        {
          title: 'Balanza / Pesaje (Gramos, Kilos o por Monto)',
          detail:
            'Al tocar un producto por peso, elija facturar por gramos, kilos o directamente por dinero (ej. "$2 de queso" o un monto en Bs.) y la app calcula el peso exacto a despachar.',
        },
        {
          title: 'Precios Duales, Descuentos y Tickets en Espera',
          detail:
            'Alterne entre Precio 1 (Detal) y Precio 2 (Mayor), aplique descuentos por artículo o aparque carritos en espera para atender a otro cliente.',
        },
        {
          title: 'Cobro Mixto y Botón "Sin Imprimir"',
          detail:
            'Combine pagos en USD y Bolívares, emita factura, ticket o nota de entrega, o elija "Sin Imprimir" para ahorrar papel térmico.',
        },
      ],
    },
    {
      id: 'inventory',
      shortLabel: 'Inventario',
      title: 'Inventario, Catálogo y Mermas',
      category: 'inventario',
      badge: 'Control de Stock',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: Package,
      iconBg: 'bg-emerald-600',
      description:
        'Gestión completa de artículos simples y combos/kits, doble precio, pesaje en gramos, alertas de stock mínimo, Excel (.xlsx), mermas y cambios.',
      steps: [
        {
          title: 'Catálogo en Excel (.xlsx)',
          detail:
            'Descargue su inventario en formato Excel o cargue un archivo .xlsx para registrar o actualizar cientos de productos en segundos.',
        },
        {
          title: 'Combos / Kits y Productos por Peso',
          detail:
            'Configure productos compuestos con sus ingredientes o habilite la balanza para vender por gramos, kilos o monto.',
        },
        {
          title: 'Mermas, Bajas y Devoluciones / Cambios',
          detail:
            'Registre pérdidas por daño o vencimiento y gestione devoluciones de clientes o cambios de mercancía actualizando el stock automáticamente.',
        },
      ],
    },
    {
      id: 'purchases',
      shortLabel: 'Compras',
      title: 'Compras y Proveedores',
      category: 'inventario',
      badge: 'Cuentas por Pagar',
      badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: Truck,
      iconBg: 'bg-[#02998a]',
      description:
        'Directorio de proveedores, carga de facturas de compra con costo promedio ponderado automático, cuentas por pagar y abonos.',
      steps: [
        {
          title: 'Registrar Compra de Proveedor',
          detail:
            'Cargue los artículos recibidos para sumar existencias, recalcular automáticamente el costo promedio ponderado y actualizar precios de venta si lo desea.',
        },
        {
          title: 'Compras a Crédito y Abonos',
          detail:
            'Registre compras pendientes o con abono inicial, controle el saldo por pagar a cada proveedor y genere egresos automáticos en Finanzas.',
        },
      ],
    },
    {
      id: 'customers',
      shortLabel: 'Clientes',
      title: 'Clientes, Créditos y Cuentas por Cobrar',
      category: 'operaciones',
      badge: 'Cuentas por Cobrar',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: Users,
      iconBg: 'bg-amber-600',
      description:
        'Directorio de clientes con RIF/Cédula, asignación de cupos de crédito, ventas a crédito y registro de abonos parciales o totales.',
      steps: [
        {
          title: '1. Vender a Crédito',
          detail:
            'Al procesar una venta en caja, active la opción "Venta a Crédito" para que el monto se compute en la cuenta del cliente seleccionado.',
        },
        {
          title: '2. Registro de Abonos con Comprobante',
          detail:
            'En el directorio de clientes pulse "Ver Cuenta & Abonar" para ingresar pagos en dólares o bolívares e imprimir o enviar por WhatsApp el comprobante de abono.',
        },
      ],
    },
    {
      id: 'quotes',
      shortLabel: 'Cotizaciones',
      title: 'Presupuestos y Cotizaciones',
      category: 'operaciones',
      badge: 'Cotizaciones',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: FileSpreadsheet,
      iconBg: 'bg-indigo-600',
      description:
        'Emita presupuestos en USD y Bolívares, envíelos por WhatsApp y conviértalos a venta en caja con un solo toque.',
      steps: [
        {
          title: '1. Generar Cotización desde la Caja',
          detail:
            'Cargue los productos en el carrito del POS y seleccione "Cotizar". El presupuesto quedará guardado con fecha de validez.',
        },
        {
          title: '2. Enviar por WhatsApp o Imprimir en Carta/Ticket',
          detail:
            'Pulse "Ver / Imprimir" para visualizar la cotización adaptada a la pantalla o compartirla formateada por WhatsApp.',
        },
        {
          title: '3. Convertir a Venta en 1 Toque',
          detail:
            'Cuando el cliente apruebe el presupuesto, toque "Cargar al POS" para trasladar todos los artículos a la caja y cobrar.',
        },
      ],
    },
    {
      id: 'cash_shifts',
      shortLabel: 'Arqueo Caja',
      title: 'Arqueo y Cierre de Caja (Corte X / Z)',
      category: 'finanzas',
      badge: 'Caja & Turnos',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: Receipt,
      iconBg: 'bg-rose-600',
      description:
        'Apertura con fondo inicial, auditoría en tiempo real a mitad de jornada (Corte X) y cierre ciego con comprobación de diferencias (Corte Z).',
      steps: [
        {
          title: '1. Apertura de Turno con Fondo',
          detail:
            'Indique el fondo inicial en dólares y bolívares en gaveta al comenzar el día o cambio de cajero.',
        },
        {
          title: '2. Corte X (Arqueo Parcial)',
          detail:
            'Consulte en cualquier instante las ventas acumuladas por método de pago sin cerrar el turno.',
        },
        {
          title: '3. Corte Z (Cierre Definitivo)',
          detail:
            'Declare el dinero físico contado en gaveta. El sistema calculará automáticamente si existe sobrante o faltante.',
        },
      ],
    },
    {
      id: 'reports',
      shortLabel: 'Ventas',
      title: 'Ventas, Facturas y Reimpresión',
      category: 'operaciones',
      badge: 'Facturación',
      badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      icon: BarChart3,
      iconBg: 'bg-cyan-600',
      description:
        'Auditoría de facturas emitidas, reimpresión en ticket o carta, reenvío por WhatsApp y anulación con reposición de inventario.',
      steps: [
        {
          title: '1. Filtrar Facturas por Fecha o Cliente',
          detail:
            'Localice ventas por rango de fechas (Hoy, 7 Días, Este Mes) o buscando por número de factura, cajero o cliente.',
        },
        {
          title: '2. Reimpresión Rápida',
          detail:
            'Abra la factura para visualizarla en pantalla móvil e imprimirla en ticket térmico (80mm) o formato carta.',
        },
        {
          title: '3. Anular una Venta Errónea',
          detail:
            'Al anular una factura, el sistema restaura automáticamente las existencias de los productos vendidos al inventario.',
        },
      ],
    },
    {
      id: 'finances',
      shortLabel: 'Finanzas',
      title: 'Finanzas, Gastos y Préstamos',
      category: 'finanzas',
      badge: 'Egresos & Flujo',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-300',
      icon: DollarSign,
      iconBg: 'bg-amber-700',
      description:
        'Control de egresos operativos (alquiler, nómina, servicios), ingresos varios y registro de préstamos por cobrar y pagar.',
      steps: [
        {
          title: '1. Registrar un Gasto Operativo',
          detail:
            'Cargue egresos indicando categoría, beneficiario, método de pago y monto en USD o Bolívares.',
        },
        {
          title: '2. Préstamos Otorgados y Recibidos',
          detail:
            'Lleve el control de préstamos a empleados o créditos recibidos de terceros con historial de cuotas pagadas.',
        },
      ],
    },
    {
      id: 'executive_reports',
      shortLabel: 'Informes P&L',
      title: 'Informes Gerenciales (P&L / Ganancias)',
      category: 'finanzas',
      badge: 'Rentabilidad Real',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      icon: TrendingUp,
      iconBg: 'bg-emerald-700',
      description:
        'Estado de Resultados comercial: ventas brutas, devoluciones, costo de mercancía (COGS), utilidad bruta y beneficio neto real.',
      steps: [
        {
          title: '1. Monitorear Márgenes de Ganancia',
          detail:
            'Observe en tiempo real el porcentaje de margen bruto y el rendimiento neto descontando mermas y gastos.',
        },
        {
          title: '2. Exportar P&L a Excel',
          detail:
            'Descargue el Estado de Resultados detallado en Excel (.xlsx) para contabilidad o toma de decisiones gerenciales.',
        },
      ],
    },
    {
      id: 'settings',
      shortLabel: 'Ajustes',
      title: 'Configuración, Tasas y Respaldos',
      category: 'sistema',
      badge: 'Sistema',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
      icon: Settings,
      iconBg: 'bg-slate-700',
      description:
        'Nombre del comercio, RIF, tasa del día (Bs./$), formato de impresora (Ticket/Carta), usuarios cajeros y respaldos en archivo JSON.',
      steps: [
        {
          title: '1. Modificar la Tasa de Cambio (Bs./$)',
          detail:
            'Ajuste la tasa oficial en cualquier momento desde el encabezado superior o en configuración para recalcular precios al instante.',
        },
        {
          title: '2. Respaldo Total de Seguridad (.json)',
          detail:
            'Descargue una copia de seguridad completa con un toque para guardar sus datos en su teléfono o enviársela por correo.',
        },
        {
          title: '3. Usuarios, Cajeros y Control de Permisos',
          detail:
            'Cree cajeros con PIN de acceso y defina individualmente qué funciones pueden realizar (cobrar en POS, editar precios, dar descuentos, ver ganancias o cerrar caja).',
        },
      ],
    },
  ];

  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return sections.filter((s) => {
      const matchCategory = selectedCategory === 'all' || s.category === selectedCategory;
      const matchSearch =
        !term ||
        s.title.toLowerCase().includes(term) ||
        s.description.toLowerCase().includes(term) ||
        s.steps.some(
          (st) => st.title.toLowerCase().includes(term) || st.detail.toLowerCase().includes(term)
        );
      return matchCategory && matchSearch;
    });
  }, [sections, searchTerm, selectedCategory]);

  return (
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-5 space-y-3.5 sm:space-y-4 pb-12 overflow-y-auto overflow-x-hidden min-w-0 select-none">
      {/* 1. Header principal */}
      <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-xl bg-[#1e5aa0] text-white flex items-center justify-center shadow-xs shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Manual y Guía de Módulos
              </h1>
              <span className="text-[10px] bg-blue-100 text-[#1e5aa0] font-black px-2 py-0.5 rounded-full border border-blue-200 shrink-0">
                {sections.length} Módulos
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">
              Instrucciones prácticas paso a paso para cada módulo del sistema
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <Printer className="w-4 h-4 text-amber-300" />
          <span>Imprimir Guía</span>
        </button>
      </div>

      {/* 2. Buscador y Filtro por Categorías */}
      <div className="space-y-2 min-w-0">
        <div className="bg-white border border-slate-300 rounded-2xl p-2.5 sm:p-3 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar tema (ej: cámara, factura, excel, arqueo, crédito)..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-slate-50 border border-slate-300 focus:border-[#02998a] rounded-xl text-xs text-slate-900 outline-none"
            />
          </div>
        </div>

        {/* Categorías en chips táctiles */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs font-bold">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'operaciones', label: 'Ventas & Clientes' },
            { id: 'inventario', label: 'Inventario & Docs' },
            { id: 'finanzas', label: 'Finanzas & Arqueos' },
            { id: 'sistema', label: 'Configuración' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl border whitespace-nowrap transition cursor-pointer text-xs ${
                selectedCategory === cat.id
                  ? 'bg-[#1e5aa0] text-white border-[#1e5aa0] shadow-2xs font-bold'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Lista de Módulos (Acordeones Responsivos) */}
      <div className="space-y-2.5 min-w-0">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-2xl p-8 text-center text-slate-400 text-xs shadow-xs space-y-2">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-600 text-sm">No se encontraron temas con esa búsqueda</p>
            <p className="text-slate-400">Intente con palabras como "cámara", "factura", "caja", "excel" o "arqueo".</p>
          </div>
        ) : (
          filtered.map((sec) => {
            const Icon = sec.icon;
            const isExpanded = expandedSection === sec.id;

            return (
              <div
                key={sec.id}
                className={`bg-white border rounded-2xl overflow-hidden shadow-xs transition duration-150 min-w-0 ${
                  isExpanded ? 'border-[#1e5aa0] shadow-sm' : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                {/* Header del módulo */}
                <div
                  onClick={() => setExpandedSection(isExpanded ? null : sec.id)}
                  className="p-3 sm:p-4 flex items-center justify-between gap-2.5 cursor-pointer select-none hover:bg-slate-50/80 transition min-w-0"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${sec.iconBg} text-white flex items-center justify-center shrink-0 shadow-2xs`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[9px] font-bold px-2 py-0.2 rounded-full border shrink-0 ${sec.badgeColor}`}>
                          {sec.badge}
                        </span>
                      </div>
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900 mt-0.5 leading-snug">
                        {sec.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab(sec.id);
                      }}
                      className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#1e5aa0] border border-blue-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shadow-2xs active:scale-95"
                      title="Abrir este módulo ahora"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>

                    <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Contenido desplegable con pasos detallados */}
                {isExpanded && (
                  <div className="p-3.5 sm:p-4 pt-2 border-t border-slate-100 bg-slate-50/70 space-y-3 text-xs min-w-0">
                    <p className="text-slate-600 leading-relaxed font-medium text-xs">
                      {sec.description}
                    </p>

                    <div className="space-y-2 min-w-0">
                      {sec.steps.map((st, idx) => (
                        <div
                          key={idx}
                          className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 shadow-2xs space-y-1 min-w-0"
                        >
                          <h4 className="font-bold text-slate-900 text-xs flex items-start gap-2">
                            <span className="w-4.5 h-4.5 rounded-full bg-[#1e5aa0] text-white flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="leading-tight">{st.title}</span>
                          </h4>
                          <p className="text-[11px] text-slate-600 leading-relaxed pl-6.5">
                            {st.detail}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Botón de acceso directo principal */}
                    <div className="pt-2 flex justify-end border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setActiveTab(sec.id)}
                        className="w-full sm:w-auto px-4 py-2 bg-[#02998a] hover:bg-[#008779] text-white font-bold rounded-xl text-xs shadow-xs flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                      >
                        <span>Abrir {sec.title.split('(')[0].trim()}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 5. Pie de página de copyright legal */}
      <div className="pt-6 pb-2 text-center text-xs text-slate-500 border-t border-slate-200 space-y-1">
        <p className="font-bold text-slate-700">EG4 Lite Movil • Sistema Administrativo y POS</p>
        <p>© 2027 Egragi • Evelyn Gragirena. Todos los derechos reservados.</p>
      </div>
    </div>
  );
};
