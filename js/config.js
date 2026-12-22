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

  // Saklar Selaras Supply Chain. false = jalur ini tidak tampil di mana pun.
  // Saat dinyalakan, sesuaikan juga judul, deskripsi, dan footer di index.html.
  const scm = true;
  const produk = scm ? 'Excel, SQL, dan Supply Chain' : 'Excel dan SQL';

  global.SELARAS_CONFIG = {
    scm,
    produk,

    supabaseUrl: 'https://gvvotdudovfgcuxkqusp.supabase.co',

    // Alamat situs yang dipakai di tautan email (konfirmasi akun, reset kata sandi).
    // Harus juga terdaftar di Supabase: Authentication → URL Configuration
    // (Site URL dan Redirect URLs). Kosongkan untuk memakai alamat yang sedang dibuka,
    // mis. saat menguji alur email di localhost.
    siteUrl: 'https://selaras.my.id/',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2dm90ZHVkb3ZmZ2N1eGtxdXNwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNjM2NjgsImV4cCI6MjExMTkzOTY2OH0.oPWxFVcW-Y3agVMfuPjmlucQEnNQOaDHHqDAoUwfDSM',

    // Analitik PostHog (js/analytics.js). Kosongkan key untuk mematikan.
    // key: Project API key (phc_..., kunci publik) dari PostHog → Project settings.
    // host: US Cloud. Bila diganti, sesuaikan juga connect-src di index.html dan vercel.json.
    posthog: {
      key: 'phc_BUBrerAcxCBk7yY7Rz54dJBhN854DhKNWm3dzCHsnDLo',
      host: 'https://us.i.posthog.com',
    },

    // Pembayaran lewat QRIS statis, dikonfirmasi manual oleh admin
    // (lihat bagian 3b di supabase/schema.sql).
    // 'qris' = pembayaran sungguhan; 'test' = mode uji tanpa uang (hanya
    // berfungsi bila app_settings.test_payments di database bernilai true).
    payments: 'qris',
    qris: {
      // Gambar QRIS statis, taruh di public/qris.png (atau ubah path ini).
      image: 'qris.png',
      // Ditampilkan ke pembeli setelah menekan "Saya sudah bayar". Kosongkan bila tidak mau menjanjikan waktu.
      confirmEta: 'Biasanya dikonfirmasi kurang dari 1 jam (07.00–22.00 WIB). Di luar jam itu, paling lambat besok pagi.',
      // Teks QRIS statis (diawali 000201). Bila diisi, halaman bayar membuat QR
      // yang nominalnya sudah terisi sesuai tagihan, jadi pembayar tidak perlu
      // mengetik. Ambil dari gambar: node scripts/qris-read.cjs public/qris.png --write
      // Kosong = pakai gambar di atas dan pembayar mengetik nominal sendiri.
      payload: '00020101021126610014COM.GO-JEK.WWW01189360091439855391350210G9855391350303UMI51440014ID.CO.QRIS.WWW0215ID10266565510600303UMI5204899953033605802ID5912AGIE NUGROHO6006BEKASI61051751062070703A016304EBAA',
      // Nama merchant persis seperti yang muncul saat QR di-scan.
      merchant: 'AGIE NUGROHO',
      // Kontak bila paket belum aktif (mis. 'https://wa.me/62812xxxx' atau 'mailto:...').
      contact: '',
    },

    // Level yang terbuka untuk paket Gratis (juga tanpa akun).
    freeLevels: ['pemula'],

    // Paket lama yang tidak dijual lagi, tetap dikenali untuk akun yang sudah memilikinya.
    legacyPlans: [
      { id: 'tahunan', name: 'Tahunan', price: 249000, period: 'per tahun', days: 365, features: [] },
    ],

    // Promo 50 pembeli pertama. Harga dan kuota harus sama dengan supabase/patch-promo.sql;
    // harga coret hanya tampil bila server (promo_left) masih punya kuota untuk akun ini.
    promo: { quota: 50, prices: { bulanan: 24000, selamanya: 99000 } },

    plans: [
      {
        id: 'free',
        name: 'Gratis',
        price: 0,
        period: 'selamanya',
        blurb: 'Untuk mulai dari nol dan melihat apakah cara belajarnya cocok.',
        features: [
          `Level Pemula ${produk}`,
          'Materi dengan contoh bergerak, latihan, dan kuis',
          'Tantangan tingkat Mudah, ruang query SQL, dan Referensi',
          'Progres tersimpan di akun',
        ],
      },
      {
        id: 'bulanan',
        name: '30 Hari',
        price: 39000,
        period: 'untuk 30 hari',
        days: 30,
        blurb: 'Untuk mengejar target cepat, misalnya persiapan tes kerja.',
        features: [
          `Satu paket untuk ${scm ? 3 : 2} produk: ${produk}`,
          `Semua pelajaran, latihan, dan tantangan di ${scm ? 'ketiganya' : 'keduanya'}`,
          scm ? 'Materi yang sering diuji saat tes kerja: XLOOKUP, PivotTable, JOIN, dan KPI gudang' : 'Materi yang sering diuji saat tes kerja: XLOOKUP, PivotTable, dan JOIN',
          'Ujian dan sertifikat tiap materi untuk CV dan LinkedIn',
          'Sekali bayar, tidak diperpanjang otomatis',
        ],
      },
      {
        id: 'selamanya',
        name: 'Lifetime',
        price: 179000,
        period: 'sekali bayar',
        // Tanpa "days": paket ini tidak punya tanggal kedaluwarsa.
        lifetime: true,
        highlight: true,
        blurb: 'Bayar sekali, jadi pegangan kerja yang bisa dibuka lagi kapan pun tanpa dikejar masa aktif.',
        features: [
          'Semua yang ada di paket 30 Hari',
          'Akses tanpa batas waktu',
          'Termasuk pelajaran baru yang ditambahkan nanti',
        ],
      },
    ],
  };
})(window);
