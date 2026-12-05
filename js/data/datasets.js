/*
 * Dataset latihan mandiri.
 *
 * Semua data di sini FIKTIF dan dibangkitkan dengan generator acak ber-seed,
 * jadi isinya selalu sama di setiap kunjungan dan setiap pengguna. Ukurannya
 * sengaja dibatasi 30 baris data × maksimal 9 kolom supaya muat di Lab
 * (40 baris × 16 kolom, A–P) dan masih menyisakan kolom bantu untuk soal.
 *
 * Tipe kolom: teks, angka, rupiah, tanggal (YYYY-MM-DD), persen (0–1).
 */
(function (global) {
  'use strict';

  /* ---- Generator acak ber-seed (mulberry32) ---- */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const helpers = (seed) => {
    const r = rng(seed);
    const int = (a, b) => a + Math.floor(r() * (b - a + 1));
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const weighted = (pairs) => {
      const total = pairs.reduce((s, p) => s + p[1], 0);
      let x = r() * total;
      for (const [v, w] of pairs) { x -= w; if (x < 0) return v; }
      return pairs[pairs.length - 1][0];
    };
    const round = (n, step) => Math.round(n / step) * step;
    return { r, int, pick, weighted, round };
  };
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function addDays(iso, days) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const byDate = (i) => (a, b) => (a[i] < b[i] ? -1 : a[i] > b[i] ? 1 : 0);

  const C = (name, type, desc) => ({ name, type, desc });
  const T = (level, q, hint, formula) => ({ level, q, hint, formula });

  const FIRST = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hadi', 'Indah', 'Joko', 'Kartika', 'Lukman', 'Maya', 'Nanda', 'Oki', 'Putri', 'Rangga', 'Sari', 'Tono', 'Umi', 'Vina', 'Wahyu', 'Yusuf', 'Zahra', 'Rina', 'Bayu', 'Laras', 'Dimas', 'Ayu', 'Reza', 'Nadia', 'Galih'];
  const LAST = ['Pratama', 'Santoso', 'Wijaya', 'Lestari', 'Saputra', 'Hidayat', 'Kurniawan', 'Permata', 'Nugraha', 'Rahayu', 'Setiawan', 'Puspita', 'Siregar', 'Hasibuan', 'Utami', 'Wibowo'];
  function names(h, n) {
    const out = new Set();
    while (out.size < n) out.add(`${h.pick(FIRST)} ${h.pick(LAST)}`);
    return [...out];
  }

  /* ------------------------------------------------------------------ */
  /* 1. Penjualan kedai kopi                                             */
  /* ------------------------------------------------------------------ */
  function kopi() {
    const h = helpers(101);
    const menu = [['Kopi Susu', 'Kopi', 22000], ['Americano', 'Kopi', 20000], ['Cappuccino', 'Kopi', 28000], ['Matcha Latte', 'Non-kopi', 30000], ['Cokelat', 'Non-kopi', 25000], ['Croissant', 'Makanan', 18000], ['Roti Bakar', 'Makanan', 20000]];
    const rows = [];
    for (let i = 0; i < 30; i++) {
      const [prod, cat, price] = h.weighted(menu.map((m, k) => [m, k < 2 ? 3 : 2]));
      rows.push([addDays('2026-01-02', h.int(0, 27)), h.weighted([['Bandung', 3], ['Jakarta', 4], ['Yogyakarta', 2]]), prod, cat, h.weighted([[1, 5], [2, 3], [3, 2], [4, 1]]), price, h.weighted([['QRIS', 5], ['Tunai', 3], ['Debit', 2]])]);
    }
    rows.sort(byDate(0));
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 2. Data karyawan                                                    */
  /* ------------------------------------------------------------------ */
  function karyawan() {
    const h = helpers(202);
    const nm = names(h, 30);
    const base = { Staf: [5200000, 7500000], Supervisor: [8500000, 11500000], Manajer: [14000000, 19000000] };
    return nm.map((n, i) => {
      const jab = h.weighted([['Staf', 6], ['Supervisor', 3], ['Manajer', 1]]);
      const [lo, hi] = base[jab];
      const status = jab === 'Staf' ? h.weighted([['Kontrak', 4], ['Tetap', 5]]) : 'Tetap';
      return [`K-${1001 + i}`, n, h.pick(['Keuangan', 'Pemasaran', 'Operasional', 'IT', 'SDM']), jab, addDays('2016-01-04', h.int(0, 3600)), status, h.round(h.int(lo, hi), 50000), h.weighted([['Jakarta', 4], ['Bandung', 2], ['Surabaya', 2], ['Semarang', 1]])];
    });
  }

  /* ------------------------------------------------------------------ */
  /* 3. Nilai rapor siswa                                                */
  /* ------------------------------------------------------------------ */
  function nilai() {
    const h = helpers(303);
    const nm = names(h, 30);
    return nm.map((n, i) => {
      const skill = h.int(58, 92);
      const sc = () => Math.max(40, Math.min(100, skill + h.int(-12, 10)));
      return [`24${pad(101 + i, 3)}`, n, ['XI-A', 'XI-B', 'XI-C'][i % 3], sc(), sc(), sc(), sc(), h.int(72, 100) / 100];
    });
  }

  /* ------------------------------------------------------------------ */
  /* 4. Stok gudang                                                      */
  /* ------------------------------------------------------------------ */
  function gudang() {
    const h = helpers(404);
    const items = [
      ['Kertas HVS A4', 'ATK', 45000], ['Pulpen Hitam (lusin)', 'ATK', 24000], ['Map Plastik', 'ATK', 3500], ['Stapler', 'ATK', 28000], ['Spidol Papan', 'ATK', 9000], ['Amplop Cokelat', 'ATK', 1500],
      ['Sabun Cuci Tangan', 'Kebersihan', 18000], ['Tisu Gulung', 'Kebersihan', 6000], ['Cairan Pel', 'Kebersihan', 22000], ['Kantong Sampah', 'Kebersihan', 15000], ['Lap Microfiber', 'Kebersihan', 12000],
      ['Kardus Kecil', 'Kemasan', 3000], ['Kardus Besar', 'Kemasan', 6500], ['Lakban Cokelat', 'Kemasan', 11000], ['Bubble Wrap (roll)', 'Kemasan', 65000], ['Plastik Klip', 'Kemasan', 9500], ['Stiker Label', 'Kemasan', 14000],
      ['Baterai AA (4 pcs)', 'Elektronik', 32000], ['Kabel Roll', 'Elektronik', 85000], ['Lampu LED 12W', 'Elektronik', 38000], ['Mouse USB', 'Elektronik', 55000], ['Flashdisk 32GB', 'Elektronik', 75000],
      ['Galon Air', 'Konsumsi', 21000], ['Kopi Sachet (box)', 'Konsumsi', 48000], ['Gula 1 kg', 'Konsumsi', 17000], ['Teh Celup (box)', 'Konsumsi', 9000], ['Air Mineral (dus)', 'Konsumsi', 42000], ['Biskuit (box)', 'Konsumsi', 36000],
      ['Tinta Printer', 'ATK', 95000], ['Masker (box)', 'Kebersihan', 30000],
    ];
    const sup = { ATK: ['CV Sinar Jaya', 'PT Kantor Prima'], Kebersihan: ['CV Bersih Selalu', 'PT Kantor Prima'], Kemasan: ['UD Kemas Mandiri'], Elektronik: ['PT Elektra Niaga'], Konsumsi: ['Toko Grosir Makmur', 'UD Kemas Mandiri'] };
    return items.map(([n, cat, price], i) => {
      const min = h.pick([10, 15, 20, 25, 30, 50]);
      const stock = h.r() < 0.3 ? h.int(0, min - 1) : h.int(min, min * 4);
      return [`BRG-${pad(i + 1, 3)}`, n, cat, stock, min, price, h.pick(sup[cat]), addDays('2026-03-02', h.int(0, 115))];
    });
  }

  /* ------------------------------------------------------------------ */
  /* 5. Arus kas bulanan                                                 */
  /* ------------------------------------------------------------------ */
  function kas() {
    const h = helpers(505);
    const fixed = [
      ['2026-03-01', 'Pemasukan', 'Gaji', 'Gaji bulan Maret', 6500000, 'Transfer'],
      ['2026-03-02', 'Pengeluaran', 'Tagihan', 'Sewa kos', 1500000, 'Transfer'],
      ['2026-03-03', 'Pengeluaran', 'Tabungan', 'Setor tabungan rutin', 1000000, 'Transfer'],
      ['2026-03-05', 'Pengeluaran', 'Tagihan', 'Listrik token', 200000, 'E-wallet'],
      ['2026-03-06', 'Pengeluaran', 'Tagihan', 'Paket internet', 150000, 'E-wallet'],
      ['2026-03-14', 'Pemasukan', 'Freelance', 'Desain logo klien', 1200000, 'Transfer'],
      ['2026-03-25', 'Pemasukan', 'Freelance', 'Input data UMKM', 750000, 'Transfer'],
    ];
    const vari = [
      ['Makan', ['Makan siang', 'Makan malam', 'Belanja sayur', 'Kopi dan camilan'], 18000, 85000, ['Tunai', 'E-wallet']],
      ['Transportasi', ['Ojek online', 'Bensin motor', 'KRL'], 10000, 60000, ['E-wallet', 'Tunai']],
      ['Belanja', ['Kebutuhan mandi', 'Baju kerja', 'Perlengkapan kamar'], 45000, 350000, ['E-wallet', 'Transfer']],
      ['Hiburan', ['Nonton bioskop', 'Langganan streaming', 'Nongkrong'], 50000, 150000, ['E-wallet', 'Tunai']],
    ];
    const rows = fixed.slice();
    while (rows.length < 30) {
      const [cat, desc, lo, hi, pays] = h.weighted([[vari[0], 6], [vari[1], 4], [vari[2], 2], [vari[3], 2]]);
      rows.push([addDays('2026-03-01', h.int(0, 30)), 'Pengeluaran', cat, h.pick(desc), h.round(h.int(lo, hi), 1000), h.pick(pays)]);
    }
    rows.sort(byDate(0));
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 6. Pesanan toko online                                              */
  /* ------------------------------------------------------------------ */
  function pesanan() {
    const h = helpers(606);
    const days = { 'DKI Jakarta': [1, 3], 'Jawa Barat': [1, 4], 'Jawa Timur': [2, 5], 'Sumatera Utara': [3, 7], 'Sulawesi Selatan': [4, 8], 'Bali': [2, 6] };
    const rows = [];
    for (let i = 0; i < 30; i++) {
      const prov = h.weighted([['DKI Jakarta', 5], ['Jawa Barat', 5], ['Jawa Timur', 4], ['Sumatera Utara', 2], ['Sulawesi Selatan', 2], ['Bali', 2]]);
      const kurir = h.pick(['JNE', 'J&T', 'SiCepat', 'AnterAja']);
      const cat = h.pick(['Fashion', 'Elektronik', 'Kecantikan', 'Rumah Tangga']);
      const total = h.round(cat === 'Elektronik' ? h.int(150000, 1500000) : h.int(45000, 450000), 500);
      const status = h.weighted([['Selesai', 22], ['Dibatalkan', 4], ['Retur', 3]]);
      const tgl = addDays('2026-04-01', h.int(0, 27));
      const [a, b] = days[prov];
      const lama = h.int(a, b) + (kurir === 'AnterAja' ? 1 : 0);
      const terima = status === 'Dibatalkan' ? '' : addDays(tgl, lama);
      const rating = status === 'Selesai' ? h.weighted([[5, 6], [4, 4], [3, 2], [2, 1]]) - (lama > 5 ? 1 : 0) : status === 'Retur' ? h.int(1, 2) : '';
      rows.push([null, tgl, terima, prov, kurir, cat, total, status, rating]);
    }
    rows.sort(byDate(1));
    rows.forEach((r, i) => { r[0] = `INV-04${pad(i + 1, 3)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 7. Kunjungan pasien klinik                                          */
  /* ------------------------------------------------------------------ */
  function klinik() {
    const h = helpers(707);
    const rows = [];
    for (let i = 0; i < 30; i++) {
      const poli = h.weighted([['Umum', 5], ['Gigi', 2], ['Anak', 3], ['KIA', 2]]);
      const umur = poli === 'Anak' ? h.int(1, 14) : poli === 'KIA' ? h.int(19, 38) : h.int(16, 74);
      const jk = poli === 'KIA' ? 'P' : h.pick(['L', 'P']);
      const pen = h.weighted([['BPJS', 6], ['Umum', 3], ['Asuransi', 1]]);
      const wait = pen === 'BPJS' ? h.int(15, 75) : h.int(5, 40);
      const fee = { Umum: [75000, 150000], Gigi: [150000, 450000], Anak: [80000, 160000], KIA: [100000, 200000] }[poli];
      const biaya = pen === 'BPJS' ? 0 : h.round(h.int(fee[0], fee[1]), 5000);
      rows.push([null, addDays('2026-05-04', h.int(0, 11)), poli, jk, umur, pen, wait, biaya]);
    }
    rows.sort(byDate(1));
    rows.forEach((r, i) => { r[0] = `KJ-${pad(i + 1, 3)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 8. Produksi harian pabrik                                           */
  /* ------------------------------------------------------------------ */
  function produksi() {
    const h = helpers(808);
    const ops = { Pagi: ['Rudi', 'Siti'], Siang: ['Agus', 'Lina'], Malam: ['Bambang', 'Yanti'] };
    const mesinBias = { 'M-01': 0, 'M-02': 0.02, 'M-03': -0.01, 'M-04': 0.04 };
    const rows = [];
    let day = 0;
    for (let d = 0; d < 10; d++) {
      while ([0, 6].includes(new Date(addDays('2026-06-01', day) + 'T00:00:00Z').getUTCDay())) day++;
      const tgl = addDays('2026-06-01', day++);
      for (const shift of ['Pagi', 'Siang', 'Malam']) {
        const mesin = h.pick(Object.keys(mesinBias));
        const target = shift === 'Malam' ? 450 : 500;
        const hasil = Math.round(target * (0.86 + h.r() * 0.2 - (shift === 'Malam' ? 0.03 : 0)));
        const cacat = Math.max(0, Math.round(hasil * (0.012 + mesinBias[mesin] * 0.5 + h.r() * 0.025 + (shift === 'Malam' ? 0.01 : 0))));
        rows.push([tgl, shift, mesin, h.pick(ops[shift]), target, hasil, cacat]);
      }
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 9. Harga pangan mingguan                                            */
  /* ------------------------------------------------------------------ */
  function pangan() {
    const h = helpers(909);
    const kom = [['Beras Medium', 'kg', 13500, 0.01], ['Cabai Merah', 'kg', 42000, 0.12], ['Bawang Merah', 'kg', 36000, 0.07], ['Telur Ayam', 'kg', 29000, 0.03], ['Minyak Goreng', 'liter', 18000, 0.015]];
    const city = [1, 0.97, 1.04];
    const rows = [];
    for (const [nama, sat, base, vol] of kom) {
      let p = base;
      for (let w = 0; w < 6; w++) {
        p = p * (1 + (h.r() - 0.4) * vol * 2);
        const step = base > 20000 ? 500 : 100;
        rows.push([addDays('2026-07-06', w * 7), nama, sat, ...city.map((c) => h.round(p * c * (1 + (h.r() - 0.5) * 0.04), step))]);
      }
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 10. Kampanye iklan digital                                          */
  /* ------------------------------------------------------------------ */
  function iklan() {
    const h = helpers(1010);
    const ch = { Instagram: [0.012, 0.025, 450], TikTok: [0.015, 0.018, 300], 'Google Ads': [0.035, 0.045, 1400], Facebook: [0.009, 0.02, 500], YouTube: [0.006, 0.015, 900] };
    const camp = ['Promo Gajian', 'Produk Baru', 'Diskon Akhir Pekan', 'Bundling Hemat'];
    const rows = [];
    for (let w = 0; w < 6; w++) {
      for (const [kanal, [ctr, cr, cpc]] of Object.entries(ch)) {
        const biaya = h.round(h.int(400000, 2500000), 10000);
        const klik = Math.round(biaya / (cpc * (0.75 + h.r() * 0.5)));
        const impresi = Math.round(klik / (ctr * (0.8 + h.r() * 0.4)));
        const konv = Math.round(klik * cr * (0.5 + h.r()));
        const aov = h.int(110000, 190000);
        rows.push([addDays('2026-08-03', w * 7), kanal, h.pick(camp), biaya, impresi, klik, konv, h.round(konv * aov, 1000)]);
      }
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* Katalog                                                             */
  /* ------------------------------------------------------------------ */
  const list = [
    {
      id: 'penjualan-kopi', title: 'Penjualan Kedai Kopi', field: 'Ritel & F&B', level: 'Pemula',
      summary: 'Transaksi harian kedai kopi di tiga cabang selama Januari.',
      context: 'Pemilik kedai kopi dengan tiga cabang ingin tahu cabang dan menu mana yang paling laku, serta seberapa banyak pelanggan sudah membayar non-tunai. Setiap baris adalah satu transaksi.',
      uses: ['Laporan penjualan harian dan bulanan', 'Menentukan menu andalan dan stok bahan baku', 'Membandingkan kinerja antarcabang'],
      columns: [C('Tanggal', 'tanggal', 'Tanggal transaksi'), C('Cabang', 'teks', 'Lokasi kedai'), C('Produk', 'teks', 'Menu yang dibeli'), C('Kategori', 'teks', 'Kopi, Non-kopi, atau Makanan'), C('Qty', 'angka', 'Jumlah porsi'), C('Harga', 'rupiah', 'Harga satuan'), C('Metode Bayar', 'teks', 'QRIS, Tunai, atau Debit')],
      build: kopi,
      tasks: [
        T('Pemula', 'Buat kolom H "Total" berisi Qty × Harga untuk setiap transaksi.', 'Kalikan dua kolom di baris yang sama, lalu salin rumus ke bawah.', '=E2*F2'),
        T('Pemula', 'Berapa total pendapatan seluruh cabang selama Januari?', 'Jumlahkan kolom Total yang baru kamu buat.', '=SUM(H2:H31)'),
        T('Menengah', 'Hitung pendapatan masing-masing cabang. Cabang mana yang paling besar?', 'SUMIF dengan kriteria nama cabang.', '=SUMIF(B2:B31,"Bandung",H2:H31)'),
        T('Menengah', 'Berapa persen transaksi yang dibayar dengan QRIS?', 'Hitung transaksi QRIS, lalu bagi dengan jumlah semua transaksi.', '=COUNTIF(G2:G31,"QRIS")/COUNTA(G2:G31)'),
        T('Menengah', 'Berapa rata-rata nilai transaksi untuk kategori Kopi?', 'AVERAGEIF dengan kriteria kategori.', '=AVERAGEIF(D2:D31,"Kopi",H2:H31)'),
        T('Mahir', 'Buat daftar produk unik dan total porsi terjual untuk tiap produk. Menu mana yang paling laku?', 'UNIQUE di J2 untuk daftar produk, lalu SUMIF di K2 yang merujuk ke J2.', '=SUMIF($C$2:$C$31,J2,$E$2:$E$31)'),
      ],
    },
    {
      id: 'data-karyawan', title: 'Data Karyawan', field: 'SDM', level: 'Menengah',
      summary: 'Daftar 30 karyawan lengkap dengan departemen, jabatan, status, dan gaji.',
      context: 'Tim SDM perlu merangkum komposisi karyawan, menghitung masa kerja, dan menyiapkan simulasi tunjangan berdasarkan jabatan. Setiap baris adalah satu karyawan.',
      uses: ['Rekap jumlah karyawan per departemen dan status', 'Perhitungan masa kerja dan tunjangan', 'Pencarian data karyawan berdasarkan ID'],
      columns: [C('ID', 'teks', 'Nomor induk karyawan'), C('Nama', 'teks', 'Nama karyawan (fiktif)'), C('Departemen', 'teks', 'Unit kerja'), C('Jabatan', 'teks', 'Staf, Supervisor, atau Manajer'), C('Tanggal Masuk', 'tanggal', 'Tanggal mulai bekerja'), C('Status', 'teks', 'Tetap atau Kontrak'), C('Gaji Pokok', 'rupiah', 'Gaji pokok per bulan'), C('Kota', 'teks', 'Kota penempatan')],
      build: karyawan,
      tasks: [
        T('Pemula', 'Berapa jumlah karyawan berstatus Kontrak?', 'COUNTIF pada kolom Status.', '=COUNTIF(F2:F31,"Kontrak")'),
        T('Pemula', 'Berapa gaji pokok tertinggi dan terendah?', 'MAX dan MIN pada kolom Gaji Pokok.', '=MAX(G2:G31)'),
        T('Menengah', 'Hitung masa kerja tiap karyawan (dalam tahun penuh) per 31 Desember 2026 di kolom I.', 'DATEDIF dengan satuan "Y".', '=DATEDIF(E2,DATE(2026,12,31),"Y")'),
        T('Menengah', 'Buat kolom J "Tunjangan": Manajer 20%, Supervisor 10%, Staf 5% dari gaji pokok.', 'IFS untuk memilih persentase sesuai jabatan, lalu kalikan dengan gaji.', '=G2*IFS(D2="Manajer",0.2,D2="Supervisor",0.1,TRUE,0.05)'),
        T('Menengah', 'Berapa rata-rata gaji pokok di departemen IT?', 'AVERAGEIF dengan kriteria departemen.', '=AVERAGEIF(C2:C31,"IT",G2:G31)'),
        T('Mahir', 'Ketik sebuah ID di L1 (mis. K-1015), lalu tampilkan nama dan departemennya.', 'XLOOKUP mencari ID di kolom A dan mengembalikan kolom lain.', '=XLOOKUP(L1,A2:A31,B2:B31,"Tidak ditemukan")'),
        T('Mahir', 'Tampilkan semua nama karyawan IT yang berstatus Tetap.', 'FILTER dengan dua syarat yang dikalikan.', '=FILTER(B2:B31,(C2:C31="IT")*(F2:F31="Tetap"),"Tidak ada")'),
      ],
    },
    {
      id: 'nilai-siswa', title: 'Nilai Rapor Siswa', field: 'Pendidikan', level: 'Pemula',
      summary: 'Nilai empat mata pelajaran dan persentase kehadiran 30 siswa kelas XI.',
      context: 'Wali kelas menyiapkan rekap rapor: rata-rata nilai, predikat, peringkat, dan daftar siswa yang perlu remedial. Setiap baris adalah satu siswa.',
      uses: ['Rekap nilai dan predikat rapor', 'Menentukan siswa yang perlu remedial', 'Membandingkan hasil antarkelas'],
      columns: [C('NIS', 'teks', 'Nomor induk siswa'), C('Nama', 'teks', 'Nama siswa (fiktif)'), C('Kelas', 'teks', 'XI-A, XI-B, atau XI-C'), C('Matematika', 'angka', 'Nilai 0–100'), C('B. Indonesia', 'angka', 'Nilai 0–100'), C('B. Inggris', 'angka', 'Nilai 0–100'), C('IPA', 'angka', 'Nilai 0–100'), C('Kehadiran', 'persen', 'Persentase kehadiran')],
      build: nilai,
      tasks: [
        T('Pemula', 'Hitung rata-rata empat nilai tiap siswa di kolom I.', 'AVERAGE untuk range D sampai G di baris yang sama.', '=AVERAGE(D2:G2)'),
        T('Pemula', 'Berapa nilai Matematika tertinggi di angkatan ini?', 'MAX pada kolom Matematika.', '=MAX(D2:D31)'),
        T('Menengah', 'Beri predikat di kolom J: A (≥ 90), B (≥ 80), C (≥ 70), D (di bawahnya).', 'IFS dicek dari syarat yang paling tinggi.', '=IFS(I2>=90,"A",I2>=80,"B",I2>=70,"C",TRUE,"D")'),
        T('Menengah', 'Tentukan status di kolom K: "Lulus" bila rata-rata ≥ 75 dan kehadiran ≥ 80%, selain itu "Remedial".', 'IF dengan AND. Kehadiran 80% ditulis 0.8.', '=IF(AND(I2>=75,H2>=0.8),"Lulus","Remedial")'),
        T('Menengah', 'Berapa siswa kelas XI-B yang harus remedial?', 'COUNTIFS dengan dua kriteria: kelas dan status.', '=COUNTIFS(C2:C31,"XI-B",K2:K31,"Remedial")'),
        T('Mahir', 'Buat peringkat berdasarkan rata-rata di kolom L tanpa fungsi RANK.', 'Hitung berapa siswa yang rata-ratanya lebih tinggi, lalu tambah 1.', '=COUNTIF($I$2:$I$31,">"&I2)+1'),
        T('Mahir', 'Tampilkan daftar nama siswa yang diurutkan dari rata-rata tertinggi.', 'SORTBY mengurutkan nama berdasarkan kolom lain.', '=SORTBY(B2:B31,I2:I31,-1)'),
      ],
    },
    {
      id: 'stok-gudang', title: 'Stok Gudang Kantor', field: 'Logistik', level: 'Menengah',
      summary: 'Persediaan 30 barang kantor beserta stok minimum, harga beli, dan pemasok.',
      context: 'Bagian umum harus memastikan barang kantor tidak sampai habis. Mereka perlu tahu barang mana yang harus dipesan ulang dan berapa nilai persediaan saat ini. Setiap baris adalah satu jenis barang.',
      uses: ['Menentukan barang yang perlu dipesan ulang', 'Menghitung nilai persediaan', 'Merekap belanja per pemasok'],
      columns: [C('Kode', 'teks', 'Kode barang'), C('Nama Barang', 'teks', 'Nama barang'), C('Kategori', 'teks', 'Kelompok barang'), C('Stok', 'angka', 'Jumlah di gudang saat ini'), C('Stok Minimum', 'angka', 'Batas aman sebelum pesan ulang'), C('Harga Beli', 'rupiah', 'Harga per unit'), C('Pemasok', 'teks', 'Nama pemasok'), C('Restok Terakhir', 'tanggal', 'Tanggal terakhir barang datang')],
      build: gudang,
      tasks: [
        T('Pemula', 'Buat kolom I "Status": "Pesan ulang" bila stok di bawah stok minimum, selain itu "Aman".', 'IF yang membandingkan kolom D dan E.', '=IF(D2<E2,"Pesan ulang","Aman")'),
        T('Pemula', 'Hitung nilai persediaan tiap barang (Stok × Harga Beli) di kolom J, lalu totalnya.', 'Kalikan dua kolom, salin ke bawah, lalu SUM.', '=D2*F2'),
        T('Menengah', 'Berapa jenis barang yang harus dipesan ulang?', 'COUNTIF pada kolom Status.', '=COUNTIF(I2:I31,"Pesan ulang")'),
        T('Menengah', 'Berapa hari sejak restok terakhir per 30 Juni 2026?', 'Selisih dua tanggal adalah jumlah hari.', '=DATE(2026,6,30)-H2'),
        T('Menengah', 'Berapa total nilai persediaan dari pemasok PT Kantor Prima?', 'SUMIF pada kolom Pemasok, menjumlahkan kolom J.', '=SUMIF(G2:G31,"PT Kantor Prima",J2:J31)'),
        T('Mahir', 'Tampilkan daftar barang yang perlu dipesan ulang beserta kekurangannya.', 'FILTER untuk nama barang dengan syarat D < E. Untuk kekurangannya, FILTER hasil E2:E31-D2:D31 dengan syarat yang sama.', '=FILTER(B2:B31,D2:D31<E2:E31,"Semua aman")'),
      ],
    },
    {
      id: 'arus-kas', title: 'Arus Kas Bulanan', field: 'Keuangan', level: 'Pemula',
      summary: 'Catatan pemasukan dan pengeluaran pribadi selama bulan Maret.',
      context: 'Seorang pekerja muda mencatat semua uang masuk dan keluar selama sebulan. Ia ingin tahu sisa uangnya, ke mana uang paling banyak keluar, dan berapa persen penghasilan yang ditabung. Setiap baris adalah satu transaksi.',
      uses: ['Menyusun anggaran pribadi atau UMKM', 'Melihat pos pengeluaran terbesar', 'Menghitung saldo berjalan'],
      columns: [C('Tanggal', 'tanggal', 'Tanggal transaksi'), C('Jenis', 'teks', 'Pemasukan atau Pengeluaran'), C('Kategori', 'teks', 'Pos anggaran'), C('Keterangan', 'teks', 'Catatan singkat'), C('Nominal', 'rupiah', 'Jumlah uang'), C('Metode', 'teks', 'Tunai, Transfer, atau E-wallet')],
      build: kas,
      tasks: [
        T('Pemula', 'Berapa total pemasukan dan total pengeluaran bulan ini?', 'SUMIF dengan kriteria pada kolom Jenis.', '=SUMIF(B2:B31,"Pemasukan",E2:E31)'),
        T('Pemula', 'Berapa sisa uang di akhir bulan?', 'Total pemasukan dikurangi total pengeluaran.', '=SUMIF(B2:B31,"Pemasukan",E2:E31)-SUMIF(B2:B31,"Pengeluaran",E2:E31)'),
        T('Menengah', 'Buat saldo berjalan di kolom G.', 'Baris pertama: nominal bertanda. Baris berikutnya: saldo di atasnya ditambah nominal bertanda. Di G2 pakai =IF(B2="Pemasukan",E2,-E2).', '=G2+IF(B3="Pemasukan",E3,-E3)'),
        T('Menengah', 'Berapa total pengeluaran untuk kategori Makan, dan berapa persennya dari total pemasukan?', 'SUMIF kategori Makan dibagi total pemasukan.', '=SUMIF(C2:C31,"Makan",E2:E31)/SUMIF(B2:B31,"Pemasukan",E2:E31)'),
        T('Menengah', 'Berapa pengeluaran terbesar dalam satu transaksi, dan untuk apa?', 'MAXIFS untuk nominalnya, lalu XLOOKUP untuk keterangannya.', '=MAXIFS(E2:E31,B2:B31,"Pengeluaran")'),
        T('Mahir', 'Berapa total pengeluaran lewat E-wallet di luar kategori Tagihan?', 'SUMIFS dengan tiga kriteria; "<>Tagihan" berarti bukan Tagihan.', '=SUMIFS(E2:E31,B2:B31,"Pengeluaran",F2:F31,"E-wallet",C2:C31,"<>Tagihan")'),
      ],
    },
    {
      id: 'pesanan-online', title: 'Pesanan Toko Online', field: 'E-commerce', level: 'Menengah',
      summary: 'Pesanan bulan April lengkap dengan kurir, status, dan rating pembeli.',
      context: 'Pemilik toko online ingin menilai kurir mana yang paling cepat dan paling disukai pembeli, serta seberapa sering pesanan dibatalkan atau diretur. Setiap baris adalah satu pesanan. Pesanan yang dibatalkan tidak punya tanggal terima dan rating.',
      uses: ['Menilai kinerja kurir', 'Menghitung tingkat pembatalan dan retur', 'Menghitung pendapatan bersih'],
      columns: [C('No Pesanan', 'teks', 'Nomor invoice'), C('Tgl Pesan', 'tanggal', 'Tanggal pesanan dibuat'), C('Tgl Terima', 'tanggal', 'Tanggal barang diterima (kosong bila batal)'), C('Provinsi', 'teks', 'Provinsi tujuan'), C('Kurir', 'teks', 'Jasa pengiriman'), C('Kategori', 'teks', 'Kategori produk'), C('Total', 'rupiah', 'Nilai belanja'), C('Status', 'teks', 'Selesai, Dibatalkan, atau Retur'), C('Rating', 'angka', 'Nilai 1–5 dari pembeli (kosong bila batal)')],
      build: pesanan,
      tasks: [
        T('Pemula', 'Berapa pesanan yang dibatalkan, dan berapa persen dari semua pesanan?', 'COUNTIF dibagi COUNTA.', '=COUNTIF(H2:H31,"Dibatalkan")/COUNTA(H2:H31)'),
        T('Menengah', 'Hitung lama pengiriman (hari) di kolom J. Biarkan kosong untuk pesanan yang batal.', 'IF untuk mengecek tanggal terima kosong; selisih tanggal adalah jumlah hari.', '=IF(C2="","",C2-B2)'),
        T('Menengah', 'Berapa pendapatan bersih, yaitu total belanja hanya dari pesanan Selesai?', 'SUMIF dengan kriteria status.', '=SUMIF(H2:H31,"Selesai",G2:G31)'),
        T('Menengah', 'Berapa rata-rata rating untuk tiap kurir?', 'AVERAGEIF mengabaikan sel kosong.', '=AVERAGEIF(E2:E31,"JNE",I2:I31)'),
        T('Mahir', 'Berapa rata-rata lama pengiriman untuk tiap kurir? Kurir mana yang tercepat?', 'AVERAGEIFS pada kolom J dengan kriteria kurir.', '=AVERAGEIFS(J2:J31,E2:E31,"SiCepat")'),
        T('Mahir', 'Provinsi mana yang paling banyak memesan?', 'UNIQUE di L2 untuk daftar provinsi, lalu COUNTIF di M2.', '=COUNTIF($D$2:$D$31,L2)'),
      ],
    },
    {
      id: 'kunjungan-klinik', title: 'Kunjungan Pasien Klinik', field: 'Kesehatan', level: 'Menengah',
      summary: 'Kunjungan pasien dua pekan di empat poli, dengan penjamin dan waktu tunggu.',
      context: 'Manajer klinik ingin mengurangi waktu tunggu dan memahami profil pasien. Data mencatat poli, umur, penjamin, waktu tunggu, dan biaya yang dibayar pasien. Pasien BPJS tercatat Rp0 karena biaya ditagihkan ke BPJS. Setiap baris adalah satu kunjungan.',
      uses: ['Memantau waktu tunggu per poli', 'Melihat komposisi pasien per penjamin dan kelompok umur', 'Menghitung pendapatan dari pasien umum'],
      columns: [C('ID Kunjungan', 'teks', 'Nomor kunjungan'), C('Tanggal', 'tanggal', 'Tanggal kunjungan'), C('Poli', 'teks', 'Umum, Gigi, Anak, atau KIA'), C('Jenis Kelamin', 'teks', 'L atau P'), C('Umur', 'angka', 'Umur pasien (tahun)'), C('Penjamin', 'teks', 'BPJS, Umum, atau Asuransi'), C('Waktu Tunggu', 'angka', 'Menit dari daftar sampai diperiksa'), C('Biaya', 'rupiah', 'Biaya yang dibayar pasien')],
      build: klinik,
      tasks: [
        T('Pemula', 'Berapa persen kunjungan yang memakai BPJS?', 'COUNTIF dibagi COUNTA.', '=COUNTIF(F2:F31,"BPJS")/COUNTA(F2:F31)'),
        T('Pemula', 'Berapa kunjungan yang menunggu lebih dari 30 menit?', 'COUNTIF dengan kriteria ">30".', '=COUNTIF(G2:G31,">30")'),
        T('Menengah', 'Kelompokkan umur di kolom I: Anak (< 12), Remaja (< 18), Dewasa (< 60), Lansia.', 'IFS dari batas umur terkecil.', '=IFS(E2<12,"Anak",E2<18,"Remaja",E2<60,"Dewasa",TRUE,"Lansia")'),
        T('Menengah', 'Berapa rata-rata waktu tunggu di tiap poli?', 'AVERAGEIF dengan kriteria poli.', '=AVERAGEIF(C2:C31,"Umum",G2:G31)'),
        T('Menengah', 'Bandingkan rata-rata waktu tunggu pasien BPJS dan non-BPJS.', 'AVERAGEIF dengan "BPJS" dan "<>BPJS".', '=AVERAGEIF(F2:F31,"<>BPJS",G2:G31)'),
        T('Mahir', 'Berapa waktu tunggu terlama di poli Anak, dan hari apa kunjungan paling ramai?', 'MAXIFS untuk waktu tunggu. Untuk hari, buat kolom WEEKDAY lalu hitung dengan COUNTIF.', '=MAXIFS(G2:G31,C2:C31,"Anak")'),
      ],
    },
    {
      id: 'produksi-pabrik', title: 'Produksi Harian Pabrik', field: 'Manufaktur', level: 'Menengah',
      summary: 'Hasil produksi 10 hari kerja di tiga shift dan empat mesin.',
      context: 'Kepala produksi memantau apakah target harian tercapai dan mesin atau shift mana yang paling banyak menghasilkan produk cacat. Setiap baris adalah satu shift.',
      uses: ['Menghitung pencapaian target', 'Menghitung tingkat cacat (defect rate)', 'Membandingkan kinerja mesin, shift, dan operator'],
      columns: [C('Tanggal', 'tanggal', 'Hari produksi'), C('Shift', 'teks', 'Pagi, Siang, atau Malam'), C('Mesin', 'teks', 'Kode mesin'), C('Operator', 'teks', 'Nama operator (fiktif)'), C('Target', 'angka', 'Target unit per shift'), C('Hasil', 'angka', 'Unit yang diproduksi'), C('Cacat', 'angka', 'Unit yang gagal uji mutu')],
      build: produksi,
      tasks: [
        T('Pemula', 'Hitung pencapaian target (Hasil ÷ Target) di kolom H dan tampilkan sebagai persen.', 'Bagi dua kolom, lalu format sebagai persen.', '=F2/E2'),
        T('Pemula', 'Beri status di kolom I: "Tercapai" bila hasil ≥ target, selain itu "Tidak".', 'IF yang membandingkan F dan E.', '=IF(F2>=E2,"Tercapai","Tidak")'),
        T('Menengah', 'Hitung tingkat cacat (Cacat ÷ Hasil) di kolom J.', 'Bagi kolom G dengan F, format persen.', '=G2/F2'),
        T('Menengah', 'Berapa total unit cacat di tiap shift? Shift mana yang paling bermasalah?', 'SUMIF dengan kriteria shift.', '=SUMIF(B2:B31,"Malam",G2:G31)'),
        T('Mahir', 'Hitung tingkat cacat gabungan tiap mesin (total cacat ÷ total hasil).', 'Dua SUMIF dengan kriteria mesin yang sama, lalu dibagi.', '=SUMIF(C2:C31,"M-04",G2:G31)/SUMIF(C2:C31,"M-04",F2:F31)'),
        T('Mahir', 'Pada tanggal berapa hasil produksi satu shift paling tinggi?', 'XLOOKUP nilai MAX hasil untuk mengambil tanggalnya.', '=XLOOKUP(MAX(F2:F31),F2:F31,A2:A31)'),
      ],
    },
    {
      id: 'harga-pangan', title: 'Harga Pangan Mingguan', field: 'Pertanian & Ekonomi', level: 'Mahir',
      summary: 'Harga lima komoditas pangan selama enam pekan di tiga kota.',
      context: 'Seorang analis memantau pergerakan harga bahan pokok untuk melihat komoditas yang harganya paling bergejolak dan kota yang paling murah. Data diurutkan per komoditas, lalu per tanggal.',
      uses: ['Memantau inflasi bahan pokok', 'Membandingkan harga antarkota', 'Membuat grafik tren harga'],
      columns: [C('Tanggal', 'tanggal', 'Awal pekan pengamatan'), C('Komoditas', 'teks', 'Jenis bahan pangan'), C('Satuan', 'teks', 'kg atau liter'), C('Jakarta', 'rupiah', 'Harga rata-rata di Jakarta'), C('Surabaya', 'rupiah', 'Harga rata-rata di Surabaya'), C('Medan', 'rupiah', 'Harga rata-rata di Medan')],
      build: pangan,
      tasks: [
        T('Pemula', 'Hitung harga rata-rata tiga kota di kolom G.', 'AVERAGE untuk range D sampai F.', '=AVERAGE(D2:F2)'),
        T('Menengah', 'Hitung selisih harga kota termahal dan termurah di kolom H.', 'MAX dikurangi MIN pada baris yang sama.', '=MAX(D2:F2)-MIN(D2:F2)'),
        T('Menengah', 'Berapa harga tertinggi Cabai Merah di Jakarta selama periode ini?', 'MAXIFS dengan kriteria komoditas.', '=MAXIFS(D2:D31,B2:B31,"Cabai Merah")'),
        T('Mahir', 'Hitung perubahan harga Jakarta dibanding pekan sebelumnya (%) di kolom I. Kosongkan baris pertama tiap komoditas.', 'Bandingkan dengan baris di atasnya hanya bila komoditasnya sama.', '=IF(B3=B2,(D3-D2)/D2,"")'),
        T('Mahir', 'Di kolom J, tampilkan nama kota yang paling murah untuk tiap baris.', 'MATCH posisi nilai MIN, lalu INDEX ke baris judul.', '=INDEX($D$1:$F$1,MATCH(MIN(D2:F2),D2:F2,0))'),
        T('Mahir', 'Buat grafik garis harga Cabai Merah di tiga kota (di Excel).', 'Filter komoditas Cabai Merah, pilih kolom Tanggal dan tiga kota, lalu Insert → Line Chart.', ''),
      ],
    },
    {
      id: 'kampanye-iklan', title: 'Kampanye Iklan Digital', field: 'Pemasaran', level: 'Mahir',
      summary: 'Kinerja iklan mingguan di lima kanal: biaya, klik, konversi, dan pendapatan.',
      context: 'Tim pemasaran ingin tahu kanal iklan mana yang paling menguntungkan. Mereka perlu menghitung metrik standar seperti CTR, CPC, conversion rate, dan ROAS. Setiap baris adalah kinerja satu kanal dalam satu pekan.',
      uses: ['Mengevaluasi efektivitas kanal iklan', 'Menentukan alokasi anggaran berikutnya', 'Menemukan kampanye yang merugi'],
      columns: [C('Tanggal', 'tanggal', 'Awal pekan kampanye'), C('Kanal', 'teks', 'Platform iklan'), C('Kampanye', 'teks', 'Nama kampanye'), C('Biaya', 'rupiah', 'Biaya iklan pekan itu'), C('Impresi', 'angka', 'Berapa kali iklan tampil'), C('Klik', 'angka', 'Jumlah klik'), C('Konversi', 'angka', 'Jumlah pembelian dari iklan'), C('Pendapatan', 'rupiah', 'Nilai penjualan dari konversi')],
      build: iklan,
      tasks: [
        T('Pemula', 'Hitung CTR (Klik ÷ Impresi) di kolom I dan format sebagai persen.', 'CTR menunjukkan seberapa menarik iklan bagi yang melihatnya.', '=F2/E2'),
        T('Menengah', 'Hitung CPC (Biaya ÷ Klik) di kolom J dan conversion rate (Konversi ÷ Klik) di kolom K.', 'Dua pembagian sederhana. Bungkus dengan IFERROR bila ada pembagi nol.', '=IFERROR(D2/F2,0)'),
        T('Menengah', 'Hitung ROAS (Pendapatan ÷ Biaya) di kolom L. ROAS di bawah 1 berarti rugi.', 'Bagi kolom H dengan D.', '=H2/D2'),
        T('Menengah', 'Berapa total biaya dan total pendapatan untuk tiap kanal?', 'SUMIF dengan kriteria kanal.', '=SUMIF(B2:B31,"TikTok",H2:H31)'),
        T('Mahir', 'Hitung ROAS gabungan tiap kanal dan tentukan kanal terbaik.', 'Total pendapatan kanal dibagi total biaya kanal.', '=SUMIF(B2:B31,"Google Ads",H2:H31)/SUMIF(B2:B31,"Google Ads",D2:D31)'),
        T('Mahir', 'Tampilkan daftar kanal dan tanggal yang pendapatannya lebih kecil dari biaya.', 'FILTER dengan syarat H < D.', '=FILTER(B2:B31,H2:H31<D2:D31,"Tidak ada yang rugi")'),
      ],
    },
  ];

  // Bangkitkan baris sekali saja; data tidak berubah selama sesi.
  list.forEach((d) => { d.rows = d.build(); delete d.build; });

  global.DATASETS = { list, byId: (id) => list.find((d) => d.id === id) || null };
})(window);
