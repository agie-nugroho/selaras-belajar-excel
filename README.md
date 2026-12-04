# Selaras — Belajar Excel, sel demi sel

Platform belajar Microsoft Excel berbahasa Indonesia: 23 pelajaran dari Pemula sampai Mahir. Setiap pelajaran punya empat langkah: modul animasi, materi, latihan rumus yang diperiksa langsung, dan kuis.

## Fitur

- **Lembar kerja interaktif mirip Excel**: mesin rumus sendiri (tanpa `eval`), referensi relatif/absolut, fill handle, salin–tempel, undo/redo, ubah ukuran kolom dan baris.
- **Lab**: lembar bebas untuk mencoba rumus, dengan impor dan ekspor CSV.
- **Gamifikasi**: XP, 10 level, 15 pencapaian, check-in harian dengan kalender, dan papan peringkat.
- **Akun** (Supabase): progres dan XP tersinkron, unduh data (JSON), hapus akun.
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
js/data/              Isi pelajaran, slide, dan referensi fungsi
supabase/schema.sql   Tabel, RLS, dan fungsi server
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
- **Vercel / Netlify / Cloudflare Pages** (disarankan untuk keamanan penuh): impor repo ini, perintah build `npm run build`, folder keluaran `dist`. Header keamanan (CSP, HSTS, X-Frame-Options, dll.) dibaca dari `vercel.json` atau `public/_headers`.

## Menyiapkan Supabase

1. Buat proyek Supabase.
2. Jalankan seluruh isi `supabase/schema.sql` di SQL Editor.
3. Isi `supabaseUrl` dan `supabaseAnonKey` di `js/config.js` (Project Settings → API).

Anon key memang boleh ada di kode klien; yang melindungi data adalah Row Level Security. **Jangan pernah** menaruh `service_role` key di repo ini.

Tanpa kedua nilai itu, aplikasi berjalan dalam mode pratinjau lokal (akun hanya tersimpan di peramban).

## Keamanan

- Content-Security-Policy ketat: `script-src 'self'` saja, tanpa skrip inline dan tanpa CDN pihak ketiga. Pustaka Supabase dan font ikut dibundel, jadi satu-satunya domain luar yang dihubungi adalah proyek Supabase sendiri.
- Header keamanan untuk deploy di `public/_headers` (Netlify/Cloudflare Pages) dan `vercel.json`.
- `npm audit` dijalankan di setiap deploy; build gagal bila ada celah tingkat tinggi.
- Row Level Security di semua tabel; XP, paket, ekspor, dan hapus akun hanya lewat fungsi server.

## Batasan

- Pembayaran masih mode uji (tidak ada uang yang ditarik).
- Pembatasan materi premium dan perhitungan pencapaian masih di sisi klien.

## Penulis

Agie Nugroho
