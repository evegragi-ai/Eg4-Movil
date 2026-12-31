import {
  AppConfig,
  Cashier,
  CashShift,
  Customer,
  Expense,
  Loan,
  OtherIncome,
  Product,
  Quote,
  Sale,
  SaleReturn,
  StockLoss,
  CommercialDocument,
  CreditPayment,
  OnHoldTicket,
  Supplier,
  Purchase,
  SupplierPayment,
} from '../types';
import { SECURITY_INFO } from './security';
import {
  clearAllDatabaseStores,
  idbGetMany,
  idbSetMany,
  isIndexedDBSupported,
  mediaCount,
} from './indexedDb';

export const DEFAULT_CONFIG: AppConfig = {
  businessName: 'MI NEGOCIO',
  legalName: 'MI NEGOCIO, C.A.',
  rif: 'J-0000000-0',
  phone: '0424-0000000',
  email: 'contacto@minegocio.com',
  address: 'Av. Principal, Local Comercial',
  city: 'Caracas',
  state: 'Distrito Capital',
  logoUrl: '',
  showLogoOnReceipts: true,
  showLogoOnInvoices: true,
  receiptFooterMessage: '¡Gracias por su compra! Conserve este comprobante. No se aceptan devoluciones después de 48 horas.',
  ticketWidth: '80mm',
  defaultPrintFormat: 'ticket',
  autoPrintReceipt: true,
  exchangeRate: 1000.0,
  rateSource: 'manual',
  rateLastUpdated: new Date().toISOString(),
  tax1: {
    name: 'IVA General',
    ratePercent: 16,
    enabled: false,
  },
  tax2: {
    name: 'IGTF / Adicional',
    ratePercent: 3,
    enabled: false,
  },
  taxRatePercent: 16,
  applyTaxByDefault: false,
  nextInvoiceNumber: 1001,
  nextQuoteNumber: 501,
  nextDocNumber: 101,
  nextPurchaseNumber: 1,
  nextReturnNumber: 1,
  nextExpenseNumber: 1,
  nextIncomeNumber: 1,
  nextLoanNumber: 1,
  nextHoldNumber: 1,
  customCategories: [],
  currencySymbolUSD: '$',
  currencySymbolBS: 'Bs.',
  currencyMode: 'dual',
  singleCurrencyCode: 'USD',
  singleCurrencySymbol: '$',
  singleCurrencyName: 'Dólares ($)',
  paymentMethods: [
    { id: 'efectivo_usd', name: 'Efectivo Divisas ($)', enabled: true, currency: 'USD', description: 'Billetes USD' },
    { id: 'efectivo_bs', name: 'Efectivo Bolívares (Bs)', enabled: true, currency: 'BS', description: 'Billetes en efectivo en Bs' },
    { id: 'pago_movil', name: 'Pago Móvil (Bs)', enabled: true, currency: 'BS', description: 'Transferencia interbancaria inmediata' },
    { id: 'punto_venta', name: 'Punto de Venta / Tarjeta (Bs)', enabled: true, currency: 'BS', description: 'Tarjeta de débito/crédito' },
    { id: 'zelle', name: 'Zelle ($)', enabled: true, currency: 'USD', description: 'Transferencia Zelle en USD' },
    { id: 'biopago', name: 'BioPago BDV (Bs)', enabled: true, currency: 'BS', description: 'Biometría Banco de Venezuela' },
    { id: 'credito', name: 'Venta a Crédito', enabled: true, currency: 'USD', description: 'Cuentas por cobrar a clientes autorizados' },
  ],
};

export const INITIAL_CASHIERS: Cashier[] = [
  {
    id: 'cashier-admin',
    name: 'Administrador Principal',
    username: 'admin',
    pin: '1234',
    role: 'admin',
    active: true,
    permissions: {
      canMakeSales: true,
      canGiveDiscounts: true,
      canEditPrices: true,
      canViewCosts: true,
      canViewReports: true,
      canManageProducts: true,
      canCreateProducts: true,
      canEditProducts: true,
      canDeleteProducts: true,
      canAdjustStock: true,
      canViewInventoryValuation: true,
      canManageCustomers: true,
      canManageCredits: true,
      canCloseShift: true,
      canAccessSettings: true,
    },
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cashier-1',
    name: 'Cajero Móvil 1',
    username: 'cajero1',
    pin: '0000',
    role: 'cajero',
    active: true,
    permissions: {
      canMakeSales: true,
      canGiveDiscounts: false,
      canEditPrices: false,
      canViewCosts: false,
      canViewReports: false,
      canManageProducts: true,
      canCreateProducts: false,
      canEditProducts: false,
      canDeleteProducts: false,
      canAdjustStock: false,
      canViewInventoryValuation: false,
      canManageCustomers: true,
      canManageCredits: true,
      canCloseShift: true,
      canAccessSettings: false,
    },
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-generic',
    docType: 'V',
    docNumber: '00000000',
    name: 'Consumidor Final / Cliente Genérico',
    phone: '',
    email: '',
    address: 'Venta Mostrador',
    creditLimitUSD: 0,
    currentDebtUSD: 0,
    isGeneric: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cust-1',
    docType: 'V',
    docNumber: '17845123',
    name: 'María Alejandra Gómez',
    phone: '0424-1122334',
    email: 'maria.gomez@gmail.com',
    address: 'Urb. Los Rosales, Calle 4, Casa #12',
    creditLimitUSD: 150.0,
    currentDebtUSD: 25.5,
    isGeneric: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cust-2',
    docType: 'J',
    docNumber: '31567890-4',
    name: 'Inversiones El Bodegón Criollo, C.A.',
    phone: '0412-9988776',
    email: 'elbodegoncriollo@hotmail.com',
    address: 'Av. Casanova, Local 3, Sabana Grande',
    creditLimitUSD: 500.0,
    currentDebtUSD: 85.0,
    isGeneric: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'cust-3',
    docType: 'V',
    docNumber: '14223456',
    name: 'José Gregorio Hernández',
    phone: '0416-5544332',
    email: 'jgregorio@yahoo.es',
    address: 'Sector El Silencio, Bloque 2, Apto 4-B',
    creditLimitUSD: 80.0,
    currentDebtUSD: 0.0,
    isGeneric: false,
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    code: '759100100101',
    name: 'Harina PAN Maíz Blanco 1Kg',
    category: 'Víveres',
    costUSD: 1.05,
    priceUSD: 1.40,
    price2USD: 1.25,
    price2Name: 'Precio al Mayor',
    stock: 84,
    minStock: 20,
    unit: 'Paq',
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&auto=format&fit=crop&q=80',
    description: 'Harina de maíz blanco precocida marca PAN tradicional',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-2',
    code: '759100100202',
    name: 'Arroz Mary Tradicional 1Kg',
    category: 'Víveres',
    costUSD: 0.95,
    priceUSD: 1.30,
    price2USD: 1.15,
    price2Name: 'Por Bulto',
    stock: 65,
    minStock: 15,
    unit: 'Paq',
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80',
    description: 'Arroz blanco grano entero Mary de primera',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-3',
    code: '759100100303',
    name: 'Pasta Primor Corta Plumas 1Kg',
    category: 'Víveres',
    costUSD: 1.10,
    priceUSD: 1.55,
    stock: 42,
    minStock: 12,
    unit: 'Paq',
    imageUrl: 'https://images.unsplash.com/photo-1598866594230-a7c12756260f?w=400&auto=format&fit=crop&q=80',
    description: 'Pasta alimenticia de sémola durum 100%',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-4',
    code: '759100100404',
    name: 'Café Fama de América Gourmet 500g',
    category: 'Víveres',
    costUSD: 2.80,
    priceUSD: 3.75,
    stock: 28,
    minStock: 10,
    unit: 'Paq',
    imageUrl: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&auto=format&fit=crop&q=80',
    description: 'Café tostado y molido sabor tradicional venezolano',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-5',
    code: '759100100505',
    name: 'Aceite Vegetal Vatel 1L',
    category: 'Víveres',
    costUSD: 2.20,
    priceUSD: 2.95,
    stock: 35,
    minStock: 10,
    unit: 'Bot',
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&auto=format&fit=crop&q=80',
    description: 'Aceite 100% puro de soya comestible',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-6',
    code: '759100100606',
    name: 'Queso Blanco Llanero Duro (Kg)',
    category: 'Charcutería',
    costUSD: 4.20,
    priceUSD: 5.60,
    stock: 18.5,
    minStock: 5,
    unit: 'Kg',
    imageUrl: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&auto=format&fit=crop&q=80',
    description: 'Queso blanco duro ideal para rallar fresco del llano',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-7',
    code: '759100100707',
    name: 'Jamón de Pierna Plumrose Cocido (Kg)',
    category: 'Charcutería',
    costUSD: 6.80,
    priceUSD: 9.20,
    stock: 12,
    minStock: 4,
    unit: 'Kg',
    imageUrl: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&auto=format&fit=crop&q=80',
    description: 'Jamón de pierna superior cocido rebanado',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-8',
    code: '759100100808',
    name: 'Margarina Mavesa con Sal 500g',
    category: 'Víveres',
    costUSD: 1.35,
    priceUSD: 1.85,
    stock: 30,
    minStock: 10,
    unit: 'Pote',
    imageUrl: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&auto=format&fit=crop&q=80',
    description: 'Margarina clásica untable Mavesa',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-9',
    code: '759100100909',
    name: 'Refresco Coca-Cola Sabor Original 1.5L',
    category: 'Bebidas',
    costUSD: 1.50,
    priceUSD: 2.00,
    stock: 40,
    minStock: 15,
    unit: 'Bot',
    imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&auto=format&fit=crop&q=80',
    description: 'Gaseosa refrescante botella plástica',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-10',
    code: '759100101010',
    name: 'Detergente Las Llaves en Polvo 1Kg',
    category: 'Limpieza',
    costUSD: 1.80,
    priceUSD: 2.50,
    stock: 19,
    minStock: 8,
    unit: 'Paq',
    imageUrl: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=400&auto=format&fit=crop&q=80',
    description: 'Detergente multiusos con aroma a limón',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_COMMERCIAL_DOCUMENTS: CommercialDocument[] = [
  {
    id: 'doc-1',
    docNumber: 'FAC-PROV-9082',
    docType: 'factura_proveedor',
    title: 'Factura Compra Víveres Alimentos Polar',
    entityName: 'Alimentos Polar Comercial, C.A.',
    entityDoc: 'J-00041372-6',
    date: new Date(Date.now() - 86400000 * 2).toISOString(),
    totalUSD: 145.50,
    totalBS: 145500.00,
    exchangeRate: 1000.0,
    paymentMethod: 'zelle',
    paymentReference: 'ZEL-99410',
    status: 'procesado_a_inventario',
    items: [
      { code: '759100100101', name: 'Harina PAN Maíz Blanco 1Kg', quantity: 50, costUSD: 1.05, unit: 'Paq' },
      { code: '759100100808', name: 'Margarina Mavesa con Sal 500g', quantity: 30, costUSD: 1.35, unit: 'Pote' },
      { code: '759100100505', name: 'Aceite Vegetal Vatel 1L', quantity: 24, costUSD: 2.20, unit: 'Bot' },
    ],
    notes: 'Compra de reposición semanal despachada conforme en almacén',
    uploadedBy: 'Administrador Principal',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'doc-2',
    docNumber: 'NOTA-ENT-4412',
    docType: 'nota_entrega_proveedor',
    title: 'Nota de Entrega Quesera Los Llanos',
    entityName: 'Quesos y Lácteos Criollos, C.A.',
    entityDoc: 'J-31998822-1',
    date: new Date(Date.now() - 86400000 * 1).toISOString(),
    totalUSD: 84.00,
    totalBS: 84000.00,
    exchangeRate: 1000.0,
    paymentMethod: 'pago_movil',
    paymentReference: 'PM-881923',
    status: 'procesado_a_inventario',
    items: [
      { code: '759100100606', name: 'Queso Blanco Llanero Duro (Kg)', quantity: 20, costUSD: 4.20, unit: 'Kg' },
    ],
    notes: 'Despacho directo de finca, queso fresco 20kg',
    uploadedBy: 'Administrador Principal',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 'doc-3',
    docNumber: 'VOUCH-PM-7721',
    docType: 'comprobante_pago',
    title: 'Capture de Pago Móvil Cliente María Gómez',
    entityName: 'María Alejandra Gómez',
    entityDoc: 'V-17845123',
    date: new Date(Date.now() - 3600000 * 4).toISOString(),
    totalUSD: 20.00,
    totalBS: 20000.00,
    exchangeRate: 1000.0,
    paymentMethod: 'pago_movil',
    paymentReference: 'BDV-0049219',
    status: 'cargado',
    notes: 'Abono a su cuenta por cobrar',
    uploadedBy: 'Cajero Móvil 1',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  },
];

export const INITIAL_SHIFT: CashShift = {
  id: 'shift-1',
  cashierId: 'cashier-admin',
  cashierName: 'Administrador Principal',
  openedAt: new Date(Date.now() - 21600000).toISOString(),
  initialCashUSD: 50.0,
  initialCashBS: 20000.0,
  exchangeRateStart: 1000.0,
  expectedUSD: {
    efectivo: 55.0,
    zelle: 0,
  },
  expectedBS: {
    efectivo: 20000.0,
    pagoMovil: 2250.0,
    puntoVenta: 25100.0,
    biopago: 0,
  },
  status: 'abierta',
};

const STORAGE_KEYS = {
  CONFIG: 'eg4_movil_config_v1',
  PRODUCTS: 'eg4_movil_products_v1',
  CUSTOMERS: 'eg4_movil_customers_v1',
  SALES: 'eg4_movil_sales_v1',
  CREDIT_PAYMENTS: 'eg4_movil_credit_payments_v1',
  QUOTES: 'eg4_movil_quotes_v1',
  CASHIERS: 'eg4_movil_cashiers_v1',
  CURRENT_CASHIER_ID: 'eg4_movil_current_cashier_id_v1',
  SHIFTS: 'eg4_movil_shifts_v1',
  CURRENT_SHIFT_ID: 'eg4_movil_current_shift_id_v1',
  STOCK_LOSSES: 'eg4_movil_stock_losses_v1',
  SALE_RETURNS: 'eg4_movil_sale_returns_v1',
  EXPENSES: 'eg4_movil_expenses_v1',
  OTHER_INCOMES: 'eg4_movil_other_incomes_v1',
  LOANS: 'eg4_movil_loans_v1',
  DOCUMENTS: 'eg4_movil_documents_v1',
  ON_HOLD_TICKETS: 'eg4_on_hold_tickets',
  SUPPLIERS: 'eg4_movil_suppliers_v1',
  PURCHASES: 'eg4_movil_purchases_v1',
  SUPPLIER_PAYMENTS: 'eg4_movil_supplier_payments_v1',
};

const IDB_MIGRATION_FLAG = 'eg4_idb_migrated_v1';
const memoryStore = new Map<string, any>();

function readLocalStorageRaw<T>(key: string): T | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(key);
      if (val) return JSON.parse(val) as T;
    }
  } catch {
    // Ignore parse/access errors
  }
  return undefined;
}

function safeGetItem<T>(key: string, defaultValue: T): T {
  if (memoryStore.has(key)) {
    return memoryStore.get(key) as T;
  }
  const lsVal = readLocalStorageRaw<T>(key);
  if (lsVal !== undefined) {
    memoryStore.set(key, lsVal);
    return lsVal;
  }
  return defaultValue;
}

function safeSetLocalFallback(key: string, val: any): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const serialized = JSON.stringify(val);
      // Mirror only compact keys (<= 240 KB) to avoid exceeding localStorage quota
      if (serialized.length <= 240 * 1024) {
        window.localStorage.setItem(key, serialized);
      }
    }
  } catch {
    // Quota exceeded or private mode — ignored when IndexedDB is active
  }
}

export type AppDataState = {
  config: AppConfig;
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  creditPayments: CreditPayment[];
  quotes: Quote[];
  cashiers: Cashier[];
  currentCashierId: string;
  shifts: CashShift[];
  currentShiftId: string;
  stockLosses: StockLoss[];
  saleReturns: SaleReturn[];
  expenses: Expense[];
  otherIncomes: OtherIncome[];
  loans: Loan[];
  documents: CommercialDocument[];
  onHoldTickets: OnHoldTicket[];
  suppliers: Supplier[];
  purchases: Purchase[];
  supplierPayments: SupplierPayment[];
};

function buildNormalizedData(source: Record<string, any>): AppDataState {
  const config = source[STORAGE_KEYS.CONFIG] as AppConfig | undefined;
  const products = source[STORAGE_KEYS.PRODUCTS] as Product[] | undefined;
  const customers = source[STORAGE_KEYS.CUSTOMERS] as Customer[] | undefined;
  const sales = (source[STORAGE_KEYS.SALES] as Sale[]) || [];
  const creditPayments = (source[STORAGE_KEYS.CREDIT_PAYMENTS] as CreditPayment[]) || [];
  const quotes = (source[STORAGE_KEYS.QUOTES] as Quote[]) || [];
  const cashiersRaw = source[STORAGE_KEYS.CASHIERS] as Cashier[] | undefined;
  const cashiers = Array.isArray(cashiersRaw) && cashiersRaw.length > 0 ? cashiersRaw : INITIAL_CASHIERS;
  const currentCashierId =
    (source[STORAGE_KEYS.CURRENT_CASHIER_ID] as string) || cashiers[0]?.id || 'cashier-admin';
  const shiftsRaw = source[STORAGE_KEYS.SHIFTS] as CashShift[] | undefined;
  const shifts = Array.isArray(shiftsRaw) && shiftsRaw.length > 0 ? shiftsRaw : [INITIAL_SHIFT];
  const currentShiftId = (source[STORAGE_KEYS.CURRENT_SHIFT_ID] as string) || shifts[0]?.id || 'shift-1';
  const stockLosses = (source[STORAGE_KEYS.STOCK_LOSSES] as StockLoss[]) || [];
  const saleReturns = (source[STORAGE_KEYS.SALE_RETURNS] as SaleReturn[]) || [];
  const expenses = (source[STORAGE_KEYS.EXPENSES] as Expense[]) || [];
  const otherIncomes = (source[STORAGE_KEYS.OTHER_INCOMES] as OtherIncome[]) || [];
  const loans = (source[STORAGE_KEYS.LOANS] as Loan[]) || [];
  const documents = source[STORAGE_KEYS.DOCUMENTS] as CommercialDocument[] | undefined;
  const onHoldTickets = (source[STORAGE_KEYS.ON_HOLD_TICKETS] as OnHoldTicket[]) || [];
  const suppliers = (source[STORAGE_KEYS.SUPPLIERS] as Supplier[]) || [];
  const purchases = (source[STORAGE_KEYS.PURCHASES] as Purchase[]) || [];
  const supplierPayments = (source[STORAGE_KEYS.SUPPLIER_PAYMENTS] as SupplierPayment[]) || [];

  return {
    config: {
      ...DEFAULT_CONFIG,
      ...(config || {}),
      tax1: { ...DEFAULT_CONFIG.tax1, ...(config?.tax1 || {}) },
      tax2: { ...DEFAULT_CONFIG.tax2, ...(config?.tax2 || {}) },
    },
    products: Array.isArray(products) ? products : INITIAL_PRODUCTS,
    customers: Array.isArray(customers) ? customers : INITIAL_CUSTOMERS,
    sales,
    creditPayments,
    quotes,
    cashiers,
    currentCashierId,
    shifts,
    currentShiftId,
    stockLosses,
    saleReturns,
    expenses,
    otherIncomes,
    loans,
    documents: Array.isArray(documents) ? documents : INITIAL_COMMERCIAL_DOCUMENTS,
    onHoldTickets: Array.isArray(onHoldTickets) ? onHoldTickets : [],
    suppliers: Array.isArray(suppliers) ? suppliers : [],
    purchases: Array.isArray(purchases) ? purchases : [],
    supplierPayments: Array.isArray(supplierPayments) ? supplierPayments : [],
  };
}

export const loadInitialData = (): AppDataState => {
  const source: Record<string, any> = {};
  for (const key of Object.values(STORAGE_KEYS)) {
    const val = safeGetItem<any>(key, undefined);
    if (val !== undefined) source[key] = val;
  }
  return buildNormalizedData(source);
};

/**
 * Loads all application data from IndexedDB. On first launch after upgrading
 * from localStorage, automatically migrates every existing key to IndexedDB
 * without losing any user records.
 */
export const loadInitialDataAsync = async (): Promise<{ data: AppDataState; engine: 'IndexedDB' | 'localStorage' }> => {
  const allKeys = Object.values(STORAGE_KEYS);

  if (!isIndexedDBSupported()) {
    return { data: loadInitialData(), engine: 'localStorage' };
  }

  try {
    const idbData = await idbGetMany(allKeys);
    const entriesToMigrate: Array<[string, any]> = [];

    for (const key of allKeys) {
      if (idbData[key] !== undefined) {
        memoryStore.set(key, idbData[key]);
      } else {
        const legacyVal = readLocalStorageRaw<any>(key);
        if (legacyVal !== undefined) {
          idbData[key] = legacyVal;
          memoryStore.set(key, legacyVal);
          entriesToMigrate.push([key, legacyVal]);
        }
      }
    }

    if (entriesToMigrate.length > 0) {
      await idbSetMany(entriesToMigrate);
      try {
        window.localStorage.setItem(IDB_MIGRATION_FLAG, new Date().toISOString());
      } catch {
        // Ignore flag write errors
      }
    }

    return { data: buildNormalizedData(idbData), engine: 'IndexedDB' };
  } catch (err) {
    console.warn('Fallo al abrir IndexedDB; usando respaldo localStorage:', err);
    return { data: loadInitialData(), engine: 'localStorage' };
  }
};

function mapDataToEntries(data: Partial<AppDataState>): Array<[string, any]> {
  const entries: Array<[string, any]> = [];
  if (data.config !== undefined) entries.push([STORAGE_KEYS.CONFIG, data.config]);
  if (data.products !== undefined) entries.push([STORAGE_KEYS.PRODUCTS, data.products]);
  if (data.customers !== undefined) entries.push([STORAGE_KEYS.CUSTOMERS, data.customers]);
  if (data.sales !== undefined) entries.push([STORAGE_KEYS.SALES, data.sales]);
  if (data.creditPayments !== undefined) entries.push([STORAGE_KEYS.CREDIT_PAYMENTS, data.creditPayments]);
  if (data.quotes !== undefined) entries.push([STORAGE_KEYS.QUOTES, data.quotes]);
  if (data.cashiers !== undefined) entries.push([STORAGE_KEYS.CASHIERS, data.cashiers]);
  if (data.currentCashierId !== undefined) entries.push([STORAGE_KEYS.CURRENT_CASHIER_ID, data.currentCashierId]);
  if (data.shifts !== undefined) entries.push([STORAGE_KEYS.SHIFTS, data.shifts]);
  if (data.currentShiftId !== undefined) entries.push([STORAGE_KEYS.CURRENT_SHIFT_ID, data.currentShiftId]);
  if (data.stockLosses !== undefined) entries.push([STORAGE_KEYS.STOCK_LOSSES, data.stockLosses]);
  if (data.saleReturns !== undefined) entries.push([STORAGE_KEYS.SALE_RETURNS, data.saleReturns]);
  if (data.expenses !== undefined) entries.push([STORAGE_KEYS.EXPENSES, data.expenses]);
  if (data.otherIncomes !== undefined) entries.push([STORAGE_KEYS.OTHER_INCOMES, data.otherIncomes]);
  if (data.loans !== undefined) entries.push([STORAGE_KEYS.LOANS, data.loans]);
  if (data.documents !== undefined) entries.push([STORAGE_KEYS.DOCUMENTS, data.documents]);
  if (data.onHoldTickets !== undefined) entries.push([STORAGE_KEYS.ON_HOLD_TICKETS, data.onHoldTickets]);
  if (data.suppliers !== undefined) entries.push([STORAGE_KEYS.SUPPLIERS, data.suppliers]);
  if (data.purchases !== undefined) entries.push([STORAGE_KEYS.PURCHASES, data.purchases]);
  if (data.supplierPayments !== undefined) entries.push([STORAGE_KEYS.SUPPLIER_PAYMENTS, data.supplierPayments]);
  return entries;
}

export const saveToStorageAsync = async (data: Partial<AppDataState>): Promise<void> => {
  const entries = mapDataToEntries(data);
  if (entries.length === 0) return;

  for (const [k, v] of entries) {
    memoryStore.set(k, v);
  }

  if (isIndexedDBSupported()) {
    try {
      await idbSetMany(entries);
      return;
    } catch (err) {
      console.warn('Error guardando en IndexedDB; usando fallback localStorage:', err);
    }
  }

  for (const [k, v] of entries) {
    safeSetLocalFallback(k, v);
  }
};

export const saveToStorage = (data: Partial<AppDataState>) => {
  void saveToStorageAsync(data);
};

export const exportFullBackup = async (data: any) => {
  const mediaItems = await mediaCount();
  const compactMode =
    (Array.isArray(data?.products) && data.products.length > 80) ||
    (Array.isArray(data?.sales) && data.sales.length > 400) ||
    mediaItems > 15;

  const payload = {
    appName: 'EG4 Lite Movil',
    version: '2.2.0-movil-idb-v2',
    exportedAt: new Date().toISOString(),
    compact: compactMode,
    _securityPayload: {
      author: SECURITY_INFO.author,
      email: SECURITY_INFO.email,
      brand: SECURITY_INFO.brand,
      year: SECURITY_INFO.year,
      system: 'EG4 Lite Movil',
      signature: SECURITY_INFO.watermarkSignature,
    },
    data,
  };
  const str = compactMode ? JSON.stringify(payload) : JSON.stringify(payload, null, 2);
  const blob = new Blob([str], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `EG4_Lite_Movil_Respaldo_${d}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importFullBackup = async (file: File): Promise<AppDataState> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (!parsed || !parsed.data) {
          throw new Error('El archivo no contiene un formato de respaldo válido de EG4 Lite Movil.');
        }
        const rawData = parsed.data as Partial<AppDataState>;
        if (!rawData.products || !rawData.config) {
          throw new Error('Faltan datos indispensables en el respaldo.');
        }
        // Clear stale keys before writing imported backup so deleted records don't survive
        memoryStore.clear();
        if (isIndexedDBSupported()) {
          try {
            await clearAllDatabaseStores();
          } catch {
            // Ignore clear errors before overwrite
          }
        }
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
          }
        } catch {
          // Ignore
        }
        await saveToStorageAsync(rawData);
        const normalized = loadInitialData();
        resolve(normalized);
      } catch (err: any) {
        reject(err instanceof Error ? err : new Error('Archivo inválido'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo.'));
    reader.readAsText(file);
  });
};

export const resetFactoryDatabase = async (): Promise<AppDataState> => {
  memoryStore.clear();
  try {
    if (isIndexedDBSupported()) {
      await clearAllDatabaseStores();
    }
  } catch (err) {
    console.warn('Error limpiando IndexedDB:', err);
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    }
  } catch {
    // Ignore
  }
  return buildNormalizedData({});
};
