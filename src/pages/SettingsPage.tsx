import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  Database,
  Download,
  Lock,
  Moon,
  Pencil,
  Plus,
  Shield,
  Sun,
  Tag,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {CategoryIcon, COLOR_OPTIONS, ICON_OPTIONS} from '../components/IconPicker';
import {ConfirmModal, CurrencyInput, PWAInstallButton, SheetModal} from '../components/UI';
import {
  downloadJsonBackup,
  parseAndValidateBackupFile,
  safeRestoreFromPayload,
} from '../services/backup';
import {calculateWalletBalances} from '../services/calculations';
import {estimateStorageUsage} from '../services/database';
import {exportTransactionsToCSV} from '../services/export';
import type {
  AppMetadata,
  AppSettings,
  BackupPayload,
  CategoryRecord,
  DateFormatMode,
  TransactionRecord,
  TransactionType,
  TransferRecord,
  WalletRecord,
  WalletType,
} from '../types/finance';
import {generateSalt, hashPin, verifyPin} from '../utils/crypto';
import {APP_VERSION, formatDate, formatRupiah} from '../utils/format';
import {validateCategoryInput, validateWalletInput} from '../utils/validation';

type SubPage = 'main' | 'categories' | 'wallets' | 'backup' | 'security';

export function SettingsPage({
  settings,
  metadata,
  categories,
  wallets,
  transactions,
  transfers,
  onUpdateSettings,
  onSaveCategory,
  onDeleteCategory,
  onSaveWallet,
  onDeleteWallet,
  onAddTransfer,
  onResetAllData,
  onAfterRestore,
  onToast,
}: {
  settings: AppSettings;
  metadata: AppMetadata;
  categories: CategoryRecord[];
  wallets: WalletRecord[];
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveCategory: (
    data: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onSaveWallet: (
    data: Omit<WalletRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => Promise<void>;
  onDeleteWallet: (id: string) => Promise<void>;
  onAddTransfer: () => void;
  onResetAllData: () => Promise<void>;
  onAfterRestore: () => Promise<void>;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [subPage, setSubPage] = useState<SubPage>('main');
  const [storage, setStorage] = useState<{usedBytes: number; quotaBytes: number} | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Profile fields
  const [appNameDraft, setAppNameDraft] = useState(settings.appName);
  const [ownerNameDraft, setOwnerNameDraft] = useState(settings.ownerName);

  // Category modal state
  const [catTab, setCatTab] = useState<TransactionType>('expense');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryRecord | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Utensils');
  const [catColor, setCatColor] = useState(COLOR_OPTIONS[0]);
  const [catActive, setCatActive] = useState(true);
  const [catError, setCatError] = useState('');
  const [deleteCatTarget, setDeleteCatTarget] = useState<CategoryRecord | null>(null);

  // Wallet modal state
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletRecord | null>(null);
  const [walletName, setWalletName] = useState('');
  const [walletType, setWalletType] = useState<WalletType>('bank');
  const [walletInitial, setWalletInitial] = useState(0);
  const [walletColor, setWalletColor] = useState('#2563EB');
  const [walletIcon, setWalletIcon] = useState('Landmark');
  const [walletError, setWalletError] = useState('');
  const [deleteWalletTarget, setDeleteWalletTarget] = useState<WalletRecord | null>(null);

  // Backup/Restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(null);
  const [restoring, setRestoring] = useState(false);

  // PIN Security state
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    setAppNameDraft(settings.appName);
    setOwnerNameDraft(settings.ownerName);
  }, [settings.appName, settings.ownerName]);

  useEffect(() => {
    estimateStorageUsage().then(setStorage);
  }, [transactions.length]);

  const walletBalances = useMemo(
    () => calculateWalletBalances(wallets, transactions, transfers),
    [wallets, transactions, transfers],
  );

  const cur = settings.currency;

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // === Category Handlers ===
  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatIcon(catTab === 'income' ? 'Briefcase' : 'Utensils');
    setCatColor(COLOR_OPTIONS[0]);
    setCatActive(true);
    setCatError('');
    setCatModalOpen(true);
  };

  const openEditCategory = (c: CategoryRecord) => {
    setEditingCat(c);
    setCatTab(c.type);
    setCatName(c.name);
    setCatIcon(c.icon);
    setCatColor(c.color);
    setCatActive(c.isActive);
    setCatError('');
    setCatModalOpen(true);
  };

  const handleSaveCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCategoryInput(
      {name: catName, type: catTab, color: catColor, icon: catIcon},
      categories,
      editingCat?.id,
    );
    if (!check.valid) {
      setCatError(check.errors.name || 'Data kategori tidak valid.');
      return;
    }
    await onSaveCategory({
      id: editingCat?.id,
      name: catName,
      type: catTab,
      icon: catIcon,
      color: catColor,
      isActive: catActive,
      isSystem: editingCat?.isSystem ?? false,
    });
    setCatModalOpen(false);
  };

  // === Wallet Handlers ===
  const openAddWallet = () => {
    setEditingWallet(null);
    setWalletName('');
    setWalletType('bank');
    setWalletInitial(0);
    setWalletColor('#2563EB');
    setWalletIcon('Landmark');
    setWalletError('');
    setWalletModalOpen(true);
  };

  const openEditWallet = (w: WalletRecord) => {
    setEditingWallet(w);
    setWalletName(w.name);
    setWalletType(w.type);
    setWalletInitial(w.initialBalance);
    setWalletColor(w.color);
    setWalletIcon(w.icon);
    setWalletError('');
    setWalletModalOpen(true);
  };

  const handleSaveWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateWalletInput(
      {name: walletName, initialBalance: walletInitial},
      wallets,
      editingWallet?.id,
    );
    if (!check.valid) {
      setWalletError(check.errors.name || check.errors.initialBalance || 'Data dompet tidak valid.');
      return;
    }
    await onSaveWallet({
      id: editingWallet?.id,
      name: walletName,
      type: walletType,
      initialBalance: walletInitial,
      color: walletColor,
      icon: walletIcon,
    });
    setWalletModalOpen(false);
  };

  // === Backup / Restore ===
  const handleExportBackup = async () => {
    try {
      const {filename} = await downloadJsonBackup();
      await onAfterRestore();
      onToast(`Backup berhasil disimpan: ${filename}`, 'success');
    } catch {
      onToast('Gagal membuat file backup JSON.', 'error');
    }
  };

  const handlePickBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = await parseAndValidateBackupFile(file);
    if (!result.valid || !result.payload) {
      onToast(result.error || 'File backup tidak valid.', 'error');
      return;
    }
    setPendingRestore(result.payload);
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      await safeRestoreFromPayload(pendingRestore);
      await onAfterRestore();
      setPendingRestore(null);
      onToast('Database berhasil dipulihkan dari backup.', 'success');
    } catch {
      onToast('Gagal memulihkan data dari backup.', 'error');
    } finally {
      setRestoring(false);
    }
  };

  // === PIN Security ===
  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (settings.pinEnabled) {
      const ok = await verifyPin(oldPin, settings.pinSalt, settings.pinHash);
      if (!ok) {
        setPinError('PIN lama salah.');
        return;
      }
    }
    if (!/^\d{4,6}$/.test(newPin)) {
      setPinError('PIN harus berupa 4 sampai 6 digit angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Konfirmasi PIN tidak cocok.');
      return;
    }
    const salt = generateSalt(16);
    const hash = await hashPin(newPin, salt);
    await onUpdateSettings({pinEnabled: true, pinSalt: salt, pinHash: hash});
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    onToast('PIN keamanan aplikasi aktif.', 'success');
  };

  const handleDisablePin = async () => {
    setPinError('');
    const ok = await verifyPin(oldPin, settings.pinSalt, settings.pinHash);
    if (!ok) {
      setPinError('Masukkan PIN lama dengan benar untuk menonaktifkan.');
      return;
    }
    await onUpdateSettings({pinEnabled: false, pinSalt: '', pinHash: ''});
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    onToast('PIN aplikasi dinonaktifkan.', 'info');
  };

  // === Sub-Page Back Header ===
  const BackHeader = ({title, right}: {title: string; right?: React.ReactNode}) => (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setSubPage('main')}
          className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] shrink-0"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg font-bold text-[var(--text-primary)] truncate">{title}</h1>
      </div>
      {right}
    </div>
  );

  // ===== SUBPAGE: CATEGORIES =====
  if (subPage === 'categories') {
    const filteredCats = categories.filter((c) => c.type === catTab);
    return (
      <div className="space-y-4">
        <BackHeader
          title="Manajemen Kategori"
          right={
            <button
              type="button"
              onClick={openAddCategory}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          }
        />

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] max-w-xs">
          <button
            type="button"
            onClick={() => setCatTab('expense')}
            className={`min-h-[40px] rounded-lg text-sm font-medium ${
              catTab === 'expense'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setCatTab('income')}
            className={`min-h-[40px] rounded-lg text-sm font-medium ${
              catTab === 'income'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Pemasukan
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] divide-y divide-[var(--border-color)]">
          {filteredCats.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                  c.isActive ? '' : 'opacity-45'
                }`}
                style={{backgroundColor: c.color}}
              >
                <CategoryIcon name={c.icon} className="w-4 h-4" />
              </span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${c.isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] line-through'}`}>
                  {c.name}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {c.isActive ? 'Aktif' : 'Nonaktif'} ·{' '}
                  {transactions.filter((t) => t.categoryId === c.id).length} transaksi
                </p>
              </div>
              <button
                type="button"
                onClick={() => openEditCategory(c)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                aria-label="Edit kategori"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteCatTarget(c)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                aria-label="Hapus kategori"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <SheetModal
          open={catModalOpen}
          title={editingCat ? 'Edit Kategori' : 'Tambah Kategori'}
          onClose={() => setCatModalOpen(false)}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleSaveCategorySubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama Kategori
              </label>
              <input
                type="text"
                maxLength={40}
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  setCatError('');
                }}
                placeholder="Contoh: Kopi & Nongkrong"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
              />
              {catError && <p className="mt-1 text-xs text-red-600">{catError}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Warna
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCatColor(hex)}
                    className={`w-8 h-8 rounded-full transition-transform ${
                      catColor === hex ? 'ring-2 ring-offset-2 ring-[var(--text-primary)] scale-105' : ''
                    }`}
                    style={{backgroundColor: hex}}
                    aria-label={`Pilih warna ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Ikon
              </label>
              <div className="grid grid-cols-7 gap-1.5 max-h-36 overflow-y-auto">
                {ICON_OPTIONS.map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setCatIcon(iconName)}
                    className={`h-10 rounded-xl flex items-center justify-center border transition-colors ${
                      catIcon === iconName
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                        : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                    aria-label={iconName}
                  >
                    <CategoryIcon name={iconName} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between py-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <span>Kategori aktif digunakan</span>
              <input
                type="checkbox"
                checked={catActive}
                onChange={(e) => setCatActive(e.target.checked)}
                className="w-5 h-5 accent-emerald-600"
              />
            </label>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="flex-1 min-h-[46px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-[2] min-h-[46px] rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold"
              >
                Simpan Kategori
              </button>
            </div>
          </form>
        </SheetModal>

        <ConfirmModal
          open={Boolean(deleteCatTarget)}
          title="Hapus Kategori?"
          description="Menghapus kategori tidak akan merusak riwayat transaksi lama karena nama kategori lama tetap tersimpan sebagai arsip transaksi."
          confirmLabel="Hapus"
          danger
          onCancel={() => setDeleteCatTarget(null)}
          onConfirm={async () => {
            if (!deleteCatTarget) return;
            await onDeleteCategory(deleteCatTarget.id);
            setDeleteCatTarget(null);
          }}
        />
      </div>
    );
  }

  // ===== SUBPAGE: WALLETS =====
  if (subPage === 'wallets') {
    return (
      <div className="space-y-4">
        <BackHeader
          title="Dompet & Sumber Dana"
          right={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddTransfer}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Transfer
              </button>
              <button
                type="button"
                onClick={openAddWallet}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tambah
              </button>
            </div>
          }
        />

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Rumus saldo: Saldo Awal + Pemasukan − Pengeluaran + Transfer Masuk − Transfer Keluar.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {walletBalances.map((wb) => (
            <div
              key={wb.wallet.id}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{backgroundColor: wb.wallet.color}}
                  >
                    <CategoryIcon name={wb.wallet.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {wb.wallet.name}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] capitalize">
                      Saldo awal {formatRupiah(wb.wallet.initialBalance, {currency: cur})}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditWallet(wb.wallet)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    aria-label="Edit dompet"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {wallets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDeleteWalletTarget(wb.wallet)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                      aria-label="Hapus dompet"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xl font-bold font-num text-[var(--text-primary)]">
                {formatRupiah(wb.balance, {currency: cur})}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[var(--border-color)] text-[11px] font-num text-[var(--text-secondary)]">
                <span>Masuk: +{formatRupiah(wb.income + wb.transferIn, {currency: cur})}</span>
                <span className="text-right">
                  Keluar: -{formatRupiah(wb.expense + wb.transferOut, {currency: cur})}
                </span>
              </div>
            </div>
          ))}
        </div>

        <SheetModal
          open={walletModalOpen}
          title={editingWallet ? 'Edit Dompet' : 'Tambah Dompet'}
          onClose={() => setWalletModalOpen(false)}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleSaveWalletSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Nama Dompet
              </label>
              <input
                type="text"
                maxLength={40}
                value={walletName}
                onChange={(e) => {
                  setWalletName(e.target.value);
                  setWalletError('');
                }}
                placeholder="Contoh: BCA, Mandiri, Dompet Harian"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Tipe Dompet
              </label>
              <select
                value={walletType}
                onChange={(e) => {
                  const t = e.target.value as WalletType;
                  setWalletType(t);
                  setWalletIcon(t === 'cash' ? 'Banknote' : t === 'bank' ? 'Landmark' : t === 'ewallet' ? 'Smartphone' : 'Wallet');
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="cash">Uang Tunai</option>
                <option value="bank">Rekening Bank</option>
                <option value="ewallet">E-Wallet</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Saldo Awal
              </label>
              <CurrencyInput value={walletInitial} onChange={setWalletInitial} currency={cur} />
              {walletError && <p className="mt-1 text-xs text-red-600">{walletError}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Warna Dompet
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.slice(0, 12).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setWalletColor(hex)}
                    className={`w-8 h-8 rounded-full ${
                      walletColor === hex ? 'ring-2 ring-offset-2 ring-[var(--text-primary)]' : ''
                    }`}
                    style={{backgroundColor: hex}}
                    aria-label={hex}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                className="flex-1 min-h-[46px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-[2] min-h-[46px] rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold"
              >
                Simpan Dompet
              </button>
            </div>
          </form>
        </SheetModal>

        <ConfirmModal
          open={Boolean(deleteWalletTarget)}
          title="Hapus Dompet?"
          description="Menghapus dompet akan mengeluarkannya dari daftar sumber dana aktif. Pastikan tidak ada transaksi penting yang masih bergantung padanya."
          confirmLabel="Hapus"
          danger
          onCancel={() => setDeleteWalletTarget(null)}
          onConfirm={async () => {
            if (!deleteWalletTarget) return;
            await onDeleteWallet(deleteWalletTarget.id);
            setDeleteWalletTarget(null);
          }}
        />
      </div>
    );
  }

  // ===== SUBPAGE: BACKUP & RESTORE =====
  if (subPage === 'backup') {
    return (
      <div className="space-y-4">
        <BackHeader title="Backup & Restore Data" />

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Export Backup JSON</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Simpan salinan lengkap seluruh transaksi, kategori, dompet, saldo awal, transfer, anggaran, dan pengaturan dalam satu file JSON lokal.
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-2">
              Backup terakhir:{' '}
              {settings.lastBackupAt
                ? formatDate(settings.lastBackupAt.slice(0, 10), settings.dateFormat)
                : 'Belum pernah'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Download Backup JSON
            </button>
            <button
              type="button"
              onClick={() => {
                const name = exportTransactionsToCSV(transactions);
                onToast(`CSV diunduh: ${name}`, 'success');
              }}
              className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Download className="w-4 h-4" />
              Export Transaksi CSV
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Restore dari File JSON</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Aplikasi akan memvalidasi struktur file, menampilkan ringkasan isi data, dan membuat backup sementara sebelum menimpa database.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handlePickBackupFile}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] inline-flex items-center gap-2 px-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-sm font-medium text-[var(--text-primary)]"
          >
            <Upload className="w-4 h-4" />
            Pilih File Backup JSON
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Catatan Penting (Android & iOS)</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
            Seluruh data disimpan secara lokal di browser (IndexedDB). Pada Safari iOS atau saat penyimpanan perangkat penuh, sistem operasi dapat menghapus cache browser yang tidak di-backup. Lakukan backup JSON secara rutin ke folder Files atau iCloud/Drive pribadi Anda.
          </p>
        </div>

        <SheetModal
          open={Boolean(pendingRestore)}
          title="Konfirmasi Restore Data"
          onClose={() => setPendingRestore(null)}
          maxWidth="max-w-md"
        >
          {pendingRestore && (
            <div className="space-y-4 text-sm">
              <p className="text-[var(--text-secondary)] text-xs leading-relaxed">
                File backup valid ditemukan. Memulihkan backup akan mengganti data saat ini di perangkat Anda.
              </p>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-4 space-y-1.5 text-xs font-num">
                <p>Versi backup: {pendingRestore.backupVersion}</p>
                <p>Tanggal export: {pendingRestore.exportedAt.slice(0, 10)}</p>
                <p>Transaksi: {pendingRestore.data.transactions.length}</p>
                <p>Kategori: {pendingRestore.data.categories.length}</p>
                <p>Dompet: {pendingRestore.data.wallets.length}</p>
                <p>Transfer: {pendingRestore.data.transfers.length}</p>
                <p>Anggaran: {pendingRestore.data.budgets.length}</p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="flex-1 min-h-[46px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={restoring}
                  onClick={handleConfirmRestore}
                  className="flex-[2] min-h-[46px] rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {restoring ? 'Memulihkan...' : 'Pulihkan Sekarang'}
                </button>
              </div>
            </div>
          )}
        </SheetModal>
      </div>
    );
  }

  // ===== SUBPAGE: SECURITY / PIN =====
  if (subPage === 'security') {
    return (
      <div className="space-y-4">
        <BackHeader title="Keamanan & PIN Aplikasi" />

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Status PIN: {settings.pinEnabled ? 'Aktif' : 'Nonaktif'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                PIN diverifikasi menggunakan SHA-256 dengan salt acak (Web Crypto API) dan tidak pernah disimpan dalam bentuk teks biasa.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePin} className="space-y-3 pt-2 border-t border-[var(--border-color)]">
            {settings.pinEnabled && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  PIN Lama
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan PIN lama"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3.5 text-sm font-num text-[var(--text-primary)]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {settings.pinEnabled ? 'PIN Baru (4–6 digit)' : 'Buat PIN (4–6 digit)'}
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Contoh: 123456"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3.5 text-sm font-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Konfirmasi PIN Baru
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Ulangi PIN"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3.5 text-sm font-num text-[var(--text-primary)]"
              />
            </div>

            {pinError && <p className="text-xs text-red-600 dark:text-red-400">{pinError}</p>}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                className="min-h-[46px] px-5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold"
              >
                {settings.pinEnabled ? 'Ganti PIN' : 'Aktifkan PIN'}
              </button>
              {settings.pinEnabled && (
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="min-h-[46px] px-4 rounded-xl border border-red-500/40 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-500/10"
                >
                  Nonaktifkan PIN
                </button>
              )}
            </div>
          </form>

          <p className="text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-color)] leading-relaxed">
            Pemberitahuan privasi: PIN aplikasi berfungsi sebagai pengunci antarmuka, bukan pengganti enkripsi penuh database perangkat. Pemulihan jika lupa PIN dapat dilakukan melalui data backup JSON.
          </p>
        </div>
      </div>
    );
  }

  // ===== MAIN SETTINGS PAGE =====
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Pengaturan</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          Kelola tema, kategori, dompet, backup offline, dan keamanan
        </p>
      </div>

      {/* PWA Install Card */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Install ke Layar Utama</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Dukung Android Chrome & iOS Safari untuk akses penuh tanpa internet.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Theme & Display */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Tampilan & Preferensi</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Tema Aplikasi</p>
            <p className="text-xs text-[var(--text-muted)]">Tersimpan otomatis di perangkat</p>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] shrink-0">
            <button
              type="button"
              onClick={() => onUpdateSettings({theme: 'light'})}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                settings.theme === 'light'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({theme: 'dark'})}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                settings.theme === 'dark'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-color)]">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Nama Aplikasi</label>
            <input
              type="text"
              value={appNameDraft}
              onChange={(e) => setAppNameDraft(e.target.value)}
              onBlur={() => {
                const v = appNameDraft.trim() || 'My Personal Finance';
                if (v !== settings.appName) onUpdateSettings({appName: v});
              }}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Nama Pemilik</label>
            <input
              type="text"
              value={ownerNameDraft}
              placeholder="Opsional"
              onChange={(e) => setOwnerNameDraft(e.target.value)}
              onBlur={() => {
                if (ownerNameDraft.trim() !== settings.ownerName) {
                  onUpdateSettings({ownerName: ownerNameDraft.trim()});
                }
              }}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Simbol Mata Uang</label>
            <select
              value={settings.currency}
              onChange={(e) => onUpdateSettings({currency: e.target.value})}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="Rp">Rp (Rupiah)</option>
              <option value="IDR ">IDR (Rupiah)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Format Tanggal</label>
            <select
              value={settings.dateFormat}
              onChange={(e) => onUpdateSettings({dateFormat: e.target.value as DateFormatMode})}
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="DD MMM YYYY">21 Des 2026</option>
              <option value="DD/MM/YYYY">21/12/2026</option>
              <option value="YYYY-MM-DD">2026-12-21</option>
            </select>
          </div>
        </div>
      </section>

      {/* Management Links */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] divide-y divide-[var(--border-color)]">
        {[
          {
            key: 'categories' as SubPage,
            icon: Tag,
            title: 'Manajemen Kategori',
            desc: `${categories.length} kategori pengeluaran & pemasukan`,
          },
          {
            key: 'wallets' as SubPage,
            icon: Wallet,
            title: 'Dompet & Sumber Dana',
            desc: `${wallets.length} dompet aktif · atur saldo awal & transfer`,
          },
          {
            key: 'backup' as SubPage,
            icon: Database,
            title: 'Backup & Restore Data',
            desc: settings.lastBackupAt
              ? `Terakhir backup ${formatDate(settings.lastBackupAt.slice(0, 10), settings.dateFormat)}`
              : 'Simpan & pulihkan database JSON offline',
          },
          {
            key: 'security' as SubPage,
            icon: Lock,
            title: 'Keamanan & PIN Aplikasi',
            desc: settings.pinEnabled ? 'PIN aktif melindungi layar aplikasi' : 'Opsional — nonaktif',
          },
        ].map((row) => (
          <button
            key={row.key}
            type="button"
            onClick={() => setSubPage(row.key)}
            className="w-full flex items-center gap-3.5 px-5 py-4 hover:bg-[var(--bg-subtle)] transition-colors text-left"
          >
            <span className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
              <row.icon className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)]">{row.title}</p>
              <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{row.desc}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          </button>
        ))}
      </section>

      {/* App Info & Danger Zone */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Versi Aplikasi</span>
          <span className="font-num font-medium text-[var(--text-primary)]">
            {metadata.appVersion || APP_VERSION}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Penyimpanan Lokal (IndexedDB)</span>
          <span className="font-num font-medium text-[var(--text-primary)]">
            {storage ? formatBytes(storage.usedBytes) : 'Aktif'}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>Privasi</span>
          <span className="font-medium text-emerald-600 dark:text-emerald-400">
            100% Lokal · Tanpa Server
          </span>
        </div>
        <div className="pt-3 border-t border-[var(--border-color)]">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="min-h-[44px] px-4 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10 transition-colors"
          >
            Hapus Semua Data & Reset Aplikasi
          </button>
        </div>
      </section>

      <ConfirmModal
        open={resetConfirmOpen}
        title="Hapus Semua Data?"
        description="Seluruh transaksi, transfer, anggaran, dan pengaturan akan dihapus permanen dari perangkat ini. Pastikan Anda sudah membuat backup JSON terlebih dahulu."
        confirmLabel="Hapus Semua"
        danger
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={async () => {
          await onResetAllData();
          setResetConfirmOpen(false);
          onToast('Semua data direset ke kondisi awal.', 'info');
        }}
      />
    </div>
  );
}
