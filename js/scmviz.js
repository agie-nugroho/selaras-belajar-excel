/*
 * Simulator dan kalkulator Selaras Supply Chain.
 *
 *   ScmMath                  rumus murni, diuji di tests/tracks.test.js
 *   ScmViz.mount(host, cfg)  simulator; cfg = 'eoq' atau { type: 'eoq', ask }
 *   ScmViz.CALC              kalkulator di halaman #/scm/latihan
 *
 * Satu simulator = { title, desc, ctrl, act?, view(state, lebar) }. Kerangkanya
 * (judul, kendali, angka, catatan) sama untuk semua, jadi tampilannya seragam.
 */
(function (global) {
  'use strict';

  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const clean = (x) => Math.round(x * 1e9) / 1e9; // membuang sisa pembulatan biner sebelum ceil/floor
  const Z = { 90: 1.28, 95: 1.65, 99: 2.33 };

  const M = {
    Z,
    eoq: (D, S, H) => Math.sqrt((2 * D * S) / H),
    /** Biaya pesan dan biaya simpan setahun untuk jumlah pesan Q. */
    cost: (D, S, H, Q) => ({ order: (D / Q) * S, hold: (Q / 2) * H, total: (D / Q) * S + (Q / 2) * H }),
    safety: (z, sd, L) => Math.ceil(clean(z * sd * Math.sqrt(L))),
    rop: (d, L, ss) => Math.ceil(clean(d * L + ss)),
    /** items: [{ name, value }] → terurut, dengan kumulatif dan kelas A/B/C. */
    abc(items, a = 0.8, b = 0.95) {
      const total = sum(items.map((x) => x.value));
      let run = 0;
      return [...items].sort((x, y) => y.value - x.value).map((x, i) => {
        run += x.value;
        const cum = total ? clean(run / total) : 0;
        return { ...x, share: total ? x.value / total : 0, cum, cls: i === 0 || cum <= a ? 'A' : cum <= b ? 'B' : 'C' };
      });
    },
    /** Ramalan sejajar data: f[i] memakai data sebelum i; satu elemen tambahan di ujung = periode berikutnya. */
    movingAvg: (xs, n) => Array.from({ length: xs.length + 1 }, (_, i) => (i < n ? null : sum(xs.slice(i - n, i)) / n)),
    smooth(xs, alpha) {
      const f = [null, xs[0]];
      for (let i = 1; i < xs.length; i++) f.push(alpha * xs[i] + (1 - alpha) * f[i]);
      return f;
    },
    /** MAD, MAPE (null bila ada aktual nol), dan bias (rata-rata aktual − ramalan). */
    errors(xs, f) {
      const e = xs.map((x, i) => (f[i] == null ? null : [x, x - f[i]])).filter(Boolean);
      const mean = (fn) => sum(e.map(fn)) / e.length;
      return { mad: mean(([, d]) => Math.abs(d)), mape: e.some(([x]) => !x) ? null : mean(([x, d]) => Math.abs(d) / x), bias: mean(([, d]) => d) };
    },
    /**
     * Pesanan tiap tingkat saat penjualan melonjak sekali. Tiap pihak memesan
     * sebanyak permintaan + (lead time × perubahan yang ia lihat). shared = semua
     * melihat perubahan penjualan toko, bukan perubahan pesanan di bawahnya.
     */
    bullwhip(jump, L, shared, weeks = 12) {
      const end = Array.from({ length: weeks }, (_, i) => (i < 3 ? 100 : 100 * (1 + jump)));
      const out = [end];
      for (let k = 0; k < 3; k++) {
        const down = out[k]; const see = shared ? end : down;
        out.push(down.map((x, i) => Math.max(0, x + L * (i ? see[i] - see[i - 1] : 0))));
      }
      return out;
    },
    /** Stok harian dengan aturan ROP. demand = daftar permintaan per hari. */
    stock(demand, L, Q, rop) {
      let on = Q; const pipe = []; const rows = []; let orders = 0;
      demand.forEach((d, t) => {
        on += Q * pipe.filter((p) => p === t).length;
        const sold = Math.min(on, d); on -= sold;
        const due = pipe.filter((p) => p > t).length;
        if (on + due * Q <= rop) { pipe.push(t + L); orders++; }
        rows.push({ on, miss: d - sold });
      });
      return { rows, orders, out: rows.filter((r) => r.miss > 0).length, lost: sum(rows.map((r) => r.miss)), avg: sum(rows.map((r) => r.on)) / rows.length };
    },
    turnover: (cogs, avg) => ({ turns: cogs / avg, days: (365 * avg) / cogs }),
    load: (maxKg, maxM3, kg, m3) => Math.min(Math.floor(clean(maxKg / kg)), Math.floor(clean(maxM3 / m3))),
    net: (need, have) => Math.max(0, need - have),
    score: (vals, w) => (sum(w) ? sum(vals.map((v, i) => v * w[i])) / sum(w) : 0),
  };

  /* ---------- Alat gambar ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (x, d = 0) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: d });
  const rp = (x) => (Math.abs(x) >= 1e9 ? `Rp${num(x / 1e9, 2)} miliar` : Math.abs(x) >= 1e6 ? `Rp${num(x / 1e6, 2)} juta` : `Rp${num(x)}`);
  const pc = (x, d = 0) => `${num(x * 100, d)}%`;
  const signed = (x) => `${x > 0 ? '+' : ''}${num(x, 1)}`;
  const tiles = (xs) => `<dl class="sc-tiles">${xs.map(([k, v, cls]) => `<div class="${cls || ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const legend = (xs) => `<ul class="sc-leg">${xs.map(([cls, t]) => `<li><i class="${cls}"></i>${t}</li>`).join('')}</ul>`;
  const table = (head, rows) => `<div class="sql-table"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, i) => `<td class="${i ? 'n' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const barRow = (cls, label, frac, rest) => `<li class="${cls}"><span>${esc(label)}</span><span class="sc-bar"><i style="width:${(frac * 100).toFixed(1)}%"></i></span>${rest}</li>`;
  const nice = (m) => { const p = 10 ** Math.floor(Math.log10(m || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= m); };

  /**
   * Grafik garis selebar kotaknya. series: [{ y, cls, area, step }]; y boleh null.
   * hline: [nilai, label]; mark: indeks kolom merah; vx: posisi garis tegak 0..n-1.
   */
  function plot(w, { series, top, hline, mark = [], vx = null, xs, label, unit = (v) => num(v) }) {
    const h = 230; const L = unit(0) === '' ? 12 : 50; const R = 12; const T = 14; const B = 28;
    const n = Math.max(...series.map((s) => s.y.length));
    const max = nice(Math.max(top || 0, hline ? hline[0] : 0, ...(top ? [] : series.flatMap((s) => s.y))));
    const X = (i) => L + (i / Math.max(1, n - 1)) * (w - L - R);
    const Y = (v) => T + (1 - Math.min(v, max) / max) * (h - T - B);
    const p = (i, v) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
    const path = (s) => s.y.map((v, i) => (v == null ? '' : i === 0 || s.y[i - 1] == null ? `M${p(i, v)}` : s.step ? `H${X(i).toFixed(1)}V${Y(v).toFixed(1)}` : `L${p(i, v)}`)).join('');
    const last = (s) => s.y.reduce((a, v, i) => (v == null ? a : i), 0);
    const bw = (w - L - R) / Math.max(1, n - 1);
    return `<svg class="sc-plot" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">
      ${mark.map((i) => `<rect class="sc-mark" x="${(X(i) - bw / 2).toFixed(1)}" y="${T}" width="${bw.toFixed(1)}" height="${h - T - B}"/>`).join('')}
      ${[0, 0.5, 1].map((k) => `<path class="sc-grid" d="M${L} ${Y(max * k)}H${w - R}"/><text x="${L - 8}" y="${Y(max * k) + 4}" text-anchor="end">${unit(max * k)}</text>`).join('')}
      ${series.filter((s) => s.area).map((s) => `<path class="sc-area ${s.cls}" d="${path(s)}V${Y(0)}H${X(0)}Z"/><path class="sc-none" d="M${X(last(s))} 0"/>`).join('')}
      ${hline ? `<path class="sc-hl" d="M${L} ${Y(hline[0])}H${w - R}"/>` : ''}
      ${vx == null ? '' : `<path class="sc-vl" d="M${X(vx)} ${T}V${h - B}"/>`}
      ${series.map((s) => `<path class="sc-line ${s.cls}" d="${path(s)}"/>`).join('')}
      ${hline ? `<text class="sc-hl-t" x="${L + 6}" y="${Y(hline[0]) - 6}">${hline[1]}</text>` : ''}
      ${xs.map(([i, t, a]) => `<text x="${X(i)}" y="${h - 8}" text-anchor="${a || 'middle'}">${t}</text>`).join('')}</svg>`;
  }

  /* Pola naik turun yang tetap, supaya hasil simulasi bisa diulang. */
  const WAVE = [0.1, -0.3, 0.4, -0.1, 0.6, -0.5, 0.2, 0.5, -0.4, 0.1, -0.2, 0.7, -0.6, 0.3, 0, 0.5, -0.3, 0.4, -0.5, 0.2];
  const SALES = {
    stabil: [102, 97, 105, 99, 94, 103, 108, 96, 101, 98, 104, 100],
    naik: [80, 88, 93, 102, 108, 117, 124, 131, 140, 146, 155, 163],
    musim: [90, 84, 96, 128, 152, 118, 92, 86, 94, 131, 156, 121],
  };
  const MONTH = [[0, 'Jan', 'start'], [3, 'Apr'], [6, 'Jul'], [9, 'Okt'], [12, 'Jan', 'end']];
  const PATTERN = [['stabil', 'Stabil'], ['naik', 'Naik terus'], ['musim', 'Musiman']];

  const NODES = [
    ['Petani', 'M12 21V10M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 10c0-4 2-6 6-6 0 4-2 6-6 6z'],
    ['Pabrik', 'M3 21V10l5 3v-3l5 3V5h4v16zM3 21h18M8 17h1M12 17h1'],
    ['Gudang', 'M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10'],
    ['Distributor', 'M2 16V7h11v9M13 10h4l4 3v3h-2M6 18a2 2 0 1 0 0-.1M16 18a2 2 0 1 0 0-.1M8 17h6'],
    ['Kedai', 'M4 10h16l-1-5H5zM5 10v11h14V10M10 21v-6h4v6'],
    ['Pembeli', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-7 8-7s8 3 8 7'],
  ];
  const FLOW = {
    barang: ['Memanen biji kopi lalu mengirimnya dalam karung.', 'Menyangrai biji kopi dan mengemasnya jadi bubuk.', 'Menyimpan kemasan jadi dan menyiapkan kiriman.', 'Membawa kopi ke banyak kedai di kotanya.', 'Menyeduh kopi dan menyajikannya.', 'Menerima segelas es kopi. Barang berhenti di sini.'],
    info: ['Memberi kabar kapan panen dan berapa hasilnya.', 'Menyusun jadwal produksi dari ramalan penjualan.', 'Mencatat stok dan memberi tahu bila menipis.', 'Meneruskan pesanan kedai dan status kiriman.', 'Mencatat penjualan harian. Catatan ini berguna untuk semua pihak di hulu.', 'Memesan, memberi ulasan, dan kadang komplain.'],
    uang: ['Menerima pembayaran hasil panen.', 'Membayar petani, menerima uang dari distributor.', 'Mengeluarkan biaya sewa, listrik, dan tenaga kerja.', 'Membayar pabrik, menagih kedai sesuai tempo.', 'Menerima uang pembeli, membayar distributor.', 'Membayar segelas kopi. Uang di rantai ini berawal dari sini.'],
  };
  const FLOW_DIR = { barang: 'Barang bergerak dari hulu ke hilir.', info: 'Informasi bergerak dua arah.', uang: 'Uang bergerak dari hilir ke hulu.' };

  const ORDER_ST = [['Beres', 'ok'], ['Telat', 'late'], ['Kurang', 'short'], ['Telat & kurang', 'both']];
  const ITEMS = [['Gula', 42], ['Kopi', 38], ['Susu', 30], ['Teh', 22], ['Mi', 18], ['Sabun', 12], ['Tisu', 9], ['Lilin', 4], ['Kuas', 3], ['Paku', 2], ['Lem', 2], ['Tali', 1]];
  const MIXED = [11, 6, 3, 8, 1, 10, 4, 0, 9, 2, 7, 5];
  // Rak 3 baris × 4 kolom, pintu di kiri bawah; jarak pulang pergi dengan 4 meter per kotak.
  const dist = (i) => ((i % 4) + (2 - Math.floor(i / 4)) + 1) * 8;
  const walk = (slots) => sum(slots.map((it, i) => ITEMS[it][1] * dist(i)));
  const BEST = []; // ITEMS sudah terurut dari yang paling sering diambil
  MIXED.map((_, i) => i).sort((a, b) => dist(a) - dist(b) || a - b).forEach((slot, item) => { BEST[slot] = item; });

  const range = (k, label, min, max, step, val, show = num) => ({ k, label, min, max, step, val, show: (v) => show(v) });
  const seg = (k, label, val, opts) => ({ k, label, val, opts });
  const days = (v) => `${v} hari`;

  function forecastView(w, xs, f, note) {
    const e = M.errors(xs, f);
    return {
      html: plot(w, { series: [{ y: xs, cls: 'c-a' }, { y: f, cls: 'c-b dash' }], xs: MONTH, label: 'Penjualan nyata dan ramalan' })
        + legend([['c-a', 'Penjualan nyata'], ['c-b', 'Ramalan']])
        + tiles([['Ramalan berikutnya', num(f[f.length - 1], 1)], ['MAD', num(e.mad, 1)], ['MAPE', pc(e.mape, 1)], ['Bias', signed(e.bias)]]),
      note,
    };
  }

  const SIMS = {
    alur: {
      title: 'Ikuti segelas es kopi', desc: 'Pilih alirannya, lalu klik tiap pelaku untuk melihat tugasnya.',
      ctrl: [seg('f', 'Aliran', 'barang', [['barang', 'Barang'], ['info', 'Informasi'], ['uang', 'Uang']])], init: { n: 0 },
      act(s, el) { s.n = Number(el.dataset.n); },
      view: (s) => ({
        html: `<div class="sc-flow is-${s.f}">${NODES.map(([name, d], i) => `${i ? '<span class="sc-arrow" aria-hidden="true"><i></i></span>' : ''}<button type="button" class="sc-node" data-n="${i}" aria-pressed="${s.n === i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${name}</button>`).join('')}</div>`,
        note: `<strong>${NODES[s.n][0]}.</strong> ${FLOW[s.f][s.n]} ${FLOW_DIR[s.f]}`,
      }),
    },
    bullwhip: {
      title: 'Lonjakan kecil di toko, guncangan di pabrik', desc: 'Penjualan naik sekali di minggu ke-4, lalu stabil. Lihat reaksi tiap pihak.',
      ctrl: [range('j', 'Penjualan naik', 5, 20, 5, 10, (v) => `${v}%`), range('L', 'Lead time', 1, 2, 1, 1, (v) => `${v} minggu`), { k: 'sh', label: 'Semua pihak melihat data penjualan toko', check: true, val: false }],
      view(s, w) {
        const r = M.bullwhip(s.j / 100, s.L, s.sh); const pk = r.map((y) => Math.max(...y));
        const top = Math.max(...M.bullwhip(s.j / 100, s.L, false).flat());
        return {
          html: plot(w, { series: [{ y: r[3], cls: 'c-r' }, { y: r[2], cls: 'c-b' }, { y: r[1], cls: 'c-g' }, { y: r[0], cls: 'c-a' }], top, xs: [[0, 'Minggu 1', 'start'], [3, 'Minggu 4'], [11, 'Minggu 12', 'end']], label: 'Pesanan tiap pihak per minggu' })
            + legend([['c-a', 'Pembeli'], ['c-g', 'Toko'], ['c-b', 'Distributor'], ['c-r', 'Pabrik']])
            + tiles([['Puncak pembeli', num(pk[0])], ['Puncak toko', num(pk[1])], ['Puncak distributor', num(pk[2])], ['Puncak pabrik', num(pk[3]), s.sh ? 'ok' : 'bad']]),
          note: s.sh ? `Semua melihat angka yang sama, jadi pesanan ke pabrik hanya naik ${pc(pk[3] / 100 - 1)}. Coba matikan lagi pilihannya.` : `Pembeli naik ${s.j}%, pabrik melihat lonjakan ${pc(pk[3] / 100 - 1)}. Tiap pihak menambah cadangan di atas cadangan orang lain.`,
        };
      },
    },
    stok: {
      title: 'Kapan harus pesan lagi?', desc: 'Simulasi 60 hari. Atur titik pesan ulang sampai tidak ada hari kosong, tanpa menumpuk terlalu banyak.',
      ctrl: [range('r', 'Titik pesan ulang', 0, 400, 10, 60), range('q', 'Jumlah sekali pesan', 100, 600, 20, 300), range('d', 'Terjual per hari', 5, 40, 1, 20), range('L', 'Lead time', 1, 10, 1, 5, days), { k: 'n', label: 'Penjualan naik turun', check: true, val: true }],
      view(s, w) {
        const dem = Array.from({ length: 60 }, (_, i) => Math.round(s.d * (1 + (s.n ? WAVE[i % WAVE.length] : 0))));
        const r = M.stock(dem, s.L, s.q, s.r); const need = s.d * s.L;
        return {
          html: plot(w, { series: [{ y: r.rows.map((x) => x.on), cls: 'c-a', area: true, step: true }], hline: [s.r, 'Pesan lagi di sini'], mark: r.rows.map((x, i) => (x.miss ? i : -1)).filter((i) => i >= 0), xs: [[0, 'Hari 1', 'start'], [29, 'Hari 30'], [59, 'Hari 60', 'end']], label: 'Stok di gudang selama 60 hari' })
            + tiles([['Hari kehabisan', num(r.out), r.out ? 'bad' : 'ok'], ['Tidak terlayani', `${num(r.lost)} unit`], ['Rata-rata stok', `${num(r.avg)} unit`], ['Kali pesan', num(r.orders)]]),
          note: r.out ? `Selama menunggu ${s.L} hari, rata-rata terjual ${num(need)} unit. Titik pesan ulangmu ${num(s.r)}${s.r < need ? ', jadi stok keburu habis.' : ', tetapi penjualan yang naik turun masih menembusnya. Tambahkan stok pengaman.'}` : `Aman. Kebutuhan selama menunggu ${num(need)} unit dan titik pesan ulangmu ${num(s.r)}${s.r > need * 1.8 + 20 ? '. Cadangannya besar sekali, coba turunkan pelan-pelan.' : '.'}`,
        };
      },
    },
    eoq: {
      title: 'Cari jumlah pesan paling hemat', desc: 'Geser jumlah pesan. Biaya pesan turun, biaya simpan naik, dan totalnya punya satu titik terendah.',
      ctrl: [range('q', 'Jumlah sekali pesan', 100, 2000, 20, 400), range('D', 'Permintaan setahun', 2000, 20000, 500, 10000), range('S', 'Biaya sekali pesan', 50000, 400000, 10000, 200000, rp), range('H', 'Biaya simpan per unit', 1000, 10000, 500, 4000, rp)],
      view(s, w) {
        const c = Array.from({ length: 96 }, (_, i) => M.cost(s.D, s.S, s.H, 100 + i * 20));
        const now = M.cost(s.D, s.S, s.H, s.q); const e = M.eoq(s.D, s.S, s.H); const best = M.cost(s.D, s.S, s.H, e);
        const near = now.total / best.total < 1.01;
        return {
          html: plot(w, { series: [{ y: c.map((x) => x.hold), cls: 'c-b' }, { y: c.map((x) => x.order), cls: 'c-g' }, { y: c.map((x) => x.total), cls: 'c-a' }], top: best.total * 2.4, vx: (s.q - 100) / 20, xs: [[0, '100 unit', 'start'], [45, '1.000'], [95, '2.000 unit', 'end']], unit: (v) => `${num(v / 1e6, 1)} jt`, label: 'Biaya setahun menurut jumlah pesan' })
            + legend([['c-a', 'Total'], ['c-g', 'Biaya pesan'], ['c-b', 'Biaya simpan']])
            + tiles([['Total setahun', rp(now.total), near ? 'ok' : ''], ['EOQ', `${num(e)} unit`], ['Biaya di titik EOQ', rp(best.total)], ['Kali pesan', num(s.D / s.q, 1)]]),
          note: near ? 'Ini dia. Di titik ini biaya pesan dan biaya simpan hampir sama besar.' : `${s.q < e ? 'Pesannya terlalu sedikit, jadi ongkos pesan membengkak.' : 'Pesannya terlalu banyak, jadi gudang menanggung biaya simpan.'} Kamu membayar ${rp(now.total - best.total)} lebih mahal per tahun dari titik terhemat.`,
        };
      },
    },
    aman: {
      title: 'Seberapa tebal stok pengaman?', desc: 'Kurva ini menggambarkan kemungkinan permintaan selama menunggu kiriman. Daerah berwarna adalah kejadian yang tertutup stokmu.',
      ctrl: [seg('z', 'Target layanan', '95', [['90', '90%'], ['95', '95%'], ['99', '99%']]), range('sd', 'Naik turun harian (σ)', 2, 30, 1, 10), range('L', 'Lead time', 1, 16, 1, 9, days)],
      view(s, w) {
        const z = Z[s.z]; const ss = M.safety(z, s.sd, s.L); const N = 121;
        const y = Array.from({ length: N }, (_, i) => 100 * Math.exp(-((-3 + (i / (N - 1)) * 6) ** 2) / 2));
        const cut = Math.round(((z + 3) / 6) * (N - 1));
        return {
          html: plot(w, { series: [{ y, cls: 'c-g' }, { y: y.map((v, i) => (i > cut ? null : v)), cls: 'c-a', area: true }], vx: cut, xs: [[0, 'Sepi', 'start'], [60, 'Rata-rata'], [120, 'Ramai sekali', 'end']], unit: () => '', label: `Kurva permintaan selama lead time, ${s.z}% tertutup` })
            + tiles([['Stok pengaman', `${num(ss)} unit`, 'ok'], ['Z', num(z, 2)], ['Peluang kehabisan', `${100 - Number(s.z)}%`], ['√ lead time', num(Math.sqrt(s.L), 2)]]),
          note: `${num(z, 2)} × ${s.sd} × √${s.L} = ${num(z * s.sd * Math.sqrt(s.L), 1)}, dibulatkan ke atas jadi ${num(ss)} unit. ${s.z === '99' ? `Dibanding target 95%, kamu menyimpan ${num(ss - M.safety(Z[95], s.sd, s.L))} unit lebih banyak untuk menutup 4% kejadian.` : 'Coba naikkan target ke 99% dan lihat tambahan stoknya.'}`,
        };
      },
    },
    abc: {
      title: 'Barang mana yang paling berharga?', desc: 'Sepuluh barang sebuah toko bangunan, diurutkan dari nilai pemakaian setahun. Geser batas kelas A.',
      ctrl: [range('a', 'Batas kelas A', 50, 90, 5, 80, (v) => `${v}%`)],
      view(s) {
        const r = M.abc([['Semen', 420], ['Besi', 260], ['Cat', 120], ['Keramik', 70], ['Pipa', 45], ['Triplek', 30], ['Paku', 20], ['Kuas', 15], ['Lem', 12], ['Amplas', 8]].map(([name, value]) => ({ name, value })), s.a / 100);
        const g = (c) => r.filter((x) => x.cls === c); const part = (c) => pc(sum(g(c).map((x) => x.share)));
        return {
          html: `<ul class="sc-bars">${r.map((x) => barRow(`k-${x.cls}`, x.name, x.value / r[0].value, `<b>${num(x.value)} jt</b><em>${pc(x.cum)}</em><strong>${x.cls}</strong>`)).join('')}</ul>`
            + tiles(['A', 'B', 'C'].map((c) => [`Kelas ${c}`, `${g(c).length} barang, ${part(c)}`])),
          note: `Mengawasi ketat ${g('A').length} barang kelas A berarti menjaga ${part('A')} nilai gudang. Persen di kanan adalah nilai kumulatif.`,
        };
      },
    },
    ramalan: {
      title: 'Menebak bulan depan dari rata-rata', desc: 'Ubah jumlah bulan yang dirata-rata, lalu bandingkan garis ramalan dengan penjualan nyata.',
      ctrl: [seg('p', 'Pola penjualan', 'stabil', PATTERN), range('n', 'Rata-rata dari', 2, 6, 1, 3, (v) => `${v} bulan`)],
      view: (s, w) => forecastView(w, SALES[s.p], M.movingAvg(SALES[s.p], s.n), { stabil: 'Pola stabil cocok dengan moving average. Makin banyak bulan, garisnya makin halus.', naik: 'Penjualan naik terus, jadi ramalan selalu tertinggal di bawah. Bias yang positif adalah tandanya.', musim: 'Puncak musiman tidak tertangkap: ramalan baru naik setelah puncaknya lewat.' }[s.p]),
    },
    halus: {
      title: 'Seberapa cepat ramalan ikut berubah?', desc: 'Alpha besar berarti ramalan lebih percaya data terbaru. Alpha kecil berarti lebih tenang.',
      ctrl: [seg('p', 'Pola penjualan', 'naik', PATTERN), range('a', 'Alpha', 0.1, 0.9, 0.1, 0.3, (v) => num(v, 1))],
      view(s, w) {
        const xs = SALES[s.p]; const mad = (a) => M.errors(xs, M.smooth(xs, a)).mad;
        const best = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => k / 10).reduce((a, b) => (mad(b) < mad(a) ? b : a));
        return forecastView(w, xs, M.smooth(xs, s.a), `Untuk pola ini, MAD terkecil ada di alpha ${num(best, 1)}. ${Math.abs(best - s.a) < 0.01 ? 'Kamu sudah di sana.' : 'Coba geser ke sana.'}`);
      },
    },
    otif: {
      title: 'Hitung OTIF dari papan kiriman', desc: 'Klik sebuah pesanan untuk mengubah statusnya. Tiap pesanan berisi 10 dus, yang kurang hanya terkirim 8.',
      ctrl: [], init: { o: [0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 2, 0] },
      act(s, el) { const i = Number(el.dataset.n); s.o[i] = (s.o[i] + 1) % 4; },
      view(s) {
        const n = s.o.length; const t = s.o.filter((x) => x === 0 || x === 2).length; const f = s.o.filter((x) => x < 2).length; const both = s.o.filter((x) => !x).length;
        const fill = (f * 10 + (n - f) * 8) / (n * 10);
        return {
          html: `<div class="sc-orders">${s.o.map((x, i) => `<button type="button" class="is-${ORDER_ST[x][1]}" data-n="${i}"><small>Pesanan ${i + 1}</small>${ORDER_ST[x][0]}</button>`).join('')}</div>`
            + tiles([['Tepat waktu', pc(t / n)], ['Lengkap', pc(f / n)], ['OTIF', pc(both / n), both / n >= 0.9 ? 'ok' : 'bad'], ['Fill rate', pc(fill, 1)]]),
          note: `${both} dari ${n} pesanan tepat waktu sekaligus lengkap. ${fill - both / n > 0.1 ? `Fill rate ${pc(fill, 1)} terlihat bagus, padahal hanya ${pc(both / n)} pesanan yang benar-benar beres.` : 'Ubah beberapa pesanan jadi "Kurang" dan lihat OTIF turun jauh lebih cepat dari fill rate.'}`,
        };
      },
    },
    putar: {
      title: 'Berapa lama modal tertahan di gudang?', desc: 'Satu kotak mewakili satu putaran stok dalam setahun.',
      ctrl: [range('c', 'HPP setahun', 300, 2400, 50, 1200, (v) => `Rp${num(v)} jt`), range('i', 'Rata-rata persediaan', 50, 600, 10, 200, (v) => `Rp${num(v)} jt`)],
      view(s) {
        const t = M.turnover(s.c, s.i);
        return {
          html: turnBoxes(t.turns)
            + tiles([['Perputaran', `${num(t.turns, 1)} kali`], ['Hari persediaan', `${num(t.days)} hari`], ['Bila stok turun 20%', `${num(t.turns / 0.8, 1)} kali`]]),
          note: `Barang rata-rata menginap ${num(t.days)} hari sebelum terjual. Mengurangi stok 20% membebaskan modal Rp${num(s.i * 0.2)} juta, asal pelanggan tidak sampai kehabisan.`,
        };
      },
    },
    gudang: {
      title: 'Tata rak supaya langkahnya pendek', desc: 'Klik dua rak untuk menukar isinya. Angka di rak adalah berapa kali barang itu diambil per hari.',
      ctrl: [], init: { s: MIXED, pick: -1 },
      act(s, el) {
        if (el.dataset.do) { s.s = (el.dataset.do === 'best' ? BEST : MIXED).slice(); s.pick = -1; return; }
        const i = Number(el.dataset.n);
        if (s.pick < 0) s.pick = i; else { [s.s[s.pick], s.s[i]] = [s.s[i], s.s[s.pick]]; s.pick = -1; }
      },
      view(s) {
        const now = walk(s.s); const best = walk(BEST);
        return {
          html: `<div class="sc-wh"><div class="sc-racks">${s.s.map((it, i) => `<button type="button" class="h${ITEMS[it][1] >= 22 ? 3 : ITEMS[it][1] >= 9 ? 2 : 1}" data-n="${i}" aria-pressed="${s.pick === i}"><b>${ITEMS[it][0]}</b><span>${ITEMS[it][1]}×</span></button>`).join('')}</div><p class="sc-door">Pintu keluar</p></div>
            <p class="vz-ctrl"><button type="button" class="vz-chip" data-do="best">Tata otomatis</button><button type="button" class="vz-chip" data-do="mix">Ulang dari awal</button></p>`
            + tiles([['Jalan per hari', `${num(now / 1000, 2)} km`, now === best ? 'ok' : ''], ['Susunan terbaik', `${num(best / 1000, 2)} km`], ['Hemat dari awal', pc(1 - now / walk(MIXED))]]),
          note: now === best ? 'Barang paling laku sudah paling dekat pintu. Tidak ada susunan yang lebih pendek.' : s.pick >= 0 ? `${ITEMS[s.s[s.pick]][0]} dipilih. Klik rak lain untuk menukar tempatnya.` : 'Cari barang berangka besar yang jauh dari pintu, lalu tukar dengan barang berangka kecil di dekat pintu.',
        };
      },
    },
    truk: {
      title: 'Truk penuh berat atau penuh ruang?', desc: 'Truk ini kuat 2.000 kg dan ruangnya 10 m³. Batas yang tercapai lebih dulu menentukan muatannya.',
      ctrl: [range('kg', 'Berat per dus', 2, 40, 1, 8, (v) => `${v} kg`), range('l', 'Ukuran per dus', 20, 200, 5, 80, (v) => `${v} liter`), range('c', 'Ongkos sekali jalan', 400000, 2000000, 50000, 900000, rp)],
      view(s) {
        const n = M.load(2000, 10, s.kg, s.l / 1000); const kg = (n * s.kg) / 2000; const vol = (n * s.l) / 10000;
        return {
          html: truck(n, kg, vol)
            + tiles([['Muat', `${num(n)} dus`], ['Ongkos per dus', rp(s.c / n)], ['Yang habis dulu', kg > vol ? 'Berat' : 'Ruang']]),
          note: Math.abs(kg - vol) < 0.08 ? 'Seimbang. Berat dan ruang habis hampir bersamaan, jadi tidak ada kapasitas yang terbuang.' : kg > vol ? `Truk sudah mentok di berat, padahal ruangnya masih kosong ${pc(1 - vol)}. Campur dengan barang ringan.` : `Ruang sudah penuh, padahal truk masih kuat ${num(2000 * (1 - kg))} kg lagi. Perkecil kemasan atau campur dengan barang berat.`,
        };
      },
    },
    pemasok: {
      title: 'Pemasok mana yang menang?', desc: 'Nilainya tetap, bobotnya kamu yang tentukan. Lihat juaranya berganti saat prioritas berubah.',
      ctrl: [range('p', 'Bobot harga', 0, 10, 1, 5), range('m', 'Bobot mutu', 0, 10, 1, 3), range('t', 'Bobot ketepatan waktu', 0, 10, 1, 2)],
      view(s) {
        const rows = [['Sumber Jaya', [90, 65, 70]], ['Mitra Kemas', [70, 90, 80]], ['Tiga Putra', [75, 72, 95]]].map(([n, v]) => ({ n, v, x: M.score(v, [s.p, s.m, s.t]) })).sort((a, b) => b.x - a.x);
        const gap = rows[0].x - rows[1].x;
        return {
          html: `<ul class="sc-bars sc-bars--2">${rows.map((r, i) => barRow(i ? 'k-C' : 'k-A', r.n, r.x / 100, `<b>${num(r.x, 1)}</b>`)).join('')}</ul>${table(['Pemasok', 'Harga', 'Mutu', 'Tepat waktu'], rows.map((r) => [r.n, ...r.v]))}`,
          note: !(s.p + s.m + s.t) ? 'Semua bobot nol, jadi belum ada yang dinilai. Naikkan salah satunya.' : `${rows[0].n} unggul dengan nilai ${num(rows[0].x, 1)}, selisih ${num(gap, 1)} dari ${rows[1].n}. ${gap < 2 ? 'Selisih setipis ini sebaiknya diputuskan dengan kunjungan atau pesanan percobaan.' : 'Sepakati bobot sebelum melihat nilai, supaya tidak memihak.'}`,
        };
      },
    },
    leher: {
      title: 'Cari leher botolnya', desc: 'Kapasitas empat tahap produksi kaus, dalam potong per jam. Naikkan salah satu dan lihat apakah hasilnya ikut naik.',
      ctrl: [['a', 'Potong', 90], ['b', 'Jahit', 45], ['c', 'Setrika', 80], ['d', 'Kemas', 100]].map(([k, t, v]) => range(k, t, 20, 120, 5, v)),
      view(s) {
        const st = [['Potong', s.a], ['Jahit', s.b], ['Setrika', s.c], ['Kemas', s.d]]; const min = Math.min(...st.map((x) => x[1])); const slow = st.filter((x) => x[1] === min).map((x) => x[0]).join(' dan ');
        return {
          html: `<div class="sc-line4">${st.map(([n, v]) => `<div class="${v === min ? 'is-min' : ''}"><span class="sc-pipe"><i style="height:${((v / 120) * 100).toFixed(0)}%"></i></span><b>${n}</b><small>${v}/jam<br>terpakai ${pc(min / v)}</small></div>`).join('')}</div>`
            + tiles([['Hasil per jam', `${min} potong`], ['Hasil 8 jam', `${num(min * 8)} potong`], ['Leher botol', slow]]),
          note: `${slow} paling lambat, jadi seluruh jalur hanya menghasilkan ${min} potong per jam. Menambah kapasitas tahap lain hanya menambah tumpukan barang setengah jadi.`,
        };
      },
    },
    mrp: {
      title: 'Pesanan meja, belanja bautnya berapa?', desc: 'Satu meja butuh 1 papan, 4 kaki, dan 16 baut. Stok yang ada dipakai lebih dulu.',
      ctrl: [range('o', 'Pesanan meja', 10, 200, 5, 60), range('m', 'Meja jadi di gudang', 0, 50, 5, 10), range('k', 'Stok kaki', 0, 300, 10, 80), range('b', 'Stok baut', 0, 1000, 50, 300)],
      view(s) {
        const make = M.net(s.o, s.m); const rows = [['Papan', 1, 0], ['Kaki', 4, s.k], ['Baut', 16, s.b]].map(([n, q, have]) => [n, q, make * q, have, M.net(make * q, have)]);
        return {
          html: table(['Komponen', 'Per meja', 'Kebutuhan kotor', 'Stok', 'Kebutuhan bersih'], rows.map((r) => [r[0], ...r.slice(1).map((v) => num(v))]))
            + tiles([['Meja dirakit', num(make)], ['Kaki dibeli', num(rows[1][4])], ['Baut dibeli', num(rows[2][4])]]),
          note: `Kurangi dulu meja jadi: ${s.o} − ${s.m}, berarti ${make} meja perlu dirakit. Baru kalikan dengan isi resepnya, lalu kurangi stok komponen.`,
        };
      },
    },
    hub: {
      title: 'Kirim langsung atau lewat gudang transit?', desc: 'Hitung garisnya. Tiap garis adalah satu rute yang harus dijalankan.',
      ctrl: [seg('m', 'Cara kirim', 'langsung', [['langsung', 'Langsung'], ['hub', 'Lewat transit']]), range('p', 'Jumlah pemasok', 2, 5, 1, 4), range('t', 'Jumlah toko', 2, 8, 1, 6)],
      view(s, w) {
        const h = 230; const spot = (x, n) => Array.from({ length: n }, (_, i) => [x, 26 + ((i + 0.5) * (h - 36)) / n]);
        const P = spot(34, s.p); const Q = spot(w - 34, s.t); const C = [w / 2, h / 2 + 8]; const isHub = s.m === 'hub';
        const ln = (a, b) => `<path class="sc-route" d="M${a[0]} ${a[1].toFixed(1)}L${b[0]} ${b[1].toFixed(1)}"/>`;
        const lines = isHub ? [...P.map((p) => ln(p, C)), ...Q.map((q) => ln(C, q))] : P.flatMap((p) => Q.map((q) => ln(p, q)));
        const direct = s.p * s.t; const via = s.p + s.t;
        return {
          html: `<svg class="sc-plot" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${lines.length} rute">${lines.join('')}${P.map(([a, b]) => `<rect class="sc-fill c-a" x="${a - 10}" y="${b - 10}" width="20" height="20" rx="5"/>`).join('')}${Q.map(([a, b]) => `<circle class="sc-fill c-b" cx="${a}" cy="${b}" r="10"/>`).join('')}${isHub ? `<rect class="sc-fill c-r" x="${C[0] - 20}" y="${C[1] - 20}" width="40" height="40" rx="10"/>` : ''}<text x="6" y="14">Pemasok</text><text x="${w - 6}" y="14" text-anchor="end">Toko</text>${isHub ? `<text x="${C[0]}" y="${C[1] - 28}" text-anchor="middle">Transit</text>` : ''}</svg>`
            + tiles([['Rute sekarang', num(lines.length)], ['Langsung', `${s.p} × ${s.t} = ${direct}`], ['Lewat transit', `${s.p} + ${s.t} = ${via}`]]),
          note: via < direct ? `Lewat transit cukup ${via} rute, lebih sedikit ${direct - via}. Tiap truk juga lebih penuh karena muatannya digabung.` : 'Dengan titik sesedikit ini, transit belum mengurangi rute. Kirim langsung lebih cepat.',
        };
      },
    },
    kas: {
      title: 'Berapa hari uangmu terikat?', desc: 'Uang keluar saat pemasok dibayar dan kembali saat pelanggan melunasi.',
      ctrl: [range('i', 'Barang menginap di gudang', 5, 120, 5, 60, days), range('r', 'Pelanggan baru membayar', 0, 90, 5, 30, days), range('p', 'Tempo dari pemasok', 0, 90, 5, 45, days)],
      view(s) {
        const all = s.i + s.r; const c = all - s.p; const span = Math.max(all, s.p);
        const part = (cls, v, t) => (v > 0 ? `<i class="${cls}" style="width:${((v / span) * 100).toFixed(1)}%">${v / span > 0.22 ? t : ''}</i>` : '');
        return {
          html: `<div class="sc-cash"><div>${part('c-a', s.i, 'Di gudang')}${part('c-b', s.r, 'Belum dibayar')}</div><div>${part('c-g', s.p, 'Tempo pemasok')}${part('c-r', c, 'Uang sendiri')}</div></div>`
            + legend([['c-a', 'Di gudang'], ['c-b', 'Menunggu pelanggan'], ['c-g', 'Tempo pemasok'], ['c-r', 'Pakai uang sendiri']])
            + tiles([['Siklus kas', `${num(c)} hari`, c <= 0 ? 'ok' : ''], ['Hitungannya', `${s.i} + ${s.r} − ${s.p}`]]),
          note: c > 0 ? `Selama ${c} hari kamu membiayai barang dengan uang sendiri. Percepat penjualan, percepat tagihan, atau minta tempo lebih panjang.` : 'Uang pelanggan masuk sebelum atau tepat saat pemasok harus dibayar, jadi modal kerjanya ringan.',
        };
      },
    },
  };

  let uid = 0;
  function mount(host, cfg) {
    const { type, ask, ...over } = typeof cfg === 'string' ? { type: cfg } : cfg;
    const sim = SIMS[type]; const id = `sc${++uid}`;
    const s = { ...JSON.parse(JSON.stringify(sim.init || {})), ...Object.fromEntries(sim.ctrl.map((c) => [c.k, c.val])), ...over };
    const ctrl = (c) => (c.opts
      ? `<div class="sc-c"><span class="vz-lbl" id="${id}-${c.k}">${c.label}</span><div class="vz-seg" role="group" aria-labelledby="${id}-${c.k}">${c.opts.map(([v, t]) => `<button type="button" class="vz-chip" data-k="${c.k}" data-v="${v}" aria-pressed="${s[c.k] === v}">${t}</button>`).join('')}</div></div>`
      : c.check ? `<label class="vz-check"><input type="checkbox" data-k="${c.k}"${s[c.k] ? ' checked' : ''}>${c.label}</label>`
        : `<label class="sc-c sc-r"><span>${c.label}<output>${c.show(s[c.k])}</output></span><input type="range" aria-label="${c.label}" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${s[c.k]}" aria-valuetext="${c.show(s[c.k])}"></label>`);
    host.innerHTML = `<div class="vz-head"><h3>${esc(ask || sim.title)}</h3><p class="vz-d">${sim.desc}</p></div>
      ${sim.ctrl.length ? `<div class="sc-ctrl">${sim.ctrl.map(ctrl).join('')}</div>` : ''}
      <div class="sc-stage"></div><p class="vz-note" aria-live="polite"></p>`;
    const stage = host.querySelector('.sc-stage'); const note = host.querySelector('.vz-note');
    let width = 0;
    function draw() {
      width = Math.max(240, Math.floor(stage.clientWidth || 560));
      const at = stage.contains(document.activeElement) ? document.activeElement.dataset : null;
      const v = sim.view(s, width);
      stage.innerHTML = v.html; note.innerHTML = v.note;
      // Papan digambar ulang tiap klik; fokus keyboard dikembalikan ke tombol yang sama.
      const el = at && stage.querySelector(at.do ? `[data-do="${at.do}"]` : `[data-n="${at.n}"]`);
      if (el) el.focus({ preventScroll: true });
    }
    host.oninput = (e) => {
      const el = e.target; const c = sim.ctrl.find((x) => x.k === el.dataset.k);
      if (!c) return;
      s[c.k] = c.check ? el.checked : Number(el.value);
      if (!c.check) { el.previousElementSibling.querySelector('output').textContent = c.show(s[c.k]); el.setAttribute('aria-valuetext', c.show(s[c.k])); }
      draw();
    };
    host.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.v !== undefined) {
        s[b.dataset.k] = b.dataset.v;
        host.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      } else sim.act(s, b);
      draw();
    };
    draw();
    new ResizeObserver(() => { if (stage.clientWidth && Math.abs(stage.clientWidth - width) > 4) draw(); }).observe(stage);
  }

  /* ---------- Kalkulator: pengguna memasukkan angkanya sendiri ---------- */
  const F = (k, label, unit, val, zero = false) => ({ k, label, unit, val, zero });
  /** "1.250,5" → 1250.5; titik ribuan dibuang, koma jadi desimal. Titik tunggal seperti 0.08 tetap desimal. */
  const parse = (t) => { const s = String(t).trim(); return s === '' ? NaN : Number(/,/.test(s) || /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s); };
  const stop = (msg) => { throw new Error(msg); };
  /** Angka uang untuk sumbu grafik, dibuat pendek supaya muat. */
  const ringkas = (v) => (v >= 1e9 ? `${num(v / 1e9, 1)} M` : v >= 1e6 ? `${num(v / 1e6, 1)} jt` : v >= 1e3 ? `${num(v / 1e3, 1)} rb` : num(v));
  const truck = (n, kg, vol) => `<div class="sc-truck"><div class="sc-cargo"><i style="height:${(vol * 100).toFixed(1)}%"></i><span>${num(n)} dus</span></div><svg viewBox="0 0 60 90" aria-hidden="true"><path d="M2 26h30l22 26v30H2z"/><path class="g" d="M10 35h18l15 18H10z"/></svg></div>
            <ul class="sc-bars sc-bars--2">${barRow('k-A', 'Berat terpakai', kg, `<b>${pc(kg)}</b>`)}${barRow('k-B', 'Ruang terpakai', vol, `<b>${pc(vol)}</b>`)}</ul>`;
  const turnBoxes = (turns) => { const full = Math.floor(clean(turns)); return `<div class="sc-turns" role="img" aria-label="${num(turns, 1)} putaran setahun">${Array.from({ length: Math.ceil(clean(turns)) }, (_, i) => `<i style="flex-grow:${i < full ? 1 : (turns - full).toFixed(2)}">${i < full && full <= 12 ? i + 1 : ''}</i>`).join('')}</div>`; };
  const CALC = [
    {
      id: 'eoq', name: 'Jumlah pesan (EOQ)', ask: 'Sekali pesan sebaiknya berapa?', lesson: 'eoq',
      fields: [F('D', 'Permintaan setahun', 'unit', 7200), F('S', 'Biaya sekali pesan', 'Rp', 125000), F('H', 'Biaya simpan per unit setahun', 'Rp', 5000)],
      run({ D, S, H }, w) {
        const q = M.eoq(D, S, H); const in2 = num((2 * D * S) / H, 1);
        // Kurva dari 0,25 sampai 3 kali EOQ; titik ke-24 tepat di EOQ.
        const c = Array.from({ length: 89 }, (_, i) => M.cost(D, S, H, q * (0.25 + i / 32)));
        const pic = plot(w, { series: [{ y: c.map((x) => x.hold), cls: 'c-b' }, { y: c.map((x) => x.order), cls: 'c-g' }, { y: c.map((x) => x.total), cls: 'c-a' }], top: c[24].total * 2.3, vx: 24, xs: [[24, `${num(q)} unit`], [88, `${num(q * 3)} unit`, 'end']], unit: ringkas, label: 'Biaya setahun menurut jumlah sekali pesan' })
          + legend([['c-a', 'Total biaya setahun'], ['c-g', 'Biaya pesan'], ['c-b', 'Biaya simpan']]);
        return { pic, main: `${num(q)} unit sekali pesan`, tiles: [['Pesan setahun', `${num(D / q, 1)} kali`], ['Jarak antarpesanan', `${num((365 * q) / D)} hari`], ['Biaya pesan + simpan', rp(M.cost(D, S, H, q).total)]], steps: [`2 × ${num(D)} × ${num(S)} ÷ ${num(H)} = ${in2}`, `√${in2} = ${num(q, 1)}`], tip: 'Bulatkan ke isi dus atau minimum pembelian pemasok. Selisih kecil dari EOQ hampir tidak mengubah biaya.' };
      },
    },
    {
      id: 'rop', name: 'Titik pesan ulang', ask: 'Kapan harus pesan lagi?', lesson: 'rop',
      fields: [F('d', 'Terjual rata-rata per hari', 'unit', 20), F('L', 'Lead time pemasok', 'hari', 4), F('sd', 'Simpangan baku penjualan harian', 'unit', 5, true), { k: 'z', label: 'Target layanan', opts: [['90', '90%'], ['95', '95%'], ['99', '99%']], val: '95' }],
      run({ d, L, sd, z }, w) {
        const ss = M.safety(Z[z], sd, L);
        const y = Array.from({ length: 121 }, (_, i) => 100 * Math.exp(-((-3 + i / 20) ** 2) / 2)); const cut = Math.round((Z[z] + 3) * 20);
        // Tanpa simpangan baku tidak ada sebaran yang bisa digambar.
        const pic = !sd ? '' : plot(w, { series: [{ y, cls: 'c-g' }, { y: y.map((v, i) => (i > cut ? null : v)), cls: 'c-a', area: true }], vx: cut, xs: [[0, 'Sepi', 'start'], [60, num(d * L)], [cut, num(M.rop(d, L, ss))]], unit: () => '', label: `Kebutuhan selama menunggu kiriman, ${z}% tertutup stok` })
          + legend([['c-a', `Kebutuhan yang tertutup stok (${z}%)`], ['c-g', `Kemungkinan kehabisan (${100 - Number(z)}%)`]]);
        return { pic, main: `Pesan saat stok tinggal ${num(M.rop(d, L, ss))} unit`, tiles: [['Stok pengaman', `${num(ss)} unit`], ['Terpakai selama menunggu', `${num(d * L, 1)} unit`], ['Peluang kehabisan', `${100 - Number(z)}%`]], steps: [`Stok pengaman = ${num(Z[z], 2)} × ${num(sd, 2)} × √${num(L, 1)} = ${num(Z[z] * sd * Math.sqrt(L), 1)}, dibulatkan ke atas ${num(ss)}`, `Titik pesan ulang = ${num(d, 1)} × ${num(L, 1)} + ${num(ss)} = ${num(d * L + ss, 1)}`], tip: 'Simpangan baku bisa dihitung di Excel dengan =STDEV.S() dari penjualan harianmu.' };
      },
    },
    {
      id: 'abc', name: 'Kelas ABC', ask: 'Barang mana yang harus diawasi ketat?', lesson: 'abc',
      text: ['list', 'Satu barang per baris: nama, lalu nilai pemakaian setahun', 'Semen 420\nBesi 260\nCat 120\nKeramik 70\nPipa 45\nPaku 20\nKuas 15'],
      run({ list }) {
        const items = list.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
          const m = /^(.*?)[\s;:\t]+([\d.,]+)$/.exec(l); const value = m ? parse(m[2]) : NaN;
          if (!(value >= 0)) stop(`Baris ${i + 1} belum terbaca. Tulis seperti: Semen 420`);
          return { name: m[1], value };
        });
        if (items.length < 2) stop('Masukkan minimal dua barang.');
        if (!sum(items.map((x) => x.value))) stop('Nilai semua barang nol, jadi tidak ada yang bisa diurutkan.');
        const r = M.abc(items); const g = (c) => r.filter((x) => x.cls === c);
        const atas = r.slice(0, 10);
        const pic = `<ul class="sc-bars">${atas.map((x) => barRow(`k-${x.cls}`, x.name, x.value / r[0].value, `<b>${pc(x.share)}</b><em>${pc(x.cum)}</em><strong>${x.cls}</strong>`)).join('')}</ul>${r.length > 10 ? '<p class="cl-pic-n">Sepuluh barang teratas. Sisanya ada di tabel.</p>' : ''}`;
        return { pic, main: `${g('A').length} dari ${r.length} barang masuk kelas A`, tiles: ['A', 'B', 'C'].map((c) => [`Kelas ${c}`, `${g(c).length} barang, ${pc(sum(g(c).map((x) => x.share)))}`]), extra: table(['Barang', 'Nilai', 'Kumulatif', 'Kelas'], r.map((x) => [x.name, num(x.value, 2), pc(x.cum, 1), x.cls])), tip: 'Batas yang dipakai 80% dan 95%. Nilai pemakaian = jumlah terpakai setahun × harga beli.' };
      },
    },
    {
      id: 'ramal', name: 'Ramalan penjualan', ask: 'Bulan depan kira-kira terjual berapa?', lesson: 'moving-average',
      text: ['xs', 'Penjualan per periode, dari yang terlama', '120 135 128 142 150 147 158 163'],
      fields: [F('n', 'Rata-rata dari', 'periode', 3)],
      run({ xs, n }, w) {
        const d = xs.split(/[\s;]+/).filter(Boolean).map(parse);
        if (d.some((x) => !(x >= 0))) stop('Ada isian yang bukan angka. Pisahkan tiap angka dengan spasi atau baris baru.');
        if (!Number.isInteger(n)) stop('Jumlah periode harus bilangan bulat.');
        if (d.length <= n) stop(`Butuh minimal ${n + 1} angka untuk rata-rata ${n} periode.`);
        const f = M.movingAvg(d, n); const e = M.errors(d, f); const next = num(f[f.length - 1], 1);
        return { main: `Ramalan berikutnya ${next}`, tiles: [['MAD', num(e.mad, 1)], ['MAPE', e.mape == null ? 'ada nilai nol' : pc(e.mape, 1)], ['Bias', signed(e.bias)]], extra: plot(w, { series: [{ y: d, cls: 'c-a' }, { y: f, cls: 'c-b dash' }], xs: [[0, 'Awal', 'start'], [d.length, 'Berikutnya', 'end']], label: 'Penjualan dan ramalan' }) + legend([['c-a', 'Penjualan nyata'], ['c-b', 'Ramalan']]), steps: [`(${d.slice(-n).map((x) => num(x, 1)).join(' + ')}) ÷ ${n} = ${next}`], tip: e.mad && e.bias > e.mad * 0.8 ? 'Ramalanmu hampir selalu di bawah penjualan nyata. Kemungkinan ada tren naik, jadi tambahkan penyesuaian.' : e.mad && e.bias < -e.mad * 0.8 ? 'Ramalanmu hampir selalu di atas penjualan nyata. Kemungkinan penjualan sedang menurun.' : 'Coba beberapa nilai periode, lalu pakai yang MAD-nya paling kecil.' };
      },
    },
    {
      id: 'putar', name: 'Perputaran stok', ask: 'Barang menginap berapa hari?', lesson: 'perputaran',
      fields: [F('c', 'HPP setahun', 'Rp', 900000000), F('a', 'Persediaan awal tahun', 'Rp', 140000000, true), F('b', 'Persediaan akhir tahun', 'Rp', 160000000, true)],
      run({ c, a, b }) {
        const avg = (a + b) / 2; if (!avg) stop('Persediaan awal dan akhir tidak boleh dua-duanya nol.');
        const t = M.turnover(c, avg);
        return { pic: t.turns >= 0.05 && t.turns <= 60 ? turnBoxes(t.turns) : '', main: `Berputar ${num(t.turns, 1)} kali setahun`, tiles: [['Hari persediaan', `${num(t.days, 1)} hari`], ['Rata-rata persediaan', rp(avg)]], steps: [`Rata-rata = (${rp(a)} + ${rp(b)}) ÷ 2 = ${rp(avg)}`, `Perputaran = ${rp(c)} ÷ ${rp(avg)} = ${num(t.turns, 2)}`, `Hari persediaan = 365 ÷ ${num(t.turns, 2)} = ${num(t.days, 1)}`], tip: 'Bandingkan dengan tahun lalu atau toko sejenis. Angka yang wajar untuk sayur dan untuk furnitur sangat berbeda.' };
      },
    },
    {
      id: 'truk', name: 'Muatan truk', ask: 'Satu truk muat berapa dus?', lesson: 'muatan',
      fields: [F('K', 'Daya angkut truk', 'kg', 2000), F('V', 'Ruang truk', 'm³', 10), F('k', 'Berat per dus', 'kg', 8), F('v', 'Ukuran per dus', 'm³', '0,08'), F('c', 'Ongkos sekali jalan', 'Rp', 900000)],
      run({ K, V, k, v, c }) {
        const n = M.load(K, V, k, v); if (!n) stop('Satu dus saja tidak muat. Periksa lagi berat dan ukurannya.');
        return { pic: truck(n, (n * k) / K, (n * v) / V), main: `Muat ${num(n)} dus`, tiles: [['Ongkos per dus', rp(c / n)], ['Berat terpakai', pc((n * k) / K)], ['Ruang terpakai', pc((n * v) / V)]], steps: [`Batas berat: ${num(K, 1)} ÷ ${num(k, 2)} = ${num(Math.floor(clean(K / k)))} dus`, `Batas ruang: ${num(V, 2)} ÷ ${num(v, 4)} = ${num(Math.floor(clean(V / v)))} dus`, 'Ambil yang lebih kecil.'], tip: 'Bentuk dus membuat ruang tidak bisa terisi sempurna, jadi siapkan ruang lebih saat merencanakan muatan.' };
      },
    },
  ];

  global.ScmMath = M;
  global.ScmViz = { mount, CALC, parse, num, tiles, types: Object.keys(SIMS), view: (t, s, w) => SIMS[t].view(s, w), defaults: (t) => ({ ...(SIMS[t].init || {}), ...Object.fromEntries(SIMS[t].ctrl.map((c) => [c.k, c.val])) }) };
})(typeof window !== 'undefined' ? window : globalThis);
