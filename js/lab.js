/*
 * Lab Data: satu titik mewakili satu baris tabel, lalu titik-titik itu menyusun diri jadi grafik.
 * Rumus Excel dan query SQL untuk angka yang sama ditulis di bawahnya, dan dicocokkan tests/alat.test.js.
 * Tabel yang ditempel pengguna hanya hidup di memori halaman ini: tidak dikirim dan tidak disimpan.
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  // Tiga warna ini lolos uji buta warna untuk semua pasangan di latar gelap panggung. Warna keempat tidak, jadi sisanya abu-abu.
  const WARNA = ['#338ced', '#e76624', '#00a888', '#7c8c85'];
  const LAIN = '\u0000lain'; const KOSONG = '\u0000kosong';
  const MAKS_BARIS = 2000; // shortcut: satu titik per baris di canvas 2D, pindah ke WebGL kalau perlu lebih banyak.
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const AKSI = [['hitung', 'Hitung'], ['jumlah', 'Jumlah'], ['rata', 'Rata-rata'], ['sebar', 'Sebaran'], ['hubung', 'Hubungan']];

  /** Kolom yang paling enak dilihat lebih dulu di tiap dataset. `jml`: kolom yang masuk akal dijumlahkan. */
  const AWAL = {
    'penjualan-kopi': { g: 'Cabang', w: 'Kategori', m: 'Qty', r: 'Qty', s: 'Jam', x: 'Harga Satuan', y: 'Qty', jml: ['Qty'] },
    'data-karyawan': { g: 'Departemen', w: 'Status Kerja', m: 'Lembur', r: 'Gaji Pokok', s: 'Gaji Pokok', x: 'Lembur', y: 'Gaji Pokok', jml: ['Gaji Pokok', 'Cuti Terpakai', 'Lembur'] },
    'nilai-siswa': { g: 'Kelas', w: 'Jurusan', r: 'Matematika', s: 'Matematika', x: 'Matematika', y: 'B. Inggris', jml: [] },
    'stok-gudang': { g: 'Kategori', w: 'Gudang', m: 'Keluar', r: 'Lead Time', s: 'Lead Time', x: 'Harga Beli', y: 'Harga Jual', jml: ['Stok Awal', 'Masuk', 'Keluar'] },
    'arus-kas': { g: 'Tanggal', w: 'Jenis', m: 'Nominal', r: 'Nominal', s: 'Nominal', jml: ['Nominal'] },
    'pesanan-online': { g: 'Provinsi', w: 'Status', m: 'Qty', r: 'Rating', s: 'Ongkir', x: 'Harga Satuan', y: 'Ongkir', jml: ['Qty', 'Ongkir', 'Voucher'] },
    'kunjungan-klinik': { g: 'Poli', w: 'Penjamin', m: 'Biaya', r: 'Waktu Tunggu', s: 'Umur', x: 'Lama Periksa', y: 'Biaya', jml: ['Biaya', 'Lama Periksa'] },
    'produksi-pabrik': { g: 'Line', w: 'Shift', m: 'Cacat', r: 'Downtime', s: 'Hasil', x: 'Target', y: 'Hasil', jml: ['Target', 'Hasil', 'Cacat', 'Downtime', 'Bahan Baku', 'Energi'] },
    'harga-pangan': { g: 'Kelompok', w: 'Kelompok', r: 'Jakarta', s: 'Jakarta', x: 'Jakarta', y: 'Makassar', jml: [] },
    'kampanye-iklan': { g: 'Kanal', w: 'Audiens', m: 'Pendapatan', r: 'Klik', s: 'Klik', x: 'Biaya', y: 'Pendapatan', jml: ['Anggaran', 'Biaya', 'Impresi', 'Klik', 'Add to Cart', 'Konversi', 'Pendapatan'] },
  };

  const num = (x, d = 0) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: d });
  /** Angka pendek untuk grafik: 12.500.000 jadi 12,5 jt. */
  function singkat(v) {
    const a = Math.abs(v); const [b, s] = a >= 1e9 ? [1e9, ' M'] : a >= 1e6 ? [1e6, ' jt'] : a >= 1e4 ? [1e3, ' rb'] : [1, ''];
    return num(v / b, a / b < 100 ? 1 : 0) + s;
  }
  const tulis = (tipe, v, pendek) => (tipe === 'persen' ? `${num(v * 100, 1)}%` : (tipe === 'rupiah' ? 'Rp' : '') + (pendek ? singkat(v) : num(v, tipe === 'rupiah' ? 0 : 2)));
  const huruf = (i) => (i > 25 ? huruf(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
  const rapi = (x) => Number(x.toPrecision(12)); // membuang sisa pembulatan biner

  /* ---------- Membaca tabel ---------- */

  /** Teks dari Excel, Sheets, atau CSV menjadi baris-baris sel. Tanda kutip boleh berisi pemisah dan baris baru. */
  function pecah(teks) {
    const t = teks.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); const kepala = t.split('\n', 1)[0];
    const sep = kepala.includes('\t') ? '\t' : (kepala.split(';').length > kepala.split(',').length ? ';' : ',');
    const out = [[]]; let sel = ''; let kutip = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (kutip) { if (c !== '"') sel += c; else if (t[i + 1] === '"') { sel += c; i++; } else kutip = false; } else if (c === '"' && !sel) kutip = true;
      else if (c === sep || c === '\n') { out[out.length - 1].push(sel.trim()); sel = ''; if (c === '\n') out.push([]); } else sel += c;
    }
    out[out.length - 1].push(sel.trim());
    return out.filter((r) => r.some(Boolean));
  }

  const TGL = [[/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/, [1, 2, 3]], [/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/, [3, 2, 1]]];
  function bacaTanggal(s) {
    for (const [re, [y, m, d]] of TGL) {
      const k = s.replace(/[ T]\d{1,2}[:.]\d{2}.*$/, '').match(re);
      if (k && k[m] >= 1 && k[m] <= 12 && k[d] >= 1 && k[d] <= 31) return `${k[y]}-${k[m].padStart(2, '0')}-${k[d].padStart(2, '0')}`;
    }
    return null;
  }
  /** Angka gaya Indonesia (1.250.000,5) maupun Inggris (1,250,000.5). `titik`: titik di kolom ini tanda desimal. */
  function bacaAngka(s, titik) {
    let t = s.replace(/^\(?-?\s*(rp|idr|\$)\.?/i, (k) => (/[-(]/.test(k) ? '-' : '')).replace(/[\s%)]/g, '');
    const a = t.lastIndexOf('.'); const b = t.lastIndexOf(',');
    if (a > -1 && b > -1) t = a > b ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.');
    else if (b > -1) t = titik ? t.replace(/,/g, '') : /^-?[1-9]\d{0,2}(,\d{3}){2,}$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    else if (a > -1 && !titik && /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^-?\d*\.?\d+$/.test(t) ? Number(t) : null;
  }

  /** Tabel tempelan menjadi bentuk yang sama dengan dataset bawaan. Melempar pesan yang bisa dibaca pengguna. */
  function dariTeks(teks, judul = 'Tabelmu') {
    const semua = pecah(teks); const lebar = Math.max(0, ...semua.slice(0, 50).map((r) => r.length));
    const gagal = () => { throw new Error('Tabelnya belum terbaca. Salin minimal 2 kolom dan 3 baris data, termasuk judul kolomnya.'); };
    if (semua.length < 3 || lebar < 2) gagal();
    const angkaDi = (r) => r.filter((c) => c && (bacaAngka(c) !== null || bacaTanggal(c))).length;
    const tanpaJudul = angkaDi(semua[0]) > 0 && angkaDi(semua[0]) >= angkaDi(semua[1]);
    const kepala = tanpaJudul ? [] : semua[0]; const isi = (tanpaJudul ? semua : semua.slice(1)).slice(0, MAKS_BARIS);
    if (isi.length < 3) gagal();
    const columns = Array.from({ length: Math.min(lebar, 40) }, (_, j) => {
      const sel = isi.map((r) => r[j] || ''); const ada = sel.filter(Boolean); const cukup = (n) => ada.length && n >= ada.length * 0.8;
      const titik = ada.some((c) => /^\D*\d+\.(\d{1,2}|\d{4,})\D*$/.test(c));
      let type = 'teks'; let nilai = sel;
      if (cukup(ada.filter(bacaTanggal).length)) { type = 'tanggal'; nilai = sel.map((c) => bacaTanggal(c) || ''); } else if (cukup(ada.filter((c) => bacaAngka(c, titik) !== null).length) && !ada.every((c) => /^0\d/.test(c))) {
        type = ada.some((c) => /^\(?-?\s*rp/i.test(c)) ? 'rupiah' : ada.every((c) => c.endsWith('%')) ? 'persen' : 'angka';
        nilai = sel.map((c) => { const v = c ? bacaAngka(c, titik) : null; return v === null ? '' : type === 'persen' ? rapi(v / 100) : v; });
      }
      return { name: kepala[j] || `Kolom ${huruf(j)}`, type, nilai };
    });
    return { id: 'tabelku', title: judul, tanpaJudul, dipotong: semua.length - (tanpaJudul ? 0 : 1) - isi.length, columns, rows: isi.map((_, i) => columns.map((c) => c.nilai[i])) };
  }

  function satuanTanggal(beda) {
    const s = [...beda]; const cacah = (n) => new Set(s.map((t) => t.slice(0, n))).size;
    if (cacah(7) >= 2 && cacah(7) <= 12) return 7;
    if (cacah(4) >= 2 && cacah(4) <= 12) return 4;
    return cacah(10) >= 2 && cacah(10) <= 14 ? 10 : 0;
  }

  function siapkan(d) {
    const n = d.rows.length; const mulai = d.tanpaJudul ? 1 : 2; const pakai = AWAL[d.id];
    const kolom = d.columns.map((c, j) => {
      const isi = d.rows.map((r) => (r[j] === '' || r[j] === undefined ? null : r[j])); const beda = new Set(isi.filter((v) => v !== null));
      const angka = !['teks', 'tanggal'].includes(c.type) && beda.size > 1; const tgl = c.type === 'tanggal' ? satuanTanggal(beda) : 0;
      return {
        j, nama: c.name, tipe: c.type, isi, angka, tgl, beda: beda.size, huruf: huruf(j), rng: `${huruf(j)}${mulai}:${huruf(j)}${mulai + n - 1}`,
        grup: c.type === 'teks' ? beda.size > 1 && beda.size <= Math.max(12, Math.min(60, n / 4)) : c.type === 'tanggal' ? tgl > 0 : c.type === 'angka' && beda.size > 1 && beda.size <= 12,
        jumlah: angka && c.type !== 'persen' && (!pakai || pakai.jml.includes(c.name)),
      };
    });
    return { id: d.id, judul: d.title, n, mulai, kolom, tabel: d.id.replace(/-/g, '_'), grup: kolom.filter((k) => k.grup), angka: kolom.filter((k) => k.angka), jumlah: kolom.filter((k) => k.jumlah) };
  }

  /** Pilihan pertama untuk satu tabel. */
  function awal(D) {
    const p = AWAL[D.id] || {}; const cari = (nama, xs, i = 0) => (xs.find((k) => k.nama === nama) || xs[i] || xs[0] || { j: -1 }).j;
    const warna = [...D.grup].sort((a, b) => Math.abs(a.beda - 3) - Math.abs(b.beda - 3))[0];
    const S = { aksi: 'hitung', g: cari(p.g, D.grup), w: p.w ? cari(p.w, D.grup) : warna ? warna.j : -1, m: cari(p.m, D.jumlah), r: cari(p.r, D.angka), s: cari(p.s, D.angka), x: cari(p.x, D.angka), y: cari(p.y, D.angka, 1) };
    if (!bisa(D, 'hitung')) S.aksi = 'sebar';
    return S;
  }
  const bisa = (D, aksi) => ({ hitung: D.grup.length > 0, jumlah: D.grup.length > 0 && D.jumlah.length > 0, rata: D.grup.length > 0 && D.angka.length > 0, sebar: D.angka.length > 0, hubung: D.angka.length > 1 }[aksi]);

  /* ---------- Menghitung ---------- */

  function kelompok(k) {
    const kunci = (v) => (v === null ? KOSONG : k.tgl ? v.slice(0, k.tgl) : v); const cacah = new Map();
    k.isi.forEach((v) => cacah.set(kunci(v), (cacah.get(kunci(v)) || 0) + 1));
    const urut = k.tipe !== 'teks'; let keys = [...cacah.keys()];
    keys.sort(urut ? (a, b) => (a === KOSONG) - (b === KOSONG) || (a < b ? -1 : 1) : (a, b) => cacah.get(b) - cacah.get(a));
    if (!urut && keys.length > 12) keys = [...keys.slice(0, 9), LAIN];
    const no = new Map(keys.map((x, i) => [x, i]));
    const label = (x) => {
      if (x === LAIN) return 'Lainnya'; if (x === KOSONG) return '(kosong)';
      if (!k.tgl) return String(x);
      const [y, m, d] = x.split('-'); return [d && Number(d), m && BULAN[m - 1], y].filter(Boolean).join(' ');
    };
    return { keys, urut, label: keys.map(label), idx: k.isi.map((v) => (no.has(kunci(v)) ? no.get(kunci(v)) : no.get(LAIN))), cacah };
  }

  /** Tiga nilai terbanyak mendapat warna; sisanya satu abu-abu. Dihitung dari seluruh data, jadi warnanya tidak berganti-ganti. */
  function warnai(D, j) {
    if (j < 0) return { idx: new Array(D.n).fill(0), nama: [] };
    const g = kelompok(D.kolom[j]); const urutan = g.keys.map((x, i) => [i, x === LAIN || x === KOSONG ? -1 : g.idx.filter((y) => y === i).length]).sort((a, b) => b[1] - a[1]).map(([i]) => i);
    const ke = []; urutan.forEach((i, r) => { ke[i] = Math.min(r, 3); });
    return { idx: g.idx.map((i) => ke[i]), nama: [...urutan.slice(0, 3).map((i) => g.label[i]), ...(urutan.length > 3 ? [urutan.length === 4 ? g.label[urutan[3]] : 'Lainnya'] : [])] };
  }

  const kutip = (s) => `"${String(s).replace(/[~*?]/g, '~$&').replace(/"/g, '""')}"`;
  /** Syarat untuk COUNTIFS dan kawan-kawannya: daftar "rentang,kriteria". */
  function syarat(k, key) {
    if (key === LAIN || key === KOSONG) return null;
    if (!k.tgl) return [`${k.rng},${k.tipe === 'teks' ? kutip(key) : key}`];
    const [y, m, d] = key.split('-').map(Number);
    if (d) return [`${k.rng},DATE(${y},${m},${d})`];
    const akhir = m ? (m === 12 ? `${y + 1},1,1` : `${y},${m + 1},1`) : `${y + 1},1,1`;
    return [`${k.rng},">="&DATE(${y},${m || 1},1)`, `${k.rng},"<"&DATE(${akhir})`];
  }
  const sqlNama = (s) => (/^[A-Za-z_]\w*$/.test(s) ? s : `"${s.replace(/"/g, '""')}"`);
  const sqlGrup = (k) => (k.tgl === 7 ? `strftime('%Y-%m', ${sqlNama(k.nama)})` : k.tgl === 4 ? `strftime('%Y', ${sqlNama(k.nama)})` : sqlNama(k.nama));

  const LANGKAH = [1, 2, 2.5, 5, 10];
  function langkah(rentang, maks, bulat) {
    let p = 10 ** Math.floor(Math.log10(rentang / maks || 1));
    for (;; p *= 10) for (const k of LANGKAH) { const s = rapi(k * p); if (rentang / s <= maks && !(bulat && s % 1)) return s; }
  }
  const kuantil = (xs, q) => { const i = (xs.length - 1) * q; const a = Math.floor(i); return xs[a] + (xs[Math.min(a + 1, xs.length - 1)] - xs[a]) * (i - a); };

  /**
   * Semua angka untuk satu pilihan: grup (dengan nomor barisnya), kalimat temuan, isi tabel, rumus Excel, dan query SQL.
   * Baris yang kolomnya kosong tidak ikut, persis seperti AVERAGEIF dan CORREL.
   */
  function hasil(D, S) {
    const K = (j) => D.kolom[j]; const dari = `\nFROM ${D.tabel}`;
    if (S.aksi === 'hubung') {
      const x = K(S.x); const y = K(S.y); const baris = []; for (let b = 0; b < D.n; b++) if (x.isi[b] !== null && y.isi[b] !== null) baris.push(b);
      const n = baris.length; const rata = (k) => baris.reduce((a, b) => a + k.isi[b], 0) / n; const mx = rata(x); const my = rata(y);
      let sxy = 0; let sxx = 0; let syy = 0; for (const b of baris) { const dx = x.isi[b] - mx; const dy = y.isi[b] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
      const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; const a = Math.abs(r); const kuat = a < 0.5 ? 'lemah' : a < 0.8 ? 'cukup kuat' : 'kuat';
      return {
        aksi: S.aksi, x, y, r, n, lewat: D.n - n, grup: [{ label: 'Semua baris', baris, nilai: r }], garis: a >= 0.3 ? [sxy / sxx, my - (sxy / sxx) * mx] : null,
        kalimat: a < 0.2 ? `Hampir tidak ada hubungan lurus antara ${x.nama} dan ${y.nama}.` : `Makin besar ${x.nama}, ${y.nama} cenderung makin ${r > 0 ? 'besar' : 'kecil'}. Hubungannya ${kuat}.`,
        kepala: ['Ukuran', 'Nilai'], tabel: [['Korelasi (r)', num(r, 2)], ['Baris yang dipakai', num(n)], [`Rata-rata ${x.nama}`, tulis(x.tipe, mx)], [`Rata-rata ${y.nama}`, tulis(y.tipe, my)]],
        fungsi: 'CORREL', rumus: () => `=CORREL(${x.rng},${y.rng})`, sql: `SELECT ${sqlNama(x.nama)}, ${sqlNama(y.nama)}${dari}\nWHERE ${sqlNama(x.nama)} IS NOT NULL\n  AND ${sqlNama(y.nama)} IS NOT NULL;`,
      };
    }
    if (S.aksi === 'sebar') {
      const k = K(S.s); const per = k.tipe === 'persen' ? 100 : 1; const v = k.isi.map((z) => (z === null ? null : per > 1 ? rapi(z * per) : z)); const urut = v.filter((z) => z !== null).sort((a, b) => a - b);
      const bulat = urut.every((z) => z % 1 === 0); const min = urut[0]; const max = urut[urut.length - 1];
      const st = langkah(max - min || 1, 14, bulat); const k0 = Math.floor(min / st); const banyak = Math.floor(max / st) - k0 + 1;
      const satu = bulat && st === 1; const teks = (z) => tulis(k.tipe, z / per, k.tipe !== 'persen' && Math.abs(max) >= 1e4);
      const grup = Array.from({ length: banyak }, (_, i) => { const lo = rapi((k0 + i) * st); const hi = rapi((k0 + i + 1) * st); return { i, lo, hi, label: satu ? teks(lo) : `${teks(lo)} sampai ${teks(hi)}`, baris: [], nilai: 0 }; });
      v.forEach((z, b) => { if (z === null) return; const g = grup[Math.floor(z / st) - k0]; g.baris.push(b); g.nilai++; });
      const q = (p) => kuantil(urut, p); const lit = (z) => `${z}${per > 1 ? '%' : ''}`; const nama = sqlNama(k.nama);
      const bagi = per > 1 ? `CAST(ROUND(${nama} * 100) AS INTEGER) / ${st} * ${st}` : satu ? nama : min < 0 ? `FLOOR(1.0 * ${nama} / ${st}) * ${st}` : `CAST(${nama} / ${st} AS INTEGER) * ${st}`;
      const total = urut.length;
      return {
        aksi: S.aksi, k, grup, st, satu, per, k0, total, lewat: D.n - total, tengah: q(0.5), teks, tegak: true,
        kalimat: q(0.25) === q(0.75) ? `Kebanyakan ${k.nama} bernilai ${teks(q(0.5))}.` : `Separuh baris punya ${k.nama} antara ${teks(q(0.25))} dan ${teks(q(0.75))}.`,
        kepala: [k.nama, 'Baris', 'Bagian'], tabel: grup.map((g) => [g.label, num(g.nilai), `${num((g.nilai / total) * 100, 1)}%`]),
        fungsi: 'COUNTIFS', rumus: (i) => (satu ? `=COUNTIF(${k.rng},${grup[i].lo})` : `=COUNTIFS(${k.rng},">="&${lit(grup[i].lo)},${k.rng},"<"&${lit(grup[i].hi)})`),
        sql: `SELECT ${bagi} AS mulai_dari,\n       COUNT(*) AS jumlah${dari}\nWHERE ${nama} IS NOT NULL\nGROUP BY mulai_dari\nORDER BY mulai_dari;`,
      };
    }
    const kg = K(S.g); const g = kelompok(kg); const m = S.aksi === 'jumlah' ? K(S.m) : S.aksi === 'rata' ? K(S.r) : null;
    let grup = g.keys.map((key, i) => ({ key, label: g.label[i], baris: [], total: 0 })); let lewat = 0;
    g.idx.forEach((i, b) => { const v = m ? m.isi[b] : 1; if (v === null) { lewat++; return; } grup[i].baris.push(b); grup[i].total += v; });
    grup = grup.filter((x) => x.baris.length); grup.forEach((x) => { x.nilai = rapi(S.aksi === 'rata' ? x.total / x.baris.length : x.total); });
    if (!g.urut) grup.sort((a, b) => (a.key === LAIN) - (b.key === LAIN) || b.nilai - a.nilai);
    const total = grup.reduce((a, x) => a + x.total, 0); const banyak = grup.reduce((a, x) => a + x.baris.length, 0);
    const asli = grup.filter((x) => x.key !== LAIN).sort((a, b) => b.nilai - a.nilai); const [a, b2] = asli; const z = asli[asli.length - 1];
    const f = (v, p) => (m ? tulis(m.tipe, S.aksi === 'rata' && m.tipe === 'angka' ? Number(v.toFixed(Math.abs(asli[0].nilai) < 10 ? 2 : 1)) : v, p) : num(v)); const bagian = (v) => `${num((v / total) * 100)}%`;
    const seri = asli.filter((x) => x.nilai === a.nilai).length; // berapa kelompok yang sama-sama teratas
    const kalimat = seri > 1 && seri === asli.length ? `Semua ${kg.nama} sama besar, masing-masing ${f(a.nilai, true)}.` : S.aksi === 'rata' ? `Rata-rata ${m.nama} tertinggi ada di ${a.label} (${f(a.nilai, true)}), terendah di ${z.label} (${f(z.nilai, true)}).`
      : a.nilai === (b2 || {}).nilai ? `${a.label}${seri > 2 ? ',' : ' dan'} ${b2.label}${seri > 2 ? `, dan ${seri - 2} lainnya` : ''} sama-sama paling banyak, masing-masing ${f(a.nilai, true)}.`
        : S.aksi === 'hitung' ? `${a.label} paling banyak: ${num(a.nilai)} dari ${num(total)} baris, atau ${bagian(a.nilai)}.`
          : total > 0 && z.nilai >= 0 ? `${a.label} menyumbang ${f(a.nilai, true)}, atau ${bagian(a.nilai)} dari seluruh ${m.nama}.` : `${a.label} punya jumlah ${m.nama} terbesar: ${f(a.nilai, true)}.`;
    const c = grup.map((x) => syarat(kg, x.key)); const nm = m && sqlNama(m.nama); const alias = kg.tgl === 7 ? 'bulan' : kg.tgl === 4 ? 'tahun' : ''; const kol = sqlGrup(kg);
    const rumus = (i) => {
      const s = c[i]; if (!s) return S.aksi === 'hitung' && grup[i].key === KOSONG ? `=COUNTBLANK(${kg.rng})` : '';
      if (!m) return `=COUNTIF${s.length > 1 ? 'S' : ''}(${s.join(',')})`;
      const F = S.aksi === 'jumlah' ? 'SUMIF' : 'AVERAGEIF';
      return s.length > 1 ? `=${F}S(${m.rng},${s.join(',')})` : `=${F}(${s[0]},${m.rng})`;
    };
    const kolomSql = { hitung: 'COUNT(*) AS jumlah', jumlah: `SUM(${nm}) AS total`, rata: `AVG(${nm}) AS rata_rata` }[S.aksi];
    return {
      aksi: S.aksi, kg, m, grup, total, lewat, f, kalimat,
      kepala: [kg.nama, ...(S.aksi === 'hitung' ? ['Baris', 'Bagian'] : [S.aksi === 'jumlah' ? `Jumlah ${m.nama}` : `Rata-rata ${m.nama}`, S.aksi === 'rata' ? 'Baris' : 'Bagian'])],
      tabel: grup.map((x) => [x.label, f(x.nilai), S.aksi === 'rata' ? num(x.baris.length) : total > 0 ? `${num((x.nilai / total) * 100, 1)}%` : '']),
      jumlahBaris: S.aksi === 'rata' ? ['Semua', f(rapi(total / banyak)), num(banyak)] : ['Total', f(rapi(total)), ''],
      fungsi: { hitung: 'COUNTIF', jumlah: 'SUMIF', rata: 'AVERAGEIF' }[S.aksi], rumus,
      sql: `SELECT ${kol}${alias ? ` AS ${alias}` : ''},\n       ${kolomSql}${dari}\nGROUP BY ${alias || kol}\nORDER BY ${g.urut ? alias || kol : `${kolomSql.split(' AS ')[1]} DESC`};`,
    };
  }

  /* ---------- Menata titik ---------- */

  const F = (px, w = 500) => `${w} ${px}px Figtree, system-ui, sans-serif`;
  const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
  /** Jarak antartitik terbesar yang membuat tumpukan tertinggi masih muat. */
  const jarak = (maks, lebar, panjang, atas) => { for (let s = atas; s > 2; s -= 0.25) { const k = Math.floor(lebar / s); if (k && Math.ceil(maks / k) * s <= panjang) return s; } return 2; };

  function potong(g, t, lebar) {
    if (g.measureText(t).width <= lebar) return t;
    let s = t; while (s.length > 1 && g.measureText(`${s}…`).width > lebar) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  }
  function duaBaris(g, t, lebar, sisa = 1) {
    if (g.measureText(t).width <= lebar) return [t];
    const kata = t.split(' '); let a = kata.shift(); while (kata.length && g.measureText(`${a} ${kata[0]}`).width <= lebar) a += ` ${kata.shift()}`;
    if (!kata.length) return [potong(g, a, lebar)];
    return [potong(g, a, lebar), ...(sisa > 1 ? duaBaris(g, kata.join(' '), lebar, sisa - 1) : [potong(g, kata.join(' '), lebar)])];
  }

  /**
   * Letak tiap titik (x, y, lebar, tinggi, bulat 0..1) beserta garis dan tulisannya untuk bidang W × H.
   * Layar sempit memakai batang mendatar supaya nama kelompok tidak terpotong.
   */
  function tata(g, D, S, R, W, H) {
    const pos = new Float32Array(D.n * 5); const garis = []; const teks = []; const depan = []; const kecil = W < 620; const fs = kecil ? 12 : 13;
    const warna = warnai(D, S.w); const grupBaris = new Int16Array(D.n).fill(-1); R.grup.forEach((x, i) => x.baris.forEach((b) => { grupBaris[b] = i; }));
    // Baris yang tidak ikut dihitung mengecil di pojok.
    for (let b = 0; b < D.n; b++) { pos[b * 5] = W / 2; pos[b * 5 + 1] = H + 20; }
    const taruh = (b, x, y, w, h, r) => { pos.set([x, y, w, h, r], b * 5); };
    const urutWarna = (xs, k) => [...xs].sort((a, b) => warna.idx[a] - warna.idx[b] || (k ? k.isi[a] - k.isi[b] : 0) || a - b);

    // Keterangan warna.
    let ly = 9; let lx = 0; g.font = F(fs);
    if (warna.nama.length) {
      warna.nama.forEach((t, i) => {
        const s = potong(g, t, W * 0.6); const w = g.measureText(s).width + 34; if (lx + w - 14 > W && lx) { lx = 0; ly += 22; }
        depan.push({ kotak: [lx, ly - 5, 10, 10], warna: WARNA[i] }); teks.push({ t: s, x: lx + 16, y: ly, c: 2 }); lx += w;
      });
      ly += 14;
    } else ly = 0;

    const atas = ly + (kecil ? 14 : 22);
    const sumbu = (lo, hi, n) => { const st = langkah(hi - lo || 1, n); const out = []; for (let v = Math.floor(lo / st) * st; v < hi + st * 0.999; v += st) out.push(rapi(v)); return out; };

    if (R.aksi === 'hubung') {
      const { x, y } = R; const bs = R.grup[0].baris; const rentang = (k) => { let a = Infinity; let b = -Infinity; for (const i of bs) { a = Math.min(a, k.isi[i]); b = Math.max(b, k.isi[i]); } if (a > 0 && a < b * 0.35) a = 0; return sumbu(a, b, kecil ? 4 : 6); };
      const tx = rentang(x); const ty = rentang(y); g.font = F(fs - 1);
      const kiri = Math.max(...ty.map((v) => g.measureText(tulis(y.tipe, v, true)).width)) + 12; const y0 = atas + 22; const y1 = H - 46; const kanan = W - 14;
      const X = (v) => kiri + ((v - tx[0]) / (tx[tx.length - 1] - tx[0])) * (kanan - kiri); const Y = (v) => y1 - ((v - ty[0]) / (ty[ty.length - 1] - ty[0])) * (y1 - y0);
      ty.forEach((v) => { garis.push([kiri, Y(v), kanan, Y(v)]); teks.push({ t: tulis(y.tipe, v, true), x: kiri - 10, y: Y(v), a: 'right', s: fs - 1 }); });
      tx.forEach((v, i) => teks.push({ t: tulis(x.tipe, v, true), x: X(v), y: y1 + 18, a: i === tx.length - 1 ? 'right' : i ? 'center' : 'left', s: fs - 1 }));
      teks.push({ t: y.nama, x: 0, y: atas + 4, c: 1, w: 600 }, { t: x.nama, x: kanan, y: H - 8, a: 'right', c: 1, w: 600 });
      const s = kecil ? 6.5 : 9; const sama = new Map();
      for (const b of urutWarna(bs)) {
        // Titik yang nilainya persis sama disusun melingkar, jadi kerumunannya tetap terlihat.
        const kunci = `${x.isi[b]}|${y.isi[b]}`; const i = sama.get(kunci) || 0; sama.set(kunci, i + 1); const r = Math.sqrt(i) * s * 0.62; const a = i * 2.39996;
        taruh(b, X(x.isi[b]) + Math.cos(a) * r, Y(y.isi[b]) + Math.sin(a) * r, s, s, 1);
      }
      if (R.garis) {
        const [m, c] = R.garis; const batas = [tx[0], tx[tx.length - 1], (ty[0] - c) / m, (ty[ty.length - 1] - c) / m].sort((p, q) => p - q);
        depan.push({ garis: [X(batas[1]), Y(m * batas[1] + c), X(batas[2]), Y(m * batas[2] + c)] });
      }
      return { pos, garis, teks, depan, warna, grupBaris, pita: null };
    }

    const G = R.grup; const n = G.length; const datar = kecil && !R.tegak; const pita = [];
    if (R.aksi === 'sebar') {
      const y1 = H - 46; const B = W / n; const maks = Math.max(...G.map((x) => x.nilai)); const s = jarak(maks, B * 0.92, y1 - atas - 20, kecil ? 9 : 15); const k = Math.max(1, Math.floor((B * 0.92) / s)); const puncak = G.findIndex((x) => x.nilai === maks);
      garis.push([0, y1 + 1, W, y1 + 1]);
      G.forEach((x, i) => {
        const c = (i + 0.5) * B; pita.push([i * B, atas, B, y1 - atas + 30]);
        urutWarna(x.baris).forEach((b, q) => taruh(b, c + ((q % k) - (k - 1) / 2) * s, y1 - (Math.floor(q / k) + 0.5) * s, s * 0.8, s * 0.8, 1));
        if (i === puncak) teks.push({ t: num(x.nilai), x: c, y: y1 - Math.ceil(x.nilai / k) * s - 12, a: 'center', c: 1, w: 600 });
      });
      g.font = F(fs - 1); const lt = Math.max(...G.map((x) => g.measureText(R.teks(x.lo)).width)) + 14; const tiap = Math.max(1, Math.ceil(lt / B));
      G.forEach((x, i) => { if (i % tiap) return; const px = R.satu ? (i + 0.5) * B : i * B; teks.push({ t: R.teks(x.lo), x: px, y: y1 + 18, a: R.satu || i ? 'center' : 'left', s: fs - 1 }); });
      teks.push({ t: R.k.nama, x: W, y: H - 8, a: 'right', c: 1, w: 600 });
      const tx = (R.tengah / R.st - R.k0 + (R.satu ? 0.5 : 0)) * B; const kananTeks = tx > W * 0.6;
      depan.push({ garis: [tx, atas, tx, y1], putus: true }); teks.push({ t: `Nilai tengah ${R.teks(R.tengah)}`, x: tx + (kananTeks ? -8 : 8), y: atas + 6, a: kananTeks ? 'right' : 'left', c: 1, s: fs - 1, alas: true });
      return { pos, garis, teks, depan, warna, grupBaris, pita };
    }

    // Kelompok: arah u melintasi kelompok, arah v mengikuti nilai.
    g.font = F(fs); const f = R.f; let kiri = 0; let tk = null;
    if (R.aksi === 'rata') {
      let lo = Infinity; let hi = -Infinity; for (const x of G) for (const b of x.baris) { lo = Math.min(lo, R.m.isi[b]); hi = Math.max(hi, R.m.isi[b]); }
      if (lo > 0 && lo < hi * 0.35) lo = 0; tk = sumbu(lo, hi, kecil ? 4 : 6); if (!datar) kiri = Math.max(...tk.map((v) => g.measureText(tulis(R.m.tipe, v, true)).width)) + 14;
    }
    const lebarNilai = Math.max(...G.map((x) => g.measureText(f(x.nilai, true)).width)) + 14;
    const U0 = datar ? atas - 4 : kiri; const U = datar ? H - U0 - (tk ? 24 : 0) : W - kiri; const B = U / n;
    // Nama yang terpotong ditulis lebih kecil, sampai tiga baris.
    const rapat = !datar && G.some((x) => duaBaris(g, x.label, B - 8).some((t) => t.endsWith('…'))); const kaki = rapat ? 54 : 44; const fn = rapat ? 11 : fs;
    const V = datar ? W - (tk ? 0 : lebarNilai) : H - kaki - atas - (tk ? 30 : 24); const vy = H - kaki; if (rapat) g.font = F(fn);
    const label = datar ? 20 : 0; const Bi = datar ? B - label - 6 : B * 0.84; const tengah = (i) => U0 + B * i + (datar ? label + Bi / 2 : B / 2);
    const P = (u, v) => (datar ? [v, u] : [u, vy - v]);
    G.forEach((x, i) => {
      pita.push(datar ? [0, U0 + B * i, W, B] : [U0 + B * i, atas, B, H - atas]);
      if (datar) teks.push({ t: potong(g, x.label, W - 8), x: 0, y: U0 + B * i + label / 2 + 2, c: 1, i });
      else duaBaris(g, x.label, B - (rapat ? 3 : 8), rapat ? 2 : 1).forEach((t, r) => teks.push({ t, x: tengah(i), y: vy + (rapat ? 16 : 18) + r * (rapat ? 14 : 16), a: 'center', c: 1, s: fn, i }));
    });
    const nilaiDi = (i, v) => { const [x, y] = P(tengah(i), v); teks.push({ t: f(G[i].nilai, true), x: x + (datar ? 8 : 0), y: y - (datar ? 0 : 12), a: datar ? 'left' : 'center', c: 1, w: 600, s: fs + 1, i }); };

    if (R.aksi === 'hitung') {
      const maks = Math.max(...G.map((x) => x.nilai)); const s = jarak(maks, Bi, V, kecil ? 12 : 26); const k = Math.max(1, Math.floor(Bi / s));
      G.forEach((x, i) => {
        const lajur = Math.min(k, x.baris.length); // tumpukan pendek tetap di tengah
        urutWarna(x.baris).forEach((b, q) => { const [X, Y] = P(tengah(i) + ((q % k) - ((datar ? k : lajur) - 1) / 2) * s, (Math.floor(q / k) + 0.5) * s); taruh(b, X, Y, s * 0.8, s * 0.8, 1); });
        nilaiDi(i, Math.ceil(x.nilai / k) * s);
      });
      if (!datar) garis.push([0, vy + 1, W, vy + 1]);
    } else if (R.aksi === 'jumlah') {
      // Tiap baris menjadi satu lapisan setebal nilainya; tumpukan lapisan itulah hasil SUM.
      const naik = (x) => x.baris.reduce((a, b) => a + Math.max(0, R.m.isi[b]), 0); const turun = (x) => x.baris.reduce((a, b) => a + Math.max(0, -R.m.isi[b]), 0);
      const plus = Math.max(...G.map(naik)); const minus = Math.max(...G.map(turun)); const sk = V / (plus + minus || 1); const nol = minus * sk; const t = Math.min(Bi * (datar ? 0.86 : 0.62), 92);
      const celah = R.m.isi.every((v) => !v || Math.abs(v) * sk > 3.4) ? 0.8 : 0; // semua lapisan bercelah, atau tidak sama sekali
      G.forEach((x, i) => {
        let a = nol; let z = nol;
        for (const b of urutWarna(x.baris, R.m)) {
          const v = R.m.isi[b]; const h = Math.abs(v) * sk; const c = v >= 0 ? a + h / 2 : z - h / 2; if (v >= 0) a += h; else z -= h;
          const [X, Y] = P(tengah(i), c); const tebal = h - celah; taruh(b, X, Y, datar ? tebal : t, datar ? t : tebal, 0);
        }
        nilaiDi(i, a);
      });
      const [x0, y0] = P(datar ? U0 : 0, nol); garis.push(datar ? [x0 - 0.5, y0, x0 - 0.5, H] : [0, y0 + 1, W, y0 + 1]);
    } else {
      const lo = tk[0]; const hi = tk[tk.length - 1]; const tepi = datar ? 10 : 0; const sk = (V - tepi * 2) / (hi - lo); const Vv = (v) => tepi + (v - lo) * sk; const maks = Math.max(...G.map((x) => x.baris.length));
      const s = jepit(Math.sqrt((Bi * V * 0.32) / maks), 3.5, kecil ? 7 : 11);
      tk.forEach((v, i) => {
        const [x, y] = P(0, Vv(v)); garis.push(datar ? [x, U0, x, H - 22] : [kiri, y, W, y]);
        teks.push(datar ? { t: tulis(R.m.tipe, v, true), x, y: H - 8, a: i === tk.length - 1 ? 'right' : i ? 'center' : 'left', s: fs - 1 } : { t: tulis(R.m.tipe, v, true), x: kiri - 12, y, a: 'right', s: fs - 1 });
      });
      // Nilai yang sedikit ragamnya (misalnya rating 1 sampai 5) boleh menumpuk beberapa baris titik.
      const beda = [...new Set(R.m.isi.filter((v) => v !== null))].sort((a, b) => a - b); let celah = Infinity; for (let i = 1; i < beda.length; i++) celah = Math.min(celah, (beda[i] - beda[i - 1]) * sk);
      const lapis = Math.max(1, Math.floor((celah * 0.75) / s)); const muat = Math.max(1, Math.floor(Bi / s));
      G.forEach((x, i) => {
        const laci = new Map(); for (const b of urutWarna(x.baris)) { const v = Vv(R.m.isi[b]); const q = lapis > 1 ? v : Math.round(v / s); if (!laci.has(q)) laci.set(q, []); laci.get(q).push([b, v]); }
        for (const isi of laci.values()) {
          const L = Math.min(lapis, Math.ceil(isi.length / muat)); const per = Math.ceil(isi.length / L); const j = Math.min(s, Bi / per);
          isi.forEach(([b, v], q) => { const [X, Y] = P(tengah(i) + ((q % per) - (Math.min(per, isi.length) - 1) / 2) * j, v + (Math.floor(q / per) - (L - 1) / 2) * s); taruh(b, X, Y, s * 0.82, s * 0.82, 1); });
        }
        const v = Vv(x.nilai); const [ax, ay] = P(tengah(i) - Bi / 2, v); const [bx, by] = P(tengah(i) + Bi / 2, v); depan.push({ garis: [ax, ay, bx, by], rata: true, i });
        const [nx, ny] = P(tengah(i), v); const geser = datar && nx > W - lebarNilai - 10;
        teks.push({ t: f(x.nilai, true), x: datar ? nx + (geser ? -8 : 8) : nx, y: datar ? U0 + B * i + label / 2 + 2 : ny - 12, a: datar ? (geser ? 'right' : 'left') : 'center', c: 1, w: 600, s: fs + 1, alas: true, i });
      });
      if (datar) teks.forEach((t) => { if (t.i !== undefined && !t.alas) t.maks = true; });
    }
    return { pos, garis, teks, depan, warna, grupBaris, pita };
  }

  /* ---------- Menggambar ---------- */

  const TINTA = ['#A9B9B1', '#EEF5F1', '#CBD8D1'];
  const DASAR = '#0A1210';

  function lukisBingkai(g, T, al, fokus, lapisan) {
    if (al <= 0) return;
    g.globalAlpha = al;
    if (lapisan === 0) {
      g.strokeStyle = 'rgba(214,232,223,.15)'; g.lineWidth = 1; g.beginPath(); for (const [a, b, c, d] of T.garis) { g.moveTo(a, Math.round(b) + 0.5); g.lineTo(c, a === c ? d : Math.round(d) + 0.5); } g.stroke();
      return;
    }
    for (const x of T.depan) {
      if (x.kotak) { g.fillStyle = x.warna; g.beginPath(); g.arc(x.kotak[0] + 5, x.kotak[1] + 5, 5, 0, TAU); g.fill(); continue; }
      g.globalAlpha = al * (fokus >= 0 && x.i !== undefined && x.i !== fokus ? 0.25 : 1);
      const [a, b, c, d] = x.garis; g.setLineDash(x.putus ? [6, 4] : []); g.lineCap = 'round';
      g.strokeStyle = DASAR; g.lineWidth = x.rata ? 7 : 4.5; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
      g.strokeStyle = x.putus ? TINTA[0] : '#EEF5F1'; g.lineWidth = x.rata ? 3 : 1.6; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]);
    }
    g.textBaseline = 'middle';
    for (const t of T.teks) {
      g.globalAlpha = al * (fokus >= 0 && t.i !== undefined && t.i !== fokus ? 0.35 : 1); g.font = F(t.s || (T.kecil ? 12 : 13), t.w); g.textAlign = t.a || 'left';
      if (t.alas) { const w = g.measureText(t.t).width + 8; g.fillStyle = 'rgba(10,18,16,.82)'; g.fillRect(t.x - (t.a === 'right' ? w - 4 : t.a === 'center' ? w / 2 : 4), t.y - 9, w, 18); }
      g.fillStyle = TINTA[t.c || 0]; g.fillText(t.t, t.x, t.y);
    }
    g.globalAlpha = 1;
  }

  /** `kini`: letak tiap titik saat ini. Titik satu warna digambar dalam satu jalur supaya ringan. */
  function lukisTitik(g, T, kini, fokus, ekor) {
    const n = kini.length / 5; const bulat = !!g.roundRect;
    for (let w = 0; w < 4; w++) for (const redup of fokus >= 0 ? [true, false] : [false]) {
      g.fillStyle = WARNA[w]; g.strokeStyle = WARNA[w];
      if (ekor) { g.globalAlpha = 0.3; g.lineCap = 'round'; g.beginPath(); let tebal = 3; for (let b = 0; b < n; b++) if (T.warna.idx[b] === w && ekor[b * 2] === ekor[b * 2]) { g.moveTo(ekor[b * 2], ekor[b * 2 + 1]); g.lineTo(kini[b * 5], kini[b * 5 + 1]); tebal = Math.min(kini[b * 5 + 2], kini[b * 5 + 3]); } g.lineWidth = Math.max(1.5, tebal * 0.7); g.stroke(); }
      g.globalAlpha = redup ? 0.16 : 1; g.beginPath();
      for (let b = 0; b < n; b++) {
        if (T.warna.idx[b] !== w || (fokus >= 0 && (T.grupBaris[b] !== fokus) !== redup)) continue;
        const x = kini[b * 5]; const y = kini[b * 5 + 1]; const l = kini[b * 5 + 2]; const h = kini[b * 5 + 3]; const r = kini[b * 5 + 4]; if (l < 0.05 || h < 0.02) continue;
        if (r > 0.98) { g.moveTo(x + l / 2, y); g.arc(x, y, l / 2, 0, TAU); } else if (r > 0.02 && bulat) g.roundRect(x - l / 2, y - h / 2, l, h, (Math.min(l, h) / 2) * r); else g.rect(x - l / 2, y - h / 2, l, h);
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /**
   * Panggung grafik. `pilih(i)` dipanggil saat satu kelompok diklik, `cerita(b)` mengembalikan isi keterangan baris b.
   * Mengembalikan { pasang(D, S, R), fokus(i), gambar(), destroy() }.
   */
  function panggung(host, { diam = () => false, pilih = null, cerita = null, terbang = null } = {}) {
    const c = document.createElement('canvas'); c.className = 'ld-c'; c.setAttribute('role', 'img'); const g = c.getContext('2d'); if (!g) return null;
    const tip = document.createElement('div'); tip.className = 'ld-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); host.append(c, tip);
    let W = 0; let H = 0; let D = null; let S = null; let R = null; let T = null; let lama = null; let kini = null; let mula = null; let ekor = null; let tunda = null; let t0 = 0; let raf = 0; let mati = false; let fokus = -1; let kena = -1;
    const LAMA = 760; const SEBAR = 460;

    const minta = () => { if (!raf && !mati) raf = requestAnimationFrame(gambar); };
    function gambar(now) {
      raf = 0; if (mati || !T || !W) return;
      const dpr = c.width / W; const t = t0 ? now - t0 : 1e6; const jalan = t < LAMA + SEBAR; const n = D.n; const ke = T.pos;
      if (jalan) {
        for (let b = 0; b < n; b++) {
          const p = jepit((t - tunda[b]) / LAMA, 0, 1); const o = b * 5; const x0 = mula[o]; const y0 = mula[o + 1]; const dx = ke[o] - x0; const dy = ke[o + 1] - y0;
          const di = (q) => { const e = q < 0.5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2; const m = Math.sin(e * Math.PI) * 0.14; return [x0 + dx * e - dy * m, y0 + dy * e + dx * m, e]; };
          const [x, y, e] = di(p); kini[o] = x; kini[o + 1] = y; for (let k = 2; k < 5; k++) kini[o + k] = mula[o + k] + (ke[o + k] - mula[o + k]) * e;
          if (p > 0.04 && p < 0.97 && Math.abs(dx) + Math.abs(dy) > 24) { const q = di(Math.max(0, p - 0.055)); ekor[b * 2] = q[0]; ekor[b * 2 + 1] = q[1]; } else ekor[b * 2] = NaN;
        }
      } else kini.set(ke);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const masuk = jepit((t - 480) / 420, 0, 1); const keluar = lama ? 1 - jepit(t / 200, 0, 1) : 0;
      if (lama && keluar) lukisBingkai(g, lama, keluar, -1, 0);
      lukisBingkai(g, T, masuk, fokus, 0); lukisTitik(g, T, kini, fokus, jalan ? ekor : null);
      if (kena >= 0 && !jalan) { const o = kena * 5; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); if (kini[o + 4] > 0.5) g.arc(kini[o], kini[o + 1], Math.max(kini[o + 2] / 2, 4) + 2.5, 0, TAU); else g.rect(kini[o] - kini[o + 2] / 2 - 2, kini[o + 1] - kini[o + 3] / 2 - 2, kini[o + 2] + 4, kini[o + 3] + 4); g.stroke(); }
      if (lama && keluar) lukisBingkai(g, lama, keluar, -1, 1);
      lukisBingkai(g, T, masuk, fokus, 1);
      if (jalan) minta(); else { t0 = 0; lama = null; }
    }

    const hitungTata = () => { T = tata(g, D, S, R, W, H); T.kecil = W < 620; };
    const ukur = () => {
      const w = host.clientWidth; const h = host.clientHeight; if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; const d = Math.min(global.devicePixelRatio || 1, 2); c.width = Math.round(W * d); c.height = Math.round(H * d);
      if (D) { hitungTata(); t0 = 0; lama = null; kena = -1; tip.hidden = true; if (raf) cancelAnimationFrame(raf); raf = 0; gambar(performance.now()); }
    };
    const ro = new ResizeObserver(ukur); ro.observe(host);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!mati && D && W) { hitungTata(); minta(); } });

    /** Titik pertama kali muncul sebagai baris-baris tabel, lalu terbang ke tempatnya. */
    const matriks = () => {
      const k = Math.max(1, Math.round(Math.sqrt((D.n * W) / H))); const s = Math.min(W / k, H / Math.ceil(D.n / k)); const p = new Float32Array(D.n * 5);
      for (let b = 0; b < D.n; b++) p.set([((b % k) + 0.5) * (W / k), (Math.floor(b / k) + 0.5) * s, s * 0.7, s * 0.34, 0], b * 5);
      return p;
    };
    function pasang(D2, S2, R2, langsung) {
      const baru = D !== D2; D = D2; S = S2; R = R2; fokus = -1; kena = -1; tip.hidden = true;
      if (!W) { W = host.clientWidth; H = host.clientHeight; const d = Math.min(global.devicePixelRatio || 1, 2); c.width = Math.round(W * d); c.height = Math.round(H * d); }
      if (!W) { W = 0; return; }
      lama = baru ? null : T; hitungTata();
      if (baru) { kini = matriks(); ekor = new Float32Array(D.n * 2).fill(NaN); }
      mula = Float32Array.from(kini);
      // Berangkat bergiliran dari kiri ke kanan tujuannya, jadi grafik terisi seperti gelombang.
      tunda = Float32Array.from({ length: D.n }, (_, b) => jepit(T.pos[b * 5] / W, 0, 1) * SEBAR * 0.8 + (b % 7) * (SEBAR * 0.2 / 6));
      const tenang = langsung || diam(); t0 = tenang ? 0 : performance.now() + (baru ? 260 : 0); if (!tenang && terbang) terbang(); minta();
    }

    const cari = (e, jangkau) => {
      const k = c.getBoundingClientRect(); const x = e.clientX - k.left; const y = e.clientY - k.top; let d0 = jangkau; let hasilnya = -1;
      for (let b = 0; b < D.n; b++) { const o = b * 5; if (kini[o + 2] < 0.05) continue; const d = Math.hypot(Math.max(0, Math.abs(x - kini[o]) - kini[o + 2] / 2), Math.max(0, Math.abs(y - kini[o + 1]) - kini[o + 3] / 2)); if (d < d0) { d0 = d; hasilnya = b; } }
      const p = T.pita ? T.pita.findIndex(([a, b2, w, h]) => x >= a && x < a + w && y >= b2 && y < b2 + h) : -1;
      return [hasilnya, p];
    };
    const tunjuk = (b) => {
      if (b === kena) return; kena = b; tip.hidden = b < 0 || !cerita; minta(); if (tip.hidden) return;
      tip.innerHTML = cerita(b, T.warna.idx[b]); const o = b * 5; const w = tip.offsetWidth; const h = tip.offsetHeight; const y = kini[o + 1] - kini[o + 3] / 2 - h - 14;
      tip.style.transform = `translate(${jepit(kini[o] - w / 2, 4, Math.max(4, W - w - 4)).toFixed(1)}px, ${(y < 0 ? kini[o + 1] + kini[o + 3] / 2 + 14 : y).toFixed(1)}px)`;
    };
    const gerak = (e) => { if (e.pointerType !== 'mouse' || !D || t0) return; const [b, p] = cari(e, 14); tunjuk(b); c.style.cursor = b >= 0 || (pilih && p >= 0) ? 'pointer' : ''; };
    const pergi = (e) => { if (e.pointerType === 'mouse') tunjuk(-1); };
    const klik = (e) => {
      if (!D || t0) return; const [b, p] = cari(e, e.pointerType === 'mouse' ? 6 : 22);
      if (e.pointerType !== 'mouse') { tunjuk(b); if (b >= 0) return; }
      if (pilih && p >= 0) pilih(p === fokus ? -1 : p);
    };
    c.addEventListener('pointermove', gerak, { passive: true }); c.addEventListener('pointerleave', pergi); c.addEventListener('click', klik);
    return {
      pasang, canvas: c,
      fokus: (i) => { if (i === fokus) return; fokus = i; minta(); },
      destroy: () => { mati = true; ro.disconnect(); if (raf) cancelAnimationFrame(raf); c.remove(); tip.remove(); },
    };
  }

  /** Grafik yang sedang tampil sebagai gambar PNG 1600 × 1000, lengkap dengan judul dan sumbernya. */
  function gambarPng(D, S, R) {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; const g = c.getContext('2d'); g.fillStyle = DASAR; g.fillRect(0, 0, 1600, 1000);
    g.fillStyle = '#EEF5F1'; g.textBaseline = 'middle'; g.font = F(40, 600); const [a, b] = duaBaris(g, R.kalimat, 1440); g.fillText(a, 80, 92); if (b) g.fillText(b, 80, 142);
    g.font = F(20); g.fillStyle = '#A9B9B1'; g.fillText(`${D.judul}, ${num(D.n)} baris. Satu titik = satu baris.`, 80, b ? 188 : 140); g.textAlign = 'right'; g.fillText('selaras.my.id', 1520, 950); g.textAlign = 'left';
    const atas = b ? 226 : 180; const s = 1.5; g.translate(80, atas); g.scale(s, s); const W = 1440 / s; const H = (915 - atas) / s; const T = tata(g, D, S, R, W, H); T.kecil = false;
    lukisBingkai(g, T, 1, -1, 0); lukisTitik(g, T, T.pos, -1, null); lukisBingkai(g, T, 1, -1, 1);
    return new Promise((ok, gagal) => c.toBlob((x) => (x ? ok(x) : gagal(new Error('Gambar gagal dibuat'))), 'image/png'));
  }

  /* ---------- Halaman ---------- */

  const IKON = {
    hitung: '<circle cx="5" cy="19" r="2"/><circle cx="5" cy="13" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="12" cy="13" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="19" cy="19" r="2"/>',
    jumlah: '<path d="M4 21v-5h4v5zM4 14v-3h4v3zM10 21v-9h4v9zM10 10V5h4v5zM16 21v-4h4v4zM16 15v-6h4v6z"/>',
    rata: '<path d="M3 11h18v2H3z"/><circle cx="7" cy="7" r="2"/><circle cx="16" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="17" r="2"/>',
    sebar: '<path d="M3 17h3v4H3zM7.5 12h3v9h-3zM12 6h3v15h-3zM16.5 13h3v8h-3z"/>',
    hubung: '<circle cx="5" cy="18" r="2"/><circle cx="9" cy="14" r="2"/><circle cx="12" cy="16" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="19" cy="6" r="2"/>',
  };
  const tanggalPendek = (v) => { const [y, m, d] = v.split('-'); return `${Number(d)} ${BULAN[m - 1]} ${y}`; };
  const isiSel = (k, b) => { const v = k.isi[b]; return v === null ? '(kosong)' : k.tipe === 'tanggal' ? tanggalPendek(v) : k.tipe === 'teks' ? v : tulis(k.tipe, v); };

  /** Keterangan satu titik: namanya, lalu kolom yang sedang dipakai di grafik. */
  function ceritaBaris(D, S, esc, b) {
    const nama = D.kolom.find((k) => k.tipe === 'teks' && k.beda > D.n * 0.9 && /nama/i.test(k.nama)) || D.kolom.find((k) => k.tipe === 'teks' && k.beda > D.n * 0.9);
    const pakai = { hitung: [S.g], jumlah: [S.g, S.m], rata: [S.g, S.r], sebar: [S.s], hubung: [S.x, S.y] }[S.aksi];
    const tampil = [...new Set([...pakai, S.w])].filter((j) => j >= 0 && !(nama && nama.j === j)).map((j) => D.kolom[j]);
    return `<b>${esc(nama ? isiSel(nama, b) : `Baris ${b + D.mulai}`)}</b>${tampil.map((k) => `<span>${esc(k.nama)}: ${esc(isiSel(k, b))}</span>`).join('')}`;
  }

  /**
   * `opt`: { esc, ARROW, daftar, id, lessonOf, sqlLesson(id), onLeave, diam(), bedah(rumus), simpan(blob, nama), bunyi(nama) }
   */
  /** Potongan Lab Data di beranda: beberapa pertanyaan siap pakai untuk satu dataset. */
  function kecil(sec, data, tanya, { esc, diam, onLeave, bunyi }) {
    const D = siapkan(data); const dasar = awal(D); let S = dasar; const pg = panggung(sec.querySelector('.ld-v'), { diam, cerita: (b) => ceritaBaris(D, S, esc, b), terbang: () => bunyi('terbang') });
    if (!pg) { sec.classList.add('is-polos'); return; }
    onLeave(pg.destroy);
    const tombol = [...sec.querySelectorAll('.lk-q button')]; const judul = sec.querySelector('.lk-a h3');
    const pasang = (i) => { S = { ...dasar, ...tanya[i] }; const R = hasil(D, S); tombol.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); judul.textContent = R.kalimat.replace('baris punya Jam antara', 'transaksi terjadi antara jam').replace('baris', 'transaksi'); pg.pasang(D, S, R); };
    tombol.forEach((b, i) => b.addEventListener('click', () => { bunyi('klik'); pasang(i); }));
    pasang(0);
  }

  function view(main, opt) {
    const { esc, daftar } = opt; const punyaku = { d: null };
    let D = siapkan(daftar.find((d) => d.id === opt.id) || daftar[0]); let S = awal(D); let R = null; let pilih = -1; let bahasa = 'excel';
    main.innerHTML = `
      <section class="ld" aria-labelledby="ld-h">
        <div class="container ld-in">
          <div class="ld-ki">
          <header class="ld-top">
            <div><h1 class="ld-title" id="ld-h" tabindex="-1">Lab Data</h1><p>Satu titik mewakili satu baris data. Pilih pertanyaannya, titik-titik menyusun jawabannya.</p></div>
            <div class="ld-src"><label class="ld-f"><span>Data</span><select data-ds></select></label><button type="button" class="ld-btn" data-tempel aria-expanded="false" aria-controls="ld-paste">Pakai datamu sendiri</button></div>
          </header>
          <form class="ld-paste" id="ld-paste" hidden>
            <label for="ld-teks">Tempel tabel dari Excel atau Google Sheets, termasuk judul kolomnya</label>
            <textarea id="ld-teks" rows="6" spellcheck="false" autocomplete="off" placeholder="Tanggal&#9;Kota&#9;Omzet"></textarea>
            <p class="ld-err" role="alert"></p>
            <div class="ld-row"><button class="ld-btn ld-btn--on" type="submit">Buat grafiknya</button><label class="ld-btn ld-file"><input type="file" accept=".csv,.tsv,.txt" class="visually-hidden">Buka file CSV</label><button type="button" class="ld-btn" data-batal>Batal</button></div>
            <p class="ld-kecil">Dibaca langsung di perangkatmu. Tidak dikirim ke mana pun dan hilang saat halaman ditutup. Paling banyak ${num(MAKS_BARIS)} baris.</p>
          </form>
          <div class="ld-aksi" role="group" aria-label="Pertanyaan">${AKSI.map(([k, t]) => `<button type="button" data-aksi="${k}" aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IKON[k]}</svg>${t}</button>`).join('')}</div>
          <p class="ld-kal"></p>
          </div>
          <div class="ld-ka">
          <h2 class="ld-temuan" aria-live="polite"></h2>
          <div class="ld-v"></div>
          <div class="ld-kaki"><p></p><div class="ld-row"><button type="button" class="ld-btn" data-putar aria-pressed="false">Putar semua</button><button type="button" class="ld-btn" data-simpan>Simpan gambar</button></div></div>
          </div>
        </div>
      </section>
      <div class="container ld-b">
        <section aria-labelledby="ld-a"><h2 class="h2" id="ld-a">Angkanya</h2><p class="ld-hint"></p><div class="ld-tw"><table class="ld-t"></table></div></section>
        <section class="ld-cara" aria-labelledby="ld-c"><h2 class="h2" id="ld-c">Hitung sendiri</h2><p class="ld-hint"></p>
          <div class="ld-tab" role="group" aria-label="Bahasa"><button type="button" data-bhs="excel" aria-pressed="true">Excel</button><button type="button" data-bhs="sql" aria-pressed="false">SQL</button></div>
          <div class="ld-kode"><pre tabindex="0"><code></code></pre><button type="button" class="btn btn-ghost btn-sm" data-salin>Salin</button></div>
          <p class="ld-ket"></p><p class="ld-link"></p>
        </section>
      </div>`;
    const el = (s) => main.querySelector(s); const [ketTabel, ketCara] = main.querySelectorAll('.ld-hint'); const pilihData = el('[data-ds]'); const form = el('.ld-paste'); const galat = el('.ld-err');
    const bunyi = opt.bunyi || (() => {});
    const pg = panggung(el('.ld-v'), { diam: opt.diam, cerita: (b) => ceritaBaris(D, S, esc, b), pilih: (i) => tandai(i), terbang: () => bunyi('terbang') });
    if (pg) opt.onLeave(pg.destroy); else el('.ld-v').hidden = true;

    const pilihan = (nama, ks, j, kosong) => `<select data-k="${nama}" aria-label="${{ g: 'Kelompok', w: 'Warna', m: 'Kolom yang dijumlahkan', r: 'Kolom yang dirata-rata', s: 'Kolom yang dilihat sebarannya', x: 'Kolom mendatar', y: 'Kolom tegak' }[nama]}">${kosong ? `<option value="-1"${j < 0 ? ' selected' : ''}>satu warna</option>` : ''}${ks.map((k) => `<option value="${k.j}"${k.j === j ? ' selected' : ''}>${esc(k.nama)}${k.tgl === 7 ? ' per bulan' : k.tgl === 4 ? ' per tahun' : ''}</option>`).join('')}</select>`;
    function kalimat() {
      const g = () => pilihan('g', D.grup, S.g); const w = D.grup.length ? `<span>warna menurut ${pilihan('w', D.grup, S.w, true)}</span>` : '';
      return {
        hitung: () => `<span>Banyaknya baris per ${g()}</span>`, jumlah: () => `<span>Jumlah ${pilihan('m', D.jumlah, S.m)}</span><span>per ${g()}</span>`, rata: () => `<span>Rata-rata ${pilihan('r', D.angka, S.r)}</span><span>per ${g()}</span>`,
        sebar: () => `<span>Sebaran nilai ${pilihan('s', D.angka, S.s)}</span>`, hubung: () => `<span>Hubungan ${pilihan('x', D.angka, S.x)}</span><span>dengan ${pilihan('y', D.angka, S.y)}</span>`,
      }[S.aksi]() + w;
    }

    function kode() {
      const contoh = R.aksi === 'hubung' ? 0 : pilih >= 0 ? pilih : R.grup.findIndex((g, i) => g.nilai && R.rumus(i)); const rumus = R.rumus(Math.max(0, contoh)); const g = R.grup[contoh];
      const excel = bahasa === 'excel'; const f = (/^=([A-Z.]+)/.exec(rumus) || ['', R.fungsi])[1];
      ketCara.textContent = excel ? (R.aksi === 'hubung' ? `Satu rumus untuk ${R.x.nama} dan ${R.y.nama}.` : rumus ? `Rumus untuk ${g.label}. Hasilnya ${R.tabel[contoh][1]}.` : `${g.label} adalah gabungan beberapa kelompok kecil, jadi tidak punya satu rumus.`) : R.aksi === 'hubung' ? 'Query ini mengambil pasangan nilainya. Korelasinya dihitung di Excel.' : 'Satu query menghasilkan semua kelompok sekaligus.';
      el('.ld-kode code').textContent = excel ? rumus || 'Pilih kelompok lain di tabel.' : R.sql; el('[data-salin]').hidden = excel && !rumus;
      const kolomDipakai = [...new Set({ hitung: [S.g], jumlah: [S.g, S.m], rata: [S.g, S.r], sebar: [S.s], hubung: [S.x, S.y] }[S.aksi])].map((j) => D.kolom[j]);
      el('.ld-ket').textContent = excel ? `${kolomDipakai.map((k) => `Kolom ${k.huruf} berisi ${k.nama}`).join('. ')}. Datanya ada di baris ${D.mulai} sampai ${D.mulai + D.n - 1}, judul kolom ${D.mulai > 1 ? 'di baris 1' : 'tidak ada'}.` : `Tabelnya bernama ${D.tabel}. Ditulis untuk SQLite, yang dipakai di kelas SQL Selaras.`;
      const l = excel ? opt.lessonOf[f] && [`#/pelajaran/${opt.lessonOf[f]}`, `Pelajari ${f}`] : opt.sqlLesson(R.aksi === 'hubung' ? 'where' : 'group-by');
      el('.ld-link').innerHTML = `${excel && rumus ? '<button type="button" class="btn btn-ghost btn-sm" data-bedah>Bedah rumus ini</button>' : ''}${l ? `<a href="${l[0]}">${esc(l[1])}</a>` : ''}${D.id !== 'tabelku' ? `<a href="#/dataset/${D.id}">Unduh datanya</a>` : ''}`;
      main.querySelectorAll('[data-bhs]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bhs === bahasa)));
    }
    function tandai(i) {
      pilih = i; if (pg) pg.fokus(i); if (i >= 0) bunyi('klik');
      main.querySelectorAll('.ld-t [data-i]').forEach((b) => { const on = Number(b.dataset.i) === i; b.setAttribute('aria-pressed', String(on)); b.closest('tr').classList.toggle('is-on', on); });
      kode();
    }
    function tabel() {
      const bisaPilih = R.aksi !== 'hubung'; const maks = Math.max(...R.grup.map((g) => Math.abs(g.nilai)));
      ketTabel.textContent = bisaPilih ? 'Pilih satu baris untuk menyorotnya di grafik.' : 'Korelasi mendekati 1 atau -1 berarti hubungannya kuat, mendekati 0 berarti lemah. Hubungan belum tentu sebab akibat.';
      el('.ld-t').innerHTML = `<thead><tr>${R.kepala.map((t, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(t)}</th>`).join('')}</tr></thead>
        <tbody>${R.tabel.map((r, i) => `<tr${bisaPilih ? ` style="--p:${maks ? (Math.abs(R.grup[i].nilai) / maks).toFixed(3) : 0}"` : ''}><th scope="row">${bisaPilih ? `<button type="button" data-i="${i}" aria-pressed="false">${esc(r[0])}</button>` : esc(r[0])}</th>${r.slice(1).map((v) => `<td class="num">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>
        ${R.jumlahBaris && R.jumlahBaris[1] !== '' ? `<tfoot><tr>${R.jumlahBaris.slice(0, R.kepala.length).map((v, i) => (i ? `<td class="num">${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join('')}</tr></tfoot>` : ''}`;
    }
    function gambar() {
      R = hasil(D, S); pilih = -1;
      el('.ld-temuan').textContent = R.kalimat; el('.ld-kal').innerHTML = kalimat();
      el('.ld-kaki p').textContent = `${num(D.n - R.lewat)} titik dari ${num(D.n)} baris.${R.lewat ? ` ${num(R.lewat)} baris yang kolomnya kosong tidak ikut dihitung.` : ''}${D.dipotong ? ` ${num(D.dipotong)} baris terakhir tidak dibaca karena batasnya ${num(MAKS_BARIS)}.` : ''}`;
      main.querySelectorAll('[data-aksi]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.aksi === S.aksi)); b.disabled = !bisa(D, b.dataset.aksi); });
      if (pg) { pg.pasang(D, S, R); pg.canvas.setAttribute('aria-label', `Grafik titik. ${R.kalimat} Angkanya ada di tabel di bawah.`); }
      tabel(); kode();
    }
    // Putar semua: tiap pertanyaan tampil bergantian satu putaran penuh, lalu berhenti. Sentuhan apa pun menghentikannya.
    let putar = 0; const tombolPutar = el('[data-putar]');
    const henti = () => { clearInterval(putar); putar = 0; tombolPutar.textContent = 'Putar semua'; tombolPutar.setAttribute('aria-pressed', 'false'); };
    const mulai = () => {
      const ks = AKSI.map(([k]) => k).filter((k) => bisa(D, k)); let sisa = ks.length;
      const maju = () => { if (!sisa) { henti(); return; } sisa -= 1; S = { ...S, aksi: ks[(ks.indexOf(S.aksi) + 1) % ks.length] }; gambar(); };
      tombolPutar.textContent = 'Berhenti'; tombolPutar.setAttribute('aria-pressed', 'true'); el('.ld-temuan').scrollIntoView({ block: 'nearest' }); putar = setInterval(maju, 4200); maju();
    };
    tombolPutar.addEventListener('click', () => { bunyi('klik'); if (putar) henti(); else mulai(); });
    ['click', 'change', 'keydown'].forEach((n) => el('.ld').addEventListener(n, (e) => { if (putar && !e.target.closest('[data-putar]')) henti(); }, true)); opt.onLeave(henti);
    const isiPilihData = () => { pilihData.innerHTML = `${punyaku.d ? '<option value="tabelku">Datamu sendiri</option>' : ''}${daftar.map((d) => `<option value="${d.id}">${esc(d.title)}</option>`).join('')}`; pilihData.value = D.id; };
    const buka = (ya) => { form.hidden = !ya; el('[data-tempel]').setAttribute('aria-expanded', String(ya)); galat.textContent = ''; if (ya) el('#ld-teks').focus(); };
    function ganti(d) { const D2 = siapkan(d); if (!AKSI.some(([k]) => bisa(D2, k))) throw new Error('Belum ada kolom yang bisa dibuat grafik. Perlu satu kolom angka, atau satu kolom yang isinya berulang seperti kota atau kategori.'); const aksi = S.aksi; D = Object.assign(D2, { dipotong: d.dipotong || 0 }); S = awal(D); if (bisa(D, aksi)) S.aksi = aksi; isiPilihData(); gambar(); }
    function baca(teks) {
      try { const d = dariTeks(teks); ganti(d); punyaku.d = d; isiPilihData(); buka(false); history.replaceState(null, '', '#/lab'); el('.ld-temuan').scrollIntoView({ block: 'nearest' }); } catch (e) { galat.textContent = e.message; }
    }

    pilihData.addEventListener('change', () => { const d = pilihData.value === 'tabelku' ? punyaku.d : daftar.find((x) => x.id === pilihData.value); ganti(d); history.replaceState(null, '', d === punyaku.d ? '#/lab' : `#/lab/${d.id}`); });
    el('.ld-aksi').addEventListener('click', (e) => { const b = e.target.closest('[data-aksi]'); if (!b || b.dataset.aksi === S.aksi) return; S = { ...S, aksi: b.dataset.aksi }; bunyi('klik'); gambar(); });
    el('.ld-kal').addEventListener('change', (e) => {
      const k = e.target.dataset.k; S = { ...S, [k]: Number(e.target.value) };
      if (S.aksi === 'hubung' && S.x === S.y) S[k === 'x' ? 'y' : 'x'] = D.angka.find((z) => z.j !== S.x).j;
      gambar(); el(`[data-k="${k}"]`).focus();
    });
    el('.ld-t').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) tandai(Number(b.dataset.i) === pilih ? -1 : Number(b.dataset.i)); });
    el('.ld-tab').addEventListener('click', (e) => { const b = e.target.closest('[data-bhs]'); if (b) { bahasa = b.dataset.bhs; kode(); } });
    el('.ld-link').addEventListener('click', (e) => { if (e.target.closest('[data-bedah]')) opt.bedah(el('.ld-kode code').textContent); });
    el('[data-salin]').addEventListener('click', async (e) => {
      const teks = el('.ld-kode code').textContent; const b = e.currentTarget;
      try { await navigator.clipboard.writeText(teks); b.textContent = 'Tersalin'; setTimeout(() => { b.textContent = 'Salin'; }, 1600); } catch (err) { global.prompt('Salin teks ini:', teks); }
    });
    el('[data-simpan]').addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try { await Promise.all([500, 600].map((w) => document.fonts.load(`${w} 40px Figtree`))); await opt.simpan(await gambarPng(D, S, R), `lab-data-${D.id}-${S.aksi}.png`); b.textContent = 'Gambar siap'; } catch (err) { if (err.name !== 'AbortError') b.textContent = 'Gagal, coba lagi'; }
      b.disabled = false; setTimeout(() => { b.textContent = 'Simpan gambar'; }, 2200);
    });
    el('[data-tempel]').addEventListener('click', () => buka(form.hidden)); el('[data-batal]').addEventListener('click', () => { buka(false); el('[data-tempel]').focus(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); baca(el('#ld-teks').value); });
    // Tempelan yang jelas berbentuk tabel langsung digambar, tanpa menekan tombol.
    el('#ld-teks').addEventListener('paste', (e) => { const t = e.clipboardData.getData('text'); if (t.includes('\t') && !e.target.value) { e.preventDefault(); e.target.value = t; baca(t); } });
    const bacaFile = async (file) => {
      if (!file) return; buka(true);
      if (/\.xls[xmb]?$/i.test(file.name)) { galat.textContent = 'File Excel belum bisa dibaca langsung. Buka filenya, salin tabelnya, lalu tempel di sini.'; return; }
      if (file.size > 5e6) { galat.textContent = 'Filenya lebih dari 5 MB. Salin sebagian barisnya saja.'; return; }
      baca(await file.text());
    };
    el('.ld-file input').addEventListener('change', (e) => { bacaFile(e.target.files[0]); e.target.value = ''; });
    const sec = el('.ld'); sec.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); sec.classList.add('is-seret'); } });
    sec.addEventListener('dragleave', (e) => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('is-seret'); }); sec.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); sec.classList.remove('is-seret'); bacaFile(e.dataTransfer.files[0]); });

    isiPilihData(); gambar();
    return 'Lab Data';
  }

  global.SelarasLab = { AKSI, MAKS_BARIS, WARNA, siapkan, awal, bisa, hasil, dariTeks, panggung, gambarPng, kecil, view };
})(typeof window === 'undefined' ? globalThis : window);
