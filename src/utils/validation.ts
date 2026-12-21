import type {
  BackupPayload,
  CategoryRecord,
  PaymentMethod,
  TransactionType,
  WalletRecord,
} from '../types/finance';
import {PAYMENT_METHODS} from '../types/finance';
import {BACKUP_VERSION} from './format';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isValidTimeKey(value: string): boolean {
  return /^\d{2}:\d{2}$/.test(value);
}

export function validateTransactionInput(
  input: {
    type: TransactionType;
    amount: number;
    categoryId: string;
    walletId: string;
    description: string;
    transactionDate: string;
    transactionTime: string;
    paymentMethod: PaymentMethod;
  },
  categories: CategoryRecord[],
  wallets: WalletRecord[],
): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.type !== 'expense' && input.type !== 'income') {
    errors.type = 'Jenis transaksi tidak valid.';
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    errors.amount = 'Nominal harus berupa angka bulat lebih dari Rp0.';
  } else if (input.amount > 999_999_999_999) {
    errors.amount = 'Nominal terlalu besar.';
  }
  const catExists = categories.some((c) => c.id === input.categoryId);
  if (!input.categoryId || !catExists) {
    errors.categoryId = 'Pilih kategori yang tersedia.';
  }
  const walletExists = wallets.some((w) => w.id === input.walletId);
  if (!input.walletId || !walletExists) {
    errors.walletId = 'Pilih dompet / sumber dana yang valid.';
  }
  if (!isValidDateKey(input.transactionDate)) {
    errors.transactionDate = 'Format tanggal tidak valid.';
  }
  if (!isValidTimeKey(input.transactionTime)) {
    errors.transactionTime = 'Format waktu tidak valid.';
  }
  if (!PAYMENT_METHODS.includes(input.paymentMethod)) {
    errors.paymentMethod = 'Metode pembayaran tidak valid.';
  }
  if (input.description.length > 160) {
    errors.description = 'Deskripsi maksimal 160 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateTransferInput(
  input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    transferDate: string;
    transferTime: string;
  },
  wallets: WalletRecord[],
): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.fromWalletId || !wallets.some((w) => w.id === input.fromWalletId)) {
    errors.fromWalletId = 'Pilih dompet asal.';
  }
  if (!input.toWalletId || !wallets.some((w) => w.id === input.toWalletId)) {
    errors.toWalletId = 'Pilih dompet tujuan.';
  }
  if (input.fromWalletId && input.fromWalletId === input.toWalletId) {
    errors.toWalletId = 'Dompet tujuan tidak boleh sama dengan dompet asal.';
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    errors.amount = 'Nominal transfer harus lebih dari Rp0.';
  }
  if (!isValidDateKey(input.transferDate)) {
    errors.transferDate = 'Tanggal transfer tidak valid.';
  }
  if (!isValidTimeKey(input.transferTime)) {
    errors.transferTime = 'Waktu transfer tidak valid.';
  }
  return {valid: Object.keys(errors).length === 0, errors};
}

export function validateCategoryInput(
  input: {name: string; type: TransactionType; color: string; icon: string},
  existing: CategoryRecord[],
  editingId?: string,
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmed = input.name.trim();
  if (!trimmed) {
    errors.name = 'Nama kategori wajib diisi.';
  } else if (trimmed.length > 40) {
    errors.name = 'Nama kategori maksimal 40 karakter.';
  } else {
    const dup = existing.some(
      (c) =>
        c.id !== editingId &&
        c.type === input.type &&
        c.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (dup) {
      errors.name = 'Kategori dengan nama tersebut sudah ada.';
    }
  }
  return {valid: Object.keys(errors).length === 0, errors};
}

export function validateWalletInput(
  input: {name: string; initialBalance: number},
  existing: WalletRecord[],
  editingId?: string,
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmed = input.name.trim();
  if (!trimmed) {
    errors.name = 'Nama dompet wajib diisi.';
  } else if (trimmed.length > 40) {
    errors.name = 'Nama dompet maksimal 40 karakter.';
  } else {
    const dup = existing.some(
      (w) => w.id !== editingId && w.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (dup) {
      errors.name = 'Dompet dengan nama tersebut sudah ada.';
    }
  }
  if (!Number.isInteger(input.initialBalance) || input.initialBalance < 0) {
    errors.initialBalance = 'Saldo awal harus berupa angka bulat ≥ Rp0.';
  }
  return {valid: Object.keys(errors).length === 0, errors};
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
} {
  if (!raw || typeof raw !== 'object') {
    return {valid: false, error: 'File backup bukan objek JSON yang valid.'};
  }
  const obj = raw as Partial<BackupPayload>;
  if (typeof obj.backupVersion !== 'number' || obj.backupVersion > BACKUP_VERSION) {
    return {
      valid: false,
      error: 'Versi backup tidak dikenali atau lebih baru dari aplikasi ini.',
    };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return {valid: false, error: 'Struktur data backup tidak lengkap.'};
  }
  const d = obj.data;
  if (
    !Array.isArray(d.transactions) ||
    !Array.isArray(d.categories) ||
    !Array.isArray(d.wallets) ||
    !Array.isArray(d.budgets) ||
    !Array.isArray(d.transfers)
  ) {
    return {valid: false, error: 'Salah satu tabel database tidak ditemukan dalam file backup.'};
  }
  for (const tx of d.transactions) {
    if (!tx || typeof tx.id !== 'string' || typeof tx.amount !== 'number' || !tx.transactionDate) {
      return {valid: false, error: 'Terdapat data transaksi yang rusak di dalam file backup.'};
    }
  }
  for (const w of d.wallets) {
    if (!w || typeof w.id !== 'string' || typeof w.name !== 'string') {
      return {valid: false, error: 'Terdapat data dompet yang rusak di dalam file backup.'};
    }
  }
  for (const c of d.categories) {
    if (!c || typeof c.id !== 'string' || typeof c.name !== 'string') {
      return {valid: false, error: 'Terdapat data kategori yang rusak di dalam file backup.'};
    }
  }
  return {valid: true, payload: obj as BackupPayload};
}
