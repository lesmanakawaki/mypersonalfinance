import {ArrowDownLeft, ArrowUpRight} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  PAYMENT_METHODS,
  type CategoryRecord,
  type PaymentMethod,
  type TransactionRecord,
  type TransactionType,
  type WalletRecord,
} from '../types/finance';
import {toDateKey, toTimeKey} from '../utils/format';
import {validateTransactionInput} from '../utils/validation';
import {CategoryIcon} from './IconPicker';
import {CurrencyInput, SheetModal} from './UI';

export function TransactionFormModal({
  open,
  initialType = 'expense',
  editingTransaction,
  categories,
  wallets,
  currency = 'Rp',
  onClose,
  onSave,
}: {
  open: boolean;
  initialType?: TransactionType;
  editingTransaction?: TransactionRecord | null;
  categories: CategoryRecord[];
  wallets: WalletRecord[];
  currency?: string;
  onClose: () => void;
  onSave: (
    payload: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>,
    editingId?: string,
  ) => Promise<void>;
}) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<string>('');
  const [walletId, setWalletId] = useState<string>('');
  const [transactionDate, setTransactionDate] = useState<string>(toDateKey());
  const [transactionTime, setTransactionTime] = useState<string>(toTimeKey());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [description, setDescription] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const availableCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.type === type && (c.isActive || c.id === editingTransaction?.categoryId),
      ),
    [categories, type, editingTransaction?.categoryId],
  );

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    submitLockRef.current = false;

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount);
      setCategoryId(editingTransaction.categoryId);
      setWalletId(editingTransaction.walletId);
      setTransactionDate(editingTransaction.transactionDate);
      setTransactionTime(editingTransaction.transactionTime);
      setPaymentMethod(editingTransaction.paymentMethod);
      setDescription(editingTransaction.description);
      setNotes(editingTransaction.notes);
    } else {
      setType(initialType);
      setAmount(0);
      const firstCat = categories.find((c) => c.type === initialType && c.isActive);
      setCategoryId(firstCat?.id ?? '');
      setWalletId(wallets[0]?.id ?? '');
      setTransactionDate(toDateKey());
      setTransactionTime(toTimeKey());
      setPaymentMethod('Tunai');
      setDescription('');
      setNotes('');
    }
  }, [open, editingTransaction, initialType, categories, wallets]);

  // Keep category selection synced when switching type
  useEffect(() => {
    if (!open) return;
    if (!availableCategories.some((c) => c.id === categoryId)) {
      setCategoryId(availableCategories[0]?.id ?? '');
    }
  }, [type, availableCategories, categoryId, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    const check = validateTransactionInput(
      {type, amount, categoryId, walletId, description, transactionDate, transactionTime, paymentMethod},
      categories,
      wallets,
    );
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);
    const wallet = wallets.find((w) => w.id === walletId);
    if (!cat || !wallet) {
      setErrors({categoryId: 'Kategori atau dompet tidak ditemukan.'});
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await onSave(
        {
          type,
          amount: Math.round(amount),
          categoryId: cat.id,
          categoryNameSnapshot: cat.name,
          categoryColorSnapshot: cat.color,
          categoryIconSnapshot: cat.icon,
          walletId: wallet.id,
          walletNameSnapshot: wallet.name,
          description: description.trim() || cat.name,
          notes: notes.trim(),
          transactionDate,
          transactionTime,
          paymentMethod,
        },
        editingTransaction?.id,
      );
      onClose();
    } catch {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SheetModal
      open={open}
      title={editingTransaction ? 'Edit Transaksi' : 'Catat Transaksi'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Type Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
              type === 'expense'
                ? 'bg-[var(--bg-surface)] text-red-600 dark:text-red-400 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
              type === 'income'
                ? 'bg-[var(--bg-surface)] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            Pemasukan
          </button>
        </div>

        {/* Nominal */}
        <div>
          <label htmlFor="tx-amount" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Nominal
          </label>
          <CurrencyInput
            id="tx-amount"
            value={amount}
            onChange={(n) => {
              setAmount(n);
              if (errors.amount) setErrors((prev) => ({...prev, amount: ''}));
            }}
            currency={currency}
            error={errors.amount}
            autoFocus={!editingTransaction}
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[10000, 25000, 50000, 100000, 500000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium font-num bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
              >
                {currency}
                {preset.toLocaleString('id-ID')}
              </button>
            ))}
          </div>
        </div>

        {/* Category quick grid */}
        <div>
          <label htmlFor="tx-category" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Kategori
          </label>
          <select
            id="tx-category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              if (errors.categoryId) setErrors((prev) => ({...prev, categoryId: ''}));
            }}
            className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
          >
            <option value="">-- Pilih kategori --</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 mt-2 max-h-32 overflow-y-auto pr-0.5">
            {availableCategories.slice(0, 10).map((c) => {
              const active = c.id === categoryId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategoryId(c.id);
                    if (errors.categoryId) setErrors((prev) => ({...prev, categoryId: ''}));
                  }}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                    style={{backgroundColor: c.color}}
                  >
                    <CategoryIcon name={c.icon} className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[10px] leading-tight line-clamp-1 w-full">{c.name}</span>
                </button>
              );
            })}
          </div>
          {errors.categoryId && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.categoryId}</p>}
        </div>

        {/* Wallet & Payment Method */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="tx-wallet" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Sumber Dana / Dompet
            </label>
            <select
              id="tx-wallet"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            {errors.walletId && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.walletId}</p>}
          </div>
          <div>
            <label htmlFor="tx-method" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Metode Pembayaran
            </label>
            <select
              id="tx-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tx-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Tanggal
            </label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm font-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            {errors.transactionDate && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.transactionDate}</p>}
          </div>
          <div>
            <label htmlFor="tx-time" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Waktu
            </label>
            <input
              id="tx-time"
              type="time"
              value={transactionTime}
              onChange={(e) => setTransactionTime(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm font-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            {errors.transactionTime && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.transactionTime}</p>}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="tx-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Deskripsi
          </label>
          <input
            id="tx-desc"
            type="text"
            maxLength={160}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Makan siang warteg, Gaji bulanan"
            className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="tx-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            id="tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Detail tambahan jika diperlukan"
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`flex-[2] min-h-[48px] rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
              type === 'expense'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]'
            }`}
          >
            {submitting ? 'Menyimpan...' : editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </button>
        </div>
      </form>
    </SheetModal>
  );
}
