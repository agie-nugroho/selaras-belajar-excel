/*
 * Ilustrasi materi: SVG yang digambar dari kode, memakai palet situs.
 * Dipasang lewat <figure class="fig" data-fig="nama"></figure>.
 */
(function (global) {
  'use strict';

  const XL = global.XL || (global.XL = {});

  const C = {
    ink: '#14201A', ink2: '#3B4741', ink3: '#5B6862', line: '#D2CDC0', grid: '#E3DFD5',
    head: '#F1EFE9', surf: '#FFFFFF', paper: '#F7F5F0', paper2: '#EFECE4',
    acc: '#0F5A3C', deep: '#0B3D2A', lime: '#C8F169', soft: '#E6F1EA', mint: '#CFE8D9', accLine: '#A9CFB9',
    tgt: '#FBFBE8', red: '#A3392B', redSoft: '#F9E8E4', blue: '#2563C9', blueSoft: '#E6EEFB',
    orange: '#C2410C', orangeSoft: '#FBEBDD', purple: '#7C3AED', purpleSoft: '#EFE8FD', amber: '#8A5A12',
  };

  let uid = 0;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- Primitif ---------- */

  function t(x, y, str, o = {}) {
    const a = [`x="${x}"`, `y="${y}"`];
    if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
    a.push(`font-size="${o.size || 13}"`);
    if (o.w) a.push(`font-weight="${o.w}"`);
    a.push(`fill="${o.fill || C.ink}"`);
    if (o.mono) a.push('class="m"');
    if (o.italic) a.push('font-style="italic"');
    return `<text ${a.join(' ')}>${o.raw ? str : esc(str)}</text>`;
  }
  function r(x, y, w, h, o = {}) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 0}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 1}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  }
  function ln(x1, y1, x2, y2, o = {}) {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.stroke || C.ink3}" stroke-width="${o.sw || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.arrow ? ` marker-end="url(#${o.arrow})"` : ''} stroke-linecap="round"/>`;
  }
  function path(d, o = {}) {
    return `<path d="${d}" fill="${o.fill || 'none'}" stroke="${o.stroke || C.ink3}" stroke-width="${o.sw || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.arrow ? ` marker-end="url(#${o.arrow})"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function pill(x, y, str, o = {}) {
    const size = o.size || 12;
    const w = o.width || Math.round(str.length * size * (o.mono ? 0.62 : 0.56) + 18);
    const h = size + 12;
    const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
    return r(x0, y, w, h, { rx: h / 2, fill: o.fill || C.lime, stroke: o.stroke }) + t(x0 + w / 2, y + h / 2 + size * 0.36, str, { anchor: 'middle', size, w: o.w || 700, fill: o.color || C.deep, mono: o.mono });
  }
  function marker(id, color) {
    return `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker>`;
  }
  function svg(w, h, body, defs, label) {
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
  }
  const colName = (i) => String.fromCharCode(65 + i);
  const rp = (n) => n.toLocaleString('id-ID');

  /**
   * Lembar kecil bergaya spreadsheet.
   * o: { x, y, cols:[lebar], rows, rh, c0 (indeks kolom awal), r0 (nomor baris awal),
   *      data:[[...]], fill(r,c), color(r,c), bold(r,c), mono(r,c), align(r,c), heads (tampilkan A,B,C), size }
   */
  function sheet(o) {
    const rh = o.rh || 26;
    const rn = o.rowNum === false ? 0 : 26;
    const hh = o.heads === false ? 0 : 22;
    const size = o.size || 12;
    const xs = [];
    let acc = o.x + rn;
    o.cols.forEach((w) => { xs.push(acc); acc += w; });
    const W = acc - o.x;
    const H = hh + rh * o.rows;
    let s = r(o.x, o.y, W, H, { fill: C.surf, stroke: C.line, rx: 4 });
    if (hh) {
      s += r(o.x, o.y, W, hh, { fill: C.head });
      o.cols.forEach((w, i) => {
        const on = o.hlCol && o.hlCol.includes(i);
        if (on) s += r(xs[i], o.y, w, hh, { fill: C.mint });
        s += t(xs[i] + w / 2, o.y + 15, colName((o.c0 || 0) + i), { anchor: 'middle', size: 11, fill: on ? C.deep : C.ink3, w: on ? 700 : 500 });
      });
    }
    for (let i = 0; i < o.rows; i++) {
      const y = o.y + hh + i * rh;
      if (rn) {
        const on = o.hlRow && o.hlRow.includes(i);
        s += r(o.x, y, rn, rh, { fill: on ? C.mint : C.head });
        s += t(o.x + rn / 2, y + rh / 2 + 4, String((o.r0 || 1) + i), { anchor: 'middle', size: 11, fill: on ? C.deep : C.ink3, w: on ? 700 : 500 });
      }
      o.cols.forEach((w, j) => {
        const f = o.fill && o.fill(i, j);
        if (f) s += r(xs[j], y, w, rh, { fill: f });
        const v = o.data && o.data[i] && o.data[i][j];
        if (v !== undefined && v !== null && v !== '') {
          const al = (o.align && o.align(i, j)) || (typeof v === 'number' ? 'end' : 'start');
          const tx = al === 'end' ? xs[j] + w - 7 : al === 'middle' ? xs[j] + w / 2 : xs[j] + 7;
          s += t(tx, y + rh / 2 + size * 0.36, typeof v === 'number' ? rp(v) : v, {
            anchor: al, size: (o.mono && o.mono(i, j)) ? size - 1 : size,
            w: (o.bold && o.bold(i, j)) ? 700 : 400, fill: (o.color && o.color(i, j)) || C.ink, mono: o.mono && o.mono(i, j),
          });
        }
      });
    }
    // garis grid
    for (let i = 1; i < o.rows; i++) s += ln(o.x, o.y + hh + i * rh, o.x + W, o.y + hh + i * rh, { stroke: C.grid, sw: 1 });
    if (hh) s += ln(o.x, o.y + hh, o.x + W, o.y + hh, { stroke: C.line, sw: 1 });
    xs.forEach((x) => { s += ln(x, o.y, x, o.y + H, { stroke: C.grid, sw: 1 }); });
    s += r(o.x, o.y, W, H, { stroke: C.line, rx: 4 });
    const cell = (i, j) => ({ x: xs[j], y: o.y + hh + i * rh, w: o.cols[j], h: rh, cx: xs[j] + o.cols[j] / 2, cy: o.y + hh + i * rh + rh / 2 });
    return { s, W, H, cell };
  }
  const box = (c, color, o = {}) => r(c.x + 1, c.y + 1, c.w - 2, c.h - 2, { stroke: color, sw: o.sw || 2.2, dash: o.dash, fill: o.fill });

  /* ---------- Figur ---------- */

  const FIGS = {};

  FIGS['data-tabel'] = () => {
    const g = sheet({
      x: 8, y: 34, cols: [62, 66, 64], rows: 4, rh: 32, heads: true, size: 13,
      data: [['Barang', 'Harga', 'Jumlah'], ['Kopi', 15000, 2], ['Teh', 8000, 3], ['Roti', 12000, 1]],
      bold: (i) => i === 0, hlCol: [1], hlRow: [2],
      fill: (i, j) => (i === 2 && j === 1 ? C.lime : i === 2 ? C.soft : j === 1 ? C.blueSoft : null),
    });
    let s = g.s + box(g.cell(2, 1), C.acc);
    s += pill(g.cell(0, 1).cx, 4, 'Kolom B', { anchor: 'middle', size: 13, fill: C.blueSoft, color: C.blue });
    s += pill(g.W + 14, g.cell(2, 0).cy - 12.5, 'Baris 3', { size: 13, fill: C.mint });
    s += t(g.W + 16, g.cell(0, 0).cy + 5, 'Judul', { size: 13, w: 700, fill: C.ink2 });
    return { svg: svg(g.W + 88, 34 + g.H + 8, s, '', 'Tabel catatan warung: kolom B berisi harga, baris 3 berisi catatan teh, dan pertemuannya adalah sel B3'), cap: 'Baris 3 adalah catatan tentang teh. Kolom B berisi semua harga. Keduanya bertemu di sel B3.' };
  };

  FIGS['excel-window'] = () => {
    const W = 640;
    let s = r(1, 1, W - 2, 358, { rx: 12, fill: C.surf, stroke: C.line });
    s += `<path d="M1 13a12 12 0 0 1 12-12h614a12 12 0 0 1 12 12v17H1z" fill="${C.deep}"/>`;
    [20, 36, 52].forEach((x) => { s += `<circle cx="${x}" cy="15" r="4.5" fill="#2E6A50"/>`; });
    s += t(W / 2, 20, 'Penjualan.xlsx', { anchor: 'middle', size: 12, fill: C.on || '#EAF2EC', w: 600 });
    s += r(1, 30, W - 2, 28, { fill: C.paper });
    ['File', 'Home', 'Insert', 'Formulas', 'Data', 'View'].forEach((n, i) => {
      const x = 18 + i * 74;
      s += t(x, 49, n, { size: 12, w: n === 'Home' ? 700 : 500, fill: n === 'Home' ? C.acc : C.ink2 });
      if (n === 'Home') s += r(x - 2, 55, 40, 3, { fill: C.acc, rx: 1.5 });
    });
    s += r(1, 58, W - 2, 46, { fill: C.surf });
    [[14, 70], [92, 52], [152, 90], [250, 64], [322, 110]].forEach(([x, w]) => { s += r(x, 66, w, 30, { rx: 5, fill: C.paper2 }); });
    s += ln(1, 104, W - 1, 104, { stroke: C.line, sw: 1 });
    // Name box + formula bar
    s += r(12, 112, 70, 26, { rx: 4, fill: C.surf, stroke: C.line });
    s += t(47, 130, 'D3', { anchor: 'middle', size: 13, w: 700, mono: true });
    s += t(98, 130, 'fx', { size: 13, italic: true, fill: C.ink3 });
    s += r(118, 112, 508, 26, { rx: 4, fill: C.surf, stroke: C.line });
    s += t(128, 130, '=B3*C3', { size: 13, mono: true, fill: C.acc });
    // grid
    const g = sheet({
      x: 12, y: 148, cols: [130, 96, 64, 110, 96, 98], rows: 5, rh: 26, heads: true,
      data: [['Produk', 'Harga', 'Qty', 'Total'], ['Kopi', 85000, 12, 1020000], ['Teh', 45000, 20, 900000], ['Cokelat', 60000, 15, 900000], []],
      bold: (i) => i === 0, fill: (i) => (i === 0 ? '#F8F7F3' : null), hlCol: [3], hlRow: [2],
    });
    s += g.s + box(g.cell(2, 3), C.acc);
    // tab sheet + status bar
    s += r(1, 304, W - 2, 26, { fill: C.paper });
    s += r(14, 304, 82, 24, { fill: C.surf, stroke: C.line, rx: 3 }) + r(14, 325, 82, 3, { fill: C.acc });
    s += t(55, 321, 'Januari', { anchor: 'middle', size: 12, w: 700, fill: C.acc });
    s += t(112, 321, 'Februari', { size: 12, fill: C.ink3 }) + t(178, 321, '+', { size: 15, fill: C.ink3 });
    s += `<path d="M1 330h638v17a12 12 0 0 1-12 12H13a12 12 0 0 1-12-12z" fill="${C.paper2}"/>`;
    s += t(W - 16, 349, 'Jumlah: 2.820.000', { anchor: 'end', size: 11.5, fill: C.ink2 }) + t(W - 136, 349, 'Rata-rata: 940.000', { anchor: 'end', size: 11.5, fill: C.ink2 });
    // label
    s += pill(470, 68, 'Ribbon', { size: 12 });
    s += pill(12, 140 - 4 - 46, 'Name Box', { size: 11 });
    s += pill(626, 140 - 4 - 46, 'Formula Bar', { size: 11, anchor: 'end' });
    s += pill(206, 305, 'Tab worksheet', { size: 11 });
    s += pill(14, 333, 'Status Bar', { size: 11 });
    s += pill(470, 236, 'Sel aktif D3', { size: 11, fill: C.deep, color: C.lime });
    return { svg: svg(W, 360, s, '', 'Tampilan jendela Excel dengan label Ribbon, Name Box, Formula Bar, tab worksheet, dan Status Bar'), cap: 'Sel D3 aktif. Kotak kiri atas menunjukkan alamatnya, kotak fx menunjukkan rumusnya, dan selnya menampilkan hasil.' };
  };

  FIGS['cell-address'] = () => {
    const g = sheet({
      x: 24, y: 20, cols: [70, 70, 70, 70, 70], rows: 6, rh: 30, heads: true, hlCol: [2], hlRow: [3],
      fill: (i, j) => (i === 3 && j === 2 ? C.deep : (i === 3 || j === 2) ? C.soft : null),
    });
    const c = g.cell(3, 2);
    let s = g.s + t(c.cx, c.cy + 5, 'C4', { anchor: 'middle', size: 15, w: 800, fill: C.lime, mono: true });
    const x = 24 + g.W + 40;
    s += t(x, 60, 'Kolom', { size: 13, fill: C.ink3 }) + t(x, 82, 'C', { size: 22, w: 800, fill: C.acc, mono: true });
    s += t(x + 70, 82, '+', { size: 20, fill: C.ink3 });
    s += t(x + 100, 60, 'Baris', { size: 13, fill: C.ink3 }) + t(x + 100, 82, '4', { size: 22, w: 800, fill: C.acc, mono: true });
    s += ln(x, 104, x + 150, 104, { stroke: C.line });
    s += t(x, 136, 'Alamat sel', { size: 13, fill: C.ink3 }) + t(x, 166, 'C4', { size: 30, w: 800, fill: C.deep, mono: true });
    s += t(x, 196, 'huruf dulu, baru angka', { size: 12, fill: C.ink3, italic: true });
    return { svg: svg(640, 222, s, '', 'Kolom C bertemu baris 4 di sel C4'), cap: 'Kolom C dan baris 4 bertemu di satu sel. Namanya C4.' };
  };

  FIGS.autofill = () => {
    const id = 'a' + (++uid);
    let s = '';
    const col = (x, vals, lit, label) => {
      const g = sheet({ x, y: 40, cols: [96], rows: 6, rh: 28, heads: false, data: vals.map((v) => [v]), fill: (i) => (lit && lit(i) ? C.soft : null), align: () => 'middle' });
      return { g, s: g.s + t(x + 61, 28, label, { anchor: 'middle', size: 12, w: 700, fill: C.ink3 }) };
    };
    const a = col(16, ['1', '2', '', '', '', ''], null, 'Sebelum');
    s += a.s;
    const sel = a.g.cell(0, 0);
    s += r(sel.x, sel.y, sel.w, sel.h * 2, { stroke: C.acc, sw: 2.2 });
    s += r(sel.x, sel.y + sel.h * 2, sel.w, sel.h * 4, { stroke: C.acc, sw: 1.2, dash: '4 3' });
    s += r(sel.x + sel.w - 5, sel.y + sel.h * 2 - 5, 9, 9, { fill: C.acc, stroke: C.surf, sw: 1.5 });
    s += path(`M${sel.x + sel.w + 14} ${sel.y + sel.h * 2} L${sel.x + sel.w + 14} ${sel.y + sel.h * 5.5}`, { stroke: C.acc, sw: 2, arrow: id });
    s += t(sel.x + sel.w + 14, sel.y + sel.h * 6 + 18, 'seret', { anchor: 'middle', size: 12, fill: C.acc, w: 700 });
    const b = col(184, ['1', '2', '3', '4', '5', '6'], (i) => i > 1, 'Sesudah');
    s += b.s;
    s += ln(330, 40, 330, 236, { stroke: C.line, sw: 1, dash: '3 4' });
    const c2 = col(352, ['Senin', '', '', '', '', ''], null, 'Sebelum');
    s += c2.s;
    const s2 = c2.g.cell(0, 0);
    s += r(s2.x, s2.y, s2.w, s2.h, { stroke: C.acc, sw: 2.2 }) + r(s2.x, s2.y + s2.h, s2.w, s2.h * 4, { stroke: C.acc, sw: 1.2, dash: '4 3' });
    s += r(s2.x + s2.w - 5, s2.y + s2.h - 5, 9, 9, { fill: C.acc, stroke: C.surf, sw: 1.5 });
    s += path(`M${s2.x + s2.w + 14} ${s2.y + s2.h} L${s2.x + s2.w + 14} ${s2.y + s2.h * 4.5}`, { stroke: C.acc, sw: 2, arrow: id });
    const d = col(512, ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', ''], (i) => i > 0 && i < 5, 'Sesudah');
    s += d.s;
    return { svg: svg(640, 240, s, marker(id, C.acc), 'Fill handle diseret untuk melanjutkan pola angka dan nama hari'), cap: 'Kotak kecil di pojok kanan bawah pilihan adalah fill handle. Seret ke bawah, dan Excel melanjutkan polanya.' };
  };

  FIGS['ref-relative'] = () => {
    const rows = [['Produk', 'Harga', 'Qty', 'Total'], ['Kopi', 85000, 12, '=B2*C2'], ['Teh', 45000, 20, '=B3*C3'], ['Cokelat', 60000, 15, '=B4*C4']];
    const g = sheet({
      x: 20, y: 20, cols: [100, 96, 60, 120], rows: 4, rh: 34, data: rows,
      bold: (i) => i === 0, mono: (i, j) => j === 3 && i > 0, color: (i, j) => (j === 3 && i > 0 ? C.acc : null), align: (i, j) => (j === 3 && i > 0 ? 'start' : null),
      fill: (i, j) => (i === 0 ? '#F8F7F3' : j === 1 && i > 0 ? C.blueSoft : j === 2 && i > 0 ? C.orangeSoft : null),
    });
    let s = g.s;
    for (let i = 1; i < 4; i++) {
      s += box(g.cell(i, 1), C.blue, { sw: 1.6 }) + box(g.cell(i, 2), C.orange, { sw: 1.6 });
      const c = g.cell(i, 3);
      // timpa teks rumus dengan versi berwarna
      s += r(c.x + 1, c.y + 1, c.w - 2, c.h - 2, { fill: C.surf });
      s += `<text x="${c.x + 8}" y="${c.cy + 4.5}" font-size="13" class="m"><tspan fill="${C.ink3}">=</tspan><tspan fill="${C.blue}" font-weight="700">B${i + 1}</tspan><tspan fill="${C.ink3}">*</tspan><tspan fill="${C.orange}" font-weight="700">C${i + 1}</tspan></text>`;
    }
    const x = 20 + g.W + 30;
    s += t(x, 52, 'Rumus ditulis sekali di D2,', { size: 13, fill: C.ink2 });
    s += t(x, 72, 'lalu disalin ke bawah.', { size: 13, fill: C.ink2 });
    s += t(x, 108, 'Nomor barisnya ikut naik:', { size: 13, fill: C.ink2, w: 700 });
    s += t(x, 130, 'baris 2 → 3 → 4', { size: 13, fill: C.acc, mono: true, w: 700 });
    s += t(x, 166, 'Setiap baris tetap memakai', { size: 13, fill: C.ink2 });
    s += t(x, 186, 'harga dan qty miliknya sendiri.', { size: 13, fill: C.ink2 });
    return { svg: svg(640, 204, s, '', 'Rumus relatif disalin ke bawah, nomor baris ikut bergeser'), cap: 'Referensi relatif: alamat di dalam rumus bergeser mengikuti barisnya.' };
  };

  FIGS['ref-absolute'] = () => {
    const ok = 'g' + (++uid);
    const bad = 'b' + uid;
    const panel = (x, good) => {
      const f4 = good ? '=B4*$B$1' : '=B4*B1';
      const f5 = good ? '=B5*$B$1' : '=B5*B2';
      const g = sheet({
        x, y: 44, cols: [70, 66, 106], rows: 5, rh: 30,
        data: [['Kurs', 15800, ''], ['', '', ''], ['Produk', 'USD', 'IDR'], ['Lisensi', 49, f4], ['Kursus', 120, f5]],
        bold: (i, j) => i === 2 || (i === 0 && j === 0), mono: (i, j) => j === 2 && i > 2,
        color: (i, j) => (j === 2 && i > 2 ? (good || i === 3 ? C.acc : C.red) : null), align: (i, j) => (j === 2 && i > 2 ? 'start' : null),
        fill: (i) => (i === 2 ? '#F8F7F3' : null),
      });
      let s = g.s;
      const color = good ? C.acc : C.red;
      s += t(x, 28, good ? 'Dengan $' : 'Tanpa $', { size: 15, w: 800, fill: color });
      const b1 = g.cell(0, 1);
      const b2 = g.cell(1, 1);
      const c4 = g.cell(3, 2);
      const c5 = g.cell(4, 2);
      s += box(b1, C.acc, { sw: 2 });
      // panah keluar dari sisi kanan sel rumus, naik di luar tabel, lalu masuk ke sel tujuan
      const route = (from, to, off, col, mk) => path(`M${from.x + from.w - 2} ${from.cy} H${from.x + from.w + off} V${to.cy} H${to.x + to.w + 3}`, { stroke: col, sw: 1.7, arrow: mk });
      if (good) {
        s += route(c4, b1, 12, C.acc, ok) + route(c5, b1, 24, C.acc, ok);
        s += t(x, 44 + g.H + 26, 'C5 = 120 × 15.800 = 1.896.000', { size: 12.5, fill: C.acc, w: 700 });
      } else {
        s += box(b2, C.red, { sw: 2, dash: '4 3', fill: C.redSoft });
        s += t(b2.cx, b2.cy + 4, 'kosong', { anchor: 'middle', size: 11, fill: C.red, italic: true });
        s += route(c4, b1, 12, C.acc, ok) + route(c5, b2, 24, C.red, bad);
        s += t(x, 44 + g.H + 26, 'C5 = 120 × B2 (kosong) = 0', { size: 12.5, fill: C.red, w: 700 });
      }
      return s;
    };
    const s = panel(16, false) + panel(334, true);
    return { svg: svg(640, 262, s, marker(ok, C.acc) + marker(bad, C.red), 'Perbandingan rumus tanpa dan dengan tanda dolar saat disalin ke bawah'), cap: 'Tanpa $, rujukan ke kurs ikut turun ke B2 yang kosong. Dengan $B$1, semua baris tetap memakai kurs di B1.' };
  };

  FIGS['if-flow'] = () => {
    const id = 'i' + (++uid);
    let s = '';
    s += r(16, 82, 140, 56, { rx: 10, fill: C.paper, stroke: C.line });
    s += t(86, 106, 'Nilai di B2', { anchor: 'middle', size: 12, fill: C.ink3 }) + t(86, 127, '78', { anchor: 'middle', size: 18, w: 800, mono: true });
    s += ln(158, 110, 196, 110, { arrow: id, stroke: C.ink3 });
    s += `<path d="M290 44 L388 110 L290 176 L192 110 Z" fill="${C.surf}" stroke="${C.acc}" stroke-width="2"/>`;
    s += t(290, 106, 'B2 >= 75 ?', { anchor: 'middle', size: 14, w: 700, mono: true, fill: C.deep });
    s += t(290, 126, 'syarat', { anchor: 'middle', size: 11, fill: C.ink3 });
    s += path('M388 110 C 420 110, 420 58, 452 58', { stroke: C.acc, sw: 2, arrow: id });
    s += path('M388 110 C 420 110, 420 162, 452 162', { stroke: C.red, sw: 2, arrow: id });
    s += pill(404, 66, 'Ya', { size: 11, fill: C.soft, color: C.acc });
    s += pill(398, 136, 'Tidak', { size: 11, fill: C.redSoft, color: C.red });
    s += r(456, 32, 168, 52, { rx: 10, fill: C.deep }) + t(540, 64, '"Lulus"', { anchor: 'middle', size: 17, w: 800, fill: C.lime, mono: true });
    s += r(456, 136, 168, 52, { rx: 10, fill: C.redSoft, stroke: '#EFC9C1' }) + t(540, 168, '"Remedial"', { anchor: 'middle', size: 17, w: 700, fill: C.red, mono: true });
    s += t(320, 212, '=IF(B2>=75, "Lulus", "Remedial")  →  Lulus', { anchor: 'middle', size: 13, mono: true, fill: C.ink2 });
    return { svg: svg(640, 224, s, marker(id, C.ink3), 'Alur IF: jika B2 lebih dari atau sama dengan 75 maka Lulus, jika tidak maka Remedial'), cap: '78 memenuhi syarat, jadi hasilnya "Lulus". Nilai 70 akan mengikuti jalur Tidak.' };
  };

  FIGS.sumif = () => {
    const id = 's' + (++uid);
    const rows = [['Jakarta', 1020000], ['Bandung', 900000], ['Surabaya', 680000], ['Jakarta', 900000], ['Bandung', 1530000], ['Jakarta', 1125000], ['Surabaya', 600000], ['Bandung', 765000]];
    const g = sheet({
      x: 16, y: 44, cols: [110, 116], rows: 9, rh: 25, data: [['Kota', 'Penjualan'], ...rows],
      bold: (i, j) => i === 0 || (i > 0 && rows[i - 1][0] === 'Bandung' && j === 0),
      color: (i, j) => (i > 0 && rows[i - 1][0] === 'Bandung' ? C.acc : i > 0 ? C.ink3 : null),
      fill: (i) => (i === 0 ? '#F8F7F3' : rows[i - 1][0] === 'Bandung' ? C.soft : null),
    });
    let s = t(16, 26, '=SUMIF(A2:A9, "Bandung", B2:B9)', { size: 13.5, mono: true, w: 700, fill: C.deep }) + g.s;
    const bx = 372;
    const by = 92;
    rows.forEach((row, k) => {
      if (row[0] !== 'Bandung') return;
      const c = g.cell(k + 1, 1);
      s += path(`M${c.x + c.w + 4} ${c.cy} C ${c.x + c.w + 70} ${c.cy}, ${bx - 60} ${by + 60}, ${bx - 4} ${by + 60}`, { stroke: C.acc, sw: 1.5, arrow: id });
    });
    s += r(bx, by, 250, 120, { rx: 12, fill: C.surf, stroke: C.accLine });
    s += t(bx + 16, by + 28, 'Hanya baris Bandung:', { size: 12.5, fill: C.ink3 });
    s += t(bx + 16, by + 52, '900.000', { size: 13, mono: true }) + t(bx + 16, by + 70, '+ 1.530.000', { size: 13, mono: true }) + t(bx + 16, by + 88, '+ 765.000', { size: 13, mono: true });
    s += r(bx, by + 120 + 10, 250, 44, { rx: 10, fill: C.deep }) + t(bx + 16, by + 158, '= 3.195.000', { size: 19, w: 800, mono: true, fill: C.lime });
    return { svg: svg(640, 300, s, marker(id, C.acc), 'SUMIF menjumlahkan penjualan hanya pada baris kota Bandung'), cap: 'SUMIF memeriksa kolom kota, memilih baris Bandung, lalu menjumlahkan penjualannya saja.' };
  };

  FIGS['text-slice'] = () => {
    const str = 'JKT-0142-KP';
    const w = 46;
    const x0 = (640 - str.length * w) / 2;
    let s = '';
    const span = (a, b, color, soft, label, result, up) => {
      const xa = x0 + (a - 1) * w + 3;
      const xb = x0 + b * w - 3;
      let o = '';
      for (let i = a; i <= b; i++) o += r(x0 + (i - 1) * w + 2, 82, w - 4, 46, { rx: 6, fill: soft });
      const y = up ? 70 : 150;
      o += path(up ? `M${xa} ${y + 6} V${y} H${xb} V${y + 6}` : `M${xa} ${y - 6} V${y} H${xb} V${y - 6}`, { stroke: color, sw: 2 });
      if (up) o += t((xa + xb) / 2, y - 10, label, { anchor: 'middle', size: 12.5, mono: true, w: 700, fill: color });
      else o += pill((xa + xb) / 2, y + 8, result, { anchor: 'middle', size: 13, mono: true, fill: soft, color });
      return o;
    };
    s += span(1, 3, C.blue, C.blueSoft, 'LEFT(A2,3)', '"JKT"', true);
    s += span(5, 8, C.orange, C.orangeSoft, 'MID(A2,5,4)', '"0142"', true);
    s += span(10, 11, C.purple, C.purpleSoft, 'RIGHT(A2,2)', '"KP"', true);
    [...str].forEach((ch, i) => {
      const x = x0 + i * w;
      s += r(x + 2, 82, w - 4, 46, { rx: 6, stroke: C.line });
      s += t(x + w / 2, 112, ch, { anchor: 'middle', size: 20, w: 700, mono: true });
      s += t(x + w / 2, 144, String(i + 1), { anchor: 'middle', size: 11, fill: C.ink3 });
    });
    s += span(1, 3, C.blue, 'transparent', '', '"JKT"', false).replace(/<rect[^>]*fill="transparent"[^>]*\/>/g, '');
    s += span(5, 8, C.orange, 'transparent', '', '"0142"', false).replace(/<rect[^>]*fill="transparent"[^>]*\/>/g, '');
    s += span(10, 11, C.purple, 'transparent', '', '"KP"', false).replace(/<rect[^>]*fill="transparent"[^>]*\/>/g, '');
    return { svg: svg(640, 196, s, '', 'Teks JKT-0142-KP dipotong dengan LEFT, MID, dan RIGHT'), cap: 'Angka kecil di bawah huruf adalah posisinya. MID(A2,5,4) mulai di posisi 5 dan mengambil 4 karakter.' };
  };

  FIGS['date-serial'] = () => {
    const w = 62;
    const x0 = 128;
    let s = t(16, 64, 'Yang tampil', { size: 12, fill: C.ink3, w: 700 }) + t(16, 108, 'Yang disimpan', { size: 12, fill: C.ink3, w: 700 });
    s += t(x0 + 2, 26, 'Januari 2024', { size: 12, w: 700, fill: C.ink3 });
    for (let i = 0; i < 8; i++) {
      const x = x0 + i * w;
      const on = i === 0 || i === 7;
      s += r(x + 2, 40, w - 4, 38, { rx: 6, fill: on ? C.soft : C.surf, stroke: on ? C.acc : C.line });
      s += t(x + w / 2, 64, `${i + 1} Jan`, { anchor: 'middle', size: 13, w: on ? 700 : 500, fill: on ? C.acc : C.ink });
      s += r(x + 2, 86, w - 4, 34, { rx: 6, fill: on ? C.deep : C.paper });
      s += t(x + w / 2, 108, String(45292 + i), { anchor: 'middle', size: 12.5, mono: true, w: 700, fill: on ? C.lime : C.ink2 });
    }
    s += path(`M${x0 + w / 2} 130 V140 H${x0 + 7.5 * w} V130`, { stroke: C.acc, sw: 2 });
    s += t(x0 + 4 * w, 166, '=B2-A2  →  45299 − 45292 = 7 hari', { anchor: 'middle', size: 14, mono: true, w: 700, fill: C.deep });
    return { svg: svg(640, 182, s, '', 'Tanggal 1 sampai 8 Januari 2024 dan nomor seri yang disimpan Excel'), cap: 'Setiap hari menambah 1. Karena itu dua tanggal bisa dikurangkan untuk mendapat jumlah hari.' };
  };

  FIGS.vlookup = () => {
    const id = 'v' + (++uid);
    let s = t(16, 24, '=VLOOKUP(A2, $F$2:$H$6, 3, FALSE)', { size: 13.5, mono: true, w: 700, fill: C.deep });
    const L = sheet({
      x: 16, y: 108, cols: [62, 92], rows: 2, rh: 30, data: [['Kode', 'Harga'], ['P02', 45000]],
      bold: (i) => i === 0, fill: (i, j) => (i === 0 ? '#F8F7F3' : j === 1 ? C.soft : null),
    });
    s += t(16, 98, 'Transaksi', { size: 12, w: 700, fill: C.ink3 }) + L.s;
    const master = [['Kode', 'Nama', 'Harga'], ['P01', 'Kopi Arabika', 85000], ['P02', 'Teh Melati', 45000], ['P03', 'Cokelat', 60000], ['P04', 'Gula Aren', 30000], ['P05', 'Susu', 25000]];
    const M = sheet({
      x: 300, y: 58, cols: [62, 122, 92], rows: 6, rh: 28, c0: 5, data: master,
      bold: (i) => i === 0, fill: (i) => (i === 0 ? '#F8F7F3' : i === 2 ? C.soft : null),
    });
    s += t(300, 48, 'Tabel master', { size: 12, w: 700, fill: C.ink3 }) + M.s;
    const bottom = 58 + M.H;
    [0, 1, 2].forEach((j) => { const c = M.cell(0, j); s += pill(c.cx, bottom + 8, `kolom ${j + 1}`, { anchor: 'middle', size: 10.5, fill: j === 2 ? C.deep : C.paper2, color: j === 2 ? C.lime : C.ink2 }); });
    const a = L.cell(1, 0);
    const f = M.cell(2, 0);
    const h = M.cell(2, 2);
    const res = L.cell(1, 1);
    s += box(a, C.blue) + box(f, C.blue) + box(h, C.acc) + box(res, C.acc);
    // 1: dari kode transaksi ke kolom pertama master
    s += path(`M${a.cx} ${a.y + a.h + 2} V${a.y + a.h + 18} H284 V${f.cy} H297`, { stroke: C.blue, sw: 1.8, arrow: id });
    s += pill(a.cx - 30, a.y + a.h + 26, '1  cari P02 di kolom pertama', { size: 11, fill: C.blueSoft, color: C.blue });
    // 2: ambil kolom 3, hasilnya ditulis di B2
    const yb = bottom + 52;
    s += path(`M${h.x + h.w + 2} ${h.cy} H${h.x + h.w + 18} V${yb - 2}`, { stroke: C.acc, sw: 1.8, arrow: id });
    s += r(384, yb, 240, 44, { rx: 10, fill: C.deep });
    s += t(398, yb + 18, '2  ambil kolom 3 di baris itu', { size: 11, fill: '#A9C2B4', w: 700 });
    s += t(398, yb + 36, 'B2 = 45.000', { size: 14, mono: true, w: 800, fill: C.lime });
    return { svg: svg(640, yb + 56, s, marker(id, C.ink3), 'VLOOKUP mencari kode P02 di kolom pertama tabel master lalu mengambil harga di kolom ketiga'), cap: 'Kode dicari di kolom pertama tabel master. Setelah ketemu, VLOOKUP mengambil kolom ke-3 di baris yang sama: 45.000.' };
  };

  const EMP = [['Nama', 'Divisi', 'ID'], ['Rina', 'Keuangan', 'K-104'], ['Dimas', 'Pemasaran', 'P-212'], ['Sari', 'Operasional', 'O-087'], ['Bayu', 'Keuangan', 'K-118'], ['Lala', 'Teknologi', 'T-301']];

  FIGS['index-match'] = () => {
    const id = 'x' + (++uid);
    const g = sheet({
      x: 16, y: 30, cols: [86, 112, 78], rows: 6, rh: 30, data: EMP,
      bold: (i) => i === 0, fill: (i, j) => (i === 0 ? '#F8F7F3' : i === 4 && j === 0 ? C.soft : j === 2 ? C.blueSoft : null),
    });
    let s = g.s;
    for (let i = 1; i <= 5; i++) { const c = g.cell(i, 2); s += t(c.x + c.w + 12, c.cy + 4, String(i), { size: 12, w: 700, fill: i === 4 ? C.blue : C.ink3 }); }
    const c5 = g.cell(4, 2);
    const a5 = g.cell(4, 0);
    s += box(c5, C.blue) + box(a5, C.acc);
    const top = g.cell(1, 2);
    s += path(`M${top.x + top.w + 30} ${top.y + 4} V${c5.cy - 4}`, { stroke: C.blue, sw: 2, arrow: id });
    s += path(`M${c5.x + 10} ${c5.y + c5.h} H${a5.x + a5.w - 6}`, { stroke: C.acc, sw: 2.2, arrow: id, dash: '5 4' });
    const x = 372;
    s += r(x, 46, 252, 64, { rx: 10, fill: C.blueSoft });
    s += t(x + 14, 70, 'MATCH("K-118", C2:C6, 0)', { size: 12.5, mono: true, w: 700, fill: C.blue });
    s += t(x + 14, 94, 'K-118 ada di urutan ke-4', { size: 12.5, fill: C.ink2 });
    s += r(x, 124, 252, 64, { rx: 10, fill: C.soft });
    s += t(x + 14, 148, 'INDEX(A2:A6, 4)', { size: 12.5, mono: true, w: 700, fill: C.acc });
    s += t(x + 14, 172, 'nama di urutan ke-4', { size: 12.5, fill: C.ink2 });
    s += r(x, 202, 252, 44, { rx: 10, fill: C.deep }) + t(x + 14, 230, 'Hasil: "Bayu"', { size: 16, w: 800, mono: true, fill: C.lime });
    return { svg: svg(640, 262, s, marker(id, C.ink3), 'MATCH menemukan posisi K-118, lalu INDEX mengambil nama di posisi yang sama'), cap: 'MATCH menghitung posisi di kolom ID. INDEX memakai posisi itu untuk mengambil nama, walaupun kolom nama ada di sebelah kiri.' };
  };

  FIGS.xlookup = () => {
    const id = 'l' + (++uid);
    let s = `<text x="16" y="26" font-size="14" class="m" font-weight="700"><tspan fill="${C.deep}">=XLOOKUP(</tspan><tspan fill="${C.ink2}">"K-118"</tspan><tspan fill="${C.deep}">, </tspan><tspan fill="${C.blue}">C2:C6</tspan><tspan fill="${C.deep}">, </tspan><tspan fill="${C.acc}">A2:A6</tspan><tspan fill="${C.deep}">)</tspan></text>`;
    const g = sheet({
      x: 16, y: 74, cols: [86, 112, 78], rows: 6, rh: 28, data: EMP,
      bold: (i) => i === 0, fill: (i, j) => (i === 0 ? '#F8F7F3' : j === 2 ? C.blueSoft : j === 0 ? C.soft : null),
    });
    s += g.s;
    const a = g.cell(0, 0);
    const c = g.cell(0, 2);
    s += pill(a.cx, 40, 'diambil', { anchor: 'middle', size: 11, fill: C.soft, color: C.acc });
    s += pill(c.cx, 40, 'dicari', { anchor: 'middle', size: 11, fill: C.blueSoft, color: C.blue });
    const c5 = g.cell(4, 2);
    const a5 = g.cell(4, 0);
    s += box(c5, C.blue) + box(a5, C.acc);
    s += path(`M${c5.x + 10} ${c5.y + c5.h} H${a5.x + a5.w - 6}`, { stroke: C.acc, sw: 2.2, arrow: id, dash: '5 4' });
    const x = 372;
    [['Bagian 1', 'apa yang dicari', '"K-118"', C.ink2, C.paper2], ['Bagian 2', 'kolom tempat mencari', 'C2:C6', C.blue, C.blueSoft], ['Bagian 3', 'kolom yang diambil', 'A2:A6', C.acc, C.soft]].forEach(([k, d, v, col, bg], i) => {
      const y = 70 + i * 62;
      s += r(x, y, 252, 52, { rx: 10, fill: bg });
      s += t(x + 14, y + 22, k, { size: 11.5, w: 700, fill: C.ink3 }) + t(x + 14, y + 41, d, { size: 12.5, fill: C.ink2 });
      s += t(x + 238, y + 33, v, { anchor: 'end', size: 13, mono: true, w: 700, fill: col });
    });
    return { svg: svg(640, 280, s, marker(id, C.acc), 'XLOOKUP dengan tiga bagian: nilai dicari, kolom dicari, kolom diambil'), cap: 'XLOOKUP menyebut kolom yang dicari dan kolom yang diambil secara langsung. Hasilnya "Bayu".' };
  };

  FIGS.spill = () => {
    const cities = ['Jakarta', 'Bandung', 'Surabaya', 'Jakarta', 'Bandung', 'Jakarta', 'Surabaya', 'Bandung', 'Jakarta', 'Surabaya'];
    let s = r(16, 12, 608, 28, { rx: 6, fill: C.surf, stroke: C.line });
    s += t(28, 31, 'H2', { size: 12.5, mono: true, w: 700 }) + t(64, 31, 'fx', { size: 12.5, italic: true, fill: C.ink3 }) + t(90, 31, '=UNIQUE(B2:B11)', { size: 13, mono: true, w: 700, fill: C.acc });
    const g = sheet({ x: 16, y: 52, cols: [110], rows: 11, rh: 21, c0: 1, size: 11.5, data: [['Kota'], ...cities.map((c) => [c])], bold: (i) => i === 0, fill: (i) => (i === 0 ? '#F8F7F3' : null) });
    s += g.s;
    const h = sheet({ x: 250, y: 52, cols: [120], rows: 11, rh: 21, c0: 7, size: 11.5, data: [['Kota unik'], ['Jakarta'], ['Bandung'], ['Surabaya']], bold: (i) => i === 0, fill: (i) => (i === 0 ? '#F8F7F3' : i >= 1 && i <= 3 ? C.blueSoft : null) });
    s += h.s;
    const h2 = h.cell(1, 0);
    s += r(h2.x + 1, h2.y + 1, h2.w - 2, h2.h * 3 - 2, { stroke: C.blue, sw: 2 });
    s += box(h2, C.acc, { sw: 2.4 });
    const x = 414;
    s += path(`M${x - 8} ${h2.cy} H${h2.x + h2.w + 6}`, { stroke: C.acc, sw: 1.5 });
    s += t(x, h2.cy - 2, 'Rumus hanya ditulis di H2', { size: 12.5, w: 700, fill: C.acc });
    s += t(x, h2.cy + 16, '', { size: 12 });
    const h4 = h.cell(3, 0);
    s += path(`M${x - 8} ${h4.cy + 8} H${h4.x + h4.w + 6}`, { stroke: C.blue, sw: 1.5 });
    s += t(x, h4.cy + 4, 'H3 dan H4 terisi sendiri', { size: 12.5, w: 700, fill: C.blue });
    s += t(x, h4.cy + 22, '(bingkai biru = hasil spill)', { size: 12, fill: C.ink3 });
    s += t(x, 230, 'Kalau H3 sudah berisi sesuatu,', { size: 12, fill: C.ink3 }) + t(x, 248, 'H2 menampilkan #SPILL!', { size: 12, fill: C.red, w: 700 });
    return { svg: svg(640, 316, s, '', 'Rumus UNIQUE di H2 menghasilkan tiga kota yang meluber ke H3 dan H4'), cap: 'Satu rumus di H2 mengisi tiga sel. Kalau data di kolom B bertambah kota baru, daftarnya ikut memanjang.' };
  };

  FIGS.sumproduct = () => {
    const g = sheet({
      x: 16, y: 22, cols: [100, 92, 60], rows: 4, rh: 34, data: [['Produk', 'Harga', 'Qty'], ['Kopi', 20000, 3], ['Teh', 15000, 2], ['Gula', 5000, 10]],
      bold: (i) => i === 0, fill: (i, j) => (i === 0 ? '#F8F7F3' : j === 1 ? C.blueSoft : j === 2 ? C.orangeSoft : null),
    });
    let s = g.s;
    const vals = [[20000, 3], [15000, 2], [5000, 10]];
    const x = 16 + g.W + 26;
    vals.forEach(([h, q], i) => {
      const c = g.cell(i + 1, 0);
      s += `<text x="${x}" y="${c.cy + 5}" font-size="13.5" class="m"><tspan fill="${C.blue}" font-weight="700">${rp(h)}</tspan><tspan fill="${C.ink3}"> × </tspan><tspan fill="${C.orange}" font-weight="700">${q}</tspan><tspan fill="${C.ink3}">  =  </tspan><tspan fill="${C.ink}" font-weight="700">${rp(h * q)}</tspan></text>`;
    });
    const last = g.cell(3, 0);
    s += ln(x, last.y + last.h + 14, x + 250, last.y + last.h + 14, { stroke: C.ink3 });
    s += t(x - 18, last.y + last.h + 18, '+', { size: 16, fill: C.ink3 });
    s += r(x, last.y + last.h + 26, 250, 62, { rx: 10, fill: C.deep });
    s += t(x + 14, last.y + last.h + 48, '=SUMPRODUCT(B2:B4, C2:C4)', { size: 11.5, mono: true, fill: '#A9C2B4' });
    s += t(x + 14, last.y + last.h + 74, '140.000', { size: 19, mono: true, w: 800, fill: C.lime });
    return { svg: svg(640, 276, s, '', 'SUMPRODUCT mengalikan harga dan qty per baris lalu menjumlahkannya menjadi 140.000'), cap: 'SUMPRODUCT mengerjakan kolom bantu harga × qty di dalam rumus, lalu menjumlahkan hasilnya.' };
  };

  FIGS['table-grow'] = () => {
    const id = 'tg' + (++uid);
    const tbl = (x, rows, newRow, typing) => {
      const all = [['Nama', 'Nilai'], ...rows];
      const n = all.length + (typing ? 1 : 0);
      const g = sheet({
        x, y: 40, cols: [110, 80], rows: n, rh: 28, heads: false, rowNum: false,
        data: typing ? [...all, typing] : all,
        bold: (i) => i === 0, color: (i) => (i === 0 ? '#FFFFFF' : null),
        fill: (i) => (i === 0 ? C.deep : (typing && i === n - 1) ? null : (newRow && i === n - 1) ? '#EFF8D6' : i % 2 === 0 ? C.soft : null),
      });
      let s = g.s;
      [0, 1].forEach((j) => { const c = g.cell(0, j); s += `<path d="M${c.x + c.w - 16} ${c.cy - 2} l4 4 l4 -4" stroke="${C.lime}" stroke-width="1.6" fill="none"/>`; });
      if (typing) { const c = g.cell(n - 1, 0); s += r(c.x + 1, c.y + 1, c.w * 2 - 2, c.h - 2, { stroke: C.acc, dash: '4 3', sw: 1.6 }); }
      return { s, g };
    };
    const base = [['Rina', 88], ['Dimas', 74], ['Sari', 91], ['Bayu', 80]];
    const L = tbl(16, base, false, ['Lala', 97]);
    const R = tbl(352, [...base, ['Lala', 97]], true, null);
    let s = t(16, 26, 'Ketik baris baru tepat di bawah tabel', { size: 12.5, w: 700, fill: C.ink3 }) + L.s;
    s += t(352, 26, 'Baris itu langsung jadi bagian tabel', { size: 12.5, w: 700, fill: C.acc }) + R.s;
    s += path('M238 120 H320', { stroke: C.acc, sw: 2, arrow: id });
    s += t(16, 238, 'SUM(tblNilai[Nilai]) = 333', { size: 12.5, mono: true, fill: C.ink2 });
    s += t(352, 238, 'SUM(tblNilai[Nilai]) = 430', { size: 12.5, mono: true, w: 700, fill: C.acc });
    return { svg: svg(640, 252, s, marker(id, C.acc), 'Excel Table otomatis memanjang saat baris baru diketik di bawahnya'), cap: 'Rumus yang merujuk tabel ikut menghitung baris baru tanpa perlu diubah.' };
  };

  FIGS['tidy-data'] = () => {
    let s = t(16, 22, 'Sulit diolah', { size: 14, w: 800, fill: C.red }) + t(336, 22, 'Siap diolah', { size: 14, w: 800, fill: C.acc });
    const bad = sheet({
      x: 16, y: 34, cols: [128, 66, 80], rows: 7, rh: 27, heads: false,
      data: [['LAPORAN JANUARI', '', ''], ['Kota - Produk', 'Unit', 'Penjualan'], ['Jakarta - Kopi', 12, 1020000], ['Bandung - Teh', 20, 900000], ['', '', ''], ['Subtotal', 32, 1920000], ['Surabaya - Kopi', 8, 680000]],
      bold: (i) => i <= 1 || i === 5, fill: (i) => (i === 0 ? C.paper2 : i === 4 ? '#FFF' : i === 5 ? C.redSoft : null),
    });
    s += bad.s;
    const m = bad.cell(0, 0);
    s += r(m.x + 1, m.y + 1, 128 + 66 + 80 - 2, m.h - 2, { fill: C.paper2 }) + t(m.x + (128 + 66 + 80) / 2, m.cy + 4, 'LAPORAN JANUARI', { anchor: 'middle', size: 12, w: 700 });
    const mark = (n, c) => `<circle cx="${c.x + c.w - 2}" cy="${c.y + 2}" r="9" fill="${C.red}"/>` + t(c.x + c.w - 2, c.y + 6, String(n), { anchor: 'middle', size: 11, w: 800, fill: '#fff' });
    s += mark(1, { x: m.x + 274 - 4, y: m.y + 4, w: 0 });
    s += mark(2, bad.cell(2, 0));
    s += mark(3, { ...bad.cell(4, 2), w: bad.cell(4, 2).w });
    s += mark(4, bad.cell(5, 0));
    const legend = ['Judul digabung (merge)', 'Dua info dalam satu sel', 'Baris kosong memutus data', 'Subtotal di tengah data'];
    legend.forEach((l, i) => {
      const y = 246 + i * 20;
      const x = 16;
      s += `<circle cx="${x + 7}" cy="${y - 4}" r="7" fill="${C.red}"/>` + t(x + 7, y, String(i + 1), { anchor: 'middle', size: 9.5, w: 800, fill: '#fff' }) + t(x + 20, y, l, { size: 11, fill: C.ink2 });
    });
    const good = sheet({
      x: 336, y: 34, cols: [74, 66, 62, 86], rows: 6, rh: 27, heads: false, rowNum: false,
      data: [['Kota', 'Produk', 'Unit', 'Penjualan'], ['Jakarta', 'Kopi', 12, 1020000], ['Bandung', 'Teh', 20, 900000], ['Surabaya', 'Kopi', 8, 680000], ['Jakarta', 'Cokelat', 15, 900000], ['Bandung', 'Kopi', 18, 1530000]],
      bold: (i) => i === 0, fill: (i) => (i === 0 ? C.soft : null),
    });
    s += good.s;
    ['Satu baris judul', 'Satu baris = satu transaksi', 'Satu kolom = satu jenis info'].forEach((l, i) => {
      const y = 222 + i * 20;
      s += `<path d="M338 ${y - 5} l4 4 l7 -8" stroke="${C.acc}" stroke-width="2" fill="none"/>` + t(356, y, l, { size: 11.5, fill: C.ink2 });
    });
    return { svg: svg(640, 320, s, '', 'Perbandingan data yang sulit diolah dan data yang rapi'), cap: 'Data di kanan bisa langsung di-Sort, di-Filter, dan dibuat PivotTable. Data di kiri harus dibereskan dulu.' };
  };

  FIGS['chart-types'] = () => {
    const cards = [
      ['Bar / Column', 'Mana yang terbesar?'], ['Line', 'Naik atau turun?'], ['Scatter', 'Saling berkaitan?'],
      ['Histogram', 'Bagaimana sebarannya?'], ['Pie', 'Berapa porsinya?'], ['Combo', 'Dua satuan berbeda'],
    ];
    let s = '';
    cards.forEach(([name, q], k) => {
      const x = 8 + (k % 3) * 212;
      const y = 8 + Math.floor(k / 3) * 172;
      s += r(x, y, 200, 162, { rx: 12, fill: C.surf, stroke: C.line });
      s += t(x + 14, y + 24, name, { size: 13.5, w: 800 }) + t(x + 14, y + 42, q, { size: 11.5, fill: C.ink3 });
      const bx = x + 20;
      const by = y + 148;
      s += ln(bx, by, x + 186, by, { stroke: C.line, sw: 1 });
      if (k === 0) [86, 64, 48, 30].forEach((h, i) => { s += r(bx + 6 + i * 40, by - h, 28, h, { rx: 3, fill: i === 0 ? C.acc : C.mint }); });
      if (k === 1) {
        const pts = [70, 62, 66, 52, 46, 38, 30].map((v, i) => `${bx + 4 + i * 26},${by - 90 + v}`);
        s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${C.acc}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
        pts.forEach((p) => { const [px, py] = p.split(','); s += `<circle cx="${px}" cy="${py}" r="3" fill="${C.surf}" stroke="${C.acc}" stroke-width="2"/>`; });
      }
      if (k === 2) {
        s += ln(bx, by, bx, by - 96, { stroke: C.line, sw: 1 });
        [[12, 18], [24, 30], [36, 26], [50, 44], [62, 50], [76, 58], [90, 64], [104, 72], [118, 70], [132, 86], [146, 82], [40, 40], [96, 54]].forEach(([dx, dy]) => { s += `<circle cx="${bx + dx}" cy="${by - dy}" r="4" fill="${C.acc}" fill-opacity="0.75"/>`; });
      }
      if (k === 3) [14, 30, 52, 80, 66, 40, 20].forEach((h, i) => { s += r(bx + 4 + i * 23, by - h, 23, h, { fill: C.mint, stroke: C.surf, sw: 1.2 }); });
      if (k === 4) {
        const cx = x + 100;
        const cy = y + 100;
        const R = 44;
        const parts = [0.5, 0.3, 0.2];
        const cols = [C.acc, C.mint, C.lime];
        let a0 = -Math.PI / 2;
        parts.forEach((p, i) => {
          const a1 = a0 + p * Math.PI * 2;
          const large = p > 0.5 ? 1 : 0;
          s += `<path d="M${cx} ${cy} L${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A${R} ${R} 0 ${large} 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)} Z" fill="${cols[i]}" stroke="${C.surf}" stroke-width="2"/>`;
          a0 = a1;
        });
      }
      if (k === 5) {
        [60, 76, 52, 88, 70].forEach((h, i) => { s += r(bx + 6 + i * 32, by - h, 22, h, { rx: 3, fill: C.mint }); });
        const pts = [40, 56, 34, 76, 66].map((v, i) => `${bx + 17 + i * 32},${by - 20 - v}`);
        s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${C.orange}" stroke-width="2.4" stroke-linejoin="round"/>`;
      }
    });
    return { svg: svg(640, 352, s, '', 'Enam jenis grafik beserta pertanyaan yang dijawabnya'), cap: 'Jenis grafik ditentukan oleh pertanyaan yang ingin dijawab.' };
  };

  FIGS['chart-axis'] = () => {
    const data = [['Jakarta', 96], ['Bandung', 98], ['Surabaya', 101]];
    const chart = (x0, min, max, title, note, color) => {
      const top = 56;
      const bottom = 210;
      const h = bottom - top;
      let s = t(x0, 22, title, { size: 14, w: 800, fill: color }) + t(x0, 42, note, { size: 12, fill: C.ink3 });
      const ticks = min === 0 ? [0, 25, 50, 75, 100] : [90, 93, 96, 99, 102];
      ticks.forEach((v) => {
        const y = bottom - ((v - min) / (max - min)) * h;
        s += ln(x0 + 34, y, x0 + 290, y, { stroke: C.grid, sw: 1 }) + t(x0 + 26, y + 4, String(v), { anchor: 'end', size: 11, fill: C.ink3 });
      });
      data.forEach(([n, v], i) => {
        const bh = ((v - min) / (max - min)) * h;
        const bx = x0 + 56 + i * 80;
        s += r(bx, bottom - bh, 48, bh, { rx: 3, fill: i === 2 ? color : C.mint });
        s += t(bx + 24, bottom + 18, n, { anchor: 'middle', size: 11.5, fill: C.ink2 });
        s += t(bx + 24, bottom - bh - 6, String(v), { anchor: 'middle', size: 11.5, w: 700, fill: C.ink });
      });
      s += ln(x0 + 34, bottom, x0 + 290, bottom, { stroke: C.ink3, sw: 1.2 });
      return s;
    };
    const s = chart(10, 90, 102, 'Sumbu mulai dari 90', 'Surabaya terlihat hampir 2× lebih tinggi', C.red) + chart(330, 0, 110, 'Sumbu mulai dari 0', 'Selisihnya ternyata kecil', C.acc);
    return { svg: svg(640, 240, s, '', 'Grafik yang sama dengan sumbu mulai 90 dan mulai 0'), cap: 'Datanya sama: 96, 98, dan 101. Memotong sumbu membuat selisih 5 terlihat seperti lonjakan besar.' };
  };

  FIGS['pivot-flow'] = () => {
    const id = 'p' + (++uid);
    let s = t(10, 20, '1. Data sumber', { size: 12.5, w: 800, fill: C.ink3 }) + t(232, 20, '2. Seret kolom', { size: 12.5, w: 800, fill: C.ink3 }) + t(412, 20, '3. Hasil ringkasan', { size: 12.5, w: 800, fill: C.ink3 });
    const src = sheet({
      x: 10, y: 32, cols: [64, 60, 64], rows: 9, rh: 23, heads: false, rowNum: false, size: 11,
      data: [['Kota', 'Produk', 'Jual'], ['Jakarta', 'Kopi', 1020], ['Bandung', 'Teh', 900], ['Surabaya', 'Kopi', 680], ['Jakarta', 'Cokelat', 900], ['Bandung', 'Kopi', 1530], ['Jakarta', 'Teh', 1125], ['Surabaya', 'Cokelat', 600], ['…', '…', '…']],
      bold: (i) => i === 0, fill: (i) => (i === 0 ? '#F8F7F3' : null),
    });
    s += src.s;
    const areas = [['Rows', 'Kota', C.blueSoft, C.blue], ['Columns', 'Produk', C.orangeSoft, C.orange], ['Values', 'Sum of Jual', C.soft, C.acc], ['Filters', '(kosong)', C.paper2, C.ink3]];
    areas.forEach(([k, v, bg, col], i) => {
      const y = 32 + i * 56;
      s += r(232, y, 158, 48, { rx: 8, fill: C.surf, stroke: C.line });
      s += t(242, y + 18, k, { size: 11, w: 700, fill: C.ink3 });
      s += r(242, y + 24, 138, 18, { rx: 9, fill: bg }) + t(252, y + 37, v, { size: 11.5, w: 700, fill: col });
    });
    s += path('M206 130 H226', { stroke: C.ink3, sw: 1.8, arrow: id }) + path('M394 130 H406', { stroke: C.ink3, sw: 1.8, arrow: id });
    const res = sheet({
      x: 406, y: 32, cols: [70, 48, 48, 56], rows: 5, rh: 30, heads: false, rowNum: false, size: 11.5,
      data: [['', 'Kopi', 'Teh', 'Cokelat'], ['Bandung', 2295, 900, '–'], ['Jakarta', 2210, 1125, 900], ['Surabaya', 680, 1350, 600], ['Total', 5185, 3375, 1500]],
      bold: (i, j) => i === 0 || j === 0 || i === 4,
      color: (i, j) => (i === 0 && j > 0 ? C.orange : j === 0 && i > 0 && i < 4 ? C.blue : null),
      fill: (i, j) => (i === 0 ? C.orangeSoft : j === 0 && i < 4 ? C.blueSoft : i === 4 ? C.paper2 : C.soft),
    });
    s += res.s + t(412, 196, 'angka dalam ribu rupiah', { size: 11, fill: C.ink3, italic: true });
    s += t(412, 224, 'Ganti Rows ke Produk dan', { size: 12, fill: C.ink2 }) + t(412, 242, 'Columns ke Kota: tabelnya', { size: 12, fill: C.ink2 }) + t(412, 260, 'langsung berputar (pivot).', { size: 12, fill: C.ink2 });
    return { svg: svg(640, 276, s, marker(id, C.ink3), 'Data sumber diringkas PivotTable menjadi tabel kota per produk'), cap: 'Kota di Rows dan Produk di Columns. PivotTable menjumlahkan penjualan untuk setiap pasangan.' };
  };

  FIGS['pq-pipeline'] = () => {
    const id = 'q' + (++uid);
    let s = '';
    const stage = (x, title, n) => r(x, 20, 140, 168, { rx: 12, fill: C.surf, stroke: C.line }) + t(x + 14, 44, `${n}. ${title}`, { size: 12.5, w: 800, fill: C.deep });
    s += stage(8, 'File sumber', 1) + stage(170, 'Power Query', 2) + stage(332, 'Tabel bersih', 3) + stage(494, 'Dashboard', 4);
    ['Jan.csv', 'Feb.csv', 'Mar.csv'].forEach((f, i) => {
      const y = 60 + i * 40;
      s += `<path d="M24 ${y}h62l12 12v20h-74z" fill="${C.paper}" stroke="${C.line}"/>` + t(34, y + 21, f, { size: 11.5, mono: true, fill: C.ink2 });
    });
    ['Source', 'Changed Type', 'Removed Columns', 'Trimmed Text', 'Appended'].forEach((st, i) => {
      const y = 58 + i * 24;
      s += `<circle cx="186" cy="${y + 8}" r="3.5" fill="${i === 4 ? C.acc : C.accLine}"/>` + t(196, y + 12, st, { size: 11.5, fill: i === 4 ? C.acc : C.ink2, w: i === 4 ? 700 : 400 });
    });
    const tb = sheet({ x: 346, y: 58, cols: [44, 34, 34], rows: 5, rh: 22, heads: false, rowNum: false, size: 10.5, data: [['Kota', 'Bln', 'Jual'], ['Jkt', 'Jan', 9], ['Bdg', 'Jan', 7], ['Jkt', 'Feb', 8], ['…', '…', '…']], bold: (i) => i === 0, fill: (i) => (i === 0 ? C.deep : i % 2 === 0 ? C.soft : null), color: (i) => (i === 0 ? '#fff' : null) });
    s += tb.s;
    s += r(508, 56, 112, 42, { rx: 8, fill: C.deep }) + t(518, 72, 'Total', { size: 10.5, fill: '#A9C2B4' }) + t(518, 90, 'Rp10,1 jt', { size: 13, w: 800, fill: C.lime });
    [38, 52, 30, 60, 46].forEach((h, i) => { s += r(512 + i * 21, 176 - h, 15, h, { rx: 2, fill: i === 3 ? C.acc : C.mint }); });
    [[150, 168], [312, 330], [474, 492]].forEach(([a, b]) => { s += path(`M${a} 104 H${b - 2}`, { stroke: C.acc, sw: 2, arrow: id }); });
    s += path('M564 192 C 564 236, 78 236, 78 196', { stroke: C.acc, sw: 1.8, dash: '6 5', arrow: id });
    s += pill(320, 212, 'Refresh All: semua langkah diulang otomatis', { anchor: 'middle', size: 11.5 });
    return { svg: svg(640, 244, s, marker(id, C.acc), 'Alur Power Query dari file sumber ke dashboard yang bisa di-refresh'), cap: 'Langkah pembersihan direkam sekali di Power Query. Saat file baru datang, Refresh All menjalankan ulang semuanya.' };
  };

  /* ---------- Ilustrasi beranda ---------- */

  FIGS['home-lookup'] = () => {
    const id = 'hl' + (++uid);
    let s = r(0, 0, 360, 184, { rx: 14, fill: C.paper });
    const L = sheet({ x: 18, y: 40, cols: [52, 72], rows: 3, rh: 30, heads: false, rowNum: false, size: 13, data: [['Kode', 'Harga'], ['P02', 45000], ['P04', 30000]], bold: (i) => i === 0, fill: (i, j) => (i === 0 ? C.deep : j === 1 ? C.soft : null), color: (i) => (i === 0 ? '#fff' : null) });
    const M = sheet({ x: 196, y: 40, cols: [48, 98], rows: 4, rh: 30, heads: false, rowNum: false, size: 13, data: [['P01', 'Kopi'], ['P02', 'Teh'], ['P03', 'Cokelat'], ['P04', 'Gula']], fill: (i) => (i === 1 || i === 3 ? C.soft : null) });
    s += L.s + M.s;
    s += path(`M146 ${L.cell(1, 0).cy} C 170 ${L.cell(1, 0).cy}, 174 ${M.cell(1, 0).cy}, 192 ${M.cell(1, 0).cy}`, { stroke: C.acc, sw: 2, arrow: id });
    s += path(`M146 ${L.cell(2, 0).cy} C 170 ${L.cell(2, 0).cy}, 174 ${M.cell(3, 0).cy}, 192 ${M.cell(3, 0).cy}`, { stroke: C.acc, sw: 2, arrow: id });
    s += t(18, 26, '=XLOOKUP(A2, …)', { size: 13, mono: true, w: 700, fill: C.acc });
    return svg(360, 184, s, marker(id, C.acc), 'Ilustrasi pencarian data dengan XLOOKUP');
  };

  FIGS['home-pivot'] = () => {
    let s = r(0, 0, 360, 200, { rx: 14, fill: C.paper });
    for (let i = 0; i < 6; i++) s += r(18, 26 + i * 26, 96, 18, { rx: 4, fill: i === 0 ? C.deep : C.surf, stroke: i ? C.line : undefined });
    s += path('M126 100 H160', { stroke: C.acc, sw: 2 }) + `<path d="M156 94 l8 6 l-8 6" fill="none" stroke="${C.acc}" stroke-width="2"/>`;
    const g = sheet({ x: 176, y: 40, cols: [70, 48, 48], rows: 4, rh: 30, heads: false, rowNum: false, size: 12, data: [['', 'Kopi', 'Teh'], ['Bandung', 2295, 900], ['Jakarta', 2210, 1125], ['Surabaya', 680, 1350]], bold: (i, j) => i === 0 || j === 0, fill: (i, j) => (i === 0 || j === 0 ? C.mint : C.surf) });
    s += g.s + t(176, 28, 'Sum of Penjualan', { size: 12, w: 700, fill: C.acc });
    return svg(360, 200, s, '', 'Ilustrasi PivotTable meringkas data');
  };

  FIGS['home-chart'] = () => {
    let s = r(0, 0, 360, 200, { rx: 14, fill: C.paper });
    s += t(20, 30, 'Jakarta tertinggi di Januari', { size: 13, w: 800 });
    [['Bandung', 3195], ['Jakarta', 4235], ['Surabaya', 2630]].sort((a, b) => b[1] - a[1]).forEach(([n, v], i) => {
      const y = 52 + i * 44;
      const w = (v / 4400) * 230;
      s += t(20, y + 18, n, { size: 12, fill: C.ink2 });
      s += r(96, y + 4, w, 22, { rx: 4, fill: i === 0 ? C.acc : C.mint });
      s += t(96 + w + 8, y + 20, (v / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' jt', { size: 12, w: 700, fill: C.ink2 });
    });
    return svg(360, 200, s, '', 'Ilustrasi grafik bar penjualan per kota');
  };

  /* ---------- Pemasangan ---------- */

  function figure(name) {
    const f = FIGS[name];
    if (!f) return null;
    const out = f();
    return typeof out === 'string' ? { svg: out, cap: '' } : out;
  }

  function mountFigures(root) {
    root.querySelectorAll('[data-fig]').forEach((el) => {
      if (el.dataset.figMounted) return;
      const f = figure(el.dataset.fig);
      if (!f) return;
      el.dataset.figMounted = '1';
      el.innerHTML = `<div class="fig-scroll">${f.svg}</div>${f.cap ? `<figcaption>${esc(f.cap)}</figcaption>` : ''}`;
    });
  }

  XL.figure = figure;
  XL.mountFigures = mountFigures;
})(window);
