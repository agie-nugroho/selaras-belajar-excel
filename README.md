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

HTML, CSS, dan JavaScript murni (tanpa framework, tanpa build step). Supabase untuk autentikasi dan database (PostgreSQL dengan Row Level Security).

## Struktur

```
index.html            Kerangka halaman (SPA berbasis hash route)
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

```bash
python -m http.server 5173
```

Buka `http://localhost:5173`. Tes mesin rumus:

```bash
node tests/formula.test.js
```

## Menyiapkan Supabase

1. Buat proyek Supabase.
2. Jalankan seluruh isi `supabase/schema.sql` di SQL Editor.
3. Isi `supabaseUrl` dan `supabaseAnonKey` di `js/config.js` (Project Settings → API).

Anon key memang boleh ada di kode klien; yang melindungi data adalah Row Level Security. **Jangan pernah** menaruh `service_role` key di repo ini.

Tanpa kedua nilai itu, aplikasi berjalan dalam mode pratinjau lokal (akun hanya tersimpan di peramban).

## Keamanan

- Content-Security-Policy tanpa skrip inline, Subresource Integrity untuk pustaka Supabase.
- Header keamanan untuk deploy di `_headers` (Netlify/Cloudflare Pages) dan `vercel.json`.
- Row Level Security di semua tabel; XP, paket, ekspor, dan hapus akun hanya lewat fungsi server.

## Batasan

- Pembayaran masih mode uji (tidak ada uang yang ditarik).
- Pembatasan materi premium dan perhitungan pencapaian masih di sisi klien.

## Penulis

Agie Nugroho
