import type {AppSettings, ReportSummary} from '../types/finance';
import {formatDate, formatDateTimeNow, formatRupiah} from '../utils/format';

export function PrintReportView({
  report,
  settings,
}: {
  report: ReportSummary | null;
  settings: AppSettings;
}) {
  if (!report) return null;

  return (
    <div className="print-only bg-white text-slate-900 font-sans text-xs">
      <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{report.title}</h1>
          <p className="text-sm font-medium text-slate-700 mt-0.5">{settings.appName}</p>
          {settings.ownerName && (
            <p className="text-xs text-slate-600 mt-0.5">Pemilik: {settings.ownerName}</p>
          )}
        </div>
        <div className="text-right text-xs text-slate-600">
          <p className="font-semibold text-slate-900">Periode: {report.periodLabel}</p>
          <p className="mt-0.5">Dibuat: {formatDateTimeNow()}</p>
          <p className="mt-0.5">Total Transaksi: {report.transactionCount}</p>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        <div className="border border-slate-300 rounded p-2.5">
          <p className="text-[10px] text-slate-600">Total Pemasukan</p>
          <p className="text-sm font-bold font-num text-emerald-700 mt-0.5">
            {formatRupiah(report.totalIncome, {currency: settings.currency})}
          </p>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <p className="text-[10px] text-slate-600">Total Pengeluaran</p>
          <p className="text-sm font-bold font-num text-red-700 mt-0.5">
            {formatRupiah(report.totalExpense, {currency: settings.currency})}
          </p>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <p className="text-[10px] text-slate-600">Selisih Bersih</p>
          <p className="text-sm font-bold font-num text-slate-900 mt-0.5">
            {formatRupiah(report.netBalance, {currency: settings.currency, signed: true})}
          </p>
        </div>
        <div className="border border-slate-300 rounded p-2.5">
          <p className="text-[10px] text-slate-600">Rata-rata Harian</p>
          <p className="text-sm font-bold font-num text-slate-900 mt-0.5">
            {formatRupiah(report.avgDailyExpense, {currency: settings.currency})}
          </p>
        </div>
      </div>

      {/* Kategori Pengeluaran */}
      {report.categoryBreakdown.length > 0 && (
        <div className="mb-5">
          <h2 className="text-xs font-bold text-slate-900 mb-2">Ringkasan Pengeluaran per Kategori</h2>
          <table className="w-full border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left p-2 border-b border-slate-300">Kategori</th>
                <th className="text-right p-2 border-b border-slate-300">Jumlah</th>
                <th className="text-right p-2 border-b border-slate-300">Persentase</th>
                <th className="text-right p-2 border-b border-slate-300">Total</th>
              </tr>
            </thead>
            <tbody>
              {report.categoryBreakdown.map((c) => (
                <tr key={c.categoryId} className="border-b border-slate-200">
                  <td className="p-1.5">{c.name}</td>
                  <td className="p-1.5 text-right font-num">{c.count}</td>
                  <td className="p-1.5 text-right font-num">{c.percentage}%</td>
                  <td className="p-1.5 text-right font-num font-medium">
                    {formatRupiah(c.amount, {currency: settings.currency})}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Daftar Transaksi */}
      <div>
        <h2 className="text-xs font-bold text-slate-900 mb-2">Daftar Transaksi</h2>
        {report.transactions.length === 0 ? (
          <p className="text-slate-600 italic py-4">Tidak ada transaksi pada periode ini.</p>
        ) : (
          <table className="w-full border border-slate-300 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left p-2 border-b border-slate-300">Tanggal</th>
                <th className="text-left p-2 border-b border-slate-300">Deskripsi</th>
                <th className="text-left p-2 border-b border-slate-300">Kategori</th>
                <th className="text-left p-2 border-b border-slate-300">Dompet / Metode</th>
                <th className="text-left p-2 border-b border-slate-300">Jenis</th>
                <th className="text-right p-2 border-b border-slate-300">Nominal</th>
              </tr>
            </thead>
            <tbody>
              {report.transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-slate-200">
                  <td className="p-1.5 whitespace-nowrap font-num">
                    {formatDate(tx.transactionDate, settings.dateFormat)}
                  </td>
                  <td className="p-1.5">{tx.description}</td>
                  <td className="p-1.5">{tx.categoryNameSnapshot}</td>
                  <td className="p-1.5">
                    {tx.walletNameSnapshot} · {tx.paymentMethod}
                  </td>
                  <td className="p-1.5">{tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}</td>
                  <td className="p-1.5 text-right font-num font-medium whitespace-nowrap">
                    {tx.type === 'income' ? '+' : '-'}
                    {formatRupiah(tx.amount, {currency: settings.currency})}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold">
                <td colSpan={5} className="p-2 text-right border-t border-slate-300">
                  Selisih (Pemasukan - Pengeluaran)
                </td>
                <td className="p-2 text-right font-num border-t border-slate-300 whitespace-nowrap">
                  {formatRupiah(report.netBalance, {currency: settings.currency, signed: true})}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      <p className="mt-6 text-[10px] text-slate-500 border-t border-slate-200 pt-2">
        Laporan dibuat secara offline dari database lokal perangkat pada {formatDateTimeNow()}.
      </p>
    </div>
  );
}
