/*
 * Konfigurasi Selaras.
 *
 * Login sungguhan memakai Supabase. Isi supabaseUrl dan supabaseAnonKey
 * dari Project Settings → API di dasbor Supabase. Anon key memang boleh ada
 * di kode klien: yang melindungi data adalah Row Level Security di
 * supabase/schema.sql, bukan kerahasiaan kunci ini.
 *
 * JANGAN pernah menaruh service_role key di file ini.
 *
 * Selama dua nilai itu kosong, Selaras berjalan dalam "mode pratinjau lokal":
 * akun hanya tersimpan di peramban ini dan tidak aman untuk pengguna sungguhan.
 */
(function (global) {
  'use strict';

  global.SELARAS_CONFIG = {
    supabaseUrl: 'https://gvvotdudovfgcuxkqusp.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2dm90ZHVkb3ZmZ2N1eGtxdXNwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNjM2NjgsImV4cCI6MjExMTkzOTY2OH0.oPWxFVcW-Y3agVMfuPjmlucQEnNQOaDHHqDAoUwfDSM',

    // Pembayaran lewat Midtrans Snap (Edge Function supabase/functions/midtrans-*).
    // 'midtrans' = pembayaran sungguhan; 'test' = mode uji tanpa uang (hanya
    // berfungsi bila app_settings.test_payments di database bernilai true).
    payments: 'midtrans',
    // false = Midtrans Sandbox (uang tidak sungguhan). Samakan dengan secret
    // MIDTRANS_IS_PRODUCTION di Supabase.
    midtransProduction: false,

    // Level yang terbuka untuk paket Gratis (juga tanpa akun).
    freeLevels: ['pemula'],

    plans: [
      {
        id: 'free',
        name: 'Gratis',
        price: 0,
        period: 'selamanya',
        blurb: 'Untuk mulai dari nol dan melihat apakah cara belajarnya cocok.',
        features: [
          '7 pelajaran level Pemula',
          'Modul animasi, latihan, dan kuis',
          'Lab spreadsheet dan halaman Referensi',
          'Progres tersimpan di akun',
        ],
      },
      {
        id: 'bulanan',
        name: 'Bulanan',
        price: 29000,
        period: 'per bulan',
        days: 30,
        blurb: 'Buka semua level saat kamu sedang mengejar target belajar.',
        features: [
          'Semua 23 pelajaran, Pemula sampai Mahir',
          'Latihan VLOOKUP, XLOOKUP, dynamic array, LET',
          'Materi PivotTable dan Power Query',
          'Bisa berhenti kapan saja',
        ],
      },
      {
        id: 'tahunan',
        name: 'Tahunan',
        price: 249000,
        period: 'per tahun',
        days: 365,
        highlight: true,
        blurb: 'Pilihan paling hemat untuk mahasiswa yang belajar sambil kuliah.',
        features: [
          'Semua yang ada di paket Bulanan',
          'Akses penuh selama 12 bulan',
          'Sekali bayar, tanpa tagihan bulanan',
        ],
      },
    ],
  };
})(window);
