import {AlertTriangle, CheckCircle2, Pencil, PiggyBank, Plus, Trash2} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {CategoryIcon} from '../components/IconPicker';
import {ConfirmModal, CurrencyInput, EmptyState, SheetModal} from '../components/UI';
import {calculateBudgetUsage} from '../services/calculations';
import type {
  AppSettings,
  BudgetPeriod,
  BudgetRecord,
  CategoryRecord,
  TransactionRecord,
} from '../types/finance';
import {formatMonthLabel, formatRupiah, toMonthKey} from '../utils/format';

export function BudgetsPage({
  budgets,
  transactions,
  categories,
  settings,
  onSaveBudget,
  onDeleteBudget,
}: {
  budgets: BudgetRecord[];
  transactions: TransactionRecord[];
  categories: CategoryRecord[];
  settings: AppSettings;
  onSaveBudget: (
    data: Omit<BudgetRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
  ) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}) {
  const cur = settings.currency;
  const currentMonth = toMonthKey();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BudgetRecord | null>(null);

  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [categoryId, setCategoryId] = useState<string>('ALL');
  const [amount, setAmount] = useState(0);
  const [error, setError] = useState('');

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense' && c.isActive),
    [categories],
  );

  const usageList = useMemo(
    () => calculateBudgetUsage(budgets, transactions, categories),
    [budgets, transactions, categories],
  );

  const openCreate = () => {
    setEditing(null);
    setPeriod('monthly');
    setCategoryId('ALL');
    setAmount(0);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (b: BudgetRecord) => {
    setEditing(b);
    setPeriod(b.period);
    setCategoryId(b.categoryId ?? 'ALL');
    setAmount(b.amount);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(amount) || amount <= 0) {
      setError('Nominal anggaran harus lebih dari Rp0.');
      return;
    }
    const targetCat = categoryId === 'ALL' ? null : categoryId;
    const duplicate = budgets.find(
      (b) => b.id !== editing?.id && b.period === period && b.categoryId === targetCat,
    );
    if (duplicate) {
      setError('Anggaran untuk kategori dan periode tersebut sudah ada. Edit yang sudah ada.');
      return;
    }

    await onSaveBudget({
      id: editing?.id,
      categoryId: targetCat,
      period,
      amount,
      monthKey: 'default',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Anggaran</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Pantau batas pengeluaran untuk {formatMonthLabel(currentMonth)}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Tambah Anggaran
        </button>
      </div>

      {usageList.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
          <EmptyState
            icon={<PiggyBank className="w-6 h-6" />}
            title="Belum ada anggaran"
            description="Atur batas pengeluaran bulanan atau mingguan per kategori agar keuangan lebih terkendali."
            actionLabel="Buat Anggaran Pertama"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {usageList.map((item) => {
            const clamped = Math.min(100, Math.max(0, item.percentage));
            const barColor =
              item.status === 'exceeded'
                ? 'bg-red-600 dark:bg-red-500'
                : item.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-emerald-600 dark:bg-emerald-500';
            const statusText =
              item.status === 'exceeded'
                ? 'Melebihi batas'
                : item.status === 'warning'
                  ? 'Mendekati batas'
                  : 'Aman';
            const statusTone =
              item.status === 'exceeded'
                ? 'text-red-600 dark:text-red-400'
                : item.status === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400';

            return (
              <div
                key={item.budget.id}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{backgroundColor: item.categoryColor}}
                    >
                      <CategoryIcon name={item.categoryIcon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.categoryName}
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        {item.budget.period === 'weekly' ? 'Mingguan (Sen–Min)' : 'Bulanan'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item.budget)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      aria-label="Edit anggaran"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item.budget)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                      aria-label="Hapus anggaran"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{width: `${clamped}%`}}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className={`inline-flex items-center gap-1 font-medium ${statusTone}`}>
                      {item.status === 'safe' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {statusText}
                    </span>
                    <span className="font-num font-medium text-[var(--text-secondary)]">
                      {item.percentage}% terpakai
                    </span>
                  </div>
                </div>

                {/* Numbers */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-color)] text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Anggaran</p>
                    <p className="font-num font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                      {formatRupiah(item.budget.amount, {currency: cur})}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Terpakai</p>
                    <p className="font-num font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                      {formatRupiah(item.spent, {currency: cur})}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Sisa</p>
                    <p
                      className={`font-num font-semibold mt-0.5 truncate ${
                        item.remaining < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatRupiah(item.remaining, {currency: cur})}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Add/Edit */}
      <SheetModal
        open={modalOpen}
        title={editing ? 'Edit Anggaran' : 'Tambah Anggaran'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className={`min-h-[42px] rounded-lg text-sm font-medium ${
                period === 'monthly'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => setPeriod('weekly')}
              className={`min-h-[42px] rounded-lg text-sm font-medium ${
                period === 'weekly'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Mingguan
            </button>
          </div>

          <div>
            <label htmlFor="bdg-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Target Anggaran
            </label>
            <select
              id="bdg-cat"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setError('');
              }}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="ALL">Total Semua Pengeluaran</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bdg-amount" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Batas Nominal
            </label>
            <CurrencyInput
              id="bdg-amount"
              value={amount}
              onChange={(n) => {
                setAmount(n);
                setError('');
              }}
              currency={cur}
              error={error}
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 min-h-[46px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-[2] min-h-[46px] rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-semibold"
            >
              Simpan Anggaran
            </button>
          </div>
        </form>
      </SheetModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Anggaran?"
        description="Anggaran ini akan dihapus dari daftar pemantauan. Riwayat transaksi Anda tetap aman."
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDeleteBudget(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
