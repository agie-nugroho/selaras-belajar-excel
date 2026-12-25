# Selaras — Belajar Excel, sel demi sel

Platform belajar Microsoft Excel berbahasa Indonesia: 35 pelajaran dari Pemula sampai Mahir. Setiap pelajaran punya tiga langkah: materi dengan contoh rumus bergerak, latihan rumus yang diperiksa langsung, dan kuis.

## Fitur

- **Lembar kerja interaktif mirip Excel**: mesin rumus sendiri (tanpa `eval`), referensi relatif/absolut, fill handle, salin–tempel, undo/redo, ubah ukuran kolom dan baris.
- **Kurikulum yang bisa dicari**: cari pelajaran berdasarkan judul, topik, atau nama fungsi, lalu saring yang belum selesai, sudah selesai, atau punya catatan.
- **Latihan harian**: satu soal acak per hari dari level yang sudah terbuka, dengan tombol untuk meminta soal lain.
- **Catatan pribadi** di setiap pelajaran, tersimpan otomatis di peramban.
- **Referensi fungsi**: 116 fungsi dengan sintaks dan contoh, termasuk statistik (STDEV, QUARTILE, CORREL), keuangan (PMT, FV, NPV, IRR), dan array dinamis (TAKE, VSTACK, CHOOSECOLS).
- **Latihan**: 41 fungsi dengan 91 soal pendek berlatar pekerjaan kantor. Soal pertama tiap fungsi gratis.
- **Tantangan**: 100 kasus kerja (penjualan, admin & HR, keuangan, gudang, analisis data) bertingkat Mudah, Sedang, dan Sulit, yang menggabungkan beberapa fungsi. XP-nya +20, +30, atau +50 sesuai tingkat.
- **Dataset latihan**: 10 dataset fiktif seukuran data kerja (180–782 baris, 12–16 kolom) dari berbagai bidang, lengkap dengan kamus data, kegunaan, dan 10–13 soal berjenjang. Bisa diunduh sebagai CSV.
- **Gamifikasi**: XP, 10 level, 15 pencapaian, check-in harian dengan kalender, dan papan peringkat.
- **Akun** (Supabase): progres dan XP tersinkron, unduh data (JSON), hapus akun.
- **Pembayaran QRIS statis**: satu gambar QR untuk semua tagihan, nominal dibuat unik (harga + kode 1–999) supaya mudah dicocokkan; paket aktif setelah admin mengonfirmasi.
- **Mode gelap**, pengaturan animasi, dan tampilan responsif (ponsel, tablet, desktop).
- **Bisa dipasang sebagai aplikasi** (manifest + service worker).

## Teknologi

HTML, CSS, dan JavaScript murni (tanpa framework UI), di-build dengan **Vite**: digabung, diperkecil, dan diberi nama file ber-hash. Supabase untuk autentikasi dan database (PostgreSQL dengan Row Level Security). Font di-host sendiri lewat Fontsource.

## Struktur

```
index.html            Kerangka halaman (SPA berbasis hash route)
js/main.js            Titik masuk Vite (mengimpor CSS, font, dan semua modul)
public/               Berkas yang disalin apa adanya: sw.js, manifest, ikon, boot.js, _headers
css/                  Design system, tema terang/gelap, halaman akun
js/formula.js         Parser dan evaluator rumus
js/sheet.js           Model dan tampilan lembar kerja
js/app.js             Router dan halaman
js/gamify.js          Level, check-in harian, pencapaian
js/auth.js            Login (Supabase, atau mode pratinjau lokal)
js/data/              Isi pelajaran, contoh rumus bergerak, dan referensi fungsi
supabase/schema.sql   Tabel, RLS, dan fungsi server
public/qris.png       Gambar QRIS toko (dipasang sendiri, lihat di bawah)
tests/                Tes mesin rumus
```

## Menjalankan secara lokal

Butuh Node.js 20 ke atas.

```bash
npm install
npm run dev       # server pengembangan di http://localhost:5173
npm test          # tes mesin rumus
npm run build     # hasil siap deploy di dist/
npm run preview   # mencoba hasil build di http://localhost:4173
```

## Deploy

- **GitHub Pages**: otomatis lewat `.github/workflows/deploy.yml` setiap push ke `main` (tes, audit dependensi, build, terbit). Pages tidak bisa mengirim header HTTP, jadi perlindungannya hanya CSP lewat meta tag.
- **Vercel** (aktif): https://selaras.my.id (cadangan: https://selaras-pied.vercel.app), proyek `selaras` di team `agie-nug`. Deploy manual: `npm run build`, lalu jalankan `vercel deploy --prod` dari folder berisi `dist` + `vercel.json` + `.vercel/project.json` (tanpa riwayat git, karena team Hobby memblokir deploy dari commit yang penulisnya tidak dikenali).
- **Vercel / Netlify / Cloudflare Pages** (disarankan untuk keamanan penuh): impor repo ini, perintah build `npm run build`, folder keluaran `dist`. Header keamanan (CSP, HSTS, X-Frame-Options, dll.) dibaca dari `vercel.json` atau `public/_headers`.

## Menyiapkan Supabase

1. Buat proyek Supabase.
2. Jalankan seluruh isi `supabase/schema.sql` di SQL Editor.
   Untuk mengosongkan semua akun dan mulai dari nol, pakai `supabase/reset.sql` (permanen), lalu jalankan ulang `schema.sql`.
3. Isi `supabaseUrl` dan `supabaseAnonKey` di `js/config.js` (Project Settings → API).
4. Di Authentication → URL Configuration, isi **Site URL** dengan alamat situs (mis. `https://agie-nugroho.github.io/selaras-belajar-excel/`) dan tambahkan alamat yang sama ke **Redirect URLs**. Samakan dengan `siteUrl` di `js/config.js`. Tanpa ini, tautan konfirmasi email dan reset kata sandi mengarah ke Site URL bawaan (localhost).
5. Pasang SMTP sendiri di Authentication → Emails → SMTP Settings (mis. Resend atau Brevo). Layanan email bawaan Supabase hanya mengirim ke anggota tim proyek dan dibatasi sekitar 2 email per jam, jadi email konfirmasi dan reset kata sandi tidak sampai ke pengguna lain.
6. (Disarankan) Di Authentication → Emails → Templates, ganti tautan bawaan `{{ .ConfirmationURL }}` supaya tautan bisa dibuka di peramban atau perangkat mana pun:
   - **Confirm signup**: `{{ .SiteURL }}?token_hash={{ .TokenHash }}&type=email`
   - **Reset Password**: `{{ .SiteURL }}?token_hash={{ .TokenHash }}&type=recovery`

   Dengan tautan bawaan, reset kata sandi hanya berhasil bila tautannya dibuka di peramban yang sama tempat pengguna memintanya.
7. (Opsional) **Masuk dengan Google.** Tombolnya muncul otomatis di halaman Masuk dan Daftar begitu provider Google aktif:
   1. Di [Google Cloud Console](https://console.cloud.google.com/), buat proyek, isi **OAuth consent screen** (tipe External, nama aplikasi Selaras), lalu buat **OAuth client ID** tipe *Web application*.
   2. Di **Authorized redirect URIs**, isi `https://<id-proyek>.supabase.co/auth/v1/callback` (salin persisnya dari Supabase → Authentication → Sign In / Providers → Google).
   3. Salin **Client ID** dan **Client Secret** ke Supabase → Authentication → Sign In / Providers → Google, lalu aktifkan.
   4. Pastikan Site URL dan Redirect URLs dari langkah 4 sudah benar, karena setelah login Google pengguna dikembalikan ke alamat itu.

   Login Google tidak mengirim email apa pun, jadi tidak terpengaruh batas pengiriman email. Akun yang hanya memakai Google tidak punya kata sandi; untuk menghapus akun, pengguna mengetik ulang emailnya dan harus baru saja masuk lewat Google (maksimal 10 menit).

Anon key memang boleh ada di kode klien; yang melindungi data adalah Row Level Security. **Jangan pernah** menaruh `service_role` key di repo ini.

Tanpa kedua nilai itu, aplikasi berjalan dalam mode pratinjau lokal (akun hanya tersimpan di peramban).

## Menyiapkan pembayaran QRIS

Harga dan kode unik ditentukan di server (fungsi `create_order`), bukan di peramban. Setiap tagihan terbuka punya nominal yang berbeda, jadi mutasi rekening bisa dicocokkan ke satu pesanan.

1. Simpan gambar QRIS toko sebagai `public/qris.png` (PNG, sebaiknya persegi). Sebelum file ini ada, halaman bayar menampilkan "Kode QR belum dipasang".
2. Di `js/config.js`, isi `qris.merchant` (nama yang tampil saat QR dipindai) dan `qris.contact` (link `https://wa.me/...` atau `mailto:...`).
3. Jalankan ulang `supabase/schema.sql` di SQL Editor (tabel `orders` dan fungsi pembayaran).
4. Opsional, supaya nominal terisi otomatis: jalankan `node scripts/qris-read.cjs public/qris.png --write`. Skrip membaca teks QRIS statis dari gambar dan menyimpannya ke `qris.payload`. Halaman bayar lalu membuat QR baru per tagihan dengan nominal (harga + kode unik) sudah terisi, jadi pembayar tinggal konfirmasi.

### QR bernominal: yang perlu diketahui

- QR dibuat di peramban dari QRIS statis toko: merchant, NMID, dan rekening tujuan sama persis, hanya tag nominal (54) yang ditambahkan dan CRC dihitung ulang (`js/qris.js`, diuji di `tests/qris.test.js`). Ini bukan QRIS dinamis resmi dari penyedia pembayaran.
- **Uji dulu sebelum dipakai**: buat satu tagihan, lalu scan dari GoPay, satu e-wallet lain, dan satu m-banking. Pastikan nominal muncul dan tidak bisa diubah, nama merchant benar, dan dana masuk ke GoPay Merchant. Bila ada aplikasi yang menolak, kosongkan lagi `qris.payload`: halaman bayar kembali ke gambar statis dan pembayar mengetik nominal.
- Bila teks QRIS rusak, halaman bayar otomatis memakai `qris.png` dan meminta pembayar mengetik nominal.

Alur pesanan: `pending` (tagihan dibuat) → `awaiting` (pengguna menekan "Saya sudah bayar") → `paid`. Tagihan yang tidak dibayar menjadi `expired` setelah 24 jam.

### Mengonfirmasi pembayaran (admin)

Cara termudah: buka `#/admin` (tombol **Dashboard admin** muncul di halaman Akun). Halaman ini butuh `supabase/patch-admin.sql` dan akun yang terdaftar di tabel `public.admins`:

```sql
insert into public.admins (user_id)
select id from auth.users where email = '<email admin>' and email_confirmed_at is not null;
```

Setelah pesanan diterima, pembeli otomatis mendapat email "Paket kamu sudah aktif" lewat Resend (`supabase/patch-email-lunas.sql`).

Lewat SQL Editor juga bisa:

```sql
-- Pesanan yang perlu dicek (status awaiting di atas)
select * from public.admin_orders limit 50;

-- Nominal cocok dengan mutasi: aktifkan paket
select public.confirm_order('SLR-...');

-- Tidak ada dana masuk / nominal salah
select public.reject_order('SLR-...', 'Dana tidak ditemukan, hubungi kami.');

-- Dana dikembalikan: paket dicabut
select public.refund_order('SLR-...', 'Refund diproses.');
```

Cocokkan **nominal persis** (termasuk kode unik) dan waktu transaksi di aplikasi bank/e-wallet sebelum menekan konfirmasi.

## Keamanan

- Content-Security-Policy ketat: `script-src 'self'` saja, tanpa skrip inline dan tanpa CDN pihak ketiga. Pustaka Supabase dan font ikut dibundel, jadi satu-satunya domain luar yang dihubungi adalah proyek Supabase sendiri.
- Header keamanan untuk deploy di `public/_headers` (Netlify/Cloudflare Pages) dan `vercel.json`.
- `npm audit` dijalankan di setiap deploy; build gagal bila ada celah tingkat tinggi.
- Row Level Security di semua tabel; XP, paket, ekspor, dan hapus akun hanya lewat fungsi server.
- Aktivasi paket uji (`activate_test_plan`) dimatikan di database; paket berbayar hanya bisa aktif lewat `confirm_order`, yang tidak bisa dipanggil dari peramban.

## Batasan

- Konfirmasi pembayaran masih manual, jadi paket tidak aktif seketika. Sebelum `schema.sql` versi terbaru dijalankan, tombol bayar menampilkan pesan bahwa pembayaran belum aktif.
- Pembatasan materi premium dan perhitungan pencapaian masih di sisi klien.

## Penulis

Agie Nugroho
