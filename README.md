# LAPAK BESI SANIA — Aplikasi Kasir Pembelian Barang

Aplikasi web mobile-first (PWA) untuk mencatat pembelian barang rongsokan dan besi tua pada usaha keluarga **LAPAK BESI SANIA**. Dibangun dengan Next.js (App Router), TypeScript, Tailwind CSS, dan Supabase (PostgreSQL + Auth).

---

## Fitur Utama

1. **Transaksi Pembelian Langsung (Halaman Utama)**
   - Tambah satu atau banyak item dalam satu transaksi.
   - Pilih dari katalog barang atau ketik nama barang baru secara langsung (dengan opsi simpan ke katalog setelah transaksi).
   - Berat mendukung desimal (`0.5 kg`, `1.25 kg`, `12.5 kg`).
   - Harga beli per kg selalu dimasukkan manual di setiap transaksi (tidak terkunci permanen).
   - Kalkulasi subtotal, total berat, jumlah jenis, dan total pembelian otomatis & aman dari galat floating-point.
   - Perlindungan double-tap & peringatan jika meninggalkan halaman sebelum menyimpan.

2. **Alur Simpan & Cetak Terpisah**
   - Tombol utama **SIMPAN & PRINT** menyimpan transaksi terlebih dahulu ke database, lalu mencetak struk.
   - Jika simpan berhasil tetapi printer gagal mencetak, transaksi tetap tersimpan dan muncul tombol **Cetak Ulang** tanpa menyimpan ulang.

3. **Struk Thermal 58mm**
   - Format hitam-putih ringkas khusus kertas thermal 58mm.
   - Pratinjau struk sebelum cetak & dukungan **Cetak Ulang** dari riwayat.
   - Arsitektur adapter printer (`ReceiptPrinter` interface) dengan fallback **Browser Print** dan kesiapan **Bluetooth ESC/POS** via Capacitor Android.

4. **Riwayat Transaksi & Pembatalan (Void)**
   - Cari berdasarkan nomor transaksi atau nama barang.
   - Filter berdasarkan tanggal / rentang tanggal.
   - Halaman detail transaksi dengan mekanisme pembatalan (void) beralasan untuk Owner (tanpa hapus permanen).

5. **Laporan & Pengaturan**
   - Laporan hari ini, bulan ini, atau rentang tanggal khusus beserta rincian per barang.
   - Kelola katalog barang (tambah, ubah nama, aktif/nonaktif).
   - Pengaturan identitas usaha & teks footer struk.
   - Multi-user keluarga (Owner & Anggota Keluarga) dengan Supabase Auth & Row Level Security (RLS).

---

## Menjalankan Proyek Secara Lokal

### 1. Persiapan
- Node.js `>= 18.17` (disarankan Node.js 20 LTS)
- npm

### 2. Instalasi & Jalankan
```bash
npm install
cp .env.example .env.local
npm run dev
```
Buka `http://localhost:3000`.

Secara default pada `.env.local`, `NEXT_PUBLIC_DEMO_MODE=true` sehingga aplikasi langsung berjalan menggunakan penyimpanan lokal (`localStorage`) untuk pengujian tanpa perlu kredensial Supabase.

---

## Variabel Lingkungan (`.env.example`)

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (hanya server-side, jangan pernah diekspos ke client) |
| `NEXT_PUBLIC_APP_NAME` | Nama usaha default (`LAPAK BESI SANIA`) |
| `NEXT_PUBLIC_APP_URL` | URL aplikasi (`http://localhost:3000` atau domain Vercel) |
| `NEXT_PUBLIC_DEMO_MODE` | `true` untuk mode demo lokal, `false` untuk Supabase |

---

## Konfigurasi Supabase

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, lalu jalankan isi file `supabase/migrations/001_initial_schema.sql`.
   - Script ini membuat tabel `profiles`, `materials`, `daily_tx_sequences`, `transactions`, `transaction_items`, `app_settings`.
   - Membuat fungsi RPC `save_purchase_transaction` untuk menghasilkan nomor transaksi unik `PB-DDMMYY-XXX` secara atomik dan menghitung total di sisi server.
   - Mengaktifkan Row Level Security (RLS) dan kebijakan akses untuk `owner` dan `family`.
3. Buat akun pengguna di **Authentication &rarr; Users**.
   - Pengguna pertama dapat diubah perannya menjadi `owner` di tabel `profiles` (`UPDATE public.profiles SET role = 'owner' WHERE id = '<USER_UUID>';`).
4. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di `.env.local`, lalu ubah `NEXT_PUBLIC_DEMO_MODE=false`.

---

## Deploy ke Vercel

1. Push repository ke GitHub/GitLab/Bitbucket.
2. Import project di [Vercel](https://vercel.com).
3. Tambahkan Environment Variables di Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DEMO_MODE=false`).
4. Deploy.

---

## Status Printer Bluetooth 58mm (POS-58) & Setup Android (Capacitor)

### Status Saat Ini
- **Browser Print Fallback (`BrowserReceiptPrinter`)**: Siap digunakan. Menggunakan `@media print` dengan ukuran kertas `58mm` di `src/app/globals.css`.
- **Bluetooth Adapter (`BluetoothReceiptPrinter`)**: Interface & kerangka adapter sudah tersedia di `src/services/printer.ts`.
- **Keterbatasan Browser**: Browser web standar (termasuk Chrome di Android) umumnya tidak mendukung Bluetooth Serial Port Profile (SPP/RFCOMM) yang dipakai kebanyakan printer thermal murah POS-58 secara langsung.

### Langkah Integrasi Native Android dengan Capacitor
Untuk mencetak langsung 1-klik ke printer Bluetooth POS-58 tanpa dialog print browser:
1. Install Capacitor di project:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init "Lapak Besi Sania" "com.lapakbesisania.kasir" --web-dir=out
   ```
2. Install plugin printer Bluetooth ESC/POS yang kompatibel dengan Capacitor (misalnya `capacitor-thermal-printer` atau plugin Bluetooth Serial Android).
3. Tambahkan platform Android & build:
   ```bash
   npx cap add android
   npm run build
   npx cap sync android
   npx cap open android
   ```
4. Implementasikan pemanggilan plugin native di dalam `BluetoothReceiptPrinter` pada `src/services/printer.ts` serta tambahkan izin Bluetooth (`BLUETOOTH_CONNECT`, `BLUETOOTH_SCAN`) di `AndroidManifest.xml`.
