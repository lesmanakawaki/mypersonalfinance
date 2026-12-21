import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  Printer,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  CategoryDoughnutChart,
  IncomeExpenseChart,
  TrendLineChart,
} from '../components/Charts';
import {EmptyState} from '../components/UI';
import {
  calculateRangeReport,
  calculateStatisticsAndInsights,
} from '../services/calculations';
import {
  exportReportToCSV,
  exportReportToXLSX,
  triggerPrintReport,
} from '../services/export';
import type {
  AppSettings,
  CategoryRecord,
  ReportPreset,
  ReportSummary,
  TransactionRecord,
} from '../types/finance';
import {formatDate, formatMonthLabel, formatRupiah, toDateKey} from '../utils/format';

const PRESETS: Array<{key: ReportPreset; label: string}> = [
  {key: 'today', label: 'Hari Ini'},
  {key: 'yesterday', label: 'Kemarin'},
  {key: 'last7', label: '7 Hari'},
  {key: 'this_week', label: 'Minggu Ini'},
  {key: 'last_week', label: 'Minggu Lalu'},
  {key: 'this_month', label: 'Bulan Ini'},
  {key: 'last_month', label: 'Bulan Lalu'},
  {key: 'this_year', label: 'Tahun Ini'},
  {key: 'custom', label: 'Kustom'},
];

export function StatisticsPage({
  transactions,
  categories,
  settings,
  onReportChange,
  onToast,
}: {
  transactions: TransactionRecord[];
  categories: CategoryRecord[];
  settings: AppSettings;
  onReportChange: (report: ReportSummary) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const isDark = settings.theme === 'dark';
  const cur = settings.currency;
  const [preset, setPreset] = useState<ReportPreset>('this_month');
  const [customStart, setCustomStart] = useState(toDateKey().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(toDateKey());
  const [viewMode, setViewMode] = useState<'reports' | 'insights'>('reports');

  const report = useMemo(
    () => calculateRangeReport(preset, transactions, categories, customStart, customEnd),
    [preset, transactions, categories, customStart, customEnd],
  );

  const analytics = useMemo(
    () => calculateStatisticsAndInsights(transactions, categories),
    [transactions, categories],
  );

  useEffect(() => {
    onReportChange(report);
  }, [report, onReportChange]);

  const handleCSV = () => {
    try {
      const filename = exportReportToCSV(report, settings);
      onToast(`File CSV diunduh: ${filename}`, 'success');
    } catch {
      onToast('Gagal membuat file CSV.', 'error');
    }
  };

  const handleXLSX = () => {
    try {
      const filename = exportReportToXLSX(report, settings);
      onToast(`File Excel diunduh: ${filename}`, 'success');
    } catch {
      onToast('Gagal membuat file Excel XLSX.', 'error');
    }
  };

  const handlePrintPdf = () => {
    onToast('Pilih "Simpan sebagai PDF" pada dialog cetak untuk menyimpan PDF offline.', 'info');
    triggerPrintReport(report);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Statistik & Laporan</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Analisis real-time dari database lokal perangkat
          </p>
        </div>

        {/* View switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
          <button
            type="button"
            onClick={() => setViewMode('reports')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'reports'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Laporan Keuangan
          </button>
          <button
            type="button"
            onClick={() => setViewMode('insights')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'insights'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Analisis & Insight
          </button>
        </div>
      </div>

      {viewMode === 'reports' ? (
        <>
          {/* Period Filter Bar */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4 space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPreset(p.key)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    preset === p.key
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {preset === 'custom' && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-color)]">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Dari Tanggal</label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Sampai Tanggal</label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 text-sm font-num text-[var(--text-primary)]"
                  />
                </div>
              </div>
            )}

            {/* Export Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]">
              <div className="text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">{report.title}</span> ·{' '}
                {report.periodLabel}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={handleXLSX}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-xs font-medium text-white whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={handleCSV}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Total Pemasukan</p>
              <p className="text-lg sm:text-xl font-semibold font-num text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {formatRupiah(report.totalIncome, {currency: cur})}
              </p>
              {report.incomeDeltaPct !== undefined && report.incomeDeltaPct !== null && (
                <p className="text-[11px] text-[var(--text-muted)] mt-1 inline-flex items-center gap-0.5 font-num">
                  <ArrowDownLeft className="w-3 h-3 text-emerald-500" />
                  {report.incomeDeltaPct >= 0 ? '+' : ''}
                  {report.incomeDeltaPct}% vs periode lalu
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Total Pengeluaran</p>
              <p className="text-lg sm:text-xl font-semibold font-num text-red-600 dark:text-red-400 mt-1 truncate">
                {formatRupiah(report.totalExpense, {currency: cur})}
              </p>
              {report.expenseDeltaPct !== undefined && report.expenseDeltaPct !== null && (
                <p className="text-[11px] text-[var(--text-muted)] mt-1 inline-flex items-center gap-0.5 font-num">
                  <ArrowUpRight className="w-3 h-3 text-red-500" />
                  {report.expenseDeltaPct >= 0 ? '+' : ''}
                  {report.expenseDeltaPct}% vs periode lalu
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Selisih Bersih</p>
              <p
                className={`text-lg sm:text-xl font-semibold font-num mt-1 truncate ${
                  report.netBalance >= 0
                    ? 'text-[var(--text-primary)]'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatRupiah(report.netBalance, {currency: cur, signed: true})}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                {report.transactionCount} transaksi tercatat
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Rata-rata Harian</p>
              <p className="text-lg sm:text-xl font-semibold font-num text-[var(--text-primary)] mt-1 truncate">
                {formatRupiah(report.avgDailyExpense, {currency: cur})}
              </p>
              {report.highestExpense && (
                <p className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
                  Tertinggi: {formatRupiah(report.highestExpense.amount, {currency: cur})}
                </p>
              )}
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                Arus Kas Periode Ini
              </h2>
              {report.dailySeries.length > 0 && report.transactionCount > 0 ? (
                report.dailySeries.length <= 10 ? (
                  <IncomeExpenseChart
                    data={report.dailySeries}
                    isDark={isDark}
                    currency={cur}
                    height={230}
                  />
                ) : (
                  <TrendLineChart
                    data={report.dailySeries}
                    isDark={isDark}
                    currency={cur}
                    height={230}
                    mode="both"
                  />
                )
              ) : (
                <div className="h-[220px] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Tidak ada transaksi pada periode ini.
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                Komposisi Pengeluaran per Kategori
              </h2>
              {report.categoryBreakdown.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <CategoryDoughnutChart
                    data={report.categoryBreakdown}
                    isDark={isDark}
                    currency={cur}
                    height={200}
                  />
                  <ul className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                    {report.categoryBreakdown.map((c) => (
                      <li key={c.categoryId} className="text-xs flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{backgroundColor: c.color}}
                          />
                          <span className="truncate text-[var(--text-primary)]">{c.name}</span>
                        </div>
                        <span className="font-num text-[var(--text-secondary)] shrink-0">
                          {formatRupiah(c.amount, {currency: cur})} ({c.percentage}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Belum ada pengeluaran pada periode ini.
                </div>
              )}
            </div>
          </div>

          {/* Transaction Table */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Rincian Transaksi ({report.transactionCount})
              </h2>
              {report.lowestExpense && report.highestExpense && (
                <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline font-num">
                  Rentang keluar: {formatRupiah(report.lowestExpense.amount, {currency: cur})} –{' '}
                  {formatRupiah(report.highestExpense.amount, {currency: cur})}
                </span>
              )}
            </div>
            {report.transactions.length === 0 ? (
              <EmptyState
                icon={<BarChart3 className="w-6 h-6" />}
                title="Tidak ada data transaksi"
                description="Pilih periode lain atau catat transaksi baru untuk melihat laporan lengkap."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">Tanggal</th>
                      <th className="text-left px-4 py-3 font-medium">Deskripsi</th>
                      <th className="text-left px-4 py-3 font-medium">Kategori</th>
                      <th className="text-left px-4 py-3 font-medium">Metode</th>
                      <th className="text-right px-4 py-3 font-medium">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {report.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[var(--bg-subtle)]/50">
                        <td className="px-4 py-3 whitespace-nowrap font-num text-xs text-[var(--text-secondary)]">
                          {formatDate(tx.transactionDate, settings.dateFormat)}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">{tx.description}</td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {tx.categoryNameSnapshot}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {tx.walletNameSnapshot} · {tx.paymentMethod}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-num font-semibold whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatRupiah(tx.amount, {currency: cur})}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Analisis & Insight Otomatis */
        <div className="space-y-4">
          {transactions.length === 0 ? (
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
              <EmptyState
                icon={<Lightbulb className="w-6 h-6" />}
                title="Belum ada cukup data untuk analisis"
                description="Mulai catat transaksi harian Anda. Insight otomatis akan dihitung langsung dari data lokal."
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Kategori Terbesar</p>
                  <p className="text-base font-semibold text-[var(--text-primary)] mt-1 truncate">
                    {analytics.topCategory?.name ?? '-'}
                  </p>
                  {analytics.topCategory && (
                    <p className="text-xs font-num text-[var(--text-secondary)] mt-0.5">
                      {formatRupiah(analytics.topCategory.amount, {currency: cur})} (
                      {analytics.topCategory.percentage}%)
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Hari Pengeluaran Tertinggi</p>
                  <p className="text-base font-semibold font-num text-[var(--text-primary)] mt-1">
                    {analytics.highestExpenseDay
                      ? formatRupiah(analytics.highestExpenseDay.amount, {currency: cur})
                      : '-'}
                  </p>
                  {analytics.highestExpenseDay && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {formatDate(analytics.highestExpenseDay.date, settings.dateFormat)}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Bulan Pengeluaran Tertinggi</p>
                  <p className="text-base font-semibold font-num text-[var(--text-primary)] mt-1">
                    {analytics.highestExpenseMonth
                      ? formatRupiah(analytics.highestExpenseMonth.amount, {currency: cur})
                      : '-'}
                  </p>
                  {analytics.highestExpenseMonth && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {formatMonthLabel(analytics.highestExpenseMonth.monthKey)}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Rata-rata Pemasukan Bulanan</p>
                  <p className="text-base font-semibold font-num text-emerald-600 dark:text-emerald-400 mt-1">
                    {formatRupiah(analytics.avgMonthlyIncome, {currency: cur})}
                  </p>
                  <p className="text-xs font-num text-[var(--text-secondary)] mt-0.5">
                    Rata-rata keluar/hari: {formatRupiah(analytics.avgDailyExpenseAllTime, {currency: cur})}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] p-5">
                <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  Insight Otomatis Berdasarkan Data Anda
                </h2>
                <ul className="divide-y divide-[var(--border-color)]">
                  {analytics.insights.map((text, idx) => (
                    <li key={idx} className="py-3 text-sm text-[var(--text-primary)] leading-relaxed">
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
