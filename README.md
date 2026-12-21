# My Personal Finance — Offline-First PWA

Aplikasi pencatatan keuangan pribadi berbasis **Offline-First Progressive Web App (PWA)** untuk **Android Chrome** dan **iOS Safari**. Seluruh data tersimpan secara lokal di **IndexedDB** perangkat tanpa server online, tanpa CDN, dan tanpa Google Fonts eksternal.

## Arsitektur Sistem

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Vite (dibundle 100% lokal).
- **Database Lokal**: IndexedDB (`my_personal_finance_db`, 7 object store):
  1. `transactions` — transaksi pemasukan & pengeluaran (nominal **integer Rupiah**, bukan floating point).
  2. `categories` — kategori pengeluaran (15 awal) & pemasukan (7 awal).
  3. `wallets` — dompet / sumber dana (Uang Tunai, Rekening Bank, DANA, OVO, GoPay, ShopeePay).
  4. `budgets` — anggaran bulanan & mingguan (total atau per kategori).
  5. `transfers` — perpindahan saldo antar-dompet (dipisah dari `transactions` agar tidak menggandakan laporan).
  6. `settings` — tema Light/Dark, nama aplikasi/pemilik, format tanggal, PIN tersalt SHA-256.
  7. `app_metadata` — versi skema & metadata aplikasi.
- **Offline & PWA**:
  - `vite-plugin-pwa` (Workbox) men-cache seluruh HTML, JS, CSS, SVG, dan PNG lokal.
  - Mendukung `beforeinstallprompt` di Android/Desktop serta panduan *Add to Home Screen* di iOS Safari.
  - Mendukung *safe area* iPhone (`viewport-fit=cover`, `env(safe-area-inset-*)`).
- **Library Lokal**: `chart.js`, `xlsx` (SheetJS), dan `lucide-react` dibundle langsung di dalam aplikasi.

## Rumus Saldo

```
Saldo Dompet = Saldo Awal + Total Pemasukan - Total Pengeluaran + Transfer Masuk - Transfer Keluar
```

## Laporan & Ekspor Offline

- **Harian, Mingguan (Senin–Minggu), Bulanan, Tahunan, & Rentang Kustom**.
- **Cetak / Save as PDF**: Layout A4 khusus `@media print`.
- **Excel (`.xlsx`)**: 3 sheet (`Ringkasan`, `Transaksi`, `Kategori`).
- **CSV (`.csv`)**: UTF-8 dengan BOM untuk Microsoft Excel & Google Sheets.

## Backup, Restore & Keamanan

- **Export Backup JSON** mencakup seluruh 7 object store + metadata versi.
- **Restore JSON** memvalidasi struktur & versi file, menampilkan ringkasan isi, dan membuat snapshot sementara sebelum menimpa database.
- **PIN Opsional** menggunakan Web Crypto API (`SHA-256` dengan random salt). Catatan: PIN merupakan kunci antarmuka aplikasi, bukan pengganti enkripsi penuh database perangkat.

## Risiko Teknis & Mitigasi

- **Penghapusan data browser oleh iOS/Android saat penyimpanan penuh**: Mitigasi melalui fitur Backup JSON rutin dan pengingat di halaman Backup.
- **Duplikasi transaksi akibat ketukan berulang**: Mitigasi dengan *submit lock ref* pada form transaksi dan transfer.
- **Pergeseran zona waktu pada tanggal**: Seluruh tanggal disimpan sebagai kunci lokal `YYYY-MM-DD` (tanpa konversi UTC).
- **Integritas histori saat kategori dihapus**: Setiap transaksi menyimpan snapshot nama, warna, dan ikon kategori.
