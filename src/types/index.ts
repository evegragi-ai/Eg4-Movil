export interface ProductComponent {
  productId: string;
  quantity: number;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  costUSD: number;
  priceUSD: number;
  price2USD?: number;
  price2Name?: string;
  stock: number;
  minStock: number;
  unit: string;
  allowWeighGrams?: boolean;
  isComposite?: boolean;
  components?: ProductComponent[];
  imageUrl?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  docType: string; // V, J, E, G, P
  docNumber: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  creditLimitUSD: number;
  currentDebtUSD: number;
  isGeneric: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  priceUSD: number;
  selectedPriceType?: 'price1' | 'price2';
  discountPercent?: number;
}

export interface PaymentEntry {
  method: string;
  amountUSD: number;
  amountBS: number;
  reference?: string;
  notes?: string;
  voucherImage?: string; // foto/captura del comprobante
}

export interface SaleItem {
  productId: string;
  code: string;
  name: string;
  quantity: number;
  priceUSD: number;
  costUSD: number;
  subtotalUSD: number;
  unit: string;
  isComposite?: boolean;
  components?: ProductComponent[];
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  customerDoc: string;
  customerPhone?: string;
  customerAddress?: string;
  cashierId: string;
  cashierName: string;
  shiftId?: string;
  items: SaleItem[];
  subtotalUSD: number;
  taxUSD: number;
  tax1Name?: string;
  tax1Percent?: number;
  tax1USD?: number;
  tax2Name?: string;
  tax2Percent?: number;
  tax2USD?: number;
  discountUSD: number;
  totalUSD: number;
  totalBS: number;
  exchangeRate: number;
  payments: PaymentEntry[];
  isCredit: boolean;
  paidAmountUSD: number;
  dueAmountUSD: number;
  status: 'completada' | 'anulada' | 'credito_pendiente';
  docType?: 'ticket' | 'factura' | 'nota_entrega' | 'sin_imprimir';
  notes?: string;
}

export interface CreditPayment {
  id: string;
  saleId: string;
  customerId: string;
  date: string;
  amountUSD: number;
  amountBS: number;
  exchangeRate: number;
  paymentMethod: string;
  reference?: string;
  cashierName: string;
  notes?: string;
}

export interface QuoteItem {
  productId: string;
  code: string;
  name: string;
  quantity: number;
  priceUSD: number;
  subtotalUSD: number;
  unit: string;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  date: string;
  validUntil: string;
  customerId: string;
  customerName: string;
  customerDoc: string;
  customerPhone?: string;
  customerAddress?: string;
  items: QuoteItem[];
  subtotalUSD: number;
  tax1Name?: string;
  tax1Percent?: number;
  tax1USD?: number;
  tax2Name?: string;
  tax2Percent?: number;
  tax2USD?: number;
  totalTaxUSD: number;
  totalUSD: number;
  totalBS: number;
  exchangeRate: number;
  status: 'pendiente' | 'convertida' | 'vencida';
  notes?: string;
}

export interface CashierPermissions {
  canMakeSales: boolean;
  canGiveDiscounts: boolean;
  canEditPrices: boolean;
  canViewCosts: boolean;
  canViewReports: boolean;
  canManageProducts: boolean;
  canCreateProducts: boolean;
  canEditProducts: boolean;
  canDeleteProducts: boolean;
  canAdjustStock: boolean;
  canViewInventoryValuation: boolean;
  canManageCustomers: boolean;
  canManageCredits: boolean;
  canCloseShift: boolean;
  canAccessSettings: boolean;
}

export interface Cashier {
  id: string;
  name: string;
  username: string;
  pin: string;
  role: 'admin' | 'cajero' | 'supervisor';
  active: boolean;
  permissions: CashierPermissions;
  createdAt: string;
}

export interface CashShift {
  id: string;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  initialCashUSD: number;
  initialCashBS: number;
  countedUSD?: number;
  countedBS?: number;
  differenceUSD?: number;
  differenceBS?: number;
  exchangeRateStart: number;
  expectedUSD: {
    efectivo: number;
    zelle: number;
  };
  expectedBS: {
    efectivo: number;
    pagoMovil: number;
    puntoVenta: number;
    biopago: number;
  };
  notes?: string;
  status: 'abierta' | 'cerrada';
  salesCount?: number;
}

export interface StockLoss {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  costUSD: number;
  totalLossUSD: number;
  totalLossBS: number;
  reason: 'vencimiento' | 'rotura_dano' | 'merma_natural' | 'defecto_fabrica' | 'robo_extravio' | 'consumo_interno' | 'otro';
  notes?: string;
  date: string;
  cashierName: string;
}

export interface SaleReturnItem {
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  priceUSD: number;
  subtotalUSD: number;
  unit: string;
  isComposite?: boolean;
  components?: ProductComponent[];
}

export interface SaleReturn {
  id: string;
  returnNumber: string;
  type: 'devolucion_cliente' | 'devolucion_proveedor' | 'cambio_mercancia';
  saleId?: string;
  invoiceNumber?: string;
  customerId?: string;
  customerName: string;
  date: string;
  items: SaleReturnItem[];
  totalRefundUSD: number;
  totalRefundBS: number;
  refundMethod: string;
  reason: string;
  notes?: string;
  cashierName: string;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  date: string;
  category: string;
  description: string;
  amountUSD: number;
  amountBS: number;
  exchangeRate: number;
  paymentMethod: string;
  beneficiary?: string;
  reference?: string;
  voucherImage?: string;
  cashierName: string;
  notes?: string;
  createdAt: string;
}

export interface OtherIncome {
  id: string;
  incomeNumber: string;
  date: string;
  category: string;
  description: string;
  amountUSD: number;
  amountBS: number;
  exchangeRate: number;
  paymentMethod: string;
  receivedFrom?: string;
  reference?: string;
  voucherImage?: string;
  cashierName: string;
  notes?: string;
  createdAt: string;
}

export interface LoanPayment {
  id: string;
  date: string;
  amountUSD: number;
  amountBS: number;
  exchangeRate: number;
  paymentMethod: string;
  reference?: string;
  notes?: string;
  cashierName: string;
}

export interface Loan {
  id: string;
  loanNumber: string;
  type: 'tomado' | 'otorgado'; // tomado = pasivo por pagar, otorgado = activo por cobrar
  counterparty: string;
  counterpartyDoc?: string;
  counterpartyPhone?: string;
  startDate: string;
  dueDate?: string;
  originalAmountUSD: number;
  originalAmountBS: number;
  interestRatePercent?: number;
  remainingAmountUSD: number;
  remainingAmountBS: number;
  status: 'activo' | 'liquidado' | 'vencido';
  exchangeRate: number;
  notes?: string;
  createdAt: string;
  payments: LoanPayment[];
}

// Commercial Document for fast mobile upload / charging
export interface DocumentItem {
  code?: string;
  name: string;
  quantity: number;
  costUSD?: number;
  priceUSD?: number;
  unit?: string;
}

export interface CommercialDocument {
  id: string;
  docNumber: string; // Ej: FAC-PROV-00129, NOTA-449
  docType: 'factura_proveedor' | 'nota_entrega_proveedor' | 'comprobante_pago' | 'documento_inventario' | 'otro';
  title: string;
  entityName: string; // Proveedor o Cliente
  entityDoc?: string; // RIF o C.I.
  date: string;
  totalUSD: number;
  totalBS: number;
  exchangeRate: number;
  paymentMethod?: string;
  paymentReference?: string;
  status: 'cargado' | 'procesado_a_inventario' | 'archivado';
  items?: DocumentItem[];
  fileUrl?: string; // Base64 preview o data URL
  fileName?: string;
  fileType?: string; // 'image/jpeg', 'application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', etc.
  notes?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  enabled: boolean;
  currency: 'USD' | 'BS';
  description?: string;
}

export interface TaxConfig {
  name: string;
  ratePercent: number;
  enabled: boolean;
}

export interface AppConfig {
  businessName: string;
  legalName?: string;
  rif: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  logoUrl?: string;
  showLogoOnReceipts?: boolean;
  showLogoOnInvoices?: boolean;
  receiptFooterMessage: string;
  ticketWidth: '80mm' | '58mm';
  defaultPrintFormat: 'ticket' | 'carta' | 'sin_imprimir';
  autoPrintReceipt?: boolean;
  exchangeRate: number;
  rateSource: 'manual' | 'bcv' | 'paralelo';
  rateLastUpdated: string;
  tax1: TaxConfig;
  tax2: TaxConfig;
  taxRatePercent?: number;
  applyTaxByDefault?: boolean;
  nextInvoiceNumber: number;
  nextQuoteNumber: number;
  nextDocNumber?: number;
  nextPurchaseNumber?: number;
  nextReturnNumber?: number;
  nextExpenseNumber?: number;
  nextIncomeNumber?: number;
  nextLoanNumber?: number;
  nextHoldNumber?: number;
  customCategories?: string[];
  currencySymbolUSD: string;
  currencySymbolBS: string;
  currencyMode: 'dual' | 'single';
  singleCurrencyCode?: string;
  singleCurrencySymbol?: string;
  singleCurrencyName?: string;
  paymentMethods: PaymentMethodConfig[];
}

export interface OnHoldTicket {
  id: string;
  code: string; // ESP-001
  createdAt: string;
  note?: string;
  customerId: string;
  customerName: string;
  items: CartItem[];
  discountUSD: number;
  applyTax1: boolean;
  applyTax2: boolean;
  totalUSD: number;
  totalBS: number;
  cashierName: string;
}

export interface Supplier {
  id: string;
  rif: string;
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  currentPayableUSD: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PurchaseItem {
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  unitCostUSD: number;
  previousCostUSD?: number;
  subtotalUSD: number;
  unit: string;
  updatePrice1USD?: number;
  updatePrice2USD?: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string; // COM-00001
  supplierInvoiceNumber?: string;
  supplierId: string;
  supplierName: string;
  supplierRif?: string;
  date: string;
  items: PurchaseItem[];
  subtotalUSD: number;
  taxUSD: number;
  totalUSD: number;
  totalBS: number;
  exchangeRate: number;
  paymentStatus: 'pagada' | 'credito_pendiente' | 'anulada';
  paidAmountUSD: number;
  dueAmountUSD: number;
  paymentMethod?: string;
  paymentReference?: string;
  expenseId?: string; // GAS- vinculado si se registró egreso automático
  notes?: string;
  cashierName: string;
  createdAt: string;
}

export interface SupplierPayment {
  id: string;
  supplierId: string;
  purchaseId?: string;
  date: string;
  amountUSD: number;
  amountBS: number;
  exchangeRate: number;
  paymentMethod: string;
  reference?: string;
  notes?: string;
  expenseId?: string;
  cashierName: string;
}
