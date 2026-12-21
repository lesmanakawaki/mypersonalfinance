import {
  BarChart3,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plus,
  ReceiptText,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {registerSW} from 'virtual:pwa-register';
import {PinLockScreen} from './components/PinLock';
import {PrintReportView} from './components/PrintReportView';
import {TransactionFormModal} from './components/TransactionForm';
import {TransferFormModal} from './components/TransferForm';
import {ToastContainer, type ToastMessage} from './components/UI';
import {useOnlineStatus} from './hooks/usePWAInstall';
import {BudgetsPage} from './pages/BudgetsPage';
import {DashboardPage} from './pages/DashboardPage';
import {SettingsPage} from './pages/SettingsPage';
import {StatisticsPage} from './pages/StatisticsPage';
import {TransactionsPage} from './pages/TransactionsPage';
import {calculateMonthlyReport, calculateWalletBalances} from './services/calculations';
import {
  createTransaction,
  createTransfer,
  DEFAULT_SETTINGS,
  deleteBudget,
  deleteCategory,
  deleteTransaction,
  deleteTransfer,
  deleteWallet,
  initializeDatabase,
  loadAllData,
  resetAllData,
  saveBudget,
  saveCategory,
  saveWallet,
  updateSettings,
  updateTransaction,
} from './services/database';
import type {
  AppMetadata,
  AppSettings,
  BudgetRecord,
  CategoryRecord,
  NavTab,
  ReportSummary,
  TransactionRecord,
  TransactionType,
  TransferRecord,
  WalletRecord,
} from './types/finance';
import {APP_VERSION, generateId, SCHEMA_VERSION} from './utils/format';

const NAV_ITEMS: Array<{key: NavTab; label: string; icon: typeof LayoutDashboard}> = [
  {key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {key: 'transactions', label: 'Transaksi', icon: ReceiptText},
  {key: 'statistics', label: 'Statistik', icon: BarChart3},
  {key: 'budgets', label: 'Anggaran', icon: PiggyBank},
  {key: 'settings', label: 'Pengaturan', icon: Settings},
];

export default function App() {
  const isOnline = useOnlineStatus();
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [transfers, setTransfers] = useState<TransferRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [metadata, setMetadata] = useState<AppMetadata>({
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    seededAt: new Date().toISOString(),
  });

  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialType, setTxInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<ReportSummary | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-2), {id, message, type}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    const snap = await loadAllData();
    setTransactions(snap.transactions);
    setCategories(snap.categories);
    setWallets(snap.wallets);
    setBudgets(snap.budgets);
    setTransfers(snap.transfers);
    setSettings(snap.settings);
    setMetadata(snap.metadata);
  }, []);

  // Register Service Worker for full offline PWA support
  useEffect(() => {
    try {
      registerSW({
        immediate: true,
        onOfflineReady() {
          pushToast('Aplikasi siap digunakan secara offline.', 'info');
        },
        onRegisterError() {
          // Silently handle in restricted preview environments
        },
      });
    } catch {
      // Ignore if SW registration is blocked by browser context
    }
  }, [pushToast]);

  // Initialize IndexedDB
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await initializeDatabase();
        const snap = await loadAllData();
        if (!alive) return;
        setTransactions(snap.transactions);
        setCategories(snap.categories);
        setWallets(snap.wallets);
        setBudgets(snap.budgets);
        setTransfers(snap.transfers);
        setSettings(snap.settings);
        setMetadata(snap.metadata);
        if (!snap.settings.pinEnabled) {
          setPinUnlocked(true);
        }
      } catch (err) {
        if (!alive) return;
        setDbError(err instanceof Error ? err.message : 'Gagal mengakses database lokal.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Sync dark mode class on <html> + theme-color meta for mobile status bar
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#0B1120' : '#059669');
    }
  }, [settings.theme]);

  const walletBalances = useMemo(
    () => calculateWalletBalances(wallets, transactions, transfers),
    [wallets, transactions, transfers],
  );

  // Default fallback report for printing if user hits Cmd+P outside Statistics
  const printReport = useMemo(
    () => activeReport ?? calculateMonthlyReport(transactions, categories),
    [activeReport, transactions, categories],
  );

  // === Handlers ===
  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const next = {...settings, ...partial};
    setSettings(next);
    try {
      await updateSettings(partial);
    } catch {
      pushToast('Gagal menyimpan pengaturan ke perangkat.', 'error');
    }
  };

  const handleToggleTheme = () => {
    handleUpdateSettings({theme: settings.theme === 'dark' ? 'light' : 'dark'});
  };

  const openAddTx = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setTxInitialType(type);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setTxInitialType(tx.type);
    setTxModalOpen(true);
  };

  const handleSaveTx = async (
    payload: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string,
  ) => {
    try {
      if (editingId) {
        const prev = transactions.find((t) => t.id === editingId);
        if (prev) {
          await updateTransaction({...prev, ...payload});
          pushToast('Transaksi berhasil diperbarui.', 'success');
        }
      } else {
        await createTransaction(payload);
        pushToast('Transaksi berhasil disimpan.', 'success');
      }
      await refreshData();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.', 'error');
      throw err;
    }
  };

  const handleDeleteTx = async (id: string) => {
    try {
      await deleteTransaction(id);
      await refreshData();
      pushToast('Transaksi dihapus.', 'info');
    } catch {
      pushToast('Gagal menghapus transaksi.', 'error');
    }
  };

  const handleSaveTransfer = async (payload: Omit<TransferRecord, 'id' | 'createdAt'>) => {
    try {
      await createTransfer(payload);
      await refreshData();
      pushToast('Transfer antar-dompet berhasil dicatat.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Gagal mencatat transfer.', 'error');
      throw err;
    }
  };

  const handleDeleteTransfer = async (id: string) => {
    try {
      await deleteTransfer(id);
      await refreshData();
      pushToast('Transfer dihapus dan saldo dikembalikan.', 'info');
    } catch {
      pushToast('Gagal menghapus transfer.', 'error');
    }
  };

  const handleSaveCategory = async (
    data: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => {
    try {
      await saveCategory(data);
      await refreshData();
      pushToast('Kategori disimpan.', 'success');
    } catch {
      pushToast('Gagal menyimpan kategori.', 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteCategory(id);
      await refreshData();
      pushToast('Kategori dihapus.', 'info');
    } catch {
      pushToast('Gagal menghapus kategori.', 'error');
    }
  };

  const handleSaveWallet = async (
    data: Omit<WalletRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => {
    try {
      await saveWallet(data);
      await refreshData();
      pushToast('Dompet disimpan.', 'success');
    } catch {
      pushToast('Gagal menyimpan dompet.', 'error');
    }
  };

  const handleDeleteWallet = async (id: string) => {
    try {
      await deleteWallet(id);
      await refreshData();
      pushToast('Dompet dihapus.', 'info');
    } catch {
      pushToast('Gagal menghapus dompet.', 'error');
    }
  };

  const handleSaveBudget = async (
    data: Omit<BudgetRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => {
    try {
      await saveBudget(data);
      await refreshData();
      pushToast('Anggaran disimpan.', 'success');
    } catch {
      pushToast('Gagal menyimpan anggaran.', 'error');
    }
  };

  const handleDeleteBudget = async (id: string) => {
    try {
      await deleteBudget(id);
      await refreshData();
      pushToast('Anggaran dihapus.', 'info');
    } catch {
      pushToast('Gagal menghapus anggaran.', 'error');
    }
  };

  const handleResetAll = async () => {
    await resetAllData();
    await refreshData();
    setPinUnlocked(true);
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
        <p className="text-sm font-medium">Membuka database lokal...</p>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="max-w-sm w-full rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-6 text-center space-y-3">
          <h1 className="text-base font-semibold text-[var(--text-primary)]">
            Database Tidak Dapat Diakses
          </h1>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{dbError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  if (settings.pinEnabled && !pinUnlocked) {
    return (
      <PinLockScreen
        appName={settings.appName}
        pinSalt={settings.pinSalt}
        pinHash={settings.pinHash}
        onUnlocked={() => setPinUnlocked(true)}
      />
    );
  }

  return (
    <>
      <div className="no-print min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[var(--bg-surface)] border-r border-[var(--border-color)] z-30">
          <div className="px-5 py-5 border-b border-[var(--border-color)]">
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)] block truncate">
              {settings.appName}
            </span>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[var(--border-color)] space-y-2.5">
            <button
              type="button"
              onClick={() => openAddTx('expense')}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Catat Transaksi
            </button>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {settings.theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
            </button>
          </div>
        </aside>

        {/* Main Content Wrapper */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
          {/* Mobile Compact Top Header (<= 56px + safe-area) */}
          <header className="lg:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-color)] pt-safe">
            <div className="h-14 px-4 flex items-center justify-between gap-4">
              <span className="text-base font-bold tracking-tight text-[var(--text-primary)] truncate">
                {settings.appName}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleTheme}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  aria-label="Ganti tema"
                >
                  {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openAddTx('expense')}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white"
                  aria-label="Tambah transaksi"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Offline Notice Banner (only when offline) */}
          {!isOnline && (
            <div className="bg-amber-600 text-white px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Mode Offline — Data tersimpan lokal di perangkat Anda.</span>
            </div>
          )}

          {/* Active Page */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10">
            {activeTab === 'dashboard' && (
              <DashboardPage
                transactions={transactions}
                categories={categories}
                wallets={wallets}
                transfers={transfers}
                budgets={budgets}
                settings={settings}
                onAddTransaction={openAddTx}
                onEditTransaction={openEditTx}
                onGoToTransactions={() => setActiveTab('transactions')}
                onGoToReports={() => setActiveTab('statistics')}
                onToggleHideBalance={() =>
                  handleUpdateSettings({hideBalance: !settings.hideBalance})
                }
              />
            )}
            {activeTab === 'transactions' && (
              <TransactionsPage
                transactions={transactions}
                transfers={transfers}
                categories={categories}
                wallets={wallets}
                settings={settings}
                onAddTransaction={openAddTx}
                onEditTransaction={openEditTx}
                onDeleteTransaction={handleDeleteTx}
                onAddTransfer={() => setTransferModalOpen(true)}
                onDeleteTransfer={handleDeleteTransfer}
              />
            )}
            {activeTab === 'statistics' && (
              <StatisticsPage
                transactions={transactions}
                categories={categories}
                settings={settings}
                onReportChange={setActiveReport}
                onToast={pushToast}
              />
            )}
            {activeTab === 'budgets' && (
              <BudgetsPage
                budgets={budgets}
                transactions={transactions}
                categories={categories}
                settings={settings}
                onSaveBudget={handleSaveBudget}
                onDeleteBudget={handleDeleteBudget}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsPage
                settings={settings}
                metadata={metadata}
                categories={categories}
                wallets={wallets}
                transactions={transactions}
                transfers={transfers}
                onUpdateSettings={handleUpdateSettings}
                onSaveCategory={handleSaveCategory}
                onDeleteCategory={handleDeleteCategory}
                onSaveWallet={handleSaveWallet}
                onDeleteWallet={handleDeleteWallet}
                onAddTransfer={() => setTransferModalOpen(true)}
                onResetAllData={handleResetAll}
                onAfterRestore={refreshData}
                onToast={pushToast}
              />
            )}
          </main>
        </div>

        {/* Mobile Bottom Tab Bar (5 tabs, safe-area compliant) */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-color)] pb-safe"
          aria-label="Navigasi utama"
        >
          <div className="grid grid-cols-5 h-[60px]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                  <span className="text-[10px] font-medium tracking-tight truncate max-w-full px-0.5">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Modals */}
        <TransactionFormModal
          open={txModalOpen}
          initialType={txInitialType}
          editingTransaction={editingTx}
          categories={categories}
          wallets={wallets}
          currency={settings.currency}
          onClose={() => setTxModalOpen(false)}
          onSave={handleSaveTx}
        />

        <TransferFormModal
          open={transferModalOpen}
          walletBalances={walletBalances}
          currency={settings.currency}
          onClose={() => setTransferModalOpen(false)}
          onSave={handleSaveTransfer}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>

      {/* Dedicated A4 Offline Print / Save-as-PDF Surface */}
      <PrintReportView report={printReport} settings={settings} />
    </>
  );
}
