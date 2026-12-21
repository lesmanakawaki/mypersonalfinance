import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  Plus,
  Wallet,
} from 'lucide-react';
import {useMemo} from 'react';
import {
  CategoryDoughnutChart,
  ExpenseBarChart,
  IncomeExpenseChart,
  TrendLineChart,
} from '../components/Charts';
import {CategoryIcon} from '../components/IconPicker';
import {EmptyState} from '../components/UI';
import {calculateDashboardSummary} from '../services/calculations';
import type {
  AppSettings,
  BudgetRecord,
  CategoryRecord,
  TransactionRecord,
  TransactionType,
  TransferRecord,
  WalletRecord,
} from '../types/finance';
import {formatDate, formatMonthLabel, formatRupiah, toMonthKey} from '../utils/format';

export function DashboardPage({
  transactions,
  categories,
  wallets,
  transfers,
  budgets,
  settings,
  onAddTransaction,
  onEditTransaction,
  onGoToTransactions,
  onGoToReports,
  onToggleHideBalance,
}: {
  transactions: TransactionRecord[];
  categories: CategoryRecord[];
  wallets: WalletRecord[];
  transfers: TransferRecord[];
  budgets: BudgetRecord[];
  settings: AppSettings;
  onAddTransaction: (type: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onGoToTransactions: () => void;
  onGoToReports: () => void;
  onToggleHideBalance: () => void;
}) {
  const isDark = settings.theme === 'dark';
  const summary = useMemo(
    () => calculateDashboardSummary(transactions, categories, wallets, transfers, budgets),
    [transactions, categories, wallets, transfers, budgets],
  );

  const cur = settings.currency;
  const hidden = settings.hideBalance;
  const fmt = (val: number, signed = false) =>
    formatRupiah(val, {currency: cur, signed, hidden});
  const monthLabel = formatMonthLabel(toMonthKey());

  const hasAnyTx = transactions.length > 0;
  const hasMonthExpense = summary.monthExpense > 0;

  return (
    <div className="space-y-5">
      {/* Main Balance Hero Card */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Total Saldo{settings.ownerName ? ` · ${settings.ownerName}` : ''}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-num tracking-tight text-[var(--text-primary)] mt-1 truncate">
              {fmt(summary.totalBalance)}
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1.5">
              Periode {monthLabel} · {wallets.length} dompet aktif
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleHideBalance}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors shrink-0"
            aria-label={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            title={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
          >
            {hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-2.5 mt-5">
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>Pengeluaran</span>
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction('income')}
            className="min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
          >
            <ArrowDownLeft className="w-4 h-4 shrink-0" />
            <span>Pemasukan</span>
          </button>
          <button
            type="button"
            onClick={onGoToReports}
            className="min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Laporan</span>
          </button>
        </div>

        {/* Monthly Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-5 border-t border-[var(--border-color)]">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Pemasukan Bulan Ini</p>
            <p className="text-base sm:text-lg font-semibold font-num text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
              {fmt(summary.monthIncome)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Pengeluaran Bulan Ini</p>
            <p className="text-base sm:text-lg font-semibold font-num text-red-600 dark:text-red-400 mt-0.5 truncate">
              {fmt(summary.monthExpense)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Sisa Anggaran Bulan Ini</p>
            <p
              className={`text-base sm:text-lg font-semibold font-num mt-0.5 truncate ${
                summary.monthBudgetRemaining === null
                  ? 'text-[var(--text-secondary)]'
                  : summary.monthBudgetRemaining < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-[var(--text-primary)]'
              }`}
            >
              {summary.monthBudgetRemaining === null ? 'Belum diatur' : fmt(summary.monthBudgetRemaining)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Rasio Pengeluaran / Masuk</p>
            <p className="text-base sm:text-lg font-semibold font-num text-[var(--text-primary)] mt-0.5">
              {hidden ? '••%' : `${summary.expenseToIncomePct}%`}
            </p>
          </div>
        </div>
      </section>

      {/* Ringkasan Pengeluaran */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {label: 'Hari Ini', value: fmt(summary.todayExpense)},
          {label: 'Minggu Ini', value: fmt(summary.weekExpense)},
          {label: 'Bulan Ini', value: fmt(summary.monthExpense)},
          {label: 'Rata-rata Harian', value: fmt(summary.avgDailyExpense)},
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4"
          >
            <p className="text-xs text-[var(--text-muted)]">{item.label}</p>
            <p className="text-lg sm:text-xl font-semibold font-num text-[var(--text-primary)] mt-1 truncate">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pengeluaran 7 Hari Terakhir
            </h2>
            <span className="text-xs text-[var(--text-muted)]">Harian</span>
          </div>
          {hasAnyTx ? (
            <ExpenseBarChart data={summary.last7Days} isDark={isDark} currency={cur} height={210} />
          ) : (
            <div className="h-[210px] flex items-center justify-center text-xs text-[var(--text-muted)]">
              Belum ada data pengeluaran untuk ditampilkan.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pemasukan vs Pengeluaran
            </h2>
            <span className="text-xs text-[var(--text-muted)]">6 bulan terakhir</span>
          </div>
          {hasAnyTx ? (
            <IncomeExpenseChart data={summary.monthlySeries} isDark={isDark} currency={cur} height={210} />
          ) : (
            <div className="h-[210px] flex items-center justify-center text-xs text-[var(--text-muted)]">
              Catat pemasukan atau pengeluaran untuk melihat perbandingan.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Tren Pengeluaran Bulanan
            </h2>
            <span className="text-xs text-[var(--text-muted)]">6 bulan</span>
          </div>
          {hasAnyTx ? (
            <TrendLineChart
              data={summary.monthlySeries}
              isDark={isDark}
              currency={cur}
              height={210}
              mode="expense"
            />
          ) : (
            <div className="h-[210px] flex items-center justify-center text-xs text-[var(--text-muted)]">
              Tren bulanan akan muncul otomatis dari transaksi Anda.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Kategori Pengeluaran Terbesar
            </h2>
            <span className="text-xs text-[var(--text-muted)]">{monthLabel}</span>
          </div>
          {hasMonthExpense ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <CategoryDoughnutChart
                data={summary.topCategories}
                isDark={isDark}
                currency={cur}
                height={190}
              />
              <ul className="space-y-2.5">
                {summary.topCategories.map((cat) => (
                  <li key={cat.categoryId} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{backgroundColor: cat.color}}
                      />
                      <span className="truncate text-[var(--text-primary)]">{cat.name}</span>
                    </div>
                    <span className="font-num text-[var(--text-secondary)] shrink-0">
                      {cat.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="h-[190px] flex items-center justify-center text-xs text-[var(--text-muted)]">
              Belum ada pengeluaran bulan ini.
            </div>
          )}
        </div>
      </section>

      {/* Aktivitas Terbaru */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Aktivitas Terbaru</h2>
          {hasAnyTx && (
            <button
              type="button"
              onClick={onGoToTransactions}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary-text)] hover:underline"
            >
              Lihat semua
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {summary.recentTransactions.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-6 h-6" />}
            title="Belum ada transaksi tercatat"
            description="Mulai catat pengeluaran atau pemasukan pertama Anda. Semua data tersimpan offline di perangkat ini."
            actionLabel="Catat Transaksi Pertama"
            onAction={() => onAddTransaction('expense')}
          />
        ) : (
          <ul className="divide-y divide-[var(--border-color)]">
            {summary.recentTransactions.map((tx) => (
              <li key={tx.id}>
                <button
                  type="button"
                  onClick={() => onEditTransaction(tx)}
                  className="w-full flex items-center gap-3.5 px-5 py-3.5 hover:bg-[var(--bg-subtle)] transition-colors text-left"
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
                      {tx.categoryNameSnapshot} · {formatDate(tx.transactionDate, settings.dateFormat)} ·{' '}
                      {tx.walletNameSnapshot}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-semibold font-num ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {fmt(tx.amount)}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Subtle shortcut button if user wants quick add at bottom on mobile */}
      {hasAnyTx && (
        <div className="sm:hidden">
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <Plus className="w-4 h-4" />
            Tambah Transaksi Baru
          </button>
        </div>
      )}
    </div>
  );
}
