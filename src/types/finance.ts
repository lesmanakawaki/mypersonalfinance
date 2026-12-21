export type TransactionType = 'expense' | 'income';

export type PaymentMethod =
  | 'Tunai'
  | 'Transfer Bank'
  | 'QRIS'
  | 'E-Wallet'
  | 'Debit'
  | 'Kredit'
  | 'Lainnya';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Tunai',
  'Transfer Bank',
  'QRIS',
  'E-Wallet',
  'Debit',
  'Kredit',
  'Lainnya',
];

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'other';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  amount: number; // integer Rupiah
  categoryId: string;
  categoryNameSnapshot: string;
  categoryColorSnapshot: string;
  categoryIconSnapshot: string;
  walletId: string;
  walletNameSnapshot: string;
  description: string;
  notes: string;
  transactionDate: string; // YYYY-MM-DD
  transactionTime: string; // HH:mm
  paymentMethod: PaymentMethod;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isActive: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletRecord {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number; // integer Rupiah
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransferRecord {
  id: string;
  fromWalletId: string;
  fromWalletNameSnapshot: string;
  toWalletId: string;
  toWalletNameSnapshot: string;
  amount: number; // integer Rupiah
  description: string;
  transferDate: string; // YYYY-MM-DD
  transferTime: string; // HH:mm
  createdAt: string;
}

export type BudgetPeriod = 'monthly' | 'weekly';

export interface BudgetRecord {
  id: string;
  categoryId: string | null; // null = total budget
  period: BudgetPeriod;
  amount: number; // integer Rupiah
  monthKey: string; // YYYY-MM for monthly or 'default'
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark';
export type DateFormatMode = 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';

export interface AppSettings {
  appName: string;
  ownerName: string;
  currency: string;
  dateFormat: DateFormatMode;
  theme: ThemeMode;
  pinEnabled: boolean;
  pinHash: string;
  pinSalt: string;
  lastBackupAt: string | null;
  hideBalance: boolean;
}

export interface AppMetadata {
  schemaVersion: number;
  appVersion: string;
  seededAt: string;
}

export type NavTab = 'dashboard' | 'transactions' | 'statistics' | 'budgets' | 'settings';

export type ReportPreset =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export interface WalletBalanceSummary {
  wallet: WalletRecord;
  income: number;
  expense: number;
  transferIn: number;
  transferOut: number;
  balance: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface BudgetUsageItem {
  budget: BudgetRecord;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'safe' | 'warning' | 'exceeded';
}

export interface ReportSummary {
  title: string;
  periodLabel: string;
  startDate: string;
  endDate: string;
  filenameSlug: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  transactionCount: number;
  avgDailyExpense: number;
  highestExpense: TransactionRecord | null;
  lowestExpense: TransactionRecord | null;
  previousIncome?: number;
  previousExpense?: number;
  expenseDeltaPct?: number | null;
  incomeDeltaPct?: number | null;
  categoryBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  dailySeries: Array<{date: string; label: string; income: number; expense: number}>;
  transactions: TransactionRecord[];
}

export interface BackupPayload {
  app: string;
  backupVersion: number;
  schemaVersion: number;
  exportedAt: string;
  data: {
    transactions: TransactionRecord[];
    categories: CategoryRecord[];
    wallets: WalletRecord[];
    budgets: BudgetRecord[];
    transfers: TransferRecord[];
    settings: AppSettings;
    app_metadata: AppMetadata;
  };
}
