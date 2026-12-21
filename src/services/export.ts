import * as XLSX from 'xlsx';
import type {AppSettings, ReportSummary, TransactionRecord} from '../types/finance';
import {formatDate, formatDateTimeNow, formatRupiah} from '../utils/format';

/** Trigger reliable local file download compatible with Android Chrome, Desktop, and iOS Safari */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  // Delay revoke slightly so iOS Safari finishes reading blob
  window.setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportToCSV(report: ReportSummary, settings: AppSettings): string {
  const filename = `laporan-${report.filenameSlug}.csv`;
  const lines: string[] = [];

  lines.push([escapeCsvCell(settings.appName), escapeCsvCell(report.title)].join(','));
  lines.push(['Periode', escapeCsvCell(report.periodLabel)].join(','));
  lines.push(['Dibuat Pada', escapeCsvCell(formatDateTimeNow())].join(','));
  lines.push('');
  lines.push(['Ringkasan Keuangan', 'Nominal (IDR)'].join(','));
  lines.push(['Total Pemasukan', report.totalIncome].join(','));
  lines.push(['Total Pengeluaran', report.totalExpense].join(','));
  lines.push(['Selisih (Bersih)', report.netBalance].join(','));
  lines.push(['Total Transaksi', report.transactionCount].join(','));
  lines.push(['Rata-rata Pengeluaran Harian', report.avgDailyExpense].join(','));
  lines.push('');
  lines.push(
    [
      'Tanggal',
      'Waktu',
      'Jenis',
      'Kategori',
      'Deskripsi',
      'Dompet',
      'Metode Pembayaran',
      'Nominal (IDR)',
      'Catatan',
    ].join(','),
  );

  for (const tx of report.transactions) {
    lines.push(
      [
        escapeCsvCell(tx.transactionDate),
        escapeCsvCell(tx.transactionTime),
        escapeCsvCell(tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'),
        escapeCsvCell(tx.categoryNameSnapshot),
        escapeCsvCell(tx.description || '-'),
        escapeCsvCell(tx.walletNameSnapshot),
        escapeCsvCell(tx.paymentMethod),
        tx.amount,
        escapeCsvCell(tx.notes || ''),
      ].join(','),
    );
  }

  // UTF-8 BOM so Microsoft Excel & Google Sheets open Indonesian characters properly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportTransactionsToCSV(transactions: TransactionRecord[]): string {
  const filename = `transaksi-my-personal-finance-${new Date().toISOString().slice(0, 10)}.csv`;
  const lines: string[] = [
    [
      'ID',
      'Tanggal',
      'Waktu',
      'Jenis',
      'Kategori',
      'Deskripsi',
      'Dompet',
      'Metode Pembayaran',
      'Nominal (IDR)',
      'Catatan',
    ].join(','),
  ];

  for (const tx of transactions) {
    lines.push(
      [
        escapeCsvCell(tx.id),
        escapeCsvCell(tx.transactionDate),
        escapeCsvCell(tx.transactionTime),
        escapeCsvCell(tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'),
        escapeCsvCell(tx.categoryNameSnapshot),
        escapeCsvCell(tx.description || '-'),
        escapeCsvCell(tx.walletNameSnapshot),
        escapeCsvCell(tx.paymentMethod),
        tx.amount,
        escapeCsvCell(tx.notes || ''),
      ].join(','),
    );
  }

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, filename);
  return filename;
}

export function exportReportToXLSX(report: ReportSummary, settings: AppSettings): string {
  const filename = `laporan-${report.filenameSlug}.xlsx`;
  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan Keuangan
  const summaryRows = [
    [settings.appName, report.title],
    ['Pemilik', settings.ownerName || '-'],
    ['Periode', report.periodLabel],
    ['Tanggal Dibuat', formatDateTimeNow()],
    [],
    ['Metrik', 'Nilai (IDR)', 'Format Rupiah'],
    ['Total Pemasukan', report.totalIncome, formatRupiah(report.totalIncome, {currency: settings.currency})],
    ['Total Pengeluaran', report.totalExpense, formatRupiah(report.totalExpense, {currency: settings.currency})],
    ['Selisih / Arus Kas Bersih', report.netBalance, formatRupiah(report.netBalance, {currency: settings.currency})],
    ['Total Transaksi', report.transactionCount, `${report.transactionCount} transaksi`],
    [
      'Rata-rata Pengeluaran Harian',
      report.avgDailyExpense,
      formatRupiah(report.avgDailyExpense, {currency: settings.currency}),
    ],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{wch: 30}, {wch: 24}, {wch: 24}];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Daftar Transaksi
  const txRows: Array<Array<string | number>> = [
    [
      'Tanggal',
      'Waktu',
      'Jenis',
      'Kategori',
      'Deskripsi',
      'Dompet',
      'Metode Pembayaran',
      'Nominal (IDR)',
      'Catatan',
    ],
  ];
  for (const tx of report.transactions) {
    txRows.push([
      formatDate(tx.transactionDate, settings.dateFormat),
      tx.transactionTime,
      tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      tx.categoryNameSnapshot,
      tx.description || '-',
      tx.walletNameSnapshot,
      tx.paymentMethod,
      tx.amount,
      tx.notes || '',
    ]);
  }
  const wsTx = XLSX.utils.aoa_to_sheet(txRows);
  wsTx['!cols'] = [
    {wch: 15},
    {wch: 8},
    {wch: 13},
    {wch: 20},
    {wch: 28},
    {wch: 16},
    {wch: 18},
    {wch: 16},
    {wch: 26},
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi');

  // Sheet 3: Kategori Pengeluaran
  const catRows: Array<Array<string | number>> = [
    ['Kategori', 'Jumlah Transaksi', 'Total (IDR)', 'Persentase (%)'],
  ];
  for (const c of report.categoryBreakdown) {
    catRows.push([c.name, c.count, c.amount, c.percentage]);
  }
  const wsCat = XLSX.utils.aoa_to_sheet(catRows);
  wsCat['!cols'] = [{wch: 24}, {wch: 18}, {wch: 18}, {wch: 16}];
  XLSX.utils.book_append_sheet(wb, wsCat, 'Kategori');

  const out = XLSX.write(wb, {bookType: 'xlsx', type: 'array'});
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
  return filename;
}

/** Print / Save as PDF offline using browser native print dialog & @media print A4 layout */
export function triggerPrintReport(report: ReportSummary): void {
  const prevTitle = document.title;
  document.title = `laporan-${report.filenameSlug}`;
  window.setTimeout(() => {
    try {
      window.print();
    } finally {
      window.setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    }
  }, 120);
}
