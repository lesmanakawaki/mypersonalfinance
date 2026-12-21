import {ArrowLeftRight} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import type {TransferRecord, WalletBalanceSummary} from '../types/finance';
import {formatRupiah, toDateKey, toTimeKey} from '../utils/format';
import {validateTransferInput} from '../utils/validation';
import {CurrencyInput, SheetModal} from './UI';

export function TransferFormModal({
  open,
  walletBalances,
  currency = 'Rp',
  onClose,
  onSave,
}: {
  open: boolean;
  walletBalances: WalletBalanceSummary[];
  currency?: string;
  onClose: () => void;
  onSave: (payload: Omit<TransferRecord, 'id' | 'createdAt'>) => Promise<void>;
}) {
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [amount, setAmount] = useState(0);
  const [transferDate, setTransferDate] = useState(toDateKey());
  const [transferTime, setTransferTime] = useState(toTimeKey());
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const lockRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitting(false);
    lockRef.current = false;
    setFromWalletId(walletBalances[0]?.wallet.id ?? '');
    setToWalletId(walletBalances[1]?.wallet.id ?? walletBalances[0]?.wallet.id ?? '');
    setAmount(0);
    setTransferDate(toDateKey());
    setTransferTime(toTimeKey());
    setDescription('');
  }, [open, walletBalances]);

  const handleSwap = () => {
    setFromWalletId(toWalletId);
    setToWalletId(fromWalletId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockRef.current) return;
    const wallets = walletBalances.map((w) => w.wallet);
    const check = validateTransferInput(
      {fromWalletId, toWalletId, amount, transferDate, transferTime},
      wallets,
    );
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const from = wallets.find((w) => w.id === fromWalletId);
    const to = wallets.find((w) => w.id === toWalletId);
    if (!from || !to) return;

    lockRef.current = true;
    setSubmitting(true);
    try {
      await onSave({
        fromWalletId: from.id,
        fromWalletNameSnapshot: from.name,
        toWalletId: to.id,
        toWalletNameSnapshot: to.name,
        amount: Math.round(amount),
        description: description.trim() || `Transfer ke ${to.name}`,
        transferDate,
        transferTime,
      });
      onClose();
    } catch {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SheetModal open={open} title="Transfer Antar-Dompet" onClose={onClose} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Transfer antar-dompet hanya memindahkan saldo dan tidak dihitung sebagai pemasukan atau pengeluaran dalam laporan.
        </p>

        <div className="space-y-2.5">
          <div>
            <label htmlFor="tr-from" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Dari Dompet
            </label>
            <select
              id="tr-from"
              value={fromWalletId}
              onChange={(e) => setFromWalletId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              {walletBalances.map((wb) => (
                <option key={wb.wallet.id} value={wb.wallet.id}>
                  {wb.wallet.name} ({formatRupiah(wb.balance, {currency})})
                </option>
              ))}
            </select>
            {errors.fromWalletId && <p className="mt-1 text-xs text-red-600">{errors.fromWalletId}</p>}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Tukar
            </button>
          </div>

          <div>
            <label htmlFor="tr-to" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Ke Dompet
            </label>
            <select
              id="tr-to"
              value={toWalletId}
              onChange={(e) => setToWalletId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              {walletBalances.map((wb) => (
                <option key={wb.wallet.id} value={wb.wallet.id}>
                  {wb.wallet.name} ({formatRupiah(wb.balance, {currency})})
                </option>
              ))}
            </select>
            {errors.toWalletId && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.toWalletId}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="tr-amount" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Nominal Transfer
          </label>
          <CurrencyInput
            id="tr-amount"
            value={amount}
            onChange={(n) => {
              setAmount(n);
              if (errors.amount) setErrors((p) => ({...p, amount: ''}));
            }}
            currency={currency}
            error={errors.amount}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tr-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Tanggal
            </label>
            <input
              id="tr-date"
              type="date"
              value={transferDate}
              onChange={(e) => setTransferDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm font-num text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label htmlFor="tr-time" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Waktu
            </label>
            <input
              id="tr-time"
              type="time"
              value={transferTime}
              onChange={(e) => setTransferTime(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm font-num text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="tr-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Catatan (Opsional)
          </label>
          <input
            id="tr-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Tarik tunai ATM, Top up DANA"
            className="w-full min-h-[44px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-color)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-[2] min-h-[48px] rounded-xl bg-[var(--accent-blue)] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? 'Memproses...' : 'Transfer Sekarang'}
          </button>
        </div>
      </form>
    </SheetModal>
  );
}
