/*
 * Widget interaktif di dalam materi: PivotTable, Conditional Formatting,
 * Sort & Filter, dan format angka. Dipasang dari elemen [data-widget].
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const rp = (n) => XL.formatValue(n, '#,##0');
  const tgl = (n) => XL.formatValue(n, 'dd/mm/yyyy');
  let uid = 0;
  const nid = (p) => `${p}-${++uid}`;

  const COLS = ['Tanggal', 'Kota', 'Produk', 'Unit', 'Penjualan'];
  const rows = () => global.CURRICULUM.datasets.SALES_ROWS.map((r) => ({
    Tanggal: r[0], Kota: r[1], Produk: r[2], Unit: r[3], Penjualan: r[4],
    Bulan: XL.formatValue(r[0], 'mmm yyyy'),
  }));
  const uniq = (list) => [...new Set(list)].sort((a, b) => String(a).localeCompare(String(b), 'id'));

  function select(id, label, options, value) {
    return `<div class="field"><label for="${id}">${esc(label)}</label>
      <select class="select" id="${id}">${options.map(([v, t]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  }

  /* ---------------- PivotTable ---------------- */

  function pivot(el) {
    const data = rows();
    const idR = nid('pv-r');
    const idC = nid('pv-c');
    const idV = nid('pv-v');
    const idA = nid('pv-a');
    const dims = [['Kota', 'Kota'], ['Produk', 'Produk'], ['Bulan', 'Bulan']];
    el.innerHTML = `
      <p class="widget-title">Simulasi PivotTable</p>
      <p class="widget-desc">Atur field seperti di panel PivotTable Fields. Data: 10 transaksi penjualan Januari 2024.</p>
      <div class="widget-controls">
        ${select(idR, 'Rows', dims, 'Kota')}
        ${select(idC, 'Columns', [['', '(kosong)']].concat(dims), 'Produk')}
        ${select(idV, 'Values', [['Penjualan', 'Penjualan'], ['Unit', 'Unit']], 'Penjualan')}
        ${select(idA, 'Ringkas dengan', [['sum', 'Sum'], ['count', 'Count'], ['avg', 'Average'], ['max', 'Max']], 'sum')}
      </div>
      <div class="table-wrap" aria-live="polite"></div>
      <p class="widget-foot"></p>`;
    const wrap = el.querySelector('.table-wrap');
    const foot = el.querySelector('.widget-foot');
    const get = (id) => el.querySelector('#' + id).value;

    const agg = (list, how) => {
      if (!list.length) return null;
      if (how === 'count') return list.length;
      if (how === 'max') return Math.max(...list);
      const s = list.reduce((a, b) => a + b, 0);
      return how === 'avg' ? s / list.length : s;
    };
    const show = (v, how, field) => {
      if (v === null) return '';
      if (how === 'count') return String(v);
      return field === 'Penjualan' ? rp(v) : XL.formatValue(v, how === 'avg' ? '#,##0.0' : '#,##0');
    };

    function render() {
      let rf = get(idR);
      let cf = get(idC);
      if (cf === rf) cf = '';
      const vf = get(idV);
      const how = get(idA);
      const rKeys = uniq(data.map((d) => d[rf]));
      const cKeys = cf ? uniq(data.map((d) => d[cf])) : [];
      const pick = (fr, fc) => data.filter((d) => (fr === null || d[rf] === fr) && (fc === null || d[cf] === fc)).map((d) => d[vf]);
      const label = { sum: 'Sum', count: 'Count', avg: 'Average', max: 'Max' }[how] + ' of ' + vf;

      let html = '<table class="data"><thead><tr>';
      html += `<th scope="col">${esc(rf)}</th>`;
      if (cf) cKeys.forEach((k) => { html += `<th scope="col" class="num">${esc(k)}</th>`; });
      html += `<th scope="col" class="num">${cf ? 'Grand Total' : esc(label)}</th></tr></thead><tbody>`;
      rKeys.forEach((rk) => {
        html += `<tr><th scope="row">${esc(rk)}</th>`;
        if (cf) cKeys.forEach((ck) => { html += `<td class="num">${show(agg(pick(rk, ck), how), how, vf)}</td>`; });
        html += `<td class="num">${show(agg(pick(rk, null), how), how, vf)}</td></tr>`;
      });
      html += '<tr class="total"><th scope="row">Grand Total</th>';
      if (cf) cKeys.forEach((ck) => { html += `<td class="num">${show(agg(pick(null, ck), how), how, vf)}</td>`; });
      html += `<td class="num">${show(agg(pick(null, null), how), how, vf)}</td></tr></tbody></table>`;
      wrap.innerHTML = html;
      foot.textContent = `Nilai: ${label}. Sel kosong berarti tidak ada transaksi untuk kombinasi itu.`;
      if (get(idC) === rf && rf) foot.textContent += ' Field yang sama tidak bisa dipakai di Rows dan Columns sekaligus, jadi Columns diabaikan.';
    }
    el.addEventListener('change', render);
    render();
  }

  /* ---------------- Conditional Formatting ---------------- */

  function cf(el) {
    const data = rows();
    const idRule = nid('cf-rule');
    const idX = nid('cf-x');
    el.innerHTML = `
      <p class="widget-title">Coba aturan Conditional Formatting</p>
      <p class="widget-desc">Aturan diterapkan ke kolom Penjualan. Ganti aturan dan lihat sel mana yang berubah.</p>
      <div class="widget-controls">
        ${select(idRule, 'Aturan', [['gt', 'Greater Than…'], ['top', 'Top 3 Items'], ['avg', 'Above Average'], ['scale', 'Color Scale (hijau)'], ['bar', 'Data Bars']], 'gt')}
        <div class="field" data-x><label for="${idX}">Nilai</label><input id="${idX}" type="number" inputmode="numeric" step="50000" value="1000000"></div>
      </div>
      <div class="table-wrap"></div>
      <p class="widget-foot" aria-live="polite"></p>`;
    const wrap = el.querySelector('.table-wrap');
    const foot = el.querySelector('.widget-foot');
    const xField = el.querySelector('[data-x]');
    const values = data.map((d) => d.Penjualan);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const top3 = [...values].sort((a, b) => b - a)[2];

    function render() {
      const rule = el.querySelector('#' + idRule).value;
      const raw = el.querySelector('#' + idX).value;
      const x = raw === '' ? NaN : Number(raw);
      xField.hidden = rule !== 'gt';
      let hits = 0;
      let html = '<table class="data"><thead><tr><th scope="col">Tanggal</th><th scope="col">Kota</th><th scope="col">Produk</th><th scope="col" class="num">Penjualan</th></tr></thead><tbody>';
      data.forEach((d) => {
        const v = d.Penjualan;
        let style = '';
        let inner = `<span>${rp(v)}</span>`;
        let hit = false;
        if (rule === 'gt' && !Number.isNaN(x)) hit = v > x;
        if (rule === 'top') hit = v >= top3;
        if (rule === 'avg') hit = v > mean;
        if (hit) { style = 'background:#F6DCD7;color:#7C2A1F;'; hits++; }
        if (rule === 'scale') {
          const t = max === min ? 1 : (v - min) / (max - min);
          style = `background:rgba(28,107,72,${(0.06 + t * 0.5).toFixed(3)});${t > 0.65 ? 'color:#fff;' : ''}`;
        }
        if (rule === 'bar') inner = `<span class="cf-bar" style="width:${((v / max) * 100).toFixed(1)}%"></span><span>${rp(v)}</span>`;
        html += `<tr><td>${tgl(d.Tanggal)}</td><td>${esc(d.Kota)}</td><td>${esc(d.Produk)}</td><td class="num cf-cell" style="${style}">${inner}</td></tr>`;
      });
      wrap.innerHTML = html + '</tbody></table>';
      const notes = {
        gt: Number.isNaN(x) ? 'Isi nilai batas untuk menerapkan aturan.' : `${hits} sel lebih besar dari ${rp(x)} diberi warna merah muda.`,
        top: `${hits} nilai terbesar disorot. Aturan Top N di Excel bisa diubah jumlahnya.`,
        avg: `${hits} sel di atas rata-rata (${rp(Math.round(mean))}).`,
        scale: 'Makin besar nilainya, makin pekat warnanya. Cocok untuk melihat pola sekilas.',
        bar: 'Panjang batang sebanding dengan nilai terbesar di kolom.',
      };
      foot.textContent = notes[rule];
    }
    el.addEventListener('change', render);
    el.addEventListener('input', render);
    render();
  }

  /* ---------------- Sort & Filter ---------------- */

  function sortfilter(el) {
    const data = rows();
    const idCity = nid('sf-city');
    const idMin = nid('sf-min');
    const state = { key: null, dir: 1 };
    const cities = uniq(data.map((d) => d.Kota));
    el.innerHTML = `
      <p class="widget-title">Coba Sort &amp; Filter</p>
      <p class="widget-desc">Klik judul kolom untuk mengurutkan (klik lagi untuk membalik). Pakai filter untuk menyaring baris.</p>
      <div class="widget-controls">
        ${select(idCity, 'Kota', [['', '(Semua)']].concat(cities.map((c) => [c, c])), '')}
        <div class="field"><label for="${idMin}">Penjualan minimal</label><input id="${idMin}" type="number" inputmode="numeric" step="100000" min="0" placeholder="0"></div>
        <button type="button" class="btn btn-quiet btn-sm" data-reset>Hapus filter</button>
      </div>
      <div class="table-wrap"></div>
      <p class="widget-foot" aria-live="polite"></p>`;
    const wrap = el.querySelector('.table-wrap');
    const foot = el.querySelector('.widget-foot');

    function render() {
      const city = el.querySelector('#' + idCity).value;
      const minRaw = el.querySelector('#' + idMin).value;
      const min = minRaw === '' ? null : Number(minRaw);
      let list = data.filter((d) => (!city || d.Kota === city) && (min === null || Number.isNaN(min) || d.Penjualan >= min));
      if (state.key) {
        const k = state.key;
        list = list.slice().sort((a, b) => {
          const x = a[k];
          const y = b[k];
          const cmp = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'id');
          return cmp * state.dir;
        });
      }
      const head = COLS.map((c) => {
        const active = state.key === c;
        const sort = active ? (state.dir === 1 ? 'ascending' : 'descending') : 'none';
        const ind = active ? (state.dir === 1 ? '▲' : '▼') : '';
        const num = c === 'Unit' || c === 'Penjualan';
        return `<th scope="col" aria-sort="${sort}"${num ? ' class="num"' : ''}><button type="button" class="sort-btn" data-key="${c}">${c}<span class="sort-ind" aria-hidden="true">${ind}</span></button></th>`;
      }).join('');
      const body = list.length
        ? list.map((d) => `<tr><td>${tgl(d.Tanggal)}</td><td>${esc(d.Kota)}</td><td>${esc(d.Produk)}</td><td class="num">${d.Unit}</td><td class="num">${rp(d.Penjualan)}</td></tr>`).join('')
        : '<tr><td colspan="5">Tidak ada baris yang cocok dengan filter.</td></tr>';
      const total = list.reduce((a, d) => a + d.Penjualan, 0);
      wrap.innerHTML = `<table class="data"><thead><tr>${head}</tr></thead><tbody>${body}</tbody>
        <tfoot><tr class="total"><th scope="row" colspan="4">SUBTOTAL(9, …) baris terlihat</th><td class="num">${rp(total)}</td></tr></tfoot></table>`;
      const all = data.reduce((a, d) => a + d.Penjualan, 0);
      foot.textContent = `${list.length} dari ${data.length} baris terlihat. SUBTOTAL: ${rp(total)}, sedangkan SUM tetap ${rp(all)}.`;
    }

    el.addEventListener('click', (e) => {
      const btn = e.target.closest('.sort-btn');
      if (btn) {
        const k = btn.dataset.key;
        if (state.key === k) state.dir = -state.dir;
        else { state.key = k; state.dir = 1; }
        render();
        const again = el.querySelector(`.sort-btn[data-key="${k}"]`);
        if (again) again.focus();
        return;
      }
      if (e.target.closest('[data-reset]')) {
        el.querySelector('#' + idCity).value = '';
        el.querySelector('#' + idMin).value = '';
        state.key = null;
        render();
      }
    });
    el.addEventListener('change', render);
    el.addEventListener('input', render);
    render();
  }

  /* ---------------- Format angka ---------------- */

  function numfmt(el) {
    const idV = nid('nf-v');
    const idF = nid('nf-f');
    const presets = [
      ['General', 'General'], ['0', '0'], ['#,##0', '#,##0'], ['#,##0.00', '#,##0.00'], ['0%', '0%'], ['0.0%', '0.0%'],
      ['"Rp" #,##0', '"Rp" #,##0'], ['dd/mm/yyyy', 'dd/mm/yyyy'], ['d mmmm yyyy', 'd mmmm yyyy'], ['dddd', 'dddd'],
    ];
    el.innerHTML = `
      <p class="widget-title">Uji kode format</p>
      <p class="widget-desc">Nilai di sel tidak berubah. Hanya tampilannya yang mengikuti kode format. Untuk tanggal, coba nilai seperti 45383.</p>
      <div class="widget-controls">
        <div class="field"><label for="${idV}">Nilai di sel</label><input id="${idV}" type="number" step="any" value="1234567.891"></div>
        ${select(idF, 'Kode format', presets, '#,##0.00')}
      </div>
      <div class="fmt-result" aria-live="polite">
        <div><span>Nilai yang disimpan</span><strong data-raw></strong></div>
        <div><span>Yang tampil di sel</span><strong data-out></strong></div>
      </div>`;
    function render() {
      const raw = el.querySelector('#' + idV).value;
      const code = el.querySelector('#' + idF).value;
      const v = Number(raw);
      const ok = raw !== '' && Number.isFinite(v);
      el.querySelector('[data-raw]').textContent = ok ? XL.formatGeneral(v) : '—';
      let out = '—';
      if (ok) out = code === 'General' ? XL.formatGeneral(v) : XL.formatValue(v, code);
      el.querySelector('[data-out]').textContent = out;
    }
    el.addEventListener('change', render);
    el.addEventListener('input', render);
    render();
  }

  const registry = { pivot, cf, sortfilter, numfmt };

  function mountWidgets(root) {
    root.querySelectorAll('[data-widget]').forEach((el) => {
      const fn = registry[el.dataset.widget];
      if (!fn || el.dataset.mounted) return;
      el.dataset.mounted = '1';
      el.classList.add('widget');
      try { fn(el); } catch (err) {
        el.textContent = 'Widget gagal dimuat.';
        if (global.console) console.error(err);
      }
    });
  }

  XL.mountWidgets = mountWidgets;
})(window);
