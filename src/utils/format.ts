import type {DateFormatMode, ReportPreset} from '../types/finance';

export const APP_VERSION = '1.0.0';
export const SCHEMA_VERSION = 1;
export const BACKUP_VERSION = 1;

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTH_LONG_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function generateId(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

/** Format integer Rupiah without decimal fractions: Rp10.000, Rp1.500.000 */
export function formatRupiah(amount: number, opts?: {signed?: boolean; currency?: string; hidden?: boolean}): string {
  const currency = opts?.currency ?? 'Rp';
  if (opts?.hidden) {
    return `${currency}••••••`;
  }
  const safeInt = Math.round(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(safeInt);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (safeInt < 0) {
    return `-${currency}${formatted}`;
  }
  if (opts?.signed && safeInt > 0) {
    return `+${currency}${formatted}`;
  }
  return `${currency}${formatted}`;
}

/** Compact Rupiah for chart axis ticks (e.g. 500rb, 1,2jt) */
export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    return `${sign}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1).replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

/** Format plain numeric string with thousand dots for controlled text input */
export function formatNumericInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Parse dot-formatted Rupiah input string to safe integer */
export function parseNumericInput(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  return Number.isSafeInteger(num) ? num : 0;
}

/** Local YYYY-MM-DD (avoids UTC shift issues) */
export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local HH:mm */
export function toTimeKey(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/** Local YYYY-MM */
export function toMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((v) => Number.parseInt(v, 10));
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

/** Monday as start of week, Sunday as end of week */
export function getWeekBounds(dateKey: string): {start: string; end: string} {
  const dt = parseDateKey(dateKey);
  const day = dt.getDay(); // 0=Sun, 1=Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const startDt = new Date(dt);
  startDt.setDate(dt.getDate() + diffToMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return {start: toDateKey(startDt), end: toDateKey(endDt)};
}

export function getMonthBounds(monthKey: string): {start: string; end: string} {
  const [y, m] = monthKey.split('-').map((v) => Number.parseInt(v, 10));
  const startDt = new Date(y, m - 1, 1);
  const endDt = new Date(y, m, 0);
  return {start: toDateKey(startDt), end: toDateKey(endDt)};
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map((v) => Number.parseInt(v, 10));
  const dt = new Date(y, m - 2, 1);
  return toMonthKey(dt);
}

export function listDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let cursor = parseDateKey(startDate);
  const end = parseDateKey(endDate);
  let guard = 0;
  while (cursor <= end && guard < 400) {
    dates.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return dates;
}

export function daysBetweenInclusive(startDate: string, endDate: string): number {
  const a = parseDateKey(startDate).getTime();
  const b = parseDateKey(endDate).getTime();
  return Math.max(1, Math.round((b - a) / (24 * 60 * 60 * 1000)) + 1);
}

export function formatDate(dateKey: string, mode: DateFormatMode = 'DD MMM YYYY'): string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || '-';
  const [y, m, d] = dateKey.split('-').map((v) => Number.parseInt(v, 10));
  if (mode === 'YYYY-MM-DD') return dateKey;
  if (mode === 'DD/MM/YYYY') {
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  return `${d} ${MONTH_SHORT_ID[m - 1] ?? ''} ${y}`;
}

export function formatDayShort(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return DAY_SHORT_ID[dt.getDay()];
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map((v) => Number.parseInt(v, 10));
  const name = (short ? MONTH_SHORT_ID : MONTH_LONG_ID)[m - 1] ?? '';
  return `${name} ${y}`;
}

export function formatDateTimeNow(): string {
  const now = new Date();
  return `${formatDate(toDateKey(now), 'DD MMM YYYY')} ${toTimeKey(now)}`;
}

export function getPresetRange(
  preset: ReportPreset,
  customStart?: string,
  customEnd?: string,
): {startDate: string; endDate: string; label: string; slug: string} {
  const today = toDateKey();
  const thisMonth = toMonthKey();
  switch (preset) {
    case 'today':
      return {
        startDate: today,
        endDate: today,
        label: `Hari Ini (${formatDate(today)})`,
        slug: `harian-${today}`,
      };
    case 'yesterday': {
      const y = addDays(today, -1);
      return {
        startDate: y,
        endDate: y,
        label: `Kemarin (${formatDate(y)})`,
        slug: `harian-${y}`,
      };
    }
    case 'last7': {
      const start = addDays(today, -6);
      return {
        startDate: start,
        endDate: today,
        label: `7 Hari Terakhir (${formatDate(start)} - ${formatDate(today)})`,
        slug: `mingguan-${today}`,
      };
    }
    case 'this_week': {
      const {start, end} = getWeekBounds(today);
      return {
        startDate: start,
        endDate: end,
        label: `Minggu Ini (${formatDate(start)} - ${formatDate(end)})`,
        slug: `mingguan-${end}`,
      };
    }
    case 'last_week': {
      const prev = addDays(getWeekBounds(today).start, -1);
      const {start, end} = getWeekBounds(prev);
      return {
        startDate: start,
        endDate: end,
        label: `Minggu Lalu (${formatDate(start)} - ${formatDate(end)})`,
        slug: `mingguan-${end}`,
      };
    }
    case 'this_month': {
      const {start, end} = getMonthBounds(thisMonth);
      return {
        startDate: start,
        endDate: end,
        label: `Bulan Ini (${formatMonthLabel(thisMonth)})`,
        slug: `bulanan-${thisMonth}`,
      };
    }
    case 'last_month': {
      const prev = getPreviousMonthKey(thisMonth);
      const {start, end} = getMonthBounds(prev);
      return {
        startDate: start,
        endDate: end,
        label: `Bulan Lalu (${formatMonthLabel(prev)})`,
        slug: `bulanan-${prev}`,
      };
    }
    case 'this_year': {
      const year = today.slice(0, 4);
      return {
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
        label: `Tahun ${year}`,
        slug: `tahunan-${year}`,
      };
    }
    case 'custom':
    default: {
      const s = customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart) ? customStart : today;
      const e = customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customEnd) ? customEnd : today;
      const startDate = s <= e ? s : e;
      const endDate = s <= e ? e : s;
      return {
        startDate,
        endDate,
        label: `${formatDate(startDate)} - ${formatDate(endDate)}`,
        slug: `laporan-${startDate}-sd-${endDate}`,
      };
    }
  }
}

export function pct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}
