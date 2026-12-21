import type {
  AppMetadata,
  AppSettings,
  BackupPayload,
  BudgetRecord,
  CategoryRecord,
  TransactionRecord,
  TransferRecord,
  WalletRecord,
} from '../types/finance';
import {APP_VERSION, BACKUP_VERSION, generateId, SCHEMA_VERSION} from '../utils/format';

export const DB_NAME = 'my_personal_finance_db';
export const DB_VERSION = 1;

export const STORES = {
  transactions: 'transactions',
  categories: 'categories',
  wallets: 'wallets',
  budgets: 'budgets',
  transfers: 'transfers',
  settings: 'settings',
  app_metadata: 'app_metadata',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  appName: 'My Personal Finance',
  ownerName: '',
  currency: 'Rp',
  dateFormat: 'DD MMM YYYY',
  theme: 'light',
  pinEnabled: false,
  pinHash: '',
  pinSalt: '',
  lastBackupAt: null,
  hideBalance: false,
};

const SEED_EXPENSE_CATEGORIES: Array<{name: string; icon: string; color: string}> = [
  {name: 'Makanan & Minuman', icon: 'Utensils', color: '#F97316'},
  {name: 'Transportasi', icon: 'Car', color: '#3B82F6'},
  {name: 'Belanja', icon: 'ShoppingBag', color: '#EC4899'},
  {name: 'Kebutuhan Rumah', icon: 'Home', color: '#8B5CF6'},
  {name: 'Tagihan', icon: 'Receipt', color: '#EF4444'},
  {name: 'Listrik & Air', icon: 'Zap', color: '#EAB308'},
  {name: 'Internet', icon: 'Wifi', color: '#06B6D4'},
  {name: 'Kesehatan', icon: 'HeartPulse', color: '#10B981'},
  {name: 'Pendidikan', icon: 'GraduationCap', color: '#6366F1'},
  {name: 'Hiburan', icon: 'Gamepad2', color: '#A855F7'},
  {name: 'Fashion', icon: 'Shirt', color: '#F43F5E'},
  {name: 'Kebutuhan Pribadi', icon: 'User', color: '#14B8A6'},
  {name: 'Sedekah', icon: 'HandHeart', color: '#22C55E'},
  {name: 'Cicilan', icon: 'CreditCard', color: '#DC2626'},
  {name: 'Lainnya', icon: 'MoreHorizontal', color: '#64748B'},
];

const SEED_INCOME_CATEGORIES: Array<{name: string; icon: string; color: string}> = [
  {name: 'Gaji', icon: 'Briefcase', color: '#059669'},
  {name: 'Bisnis', icon: 'Store', color: '#0284C7'},
  {name: 'Freelance', icon: 'Laptop', color: '#7C3AED'},
  {name: 'Bonus', icon: 'Gift', color: '#D97706'},
  {name: 'Investasi', icon: 'TrendingUp', color: '#16A34A'},
  {name: 'Hadiah', icon: 'Award', color: '#DB2777'},
  {name: 'Pemasukan Lainnya', icon: 'PlusCircle', color: '#64748B'},
];

const SEED_WALLETS: Array<{name: string; type: WalletRecord['type']; icon: string; color: string}> = [
  {name: 'Uang Tunai', type: 'cash', icon: 'Banknote', color: '#059669'},
  {name: 'Rekening Bank', type: 'bank', icon: 'Landmark', color: '#2563EB'},
  {name: 'DANA', type: 'ewallet', icon: 'Smartphone', color: '#0284C7'},
  {name: 'OVO', type: 'ewallet', icon: 'Smartphone', color: '#7C3AED'},
  {name: 'GoPay', type: 'ewallet', icon: 'Smartphone', color: '#16A34A'},
  {name: 'ShopeePay', type: 'ewallet', icon: 'Smartphone', color: '#EA580C'},
];

let dbInstance: IDBDatabase | null = null;
let openPromise: Promise<IDBDatabase> | null = null;

function ensureIndexedDB(): IDBFactory {
  if (typeof window === 'undefined' || !window.indexedDB) {
    throw new Error('Browser ini tidak mendukung IndexedDB untuk penyimpanan offline.');
  }
  return window.indexedDB;
}

export function openDatabase(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);
  if (openPromise) return openPromise;

  openPromise = new Promise((resolve, reject) => {
    let idb: IDBFactory;
    try {
      idb = ensureIndexedDB();
    } catch (err) {
      openPromise = null;
      reject(err);
      return;
    }

    const request = idb.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.transactions)) {
        const txStore = db.createObjectStore(STORES.transactions, {keyPath: 'id'});
        txStore.createIndex('by_date', 'transactionDate', {unique: false});
        txStore.createIndex('by_type', 'type', {unique: false});
        txStore.createIndex('by_category', 'categoryId', {unique: false});
        txStore.createIndex('by_wallet', 'walletId', {unique: false});
      }

      if (!db.objectStoreNames.contains(STORES.categories)) {
        const catStore = db.createObjectStore(STORES.categories, {keyPath: 'id'});
        catStore.createIndex('by_type', 'type', {unique: false});
      }

      if (!db.objectStoreNames.contains(STORES.wallets)) {
        db.createObjectStore(STORES.wallets, {keyPath: 'id'});
      }

      if (!db.objectStoreNames.contains(STORES.budgets)) {
        const bStore = db.createObjectStore(STORES.budgets, {keyPath: 'id'});
        bStore.createIndex('by_month', 'monthKey', {unique: false});
      }

      if (!db.objectStoreNames.contains(STORES.transfers)) {
        const trStore = db.createObjectStore(STORES.transfers, {keyPath: 'id'});
        trStore.createIndex('by_date', 'transferDate', {unique: false});
      }

      if (!db.objectStoreNames.contains(STORES.settings)) {
        db.createObjectStore(STORES.settings, {keyPath: 'key'});
      }

      if (!db.objectStoreNames.contains(STORES.app_metadata)) {
        db.createObjectStore(STORES.app_metadata, {keyPath: 'key'});
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onversionchange = () => {
        dbInstance?.close();
        dbInstance = null;
        openPromise = null;
      };
      resolve(dbInstance);
    };

    request.onerror = () => {
      openPromise = null;
      reject(new Error(request.error?.message || 'Gagal membuka database lokal IndexedDB.'));
    };

    request.onblocked = () => {
      openPromise = null;
      reject(new Error('Database sedang digunakan tab lain. Tutup tab lain lalu muat ulang.'));
    };
  });

  return openPromise;
}

function getAllFromStore<T>(store: IDBObjectStore): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

function getOneFromStore<T>(store: IDBObjectStore, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function putInStore(store: IDBObjectStore, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function deleteFromStore(store: IDBObjectStore, key: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function waitTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Operasi database gagal.'));
    tx.onabort = () => reject(tx.error || new Error('Operasi database dibatalkan.'));
  });
}

/** Seed initial categories, wallets (Rp0 initial balance), default settings & metadata — NO dummy transactions! */
export async function initializeDatabase(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [STORES.categories, STORES.wallets, STORES.settings, STORES.app_metadata],
    'readwrite',
  );

  const metaStore = tx.objectStore(STORES.app_metadata);
  const seeded = await getOneFromStore<{key: string; value: unknown}>(metaStore, 'seededAt');

  if (!seeded) {
    const now = new Date().toISOString();
    const catStore = tx.objectStore(STORES.categories);
    const walletStore = tx.objectStore(STORES.wallets);
    const settingsStore = tx.objectStore(STORES.settings);

    for (let i = 0; i < SEED_EXPENSE_CATEGORIES.length; i++) {
      const c = SEED_EXPENSE_CATEGORIES[i];
      const rec: CategoryRecord = {
        id: `cat_exp_${i + 1}`,
        name: c.name,
        type: 'expense',
        icon: c.icon,
        color: c.color,
        isActive: true,
        isSystem: true,
        createdAt: now,
        updatedAt: now,
      };
      catStore.put(rec);
    }

    for (let i = 0; i < SEED_INCOME_CATEGORIES.length; i++) {
      const c = SEED_INCOME_CATEGORIES[i];
      const rec: CategoryRecord = {
        id: `cat_inc_${i + 1}`,
        name: c.name,
        type: 'income',
        icon: c.icon,
        color: c.color,
        isActive: true,
        isSystem: true,
        createdAt: now,
        updatedAt: now,
      };
      catStore.put(rec);
    }

    for (let i = 0; i < SEED_WALLETS.length; i++) {
      const w = SEED_WALLETS[i];
      const rec: WalletRecord = {
        id: `wallet_${i + 1}`,
        name: w.name,
        type: w.type,
        initialBalance: 0,
        color: w.color,
        icon: w.icon,
        createdAt: now,
        updatedAt: now,
      };
      walletStore.put(rec);
    }

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      settingsStore.put({key, value});
    }

    metaStore.put({key: 'schemaVersion', value: SCHEMA_VERSION});
    metaStore.put({key: 'appVersion', value: APP_VERSION});
    metaStore.put({key: 'seededAt', value: now});
  } else {
    metaStore.put({key: 'appVersion', value: APP_VERSION});
  }

  await waitTx(tx);
}

export interface FullSnapshot {
  transactions: TransactionRecord[];
  categories: CategoryRecord[];
  wallets: WalletRecord[];
  budgets: BudgetRecord[];
  transfers: TransferRecord[];
  settings: AppSettings;
  metadata: AppMetadata;
}

export async function loadAllData(): Promise<FullSnapshot> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.transactions,
      STORES.categories,
      STORES.wallets,
      STORES.budgets,
      STORES.transfers,
      STORES.settings,
      STORES.app_metadata,
    ],
    'readonly',
  );

  const [transactions, categories, wallets, budgets, transfers, settingsRows, metaRows] =
    await Promise.all([
      getAllFromStore<TransactionRecord>(tx.objectStore(STORES.transactions)),
      getAllFromStore<CategoryRecord>(tx.objectStore(STORES.categories)),
      getAllFromStore<WalletRecord>(tx.objectStore(STORES.wallets)),
      getAllFromStore<BudgetRecord>(tx.objectStore(STORES.budgets)),
      getAllFromStore<TransferRecord>(tx.objectStore(STORES.transfers)),
      getAllFromStore<{key: string; value: unknown}>(tx.objectStore(STORES.settings)),
      getAllFromStore<{key: string; value: unknown}>(tx.objectStore(STORES.app_metadata)),
    ]);

  const settings: AppSettings = {...DEFAULT_SETTINGS};
  for (const row of settingsRows) {
    if (row.key in settings) {
      (settings as unknown as Record<string, unknown>)[row.key] = row.value;
    }
  }

  const metaMap: Record<string, unknown> = {};
  for (const row of metaRows) metaMap[row.key] = row.value;

  const metadata: AppMetadata = {
    schemaVersion: Number(metaMap.schemaVersion ?? SCHEMA_VERSION),
    appVersion: String(metaMap.appVersion ?? APP_VERSION),
    seededAt: String(metaMap.seededAt ?? new Date().toISOString()),
  };

  // Sort transactions newest first
  transactions.sort((a, b) => {
    const ka = `${a.transactionDate}T${a.transactionTime}`;
    const kb = `${b.transactionDate}T${b.transactionTime}`;
    if (kb !== ka) return kb.localeCompare(ka);
    return b.createdAt.localeCompare(a.createdAt);
  });

  transfers.sort((a, b) => {
    const ka = `${a.transferDate}T${a.transferTime}`;
    const kb = `${b.transferDate}T${b.transferTime}`;
    if (kb !== ka) return kb.localeCompare(ka);
    return b.createdAt.localeCompare(a.createdAt);
  });

  return {transactions, categories, wallets, budgets, transfers, settings, metadata};
}

// ===== Transactions =====
export async function createTransaction(
  data: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<TransactionRecord> {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const record: TransactionRecord = {
    ...data,
    amount: Math.round(data.amount),
    id: generateId('tx'),
    createdAt: now,
    updatedAt: now,
  };
  const tx = db.transaction([STORES.transactions], 'readwrite');
  await putInStore(tx.objectStore(STORES.transactions), record);
  await waitTx(tx);
  return record;
}

export async function updateTransaction(record: TransactionRecord): Promise<TransactionRecord> {
  const db = await openDatabase();
  const updated: TransactionRecord = {
    ...record,
    amount: Math.round(record.amount),
    updatedAt: new Date().toISOString(),
  };
  const tx = db.transaction([STORES.transactions], 'readwrite');
  await putInStore(tx.objectStore(STORES.transactions), updated);
  await waitTx(tx);
  return updated;
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.transactions], 'readwrite');
  await deleteFromStore(tx.objectStore(STORES.transactions), id);
  await waitTx(tx);
}

export async function getTransactions(): Promise<TransactionRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.transactions], 'readonly');
  return getAllFromStore<TransactionRecord>(tx.objectStore(STORES.transactions));
}

export async function getTransactionsByDateRange(
  startDate: string,
  endDate: string,
): Promise<TransactionRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.transactions], 'readonly');
  const index = tx.objectStore(STORES.transactions).index('by_date');
  const range = IDBKeyRange.bound(startDate, endDate);
  return new Promise((resolve, reject) => {
    const req = index.getAll(range);
    req.onsuccess = () => resolve((req.result as TransactionRecord[]) || []);
    req.onerror = () => reject(req.error);
  });
}

// ===== Categories =====
export async function saveCategory(
  data: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
): Promise<CategoryRecord> {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const tx = db.transaction([STORES.categories], 'readwrite');
  const store = tx.objectStore(STORES.categories);
  const existing = data.id ? await getOneFromStore<CategoryRecord>(store, data.id) : undefined;
  const record: CategoryRecord = {
    id: data.id ?? generateId('cat'),
    name: data.name.trim(),
    type: data.type,
    icon: data.icon,
    color: data.color,
    isActive: data.isActive,
    isSystem: data.isSystem,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putInStore(store, record);
  await waitTx(tx);
  return record;
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.categories], 'readwrite');
  await deleteFromStore(tx.objectStore(STORES.categories), id);
  await waitTx(tx);
}

// ===== Wallets =====
export async function saveWallet(
  data: Omit<WalletRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
): Promise<WalletRecord> {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const tx = db.transaction([STORES.wallets], 'readwrite');
  const store = tx.objectStore(STORES.wallets);
  const existing = data.id ? await getOneFromStore<WalletRecord>(store, data.id) : undefined;
  const record: WalletRecord = {
    id: data.id ?? generateId('wallet'),
    name: data.name.trim(),
    type: data.type,
    initialBalance: Math.round(data.initialBalance),
    color: data.color,
    icon: data.icon,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putInStore(store, record);
  await waitTx(tx);
  return record;
}

export async function deleteWallet(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.wallets], 'readwrite');
  await deleteFromStore(tx.objectStore(STORES.wallets), id);
  await waitTx(tx);
}

// ===== Transfers =====
export async function createTransfer(
  data: Omit<TransferRecord, 'id' | 'createdAt'>,
): Promise<TransferRecord> {
  const db = await openDatabase();
  const record: TransferRecord = {
    ...data,
    amount: Math.round(data.amount),
    id: generateId('trf'),
    createdAt: new Date().toISOString(),
  };
  const tx = db.transaction([STORES.transfers], 'readwrite');
  await putInStore(tx.objectStore(STORES.transfers), record);
  await waitTx(tx);
  return record;
}

export async function deleteTransfer(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.transfers], 'readwrite');
  await deleteFromStore(tx.objectStore(STORES.transfers), id);
  await waitTx(tx);
}

// ===== Budgets =====
export async function saveBudget(
  data: Omit<BudgetRecord, 'id' | 'createdAt' | 'updatedAt'> & {id?: string},
): Promise<BudgetRecord> {
  const db = await openDatabase();
  const now = new Date().toISOString();
  const tx = db.transaction([STORES.budgets], 'readwrite');
  const store = tx.objectStore(STORES.budgets);
  const existing = data.id ? await getOneFromStore<BudgetRecord>(store, data.id) : undefined;
  const record: BudgetRecord = {
    id: data.id ?? generateId('bdg'),
    categoryId: data.categoryId,
    period: data.period,
    amount: Math.round(data.amount),
    monthKey: data.monthKey,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putInStore(store, record);
  await waitTx(tx);
  return record;
}

export async function deleteBudget(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.budgets], 'readwrite');
  await deleteFromStore(tx.objectStore(STORES.budgets), id);
  await waitTx(tx);
}

// ===== Settings =====
export async function updateSettings(partial: Partial<AppSettings>): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORES.settings], 'readwrite');
  const store = tx.objectStore(STORES.settings);
  for (const [key, value] of Object.entries(partial)) {
    store.put({key, value});
  }
  await waitTx(tx);
}

// ===== Backup & Restore =====
export async function backupDatabase(): Promise<BackupPayload> {
  const snapshot = await loadAllData();
  return {
    app: 'My Personal Finance',
    backupVersion: BACKUP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      transactions: snapshot.transactions,
      categories: snapshot.categories,
      wallets: snapshot.wallets,
      budgets: snapshot.budgets,
      transfers: snapshot.transfers,
      settings: snapshot.settings,
      app_metadata: snapshot.metadata,
    },
  };
}

export async function restoreDatabase(payload: BackupPayload): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.transactions,
      STORES.categories,
      STORES.wallets,
      STORES.budgets,
      STORES.transfers,
      STORES.settings,
      STORES.app_metadata,
    ],
    'readwrite',
  );

  const stores = [
    STORES.transactions,
    STORES.categories,
    STORES.wallets,
    STORES.budgets,
    STORES.transfers,
    STORES.settings,
    STORES.app_metadata,
  ];
  for (const name of stores) {
    tx.objectStore(name).clear();
  }

  for (const item of payload.data.transactions) tx.objectStore(STORES.transactions).put(item);
  for (const item of payload.data.categories) tx.objectStore(STORES.categories).put(item);
  for (const item of payload.data.wallets) tx.objectStore(STORES.wallets).put(item);
  for (const item of payload.data.budgets) tx.objectStore(STORES.budgets).put(item);
  for (const item of payload.data.transfers) tx.objectStore(STORES.transfers).put(item);

  const settings: AppSettings = {...DEFAULT_SETTINGS, ...(payload.data.settings || {})};
  for (const [key, value] of Object.entries(settings)) {
    tx.objectStore(STORES.settings).put({key, value});
  }

  const meta = payload.data.app_metadata || {
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    seededAt: new Date().toISOString(),
  };
  for (const [key, value] of Object.entries(meta)) {
    tx.objectStore(STORES.app_metadata).put({key, value});
  }

  await waitTx(tx);
}

/** Wipe transactions/transfers/budgets and re-seed default categories & wallets cleanly */
export async function resetAllData(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(
    [
      STORES.transactions,
      STORES.categories,
      STORES.wallets,
      STORES.budgets,
      STORES.transfers,
      STORES.settings,
      STORES.app_metadata,
    ],
    'readwrite',
  );
  for (const name of Object.values(STORES)) {
    tx.objectStore(name).clear();
  }
  await waitTx(tx);
  await initializeDatabase();
}

export async function estimateStorageUsage(): Promise<{usedBytes: number; quotaBytes: number} | null> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {usedBytes: est.usage ?? 0, quotaBytes: est.quota ?? 0};
    } catch {
      return null;
    }
  }
  return null;
}
