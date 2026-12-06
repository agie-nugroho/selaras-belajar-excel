/*
 * Dataset latihan mandiri.
 *
 * Semua data di sini FIKTIF dan dibangkitkan dengan generator acak ber-seed,
 * jadi isinya selalu sama di setiap kunjungan dan setiap pengguna. Ukurannya
 * dibuat mendekati data kerja sungguhan: ratusan baris, 11–16 kolom, ada sel
 * kosong yang bermakna (belum diinput, belum diterima, tanpa rating), dan pola
 * musiman atau perilaku yang bisa ditemukan lewat analisis.
 *
 * Tipe kolom: teks, angka, rupiah, tanggal (YYYY-MM-DD), persen (0–1).
 *
 * Soal (T): level, pertanyaan, petunjuk, contoh rumus, lalu (opsional) letak
 * jawaban: huruf kolom = rumus diisi ke bawah di kolom bantu itu, alamat sel
 * (mis. "U2") = satu sel. {L} diganti nomor baris data terakhir.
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
    const between = (a, b) => a + r() * (b - a);
    return { r, int, pick, weighted, round, between };
  };
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const toDate = (iso) => new Date(iso + 'T00:00:00Z');
  function addDays(iso, days) {
    const d = toDate(iso);
    d.setUTCDate(d.getUTCDate() + days);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
  const weekday = (iso) => toDate(iso).getUTCDay(); // 0 = Minggu
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const cmp = (...idx) => (a, b) => {
    for (const i of idx) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; }
    return 0;
  };

  const C = (name, type, desc) => ({ name, type, desc });
  const T = (level, q, hint, formula, at, from) => ({ level, q, hint, formula, at: at || null, from: from || 2 });

  const MALE = ['Andi', 'Budi', 'Fajar', 'Hadi', 'Joko', 'Lukman', 'Oki', 'Rangga', 'Tono', 'Wahyu', 'Yusuf', 'Bayu', 'Dimas', 'Reza', 'Galih', 'Arif', 'Bagas', 'Dedi', 'Eko', 'Fikri', 'Gilang', 'Hendra', 'Ilham', 'Kevin', 'Rizky', 'Satria', 'Taufik', 'Yoga', 'Agus', 'Irfan'];
  const FEMALE = ['Citra', 'Dewi', 'Eka', 'Gita', 'Indah', 'Kartika', 'Maya', 'Nanda', 'Putri', 'Sari', 'Umi', 'Vina', 'Zahra', 'Rina', 'Laras', 'Ayu', 'Nadia', 'Anisa', 'Bella', 'Dinda', 'Fitri', 'Hana', 'Intan', 'Lina', 'Mega', 'Novi', 'Rara', 'Siti', 'Tiara', 'Wulan'];
  const LAST = ['Pratama', 'Santoso', 'Wijaya', 'Lestari', 'Saputra', 'Hidayat', 'Kurniawan', 'Permata', 'Nugraha', 'Rahayu', 'Setiawan', 'Puspita', 'Siregar', 'Hasibuan', 'Utami', 'Wibowo', 'Ramadhan', 'Maharani', 'Firmansyah', 'Anggraini', 'Gunawan', 'Susanti', 'Purnomo', 'Handayani', 'Simanjuntak', 'Nasution', 'Halim', 'Syahputra'];
  /** Orang unik: [jenis kelamin, nama]. */
  function people(h, n) {
    const seen = new Set();
    const out = [];
    while (out.length < n) {
      const jk = h.r() < 0.5 ? 'L' : 'P';
      const name = `${h.pick(jk === 'L' ? MALE : FEMALE)} ${h.pick(LAST)}`;
      if (seen.has(name)) continue;
      seen.add(name);
      out.push([jk, name]);
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Transaksi kedai kopi, 2–15 Maret                                */
  /* ------------------------------------------------------------------ */
  function kopi() {
    const h = helpers(101);
    const cabang = [['Bandung Dago', 1.0, ['Rani', 'Dedi']], ['Jakarta Kemang', 1.35, ['Sinta', 'Arif']], ['Yogyakarta Kaliurang', 0.8, ['Wulan', 'Bagas']]];
    const menu = [
      ['Kopi Susu Gula Aren', 'Kopi', 22000, 9, true], ['Americano', 'Kopi', 20000, 5, true], ['Cappuccino', 'Kopi', 28000, 5, true],
      ['Caffe Latte', 'Kopi', 28000, 5, true], ['V60 Single Origin', 'Kopi', 32000, 2, false],
      ['Matcha Latte', 'Non-kopi', 30000, 4, true], ['Cokelat', 'Non-kopi', 25000, 3, true], ['Teh Leci', 'Non-kopi', 22000, 3, true],
      ['Croissant', 'Makanan', 18000, 4, false], ['Roti Bakar', 'Makanan', 20000, 3, false], ['Nasi Goreng', 'Makanan', 35000, 3, false], ['Pisang Goreng', 'Makanan', 15000, 2, false],
    ];
    const jam = [[7, 3], [8, 5], [9, 4], [10, 3], [11, 3], [12, 4], [13, 3], [14, 2], [15, 4], [16, 5], [17, 4], [18, 3], [19, 3], [20, 2], [21, 1]];
    const rows = [];
    for (let d = 0; d < 14; d++) {
      const tgl = addDays('2026-03-02', d);
      const wd = weekday(tgl);
      const weekend = wd === 0 || wd === 6;
      for (const [nama, f, kasir] of cabang) {
        const n = Math.round((weekend ? 23 : 16) * f * h.between(0.85, 1.15));
        for (let k = 0; k < n; k++) {
          const m = h.weighted(menu.map((x) => [x, x[3]]));
          const size = m[4] ? h.weighted([['Reguler', 7], ['Large', 3]]) : '-';
          const tipe = h.weighted([['Dine-in', 5], ['Take Away', 3], ['Online', 2]]);
          const member = tipe === 'Online' ? 'Tidak' : h.weighted([['Ya', 3], ['Tidak', 7]]);
          const disc = member === 'Ya' ? 0.1 : (tipe === 'Online' && h.r() < 0.3 ? 0.2 : 0);
          const bayar = tipe === 'Online' ? 'E-wallet' : h.weighted([['QRIS', 5], ['Tunai', 3], ['Debit', 2]]);
          rows.push([null, tgl, h.weighted(jam), nama, h.pick(kasir), m[1], m[0], size,
            h.weighted([[1, 10], [2, 5], [3, 2], [4, 1], [6, 0.4]]), m[2] + (size === 'Large' ? 6000 : 0), disc, bayar, tipe, member]);
        }
      }
    }
    rows.sort(cmp(1, 2));
    rows.forEach((r, i) => { r[0] = `TRX-${pad(i + 1, 5)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 2. Data karyawan                                                    */
  /* ------------------------------------------------------------------ */
  function karyawan() {
    const h = helpers(202);
    const dept = [['Penjualan', 5], ['Operasional', 5], ['Gudang', 3], ['Keuangan', 2], ['Pemasaran', 2], ['IT', 2], ['SDM', 1]];
    const jabW = [['Staf', 10], ['Senior Staf', 5], ['Supervisor', 3], ['Manajer', 1.2]];
    const base = { Staf: 4800000, 'Senior Staf': 6500000, Supervisor: 9000000, Manajer: 15500000 };
    const edu = { Staf: [['SMA/SMK', 4], ['D3', 3], ['S1', 4]], 'Senior Staf': [['D3', 2], ['S1', 6]], Supervisor: [['D3', 1], ['S1', 6], ['S2', 1]], Manajer: [['S1', 5], ['S2', 3]] };
    const eduAdd = { 'SMA/SMK': 0, D3: 0.05, S1: 0.12, S2: 0.25 };
    const deptAdd = { IT: 0.18, Keuangan: 0.08, Pemasaran: 0.05, Penjualan: 0, Operasional: 0, Gudang: -0.05, SDM: 0.03 };
    const ageAt = { Staf: [20, 33], 'Senior Staf': [24, 38], Supervisor: [27, 40], Manajer: [31, 45] };
    const END = '2026-11-30';
    const rows = people(h, 240).map(([jk, nama]) => {
      const jab = h.weighted(jabW);
      const dep = h.weighted(dept);
      const masuk = addDays('2012-01-02', h.int(0, 5340));
      const yMasuk = Number(masuk.slice(0, 4));
      const lahir = `${yMasuk - h.int(...ageAt[jab])}-${pad(h.int(1, 12))}-${pad(h.int(1, 28))}`;
      const recent = masuk >= '2025-01-01';
      let status = 'Tetap';
      if (jab === 'Staf') status = masuk >= '2026-01-01' && h.r() < 0.2 ? 'Magang' : h.weighted([['Tetap', recent ? 1 : 5], ['Kontrak', recent ? 5 : 3]]);
      else if (jab === 'Senior Staf' && recent) status = 'Kontrak';
      const pend = h.weighted(edu[jab]);
      const years = Math.max(0, 2026.9 - yMasuk);
      const gaji = status === 'Magang' ? 2500000 : h.round(base[jab] * (1 + eduAdd[pend] + deptAdd[dep] + 0.025 * years) * h.between(0.92, 1.08), 50000);
      const rating = h.weighted([[1, 0.5], [2, 1.5], [3, 5], [4, 3], [5, 1]]);
      const lembur = ['Gudang', 'Operasional'].includes(dep) ? h.int(0, 40) : h.int(0, 16);
      const room = daysBetween(masuk, END);
      const pResign = 0.08 + (status !== 'Tetap' ? 0.12 : 0) + (rating <= 2 ? 0.18 : 0);
      const resign = room > 150 && h.r() < pResign;
      const keluar = resign ? addDays(masuk, h.int(120, room)) : '';
      return [null, nama, jk, lahir, dep, jab, status, masuk, h.weighted([['Jakarta', 5], ['Surabaya', 2], ['Bandung', 2], ['Semarang', 1], ['Medan', 1]]),
        pend, gaji, rating, h.int(0, 12), lembur, resign ? 'Resign' : 'Aktif', keluar];
    });
    rows.sort(cmp(7, 1));
    rows.forEach((r, i) => { r[0] = `EMP-${pad(i + 1, 4)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 3. Nilai rapor siswa                                                */
  /* ------------------------------------------------------------------ */
  function nilai() {
    const h = helpers(303);
    const kelas = ['XI IPA 1', 'XI IPA 2', 'XI IPA 3', 'XI IPS 1', 'XI IPS 2', 'XI IPS 3'];
    const ekskul = [['Pramuka', 3], ['Basket', 2], ['Futsal', 2], ['Paduan Suara', 1], ['PMR', 1], ['Robotik', 1], ['Jurnalistik', 1], ['-', 2]];
    const pool = people(h, 216);
    const rows = [];
    kelas.forEach((k, ki) => {
      const jur = ki < 3 ? 'IPA' : 'IPS';
      const group = pool.slice(ki * 36, ki * 36 + 36).sort((a, b) => (a[1] < b[1] ? -1 : 1));
      group.forEach(([jk, nama], i) => {
        const skill = 60 + h.r() * 30 + (ki % 3 === 0 ? 3 : 0);
        const sc = (bias) => (h.r() < 0.015 ? '' : clamp(Math.round(skill + bias + h.int(-10, 8)), 35, 100));
        const sikap = skill > 82 ? h.weighted([['A', 7], ['B', 3]]) : skill > 68 ? h.weighted([['A', 3], ['B', 6], ['C', 1]]) : h.weighted([['B', 6], ['C', 3]]);
        const hadir = Math.round(clamp(0.78 + (skill - 60) / 200 + h.r() * 0.12, 0.65, 1) * 100) / 100;
        rows.push([`24${ki + 1}${pad(i + 1, 3)}`, nama, jk, k, jur, sc(jur === 'IPA' ? 2 : -4), sc(4), sc(0), sc(-1), sc(1), sikap, hadir, h.weighted(ekskul)]);
      });
    });
    // Dua nilai Matematika sengaja belum diinput (siswa ikut ujian susulan).
    rows[17][5] = '';
    rows[140][5] = '';
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 4. Stok gudang dua lokasi                                           */
  /* ------------------------------------------------------------------ */
  function gudang() {
    const h = helpers(404);
    const base = [
      ['Kertas HVS', ['A4 70gsm', 'F4 80gsm'], 'ATK', 'rim', 52000], ['Pulpen Gel', ['Hitam', 'Biru'], 'ATK', 'lusin', 36000], ['Spidol Papan', ['Hitam', 'Merah'], 'ATK', 'pcs', 9500],
      ['Map Plastik', ['Folio', 'Kancing'], 'ATK', 'pak', 18000], ['Tinta Printer', ['Hitam', 'Warna'], 'ATK', 'botol', 95000], ['Amplop', ['Putih', 'Cokelat'], 'ATK', 'pak', 22000],
      ['Buku Tulis', ['38 lembar', '58 lembar'], 'ATK', 'pak', 30000], ['Stapler', ['Kecil', 'Besar'], 'ATK', 'pcs', 28000], ['Isi Staples', ['No. 10', 'No. 3'], 'ATK', 'box', 4000],
      ['Sticky Notes', ['3x3', 'Warna'], 'ATK', 'pak', 12000], ['Penggaris', ['30 cm', 'Besi 50 cm'], 'ATK', 'pcs', 8000], ['Gunting', ['Kecil', 'Besar'], 'ATK', 'pcs', 15000],
      ['Klip Kertas', ['No. 3', 'Binder 260'], 'ATK', 'box', 9000],
      ['Sabun Cuci Tangan', ['500 ml', 'Refill 1 L'], 'Kebersihan', 'botol', 18000], ['Tisu', ['Gulung', 'Wajah'], 'Kebersihan', 'pak', 24000], ['Cairan Pel', ['800 ml', 'Refill 1,6 L'], 'Kebersihan', 'botol', 22000],
      ['Kantong Sampah', ['Kecil', 'Besar'], 'Kebersihan', 'pak', 15000], ['Lap Microfiber', ['30x30', '40x40'], 'Kebersihan', 'pcs', 12000], ['Masker', ['Medis', 'KN95'], 'Kebersihan', 'box', 30000],
      ['Hand Sanitizer', ['100 ml', '500 ml'], 'Kebersihan', 'botol', 16000], ['Pengharum Ruangan', ['Spray', 'Gel'], 'Kebersihan', 'pcs', 27000], ['Sapu', ['Ijuk', 'Lidi'], 'Kebersihan', 'pcs', 35000],
      ['Sarung Tangan', ['Karet', 'Lateks'], 'Kebersihan', 'pak', 25000],
      ['Kardus', ['Kecil', 'Besar'], 'Kemasan', 'pcs', 4500], ['Lakban', ['Cokelat', 'Bening'], 'Kemasan', 'roll', 11000], ['Bubble Wrap', ['50 m', '100 m'], 'Kemasan', 'roll', 65000],
      ['Plastik Klip', ['10x15', '15x20'], 'Kemasan', 'pak', 9500], ['Stiker Label', ['Termal 100x150', 'A4'], 'Kemasan', 'pak', 38000], ['Plastik Polymailer', ['25x35', '35x45'], 'Kemasan', 'pak', 42000],
      ['Baterai', ['AA', 'AAA'], 'Elektronik', 'pak', 32000], ['Kabel Roll', ['5 m', '10 m'], 'Elektronik', 'pcs', 85000], ['Lampu LED', ['12 W', '18 W'], 'Elektronik', 'pcs', 38000],
      ['Mouse', ['USB', 'Wireless'], 'Elektronik', 'pcs', 75000], ['Flashdisk', ['32 GB', '64 GB'], 'Elektronik', 'pcs', 75000], ['Kabel HDMI', ['1,5 m', '3 m'], 'Elektronik', 'pcs', 45000],
      ['Keyboard', ['USB', 'Wireless'], 'Elektronik', 'pcs', 120000], ['Charger', ['USB-C 20 W', 'Micro USB'], 'Elektronik', 'pcs', 65000],
      ['Air Mineral', ['600 ml', 'Galon'], 'Konsumsi', 'dus', 42000], ['Kopi Sachet', ['Hitam', 'Susu'], 'Konsumsi', 'box', 48000], ['Teh Celup', ['Melati', 'Hijau'], 'Konsumsi', 'box', 9000],
      ['Gula Pasir', ['1 kg', 'Sachet'], 'Konsumsi', 'pak', 17500], ['Biskuit', ['Kaleng', 'Sachet'], 'Konsumsi', 'box', 36000], ['Mi Instan', ['Goreng', 'Kuah'], 'Konsumsi', 'dus', 115000],
      ['Creamer', ['500 g', 'Sachet'], 'Konsumsi', 'pak', 28000], ['Susu UHT', ['200 ml', '1 L'], 'Konsumsi', 'dus', 95000],
    ];
    const sup = {
      ATK: [['PT Kantor Prima', 7], ['CV Sinar Jaya', 4]], Kebersihan: [['CV Bersih Selalu', 5], ['PT Kantor Prima', 3]], Kemasan: [['UD Kemas Mandiri', 6]],
      Elektronik: [['PT Elektra Niaga', 10]], Konsumsi: [['Toko Grosir Makmur', 6], ['UD Kemas Mandiri', 2]],
    };
    const items = [];
    base.forEach(([nama, vars, cat, sat, price]) => vars.forEach((v, j) => items.push([`${nama} ${v}`, cat, sat, j ? h.round(price * h.between(1.1, 1.6), 500) : price])));
    const rows = [];
    items.forEach(([nama, cat, sat, beli], i) => {
      const s = h.weighted(sup[cat].map(([n]) => [n, 1]));
      const lead = s === 'PT Elektra Niaga' ? h.int(7, 14) : s.startsWith('Toko') ? h.int(1, 3) : h.int(3, 7);
      const demand = cat === 'Konsumsi' ? h.int(30, 140) : cat === 'Elektronik' ? h.int(3, 25) : h.int(8, 80);
      const jual = h.round(beli * h.between(1.15, 1.45), 500);
      [['Jakarta', 1.3], ['Surabaya', 0.8]].forEach(([g, f], gi) => {
        let keluar = Math.max(1, Math.round(demand * f * h.between(0.8, 1.2)));
        const min = Math.max(5, h.round(keluar * h.between(0.4, 0.7), 5));
        const awal = Math.round(keluar * h.between(0.3, 1.8));
        const masuk = h.r() < 0.6 ? Math.round(keluar * h.between(0.7, 1.4)) : 0;
        keluar = Math.min(keluar, awal + masuk);
        const restok = masuk ? addDays('2026-06-01', h.int(0, 27)) : addDays('2026-03-02', h.int(0, 85));
        rows.push([`BRG-${pad(i + 1, 3)}`, nama, cat, sat, g, awal, masuk, keluar, min, lead, beli, jual, s, restok, `${'JS'[gi]}-${'ABCDE'['ATK Kebersihan Kemasan Elektronik Konsumsi'.split(' ').indexOf(cat)]}${pad(h.int(1, 12))}`]);
      });
    });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 5. Buku kas usaha katering, Januari–Juni                           */
  /* ------------------------------------------------------------------ */
  function kas() {
    const h = helpers(505);
    const pelanggan = ['PT Sinar Abadi', 'CV Maju Bersama', 'Bank Daerah Cab. Purwokerto', 'RS Harapan Sehat', 'SMA Negeri 2', 'PT Logistik Nusantara', 'Kantor Notaris Hadi'];
    const rows = [];
    const add = (tgl, jenis, kat, ket, pihak, nominal, metode, extra) => {
      const akun = metode === 'Tunai' ? 'Kas Tunai' : h.weighted([['Bank BCA', 3], ['Bank BRI', 2]]);
      rows.push([null, tgl, jenis, kat, ket, pihak, nominal, metode, akun, (extra && extra.status) || 'Lunas', (extra && extra.due) || '', h.weighted([['Ratna', 3], ['Fikri', 2]])]);
    };
    for (let m = 1; m <= 6; m++) {
      const first = `2026-${pad(m)}-01`;
      const last = addDays(m === 12 ? '2027-01-01' : `2026-${pad(m + 1)}-01`, -1);
      const len = daysBetween(first, last) + 1;
      const ramadan = m === 2 || m === 3;
      add(first, 'Pengeluaran', 'Sewa Tempat', `Sewa dapur bulan ${m}`, 'Pemilik Ruko', 3500000, 'Transfer');
      add(addDays(first, h.int(3, 7)), 'Pengeluaran', 'Listrik & Air', 'Tagihan listrik dan PDAM', 'PLN / PDAM', h.round(h.int(900000, 1400000), 1000), 'Transfer');
      add(addDays(first, h.int(3, 7)), 'Pengeluaran', 'Listrik & Air', 'Paket internet', 'Provider Internet', 350000, 'Transfer');
      add(last, 'Pengeluaran', 'Gaji Karyawan', 'Gaji 4 karyawan dapur', 'Karyawan', ramadan ? 9600000 + (m === 3 ? 9600000 : 0) : 9600000, 'Transfer');
      if (h.r() < 0.7) add(addDays(first, h.int(5, 25)), 'Pengeluaran', 'Pemasaran', h.pick(['Iklan media sosial', 'Cetak brosur', 'Endorse akun kuliner']), h.pick(['Meta Ads', 'Percetakan Kreasi', 'Akun @kulinerpwt']), h.round(h.int(200000, 800000), 10000), 'Transfer');
      for (let d = 0; d < len; d++) {
        const tgl = addDays(first, d);
        const wd = weekday(tgl);
        if (wd === 0) continue;
        if (h.r() < (ramadan ? 0.42 : 0.3)) {
          const pihak = h.pick(pelanggan);
          const nominal = h.round(h.int(1500000, ramadan ? 9000000 : 7000000), 50000);
          const piutang = h.r() < 0.25;
          const due = addDays(tgl, h.pick([14, 30]));
          add(tgl, 'Pemasukan', 'Pesanan Katering', `Katering makan siang ${pihak.split(' ').slice(-2).join(' ')}`, pihak, nominal, piutang ? 'Transfer' : h.weighted([['Transfer', 4], ['QRIS', 1]]), piutang ? { status: due < '2026-06-30' && h.r() < 0.6 ? 'Lunas' : 'Belum Lunas', due } : null);
        }
        if (h.r() < (ramadan ? 0.75 : 0.45)) add(tgl, 'Pemasukan', 'Nasi Kotak', h.pick(['Nasi kotak arisan', 'Nasi kotak pengajian', 'Nasi kotak rapat', 'Snack box seminar']), 'Pelanggan perorangan', h.round(h.int(300000, 2500000), 25000), h.weighted([['Tunai', 3], ['QRIS', 3], ['Transfer', 2]]));
        if (wd === 1) add(tgl, 'Pemasukan', 'Penjualan Online', 'Pencairan saldo GoFood dan GrabFood', 'Aplikasi Ojek Online', h.round(h.int(900000, 2800000), 1000), 'Transfer');
        if (h.r() < 0.62) add(tgl, 'Pengeluaran', 'Bahan Baku', h.pick(['Belanja sayur dan bumbu', 'Daging ayam', 'Beras 50 kg', 'Telur dan tahu tempe', 'Ikan dan udang']), h.pick(['Pasar Wage', 'Toko Sembako Lancar', 'Supplier Ayam Pak Darto']), h.round(h.int(600000, ramadan ? 3800000 : 3000000), 5000), h.weighted([['Tunai', 4], ['Transfer', 2]]));
        if (wd === 3) add(tgl, 'Pengeluaran', 'Gas LPG', 'Isi ulang gas 12 kg', 'Agen Gas Mulya', h.round(h.int(4, 6) * 215000, 1000), 'Tunai');
        if (wd === 5 && h.r() < 0.6) add(tgl, 'Pengeluaran', 'Kemasan', h.pick(['Kotak nasi dan mika', 'Paper bag', 'Sendok plastik dan tisu']), 'UD Kemas Mandiri', h.round(h.int(300000, 1200000), 5000), 'Transfer');
        if (wd === 6) add(tgl, 'Pengeluaran', 'Transportasi', 'Bensin dan parkir pengantaran', 'SPBU', h.round(h.int(150000, 450000), 5000), 'Tunai');
        if (h.r() < 0.02) add(tgl, 'Pengeluaran', 'Peralatan', h.pick(['Panci besar', 'Rice cooker 10 L', 'Servis kompor', 'Termos nasi']), 'Toko Alat Dapur Jaya', h.round(h.int(150000, 2500000), 5000), 'Tunai');
      }
    }
    rows.sort(cmp(1));
    rows.forEach((r, i) => { r[0] = `KAS-${pad(i + 1, 4)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 6. Pesanan toko online, April–Juni                                  */
  /* ------------------------------------------------------------------ */
  function pesanan() {
    const h = helpers(606);
    const prov = {
      'DKI Jakarta': [['Jakarta Selatan', 'Jakarta Barat', 'Jakarta Timur'], 1, 3, 10000], 'Jawa Barat': [['Bandung', 'Bekasi', 'Bogor', 'Depok'], 1, 3, 12000],
      'Jawa Tengah': [['Semarang', 'Purwokerto', 'Solo'], 2, 4, 14000], 'Jawa Timur': [['Surabaya', 'Malang', 'Sidoarjo'], 2, 4, 15000], Banten: [['Tangerang', 'Serang'], 1, 3, 11000],
      'DI Yogyakarta': [['Yogyakarta', 'Sleman'], 2, 4, 14000], 'Sumatera Utara': [['Medan'], 3, 7, 32000], 'Sulawesi Selatan': [['Makassar'], 4, 8, 42000],
      Bali: [['Denpasar'], 2, 6, 28000], 'Kalimantan Timur': [['Balikpapan', 'Samarinda'], 4, 8, 45000],
    };
    const provW = [['DKI Jakarta', 8], ['Jawa Barat', 9], ['Jawa Tengah', 5], ['Jawa Timur', 6], ['Banten', 3], ['DI Yogyakarta', 2], ['Sumatera Utara', 2], ['Sulawesi Selatan', 1.5], ['Bali', 1.5], ['Kalimantan Timur', 1]];
    const produk = [
      ['Fashion', 'Kaos Polos', 75000], ['Fashion', 'Kemeja Flanel', 165000], ['Fashion', 'Celana Chino', 189000], ['Fashion', 'Hijab Voal', 59000],
      ['Elektronik', 'Earbuds TWS', 249000], ['Elektronik', 'Power Bank 10000 mAh', 189000], ['Elektronik', 'Kabel Data USB-C', 39000], ['Elektronik', 'Smartwatch', 499000],
      ['Kecantikan', 'Serum Wajah', 89000], ['Kecantikan', 'Sunscreen SPF50', 65000], ['Kecantikan', 'Lip Tint', 45000],
      ['Rumah Tangga', 'Botol Minum 1 L', 55000], ['Rumah Tangga', 'Rak Sepatu', 135000], ['Rumah Tangga', 'Sprei Katun', 210000], ['Rumah Tangga', 'Lampu Tidur', 79000],
    ];
    const kurir = [['JNE', 4, 0], ['J&T', 4, 0], ['SiCepat', 3, -1], ['AnterAja', 2, 1]];
    const cust = [];
    for (let i = 0; i < 230; i++) {
      const p = h.weighted(provW);
      cust.push([`PLG-${pad(i + 1, 4)}`, p, h.pick(prov[p][0]), 1 / Math.pow(i + 1, 0.55)]);
    }
    const rows = [];
    for (let i = 0; i < 500; i++) {
      const [id, p, kota] = h.weighted(cust.map((c) => [c, c[3]]));
      const [, lo, hi, ongkirBase] = prov[p];
      const [cat, nama, harga] = h.pick(produk);
      const [kur, , kAdj] = h.weighted(kurir.map((k) => [k, k[1]]));
      const tgl = addDays('2026-04-01', h.int(0, 90));
      const status0 = h.weighted([['Selesai', 85], ['Dibatalkan', 6], ['Retur', 4]]);
      const kirim = status0 === 'Dibatalkan' ? '' : addDays(tgl, h.weighted([[0, 3], [1, 5], [2, 2]]));
      const transit = Math.max(1, h.int(lo, hi) + kAdj);
      let terima = kirim ? addDays(kirim, transit) : '';
      let status = status0;
      if (terima && terima > '2026-06-30') { terima = ''; status = 'Dikirim'; }
      const lama = terima ? daysBetween(tgl, terima) : 0;
      let rating = '';
      if (status === 'Selesai' && h.r() < 0.85) rating = clamp(h.weighted([[5, 6], [4, 4], [3, 2], [2, 1]]) - (lama > 6 ? 1 : 0), 1, 5);
      if (status === 'Retur') rating = h.int(1, 2);
      rows.push([null, tgl, kirim, terima, id, p, kota, kur, cat, nama, h.weighted([[1, 8], [2, 3], [3, 1], [4, 0.5]]), harga,
        h.round(ongkirBase * h.between(0.8, 1.3), 500), h.weighted([[0, 6], [5000, 2], [10000, 1.5], [20000, 0.5]]), status, rating]);
    }
    rows.sort(cmp(1, 4));
    rows.forEach((r, i) => { r[0] = `INV-26${pad(i + 1, 4)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 7. Kunjungan pasien klinik, Mei                                     */
  /* ------------------------------------------------------------------ */
  function klinik() {
    const h = helpers(707);
    const pasien = [];
    for (let i = 0; i < 320; i++) {
      const anak = h.r() < 0.28;
      pasien.push([`RM-${pad(10001 + i * 7, 5)}`, h.pick(['L', 'P']), anak ? h.int(0, 14) : h.int(16, 78)]);
    }
    const dok = { Umum: ['dr. Andika', 'dr. Melati'], Gigi: ['drg. Sekar'], Anak: ['dr. Yudha, Sp.A'], KIA: ['Bidan Rosa'] };
    const diag = {
      Umum: [['ISPA', 5], ['Hipertensi', 4], ['Diabetes Melitus', 2], ['Gastritis', 3], ['Demam', 2], ['Dermatitis', 2], ['Myalgia', 2]],
      Gigi: [['Karies Gigi', 4], ['Pulpitis', 2], ['Gingivitis', 2], ['Pembersihan Karang', 2]],
      Anak: [['ISPA', 5], ['Diare', 3], ['Demam', 3], ['Imunisasi', 3], ['Batuk Pilek', 2]],
      KIA: [['Pemeriksaan Kehamilan', 5], ['Layanan KB', 3], ['Kontrol Nifas', 1]],
    };
    const fee = { Umum: [75000, 180000], Gigi: [150000, 550000], Anak: [90000, 200000], KIA: [100000, 250000] };
    const seen = new Set();
    const rows = [];
    for (let d = 0; d < 27; d++) {
      const tgl = addDays('2026-05-04', d);
      const wd = weekday(tgl);
      if (wd === 0) continue;
      const n = h.int(12, 18) + (wd === 1 ? 4 : 0) - (wd === 6 ? 4 : 0);
      for (let k = 0; k < n; k++) {
        const [rm, jk, umur] = h.pick(pasien);
        let poli = umur < 15 ? h.weighted([['Anak', 7], ['Gigi', 1], ['Umum', 1]]) : h.weighted([['Umum', 7], ['Gigi', 2]]);
        if (jk === 'P' && umur >= 19 && umur <= 40 && h.r() < 0.35) poli = 'KIA';
        const jam = h.weighted([[7, 4], [8, 6], [9, 5], [10, 3], [11, 2], [13, 2], [14, 2], [15, 2], [16, 3], [17, 4], [18, 3], [19, 2]]);
        const pen = h.weighted([['BPJS', 6], ['Umum', 3], ['Asuransi', 1]]);
        const dx = h.weighted(diag[poli]);
        const peak = jam === 8 || jam === 9 || jam === 17 ? 18 : 0;
        const tunggu = clamp(Math.round(10 + peak + (pen === 'BPJS' ? 14 : 0) + (wd === 1 ? 8 : 0) + h.int(-6, 22)), 3, 120);
        const periksa = poli === 'Gigi' ? h.int(15, 40) : h.int(5, 22);
        const biaya = pen === 'BPJS' ? 0 : h.round(h.int(fee[poli][0], fee[poli][1]), 5000);
        const pRujuk = { Hipertensi: 0.12, 'Diabetes Melitus': 0.18, Pulpitis: 0.15 }[dx] || 0.03;
        const jenis = seen.has(rm) || h.r() < 0.45 ? 'Lama' : 'Baru';
        seen.add(rm);
        rows.push([null, tgl, jam, rm, jk, umur, poli, h.pick(dok[poli]), pen, jenis, dx, tunggu, periksa, biaya, h.r() < pRujuk ? 'Ya' : 'Tidak']);
      }
    }
    rows.sort(cmp(1, 2));
    rows.forEach((r, i) => { r[0] = `KJ-${pad(i + 1, 4)}`; });
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 8. Produksi pabrik botol plastik, Juni                              */
  /* ------------------------------------------------------------------ */
  function produksi() {
    const h = helpers(808);
    const lines = [['Line 1', 'BM-01', 'Botol 600 ml', 0, 48], ['Line 2', 'BM-02', 'Botol 600 ml', 0.002, 50], ['Line 3', 'BM-03', 'Botol 1500 ml', 0.012, 60], ['Line 4', 'BM-04', 'Gelas 220 ml', 0.003, 45]];
    const spec = { 'Botol 600 ml': [4800, 18], 'Botol 1500 ml': [3200, 32], 'Gelas 220 ml': [6000, 7] };
    const ops = { Pagi: ['Rudi', 'Siti', 'Hendra', 'Lina'], Siang: ['Agus', 'Mega', 'Yoga', 'Dinda'], Malam: ['Bambang', 'Yanti', 'Satria', 'Wulan'] };
    const rows = [];
    for (let d = 0; d < 30; d++) {
      const tgl = addDays('2026-06-01', d);
      if ([0, 6].includes(weekday(tgl))) continue;
      ['Pagi', 'Siang', 'Malam'].forEach((shift) => {
        lines.forEach(([line, mesin, prod0, bias, kw], li) => {
          const prod = li === 1 && h.r() < 0.15 ? 'Botol 1500 ml' : prod0;
          const [t, gram] = spec[prod];
          const target = shift === 'Malam' ? Math.round(t * 0.95) : t;
          const down = h.r() < 0.65 ? 0 : h.round(h.int(10, mesin === 'BM-03' ? 150 : 100), 5);
          const sebab = down ? h.weighted([['Ganti cetakan', prod !== prod0 ? 6 : 2], ['Mesin macet', mesin === 'BM-03' ? 5 : 2], ['Tunggu bahan baku', 2], ['Listrik padam', 0.6], ['Perawatan', 1]]) : '';
          const hasil = Math.round(target * (480 - down) / 480 * h.between(0.93, 1.05) * (shift === 'Malam' ? 0.98 : 1));
          const cacat = Math.round(hasil * (0.007 + bias + h.r() * 0.012 + (shift === 'Malam' ? 0.005 : 0)));
          const jenis = cacat ? h.weighted([['Bocor', 3 + (mesin === 'BM-03' ? 3 : 0)], ['Bentuk tidak sempurna', 3], ['Kotor/bintik', 2], ['Ketebalan tidak rata', 2]]) : '';
          rows.push([tgl, shift, line, mesin, prod, ops[shift][li], target, hasil, cacat, jenis, down, sebab, Math.round(hasil * gram / 1000 * h.between(1.01, 1.03)), Math.round((480 - down) / 60 * kw * h.between(0.95, 1.05))]);
        });
      });
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 9. Harga pangan mingguan, enam kota                                 */
  /* ------------------------------------------------------------------ */
  function pangan() {
    const h = helpers(909);
    const kom = [
      ['Beras', 'Beras Medium', 'kg', 13200, 13500, 0.006, 0.02], ['Beras', 'Beras Premium', 'kg', 14750, 14900, 0.006, 0.02],
      ['Cabai', 'Cabai Merah Keriting', 'kg', 42000, '', 0.09, 0.22], ['Cabai', 'Cabai Rawit Merah', 'kg', 48000, '', 0.11, 0.3],
      ['Bawang', 'Bawang Merah', 'kg', 36000, '', 0.05, 0.18], ['Bawang', 'Bawang Putih Honan', 'kg', 38000, '', 0.025, 0.05],
      ['Protein', 'Daging Ayam Ras', 'kg', 36000, '', 0.025, 0.12], ['Protein', 'Telur Ayam Ras', 'kg', 29000, '', 0.025, 0.1],
      ['Bahan Pokok', 'Gula Pasir', 'kg', 17600, 18000, 0.008, 0.03], ['Bahan Pokok', 'Minyakita', 'liter', 16300, 15700, 0.008, 0.02],
    ];
    const kota = [1.04, 1.0, 0.97, 1.02, 1.03, 1.06];
    const rows = [];
    for (const [grp, nama, sat, base, het, vol, puasa] of kom) {
      let p = base;
      for (let w = 0; w < 26; w++) {
        // Pekan 7–11 bertepatan dengan Ramadan dan Lebaran 2026: permintaan naik.
        const season = w >= 6 && w <= 10 ? 1 + puasa * (w === 10 ? 1.2 : (w - 5) / 5) : 1;
        p = p + (base * season - p) * 0.35 + (h.r() - 0.5) * vol * 2 * base;
        const step = base >= 20000 ? 500 : 100;
        rows.push([addDays('2026-01-05', w * 7), w + 1, grp, nama, sat, het, ...kota.map((c) => h.round(p * c * h.between(0.98, 1.02), step))]);
      }
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* 10. Kampanye iklan digital, 12 pekan                                */
  /* ------------------------------------------------------------------ */
  function iklan() {
    const h = helpers(1010);
    const ch = { Instagram: [28000, 0.011, 1.0], TikTok: [18000, 0.014, 0.8], 'Google Ads': [60000, 0.04, 1.6], Facebook: [22000, 0.009, 0.9], YouTube: [35000, 0.006, 0.7] };
    const camp = [['Kenalan Brand', 'Awareness', 0.3], ['Promo Gajian', 'Konversi', 1.2], ['Produk Baru', 'Konversi', 0.9], ['Bundling Hemat', 'Konversi', 1.0]];
    const aud = ['18–24', '25–34', '35–44'];
    const rows = [];
    for (let w = 0; w < 12; w++) {
      for (const [kampanye, tujuan, pull] of camp) {
        for (const [kanal, [cpm, ctr, q]] of Object.entries(ch)) {
          const anggaran = h.round((tujuan === 'Awareness' ? 1500000 : 2500000) * h.between(0.6, 1.4), 100000);
          const biaya = h.round(anggaran * h.between(0.82, 1.0), 1000);
          const impresi = Math.round(biaya / cpm * 1000 * h.between(0.85, 1.15));
          const jangkauan = Math.round(impresi / h.between(1.4, 3.4));
          const klik = Math.max(1, Math.round(impresi * ctr * h.between(0.7, 1.3) * (tujuan === 'Awareness' ? 0.7 : 1)));
          const atc = Math.round(klik * h.between(0.05, 0.14) * pull * q);
          const konv = Math.round(atc * h.between(0.2, 0.45));
          rows.push([addDays('2026-07-06', w * 7), w + 1, kanal, kampanye, tujuan, h.pick(aud), anggaran, biaya, impresi, jangkauan, klik, atc, konv, h.round(konv * h.int(120000, 210000), 1000)]);
        }
      }
    }
    return rows;
  }

  /* ------------------------------------------------------------------ */
  /* Katalog                                                             */
  /* ------------------------------------------------------------------ */
  const list = [
    {
      id: 'penjualan-kopi', title: 'Transaksi Kedai Kopi', field: 'Ritel & F&B', level: 'Pemula',
      summary: 'Transaksi tiga cabang kedai kopi selama dua pekan, lengkap dengan jam, kasir, ukuran, diskon member, dan pesanan online.',
      context: 'Pemilik kedai kopi dengan tiga cabang mengevaluasi penjualan dua pekan pertama Maret sebelum menyusun jadwal kasir dan promo bulan depan. Ia ingin tahu cabang, menu, dan jam mana yang paling ramai, seberapa besar pengaruh diskon member, dan berapa porsi pendapatan dari pesanan online. Setiap baris adalah satu transaksi dari sistem kasir.',
      uses: ['Laporan penjualan harian, bulanan, dan per cabang', 'Menentukan menu andalan dan jadwal jaga kasir', 'Mengukur dampak program member dan pesanan online'],
      columns: [
        C('ID Transaksi', 'teks', 'Nomor struk'), C('Tanggal', 'tanggal', 'Tanggal transaksi'), C('Jam', 'angka', 'Jam transaksi (7–21)'), C('Cabang', 'teks', 'Lokasi kedai'),
        C('Kasir', 'teks', 'Nama kasir yang bertugas'), C('Kategori', 'teks', 'Kopi, Non-kopi, atau Makanan'), C('Produk', 'teks', 'Menu yang dibeli'), C('Ukuran', 'teks', 'Reguler, Large, atau "-" untuk makanan'),
        C('Qty', 'angka', 'Jumlah porsi'), C('Harga Satuan', 'rupiah', 'Harga per porsi (Large +Rp6.000)'), C('Diskon', 'persen', '10% member, 20% promo aplikasi'), C('Metode Bayar', 'teks', 'QRIS, Tunai, Debit, atau E-wallet'),
        C('Tipe Pesanan', 'teks', 'Dine-in, Take Away, atau Online'), C('Member', 'teks', 'Ya atau Tidak'),
      ],
      build: kopi,
      setup: [['T2', '=UNIQUE(G2:G{L})']],
      tasks: [
        T('Pemula', 'Buat kolom O "Total Kotor" berisi Qty × Harga Satuan untuk setiap transaksi.', 'Kalikan kolom I dan J di baris yang sama, lalu salin rumus sampai baris terakhir (klik ganda fill handle).', '=I2*J2', 'O'),
        T('Pemula', 'Buat kolom P "Total Bersih": total kotor setelah dipotong diskon.', 'Diskon 10% berarti pelanggan membayar 90%, jadi kalikan dengan (1 − diskon).', '=O2*(1-K2)', 'P'),
        T('Pemula', 'Berapa total pendapatan bersih selama dua pekan?', 'SUM pada kolom P.', '=SUM(P2:P{L})'),
        T('Pemula', 'Berapa transaksi yang terjadi di cabang Jakarta Kemang?', 'COUNTIF pada kolom Cabang.', '=COUNTIF(D2:D{L},"Jakarta Kemang")'),
        T('Menengah', 'Hitung pendapatan bersih tiap cabang. Cabang mana yang paling besar?', 'SUMIF dengan kriteria nama cabang, lalu ulangi untuk cabang lain.', '=SUMIF(D2:D{L},"Bandung Dago",P2:P{L})'),
        T('Menengah', 'Berapa persen transaksi yang dibayar non-tunai?', 'Hitung transaksi Tunai, bagi dengan semua transaksi, lalu kurangkan dari 1.', '=1-COUNTIF(L2:L{L},"Tunai")/COUNTA(L2:L{L})'),
        T('Menengah', 'Berapa pendapatan bersih pekan kedua (9–15 Maret)?', 'SUMIFS dengan dua kriteria tanggal pada kolom yang sama: ">="&DATE(2026,3,9) dan "<="&DATE(2026,3,15).', '=SUMIFS(P2:P{L},B2:B{L},">="&DATE(2026,3,9),B2:B{L},"<="&DATE(2026,3,15))'),
        T('Menengah', 'Bandingkan rata-rata belanja bersih pelanggan member dan bukan member.', 'AVERAGEIF dengan kriteria "Ya", lalu "Tidak", pada kolom Member.', '=AVERAGEIF(N2:N{L},"Ya",P2:P{L})'),
        T('Menengah', 'Jam berapa kedai paling ramai? Bandingkan jumlah transaksi jam 8, 12, dan 16.', 'COUNTIF pada kolom Jam dengan kriteria angka jam.', '=COUNTIF(C2:C{L},8)'),
        T('Mahir', 'Buat kolom Q "Hari" (1 = Senin … 7 = Minggu), lalu bandingkan jumlah transaksi per hari di akhir pekan dan hari kerja.', 'WEEKDAY dengan tipe 2. Akhir pekan berarti hari > 5: COUNTIF(Q2:Q{L},">5") dibagi 4 hari, hari kerja COUNTIF(Q2:Q{L},"<=5") dibagi 10 hari.', '=WEEKDAY(B2,2)', 'Q'),
        T('Mahir', 'Buat daftar produk unik di T2 dan total porsi terjual di U2. Menu mana yang paling laku?', 'UNIQUE di T2: =UNIQUE(G2:G{L}). Lalu SUMIF di U2 yang merujuk ke T2, salin ke bawah.', '=SUMIF($G$2:$G${L},T2,$I$2:$I${L})', 'U2'),
        T('Mahir', 'Kasir mana yang menghasilkan pendapatan bersih terbesar di Jakarta Kemang?', 'SUMIFS dengan dua kriteria: cabang dan nama kasir.', '=SUMIFS(P2:P{L},D2:D{L},"Jakarta Kemang",E2:E{L},"Sinta")'),
        T('Mahir', 'Berapa persen pendapatan tiap cabang yang berasal dari pesanan Online?', 'Pendapatan Online cabang itu dibagi pendapatan total cabang itu.', '=SUMIFS(P2:P{L},D2:D{L},"Bandung Dago",M2:M{L},"Online")/SUMIF(D2:D{L},"Bandung Dago",P2:P{L})'),
      ],
    },
    {
      id: 'data-karyawan', title: 'Data Karyawan', field: 'SDM', level: 'Menengah',
      summary: 'Master data karyawan perusahaan distribusi: jabatan, status kerja, gaji, rating kinerja, lembur, dan riwayat resign.',
      context: 'Tim SDM menyiapkan laporan tahunan untuk direksi: komposisi karyawan, masa kerja, kesenjangan gaji, dan tingkat turnover. Mereka juga perlu daftar karyawan kontrak berkinerja baik yang layak diangkat tetap. Setiap baris adalah satu karyawan, termasuk yang sudah resign.',
      uses: ['Rekap headcount dan komposisi per departemen', 'Analisis turnover dan kesenjangan gaji', 'Pencarian data karyawan dan kandidat promosi'],
      columns: [
        C('ID', 'teks', 'Nomor induk karyawan'), C('Nama', 'teks', 'Nama karyawan (fiktif)'), C('Jenis Kelamin', 'teks', 'L atau P'), C('Tanggal Lahir', 'tanggal', 'Tanggal lahir'),
        C('Departemen', 'teks', 'Unit kerja'), C('Jabatan', 'teks', 'Staf, Senior Staf, Supervisor, atau Manajer'), C('Status Kerja', 'teks', 'Tetap, Kontrak, atau Magang'), C('Tanggal Masuk', 'tanggal', 'Tanggal mulai bekerja'),
        C('Kota', 'teks', 'Kota penempatan'), C('Pendidikan', 'teks', 'Pendidikan terakhir'), C('Gaji Pokok', 'rupiah', 'Gaji pokok per bulan'), C('Rating Kinerja', 'angka', 'Hasil penilaian 1–5'),
        C('Cuti Terpakai', 'angka', 'Hari cuti yang sudah diambil tahun ini'), C('Lembur', 'angka', 'Jam lembur rata-rata per bulan'), C('Status', 'teks', 'Aktif atau Resign'), C('Tanggal Keluar', 'tanggal', 'Kosong bila masih aktif'),
      ],
      build: karyawan,
      setup: [['U1', 'EMP-0120']],
      tasks: [
        T('Pemula', 'Berapa karyawan yang masih aktif?', 'COUNTIF pada kolom O.', '=COUNTIF(O2:O{L},"Aktif")'),
        T('Pemula', 'Berapa rata-rata, tertinggi, dan terendah gaji pokok?', 'AVERAGE, MAX, dan MIN pada kolom K.', '=AVERAGE(K2:K{L})'),
        T('Pemula', 'Hitung umur tiap karyawan per 31 Desember 2026 di kolom Q.', 'DATEDIF dengan satuan "Y" menghitung tahun penuh.', '=DATEDIF(D2,DATE(2026,12,31),"Y")', 'Q'),
        T('Menengah', 'Hitung masa kerja (tahun penuh) di kolom R. Untuk yang sudah resign, hitung sampai tanggal keluarnya.', 'IF memilih tanggal akhir: tanggal keluar bila terisi, selain itu 31 Desember 2026.', '=DATEDIF(H2,IF(P2="",DATE(2026,12,31),P2),"Y")', 'R'),
        T('Menengah', 'Berapa tingkat turnover (persen karyawan yang resign)?', 'COUNTIF "Resign" dibagi jumlah semua karyawan.', '=COUNTIF(O2:O{L},"Resign")/COUNTA(O2:O{L})'),
        T('Menengah', 'Kelompokkan generasi di kolom S: Gen X (lahir ≤ 1980), Milenial (≤ 1996), Gen Z (sesudahnya).', 'YEAR mengambil tahun lahir, lalu IFS dari batas terkecil.', '=IFS(YEAR(D2)<=1980,"Gen X",YEAR(D2)<=1996,"Milenial",TRUE,"Gen Z")', 'S'),
        T('Menengah', 'Berapa rata-rata gaji pokok Manajer perempuan dan laki-laki? Adakah selisihnya?', 'AVERAGEIFS dengan kriteria jabatan dan jenis kelamin.', '=AVERAGEIFS(K2:K{L},F2:F{L},"Manajer",C2:C{L},"P")'),
        T('Menengah', 'Berapa total gaji pokok bulanan karyawan aktif di tiap departemen?', 'SUMIFS dengan kriteria departemen dan status Aktif.', '=SUMIFS(K2:K{L},E2:E{L},"IT",O2:O{L},"Aktif")'),
        T('Mahir', 'Ketik sebuah ID di U1 (mis. EMP-0120), lalu tampilkan nama dan jabatannya.', 'XLOOKUP mencari ID di kolom A dan mengembalikan kolom lain.', '=XLOOKUP(U1,A2:A{L},B2:B{L},"Tidak ditemukan")'),
        T('Mahir', 'Tampilkan nama karyawan Kontrak yang masih aktif dengan rating ≥ 4 (kandidat diangkat tetap).', 'FILTER dengan tiga syarat yang dikalikan.', '=FILTER(B2:B{L},(G2:G{L}="Kontrak")*(O2:O{L}="Aktif")*(L2:L{L}>=4),"Tidak ada")'),
        T('Mahir', 'Departemen mana yang turnover-nya paling tinggi?', 'Jumlah resign di departemen itu dibagi jumlah karyawan departemen itu.', '=COUNTIFS(E2:E{L},"Gudang",O2:O{L},"Resign")/COUNTIF(E2:E{L},"Gudang")'),
        T('Mahir', 'Apakah karyawan dengan rating rendah lebih sering resign? Bandingkan turnover rating ≤ 2 dan rating ≥ 4.', 'COUNTIFS dengan kriteria "<=2" atau ">=4" dan status Resign, dibagi COUNTIF dengan kriteria rating yang sama.', '=COUNTIFS(L2:L{L},"<=2",O2:O{L},"Resign")/COUNTIF(L2:L{L},"<=2")'),
      ],
    },
    {
      id: 'nilai-siswa', title: 'Nilai Rapor Siswa', field: 'Pendidikan', level: 'Pemula',
      summary: 'Nilai lima mata pelajaran, sikap, kehadiran, dan ekstrakurikuler 216 siswa kelas XI dari enam rombel.',
      context: 'Wakil kepala sekolah bagian kurikulum menyiapkan rekap rapor semester untuk enam kelas XI (tiga IPA, tiga IPS): rata-rata, predikat, ketuntasan, peringkat paralel dan peringkat kelas. Beberapa nilai masih kosong karena siswanya ikut ujian susulan. Setiap baris adalah satu siswa.',
      uses: ['Rekap nilai, predikat, dan ketuntasan rapor', 'Peringkat paralel dan per kelas', 'Mencari nilai yang belum diinput guru'],
      columns: [
        C('NIS', 'teks', 'Nomor induk siswa'), C('Nama', 'teks', 'Nama siswa (fiktif)'), C('Jenis Kelamin', 'teks', 'L atau P'), C('Kelas', 'teks', 'Rombongan belajar'),
        C('Jurusan', 'teks', 'IPA atau IPS'), C('Matematika', 'angka', 'Nilai 0–100 (kosong = susulan)'), C('B. Indonesia', 'angka', 'Nilai 0–100'), C('B. Inggris', 'angka', 'Nilai 0–100'),
        C('Peminatan 1', 'angka', 'Fisika (IPA) atau Ekonomi (IPS)'), C('Peminatan 2', 'angka', 'Kimia (IPA) atau Sosiologi (IPS)'), C('Sikap', 'teks', 'Nilai sikap A, B, atau C'), C('Kehadiran', 'persen', 'Persentase kehadiran'),
        C('Ekstrakurikuler', 'teks', 'Ekskul wajib/pilihan ("-" bila tidak ikut)'),
      ],
      build: nilai,
      tasks: [
        T('Pemula', 'Hitung rata-rata lima nilai tiap siswa di kolom N.', 'AVERAGE pada F sampai J. Sel kosong (nilai susulan) otomatis diabaikan.', '=AVERAGE(F2:J2)', 'N'),
        T('Pemula', 'Berapa nilai yang belum diinput (sel kosong) di kolom F sampai J?', 'COUNTBLANK menghitung sel kosong dalam range.', '=COUNTBLANK(F2:J{L})'),
        T('Pemula', 'Berapa nilai Matematika tertinggi dan terendah?', 'MAX dan MIN pada kolom F.', '=MAX(F2:F{L})'),
        T('Menengah', 'Beri predikat di kolom O: A (≥ 90), B (≥ 80), C (≥ 70), D (di bawahnya).', 'IFS dicek dari syarat tertinggi.', '=IFS(N2>=90,"A",N2>=80,"B",N2>=70,"C",TRUE,"D")', 'O'),
        T('Menengah', 'Tentukan status di kolom P: "Tuntas" bila rata-rata ≥ 75, kehadiran ≥ 85%, dan sikap bukan C; selain itu "Remedial".', 'IF dengan AND berisi tiga syarat. 85% ditulis 0.85.', '=IF(AND(N2>=75,L2>=0.85,K2<>"C"),"Tuntas","Remedial")', 'P'),
        T('Menengah', 'Berapa siswa XI IPS 2 yang harus remedial?', 'COUNTIFS dengan kriteria kelas dan status.', '=COUNTIFS(D2:D{L},"XI IPS 2",P2:P{L},"Remedial")'),
        T('Menengah', 'Bandingkan rata-rata Matematika jurusan IPA dan IPS.', 'AVERAGEIF dengan kriteria jurusan.', '=AVERAGEIF(E2:E{L},"IPA",F2:F{L})'),
        T('Mahir', 'Buat peringkat paralel (seluruh angkatan) di kolom Q tanpa fungsi RANK.', 'Hitung siswa yang rata-ratanya lebih tinggi, lalu tambah 1.', '=COUNTIF($N$2:$N${L},">"&N2)+1', 'Q'),
        T('Mahir', 'Buat peringkat di dalam kelas masing-masing di kolom R.', 'COUNTIFS: kelasnya sama dan rata-ratanya lebih tinggi, lalu tambah 1.', '=COUNTIFS($D$2:$D${L},D2,$N$2:$N${L},">"&N2)+1', 'R'),
        T('Mahir', 'Tampilkan nama siswa yang nilai Matematikanya belum diinput.', 'FILTER dengan syarat sel F kosong.', '=FILTER(B2:B{L},F2:F{L}="","Semua lengkap")'),
        T('Mahir', 'Tampilkan seluruh nama siswa diurutkan dari rata-rata tertinggi.', 'SORTBY mengurutkan nama berdasarkan kolom N, urutan menurun (-1).', '=SORTBY(B2:B{L},N2:N{L},-1)'),
      ],
    },
    {
      id: 'stok-gudang', title: 'Stok Gudang Dua Lokasi', field: 'Logistik', level: 'Menengah',
      summary: 'Mutasi stok 90 barang di gudang Jakarta dan Surabaya selama sebulan: stok awal, masuk, keluar, lead time, dan harga.',
      context: 'Supervisor logistik menutup laporan stok bulan Juni. Ia harus menghitung stok akhir, menandai barang yang perlu dipesan ulang, menghitung titik pesan ulang berdasarkan pemakaian dan lead time pemasok, serta menyiapkan anggaran belanja per pemasok. Setiap baris adalah satu barang di satu gudang.',
      uses: ['Laporan mutasi dan nilai persediaan', 'Menentukan titik dan jumlah pesan ulang', 'Merencanakan belanja per pemasok'],
      columns: [
        C('Kode', 'teks', 'Kode barang (sama di kedua gudang)'), C('Nama Barang', 'teks', 'Nama dan varian barang'), C('Kategori', 'teks', 'Kelompok barang'), C('Satuan', 'teks', 'Satuan stok'),
        C('Gudang', 'teks', 'Jakarta atau Surabaya'), C('Stok Awal', 'angka', 'Stok per 1 Juni'), C('Masuk', 'angka', 'Barang diterima selama Juni'), C('Keluar', 'angka', 'Barang dipakai/dikirim selama Juni'),
        C('Stok Minimum', 'angka', 'Batas aman'), C('Lead Time', 'angka', 'Hari dari pesan sampai barang tiba'), C('Harga Beli', 'rupiah', 'Harga per satuan dari pemasok'), C('Harga Jual', 'rupiah', 'Harga jual/transfer per satuan'),
        C('Pemasok', 'teks', 'Nama pemasok'), C('Restok Terakhir', 'tanggal', 'Tanggal terakhir barang datang'), C('Lokasi Rak', 'teks', 'Kode rak di gudang'),
      ],
      build: gudang,
      tasks: [
        T('Pemula', 'Hitung stok akhir di kolom P: stok awal + barang masuk − barang keluar.', 'Jumlahkan F dan G, lalu kurangi H.', '=F2+G2-H2', 'P'),
        T('Pemula', 'Beri status di kolom Q: "Pesan ulang" bila stok akhir di bawah stok minimum, selain itu "Aman".', 'IF yang membandingkan P dan I.', '=IF(P2<I2,"Pesan ulang","Aman")', 'Q'),
        T('Pemula', 'Berapa baris barang yang harus dipesan ulang?', 'COUNTIF pada kolom Q.', '=COUNTIF(Q2:Q{L},"Pesan ulang")'),
        T('Menengah', 'Hitung nilai persediaan (stok akhir × harga beli) di kolom R, lalu total nilai persediaan gudang Surabaya.', 'Kalikan P dan K. Setelah itu SUMIF dengan kriteria gudang.', '=P2*K2', 'R'),
        T('Menengah', 'Hitung margin kotor (harga jual − harga beli) ÷ harga jual di kolom S, format persen.', 'Selisih dua harga dibagi harga jual.', '=(L2-K2)/L2', 'S'),
        T('Menengah', 'Berapa hari sejak restok terakhir per 30 Juni 2026? Tulis di kolom T.', 'Selisih dua tanggal adalah jumlah hari.', '=DATE(2026,6,30)-N2', 'T'),
        T('Menengah', 'Kategori mana yang paling banyak barang keluar bulan ini?', 'SUMIF pada kolom Kategori, menjumlahkan kolom H.', '=SUMIF(C2:C{L},"Konsumsi",H2:H{L})'),
        T('Mahir', 'Hitung titik pesan ulang (reorder point) di kolom U: rata-rata keluar per hari × lead time + stok minimum. Bulatkan.', 'Keluar per hari = H ÷ 30. Bungkus dengan ROUND(…,0).', '=ROUND(H2/30*J2+I2,0)', 'U'),
        T('Mahir', 'Hitung jumlah yang perlu dipesan di kolom V supaya stok kembali ke titik pesan ulang. Jangan sampai negatif.', 'MAX(0, titik pesan ulang − stok akhir).', '=MAX(0,U2-P2)', 'V'),
        T('Mahir', 'Tampilkan nama barang di gudang Surabaya yang harus dipesan ulang.', 'FILTER dengan dua syarat yang dikalikan.', '=FILTER(B2:B{L},(E2:E{L}="Surabaya")*(Q2:Q{L}="Pesan ulang"),"Semua aman")'),
        T('Mahir', 'Berapa anggaran belanja yang perlu disiapkan untuk tiap pemasok (jumlah pesan × harga beli)?', 'SUMPRODUCT menjumlahkan hasil kali kolom V dan K untuk pemasok tertentu.', '=SUMPRODUCT((M2:M{L}="PT Kantor Prima")*V2:V{L}*K2:K{L})'),
      ],
    },
    {
      id: 'arus-kas', title: 'Buku Kas Usaha Katering', field: 'Keuangan', level: 'Pemula',
      summary: 'Pemasukan dan pengeluaran usaha katering selama enam bulan, termasuk piutang pelanggan kantor dan tiga akun kas.',
      context: 'Pemilik usaha katering rumahan ingin tahu apakah usahanya benar-benar untung, bulan mana yang paling ramai (ada Ramadan di Februari–Maret), berapa uang yang masih tertahan di pelanggan, dan berapa saldo di tiap akun. Setiap baris adalah satu transaksi di buku kas.',
      uses: ['Laporan laba rugi sederhana per bulan', 'Memantau piutang dan jatuh tempo', 'Rekonsiliasi saldo kas dan bank'],
      columns: [
        C('No Bukti', 'teks', 'Nomor bukti kas'), C('Tanggal', 'tanggal', 'Tanggal transaksi'), C('Jenis', 'teks', 'Pemasukan atau Pengeluaran'), C('Kategori', 'teks', 'Pos anggaran'),
        C('Keterangan', 'teks', 'Catatan transaksi'), C('Pihak', 'teks', 'Pelanggan atau pemasok'), C('Nominal', 'rupiah', 'Jumlah uang'), C('Metode', 'teks', 'Tunai, Transfer, atau QRIS'),
        C('Akun', 'teks', 'Kas Tunai, Bank BCA, atau Bank BRI'), C('Status', 'teks', 'Lunas atau Belum Lunas (piutang)'), C('Jatuh Tempo', 'tanggal', 'Batas bayar pesanan bertempo'), C('Dicatat Oleh', 'teks', 'Admin pencatat'),
      ],
      build: kas,
      setup: [['N2', '=IF(C2="Pemasukan",G2,-G2)']],
      tasks: [
        T('Pemula', 'Berapa total pemasukan dan total pengeluaran selama Januari–Juni?', 'SUMIF dengan kriteria pada kolom Jenis.', '=SUMIF(C2:C{L},"Pemasukan",G2:G{L})'),
        T('Pemula', 'Berapa laba (pemasukan − pengeluaran) selama enam bulan?', 'Dua SUMIF lalu dikurangkan.', '=SUMIF(C2:C{L},"Pemasukan",G2:G{L})-SUMIF(C2:C{L},"Pengeluaran",G2:G{L})'),
        T('Pemula', 'Buat kolom M "Bulan" berisi nomor bulan dari tanggal.', 'MONTH(B2), lalu salin ke bawah.', '=MONTH(B2)', 'M'),
        T('Menengah', 'Hitung laba tiap bulan. Bulan mana yang paling untung?', 'SUMIFS pemasukan bulan itu dikurangi SUMIFS pengeluaran bulan itu.', '=SUMIFS(G2:G{L},C2:C{L},"Pemasukan",M2:M{L},3)-SUMIFS(G2:G{L},C2:C{L},"Pengeluaran",M2:M{L},3)'),
        T('Menengah', 'Buat saldo berjalan di kolom N.', 'Di N2: =IF(C2="Pemasukan",G2,-G2). Mulai N3: saldo di atasnya ditambah nominal bertanda.', '=N2+IF(C3="Pemasukan",G3,-G3)', 'N', 3),
        T('Menengah', 'Berapa piutang (pemasukan berstatus Belum Lunas)?', 'SUMIFS dengan kriteria jenis dan status.', '=SUMIFS(G2:G{L},C2:C{L},"Pemasukan",J2:J{L},"Belum Lunas")'),
        T('Menengah', 'Berapa persen pengeluaran yang habis untuk Bahan Baku?', 'SUMIF kategori Bahan Baku dibagi total pengeluaran.', '=SUMIF(D2:D{L},"Bahan Baku",G2:G{L})/SUMIF(C2:C{L},"Pengeluaran",G2:G{L})'),
        T('Menengah', 'Berapa saldo tiap akun (Kas Tunai, Bank BCA, Bank BRI) di akhir Juni?', 'SUMIFS pemasukan akun itu dikurangi SUMIFS pengeluaran akun itu.', '=SUMIFS(G2:G{L},I2:I{L},"Bank BCA",C2:C{L},"Pemasukan")-SUMIFS(G2:G{L},I2:I{L},"Bank BCA",C2:C{L},"Pengeluaran")'),
        T('Mahir', 'Berapa tagihan yang belum lunas dan sudah lewat jatuh tempo per 30 Juni 2026?', 'COUNTIFS dengan status "Belum Lunas" dan jatuh tempo "<"&DATE(2026,6,30).', '=COUNTIFS(J2:J{L},"Belum Lunas",K2:K{L},"<"&DATE(2026,6,30))'),
        T('Mahir', 'Pelanggan mana yang piutangnya paling besar?', 'Buat daftar pelanggan unik dengan UNIQUE, lalu SUMIFS per pelanggan dengan status Belum Lunas.', '=SUMIFS(G2:G{L},F2:F{L},"PT Sinar Abadi",J2:J{L},"Belum Lunas")'),
        T('Mahir', 'Apa keterangan transaksi pengeluaran terbesar?', 'MAXIFS mencari nominal terbesar, lalu XLOOKUP mengambil keterangannya.', '=XLOOKUP(MAXIFS(G2:G{L},C2:C{L},"Pengeluaran"),G2:G{L},E2:E{L})'),
      ],
    },
    {
      id: 'pesanan-online', title: 'Pesanan Toko Online', field: 'E-commerce', level: 'Menengah',
      summary: '500 pesanan April–Juni dari 10 provinsi: pelanggan berulang, kurir, ongkir, voucher, status, dan rating.',
      context: 'Pemilik toko online menyiapkan evaluasi kuartal kedua. Ia ingin tahu kurir mana yang paling cepat dan disukai, berapa banyak pesanan batal atau retur, seberapa loyal pelanggannya, dan wilayah mana yang paling potensial. Setiap baris adalah satu pesanan. Pesanan yang batal tidak punya tanggal kirim, yang masih di jalan belum punya tanggal terima, dan tidak semua pembeli memberi rating.',
      uses: ['Menilai kinerja kurir dan waktu kirim', 'Menghitung tingkat pembatalan, retur, dan pendapatan bersih', 'Mengukur loyalitas pelanggan'],
      columns: [
        C('No Pesanan', 'teks', 'Nomor invoice'), C('Tgl Pesan', 'tanggal', 'Tanggal pesanan dibuat'), C('Tgl Kirim', 'tanggal', 'Tanggal diserahkan ke kurir'), C('Tgl Terima', 'tanggal', 'Tanggal diterima pembeli'),
        C('ID Pelanggan', 'teks', 'Kode pembeli'), C('Provinsi', 'teks', 'Provinsi tujuan'), C('Kota', 'teks', 'Kota tujuan'), C('Kurir', 'teks', 'Jasa pengiriman'),
        C('Kategori', 'teks', 'Kategori produk'), C('Produk', 'teks', 'Nama produk'), C('Qty', 'angka', 'Jumlah barang'), C('Harga Satuan', 'rupiah', 'Harga per barang'),
        C('Ongkir', 'rupiah', 'Ongkos kirim'), C('Voucher', 'rupiah', 'Potongan dari voucher toko'), C('Status', 'teks', 'Selesai, Dikirim, Dibatalkan, atau Retur'), C('Rating', 'angka', 'Nilai 1–5 (kosong bila tidak memberi)'),
      ],
      build: pesanan,
      setup: [['V2', '=UNIQUE(F2:F{L})']],
      tasks: [
        T('Pemula', 'Hitung subtotal (Qty × Harga Satuan) di kolom Q.', 'Kalikan K dan L.', '=K2*L2', 'Q'),
        T('Pemula', 'Hitung total bayar di kolom R: subtotal + ongkir − voucher.', 'Jumlahkan Q dan M, lalu kurangi N.', '=Q2+M2-N2', 'R'),
        T('Pemula', 'Berapa persen pesanan yang dibatalkan?', 'COUNTIF dibagi COUNTA.', '=COUNTIF(O2:O{L},"Dibatalkan")/COUNTA(O2:O{L})'),
        T('Menengah', 'Hitung lama pengiriman (hari, dari pesan sampai diterima) di kolom S. Kosongkan bila belum diterima.', 'IF mengecek tanggal terima kosong; selisih tanggal adalah jumlah hari.', '=IF(D2="","",D2-B2)', 'S'),
        T('Menengah', 'Berapa pendapatan bersih, yaitu total subtotal dari pesanan Selesai saja?', 'SUMIF dengan kriteria status pada kolom Q.', '=SUMIF(O2:O{L},"Selesai",Q2:Q{L})'),
        T('Menengah', 'Berapa rata-rata rating tiap kurir? Pesanan tanpa rating diabaikan otomatis.', 'AVERAGEIF mengabaikan sel kosong.', '=AVERAGEIF(H2:H{L},"JNE",P2:P{L})'),
        T('Menengah', 'Berapa rata-rata lama pengiriman ke luar Pulau Jawa, misalnya Sulawesi Selatan?', 'AVERAGEIF pada kolom S dengan kriteria provinsi.', '=AVERAGEIF(F2:F{L},"Sulawesi Selatan",S2:S{L})'),
        T('Menengah', 'Berapa pesanan yang masih dalam pengiriman?', 'COUNTIF dengan status "Dikirim".', '=COUNTIF(O2:O{L},"Dikirim")'),
        T('Mahir', 'Hitung berapa kali tiap pelanggan memesan di kolom T, lalu cari persentase pesanan yang berasal dari pelanggan berulang (lebih dari 1 pesanan).', 'COUNTIF dengan range absolut. Setelah itu COUNTIF(T2:T{L},">1") dibagi jumlah pesanan.', '=COUNTIF($E$2:$E${L},E2)', 'T'),
        T('Mahir', 'Berapa jumlah pelanggan unik?', 'ROWS menghitung baris hasil UNIQUE.', '=ROWS(UNIQUE(E2:E{L}))'),
        T('Mahir', 'Provinsi mana yang paling banyak memesan? Buat daftar provinsi di V2 dan jumlah pesanannya di W2.', 'UNIQUE di V2: =UNIQUE(F2:F{L}). Lalu COUNTIF di W2 yang merujuk ke V2, salin ke bawah.', '=COUNTIF($F$2:$F${L},V2)', 'W2'),
        T('Mahir', 'Tampilkan nomor pesanan Selesai yang pengirimannya lebih dari 5 hari dan ratingnya ≤ 2.', 'FILTER dengan beberapa syarat dikalikan. Sel rating kosong dianggap 0, jadi tambahkan syarat P<>"".', '=FILTER(A2:A{L},(O2:O{L}="Selesai")*(S2:S{L}>5)*(P2:P{L}<>"")*(P2:P{L}<=2),"Tidak ada")'),
      ],
    },
    {
      id: 'kunjungan-klinik', title: 'Kunjungan Pasien Klinik', field: 'Kesehatan', level: 'Menengah',
      summary: 'Kunjungan satu bulan di empat poli: jam daftar, pasien lama/baru, diagnosis, waktu tunggu, biaya, dan rujukan.',
      context: 'Manajer klinik pratama ingin mengurangi waktu tunggu dan menyusun jadwal dokter yang lebih pas. Data mencatat jam daftar, poli, dokter, penjamin, diagnosis, waktu tunggu, lama periksa, dan rujukan. Pasien BPJS tercatat Rp0 karena biayanya diklaim ke BPJS. Setiap baris adalah satu kunjungan; satu pasien bisa datang lebih dari sekali.',
      uses: ['Memantau waktu tunggu per poli dan per jam', 'Profil pasien dan penyakit terbanyak', 'Menghitung pendapatan dan tingkat rujukan'],
      columns: [
        C('ID Kunjungan', 'teks', 'Nomor kunjungan'), C('Tanggal', 'tanggal', 'Tanggal kunjungan'), C('Jam Daftar', 'angka', 'Jam pasien mendaftar'), C('No RM', 'teks', 'Nomor rekam medis pasien'),
        C('Jenis Kelamin', 'teks', 'L atau P'), C('Umur', 'angka', 'Umur pasien (tahun)'), C('Poli', 'teks', 'Umum, Gigi, Anak, atau KIA'), C('Dokter', 'teks', 'Dokter/bidan pemeriksa'),
        C('Penjamin', 'teks', 'BPJS, Umum, atau Asuransi'), C('Jenis Kunjungan', 'teks', 'Baru atau Lama'), C('Diagnosis', 'teks', 'Diagnosis utama'), C('Waktu Tunggu', 'angka', 'Menit dari daftar sampai diperiksa'),
        C('Lama Periksa', 'angka', 'Menit di ruang periksa'), C('Biaya', 'rupiah', 'Biaya layanan (Rp0 untuk BPJS)'), C('Rujuk', 'teks', 'Ya bila dirujuk ke rumah sakit'),
      ],
      build: klinik,
      setup: [['S2', '=UNIQUE(K2:K{L})']],
      tasks: [
        T('Pemula', 'Berapa persen kunjungan yang memakai BPJS?', 'COUNTIF dibagi COUNTA.', '=COUNTIF(I2:I{L},"BPJS")/COUNTA(I2:I{L})'),
        T('Pemula', 'Berapa kunjungan yang menunggu lebih dari 30 menit?', 'COUNTIF dengan kriteria ">30".', '=COUNTIF(L2:L{L},">30")'),
        T('Pemula', 'Berapa rata-rata waktu tunggu seluruh pasien?', 'AVERAGE pada kolom L.', '=AVERAGE(L2:L{L})'),
        T('Menengah', 'Kelompokkan umur di kolom P: Balita (< 5), Anak (< 12), Remaja (< 18), Dewasa (< 60), Lansia.', 'IFS dari batas umur terkecil.', '=IFS(F2<5,"Balita",F2<12,"Anak",F2<18,"Remaja",F2<60,"Dewasa",TRUE,"Lansia")', 'P'),
        T('Menengah', 'Berapa rata-rata waktu tunggu di tiap poli?', 'AVERAGEIF dengan kriteria poli.', '=AVERAGEIF(G2:G{L},"Umum",L2:L{L})'),
        T('Menengah', 'Bandingkan rata-rata waktu tunggu pasien BPJS dan non-BPJS.', 'AVERAGEIF dengan "BPJS" dan "<>BPJS".', '=AVERAGEIF(I2:I{L},"<>BPJS",L2:L{L})'),
        T('Menengah', 'Hitung total waktu di klinik (tunggu + periksa) di kolom Q, lalu cari berapa persen pasien yang lebih dari 1 jam.', 'Jumlahkan L dan M. Setelah itu COUNTIF(Q2:Q{L},">60") dibagi jumlah kunjungan.', '=L2+M2', 'Q'),
        T('Menengah', 'Berapa pendapatan dari pasien non-BPJS di poli Gigi?', 'SUMIFS dengan kriteria poli dan penjamin bukan BPJS.', '=SUMIFS(N2:N{L},G2:G{L},"Gigi",I2:I{L},"<>BPJS")'),
        T('Mahir', 'Jam pendaftaran mana yang waktu tunggunya paling lama? Bandingkan jam 8 dan jam 13.', 'AVERAGEIF dengan kriteria jam pada kolom C.', '=AVERAGEIF(C2:C{L},8,L2:L{L})'),
        T('Mahir', 'Diagnosis apa yang paling sering? Buat daftar diagnosis di S2 dan jumlahnya di T2.', 'UNIQUE di S2: =UNIQUE(K2:K{L}). Lalu COUNTIF di T2 yang merujuk ke S2, salin ke bawah.', '=COUNTIF($K$2:$K${L},S2)', 'T2'),
        T('Mahir', 'Berapa tingkat rujukan untuk pasien dengan diagnosis Hipertensi?', 'COUNTIFS diagnosis dan rujuk "Ya", dibagi COUNTIF diagnosis.', '=COUNTIFS(K2:K{L},"Hipertensi",O2:O{L},"Ya")/COUNTIF(K2:K{L},"Hipertensi")'),
        T('Mahir', 'Berapa pasien unik yang datang bulan ini?', 'ROWS menghitung baris hasil UNIQUE pada kolom No RM.', '=ROWS(UNIQUE(D2:D{L}))'),
      ],
    },
    {
      id: 'produksi-pabrik', title: 'Produksi Pabrik Botol Plastik', field: 'Manufaktur', level: 'Menengah',
      summary: 'Laporan shift satu bulan dari empat line produksi: target, hasil, cacat, downtime, bahan baku, dan energi.',
      context: 'Kepala produksi pabrik botol plastik memantau apakah target harian tercapai, mesin atau shift mana yang paling banyak menghasilkan produk cacat, dan apa penyebab utama mesin berhenti. Waktu tersedia per shift 480 menit. Setiap baris adalah satu line pada satu shift.',
      uses: ['Pencapaian target dan availability mesin', 'Analisis tingkat dan jenis cacat', 'Menghitung pemakaian bahan baku dan energi per unit'],
      columns: [
        C('Tanggal', 'tanggal', 'Hari produksi'), C('Shift', 'teks', 'Pagi, Siang, atau Malam'), C('Line', 'teks', 'Line produksi'), C('Mesin', 'teks', 'Kode mesin blow molding'),
        C('Produk', 'teks', 'Produk yang dibuat'), C('Operator', 'teks', 'Operator line (fiktif)'), C('Target', 'angka', 'Target unit per shift'), C('Hasil', 'angka', 'Unit yang diproduksi'),
        C('Cacat', 'angka', 'Unit yang gagal uji mutu'), C('Jenis Cacat', 'teks', 'Jenis cacat terbanyak (kosong bila tidak ada)'), C('Downtime', 'angka', 'Menit mesin berhenti'), C('Penyebab Downtime', 'teks', 'Kosong bila tidak berhenti'),
        C('Bahan Baku', 'angka', 'Biji plastik terpakai (kg)'), C('Energi', 'angka', 'Pemakaian listrik (kWh)'),
      ],
      build: produksi,
      tasks: [
        T('Pemula', 'Hitung pencapaian target (Hasil ÷ Target) di kolom O, format persen.', 'Bagi H dengan G.', '=H2/G2', 'O'),
        T('Pemula', 'Beri status di kolom P: "Tercapai" bila hasil ≥ target, selain itu "Tidak".', 'IF yang membandingkan H dan G.', '=IF(H2>=G2,"Tercapai","Tidak")', 'P'),
        T('Pemula', 'Berapa total unit yang diproduksi selama Juni?', 'SUM pada kolom H.', '=SUM(H2:H{L})'),
        T('Menengah', 'Hitung tingkat cacat (Cacat ÷ Hasil) di kolom Q.', 'Bagi I dengan H, format persen dengan dua desimal.', '=I2/H2', 'Q'),
        T('Menengah', 'Berapa total unit cacat di tiap shift? Shift mana yang paling bermasalah?', 'SUMIF dengan kriteria shift.', '=SUMIF(B2:B{L},"Malam",I2:I{L})'),
        T('Menengah', 'Hitung availability (waktu jalan ÷ 480 menit) di kolom R.', '(480 − downtime) ÷ 480.', '=(480-K2)/480', 'R'),
        T('Menengah', 'Berapa total menit downtime karena "Mesin macet"?', 'SUMIF pada kolom Penyebab Downtime.', '=SUMIF(L2:L{L},"Mesin macet",K2:K{L})'),
        T('Mahir', 'Hitung tingkat cacat gabungan tiap mesin (total cacat ÷ total hasil). Mesin mana yang perlu diperiksa?', 'Dua SUMIF dengan kriteria mesin yang sama, lalu dibagi.', '=SUMIF(D2:D{L},"BM-03",I2:I{L})/SUMIF(D2:D{L},"BM-03",H2:H{L})'),
        T('Mahir', 'Berapa gram bahan baku rata-rata per unit untuk Botol 600 ml?', 'Total kg bahan baku produk itu × 1000, dibagi total hasilnya.', '=SUMIF(E2:E{L},"Botol 600 ml",M2:M{L})*1000/SUMIF(E2:E{L},"Botol 600 ml",H2:H{L})'),
        T('Mahir', 'Pada tanggal berapa hasil satu line dalam satu shift paling tinggi?', 'XLOOKUP nilai MAX hasil untuk mengambil tanggalnya.', '=XLOOKUP(MAX(H2:H{L}),H2:H{L},A2:A{L})'),
        T('Mahir', 'Tampilkan tanggal shift yang downtime-nya lebih dari 60 menit.', 'FILTER dengan syarat K > 60. FILTER juga bisa mengambil beberapa kolom sekaligus, mis. A2:L{L}.', '=FILTER(A2:A{L},K2:K{L}>60,"Tidak ada")'),
      ],
    },
    {
      id: 'harga-pangan', title: 'Harga Pangan Mingguan', field: 'Pertanian & Ekonomi', level: 'Mahir',
      summary: 'Harga 10 komoditas pangan selama 26 pekan di enam kota, dengan HET/HAP pemerintah dan lonjakan saat Ramadan.',
      context: 'Seorang analis di dinas perdagangan memantau harga bahan pokok semester pertama. Ia perlu melihat komoditas yang paling bergejolak, kota yang paling murah, kenaikan saat Ramadan (pekan 7–11), dan berapa lama harga berada di atas Harga Eceran Tertinggi. Data diurutkan per komoditas, lalu per tanggal.',
      uses: ['Memantau inflasi bahan pokok', 'Membandingkan harga antarkota dan terhadap HET', 'Membuat grafik tren dan musiman'],
      columns: [
        C('Tanggal', 'tanggal', 'Awal pekan pengamatan'), C('Pekan', 'angka', 'Pekan ke-1 sampai 26'), C('Kelompok', 'teks', 'Kelompok komoditas'), C('Komoditas', 'teks', 'Jenis bahan pangan'),
        C('Satuan', 'teks', 'kg atau liter'), C('HET/HAP', 'rupiah', 'Harga eceran tertinggi/acuan (kosong bila tidak diatur)'), C('Jakarta', 'rupiah', 'Harga rata-rata pasar'), C('Bandung', 'rupiah', 'Harga rata-rata pasar'),
        C('Surabaya', 'rupiah', 'Harga rata-rata pasar'), C('Medan', 'rupiah', 'Harga rata-rata pasar'), C('Makassar', 'rupiah', 'Harga rata-rata pasar'), C('Denpasar', 'rupiah', 'Harga rata-rata pasar'),
      ],
      build: pangan,
      setup: [['P2', '']],
      tasks: [
        T('Pemula', 'Hitung harga rata-rata enam kota di kolom M.', 'AVERAGE untuk G sampai L.', '=AVERAGE(G2:L2)', 'M'),
        T('Pemula', 'Berapa harga tertinggi Cabai Rawit Merah di Jakarta selama periode ini?', 'MAXIFS dengan kriteria komoditas.', '=MAXIFS(G2:G{L},D2:D{L},"Cabai Rawit Merah")'),
        T('Menengah', 'Hitung selisih harga kota termahal dan termurah di kolom N.', 'MAX dikurangi MIN di baris yang sama.', '=MAX(G2:L2)-MIN(G2:L2)', 'N'),
        T('Menengah', 'Beri status di kolom O: "Di atas HET" bila harga rata-rata melebihi HET/HAP, "Wajar" bila tidak, dan kosong bila komoditas tidak punya HET.', 'IF bersarang: cek F kosong lebih dulu.', '=IF(F2="","",IF(M2>F2,"Di atas HET","Wajar"))', 'O'),
        T('Menengah', 'Berapa pekan Beras Premium berada di atas HET?', 'COUNTIFS dengan kriteria komoditas dan status.', '=COUNTIFS(D2:D{L},"Beras Premium",O2:O{L},"Di atas HET")'),
        T('Mahir', 'Hitung perubahan harga Jakarta dibanding pekan sebelumnya (%) di kolom P mulai baris 3. Kosongkan bila komoditasnya berbeda dengan baris di atas.', 'Bandingkan dengan baris di atasnya hanya bila komoditasnya sama.', '=IF(D3=D2,(G3-G2)/G2,"")', 'P', 3),
        T('Mahir', 'Di kolom Q, tampilkan nama kota yang paling murah untuk tiap baris.', 'MATCH mencari posisi nilai MIN, lalu INDEX mengambil nama kota dari baris judul.', '=INDEX($G$1:$L$1,MATCH(MIN(G2:L2),G2:L2,0))', 'Q'),
        T('Mahir', 'Berapa persen kenaikan harga rata-rata Bawang Merah selama Ramadan (pekan 7–11) dibanding pekan 1–5?', 'AVERAGEIFS dengan kriteria komoditas dan rentang pekan, lalu bagi dan kurangi 1.', '=AVERAGEIFS(M2:M{L},D2:D{L},"Bawang Merah",B2:B{L},">=7",B2:B{L},"<=11")/AVERAGEIFS(M2:M{L},D2:D{L},"Bawang Merah",B2:B{L},"<=5")-1'),
        T('Mahir', 'Komoditas mana yang harganya paling bergejolak? Bandingkan rentang harga Jakarta tiap komoditas dalam persen.', '(MAXIFS − MINIFS) ÷ MINIFS untuk komoditas yang sama.', '=(MAXIFS(G2:G{L},D2:D{L},"Cabai Merah Keriting")-MINIFS(G2:G{L},D2:D{L},"Cabai Merah Keriting"))/MINIFS(G2:G{L},D2:D{L},"Cabai Merah Keriting")'),
        T('Mahir', 'Buat grafik garis harga Cabai Rawit Merah di enam kota (di Excel).', 'Filter komoditas Cabai Rawit Merah, pilih kolom Tanggal dan kolom kota, lalu Insert → Line Chart.', ''),
      ],
    },
    {
      id: 'kampanye-iklan', title: 'Kampanye Iklan Digital', field: 'Pemasaran', level: 'Mahir',
      summary: 'Kinerja mingguan empat kampanye di lima kanal selama 12 pekan: anggaran, impresi, jangkauan, klik, keranjang, konversi, dan pendapatan.',
      context: 'Tim pemasaran harus mempresentasikan evaluasi kuartal ketiga: kanal dan kampanye mana yang paling menguntungkan, di mana calon pembeli banyak yang batal di keranjang, dan ke mana anggaran berikutnya sebaiknya dialihkan. Kampanye "Kenalan Brand" bertujuan awareness, jadi konversinya memang rendah. Setiap baris adalah satu kampanye di satu kanal dalam satu pekan.',
      uses: ['Menghitung CTR, CPC, conversion rate, CPA, dan ROAS', 'Menemukan kampanye yang merugi', 'Menentukan alokasi anggaran berikutnya'],
      columns: [
        C('Tanggal', 'tanggal', 'Awal pekan kampanye'), C('Pekan', 'angka', 'Pekan ke-1 sampai 12'), C('Kanal', 'teks', 'Platform iklan'), C('Kampanye', 'teks', 'Nama kampanye'),
        C('Tujuan', 'teks', 'Awareness atau Konversi'), C('Audiens', 'teks', 'Rentang umur target'), C('Anggaran', 'rupiah', 'Anggaran pekan itu'), C('Biaya', 'rupiah', 'Biaya yang benar-benar terpakai'),
        C('Impresi', 'angka', 'Berapa kali iklan tampil'), C('Jangkauan', 'angka', 'Jumlah orang unik yang melihat'), C('Klik', 'angka', 'Jumlah klik'), C('Add to Cart', 'angka', 'Jumlah tambah ke keranjang'),
        C('Konversi', 'angka', 'Jumlah pembelian dari iklan'), C('Pendapatan', 'rupiah', 'Nilai penjualan dari konversi'),
      ],
      build: iklan,
      tasks: [
        T('Pemula', 'Hitung CTR (Klik ÷ Impresi) di kolom O, format persen.', 'CTR menunjukkan seberapa menarik iklan bagi yang melihatnya.', '=K2/I2', 'O'),
        T('Pemula', 'Berapa persen anggaran yang benar-benar terpakai selama 12 pekan?', 'SUM biaya dibagi SUM anggaran.', '=SUM(H2:H{L})/SUM(G2:G{L})'),
        T('Menengah', 'Hitung CPC (Biaya ÷ Klik) di kolom P.', 'Pembagian sederhana. Bungkus dengan IFERROR untuk berjaga bila klik nol.', '=IFERROR(H2/K2,0)', 'P'),
        T('Menengah', 'Hitung conversion rate (Konversi ÷ Klik) di kolom Q.', 'Bagi M dengan K, format persen.', '=IFERROR(M2/K2,0)', 'Q'),
        T('Menengah', 'Hitung ROAS (Pendapatan ÷ Biaya) di kolom R. ROAS di bawah 1 berarti rugi.', 'Bagi N dengan H.', '=N2/H2', 'R'),
        T('Menengah', 'Berapa total biaya dan pendapatan tiap kanal?', 'SUMIF dengan kriteria kanal.', '=SUMIF(C2:C{L},"TikTok",N2:N{L})'),
        T('Menengah', 'Hitung frekuensi tayang (Impresi ÷ Jangkauan) di kolom S. Frekuensi di atas 3 bisa membuat audiens bosan.', 'Bagi I dengan J, bulatkan satu desimal.', '=ROUND(I2/J2,1)', 'S'),
        T('Mahir', 'Hitung ROAS gabungan tiap kanal dan tentukan kanal terbaik.', 'Total pendapatan kanal dibagi total biaya kanal.', '=SUMIF(C2:C{L},"Google Ads",N2:N{L})/SUMIF(C2:C{L},"Google Ads",H2:H{L})'),
        T('Mahir', 'Hitung CPA (biaya per konversi) tiap kampanye. Kampanye mana yang paling efisien?', 'Total biaya kampanye dibagi total konversinya. IFERROR untuk kampanye tanpa konversi.', '=IFERROR(SUMIF(D2:D{L},"Promo Gajian",H2:H{L})/SUMIF(D2:D{L},"Promo Gajian",M2:M{L}),0)'),
        T('Mahir', 'Berapa persen orang yang menambah ke keranjang tetapi tidak membeli (cart abandonment) di Instagram?', '1 − total konversi ÷ total add to cart untuk kanal itu.', '=1-SUMIF(C2:C{L},"Instagram",M2:M{L})/SUMIF(C2:C{L},"Instagram",L2:L{L})'),
        T('Mahir', 'Tampilkan pekan dan kanal kampanye Konversi yang pendapatannya lebih kecil dari biaya.', 'FILTER dua kolom (B:C) dengan dua syarat: tujuan Konversi dan N < H.', '=FILTER(B2:C{L},(E2:E{L}="Konversi")*(N2:N{L}<H2:H{L}),"Tidak ada yang rugi")'),
      ],
    },
  ];

  // Bangkitkan baris sekali saja; data tidak berubah selama sesi.
  list.forEach((d) => {
    d.rows = d.build();
    delete d.build;
    const last = String(d.rows.length + 1);
    const fill = (s) => String(s).replace(/\{L\}/g, last);
    d.tasks.forEach((t) => { t.q = fill(t.q); t.hint = fill(t.hint); t.formula = fill(t.formula); });
    d.setup = (d.setup || []).map(([a, v]) => [a, fill(v)]);
  });

  global.DATASETS = { list, byId: (id) => list.find((d) => d.id === id) || null };
})(window);
