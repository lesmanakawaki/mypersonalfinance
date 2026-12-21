import {
  ArrowLeftRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {CategoryIcon} from '../components/IconPicker';
import {ConfirmModal, EmptyState} from '../components/UI';
import type {
  AppSettings,
  CategoryRecord,
  TransactionRecord,
  TransactionType,
  TransferRecord,
  WalletRecord,
} from '../types/finance';
import {formatDate, formatRupiah, parseNumericInput} from '../utils/format';

export function TransactionsPage({
  transactions,
  transfers,
  categories,
  wallets,
  settings,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onAddTransfer,
  onDeleteTransfer,
}: {
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  categories: CategoryRecord[];
  wallets: WalletRecord[];
  settings: AppSettings;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onDeleteTransaction: (id: string) => Promise<void>;
  onAddTransfer: () => void;
  onDeleteTransfer: (id: string) => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<'transactions' | 'transfers'>('transactions');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>(
    'date_desc',
  );
  const [deleteTxTarget, setDeleteTxTarget] = useState<TransactionRecord | null>(null);
  const [deleteTrTarget, setDeleteTrTarget] = useState<TransferRecord | null>(null);

  const cur = settings.currency;
  const activeFilterCount = [
    typeFilter !== 'all',
    categoryFilter !== 'all',
    walletFilter !== 'all',
    Boolean(dateFrom),
    Boolean(dateTo),
    Boolean(minAmount),
    Boolean(maxAmount),
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setWalletFilter('all');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('date_desc');
  };

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount ? parseNumericInput(minAmount) : null;
    const maxVal = maxAmount ? parseNumericInput(maxAmount) : null;

    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (walletFilter !== 'all' && tx.walletId !== walletFilter) return false;
      if (dateFrom && tx.transactionDate < dateFrom) return false;
      if (dateTo && tx.transactionDate > dateTo) return false;
      if (minVal !== null && minVal > 0 && tx.amount < minVal) return false;
      if (maxVal !== null && maxVal > 0 && tx.amount > maxVal) return false;

      if (q) {
        const hay = [
          tx.description,
          tx.notes,
          tx.categoryNameSnapshot,
          tx.walletNameSnapshot,
          tx.paymentMethod,
          tx.transactionDate,
          tx.type === 'income' ? 'pemasukan' : 'pengeluaran',
          String(tx.amount),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'amount_desc') return b.amount - a.amount;
      if (sortBy === 'amount_asc') return a.amount - b.amount;
      const ka = `${a.transactionDate}T${a.transactionTime}`;
      const kb = `${b.transactionDate}T${b.transactionTime}`;
      return sortBy === 'date_asc' ? ka.localeCompare(kb) : kb.localeCompare(ka);
    });
    return list;
  }, [
    transactions,
    search,
    typeFilter,
    categoryFilter,
    walletFilter,
    dateFrom,
    dateTo,
    minAmount,
    maxAmount,
    sortBy,
  ]);

  const filteredIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const filteredExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Transaksi</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {transactions.length} transaksi · {transfers.length} transfer antar-dompet
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAddTransfer}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Transfer
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] max-w-sm">
        <button
          type="button"
          onClick={() => setSubTab('transactions')}
          className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
            subTab === 'transactions'
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          Daftar Transaksi
        </button>
        <button
          type="button"
          onClick={() => setSubTab('transfers')}
          className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
            subTab === 'transfers'
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          Transfer Dompet
        </button>
      </div>

      {subTab === 'transactions' ? (
        <>
          {/* Search & Filter Toolbar */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari deskripsi, kategori, nominal, metode..."
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  showFilters || activeFilterCount > 0
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                    : 'border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Filter</span>
                {activeFilterCount > 0 && <span className="font-num">({activeFilterCount})</span>}
              </button>
            </div>

            {showFilters && (
              <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Jenis</label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">Semua jenis</option>
                    <option value="expense">Pengeluaran</option>
                    <option value="income">Pemasukan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Kategori</label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">Semua kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type === 'income' ? 'Masuk' : 'Keluar'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Dompet</label>
                  <select
                    value={walletFilter}
                    onChange={(e) => setWalletFilter(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="all">Semua dompet</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Urutkan</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="date_desc">Tanggal terbaru</option>
                    <option value="date_asc">Tanggal terlama</option>
                    <option value="amount_desc">Nominal terbesar</option>
                    <option value="amount_asc">Nominal terkecil</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Dari Tanggal</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Sampai Tanggal</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Nominal Min</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Nominal Maks</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value.replace(/\D/g, ''))}
                    placeholder="Tanpa batas"
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Filter
                  </button>
                </div>
              </div>
            )}

            {/* Filtered Summary Line */}
            {filteredTransactions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)] text-xs">
                <span className="text-[var(--text-muted)]">
                  Menampilkan {filteredTransactions.length} transaksi
                </span>
                <div className="flex items-center gap-3 font-num">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    +{formatRupiah(filteredIncome, {currency: cur})}
                  </span>
                  <span className="text-red-600 dark:text-red-400">
                    -{formatRupiah(filteredExpense, {currency: cur})}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Transaction List */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] overflow-hidden">
            {filteredTransactions.length === 0 ? (
              <EmptyState
                icon={<Search className="w-6 h-6" />}
                title={transactions.length === 0 ? 'Belum ada transaksi' : 'Tidak ada transaksi yang cocok'}
                description={
                  transactions.length === 0
                    ? 'Tambahkan pemasukan atau pengeluaran pertama Anda.'
                    : 'Coba ubah kata kunci pencarian atau reset filter yang aktif.'
                }
                actionLabel={transactions.length === 0 ? 'Tambah Transaksi' : 'Reset Filter'}
                onAction={transactions.length === 0 ? () => onAddTransaction('expense') : resetFilters}
              />
            ) : (
              <ul className="divide-y divide-[var(--border-color)]">
                {filteredTransactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{backgroundColor: tx.categoryColorSnapshot || '#64748B'}}
                    >
                      <CategoryIcon name={tx.categoryIconSnapshot} className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                        {tx.categoryNameSnapshot} · {formatDate(tx.transactionDate, settings.dateFormat)}{' '}
                        {tx.transactionTime} · {tx.walletNameSnapshot} · {tx.paymentMethod}
                      </p>
                      {tx.notes && (
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {tx.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                      <span
                        className={`text-sm font-semibold font-num mr-1 ${
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatRupiah(tx.amount, {currency: cur})}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                        aria-label="Edit transaksi"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTxTarget(tx)}
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                        aria-label="Hapus transaksi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] overflow-hidden">
          {transfers.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight className="w-6 h-6" />}
              title="Belum ada transfer antar-dompet"
              description="Gunakan fitur transfer saat memindahkan saldo antar dompet agar laporan pemasukan dan pengeluaran tetap akurat."
              actionLabel="Transfer Sekarang"
              onAction={onAddTransfer}
            />
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {transfers.map((tr) => (
                <li
                  key={tr.id}
                  className="flex items-center gap-3 px-4 sm:px-5 py-3.5"
                >
                  <span className="w-10 h-10 rounded-xl bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] flex items-center justify-center shrink-0">
                    <ArrowLeftRight className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {tr.fromWalletNameSnapshot} → {tr.toWalletNameSnapshot}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {formatDate(tr.transferDate, settings.dateFormat)} {tr.transferTime} · {tr.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold font-num text-[var(--accent-blue)]">
                      {formatRupiah(tr.amount, {currency: cur})}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTrTarget(tr)}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                      aria-label="Hapus transfer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTxTarget)}
        title="Hapus Transaksi?"
        description={
          deleteTxTarget
            ? `Transaksi "${deleteTxTarget.description}" sebesar ${formatRupiah(deleteTxTarget.amount, {currency: cur})} akan dihapus permanen dari database.`
            : ''
        }
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleteTxTarget(null)}
        onConfirm={async () => {
          if (!deleteTxTarget) return;
          await onDeleteTransaction(deleteTxTarget.id);
          setDeleteTxTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTrTarget)}
        title="Hapus Transfer?"
        description={
          deleteTrTarget
            ? `Transfer ${deleteTrTarget.fromWalletNameSnapshot} → ${deleteTrTarget.toWalletNameSnapshot} sebesar ${formatRupiah(deleteTrTarget.amount, {currency: cur})} akan dihapus dan saldo kedua dompet dikembalikan.`
            : ''
        }
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleteTrTarget(null)}
        onConfirm={async () => {
          if (!deleteTrTarget) return;
          await onDeleteTransfer(deleteTrTarget.id);
          setDeleteTrTarget(null);
        }}
      />
    </div>
  );
}
