import React, { useState, useEffect } from 'react';
import { useApp, AppProvider } from './context/AppContext';
import { MobileHeader } from './components/layout/MobileHeader';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { MobilePOSView } from './components/pos/MobilePOSView';
import { MobileInventoryView } from './components/inventory/MobileInventoryView';
import { MobileCustomersView } from './components/customers/MobileCustomersView';
import { MobileQuotesView } from './components/quotes/MobileQuotesView';
import { MobileCashShiftsView } from './components/cashiers/MobileCashShiftsView';
import { MobileReportsView } from './components/reports/MobileReportsView';
import { MobileFinancesView } from './components/finances/MobileFinancesView';
import { MobileExecutiveReportsView } from './components/reports/MobileExecutiveReportsView';
import { MobileSettingsView } from './components/settings/MobileSettingsView';
import { MobileUserManualView } from './components/manual/MobileUserManualView';
import { MobilePrintDocumentModal } from './components/print/MobilePrintDocumentModal';
import { MobileLegalModal } from './components/layout/MobileLegalModal';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { LicenseActivationScreen } from './components/license/LicenseActivationScreen';
import { LicenseCheckResult, checkStoredLicense } from './utils/license';
import { initSecurityGuard } from './utils/security';
import { CashShift } from './types';

// Initialize security shield
initSecurityGuard();

const MainMobileApp: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isMobileSimulator,
    isLandscape,
    toggleScreenOrientation,
    printPreviewSale,
    setPrintPreviewSale,
    printPreviewQuote,
    setPrintPreviewQuote,
    isStorageReady,
  } = useApp();

  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [printShiftModal, setPrintShiftModal] = useState<CashShift | null>(null);
  const [licenseState, setLicenseState] = useState<LicenseCheckResult | null>(null);
  const [isLicenseChecking, setIsLicenseChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      try {
        const result = await checkStoredLicense();
        if (active) setLicenseState(result);
      } catch {
        if (active) {
          setLicenseState({
            valid: false,
            status: 'missing',
            installationId: 'EG4M-ERROR',
            message: 'No se pudo verificar el estado de la licencia.',
          });
        }
      } finally {
        if (active) setIsLicenseChecking(false);
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, []);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10'].includes(e.key)) {
        e.preventDefault();
        switch (e.key) {
          case 'F1':
            setActiveTab('pos');
            break;
          case 'F2':
            setActiveTab('inventory');
            break;
          case 'F3':
            setActiveTab('customers');
            break;
          case 'F4':
            setActiveTab('quotes');
            break;
          case 'F5':
            setActiveTab('cash_shifts');
            break;
          case 'F6':
            setActiveTab('reports');
            break;
          case 'F7':
            setActiveTab('finances');
            break;
          case 'F8':
            setActiveTab('executive_reports');
            break;
          case 'F9':
            setActiveTab('settings');
            break;
          case 'F10':
            setActiveTab('manual');
            break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTab]);

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'pos':
        return <MobilePOSView />;
      case 'inventory':
        return <MobileInventoryView />;
      case 'customers':
        return <MobileCustomersView />;
      case 'quotes':
        return <MobileQuotesView />;
      case 'cash_shifts':
        return (
          <MobileCashShiftsView
            onPrintShift={(shift) => setPrintShiftModal(shift)}
          />
        );
      case 'reports':
        return <MobileReportsView />;
      case 'finances':
        return <MobileFinancesView />;
      case 'executive_reports':
        return <MobileExecutiveReportsView />;
      case 'settings':
        return (
          <MobileSettingsView
            onOpenLegal={() => setIsLegalModalOpen(true)}
            licenseState={licenseState}
            onLicenseUpdated={(updated) => setLicenseState(updated)}
          />
        );
      case 'manual':
        return <MobileUserManualView />;
      default:
        return <MobilePOSView />;
    }
  };

  if (!isStorageReady || isLicenseChecking || !licenseState) {
    return (
      <div className="min-h-[100dvh] w-full bg-gradient-to-br from-[#0e3566] via-[#1e5aa0] to-[#02857b] flex flex-col items-center justify-center p-6 text-white gap-4">
        <img
          src="/pwa-192x192.png"
          alt="EG4 Lite Movil"
          referrerPolicy="no-referrer"
          className="w-16 h-16 rounded-2xl shadow-xl border-2 border-white/30"
        />
        <div className="text-center space-y-1">
          <h1 className="text-lg font-black tracking-tight">EG4 Lite Movil</h1>
          <p className="text-xs text-blue-100 animate-pulse">
            Cargando base de datos local...
          </p>
        </div>
      </div>
    );
  }

  if (!licenseState.valid) {
    return (
      <LicenseActivationScreen
        licenseState={licenseState}
        onActivated={(updated) => setLicenseState(updated)}
      />
    );
  }

  const appCore = (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-100 text-slate-800 overflow-hidden relative font-sans">
      <MobileHeader />

      {/* When in landscape mode, Nav Rail sits on left and main content on right */}
      {isLandscape ? (
        <div className="flex-1 flex overflow-hidden relative min-h-0">
          <MobileBottomNav onOpenLegal={() => setIsLegalModalOpen(true)} />
          <main className="flex-1 overflow-hidden relative flex flex-col min-h-0 min-w-0">
            {renderActiveScreen()}
          </main>
        </div>
      ) : (
        <>
          <main className="flex-1 overflow-hidden relative flex flex-col min-h-0 min-w-0">
            {renderActiveScreen()}
          </main>
          <MobileBottomNav onOpenLegal={() => setIsLegalModalOpen(true)} />
        </>
      )}

      {/* Sale print preview modal */}
      {printPreviewSale && (
        <MobilePrintDocumentModal
          sale={printPreviewSale.sale}
          forcedFormat={printPreviewSale.format}
          onClose={() => setPrintPreviewSale(null)}
        />
      )}

      {/* Quote print preview modal */}
      {printPreviewQuote && (
        <MobilePrintDocumentModal
          quote={printPreviewQuote.quote}
          forcedFormat={printPreviewQuote.format || 'carta'}
          onClose={() => setPrintPreviewQuote(null)}
        />
      )}

      {/* Cash Shift print preview modal */}
      {printShiftModal && (
        <MobilePrintDocumentModal
          shift={printShiftModal}
          forcedFormat="ticket"
          onClose={() => setPrintShiftModal(null)}
        />
      )}

      {/* Legal & copyright modal */}
      <MobileLegalModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
      />

      {/* Offline status notice */}
      <OfflineIndicator />
    </div>
  );

  // If in desktop simulator frame mode
  if (isMobileSimulator) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-2 sm:p-4 select-none overflow-hidden">
        {/* Frame controller toolbar */}
        <div className="mb-2 flex items-center gap-2 bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-full text-xs text-white shadow-md">
          <span className="font-bold text-slate-300">Simulador de Smartphone:</span>
          <button
            type="button"
            onClick={toggleScreenOrientation}
            className="px-2.5 py-0.5 bg-amber-400 text-slate-950 font-black rounded-full text-[11px] flex items-center gap-1 cursor-pointer transition active:scale-95"
          >
            <span>{isLandscape ? '🔄 Modo Horizontal' : '🔄 Modo Vertical'}</span>
          </button>
        </div>

        {/* Smartphone mockup frame */}
        <div
          className={`relative bg-black shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_0_10px_#1e293b] overflow-hidden flex border-[4px] border-slate-700 transition-all duration-300 ${
            isLandscape
              ? 'w-full max-w-[840px] h-[90vh] max-h-[440px] rounded-[38px] flex-row'
              : 'w-full max-w-[400px] h-[92vh] max-h-[850px] rounded-[48px] flex-col'
          }`}
        >
          {/* Top/Side Notch / Dynamic Island */}
          {isLandscape ? (
            <div className="w-5 h-full bg-black flex flex-col items-center justify-center relative flex-shrink-0 z-50">
              <div className="h-20 w-3 bg-slate-900 rounded-full flex flex-col items-center justify-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-950 border border-slate-800" />
                <div className="h-6 w-1 bg-slate-800 rounded-full" />
              </div>
            </div>
          ) : (
            <div className="h-6 w-full bg-black flex items-center justify-center relative flex-shrink-0 z-50">
              <div className="w-24 h-4 bg-slate-900 rounded-full flex items-center justify-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-slate-950 border border-slate-800" />
                <div className="w-8 h-1 bg-slate-800 rounded-full" />
              </div>
            </div>
          )}

          {/* Screen area */}
          <div className="flex-1 overflow-hidden relative flex flex-col min-w-0">
            {appCore}
          </div>

          {/* Home Indicator Bar */}
          {isLandscape ? (
            <div className="w-3 h-full bg-white flex items-center justify-center flex-shrink-0 z-50">
              <div className="h-24 w-1 bg-slate-400 rounded-full" />
            </div>
          ) : (
            <div className="h-3 w-full bg-white flex items-center justify-center flex-shrink-0 z-50">
              <div className="w-32 h-1 bg-slate-400 rounded-full" />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full fluid native mobile view
  return appCore;
};

// Global Error Boundary
class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('ErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    try {
      localStorage.clear();
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="w-12 h-12 bg-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
              !
            </div>
            <h2 className="text-lg font-bold text-white">Recuperación de EG4 Lite Movil</h2>
            <p className="text-xs text-slate-400">
              Ocurrió un problema temporal al cargar los datos. Puede recargar o restaurar la aplicación.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 bg-[#1e5aa0] text-white rounded-xl text-xs font-bold"
              >
                Recargar
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-bold"
              >
                Restaurar
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <MainMobileApp />
      </AppProvider>
    </AppErrorBoundary>
  );
}
