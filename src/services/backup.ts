import type {BackupPayload} from '../types/finance';
import {toDateKey} from '../utils/format';
import {validateBackupPayload} from '../utils/validation';
import {backupDatabase, restoreDatabase, updateSettings} from './database';
import {triggerBlobDownload} from './export';

const AUTO_BACKUP_STORAGE_KEY = 'mpf_pre_restore_auto_backup';

export async function downloadJsonBackup(): Promise<{filename: string; payload: BackupPayload}> {
  const payload = await backupDatabase();
  const filename = `backup-my-personal-finance-${toDateKey()}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json;charset=utf-8;'});
  triggerBlobDownload(blob, filename);
  const exportedAt = new Date().toISOString();
  await updateSettings({lastBackupAt: exportedAt});
  return {filename, payload};
}

export async function parseAndValidateBackupFile(file: File): Promise<{
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
}> {
  try {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return {valid: false, error: 'File JSON rusak atau tidak dapat dibaca.'};
    }
    return validateBackupPayload(parsed);
  } catch {
    return {valid: false, error: 'Gagal membaca file backup dari perangkat.'};
  }
}

export async function safeRestoreFromPayload(payload: BackupPayload): Promise<void> {
  // Create automatic safety snapshot before overwriting IndexedDB
  try {
    const current = await backupDatabase();
    sessionStorage.setItem(AUTO_BACKUP_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Non-fatal if sessionStorage quota is tight
  }
  await restoreDatabase(payload);
}

export async function rollbackAutoBackup(): Promise<boolean> {
  try {
    const raw = sessionStorage.getItem(AUTO_BACKUP_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const check = validateBackupPayload(parsed);
    if (!check.valid || !check.payload) return false;
    await restoreDatabase(check.payload);
    return true;
  } catch {
    return false;
  }
}
