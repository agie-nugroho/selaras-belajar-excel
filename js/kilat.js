/*
 * Kilat 60 detik: soal pendek dengan empat pilihan, dibuat acak setiap kali main.
 * Jawaban soal Excel dihitung mesin rumus Selaras; jawaban SQL dan Supply Chain dicocokkan tests/alat.test.js.
 * Tidak memberi XP. Skor terbaik hanya disimpan di peramban ini (localStorage `selaras:kilat`).
 */
(function (global) {
  'use strict';

  const KEY = 'selaras:kilat';
  const LAMA = 60;
  const ribu = (n) => n.toLocaleString('id-ID');
  const bunyi = (nama) => { if (global.SelarasSuara) global.SelarasSuara.main(nama); };

  /* ---------- Pengacak (bisa diberi benih supaya bisa diuji) ---------- */
  function pengacak(rnd = Math.random) {
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const satu = (xs) => xs[int(0, xs.length - 1)];
    const aduk = (xs) => { const r = [...xs]; for (let i = r.length - 1; i > 0; i--) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
    /** n angka berbeda. */
    const beda = (n, buat) => { const s = new Set(); while (s.size < n) s.add(buat()); return [...s]; };
    return { int, satu, aduk, beda };
  }

  /** Empat pilihan berbeda: jawaban, pengecoh yang diberikan, lalu angka di sekitarnya kalau masih kurang. */
  function pilihan(a, jawab, salah, langkah = 1, tulis = String) {
    const isi = new Set([tulis(jawab)]);
    for (const s of a.aduk(salah)) if (isi.size < 4 && !(s < 0)) isi.add(tulis(s));
    for (let k = 1; isi.size < 4 && k < 9; k++) for (const t of [jawab + k * langkah, jawab - k * langkah]) if (isi.size < 4 && t >= 0) isi.add(tulis(t));
    return a.aduk([...isi]);
  }

  /* ---------- Excel ---------- */
  const MENU = ['Kopi', 'Teh', 'Susu', 'Roti', 'Donat', 'Jus'];
  function hitung(baris, rumus) {
    const m = new global.XL.SheetModel(8, 8);
    m.load(baris); m.setCell(7, 7, rumus); m.recalc();
    return m.displayText(7, 7);
  }
  const lembar = (jenis, pel, baris, rumus, salah, kenapa, ask = 'Apa hasil rumus ini?') => (a) => {
    const jawab = hitung(baris, rumus); const angka = /^-?\d+$/.test(jawab);
    return { jenis, pel: `excel/${pel}`, ask, tampak: { rumus, baris }, jawab, opsi: angka ? pilihan(a, Number(jawab), salah, Number(jawab) % 5 ? 1 : 5) : pilihan(a, jawab, salah), kenapa: kenapa(jawab) };
  };
  const EXCEL = [
    (a) => {
      const v = a.beda(4, () => a.int(1, 9) * 5); const j = v[0] + v[1] + v[2];
      return lembar('sum', 'fungsi-dasar', [['Menu', 'Laku'], ...a.aduk(MENU).slice(0, 4).map((m, i) => [m, v[i]])], '=SUM(B2:B4)', [j + v[3], j - v[0], v[1] + v[2] + v[3], 3], (h) => `SUM menjumlahkan B2 sampai B4 saja: ${v[0]} + ${v[1]} + ${v[2]} = ${h}. B5 tidak ikut.`)(a);
    },
    (a) => {
      const v = a.beda(4, () => a.int(2, 19) * 5); const f = a.satu(['MAX', 'MIN']);
      return lembar('max', 'fungsi-dasar', [['Hari', 'Omzet'], ...['Senin', 'Selasa', 'Rabu', 'Kamis'].map((h, i) => [h, v[i]])], `=${f}(B2:B5)`, v, (h) => `${f} mengambil angka ${f === 'MAX' ? 'terbesar' : 'terkecil'} di B2 sampai B5, yaitu ${h}.`)(a);
    },
    (a) => {
      const m = a.int(6, 12) * 5; const v = a.aduk([m - 15, m + 5, m + 10]);
      return lembar('average', 'fungsi-dasar', [['Minggu', 'Laku'], ['1', v[0]], ['2', v[1]], ['3', v[2]]], '=AVERAGE(B2:B4)', [m * 3, m + 5, m - 5, m + 10], (h) => `Jumlahnya ${m * 3}, dibagi 3 angka, jadi ${h}.`)(a);
    },
    (a) => {
      const n = a.satu([65, 69, 70, 71, 75, 80]);
      return lembar('if', 'logika-if', [['Nama', 'Nilai'], [a.satu(['Rani', 'Bima', 'Tari']), n]], '=IF(B2>=70,"Lulus","Ulang")', ['Lulus', 'Ulang', 'TRUE', 'FALSE'], (h) => `${n} ${n >= 70 ? 'memenuhi' : 'tidak memenuhi'} syarat >=70, jadi hasilnya "${h}".`)(a);
    },
    (a) => {
      const [x, y, z] = a.beda(3, () => a.int(2, 9));
      return lembar('urutan', 'rumus-dasar', [['Isi', 'Angka'], ['Ongkir', x], ['Harga', y], ['Jumlah', z]], '=B2+B3*B4', [(x + y) * z, x * y + z, x + y + z], (h) => `Perkalian dihitung lebih dulu: ${y} × ${z} = ${y * z}, lalu ditambah ${x} jadi ${h}.`)(a);
    },
    (a) => {
      const [p, q] = a.aduk(MENU); const nama = a.aduk([p, p, q, q, a.satu([p, q])]); const n = nama.filter((x) => x === p).length;
      return lembar('countif', 'fungsi-kondisional', [['Pesanan', 'Harga'], ...nama.map((x) => [x, a.int(2, 9) * 5])], `=COUNTIF(A2:A6,"${p}")`, [n + 1, n - 1, 5, 5 - n], (h) => `Ada ${h} sel di A2 sampai A6 yang isinya persis "${p}".`)(a);
    },
    (a) => {
      const [p, q] = a.aduk(MENU); const nama = a.aduk([p, p, q, q]); const v = a.beda(4, () => a.int(1, 9) * 5);
      const j = v.reduce((s, x, i) => s + (nama[i] === p ? x : 0), 0); const semua = v.reduce((s, x) => s + x, 0);
      return lembar('sumif', 'fungsi-kondisional', [['Menu', 'Laku'], ...nama.map((x, i) => [x, v[i]])], `=SUMIF(A2:A5,"${p}",B2:B5)`, [semua, semua - j, 2, j + 5], (h) => `Hanya baris ${p} yang dijumlahkan: ${v.filter((x, i) => nama[i] === p).join(' + ')} = ${h}.`)(a);
    },
    (a) => {
      const v = a.beda(3, () => a.int(2, 9) * 5); const isi = a.aduk([...v, a.satu(['habis', 'libur', 'kosong'])]); const f = a.satu(['COUNT', 'COUNTA']);
      return lembar('count', 'fungsi-dasar', [['Hari', 'Stok'], ...['Senin', 'Selasa', 'Rabu', 'Kamis'].map((h, i) => [h, isi[i]])], `=${f}(B2:B5)`, [3, 4, 1, v[0] + v[1] + v[2]], (h) => (f === 'COUNT' ? `COUNT hanya menghitung sel berisi angka, jadi ${h}. Teks dilewati.` : `COUNTA menghitung semua sel yang ada isinya, termasuk teks, jadi ${h}.`))(a);
    },
    (a) => {
      const nama = a.aduk(MENU).slice(0, 4); const v = a.beda(4, () => a.int(2, 19) * 5); const k = a.int(0, 3);
      return lembar('vlookup', 'vlookup', [['Menu', 'Harga'], ...nama.map((x, i) => [x, v[i]])], `=VLOOKUP("${nama[k]}",A2:B5,2,FALSE)`, v, (h) => `Baris ${nama[k]} ketemu, lalu diambil isi kolom ke-2, yaitu ${h}.`)(a);
    },
    (a) => {
      const kode = `${a.satu(['KOPI', 'ROTI', 'SUSU'])}-${a.int(10, 98)}`; const f = a.satu(['LEFT', 'RIGHT', 'LEN']);
      const q = { LEFT: ['=LEFT(A2,4)', [kode.slice(-4), kode.slice(0, 3), kode], 'LEFT mengambil 4 huruf dari kiri'], RIGHT: ['=RIGHT(A2,2)', [kode.slice(0, 2), kode.slice(-3), kode], 'RIGHT mengambil 2 huruf dari kanan'], LEN: ['=LEN(A2)', [4, 6, 2, 8], 'LEN menghitung semua karakter, termasuk tanda hubung'] }[f];
      const soal = lembar('teks', 'fungsi-teks', [['Kode'], [kode]], q[0], q[1], (h) => `${q[2]}: ${h}.`)(a);
      return f === 'RIGHT' ? { ...soal, opsi: a.aduk([soal.jawab, ...q[1]]) } : soal;
    },
    (a) => {
      const r = a.int(2, 6); const rumus = `=B${r}*$E$1`; const jawab = global.XL.shiftFormula(rumus, 1, 0);
      return { jenis: 'mutlak', pel: 'excel/referensi-sel', ask: `Rumus di C${r} disalin ke C${r + 1}. Jadi apa?`, tampak: { rumus, sel: `C${r}` }, jawab, opsi: a.aduk([jawab, `=B${r + 1}*$E$2`, rumus, `=C${r}*$E$1`]), kenapa: `B${r} ikut turun jadi B${r + 1}. $E$1 dikunci tanda dolar, jadi tetap.` };
    },
    (a) => {
      const x = a.int(2, 9) * 10; const kode = ['#DIV/0!', '#N/A', '#NAME?', '#VALUE!'];
      const [rumus, baris, sebab] = a.satu([
        ['=B2/B3', [['Isi', 'Angka'], ['Omzet', x], ['Pembeli', 0]], 'Angka tidak bisa dibagi nol'],
        ['=VLOOKUP("Susu",A2:B3,2,FALSE)', [['Menu', 'Harga'], ['Kopi', x], ['Teh', x + 5]], '"Susu" tidak ada di daftar'],
        ['=SUMM(B2:B3)', [['Menu', 'Harga'], ['Kopi', x], ['Teh', x + 5]], 'Nama fungsinya salah ketik'],
        ['=A2*2', [['Menu', 'Harga'], ['Kopi', x]], 'Teks tidak bisa dikalikan'],
      ]);
      return lembar('galat', 'error-handling', baris, rumus, kode, (h) => `${sebab}, jadi muncul ${h}.`, 'Pesan apa yang muncul?')(a);
    },
  ];

  /* ---------- SQL ---------- */
  const KOTA = ['Bandung', 'Solo', 'Medan', 'Bogor', 'Batu', 'Padang'];
  /** Lima pesanan dari tiga kota; jumlah baris tiap kota 2, 2, 1. */
  function pesanan(a) {
    const [p, q, r] = a.aduk(KOTA); const kota = a.aduk([p, p, q, q, r]); const total = a.beda(5, () => a.int(2, 19) * 5);
    return { p, baris: kota.map((k, i) => [i + 1, k, total[i]]) };
  }
  const query = (a, jenis, pel, baris, sql, jawab, salah, kenapa, ask = 'Apa hasil query ini?') => ({
    jenis, pel: `sql/${pel}`, ask, tampak: { sql, tabel: 'pesanan', kolom: ['id', 'kota', 'total'], baris }, jawab: String(jawab),
    opsi: typeof jawab === 'number' ? pilihan(a, jawab, salah, jawab % 5 || jawab < 10 ? 1 : 5) : pilihan(a, jawab, salah), kenapa,
  });
  const jumlah = (xs) => xs.reduce((s, x) => s + x[2], 0);
  const SQL = [
    (a) => { const { p, baris } = pesanan(a); const n = baris.filter((b) => b[1] === p).length; return query(a, 'where', 'sql-101/where', baris, `SELECT *\nFROM pesanan\nWHERE kota = '${p}';`, n, [5, 5 - n, 1, 3], `Ada ${n} baris yang kotanya ${p}.`, 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); const b = [...baris].sort((x, y) => x[2] - y[2]); const batas = b[a.int(1, 3)][2]; const n = b.filter((x) => x[2] > batas).length; return query(a, 'lebih', 'sql-101/where', baris, `SELECT *\nFROM pesanan\nWHERE total > ${batas};`, n, [n + 1, 5 - n, 5], `Tanda > tidak mengikutkan ${batas} sendiri, jadi ${n} baris.`, 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); const n = a.int(1, 4); return query(a, 'limit', 'sql-101/urut', baris, `SELECT kota\nFROM pesanan\nLIMIT ${n};`, n, [1, 5, 5 - n, n + 1], `LIMIT ${n} memotong hasilnya jadi ${n} baris saja.`, 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); const f = a.satu(['MAX', 'MIN']); const v = baris.map((b) => b[2]); return query(a, 'max', 'sql-ringkas/agregat', baris, `SELECT ${f}(total)\nFROM pesanan;`, Math[f.toLowerCase()](...v), v, `${f} mengambil total ${f === 'MAX' ? 'terbesar' : 'terkecil'} dari semua baris.`); },
    (a) => { const { p, baris } = pesanan(a); const ada = baris.filter((b) => b[1] === p); const j = jumlah(ada); return query(a, 'sum', 'sql-ringkas/agregat', baris, `SELECT SUM(total)\nFROM pesanan\nWHERE kota = '${p}';`, j, [jumlah(baris), jumlah(baris) - j, ada.length], `Disaring dulu ke ${p}, baru dijumlahkan: ${ada.map((b) => b[2]).join(' + ')} = ${j}.`); },
    (a) => { const { baris } = pesanan(a); const naik = a.satu([true, false]); const b = [...baris].sort((x, y) => (naik ? x[2] - y[2] : y[2] - x[2])); return query(a, 'urut', 'sql-101/urut', baris, `SELECT id\nFROM pesanan\nORDER BY total${naik ? '' : ' DESC'}\nLIMIT 1;`, b[0][0], [b[4][0], b[1][0], 1, 5, 3], `Total diurutkan dari yang ${naik ? 'terkecil' : 'terbesar'} (${b[0][2]}), lalu diambil satu baris teratas: id ${b[0][0]}.`); },
    (a) => { const { baris } = pesanan(a); const k = a.int(1, 3); const b = baris.map((x) => [...x]); const ganti = a.aduk([0, 1, 2, 3, 4]).slice(0, k); ganti.forEach((i) => { b[i][2] = null; }); return query(a, 'null', 'sql-teks/null', b, 'SELECT COUNT(total)\nFROM pesanan;', 5 - k, [5, k, 0], `COUNT(total) melewati NULL. Dari 5 baris, ${k} kosong, jadi ${5 - k}.`); },
    (a) => { const { baris } = pesanan(a); return query(a, 'distinct', 'sql-101/unik', baris, 'SELECT DISTINCT kota\nFROM pesanan;', 3, [5, 2, 1, 4], 'Ada 3 kota yang berbeda. Kota yang sama hanya muncul sekali.', 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); return query(a, 'group', 'sql-ringkas/group-by', baris, 'SELECT kota, SUM(total)\nFROM pesanan\nGROUP BY kota;', 3, [5, 1, 2, 4], 'GROUP BY kota menghasilkan satu baris untuk tiap kota, dan ada 3 kota.', 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); return query(a, 'having', 'sql-ringkas/having', baris, 'SELECT kota, COUNT(*)\nFROM pesanan\nGROUP BY kota\nHAVING COUNT(*) > 1;', 2, [3, 5, 1, 4], 'Dari 3 kota, hanya 2 yang pesanannya lebih dari satu.', 'Berapa baris yang keluar?'); },
    (a) => { const { baris } = pesanan(a); const n = baris.filter((b) => b[1][0] === 'B').length; return query(a, 'like', 'sql-101/like', baris, "SELECT COUNT(*)\nFROM pesanan\nWHERE kota LIKE 'B%';", n, [5, 5 - n, n + 1, 1], `Ada ${n} baris yang nama kotanya diawali huruf B.`); },
    (a) => { const { baris } = pesanan(a); const v = baris.map((b) => b[2]).sort((x, y) => x - y); return query(a, 'between', 'sql-101/and-or', baris, `SELECT COUNT(*)\nFROM pesanan\nWHERE total BETWEEN ${v[1]} AND ${v[3]};`, 3, [1, 2, 5, 4], `BETWEEN mengikutkan kedua ujungnya: ${v[1]}, ${v[2]}, dan ${v[3]}.`); },
  ];

  /* ---------- Supply Chain ---------- */
  const kasus = (a, jenis, pel, fakta, ask, jawab, salah, kenapa, { langkah = 5, satuan = '', depan = '' } = {}) => {
    const tulis = (n) => `${depan}${ribu(n)}${satuan}`;
    return { jenis, pel: `scm/${pel}`, ask, tampak: { fakta }, jawab: tulis(jawab), opsi: pilihan(a, jawab, salah, langkah, tulis), kenapa };
  };
  const SCM = [
    (a) => { const d = a.int(2, 9) * 5; const n = a.int(3, 9); return kasus(a, 'cukup', 'scm-persediaan/rop', [['Stok', d * n, 'pcs'], ['Terjual', d, 'pcs per hari']], 'Stok ini cukup untuk berapa hari?', n, [n + 1, n - 1, n + 2], `${d * n} dibagi ${d} per hari = ${n} hari.`, { langkah: 1, satuan: ' hari' }); },
    (a) => { const kap = a.int(3, 9) * 10; const penuh = a.int(2, 5); const sisa = a.int(1, kap / 10 - 1) * 10; const m = kap * penuh + sisa; return kasus(a, 'truk', 'scm-distribusi/muatan', [['Barang', m, 'dus'], ['Isi satu truk', kap, 'dus']], 'Perlu berapa truk?', penuh + 1, [penuh, penuh + 2, penuh - 1], `${penuh} truk baru memuat ${kap * penuh} dus. Sisa ${sisa} dus perlu satu truk lagi.`, { langkah: 1, satuan: ' truk' }); },
    (a) => { const d = a.int(1, 6) * 10; const l = a.int(2, 5); const s = a.int(1, 5) * 10; const j = d * l + s; return kasus(a, 'rop', 'scm-persediaan/rop', [['Terjual', d, 'pcs per hari'], ['Barang datang', l, 'hari setelah pesan'], ['Stok pengaman', s, 'pcs']], 'Pesan lagi saat stok tinggal berapa?', j, [d * l, d * (l + 1) + s, d + s, j + 10], `${d} × ${l} hari = ${d * l}, ditambah stok pengaman ${s} jadi ${j}.`, { langkah: 10, satuan: ' pcs' }); },
    (a) => {
      const kap = a.beda(4, () => a.int(4, 15) * 5); const j = Math.min(...kap);
      return kasus(a, 'botol', 'scm-perencanaan/leher-botol', ['Potong', 'Jahit', 'Cek', 'Kemas'].map((t, i) => [t, kap[i], 'pcs per jam']), 'Paling banyak berapa pcs per jam?', j, kap, `Seluruh lini mengikuti tahap paling lambat, yaitu ${j} pcs per jam.`, { satuan: ' pcs' });
    },
    (a) => {
      const f = a.satu(['FEFO', 'FIFO']); const rak = ['Rak A', 'Rak B', 'Rak C', 'Rak D']; const masuk = a.beda(4, () => a.int(1, 28)); const habis = a.beda(4, () => a.int(1, 28));
      const pakai = f === 'FEFO' ? habis : masuk; const k = pakai.indexOf(Math.min(...pakai));
      return { jenis: 'fefo', pel: 'scm/scm-gudang/fifo-fefo', ask: `Pakai ${f}, mana yang keluar lebih dulu?`, tampak: { kolom: ['Lokasi', 'Masuk', 'Kedaluwarsa'], baris: rak.map((r, i) => [r, `${masuk[i]} Mar`, `${habis[i]} Jun`]) }, jawab: rak[k], opsi: rak, kenapa: f === 'FEFO' ? `FEFO memilih yang paling cepat kedaluwarsa: ${rak[k]}, ${habis[k]} Jun.` : `FIFO memilih yang paling dulu masuk: ${rak[k]}, ${masuk[k]} Mar.` };
    },
    (a) => { const m = a.satu([240, 360, 420, 480]); const t = a.satu([2, 3, 4, 5, 6]); return kasus(a, 'takt', 'scm-perencanaan/takt', [['Jam kerja', m, 'menit'], ['Permintaan', m / t, 'pcs']], 'Satu barang harus jadi tiap berapa menit?', t, [t + 1, t - 1, t * 2], `${m} menit dibagi ${m / t} pcs = ${t} menit.`, { langkah: 1, satuan: ' menit' }); },
    (a) => { const g = a.int(12, 30) * 10; const s = a.int(2, 6) * 10; const o = a.int(1, 5) * 10; const j = g - s - o; return kasus(a, 'mrp', 'scm-perencanaan/mrp', [['Kebutuhan', g, 'kg'], ['Stok di gudang', s, 'kg'], ['Sedang dikirim', o, 'kg']], 'Berapa yang masih harus dipesan?', j, [g - s, g - o, g, g + s - o], `${g} − ${s} − ${o} = ${j} kg.`, { langkah: 10, satuan: ' kg' }); },
    (a) => { const n = a.int(2, 9) * 10; const h = a.int(2, 9) * 1000; const o = a.int(1, 6) * 10000; const j = n * h + o; return kasus(a, 'biaya', 'scm-pembelian/biaya-total', [['Beli', n, 'pcs'], ['Harga', h, 'rupiah per pcs'], ['Ongkir', o, 'rupiah']], 'Berapa biaya totalnya?', j, [n * h, n * (h + o / n) - o * 2, j + 10000, j + o], `${n} × Rp${ribu(h)} = Rp${ribu(n * h)}, ditambah ongkir jadi Rp${ribu(j)}.`, { langkah: 10000, depan: 'Rp' }); },
    (a) => { const p = a.int(2, 9) * 50; const pct = a.satu([80, 85, 90, 95, 98]); return kasus(a, 'penuh', 'scm-kinerja/otif', [['Dipesan', p, 'pcs'], ['Terkirim', p * pct / 100, 'pcs']], 'Berapa persen yang terpenuhi?', pct, [pct - 5, 100 - pct, pct + 1, 100], `${p * pct / 100} dibagi ${p} = ${pct}%.`, { satuan: '%' }); },
    (a) => { const r = a.int(2, 8); const s = a.int(2, 9) * 5; return kasus(a, 'putar', 'scm-kinerja/perputaran', [['Terjual setahun', r * s, 'juta'], ['Rata-rata stok', s, 'juta']], 'Stok berputar berapa kali setahun?', r, [r + 1, r - 1, r * 2], `${r * s} dibagi ${s} = ${r} kali.`, { langkah: 1, satuan: ' kali' }); },
  ];

  const BANK = { excel: EXCEL, sql: SQL, scm: SCM };

  /** Soal ke-`ke` (mulai 0): awalnya dari jenis yang mudah, lalu semua jenis; jenis yang baru keluar dilewati. */
  function soal(mode, ke, lalu = [], a = pengacak(), semua = Object.keys(BANK)) {
    const p = mode === 'campur' ? semua[ke % semua.length] : mode;
    const n = mode === 'campur' ? Math.floor(ke / semua.length) : ke;
    const daftar = BANK[p].slice(0, 4 + n);
    for (let i = 0; i < 30; i++) { const q = a.satu(daftar)(a); if (!lalu.slice(-3).includes(p + q.jenis) || i === 29) return { ...q, p }; }
    return null;
  }

  /** Nilai satu jawaban benar: 10 dikali jumlah benar berturut-turut, paling banyak 5 kali. */
  const nilai = (runtun) => 10 * Math.min(5, runtun);

  /* ---------- Papan angka dari sel ---------- */
  const ANGKA = {
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
    3: '11111 00010 00100 00010 00001 10001 01110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  };
  function papan(el, teks) {
    const huruf = [...teks].map((c) => (ANGKA[c] || '00000 00000 00000 00000 00000 00000 00000').split(' '));
    const lebar = teks.length * 6 + 1; const titik = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < lebar; x++) { const h = huruf[Math.floor((x - 1) / 6)]; titik.push(!!(h && y && y < 8 && h[y - 1][(x - 1) % 6] === '1')); }
    if (el.children.length !== titik.length) { el.style.setProperty('--n', lebar); el.innerHTML = titik.map((_, i) => `<i style="--x:${i % lebar};--y:${Math.floor(i / lebar)}"></i>`).join(''); }
    titik.forEach((on, i) => el.children[i].classList.toggle('on', on));
  }

  /* ---------- Halaman ---------- */
  function view(main, { esc, ARROW, scm, onLeave, diam, awal }) {
    const jalur = [['campur', 'Campur', 'sela'], ['excel', 'Excel', 'sela'], ['sql', 'SQL', 'seqi'], ...(scm ? [['scm', 'Supply Chain', 'kardi']] : [])];
    const semua = jalur.slice(1).map((j) => j[0]); const nama = Object.fromEntries(jalur);
    let mode = nama[awal] ? awal : 'campur';
    let rekor = {}; try { rekor = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { rekor = {}; }
    const maskot = (pose) => (global.Mascot ? global.Mascot.svg(pose, { who: jalur.find((j) => j[0] === mode)[2] }) : '');
    let jam = 0; let nanti = 0; let main1 = null;
    const henti = () => { clearInterval(jam); clearTimeout(nanti); main1 = null; };
    const tombol = (e) => {
      if (!main1 || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const b = main1.opsi[Number(e.key) - 1];
      if (b && /^[1-4]$/.test(e.key)) { e.preventDefault(); b.click(); }
    };
    // Waktu berhenti selama tab tidak dilihat.
    const tab = () => { if (main1) main1.tidur = document.hidden; };
    document.addEventListener('keydown', tombol); document.addEventListener('visibilitychange', tab);
    onLeave(() => { henti(); document.removeEventListener('keydown', tombol); document.removeEventListener('visibilitychange', tab); });

    main.innerHTML = '<div class="container kl-w"><section class="kl"></section></div>';
    const kl = main.querySelector('.kl');
    const ganti = (html, kelas) => { kl.className = `kl ${kelas}${kl.classList.contains('has-medan') ? ' has-medan' : ''}`; kl.dataset.p = mode; [...kl.children].forEach((c) => { if (!c.classList.contains('fx-medan')) c.remove(); }); kl.insertAdjacentHTML('beforeend', html); };

    function pembuka() {
      henti();
      ganti(`
        <div class="kl-t">
          <h1 tabindex="-1">Kilat 60 detik</h1>
          <p class="kl-l">Soal pendek dengan empat pilihan. Makin banyak benar berturut-turut, makin besar nilainya, sampai lima kali lipat.</p>
          <fieldset class="kl-j"><legend>Pilih jalur</legend>${jalur.map(([id, t]) => `<label><input type="radio" name="kl-j" value="${id}"${id === mode ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
          <p class="kl-go"><button class="btn btn-lg" type="button" data-mulai>Mulai ${ARROW}</button><span class="kl-r" aria-live="polite"></span></p>
        </div>
        <div class="kl-v" aria-hidden="true"><span class="kl-m"></span><div class="kl-p"></div></div>`, 'is-buka');
      const tulis = () => {
        kl.dataset.p = mode;
        kl.querySelector('.kl-r').textContent = rekor[mode] ? `Skor terbaikmu ${ribu(rekor[mode])}` : 'Belum ada skor di jalur ini';
        kl.querySelector('.kl-m').innerHTML = maskot('wave');
      };
      tulis(); papan(kl.querySelector('.kl-p'), '60');
      kl.querySelectorAll('[name="kl-j"]').forEach((r) => r.addEventListener('change', () => { mode = r.value; tulis(); }));
      kl.querySelector('[data-mulai]').addEventListener('click', hitungMundur);
    }

    function hitungMundur() {
      ganti('<h1 class="visually-hidden" tabindex="-1">Kilat 60 detik</h1><div class="kl-321" aria-hidden="true"><div class="kl-p"></div></div>', 'is-siap');
      if (diam()) { mulai(); return; }
      const p = kl.querySelector('.kl-p'); let n = 3;
      const turun = () => { if (!n) { mulai(); return; } papan(p, String(n)); p.animate({ scale: ['.82', '1'], opacity: [0, 1] }, { duration: 320, easing: 'cubic-bezier(.16, 1, .3, 1)' }); n -= 1; nanti = setTimeout(turun, 620); };
      turun();
    }

    const angka = (baris, i) => baris.some((b) => typeof b[i] === 'number');
    const tabel = (kepala, baris, huruf) => `<table>${huruf ? `<thead><tr><th></th>${kepala.map((_, i) => `<th>${'ABC'[i]}</th>`).join('')}</tr></thead>` : `<thead><tr>${kepala.map((k, i) => `<th${angka(baris, i) ? ' class="n"' : ''}>${esc(k)}</th>`).join('')}</tr></thead>`}<tbody>${(huruf ? [kepala, ...baris] : baris).map((b, i) => `<tr>${huruf ? `<th>${i + 1}</th>` : ''}${b.map((s, j) => `<td class="${typeof s === 'number' || (huruf && !i && angka(baris, j)) ? 'n' : ''}${huruf && !i ? ' h' : ''}${s === null ? ' is-null' : ''}">${s === null ? 'NULL' : esc(String(s))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const gambar = (t) => {
      if (t.fakta) return `<dl class="kl-f">${t.fakta.map(([l, n, s]) => `<div><dt>${esc(l)}</dt><dd><b>${ribu(n)}</b> ${esc(s)}</dd></div>`).join('')}</dl>`;
      if (t.sql) return `<pre class="kl-q">${esc(t.sql).replace(/\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|DESC|LIMIT|DISTINCT|LIKE|BETWEEN|AND)\b/g, '<b>$1</b>')}</pre>${tabel(t.kolom, t.baris)}`;
      if (t.rumus) return `<p class="kl-x"><i>${t.sel || 'fx'}</i><code>${esc(t.rumus)}</code></p>${t.baris ? tabel(t.baris[0], t.baris.slice(1), true) : ''}`;
      return tabel(t.kolom, t.baris);
    };

    function mulai() {
      ganti(`
        <h1 class="visually-hidden" tabindex="-1">Kilat 60 detik, jalur ${nama[mode]}</h1>
        <div class="kl-a"><div class="kl-p" aria-hidden="true"></div><p class="visually-hidden" role="timer"></p>
          <dl class="kl-s"><div><dt>Skor</dt><dd data-skor>0</dd></div><div class="kl-k"><dt>Kali</dt><dd><span data-kali>1</span>×</dd></div></dl>
          <button class="kl-stop" type="button">Berhenti</button></div>
        <div class="kl-b"><div class="kl-c"></div><h2 class="kl-h" aria-live="polite"></h2>
          <div class="kl-o">${[1, 2, 3, 4].map((n) => `<button type="button"><kbd aria-hidden="true">${n}</kbd><span></span></button>`).join('')}</div>
          <p class="kl-y" role="status"></p></div>`, 'is-main');
      const g = { sisa: LAMA * 1000, skor: 0, runtun: 0, panjang: 0, riwayat: [], lalu: [], opsi: [...kl.querySelectorAll('.kl-o button')], tidur: document.hidden, tahan: false };
      main1 = g;
      const el = (s) => kl.querySelector(s); const p = el('.kl-p'); const timer = el('[role="timer"]'); const a = pengacak();
      let detik = -1; let akhir = performance.now();
      const tulisJam = () => { const d = Math.ceil(g.sisa / 1000); if (d === detik) return; detik = d; papan(p, String(d).padStart(2, '0')); timer.textContent = `Sisa ${d} detik`; kl.classList.toggle('is-akhir', d <= 10); };
      const berikut = () => {
        const q = soal(mode, g.riwayat.length, g.lalu, a, semua); g.q = q; g.lalu.push(q.p + q.jenis); g.tahan = false;
        kl.dataset.q = q.p; el('.kl-c').innerHTML = gambar(q.tampak); el('.kl-h').textContent = q.ask; el('.kl-y').textContent = '';
        g.opsi.forEach((b, i) => { b.className = ''; b.removeAttribute('aria-disabled'); b.lastElementChild.textContent = q.opsi[i]; });
        if (!diam()) el('.kl-c').animate({ opacity: [0, 1], translate: ['0 14px', '0 0'] }, { duration: 260, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      };
      const jawab = (b) => {
        if (g.tahan || main1 !== g) return;
        const pilih = b.lastElementChild.textContent; const benar = pilih === g.q.jawab; g.tahan = true;
        g.riwayat.push({ q: g.q, benar, pilih });
        g.opsi.forEach((x) => { x.setAttribute('aria-disabled', 'true'); if (x.lastElementChild.textContent === g.q.jawab) x.classList.add('is-ya'); });
        if (benar) {
          g.runtun += 1; g.panjang = Math.max(g.panjang, g.runtun); const n = nilai(g.runtun); g.skor += n;
          el('.kl-y').textContent = `Benar, +${n}`;
          if (global.SelarasEfek) global.SelarasEfek.pesta(b, 8 + Math.min(5, g.runtun) * 5);
          bunyi('benar');
        } else {
          g.runtun = 0; bunyi('salah'); b.classList.add('is-no'); el('.kl-y').textContent = g.q.kenapa; el('.kl-y').scrollIntoView({ block: 'nearest' });
          if (!diam()) b.animate({ translate: ['0', '-7px', '6px', '-4px', '0'] }, { duration: 300 });
        }
        el('[data-skor]').textContent = ribu(g.skor); el('[data-kali]').textContent = Math.min(5, g.runtun + 1); kl.style.setProperty('--panas', Math.min(5, g.runtun));
        if (benar && !diam()) el('[data-skor]').animate({ scale: ['1.28', '1'] }, { duration: 320, easing: 'cubic-bezier(.16, 1, .3, 1)' });
        // Waktu ikut berhenti saat salah, supaya penjelasannya sempat dibaca.
        nanti = setTimeout(berikut, benar ? 420 : 2200);
      };
      g.opsi.forEach((b) => b.addEventListener('click', () => jawab(b)));
      el('.kl-stop').addEventListener('click', () => (g.riwayat.length ? selesai(g) : pembuka()));
      tulisJam(); berikut(); el('h1').focus({ preventScroll: true });
      if (kl.getBoundingClientRect().top < 0) global.scrollTo(0, 0);
      jam = setInterval(() => {
        const kini = performance.now(); const jalan = kini - akhir; akhir = kini;
        if (g.tidur || (g.tahan && g.runtun === 0)) return;
        g.sisa = Math.max(0, g.sisa - jalan); tulisJam();
        if (!g.sisa) selesai(g);
      }, 100);
    }

    function selesai(g) {
      henti(); kl.style.removeProperty('--panas'); delete kl.dataset.q;
      const benar = g.riwayat.filter((r) => r.benar).length; const salah = g.riwayat.filter((r) => !r.benar);
      const pertama = !rekor[mode]; const baru = g.skor > (rekor[mode] || 0);
      if (baru) { rekor[mode] = g.skor; try { localStorage.setItem(KEY, JSON.stringify(rekor)); } catch (e) { /* abaikan */ } }
      const judul = (pel) => {
        const [p, c, id] = pel.split('/');
        if (p === 'excel') return [`#/pelajaran/${c}`, global.CURRICULUM.lessons.find((l) => l.id === c).title];
        return [`#/${p}/belajar/${c}/${id}`, global.SELARAS_TRACKS[p].courses.find((x) => x.id === c).chapters.flatMap((h) => h.lessons).find((l) => l.id === id).title];
      };
      const teksSoal = (t) => t.rumus || (t.sql ? t.sql.replace(/\n/g, ' ') : t.fakta ? t.fakta.map(([l, n, s]) => `${l} ${ribu(n)} ${s}`).join(', ') : '');
      ganti(`
        <div class="kl-t">
          <h1 tabindex="-1">${baru ? (pertama ? 'Skor pertamamu' : 'Skor terbaik baru') : g.skor ? 'Ronde selesai' : 'Belum dapat poin'}</h1>
          <p class="kl-l">${ribu(g.skor)} poin di jalur ${nama[mode]}. ${baru ? (pertama ? 'Coba kalahkan di ronde berikutnya.' : 'Belum pernah setinggi ini di perangkat ini.') : rekor[mode] ? `Skor terbaikmu masih ${ribu(rekor[mode])}.` : 'Coba sekali lagi, soalnya selalu berganti.'}</p>
          <dl class="kl-n"><div><dt>Benar</dt><dd>${benar}</dd></div><div><dt>Salah</dt><dd>${salah.length}</dd></div><div><dt>Benar berturut-turut</dt><dd>${g.panjang}</dd></div></dl>
          <p class="kl-go"><button class="btn btn-lg" type="button" data-lagi>Main lagi ${ARROW}</button><button class="btn btn-lg kl-b2" type="button" data-bagi>Bagikan skor</button><button class="kl-stop" type="button" data-ganti>Ganti jalur</button></p>
          <p class="kl-y" role="status"></p>
        </div>
        <div class="kl-v" aria-hidden="true"><span class="kl-m">${maskot(benar >= salah.length && g.skor ? 'cheer' : 'think')}</span><div class="kl-p"></div>
          <p class="kl-w2">${g.riwayat.map((r) => `<i class="${r.benar ? 'on' : ''}"></i>`).join('')}</p></div>`, 'is-usai');
      let sisa = main.querySelector('.kl-u'); if (sisa) sisa.remove();
      if (salah.length) {
        main.querySelector('.kl-w').insertAdjacentHTML('beforeend', `<section class="kl-u" aria-labelledby="kl-u-h"><h2 class="h2" id="kl-u-h">Yang tadi keliru</h2><ul>${salah.slice(0, 12).map(({ q, pilih }) => {
          const [href, t] = judul(q.pel); const isi = teksSoal(q.tampak);
          return `<li data-p="${q.p}"><p class="kl-ut">${isi ? `<code>${esc(isi)}</code>` : ''}<span>${esc(q.ask)}</span></p><p class="kl-uj"><span>Kamu pilih <s>${esc(pilih)}</s></span><strong>${esc(q.jawab)}</strong></p><p class="kl-uk">${esc(q.kenapa)} <a href="${href}">Pelajari di ${esc(t)}</a></p></li>`;
        }).join('')}</ul></section>`);
      }
      const p = kl.querySelector('.kl-p'); const lebar = Math.max(2, String(g.skor).length); const tulis = (n) => papan(p, String(n).padStart(lebar, ' '));
      if (diam() || !g.skor) tulis(g.skor);
      else {
        const t0 = performance.now(); const naik = () => { const u = Math.min(1, (performance.now() - t0) / 1100); if (!p.isConnected) return; tulis(Math.round(g.skor * (1 - (1 - u) ** 4))); if (u < 1) requestAnimationFrame(naik); };
        tulis(0); requestAnimationFrame(naik);
        if (baru) bunyi('selesai');
        if (baru && global.SelarasEfek) nanti = setTimeout(() => global.SelarasEfek.pesta(p, 90), 700);
      }
      const bersih = () => { sisa = main.querySelector('.kl-u'); if (sisa) sisa.remove(); global.scrollTo(0, 0); };
      kl.querySelector('[data-lagi]').addEventListener('click', () => { bersih(); hitungMundur(); });
      kl.querySelector('[data-ganti]').addEventListener('click', () => { bersih(); pembuka(); kl.querySelector('h1').focus({ preventScroll: true }); });
      kl.querySelector('[data-bagi]').addEventListener('click', () => {
        const teks = `Kilat 60 detik di Selaras (${nama[mode]}): ${ribu(g.skor)} poin, ${benar} benar.\n${g.riwayat.map((r) => (r.benar ? '🟩' : '🟥')).join('')}\n${location.origin}/#/kilat/${mode}`;
        const kabar = (t) => { const y = kl.querySelector('.kl-y'); if (y) y.textContent = t; };
        if (matchMedia('(pointer: coarse)').matches && navigator.share) { navigator.share({ text: teks }).catch(() => {}); return; }
        Promise.resolve().then(() => navigator.clipboard.writeText(teks)).then(() => kabar('Teks skor tersalin. Tinggal tempel di chat atau story.'), () => kabar('Browser tidak mengizinkan menyalin.'));
      });
      kl.querySelector('h1').focus({ preventScroll: true });
    }

    pembuka();
    return 'Kilat 60 detik';
  }

  global.SelarasKilat = { view, soal, pengacak, nilai, BANK };
})(window);
