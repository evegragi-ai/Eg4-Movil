import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import {
  AppConfig,
  CartItem,
  Cashier,
  CashShift,
  CommercialDocument,
  CreditPayment,
  Customer,
  DocumentItem,
  Expense,
  Loan,
  OnHoldTicket,
  OtherIncome,
  PaymentEntry,
  Product,
  Purchase,
  Quote,
  Sale,
  SaleItem,
  SaleReturn,
  StockLoss,
  Supplier,
  SupplierPayment,
} from '../types';
import {
  loadInitialData,
  loadInitialDataAsync,
  saveToStorage,
  exportFullBackup,
  importFullBackup,
  resetFactoryDatabase,
} from '../utils/storage';
import {
  StorageDiagnostics,
  requestPersistentStorageAndInspect,
} from '../utils/indexedDb';
import {
  applyStockDeltaWithCombos,
  calcWeightedAverageCost,
  getEffectiveProductCost,
  roundStock,
} from '../utils/inventoryHelpers';
import {
  formatBS,
  formatUSD,
  padNumber,
  playScanBeep,
  playSuccessChime,
  toBs,
} from '../utils/formatters';
import {
  exportInventoryToExcel,
  importInventoryFromExcel,
  downloadInventoryTemplate,
  ExcelImportResult,
} from '../utils/excel';

export type AppTab =
  | 'pos'
  | 'inventory'
  | 'purchases'
  | 'customers'
  | 'quotes'
  | 'cash_shifts'
  | 'reports'
  | 'finances'
  | 'executive_reports'
  | 'settings'
  | 'manual';

interface CartTotals {
  subtotalUSD: number;
  subtotalBS: number;
  tax1USD: number;
  tax1BS: number;
  tax1Name: string;
  tax1Percent: number;
  tax1Active: boolean;
  tax2USD: number;
  tax2BS: number;
  tax2Name: string;
  tax2Percent: number;
  tax2Active: boolean;
  totalTaxUSD: number;
  totalTaxBS: number;
  totalUSD: number;
  totalBS: number;
  itemCount: number;
}

interface AppContextType {
  isStorageReady: boolean;
  storageDiagnostics: StorageDiagnostics;
  config: AppConfig;
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  creditPayments: CreditPayment[];
  quotes: Quote[];
  cashiers: Cashier[];
  currentCashier: Cashier;
  shifts: CashShift[];
  currentShift: CashShift | null;
  documents: CommercialDocument[];
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  isMobileSimulator: boolean;
  setIsMobileSimulator: React.Dispatch<React.SetStateAction<boolean>>;
  screenOrientation: 'landscape' | 'portrait';
  setScreenOrientation: (val: 'landscape' | 'portrait') => void;
  toggleScreenOrientation: () => void;
  isLandscape: boolean;
  cart: CartItem[];
  selectedCustomer: Customer;
  lastCompletedSale: Sale | null;
  printPreviewSale: { sale: Sale; format?: 'ticket' | 'carta' } | null;
  setPrintPreviewSale: (val: { sale: Sale; format?: 'ticket' | 'carta' } | null) => void;
  printPreviewQuote: { quote: Quote; format?: 'ticket' | 'carta' } | null;
  setPrintPreviewQuote: (val: { quote: Quote; format?: 'ticket' | 'carta' } | null) => void;
  updateExchangeRate: (newRate: number, source?: 'manual' | 'bcv' | 'paralelo') => void;
  updateConfig: (updates: Partial<AppConfig>) => void;
  switchCashier: (cashierId: string) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  updateCartItemPrice: (productId: string, newPriceUSD: number) => void;
  updateCartItemPriceType: (productId: string, priceType: 'price1' | 'price2') => void;
  updateCartItemDiscount: (productId: string, discountPercent: number) => void;
  clearCart: () => void;
  // On-hold tickets
  onHoldTickets: OnHoldTicket[];
  holdCurrentCart: (note?: string) => OnHoldTicket | null;
  resumeHeldTicket: (ticketId: string) => void;
  deleteHeldTicket: (ticketId: string) => void;
  clearHeldTickets: () => void;
  applyTax1: boolean;
  setApplyTax1: (val: boolean) => void;
  applyTax2: boolean;
  setApplyTax2: (val: boolean) => void;
  setTaxMode: (mode: 'none' | 'tax1' | 'tax2' | 'both') => void;
  cartTotals: CartTotals;
  setSelectedCustomer: (customer: Customer) => void;
  addCustomer: (data: Omit<Customer, 'id' | 'currentDebtUSD' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  registerCreditPayment: (customerId: string, amountUSD: number, method: string, reference?: string, notes?: string) => void;
  reconcileCreditSalesAndDebts: () => void;
  addProduct: (data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, quantityDelta: number, reason?: string) => void;
  completeSale: (options: {
    payments: PaymentEntry[];
    isCredit: boolean;
    docType?: 'ticket' | 'factura' | 'nota_entrega' | 'sin_imprimir';
    discountUSD?: number;
    notes?: string;
  }) => Sale;
  voidSale: (saleId: string) => void;
  addQuote: (options: {
    customer: Customer;
    items: CartItem[];
    validDays?: number;
    notes?: string;
  }) => Quote;
  convertQuoteToSale: (quoteId: string) => void;
  deleteQuote: (quoteId: string) => void;
  openNewShift: (initialUSD: number, initialBS: number) => CashShift;
  closeCurrentShift: (countedUSD: number, countedBS: number, notes?: string) => void;
  addCashier: (data: Omit<Cashier, 'id' | 'createdAt'>) => Cashier;
  updateCashier: (id: string, updates: Partial<Cashier>) => void;
  deleteCashier: (id: string) => boolean;
  handleExportBackup: () => void;
  handleImportBackup: (file: File) => Promise<boolean>;
  handleExportInventoryExcel: () => void;
  handleImportInventoryExcel: (file: File, mode?: 'merge' | 'replace') => Promise<ExcelImportResult>;
  handleDownloadInventoryTemplate: () => void;
  resetAllData: () => Promise<void>;
  // Documents Management
  addDocument: (data: Omit<CommercialDocument, 'id' | 'createdAt'>) => CommercialDocument;
  updateDocument: (id: string, updates: Partial<CommercialDocument>) => void;
  deleteDocument: (id: string) => void;
  processDocumentToInventory: (docId: string) => Promise<{ success: boolean; itemsUpdated: number; message: string }>;
  // Suppliers & Purchases
  suppliers: Supplier[];
  purchases: Purchase[];
  supplierPayments: SupplierPayment[];
  addSupplier: (data: Omit<Supplier, 'id' | 'currentPayableUSD' | 'createdAt'>) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => boolean;
  addPurchase: (options: {
    supplierId: string;
    supplierInvoiceNumber?: string;
    date?: string;
    items: Array<{
      productId: string;
      quantity: number;
      unitCostUSD: number;
      updatePrice1USD?: number;
      updatePrice2USD?: number;
    }>;
    taxUSD?: number;
    paymentStatus: 'pagada' | 'credito_pendiente';
    paidAmountUSD?: number;
    paymentMethod?: string;
    paymentReference?: string;
    registerExpense?: boolean;
    notes?: string;
  }) => Purchase | null;
  voidPurchase: (purchaseId: string) => void;
  registerSupplierPayment: (options: {
    supplierId: string;
    amountUSD: number;
    paymentMethod: string;
    reference?: string;
    notes?: string;
    registerExpense?: boolean;
  }) => void;
  // Losses, returns, expenses, loans
  stockLosses: StockLoss[];
  addStockLoss: (data: Omit<StockLoss, 'id' | 'date' | 'cashierName'>) => StockLoss;
  deleteStockLoss: (id: string) => void;
  saleReturns: SaleReturn[];
  addSaleReturn: (data: Omit<SaleReturn, 'id' | 'returnNumber' | 'date' | 'cashierName'>) => SaleReturn;
  deleteSaleReturn: (id: string) => void;
  expenses: Expense[];
  addExpense: (data: Omit<Expense, 'id' | 'expenseNumber' | 'createdAt' | 'cashierName'>) => Expense;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  otherIncomes: OtherIncome[];
  addOtherIncome: (data: Omit<OtherIncome, 'id' | 'incomeNumber' | 'createdAt' | 'cashierName'>) => OtherIncome;
  updateOtherIncome: (id: string, updates: Partial<OtherIncome>) => void;
  deleteOtherIncome: (id: string) => void;
  loans: Loan[];
  addLoan: (data: Omit<Loan, 'id' | 'loanNumber' | 'remainingAmountUSD' | 'remainingAmountBS' | 'status' | 'payments' | 'createdAt'>) => Loan;
  updateLoan: (id: string, updates: Partial<Loan>) => void;
  deleteLoan: (id: string) => void;
  addLoanPayment: (loanId: string, payment: {
    amountUSD: number;
    amountBS: number;
    exchangeRate?: number;
    paymentMethod: string;
    reference?: string;
    notes?: string;
  }) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState(() => loadInitialData());
  const [isStorageReady, setIsStorageReady] = useState<boolean>(false);
  const [storageDiagnostics, setStorageDiagnostics] = useState<StorageDiagnostics>({
    engine: 'IndexedDB',
    persisted: false,
  });
  const [activeTab, setActiveTab] = useState<AppTab>('pos');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastCompletedSale, setLastCompletedSale] = useState<Sale | null>(null);
  const [printPreviewSale, setPrintPreviewSale] = useState<{ sale: Sale; format?: 'ticket' | 'carta' } | null>(null);
  const [printPreviewQuote, setPrintPreviewQuote] = useState<{ quote: Quote; format?: 'ticket' | 'carta' } | null>(null);
  const [isMobileSimulator, setIsMobileSimulator] = useState<boolean>(false);
  
  // Track window dimensions
  const [windowDimensions, setWindowDimensions] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 800,
    height: typeof window !== 'undefined' ? window.innerHeight : 600,
  }));

  useEffect(() => {
    const handleResize = () => {
      setWindowDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const [screenOrientation, setScreenOrientation] = useState<'landscape' | 'portrait'>(() => {
    try {
      const saved = localStorage.getItem('eg4_screen_orientation');
      if (saved === 'portrait' || saved === 'landscape') return saved;
    } catch {}
    // Auto-detect: if physical screen is taller than wide, start in portrait!
    if (typeof window !== 'undefined' && window.innerWidth < window.innerHeight) {
      return 'portrait';
    }
    return 'landscape';
  });

  const toggleScreenOrientation = () => {
    setScreenOrientation((prev) => {
      const next = prev === 'landscape' ? 'portrait' : 'landscape';
      try {
        localStorage.setItem('eg4_screen_orientation', next);
      } catch {}
      return next;
    });
  };

  // True landscape is active when:
  // 1. In simulator mode on desktop: user chose 'landscape'
  // 2. On a real device: width must be at least 560px AND (user chose landscape OR physical aspect ratio is landscape)
  const isLandscape = isMobileSimulator
    ? screenOrientation === 'landscape'
    : windowDimensions.width >= 560 && (screenOrientation === 'landscape' || windowDimensions.width > windowDimensions.height);

  const defaultCustomer = useMemo(() => {
    return data.customers.find((c) => c.isGeneric) || data.customers[0];
  }, [data.customers]);

  const [selectedCustomerState, setSelectedCustomer] = useState<Customer>(defaultCustomer);
  const selectedCustomer = useMemo(
    () => data.customers.find((c) => c.id === selectedCustomerState?.id) || defaultCustomer,
    [data.customers, selectedCustomerState, defaultCustomer]
  );
  const [applyTax1, setApplyTax1] = useState<boolean>(() => data.config.tax1?.enabled ?? false);
  const [applyTax2, setApplyTax2] = useState<boolean>(() => data.config.tax2?.enabled ?? false);

  const setTaxMode = (mode: 'none' | 'tax1' | 'tax2' | 'both') => {
    if (mode === 'none') {
      setApplyTax1(false);
      setApplyTax2(false);
    } else if (mode === 'tax1') {
      setApplyTax1(true);
      setApplyTax2(false);
    } else if (mode === 'tax2') {
      setApplyTax1(false);
      setApplyTax2(true);
    } else if (mode === 'both') {
      setApplyTax1(true);
      setApplyTax2(true);
    }
  };

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const [{ data: loaded, engine }, diag] = await Promise.all([
          loadInitialDataAsync(),
          requestPersistentStorageAndInspect(),
        ]);
        if (!active) return;
        setData(loaded);
        setApplyTax1(loaded.config.tax1?.enabled ?? false);
        setApplyTax2(loaded.config.tax2?.enabled ?? false);
        const nextCustomer = loaded.customers.find((c) => c.isGeneric) || loaded.customers[0];
        if (nextCustomer) setSelectedCustomer(nextCustomer);
        setStorageDiagnostics({ ...diag, engine });
      } catch (err) {
        console.warn('Error durante hidratación IndexedDB:', err);
      } finally {
        if (active) setIsStorageReady(true);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCustomer) {
      setSelectedCustomer(defaultCustomer);
    }
  }, [defaultCustomer, selectedCustomer]);

  const currentCashier = useMemo(() => {
    return data.cashiers.find((c) => c.id === data.currentCashierId) || data.cashiers[0];
  }, [data.cashiers, data.currentCashierId]);

  const currentShift = useMemo(() => {
    return data.shifts.find((s) => s.id === data.currentShiftId && s.status === 'abierta') || null;
  }, [data.shifts, data.currentShiftId]);

  const updateExchangeRate = (newRate: number, source: 'manual' | 'bcv' | 'paralelo' = 'manual') => {
    if (newRate <= 0) return;
    const updatedConfig: AppConfig = {
      ...data.config,
      exchangeRate: newRate,
      rateSource: source,
      rateLastUpdated: new Date().toISOString(),
    };
    const nextData = { ...data, config: updatedConfig };
    setData(nextData);
    saveToStorage({ config: updatedConfig });
  };

  const updateConfig = (updates: Partial<AppConfig>) => {
    const updatedConfig = { ...data.config, ...updates };
    const nextData = { ...data, config: updatedConfig };
    setData(nextData);
    saveToStorage({ config: updatedConfig });
  };

  const switchCashier = (cashierId: string) => {
    const nextData = { ...data, currentCashierId: cashierId };
    setData(nextData);
    saveToStorage({ currentCashierId: cashierId });
  };

  const addToCart = (product: Product, quantity = 1) => {
    playScanBeep();
    const safeQty = roundStock(quantity);
    if (safeQty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: roundStock(item.quantity + safeQty) }
            : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity: safeQty,
          priceUSD: product.priceUSD,
          selectedPriceType: 'price1',
          discountPercent: 0,
        },
      ];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    const safeQty = roundStock(quantity);
    if (safeQty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: safeQty } : item
      )
    );
  };

  const updateCartItemPrice = (productId: string, newPriceUSD: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, priceUSD: Math.max(0, newPriceUSD) } : item
      )
    );
  };

  const updateCartItemPriceType = (productId: string, priceType: 'price1' | 'price2') => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const nextPrice =
          priceType === 'price2' && item.product.price2USD && item.product.price2USD > 0
            ? item.product.price2USD
            : item.product.priceUSD;
        return { ...item, selectedPriceType: priceType, priceUSD: nextPrice };
      })
    );
  };

  const updateCartItemDiscount = (productId: string, discountPercent: number) => {
    const clamped = Math.min(100, Math.max(0, Number(discountPercent) || 0));
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, discountPercent: clamped } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(defaultCustomer);
  };

  const cartTotals: CartTotals = useMemo(() => {
    const subtotalUSD = cart.reduce((acc, item) => {
      const disc = Math.min(100, Math.max(0, item.discountPercent || 0));
      const unitNet = item.priceUSD * (1 - disc / 100);
      return acc + item.quantity * unitNet;
    }, 0);
    const rate = data.config.exchangeRate;

    const tax1Name = data.config.tax1?.name || 'IVA';
    const tax1Percent = data.config.tax1?.ratePercent ?? 16;
    const tax1USD = applyTax1 ? Number(((tax1Percent / 100) * subtotalUSD).toFixed(2)) : 0;
    const tax1BS = toBs(tax1USD, rate);

    const tax2Name = data.config.tax2?.name || 'IGTF';
    const tax2Percent = data.config.tax2?.ratePercent ?? 3;
    const tax2USD = applyTax2 ? Number(((tax2Percent / 100) * subtotalUSD).toFixed(2)) : 0;
    const tax2BS = toBs(tax2USD, rate);

    const totalTaxUSD = Number((tax1USD + tax2USD).toFixed(2));
    const totalTaxBS = toBs(totalTaxUSD, rate);

    const totalUSD = Number((subtotalUSD + totalTaxUSD).toFixed(2));
    const totalBS = toBs(totalUSD, rate);

    return {
      subtotalUSD: Number(subtotalUSD.toFixed(2)),
      subtotalBS: toBs(subtotalUSD, rate),
      tax1USD,
      tax1BS,
      tax1Name,
      tax1Percent,
      tax1Active: applyTax1,
      tax2USD,
      tax2BS,
      tax2Name,
      tax2Percent,
      tax2Active: applyTax2,
      totalTaxUSD,
      totalTaxBS,
      totalUSD,
      totalBS,
      itemCount: cart.reduce((acc, item) => acc + item.quantity, 0),
    };
  }, [cart, applyTax1, applyTax2, data.config.tax1, data.config.tax2, data.config.exchangeRate]);

  // On-hold / parked tickets (ESP-XXX)
  const holdCurrentCart = (note?: string): OnHoldTicket | null => {
    if (cart.length === 0) return null;
    const nextHoldNum = data.config.nextHoldNumber || (data.onHoldTickets || []).length + 1;
    const ticket: OnHoldTicket = {
      id: `hold-${Date.now()}`,
      code: `ESP-${padNumber(nextHoldNum, 3)}`,
      createdAt: new Date().toISOString(),
      note: note?.trim() || undefined,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      items: cart,
      discountUSD: 0,
      applyTax1,
      applyTax2,
      totalUSD: cartTotals.totalUSD,
      totalBS: cartTotals.totalBS,
      cashierName: currentCashier.name,
    };
    const nextTickets = [ticket, ...(data.onHoldTickets || [])];
    const nextConfig: AppConfig = { ...data.config, nextHoldNumber: nextHoldNum + 1 };
    setData((prev) => ({ ...prev, onHoldTickets: nextTickets, config: nextConfig }));
    saveToStorage({ onHoldTickets: nextTickets, config: nextConfig });
    clearCart();
    playSuccessChime();
    return ticket;
  };

  const resumeHeldTicket = (ticketId: string) => {
    const ticket = (data.onHoldTickets || []).find((t) => t.id === ticketId);
    if (!ticket) return;
    // Refresh live product references and customer record
    const refreshedItems: CartItem[] = ticket.items.map((item) => {
      const liveProd = data.products.find((p) => p.id === item.product.id);
      return liveProd ? { ...item, product: liveProd } : item;
    });
    const liveCustomer = data.customers.find((c) => c.id === ticket.customerId) || defaultCustomer;
    setSelectedCustomer(liveCustomer);
    setApplyTax1(ticket.applyTax1);
    setApplyTax2(ticket.applyTax2);
    setCart(refreshedItems);
    const nextTickets = (data.onHoldTickets || []).filter((t) => t.id !== ticketId);
    setData((prev) => ({ ...prev, onHoldTickets: nextTickets }));
    saveToStorage({ onHoldTickets: nextTickets });
    setActiveTab('pos');
    playScanBeep();
  };

  const deleteHeldTicket = (ticketId: string) => {
    const nextTickets = (data.onHoldTickets || []).filter((t) => t.id !== ticketId);
    setData((prev) => ({ ...prev, onHoldTickets: nextTickets }));
    saveToStorage({ onHoldTickets: nextTickets });
  };

  const clearHeldTickets = () => {
    setData((prev) => ({ ...prev, onHoldTickets: [] }));
    saveToStorage({ onHoldTickets: [] });
  };

  // Customer Management
  const addCustomer = (customerData: Omit<Customer, 'id' | 'currentDebtUSD' | 'createdAt'>) => {
    const newCustomer: Customer = {
      ...customerData,
      id: `cust-${Date.now()}`,
      currentDebtUSD: 0,
      createdAt: new Date().toISOString(),
    };
    const updated = [...data.customers, newCustomer];
    setData((prev) => ({ ...prev, customers: updated }));
    saveToStorage({ customers: updated });
    return newCustomer;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    const updated = data.customers.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setData((prev) => ({ ...prev, customers: updated }));
    saveToStorage({ customers: updated });
    if (selectedCustomer.id === id) {
      setSelectedCustomer((prev) => ({ ...prev, ...updates }));
    }
  };

  const registerCreditPayment = (
    customerId: string,
    amountUSD: number,
    method: string,
    reference?: string,
    notes?: string
  ) => {
    const safeAmount = Math.max(0, Number(amountUSD.toFixed(2)));
    if (safeAmount <= 0) return;

    const rate = data.config.exchangeRate;
    const amountBS = toBs(safeAmount, rate);
    let remainingToApply = safeAmount;
    let firstAppliedSaleId = '';

    // Apply FIFO to oldest pending credit sales
    const oldestPendingIds = data.sales
      .filter((s) => s.customerId === customerId && s.status === 'credito_pendiente' && s.dueAmountUSD > 0.009)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((s) => s.id);

    const saleApplications = new Map<string, number>();
    for (const sid of oldestPendingIds) {
      if (remainingToApply <= 0.009) break;
      const sale = data.sales.find((s) => s.id === sid);
      if (!sale) continue;
      const apply = Math.min(sale.dueAmountUSD, remainingToApply);
      if (apply > 0) {
        if (!firstAppliedSaleId) firstAppliedSaleId = sid;
        saleApplications.set(sid, Number(apply.toFixed(2)));
        remainingToApply = Number((remainingToApply - apply).toFixed(2));
      }
    }

    const updatedSales = data.sales.map((s) => {
      const applied = saleApplications.get(s.id);
      if (!applied) return s;
      const nextPaid = Number((s.paidAmountUSD + applied).toFixed(2));
      const nextDue = Math.max(0, Number((s.dueAmountUSD - applied).toFixed(2)));
      return {
        ...s,
        paidAmountUSD: nextPaid,
        dueAmountUSD: nextDue,
        status: nextDue <= 0.009 ? ('completada' as const) : ('credito_pendiente' as const),
      };
    });

    const newPayment: CreditPayment = {
      id: `cp-${Date.now()}`,
      saleId: firstAppliedSaleId,
      customerId,
      date: new Date().toISOString(),
      amountUSD: safeAmount,
      amountBS,
      exchangeRate: rate,
      paymentMethod: method,
      reference,
      cashierName: currentCashier.name,
      notes,
    };

    const updatedCustomers = data.customers.map((c) => {
      if (c.id === customerId) {
        if (c.isGeneric) return { ...c, currentDebtUSD: 0 };
        return {
          ...c,
          currentDebtUSD: Math.max(0, Number((c.currentDebtUSD - safeAmount).toFixed(2))),
        };
      }
      return c;
    });

    const updatedPayments = [newPayment, ...data.creditPayments];
    setData((prev) => ({
      ...prev,
      sales: updatedSales,
      customers: updatedCustomers,
      creditPayments: updatedPayments,
    }));
    saveToStorage({
      sales: updatedSales,
      customers: updatedCustomers,
      creditPayments: updatedPayments,
    });
    playSuccessChime();
  };

  const reconcileCreditSalesAndDebts = () => {
    const updatedCustomers = data.customers.map((c) => {
      if (c.isGeneric) return { ...c, currentDebtUSD: 0 };
      const pendingSum = data.sales
        .filter((s) => s.customerId === c.id && s.status === 'credito_pendiente')
        .reduce((acc, s) => acc + Math.max(0, s.dueAmountUSD || 0), 0);
      return {
        ...c,
        currentDebtUSD: Number(pendingSum.toFixed(2)),
      };
    });
    setData((prev) => ({ ...prev, customers: updatedCustomers }));
    saveToStorage({ customers: updatedCustomers });
  };

  // Product Inventory
  const addProduct = (prodData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newProd: Product = {
      ...prodData,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newProd, ...data.products];
    setData((prev) => ({ ...prev, products: updated }));
    saveToStorage({ products: updated });
    return newProd;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    const updated = data.products.map((p) =>
      p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
    );
    setData((prev) => ({ ...prev, products: updated }));
    saveToStorage({ products: updated });
  };

  const deleteProduct = (id: string) => {
    const updated = data.products.filter((p) => p.id !== id);
    setData((prev) => ({ ...prev, products: updated }));
    saveToStorage({ products: updated });
  };

  const adjustStock = (productId: string, quantityDelta: number, _reason?: string) => {
    const updated = data.products.map((p) => {
      if (p.id === productId) {
        const nextStock = roundStock(p.stock + quantityDelta);
        return { ...p, stock: nextStock, updatedAt: new Date().toISOString() };
      }
      return p;
    });
    setData((prev) => ({ ...prev, products: updated }));
    saveToStorage({ products: updated });
  };

  // Document Management
  const addDocument = (docData: Omit<CommercialDocument, 'id' | 'createdAt'>): CommercialDocument => {
    const newDoc: CommercialDocument = {
      ...docData,
      id: `doc-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextDocs = [newDoc, ...data.documents];
    const nextConfig = {
      ...data.config,
      nextDocNumber: (data.config.nextDocNumber || 101) + 1,
    };
    setData((prev) => ({ ...prev, documents: nextDocs, config: nextConfig }));
    saveToStorage({ documents: nextDocs, config: nextConfig });
    playSuccessChime();
    return newDoc;
  };

  const updateDocument = (id: string, updates: Partial<CommercialDocument>) => {
    const updated = data.documents.map((d) => (d.id === id ? { ...d, ...updates } : d));
    setData((prev) => ({ ...prev, documents: updated }));
    saveToStorage({ documents: updated });
  };

  const deleteDocument = (id: string) => {
    const updated = data.documents.filter((d) => d.id !== id);
    setData((prev) => ({ ...prev, documents: updated }));
    saveToStorage({ documents: updated });
  };

  const processDocumentToInventory = async (
    docId: string
  ): Promise<{ success: boolean; itemsUpdated: number; message: string }> => {
    const doc = data.documents.find((d) => d.id === docId);
    if (!doc || !doc.items || doc.items.length === 0) {
      return { success: false, itemsUpdated: 0, message: 'El documento no tiene ítems para ingresar a inventario.' };
    }

    const workingList = [...data.products];
    let itemsUpdated = 0;
    const now = new Date().toISOString();

    doc.items.forEach((item) => {
      const matchIndex = workingList.findIndex(
        (p) =>
          (item.code && p.code.toLowerCase() === item.code.toLowerCase()) ||
          p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
      );

      if (matchIndex >= 0) {
        const cur = workingList[matchIndex];
        workingList[matchIndex] = {
          ...cur,
          stock: roundStock(cur.stock + item.quantity),
          costUSD: item.costUSD && item.costUSD > 0 ? item.costUSD : cur.costUSD,
          priceUSD: item.priceUSD && item.priceUSD > 0 ? item.priceUSD : cur.priceUSD,
          updatedAt: now,
        };
        itemsUpdated++;
      } else {
        // Create new item
        const newProduct: Product = {
          id: `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          code: item.code || `PROV-${Math.floor(1000 + Math.random() * 9000)}`,
          name: item.name,
          category: 'Víveres',
          costUSD: item.costUSD || 0,
          priceUSD: item.priceUSD || (item.costUSD ? Number((item.costUSD * 1.3).toFixed(2)) : 1.0),
          stock: item.quantity,
          minStock: 5,
          unit: item.unit || 'Und',
          createdAt: now,
          updatedAt: now,
        };
        workingList.push(newProduct);
        itemsUpdated++;
      }
    });

    const updatedDocs = data.documents.map((d) =>
      d.id === docId ? { ...d, status: 'procesado_a_inventario' as const } : d
    );

    setData((prev) => ({
      ...prev,
      products: workingList,
      documents: updatedDocs,
    }));
    saveToStorage({ products: workingList, documents: updatedDocs });
    playSuccessChime();

    return {
      success: true,
      itemsUpdated,
      message: `Se actualizaron e ingresaron existencias de ${itemsUpdated} productos con éxito desde el documento ${doc.docNumber}.`,
    };
  };

  // Complete Sale
  const completeSale = (options: {
    payments: PaymentEntry[];
    isCredit: boolean;
    docType?: 'ticket' | 'factura' | 'nota_entrega' | 'sin_imprimir';
    discountUSD?: number;
    notes?: string;
  }) => {
    const discount = options.discountUSD || 0;
    const finalTotalUSD = Math.max(0, Number((cartTotals.totalUSD - discount).toFixed(2)));
    const finalTotalBS = toBs(finalTotalUSD, data.config.exchangeRate);

    // Exclude virtual 'credito' entries when computing real money paid
    const realMoneyPayments = options.payments.filter((p) => p.method !== 'credito');
    const realMoneyPaidUSD = Number(
      realMoneyPayments.reduce((acc, p) => acc + p.amountUSD, 0).toFixed(2)
    );

    const canUseCredit = !selectedCustomer.isGeneric;
    const isActuallyCredit =
      canUseCredit && (options.isCredit || realMoneyPaidUSD < finalTotalUSD - 0.009);
    const dueUSD = isActuallyCredit
      ? Math.max(0, Number((finalTotalUSD - realMoneyPaidUSD).toFixed(2)))
      : 0;

    const nextNum = data.config.nextInvoiceNumber;
    const invoiceNumber = `FAC-${padNumber(nextNum, 6)}`;

    const saleItems: SaleItem[] = cart.map((item) => {
      const disc = Math.min(100, Math.max(0, item.discountPercent || 0));
      const netPrice = Number((item.priceUSD * (1 - disc / 100)).toFixed(4));
      return {
        productId: item.product.id,
        code: item.product.code,
        name: item.product.name,
        quantity: roundStock(item.quantity),
        priceUSD: Number(netPrice.toFixed(2)),
        costUSD: getEffectiveProductCost(item.product, data.products),
        subtotalUSD: Number((item.quantity * netPrice).toFixed(2)),
        unit: item.product.unit,
        isComposite: item.product.isComposite,
        components: item.product.components,
      };
    });

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      invoiceNumber,
      date: new Date().toISOString(),
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      customerDoc: `${selectedCustomer.docType}-${selectedCustomer.docNumber}`,
      customerPhone: selectedCustomer.phone,
      customerAddress: selectedCustomer.address,
      cashierId: currentCashier.id,
      cashierName: currentCashier.name,
      shiftId: currentShift?.id,
      items: saleItems,
      subtotalUSD: cartTotals.subtotalUSD,
      taxUSD: cartTotals.totalTaxUSD,
      tax1Name: cartTotals.tax1Name,
      tax1Percent: cartTotals.tax1Percent,
      tax1USD: cartTotals.tax1USD,
      tax2Name: cartTotals.tax2Name,
      tax2Percent: cartTotals.tax2Percent,
      tax2USD: cartTotals.tax2USD,
      discountUSD: discount,
      totalUSD: finalTotalUSD,
      totalBS: finalTotalBS,
      exchangeRate: data.config.exchangeRate,
      payments: options.payments,
      isCredit: isActuallyCredit,
      paidAmountUSD: realMoneyPaidUSD,
      dueAmountUSD: dueUSD,
      status: isActuallyCredit && dueUSD > 0.009 ? 'credito_pendiente' : 'completada',
      notes: options.notes,
      docType: options.docType || (data.config.defaultPrintFormat === 'carta' ? 'factura' : 'ticket'),
    };

    // Deduct stock (including composite combo ingredients accumulated cleanly)
    const updatedProducts = applyStockDeltaWithCombos(data.products, saleItems, -1);

    // Update customer debt if credit and NOT generic
    let updatedCustomers = data.customers;
    if (isActuallyCredit && dueUSD > 0 && !selectedCustomer.isGeneric) {
      updatedCustomers = data.customers.map((c) =>
        c.id === selectedCustomer.id
          ? { ...c, currentDebtUSD: Number((c.currentDebtUSD + dueUSD).toFixed(2)) }
          : c
      );
    }

    // Update active shift expected totals (real money payments net of cash change)
    let updatedShifts = data.shifts;
    if (currentShift) {
      const saleRate = data.config.exchangeRate;
      const cashDeltaUSD = { efectivo: 0, zelle: 0 };
      const cashDeltaBS = { efectivo: 0, pagoMovil: 0, puntoVenta: 0, biopago: 0 };
      realMoneyPayments.forEach((p) => {
        if (p.method === 'efectivo_usd') cashDeltaUSD.efectivo += p.amountUSD;
        if (p.method === 'zelle') cashDeltaUSD.zelle += p.amountUSD;
        if (p.method === 'efectivo_bs') cashDeltaBS.efectivo += p.amountBS;
        if (p.method === 'pago_movil') cashDeltaBS.pagoMovil += p.amountBS;
        if (p.method === 'punto_venta') cashDeltaBS.puntoVenta += p.amountBS;
        if (p.method === 'biopago') cashDeltaBS.biopago += p.amountBS;
      });
      // Deduct overpayment/change from cash methods so expected cash matches physical drawer
      let changeUSD = Math.max(0, Number((realMoneyPaidUSD - finalTotalUSD).toFixed(2)));
      if (changeUSD > 0.009) {
        const deductUSD = Math.min(cashDeltaUSD.efectivo, changeUSD);
        cashDeltaUSD.efectivo = Math.max(0, Number((cashDeltaUSD.efectivo - deductUSD).toFixed(2)));
        changeUSD = Number((changeUSD - deductUSD).toFixed(2));
        if (changeUSD > 0.009 && cashDeltaBS.efectivo > 0) {
          const changeBS = toBs(changeUSD, saleRate);
          cashDeltaBS.efectivo = Math.max(0, Number((cashDeltaBS.efectivo - changeBS).toFixed(2)));
        }
      }
      updatedShifts = data.shifts.map((s) => {
        if (s.id === currentShift.id) {
          return {
            ...s,
            expectedUSD: {
              efectivo: Number((s.expectedUSD.efectivo + cashDeltaUSD.efectivo).toFixed(2)),
              zelle: Number((s.expectedUSD.zelle + cashDeltaUSD.zelle).toFixed(2)),
            },
            expectedBS: {
              efectivo: Number((s.expectedBS.efectivo + cashDeltaBS.efectivo).toFixed(2)),
              pagoMovil: Number((s.expectedBS.pagoMovil + cashDeltaBS.pagoMovil).toFixed(2)),
              puntoVenta: Number((s.expectedBS.puntoVenta + cashDeltaBS.puntoVenta).toFixed(2)),
              biopago: Number((s.expectedBS.biopago + cashDeltaBS.biopago).toFixed(2)),
            },
            salesCount: (s.salesCount || 0) + 1,
          };
        }
        return s;
      });
    }

    const updatedConfig: AppConfig = {
      ...data.config,
      nextInvoiceNumber: data.config.nextInvoiceNumber + 1,
    };

    const nextSales = [newSale, ...data.sales];
    const nextState = {
      ...data,
      config: updatedConfig,
      products: updatedProducts,
      customers: updatedCustomers,
      sales: nextSales,
      shifts: updatedShifts,
    };

    setData(nextState);
    saveToStorage(nextState);
    playSuccessChime();
    setLastCompletedSale(newSale);
    clearCart();

    return newSale;
  };

  const voidSale = (saleId: string) => {
    const sale = data.sales.find((s) => s.id === saleId);
    if (!sale || sale.status === 'anulada') return;

    // Restore stock (including combo ingredients)
    const updatedProducts = applyStockDeltaWithCombos(data.products, sale.items, 1);

    // Deduct debt if it was credit (never touch generic customer)
    let updatedCustomers = data.customers;
    if (sale.isCredit && sale.dueAmountUSD > 0) {
      updatedCustomers = data.customers.map((c) =>
        c.id === sale.customerId && !c.isGeneric
          ? { ...c, currentDebtUSD: Math.max(0, Number((c.currentDebtUSD - sale.dueAmountUSD).toFixed(2))) }
          : c
      );
    }

    // Reverse shift expected totals & salesCount (matching net-of-change logic)
    let updatedShifts = data.shifts;
    if (sale.shiftId) {
      const cashDeltaUSD = { efectivo: 0, zelle: 0 };
      const cashDeltaBS = { efectivo: 0, pagoMovil: 0, puntoVenta: 0, biopago: 0 };
      const realPayments = sale.payments.filter((p) => p.method !== 'credito');
      const paidUSD = Number(realPayments.reduce((acc, p) => acc + p.amountUSD, 0).toFixed(2));
      realPayments.forEach((p) => {
        if (p.method === 'efectivo_usd') cashDeltaUSD.efectivo += p.amountUSD;
        if (p.method === 'zelle') cashDeltaUSD.zelle += p.amountUSD;
        if (p.method === 'efectivo_bs') cashDeltaBS.efectivo += p.amountBS;
        if (p.method === 'pago_movil') cashDeltaBS.pagoMovil += p.amountBS;
        if (p.method === 'punto_venta') cashDeltaBS.puntoVenta += p.amountBS;
        if (p.method === 'biopago') cashDeltaBS.biopago += p.amountBS;
      });
      let changeUSD = Math.max(0, Number((paidUSD - sale.totalUSD).toFixed(2)));
      if (changeUSD > 0.009) {
        const deductUSD = Math.min(cashDeltaUSD.efectivo, changeUSD);
        cashDeltaUSD.efectivo = Math.max(0, Number((cashDeltaUSD.efectivo - deductUSD).toFixed(2)));
        changeUSD = Number((changeUSD - deductUSD).toFixed(2));
        if (changeUSD > 0.009 && cashDeltaBS.efectivo > 0) {
          cashDeltaBS.efectivo = Math.max(0, Number((cashDeltaBS.efectivo - toBs(changeUSD, sale.exchangeRate)).toFixed(2)));
        }
      }
      updatedShifts = data.shifts.map((s) => {
        if (s.id !== sale.shiftId) return s;
        return {
          ...s,
          expectedUSD: {
            efectivo: Math.max(0, Number((s.expectedUSD.efectivo - cashDeltaUSD.efectivo).toFixed(2))),
            zelle: Math.max(0, Number((s.expectedUSD.zelle - cashDeltaUSD.zelle).toFixed(2))),
          },
          expectedBS: {
            efectivo: Math.max(0, Number((s.expectedBS.efectivo - cashDeltaBS.efectivo).toFixed(2))),
            pagoMovil: Math.max(0, Number((s.expectedBS.pagoMovil - cashDeltaBS.pagoMovil).toFixed(2))),
            puntoVenta: Math.max(0, Number((s.expectedBS.puntoVenta - cashDeltaBS.puntoVenta).toFixed(2))),
            biopago: Math.max(0, Number((s.expectedBS.biopago - cashDeltaBS.biopago).toFixed(2))),
          },
          salesCount: Math.max(0, (s.salesCount || 1) - 1),
        };
      });
    }

    const updatedSales = data.sales.map((s) => (s.id === saleId ? { ...s, status: 'anulada' as const } : s));

    const nextState = {
      ...data,
      products: updatedProducts,
      customers: updatedCustomers,
      sales: updatedSales,
      shifts: updatedShifts,
    };
    setData(nextState);
    saveToStorage(nextState);
  };

  // Quotes
  const addQuote = (options: { customer: Customer; items: CartItem[]; validDays?: number; notes?: string }) => {
    const validDays = options.validDays || 15;
    const validUntil = new Date(Date.now() + validDays * 86400000).toISOString();
    const quoteItems = options.items.map((i) => {
      const disc = Math.min(100, Math.max(0, i.discountPercent || 0));
      const netPrice = Number((i.priceUSD * (1 - disc / 100)).toFixed(4));
      return {
        productId: i.product.id,
        code: i.product.code,
        name: i.product.name,
        quantity: roundStock(i.quantity),
        priceUSD: Number(netPrice.toFixed(2)),
        subtotalUSD: Number((i.quantity * netPrice).toFixed(2)),
        unit: i.product.unit,
      };
    });
    const subtotal = Number(quoteItems.reduce((acc, item) => acc + item.subtotalUSD, 0).toFixed(2));
    const tax1USD = applyTax1 ? Number((subtotal * (cartTotals.tax1Percent / 100)).toFixed(2)) : 0;
    const tax2USD = applyTax2 ? Number((subtotal * (cartTotals.tax2Percent / 100)).toFixed(2)) : 0;
    const totalTaxUSD = Number((tax1USD + tax2USD).toFixed(2));
    const totalUSD = Number((subtotal + totalTaxUSD).toFixed(2));
    const totalBS = toBs(totalUSD, data.config.exchangeRate);

    const newQuote: Quote = {
      id: `quote-${Date.now()}`,
      quoteNumber: `COT-${padNumber(data.config.nextQuoteNumber, 6)}`,
      date: new Date().toISOString(),
      validUntil,
      customerId: options.customer.id,
      customerName: options.customer.name,
      customerDoc: `${options.customer.docType}-${options.customer.docNumber}`,
      customerPhone: options.customer.phone,
      customerAddress: options.customer.address,
      items: quoteItems,
      subtotalUSD: subtotal,
      tax1Name: cartTotals.tax1Name,
      tax1Percent: cartTotals.tax1Percent,
      tax1USD,
      tax2Name: cartTotals.tax2Name,
      tax2Percent: cartTotals.tax2Percent,
      tax2USD,
      totalTaxUSD,
      totalUSD,
      totalBS,
      exchangeRate: data.config.exchangeRate,
      status: 'pendiente',
      notes: options.notes,
    };

    const nextQuotes = [newQuote, ...data.quotes];
    const nextConfig = { ...data.config, nextQuoteNumber: data.config.nextQuoteNumber + 1 };
    setData((prev) => ({ ...prev, quotes: nextQuotes, config: nextConfig }));
    saveToStorage({ quotes: nextQuotes, config: nextConfig });
    return newQuote;
  };

  const convertQuoteToSale = (quoteId: string) => {
    const q = data.quotes.find((q) => q.id === quoteId);
    if (!q) return;
    const customer = data.customers.find((c) => c.id === q.customerId) || defaultCustomer;
    setSelectedCustomer(customer);
    const loadedCart: CartItem[] = q.items.map((item) => ({
      product: data.products.find((p) => p.id === item.productId) || {
        id: item.productId,
        code: item.code,
        name: item.name,
        category: 'General',
        costUSD: 0,
        priceUSD: item.priceUSD,
        stock: 999,
        minStock: 1,
        unit: item.unit,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      quantity: item.quantity,
      priceUSD: item.priceUSD,
    }));
    setCart(loadedCart);
    // Restore tax toggles from quote
    setApplyTax1(Boolean((q.tax1USD || 0) > 0));
    setApplyTax2(Boolean((q.tax2USD || 0) > 0));
    const updatedQuotes = data.quotes.map((qt) => (qt.id === quoteId ? { ...qt, status: 'convertida' as const } : qt));
    setData((prev) => ({ ...prev, quotes: updatedQuotes }));
    saveToStorage({ quotes: updatedQuotes });
    setActiveTab('pos');
  };

  const deleteQuote = (quoteId: string) => {
    const updated = data.quotes.filter((q) => q.id !== quoteId);
    setData((prev) => ({ ...prev, quotes: updated }));
    saveToStorage({ quotes: updated });
  };

  // Cash Shifts
  const openNewShift = (initialUSD: number, initialBS: number): CashShift => {
    const newShift: CashShift = {
      id: `shift-${Date.now()}`,
      cashierId: currentCashier.id,
      cashierName: currentCashier.name,
      openedAt: new Date().toISOString(),
      initialCashUSD: initialUSD,
      initialCashBS: initialBS,
      exchangeRateStart: data.config.exchangeRate,
      expectedUSD: { efectivo: initialUSD, zelle: 0 },
      expectedBS: { efectivo: initialBS, pagoMovil: 0, puntoVenta: 0, biopago: 0 },
      status: 'abierta',
      salesCount: 0,
    };
    const updatedShifts = [newShift, ...data.shifts];
    setData((prev) => ({ ...prev, shifts: updatedShifts, currentShiftId: newShift.id }));
    saveToStorage({ shifts: updatedShifts, currentShiftId: newShift.id });
    return newShift;
  };

  const closeCurrentShift = (countedUSD: number, countedBS: number, notes?: string) => {
    if (!currentShift) return;
    const diffUSD = countedUSD - (currentShift.expectedUSD.efectivo || 0);
    const diffBS = countedBS - (currentShift.expectedBS.efectivo || 0);
    const updated = data.shifts.map((s) =>
      s.id === currentShift.id
        ? {
            ...s,
            closedAt: new Date().toISOString(),
            countedUSD,
            countedBS,
            differenceUSD: Number(diffUSD.toFixed(2)),
            differenceBS: Number(diffBS.toFixed(2)),
            notes,
            status: 'cerrada' as const,
          }
        : s
    );
    setData((prev) => ({ ...prev, shifts: updated }));
    saveToStorage({ shifts: updated });
    playSuccessChime();
  };

  // Cashier Accounts
  const addCashier = (cashierData: Omit<Cashier, 'id' | 'createdAt'>) => {
    const newCashier: Cashier = {
      ...cashierData,
      id: `cashier-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...data.cashiers, newCashier];
    setData((prev) => ({ ...prev, cashiers: updated }));
    saveToStorage({ cashiers: updated });
    return newCashier;
  };

  const updateCashier = (id: string, updates: Partial<Cashier>) => {
    const updated = data.cashiers.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setData((prev) => ({ ...prev, cashiers: updated }));
    saveToStorage({ cashiers: updated });
  };

  const deleteCashier = (id: string): boolean => {
    if (data.cashiers.length <= 1) return false;
    const target = data.cashiers.find((c) => c.id === id);
    if (target?.role === 'admin' && data.cashiers.filter((c) => c.role === 'admin').length <= 1) {
      return false;
    }
    const updated = data.cashiers.filter((c) => c.id !== id);
    let nextCurrentId = data.currentCashierId;
    if (data.currentCashierId === id) {
      nextCurrentId = updated[0].id;
    }
    setData((prev) => ({ ...prev, cashiers: updated, currentCashierId: nextCurrentId }));
    saveToStorage({ cashiers: updated, currentCashierId: nextCurrentId });
    return true;
  };

  // Suppliers & Purchases Module
  const addSupplier = (supData: Omit<Supplier, 'id' | 'currentPayableUSD' | 'createdAt'>): Supplier => {
    const newSupplier: Supplier = {
      ...supData,
      id: `sup-${Date.now()}`,
      currentPayableUSD: 0,
      createdAt: new Date().toISOString(),
    };
    const nextSuppliers = [newSupplier, ...(data.suppliers || [])];
    setData((prev) => ({ ...prev, suppliers: nextSuppliers }));
    saveToStorage({ suppliers: nextSuppliers });
    playSuccessChime();
    return newSupplier;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    const nextSuppliers = (data.suppliers || []).map((s) =>
      s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
    );
    setData((prev) => ({ ...prev, suppliers: nextSuppliers }));
    saveToStorage({ suppliers: nextSuppliers });
  };

  const deleteSupplier = (id: string): boolean => {
    const hasActivePurchases = (data.purchases || []).some(
      (p) => p.supplierId === id && p.paymentStatus === 'credito_pendiente' && p.dueAmountUSD > 0.009
    );
    if (hasActivePurchases) return false;
    const nextSuppliers = (data.suppliers || []).filter((s) => s.id !== id);
    setData((prev) => ({ ...prev, suppliers: nextSuppliers }));
    saveToStorage({ suppliers: nextSuppliers });
    return true;
  };

  const addPurchase: AppContextType['addPurchase'] = (options) => {
    const supplier = (data.suppliers || []).find((s) => s.id === options.supplierId);
    if (!supplier || options.items.length === 0) return null;

    const rate = data.config.exchangeRate;
    const nextPurNum = data.config.nextPurchaseNumber || (data.purchases || []).length + 1;
    const purchaseNumber = `COM-${padNumber(nextPurNum, 5)}`;

    // Build working product map so duplicate lines accumulate stock & weighted avg cost sequentially
    const workingProducts = data.products.map((p) => ({ ...p }));
    const prodMap = new Map(workingProducts.map((p) => [p.id, p]));
    const now = new Date().toISOString();

    const purchaseItems = options.items
      .map((line) => {
        const prod = prodMap.get(line.productId);
        if (!prod || line.quantity <= 0) return null;
        const previousCostUSD = prod.costUSD;
        const newWeightedCost = calcWeightedAverageCost(
          prod.stock,
          prod.costUSD,
          line.quantity,
          line.unitCostUSD
        );
        prod.stock = roundStock(prod.stock + line.quantity);
        prod.costUSD = newWeightedCost;
        if (line.updatePrice1USD !== undefined && line.updatePrice1USD > 0) {
          prod.priceUSD = Number(line.updatePrice1USD.toFixed(2));
        }
        if (line.updatePrice2USD !== undefined && line.updatePrice2USD > 0) {
          prod.price2USD = Number(line.updatePrice2USD.toFixed(2));
        }
        prod.updatedAt = now;
        return {
          productId: prod.id,
          productCode: prod.code,
          productName: prod.name,
          quantity: roundStock(line.quantity),
          unitCostUSD: Number(line.unitCostUSD.toFixed(2)),
          previousCostUSD,
          subtotalUSD: Number((line.quantity * line.unitCostUSD).toFixed(2)),
          unit: prod.unit,
          updatePrice1USD: line.updatePrice1USD,
          updatePrice2USD: line.updatePrice2USD,
        };
      })
      .filter(Boolean) as Purchase['items'];

    if (purchaseItems.length === 0) return null;

    const subtotalUSD = Number(purchaseItems.reduce((acc, i) => acc + i.subtotalUSD, 0).toFixed(2));
    const taxUSD = Number((options.taxUSD || 0).toFixed(2));
    const totalUSD = Number((subtotalUSD + taxUSD).toFixed(2));
    const totalBS = toBs(totalUSD, rate);

    const paidUSD =
      options.paymentStatus === 'pagada'
        ? totalUSD
        : Math.min(totalUSD, Math.max(0, Number((options.paidAmountUSD || 0).toFixed(2))));
    const dueUSD = Math.max(0, Number((totalUSD - paidUSD).toFixed(2)));
    const finalStatus: Purchase['paymentStatus'] = dueUSD <= 0.009 ? 'pagada' : 'credito_pendiente';

    // Optional auto-expense in Finances
    let createdExpenseId: string | undefined;
    let nextExpenses = data.expenses || [];
    let nextExpNum = data.config.nextExpenseNumber || nextExpenses.length + 1;

    if (options.registerExpense && paidUSD > 0) {
      const expenseId = `exp-${Date.now()}`;
      createdExpenseId = expenseId;
      const newExp: Expense = {
        id: expenseId,
        expenseNumber: `GAS-${padNumber(nextExpNum, 5)}`,
        date: options.date || now,
        category: 'proveedores_mercancia',
        description: `Compra ${purchaseNumber} — ${supplier.name}${options.supplierInvoiceNumber ? ` (Fact. ${options.supplierInvoiceNumber})` : ''}`,
        amountUSD: paidUSD,
        amountBS: toBs(paidUSD, rate),
        exchangeRate: rate,
        paymentMethod: options.paymentMethod || 'efectivo_usd',
        beneficiary: supplier.name,
        reference: options.paymentReference,
        cashierName: currentCashier.name,
        notes: options.notes,
        createdAt: now,
      };
      nextExpenses = [newExp, ...nextExpenses];
      nextExpNum += 1;
    }

    const newPurchase: Purchase = {
      id: `pur-${Date.now()}`,
      purchaseNumber,
      supplierInvoiceNumber: options.supplierInvoiceNumber?.trim() || undefined,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierRif: supplier.rif,
      date: options.date || now,
      items: purchaseItems,
      subtotalUSD,
      taxUSD,
      totalUSD,
      totalBS,
      exchangeRate: rate,
      paymentStatus: finalStatus,
      paidAmountUSD: paidUSD,
      dueAmountUSD: dueUSD,
      paymentMethod: options.paymentMethod,
      paymentReference: options.paymentReference,
      expenseId: createdExpenseId,
      notes: options.notes,
      cashierName: currentCashier.name,
      createdAt: now,
    };

    const nextSuppliers = (data.suppliers || []).map((s) =>
      s.id === supplier.id
        ? { ...s, currentPayableUSD: Number((s.currentPayableUSD + dueUSD).toFixed(2)), updatedAt: now }
        : s
    );

    const nextPurchases = [newPurchase, ...(data.purchases || [])];
    const nextConfig: AppConfig = {
      ...data.config,
      nextPurchaseNumber: nextPurNum + 1,
      nextExpenseNumber: nextExpNum,
    };

    setData((prev) => ({
      ...prev,
      config: nextConfig,
      products: workingProducts,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      expenses: nextExpenses,
    }));
    saveToStorage({
      config: nextConfig,
      products: workingProducts,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      expenses: nextExpenses,
    });
    playSuccessChime();
    return newPurchase;
  };

  const voidPurchase = (purchaseId: string) => {
    const pur = (data.purchases || []).find((p) => p.id === purchaseId);
    if (!pur || pur.paymentStatus === 'anulada') return;

    const now = new Date().toISOString();
    // Reverse stock quantities
    const deltas = new Map<string, number>();
    pur.items.forEach((item) => {
      deltas.set(item.productId, (deltas.get(item.productId) || 0) + item.quantity);
    });
    const nextProducts = data.products.map((p) => {
      const qty = deltas.get(p.id);
      if (!qty) return p;
      return { ...p, stock: roundStock(p.stock - qty), updatedAt: now };
    });

    // Reduce supplier payable if dueAmountUSD > 0
    const nextSuppliers = (data.suppliers || []).map((s) =>
      s.id === pur.supplierId
        ? { ...s, currentPayableUSD: Math.max(0, Number((s.currentPayableUSD - pur.dueAmountUSD).toFixed(2))) }
        : s
    );

    // Delete linked expense if it existed
    const nextExpenses = pur.expenseId
      ? (data.expenses || []).filter((e) => e.id !== pur.expenseId)
      : data.expenses || [];

    const nextPurchases = (data.purchases || []).map((p) =>
      p.id === purchaseId ? { ...p, paymentStatus: 'anulada' as const, dueAmountUSD: 0 } : p
    );

    setData((prev) => ({
      ...prev,
      products: nextProducts,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      expenses: nextExpenses,
    }));
    saveToStorage({
      products: nextProducts,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      expenses: nextExpenses,
    });
  };

  const registerSupplierPayment: AppContextType['registerSupplierPayment'] = ({
    supplierId,
    amountUSD,
    paymentMethod,
    reference,
    notes,
    registerExpense = true,
  }) => {
    const supplier = (data.suppliers || []).find((s) => s.id === supplierId);
    const safeAmount = Math.max(0, Number(amountUSD.toFixed(2)));
    if (!supplier || safeAmount <= 0) return;

    const rate = data.config.exchangeRate;
    const now = new Date().toISOString();
    let remaining = safeAmount;
    let firstPurchaseId: string | undefined;

    const pendingIds = (data.purchases || [])
      .filter((p) => p.supplierId === supplierId && p.paymentStatus === 'credito_pendiente' && p.dueAmountUSD > 0.009)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((p) => p.id);

    const applyMap = new Map<string, number>();
    for (const pid of pendingIds) {
      if (remaining <= 0.009) break;
      const p = (data.purchases || []).find((x) => x.id === pid);
      if (!p) continue;
      const apply = Math.min(p.dueAmountUSD, remaining);
      if (apply > 0) {
        if (!firstPurchaseId) firstPurchaseId = pid;
        applyMap.set(pid, Number(apply.toFixed(2)));
        remaining = Number((remaining - apply).toFixed(2));
      }
    }

    const nextPurchases = (data.purchases || []).map((p) => {
      const applied = applyMap.get(p.id);
      if (!applied) return p;
      const nextPaid = Number((p.paidAmountUSD + applied).toFixed(2));
      const nextDue = Math.max(0, Number((p.dueAmountUSD - applied).toFixed(2)));
      return {
        ...p,
        paidAmountUSD: nextPaid,
        dueAmountUSD: nextDue,
        paymentStatus: nextDue <= 0.009 ? ('pagada' as const) : ('credito_pendiente' as const),
      };
    });

    const nextSuppliers = (data.suppliers || []).map((s) =>
      s.id === supplierId
        ? { ...s, currentPayableUSD: Math.max(0, Number((s.currentPayableUSD - safeAmount).toFixed(2))) }
        : s
    );

    let createdExpenseId: string | undefined;
    let nextExpenses = data.expenses || [];
    let nextExpNum = data.config.nextExpenseNumber || nextExpenses.length + 1;
    if (registerExpense) {
      createdExpenseId = `exp-${Date.now()}`;
      const exp: Expense = {
        id: createdExpenseId,
        expenseNumber: `GAS-${padNumber(nextExpNum, 5)}`,
        date: now,
        category: 'proveedores_mercancia',
        description: `Abono a proveedor: ${supplier.name}`,
        amountUSD: safeAmount,
        amountBS: toBs(safeAmount, rate),
        exchangeRate: rate,
        paymentMethod,
        beneficiary: supplier.name,
        reference,
        cashierName: currentCashier.name,
        notes,
        createdAt: now,
      };
      nextExpenses = [exp, ...nextExpenses];
      nextExpNum += 1;
    }

    const payment: SupplierPayment = {
      id: `sp-${Date.now()}`,
      supplierId,
      purchaseId: firstPurchaseId,
      date: now,
      amountUSD: safeAmount,
      amountBS: toBs(safeAmount, rate),
      exchangeRate: rate,
      paymentMethod,
      reference,
      notes,
      expenseId: createdExpenseId,
      cashierName: currentCashier.name,
    };

    const nextSupplierPayments = [payment, ...(data.supplierPayments || [])];
    const nextConfig: AppConfig = { ...data.config, nextExpenseNumber: nextExpNum };

    setData((prev) => ({
      ...prev,
      config: nextConfig,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      supplierPayments: nextSupplierPayments,
      expenses: nextExpenses,
    }));
    saveToStorage({
      config: nextConfig,
      suppliers: nextSuppliers,
      purchases: nextPurchases,
      supplierPayments: nextSupplierPayments,
      expenses: nextExpenses,
    });
    playSuccessChime();
  };

  // Stock Losses & Sale Returns
  const addStockLoss = (lossData: Omit<StockLoss, 'id' | 'date' | 'cashierName'>) => {
    const loss: StockLoss = {
      ...lossData,
      id: `loss-${Date.now()}`,
      date: new Date().toISOString(),
      cashierName: currentCashier.name,
    };
    const updatedProducts = data.products.map((p) =>
      p.id === lossData.productId
        ? { ...p, stock: roundStock(p.stock - lossData.quantity), updatedAt: new Date().toISOString() }
        : p
    );
    const nextLosses = [loss, ...(data.stockLosses || [])];
    setData((prev) => ({ ...prev, products: updatedProducts, stockLosses: nextLosses }));
    saveToStorage({ products: updatedProducts, stockLosses: nextLosses });
    playSuccessChime();
    return loss;
  };

  const deleteStockLoss = (id: string) => {
    const found = (data.stockLosses || []).find((l) => l.id === id);
    if (!found) return;
    const updatedProducts = data.products.map((p) =>
      p.id === found.productId ? { ...p, stock: roundStock(p.stock + found.quantity), updatedAt: new Date().toISOString() } : p
    );
    const nextLosses = (data.stockLosses || []).filter((l) => l.id !== id);
    setData((prev) => ({ ...prev, products: updatedProducts, stockLosses: nextLosses }));
    saveToStorage({ products: updatedProducts, stockLosses: nextLosses });
  };

  const addSaleReturn = (returnData: Omit<SaleReturn, 'id' | 'returnNumber' | 'date' | 'cashierName'>) => {
    const nextRetNum = data.config.nextReturnNumber || (data.saleReturns || []).length + 1;
    const returnNumber = `DEV-${padNumber(nextRetNum, 5)}`;
    const newReturn: SaleReturn = {
      ...returnData,
      id: `ret-${Date.now()}`,
      returnNumber,
      date: new Date().toISOString(),
      cashierName: currentCashier.name,
    };

    // For customer return/exchange restore stock (+1), for supplier return deduct stock (-1)
    const dir: 1 | -1 = returnData.type === 'devolucion_proveedor' ? -1 : 1;
    const updatedProducts = applyStockDeltaWithCombos(data.products, returnData.items, dir);

    // Deduct customer debt ONLY when credito_favor OR linked to a credit sale with pending dueAmountUSD
    let updatedCustomers = data.customers;
    let updatedSales = data.sales;
    if (returnData.type !== 'devolucion_proveedor' && returnData.customerId) {
      const linkedSale = returnData.saleId ? data.sales.find((s) => s.id === returnData.saleId) : undefined;
      const shouldReduceDebt =
        returnData.refundMethod === 'credito_favor' ||
        Boolean(linkedSale && linkedSale.isCredit && linkedSale.dueAmountUSD > 0.009);

      if (shouldReduceDebt) {
        updatedCustomers = data.customers.map((c) =>
          c.id === returnData.customerId && !c.isGeneric
            ? { ...c, currentDebtUSD: Math.max(0, Number((c.currentDebtUSD - returnData.totalRefundUSD).toFixed(2))) }
            : c
        );
        if (linkedSale && linkedSale.isCredit && linkedSale.dueAmountUSD > 0.009) {
          updatedSales = data.sales.map((s) => {
            if (s.id !== linkedSale.id) return s;
            const nextDue = Math.max(0, Number((s.dueAmountUSD - returnData.totalRefundUSD).toFixed(2)));
            return {
              ...s,
              dueAmountUSD: nextDue,
              status: nextDue <= 0.009 ? ('completada' as const) : ('credito_pendiente' as const),
            };
          });
        }
      }
    }

    const nextReturns = [newReturn, ...(data.saleReturns || [])];
    const nextConfig: AppConfig = { ...data.config, nextReturnNumber: nextRetNum + 1 };
    setData((prev) => ({
      ...prev,
      config: nextConfig,
      products: updatedProducts,
      customers: updatedCustomers,
      sales: updatedSales,
      saleReturns: nextReturns,
    }));
    saveToStorage({
      config: nextConfig,
      products: updatedProducts,
      customers: updatedCustomers,
      sales: updatedSales,
      saleReturns: nextReturns,
    });
    playSuccessChime();
    return newReturn;
  };

  const deleteSaleReturn = (id: string) => {
    const found = (data.saleReturns || []).find((r) => r.id === id);
    if (!found) return;
    const reverseDir: 1 | -1 = found.type === 'devolucion_proveedor' ? 1 : -1;
    const updatedProducts = applyStockDeltaWithCombos(data.products, found.items, reverseDir);

    let updatedCustomers = data.customers;
    let updatedSales = data.sales;
    if (found.type !== 'devolucion_proveedor' && found.customerId) {
      const linkedSale = found.saleId ? data.sales.find((s) => s.id === found.saleId) : undefined;
      const shouldRestoreDebt =
        found.refundMethod === 'credito_favor' || Boolean(linkedSale && linkedSale.isCredit);
      if (shouldRestoreDebt) {
        updatedCustomers = data.customers.map((c) =>
          c.id === found.customerId && !c.isGeneric
            ? { ...c, currentDebtUSD: Number((c.currentDebtUSD + found.totalRefundUSD).toFixed(2)) }
            : c
        );
        if (linkedSale && linkedSale.isCredit && linkedSale.status !== 'anulada') {
          updatedSales = data.sales.map((s) => {
            if (s.id !== linkedSale.id) return s;
            const maxDue = Math.max(0, Number((s.totalUSD - s.paidAmountUSD).toFixed(2)));
            const nextDue = Math.min(maxDue, Number((s.dueAmountUSD + found.totalRefundUSD).toFixed(2)));
            return {
              ...s,
              dueAmountUSD: nextDue,
              status: nextDue > 0.009 ? ('credito_pendiente' as const) : ('completada' as const),
            };
          });
        }
      }
    }

    const nextReturns = (data.saleReturns || []).filter((r) => r.id !== id);
    setData((prev) => ({
      ...prev,
      products: updatedProducts,
      customers: updatedCustomers,
      sales: updatedSales,
      saleReturns: nextReturns,
    }));
    saveToStorage({
      products: updatedProducts,
      customers: updatedCustomers,
      sales: updatedSales,
      saleReturns: nextReturns,
    });
  };

  // Expenses, Incomes, Loans
  const addExpense = (expData: Omit<Expense, 'id' | 'expenseNumber' | 'createdAt' | 'cashierName'>) => {
    const rate = expData.exchangeRate || data.config.exchangeRate;
    const nextExpNum = data.config.nextExpenseNumber || (data.expenses || []).length + 1;
    const expenseNumber = `GAS-${padNumber(nextExpNum, 5)}`;
    const newExp: Expense = {
      ...expData,
      id: `exp-${Date.now()}`,
      expenseNumber,
      amountBS: expData.amountBS || toBs(expData.amountUSD, rate),
      exchangeRate: rate,
      cashierName: currentCashier.name,
      createdAt: new Date().toISOString(),
    };
    const nextExp = [newExp, ...(data.expenses || [])];
    const nextConfig: AppConfig = { ...data.config, nextExpenseNumber: nextExpNum + 1 };
    setData((prev) => ({ ...prev, expenses: nextExp, config: nextConfig }));
    saveToStorage({ expenses: nextExp, config: nextConfig });
    playSuccessChime();
    return newExp;
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    const rate = updates.exchangeRate || data.config.exchangeRate;
    const nextExp = (data.expenses || []).map((e) => {
      if (e.id === id) {
        const amountUSD = updates.amountUSD !== undefined ? updates.amountUSD : e.amountUSD;
        const amountBS = updates.amountBS !== undefined ? updates.amountBS : toBs(amountUSD, rate);
        return { ...e, ...updates, amountUSD, amountBS, exchangeRate: rate };
      }
      return e;
    });
    setData((prev) => ({ ...prev, expenses: nextExp }));
    saveToStorage({ expenses: nextExp });
  };

  const deleteExpense = (id: string) => {
    const nextExp = (data.expenses || []).filter((e) => e.id !== id);
    setData((prev) => ({ ...prev, expenses: nextExp }));
    saveToStorage({ expenses: nextExp });
  };

  const addOtherIncome = (incData: Omit<OtherIncome, 'id' | 'incomeNumber' | 'createdAt' | 'cashierName'>) => {
    const rate = incData.exchangeRate || data.config.exchangeRate;
    const nextIncNum = data.config.nextIncomeNumber || (data.otherIncomes || []).length + 1;
    const incomeNumber = `ING-${padNumber(nextIncNum, 5)}`;
    const newInc: OtherIncome = {
      ...incData,
      id: `inc-${Date.now()}`,
      incomeNumber,
      amountBS: incData.amountBS || toBs(incData.amountUSD, rate),
      exchangeRate: rate,
      cashierName: currentCashier.name,
      createdAt: new Date().toISOString(),
    };
    const nextInc = [newInc, ...(data.otherIncomes || [])];
    const nextConfig: AppConfig = { ...data.config, nextIncomeNumber: nextIncNum + 1 };
    setData((prev) => ({ ...prev, otherIncomes: nextInc, config: nextConfig }));
    saveToStorage({ otherIncomes: nextInc, config: nextConfig });
    playSuccessChime();
    return newInc;
  };

  const updateOtherIncome = (id: string, updates: Partial<OtherIncome>) => {
    const rate = updates.exchangeRate || data.config.exchangeRate;
    const nextInc = (data.otherIncomes || []).map((inc) => {
      if (inc.id === id) {
        const amountUSD = updates.amountUSD !== undefined ? updates.amountUSD : inc.amountUSD;
        const amountBS = updates.amountBS !== undefined ? updates.amountBS : toBs(amountUSD, rate);
        return { ...inc, ...updates, amountUSD, amountBS, exchangeRate: rate };
      }
      return inc;
    });
    setData((prev) => ({ ...prev, otherIncomes: nextInc }));
    saveToStorage({ otherIncomes: nextInc });
  };

  const deleteOtherIncome = (id: string) => {
    const nextInc = (data.otherIncomes || []).filter((e) => e.id !== id);
    setData((prev) => ({ ...prev, otherIncomes: nextInc }));
    saveToStorage({ otherIncomes: nextInc });
  };

  const addLoan = (loanData: Omit<Loan, 'id' | 'loanNumber' | 'remainingAmountUSD' | 'remainingAmountBS' | 'status' | 'payments' | 'createdAt'>) => {
    const rate = loanData.exchangeRate || data.config.exchangeRate;
    const nextLoanNum = data.config.nextLoanNumber || (data.loans || []).length + 1;
    const loanNumber = `PRE-${padNumber(nextLoanNum, 5)}`;
    const newLoan: Loan = {
      ...loanData,
      id: `loan-${Date.now()}`,
      loanNumber,
      remainingAmountUSD: loanData.originalAmountUSD,
      remainingAmountBS: toBs(loanData.originalAmountUSD, rate),
      status: 'activo',
      exchangeRate: rate,
      payments: [],
      createdAt: new Date().toISOString(),
    };
    const nextLoans = [newLoan, ...(data.loans || [])];
    const nextConfig: AppConfig = { ...data.config, nextLoanNumber: nextLoanNum + 1 };
    setData((prev) => ({ ...prev, loans: nextLoans, config: nextConfig }));
    saveToStorage({ loans: nextLoans, config: nextConfig });
    playSuccessChime();
    return newLoan;
  };

  const updateLoan = (id: string, updates: Partial<Loan>) => {
    const nextLoans = (data.loans || []).map((l) => (l.id === id ? { ...l, ...updates } : l));
    setData((prev) => ({ ...prev, loans: nextLoans }));
    saveToStorage({ loans: nextLoans });
  };

  const deleteLoan = (id: string) => {
    const nextLoans = (data.loans || []).filter((l) => l.id !== id);
    setData((prev) => ({ ...prev, loans: nextLoans }));
    saveToStorage({ loans: nextLoans });
  };

  const addLoanPayment = (
    loanId: string,
    payment: {
      amountUSD: number;
      amountBS: number;
      exchangeRate?: number;
      paymentMethod: string;
      reference?: string;
      notes?: string;
    }
  ) => {
    const loan = (data.loans || []).find((l) => l.id === loanId);
    if (!loan) return;
    const rate = payment.exchangeRate || data.config.exchangeRate;
    const newPayment = {
      id: `lp-${Date.now()}`,
      date: new Date().toISOString(),
      amountUSD: payment.amountUSD,
      amountBS: payment.amountBS || toBs(payment.amountUSD, rate),
      exchangeRate: rate,
      paymentMethod: payment.paymentMethod,
      reference: payment.reference,
      notes: payment.notes,
      cashierName: currentCashier.name,
    };
    const remainingUSD = Math.max(0, Number((loan.remainingAmountUSD - payment.amountUSD).toFixed(2)));
    const remainingBS = toBs(remainingUSD, rate);
    const updatedLoan: Loan = {
      ...loan,
      remainingAmountUSD: remainingUSD,
      remainingAmountBS: remainingBS,
      status: remainingUSD <= 0 ? 'liquidado' : loan.status,
      payments: [newPayment, ...(loan.payments || [])],
    };
    const nextLoans = (data.loans || []).map((l) => (l.id === loanId ? updatedLoan : l));
    setData((prev) => ({ ...prev, loans: nextLoans }));
    saveToStorage({ loans: nextLoans });
    playSuccessChime();
  };

  // Backup & Excel exports
  const handleExportBackup = () => {
    void exportFullBackup(data);
  };

  const handleImportBackup = async (file: File): Promise<boolean> => {
    try {
      const imported = await importFullBackup(file);
      setData(imported);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const handleExportInventoryExcel = () => {
    exportInventoryToExcel(data.products, data.config.exchangeRate, data.config.businessName);
  };

  const handleImportInventoryExcel = async (file: File, mode: 'merge' | 'replace' = 'merge') => {
    const res = await importInventoryFromExcel(file, data.products, mode);
    if (res.success && res.products) {
      setData((prev) => ({ ...prev, products: res.products }));
      saveToStorage({ products: res.products });
      playSuccessChime();
    }
    return res;
  };

  const handleDownloadInventoryTemplate = () => {
    downloadInventoryTemplate();
  };

  const resetAllData = async () => {
    const fresh = await resetFactoryDatabase();
    setData(fresh);
    setCart([]);
    setSelectedCustomer(fresh.customers.find((c) => c.isGeneric) || fresh.customers[0]);
    setApplyTax1(fresh.config.tax1?.enabled ?? false);
    setApplyTax2(fresh.config.tax2?.enabled ?? false);
    setActiveTab('pos');
  };

  return (
    <AppContext.Provider
      value={{
        isStorageReady,
        storageDiagnostics,
        config: data.config,
        products: data.products,
        customers: data.customers,
        sales: data.sales,
        creditPayments: data.creditPayments,
        quotes: data.quotes,
        cashiers: data.cashiers,
        currentCashier,
        shifts: data.shifts,
        currentShift,
        documents: data.documents,
        activeTab,
        setActiveTab,
        isMobileSimulator,
        setIsMobileSimulator,
        screenOrientation,
        setScreenOrientation,
        toggleScreenOrientation,
        isLandscape,
        cart,
        selectedCustomer,
        lastCompletedSale,
        printPreviewSale,
        setPrintPreviewSale,
        printPreviewQuote,
        setPrintPreviewQuote,
        updateExchangeRate,
        updateConfig,
        switchCashier,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        updateCartItemPrice,
        updateCartItemPriceType,
        updateCartItemDiscount,
        clearCart,
        onHoldTickets: data.onHoldTickets || [],
        holdCurrentCart,
        resumeHeldTicket,
        deleteHeldTicket,
        clearHeldTickets,
        applyTax1,
        setApplyTax1,
        applyTax2,
        setApplyTax2,
        setTaxMode,
        cartTotals,
        setSelectedCustomer,
        addCustomer,
        updateCustomer,
        registerCreditPayment,
        reconcileCreditSalesAndDebts,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        completeSale,
        voidSale,
        addQuote,
        convertQuoteToSale,
        deleteQuote,
        openNewShift,
        closeCurrentShift,
        addCashier,
        updateCashier,
        deleteCashier,
        handleExportBackup,
        handleImportBackup,
        handleExportInventoryExcel,
        handleImportInventoryExcel,
        handleDownloadInventoryTemplate,
        resetAllData,
        // Document management
        addDocument,
        updateDocument,
        deleteDocument,
        processDocumentToInventory,
        // Suppliers & Purchases
        suppliers: data.suppliers || [],
        purchases: data.purchases || [],
        supplierPayments: data.supplierPayments || [],
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addPurchase,
        voidPurchase,
        registerSupplierPayment,
        // Losses & returns
        stockLosses: data.stockLosses || [],
        addStockLoss,
        deleteStockLoss,
        saleReturns: data.saleReturns || [],
        addSaleReturn,
        deleteSaleReturn,
        // Finances
        expenses: data.expenses || [],
        addExpense,
        updateExpense,
        deleteExpense,
        otherIncomes: data.otherIncomes || [],
        addOtherIncome,
        updateOtherIncome,
        deleteOtherIncome,
        loans: data.loans || [],
        addLoan,
        updateLoan,
        deleteLoan,
        addLoanPayment,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
