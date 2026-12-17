/*
 * Contoh rumus bergerak: rumus diketik di baris rumus, sel yang dirujuk
 * diwarnai, lalu hasilnya dihitung oleh mesin rumus yang sama dengan latihan.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  /** Teks biasa dengan `kode` → <code>. */
  const rich = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const reduceMotion = () => document.documentElement.dataset.motion === 'reduce';
  const REF_RE = /\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?/g;

  /* ---------------- Demo rumus ---------------- */

  /** Menghitung isi grid sebelum dan sesudah rumus dimasukkan. */
  function computeFormula(sl) {
    const width = sl.data.reduce((m, r) => Math.max(m, r.length), 0);
    const target = XL.parseAddress(sl.cell);
    const model = new XL.SheetModel(Math.max(sl.data.length, target.r + 1) + 8, Math.max(width, target.c + 1) + 1).load(sl.data);
    model.setCell(target.r, target.c, sl.formula, sl.fmt);
    model.recalc();

    // Luas hasil (spill) dari sel rumus.
    const tkey = `${target.r}:${target.c}`;
    let maxR = target.r;
    let maxC = target.c;
    for (const [k, v] of model.values) {
      if (k === tkey || v.spillFrom === tkey) {
        const [r, c] = k.split(':').map(Number);
        maxR = Math.max(maxR, r);
        maxC = Math.max(maxC, c);
      }
    }
    const rows = Math.max(sl.data.length, maxR + 1) + 1;
    const cols = Math.max(width, maxC + 1);

    // Range yang dirujuk rumus, dalam urutan kemunculan (untuk warna).
    const refs = [];
    (sl.formula.match(REF_RE) || []).forEach((txt) => {
      const [a, b] = txt.replace(/\$/g, '').split(':');
      const p = XL.parseAddress(a);
      const q = b ? XL.parseAddress(b) : p;
      refs.push({ r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) });
    });

    const cells = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const isOut = (r === target.r && c === target.c) || (r >= target.r && r <= maxR && c >= target.c && c <= maxC && model.values.get(`${r}:${c}`) && model.values.get(`${r}:${c}`).spillFrom === tkey);
        const raw = model.getCell(r, c);
        const v = model.valueAt(r, c);
        row.push({
          text: model.displayText(r, c),
          num: typeof v === 'number' || typeof v === 'boolean',
          head: !!(raw && raw.s === 'h'),
          out: !!isOut,
          ref: refs.findIndex((g) => r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2),
        });
      }
      cells.push(row);
    }
    return { cells, rows, cols, target, refs };
  }

  function formulaHTML(formula) {
    let i = 0;
    return esc(formula).replace(REF_RE, (m) => `<span class="ref-c ref-${(i++) % 5}">${m}</span>`);
  }

  const REPLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 1.8-4.3M4 3.5v3h3"/></svg>';

  function demoHTML(demo) {
    const g = computeFormula(demo);
    const colHead = Array.from({ length: g.cols }, (_, c) => `<th scope="col">${XL.indexToCol(c)}</th>`).join('');
    const body = g.cells.map((row, r) => `<tr><th scope="row">${r + 1}</th>${row.map((cell) => {
      const cls = [cell.num ? 'n' : '', cell.head ? 'h' : '', cell.out ? 'out' : '', cell.ref >= 0 ? `in-ref ref-${cell.ref % 5}` : ''].filter(Boolean).join(' ');
      return `<td class="${cls}">${cell.out ? `<span class="out-v">${esc(cell.text)}</span>` : esc(cell.text)}</td>`;
    }).join('')}</tr>`).join('');
    return `
      <figcaption class="demo-head"><span class="demo-title">${rich(demo.title)}</span>
        <button class="demo-replay" type="button" aria-label="Putar ulang contoh: ${esc(demo.title.replace(/`/g, ''))}">${REPLAY}<span>Putar ulang</span></button></figcaption>
      <div class="sl-demo">
        <div class="demo-bar"><span class="demo-name">${XL.toAddress(g.target.r, g.target.c)}</span><span class="demo-fx">fx</span><span class="demo-formula" data-formula="${esc(demo.formula)}"><span class="typed">${formulaHTML(demo.formula)}</span><span class="caret" aria-hidden="true"></span></span></div>
        <div class="demo-grid-wrap"><table class="demo-grid"><thead><tr><th></th>${colHead}</tr></thead><tbody>${body}</tbody></table></div>
      </div>
      <p class="demo-caption">${rich(demo.caption)}</p>`;
  }

  /** Mengetik rumus, mewarnai sel yang dipakai, lalu memunculkan hasilnya. */
  function play(el) {
    (el.demoTimers || []).forEach(clearTimeout);
    el.demoTimers = [];
    const later = (fn, ms) => el.demoTimers.push(setTimeout(fn, ms));
    const typed = el.querySelector('.typed');
    const text = el.querySelector('.demo-formula').dataset.formula;
    const outs = [...el.querySelectorAll('td.out')];
    const target = outs[0];
    if (reduceMotion()) return; // Keadaan awal sudah menampilkan rumus dan hasilnya.
    el.classList.remove('refs-on', 'result-on', 'is-played');
    typed.innerHTML = '';
    const startAt = 350;
    const step = Math.max(28, Math.min(70, 1400 / text.length));
    for (let k = 1; k <= text.length; k++) {
      later(() => {
        // Warna referensi baru diterapkan saat rumus selesai diketik, agar tidak memotong token.
        typed.textContent = text.slice(0, k);
        if (target) target.dataset.typing = text.slice(0, k);
      }, startAt + k * step);
    }
    const done = startAt + text.length * step;
    later(() => { typed.innerHTML = formulaHTML(text); el.classList.add('refs-on'); }, done + 120);
    later(() => {
      if (target) delete target.dataset.typing;
      el.classList.add('result-on');
      outs.forEach((o, k) => o.style.setProperty('--d', `${k * 90}ms`));
    }, done + 900);
    later(() => el.classList.add('is-played'), done + 1400);
  }

  /**
   * Mengisi setiap <div data-demo="n"> di dalam root. Contoh tampil lengkap sejak
   * awal, lalu diputar sekali saat pertama kali terlihat di layar.
   */
  function mountDemos(root, demos) {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      play(e.target);
    }), { threshold: 0.5 });
    root.querySelectorAll('[data-demo]').forEach((slot) => {
      const demo = demos[Number(slot.dataset.demo)];
      if (!demo) { slot.remove(); return; }
      const el = document.createElement('figure');
      el.className = 'demo refs-on result-on is-played';
      el.innerHTML = demoHTML(demo);
      el.querySelector('.demo-replay').addEventListener('click', () => play(el));
      slot.replaceWith(el);
      seen.observe(el);
    });
  }

  XL.mountDemos = mountDemos;
  XL.formulaHTML = formulaHTML;
  XL.computeFormulaDemo = computeFormula;
})(window);
