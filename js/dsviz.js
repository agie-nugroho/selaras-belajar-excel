/*
 * Grafik mini untuk kartu dataset. Semua titik dihitung dari baris dataset itu sendiri,
 * jadi gambarnya sama dengan yang akan didapat kalau datanya digrafikkan di Excel.
 */
(function (global) {
  'use strict';

  const W = 320, H = 116, P = 12;
  const r1 = (n) => Math.round(n * 10) / 10;
  const col = (d, name) => d.columns.findIndex((c) => c.name === name);
  const nums = (d, name) => { const i = col(d, name); return d.rows.map((r) => r[i]).filter((v) => typeof v === 'number'); };

  /** Menjumlah f(baris) per kelompok; urutan kelompok mengikuti kemunculan pertama. */
  function group(d, name, f = () => 1) {
    const i = col(d, name); const m = new Map();
    d.rows.forEach((r) => { if (r[i] !== '') m.set(r[i], (m.get(r[i]) || 0) + f(r)); });
    return [...m];
  }

  /** Batang tegak; batang tertinggi diberi warna penuh. */
  function bars(vals) {
    const max = Math.max(...vals); const step = (W - P * 2) / vals.length; const w = Math.max(2, step * 0.74);
    return vals.map((v, k) => {
      const h = Math.max(2, (v / max) * (H - P * 2));
      return `<rect class="${v === max ? 'is-max' : ''}" style="--i:${k}" x="${r1(P + k * step + (step - w) / 2)}" y="${r1(H - P - h)}" width="${r1(w)}" height="${r1(h)}" rx="2"/>`;
    }).join('');
  }
  function line(vals) {
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const pt = vals.map((v, k) => [r1(P + (k * (W - P * 2)) / (vals.length - 1)), r1(H - P - ((v - lo) / (hi - lo || 1)) * (H - P * 2.4))]);
    const path = pt.map((p) => p.join(' ')).join('L');
    const [x, y] = pt[pt.length - 1];
    return `<path class="dv-a" d="M${path}L${x} ${H - P}L${P} ${H - P}Z"/><path class="dv-l" pathLength="1" d="M${path}"/><circle class="is-max" cx="${x}" cy="${y}" r="5"/>`;
  }
  function dots(pairs) {
    const mx = Math.max(...pairs.map((p) => p[0])), my = Math.max(...pairs.map((p) => p[1]));
    return pairs.map(([x, y], k) => `<circle style="--i:${k % 24}" cx="${r1(P + (x / mx) * (W - P * 2))}" cy="${r1(H - P - (y / my) * (H - P * 2))}" r="3.4"/>`).join('');
  }
  /** Peta panas: satu petak per pasangan (baris, kolom), makin pekat makin banyak. */
  function heat(d, yOf, xOf) {
    const m = new Map(); const ys = new Set(), xs = new Set();
    d.rows.forEach((r) => { const y = yOf(r), x = xOf(r); ys.add(y); xs.add(x); m.set(`${y}|${x}`, (m.get(`${y}|${x}`) || 0) + 1); });
    const Y = [...ys].sort((a, b) => a - b), X = [...xs].sort((a, b) => a - b); const max = Math.max(...m.values());
    const w = (W - P * 2) / X.length, h = (H - P * 2) / Y.length;
    return Y.map((y, j) => X.map((x, k) => { const v = m.get(`${y}|${x}`) || 0; return `<rect class="${v === max ? 'is-max' : 'dv-h'}" style="--i:${j + k};--o:${r1(0.12 + (v / max) * 0.7)}" x="${r1(P + k * w + 1)}" y="${r1(P + j * h + 1)}" width="${r1(w - 2)}" height="${r1(h - 2)}" rx="2"/>`; }).join('')).join('');
  }

  const VIZ = {
    'penjualan-kopi': (d) => ['Transaksi per jam', bars(group(d, 'Jam').sort((a, b) => a[0] - b[0]).map((x) => x[1]))],
    'data-karyawan': (d) => ['Karyawan per departemen', bars(group(d, 'Departemen').map((x) => x[1]).sort((a, b) => b - a))],
    'nilai-siswa': (d) => {
      const v = nums(d, 'Matematika'); const lo = Math.floor(Math.min(...v) / 4) * 4;
      const bin = Array(Math.floor((Math.max(...v) - lo) / 4) + 1).fill(0);
      v.forEach((x) => { bin[Math.floor((x - lo) / 4)]++; });
      return ['Sebaran nilai Matematika', bars(bin)];
    },
    'stok-gudang': (d) => { const a = col(d, 'Masuk'), b = col(d, 'Keluar'); return ['Barang masuk dan keluar', dots(d.rows.map((r) => [r[a], r[b]]))]; },
    'arus-kas': (d) => {
      const j = col(d, 'Jenis'), n = col(d, 'Nominal'); let s = 0;
      return ['Saldo kas berjalan', line(group(d, 'Tanggal', (r) => (r[j] === 'Pemasukan' ? r[n] : -r[n])).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => (s += x[1])))];
    },
    'pesanan-online': (d) => ['Pesanan per provinsi', bars(group(d, 'Provinsi').map((x) => x[1]).sort((a, b) => b - a))],
    'kunjungan-klinik': (d) => { const t = col(d, 'Tanggal'), h = col(d, 'Jam Daftar'); return ['Jam ramai tiap hari', heat(d, (r) => (new Date(`${r[t]}T00:00:00Z`).getUTCDay() + 6) % 7, (r) => r[h])]; },
    'produksi-pabrik': (d) => { const n = col(d, 'Hasil'); return ['Hasil produksi per hari', bars(group(d, 'Tanggal', (r) => r[n] || 0).map((x) => x[1]))]; },
    'harga-pangan': (d) => { const k = col(d, 'Komoditas'), n = col(d, 'Jakarta'); return ['Harga cabai rawit di Jakarta', line(d.rows.filter((r) => /^Cabai Rawit/.test(r[k]) && r[n]).map((r) => r[n]))]; },
    'kampanye-iklan': (d) => { const a = col(d, 'Biaya'), b = col(d, 'Pendapatan'); return ['Biaya dan pendapatan iklan', dots(d.rows.map((r) => [r[a], r[b]]))]; },
  };

  /** HTML grafik satu dataset, atau teks kosong bila belum ada resepnya. */
  function html(d) {
    if (!VIZ[d.id]) return '';
    const [label, body] = VIZ[d.id](d);
    return `<figure class="dv"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${body}</svg><figcaption>${label}</figcaption></figure>`;
  }

  global.DatasetViz = { html };
})(typeof window !== 'undefined' ? window : globalThis);
