/*
 * Pemutar slide modul: animasi masuk per elemen, demo rumus yang diketik
 * dan dihitung oleh mesin rumus, navigasi keyboard/sentuh, layar penuh,
 * dan cetak ke PDF.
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

  function renderFormulaSlide(sl) {
    const g = computeFormula(sl);
    const colHead = Array.from({ length: g.cols }, (_, c) => `<th scope="col">${XL.indexToCol(c)}</th>`).join('');
    const body = g.cells.map((row, r) => `<tr><th scope="row">${r + 1}</th>${row.map((cell) => {
      const cls = [cell.num ? 'n' : '', cell.head ? 'h' : '', cell.out ? 'out' : '', cell.ref >= 0 ? `in-ref ref-${cell.ref % 5}` : ''].filter(Boolean).join(' ');
      return `<td class="${cls}">${cell.out ? `<span class="out-v">${esc(cell.text)}</span>` : esc(cell.text)}</td>`;
    }).join('')}</tr>`).join('');
    return `
      <h3 class="sl-title" data-anim>${rich(sl.title)}</h3>
      <div class="sl-demo" data-anim>
        <div class="demo-bar"><span class="demo-name">${XL.toAddress(g.target.r, g.target.c)}</span><span class="demo-fx">fx</span><span class="demo-formula" data-formula="${esc(sl.formula)}"><span class="typed"></span><span class="caret" aria-hidden="true"></span></span></div>
        <div class="demo-grid-wrap"><table class="demo-grid"><thead><tr><th></th>${colHead}</tr></thead><tbody>${body}</tbody></table></div>
      </div>
      <p class="sl-caption" data-anim>${rich(sl.caption)}</p>`;
  }

  /* ---------------- Jenis slide lain ---------------- */

  function renderSlide(sl, meta) {
    switch (sl.t) {
      case 'cover':
        return `
          <p class="sl-kicker" data-anim>Modul ${meta.no} · ${esc(meta.level)}</p>
          <h3 class="sl-cover-title" data-anim>${rich(sl.title)}</h3>
          <p class="sl-lead" data-anim>${rich(sl.sub)}</p>
          <div class="sl-cover-grid" aria-hidden="true">${'<i></i>'.repeat(24)}</div>`;
      case 'points':
        return `<h3 class="sl-title" data-anim>${rich(sl.title)}</h3>
          <ul class="sl-points">${sl.items.map(([a, b]) => `<li data-anim><strong>${rich(a)}</strong><span>${rich(b)}</span></li>`).join('')}</ul>`;
      case 'steps':
        return `<h3 class="sl-title" data-anim>${rich(sl.title)}</h3>
          <ol class="sl-steps" style="--n:${sl.items.length}">${sl.items.map(([a, b], i) => `<li data-anim><span class="sl-step-no">${i + 1}</span><strong>${rich(a)}</strong><span>${rich(b)}</span></li>`).join('')}</ol>`;
      case 'compare':
        return `<h3 class="sl-title" data-anim>${rich(sl.title)}</h3>
          <div class="sl-compare">${[sl.a, sl.b].map((x, i) => `<div class="sl-side sl-side-${i ? 'b' : 'a'}" data-anim><span class="sl-side-label">${rich(x.label)}</span><code>${esc(x.code)}</code><p>${rich(x.text)}</p></div>`).join('<span class="sl-vs" data-anim aria-hidden="true">vs</span>')}</div>`;
      case 'big':
        return `<p class="sl-kicker" data-anim>${rich(sl.title)}</p>
          <p class="sl-big" data-anim><code>${esc(sl.value)}</code></p>
          <p class="sl-lead" data-anim>${rich(sl.caption)}</p>`;
      case 'table':
        return `<h3 class="sl-title" data-anim>${rich(sl.title)}</h3>
          <table class="sl-table"><thead><tr data-anim><th>${esc(sl.head[0])}</th><th>${esc(sl.head[1])}</th></tr></thead>
          <tbody>${sl.rows.map(([a, b]) => `<tr data-anim><td>${rich(a)}</td><td>${rich(b)}</td></tr>`).join('')}</tbody></table>`;
      case 'recap':
        return `<p class="sl-kicker" data-anim>Ringkasan</p>
          <h3 class="sl-title" data-anim>Yang perlu kamu ingat</h3>
          <ul class="sl-recap">${sl.items.map((x) => `<li data-anim>${rich(x)}</li>`).join('')}</ul>
          <p class="sl-next" data-anim>Berikutnya: baca materi lengkapnya, lalu coba latihan.</p>`;
      case 'formula':
        return renderFormulaSlide(sl);
      default:
        return '';
    }
  }

  function slideHTML(sl, meta, i, total) {
    return `<section class="slide slide--${sl.t}" data-i="${i}" aria-roledescription="slide" aria-label="Slide ${i + 1} dari ${total}">
      <div class="slide-inner">${renderSlide(sl, meta)}</div>
      <footer class="slide-foot"><span class="slide-brand">Selaras</span><span>${esc(meta.title)}</span><span>${i + 1} / ${total}</span></footer>
    </section>`;
  }

  /* ---------------- Pemutar ---------------- */

  class SlideDeck {
    constructor(root, slides, meta, opts = {}) {
      this.root = root;
      this.slides = slides;
      this.meta = meta;
      this.opts = opts;
      this.i = Math.min(opts.start || 0, slides.length - 1);
      this.timers = [];
      this.render();
    }

    render() {
      const n = this.slides.length;
      this.root.innerHTML = `
        <div class="deck" tabindex="0" aria-label="Modul animasi ${esc(this.meta.title)}. Gunakan panah kiri dan kanan untuk berpindah slide.">
          <div class="deck-stage">${this.slides.map((sl, i) => slideHTML(sl, this.meta, i, n)).join('')}</div>
          <div class="deck-bar">
            <button class="deck-btn" type="button" data-act="prev" aria-label="Slide sebelumnya"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg></button>
            <div class="deck-progress" role="tablist" aria-label="Pilih slide">${this.slides.map((_, i) => `<button type="button" role="tab" data-go="${i}" aria-label="Slide ${i + 1}"><span></span></button>`).join('')}</div>
            <span class="deck-count" aria-live="polite"></span>
            <button class="deck-btn" type="button" data-act="replay" aria-label="Putar ulang animasi slide ini"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 1.8-4.3M4 3.5v3h3"/></svg></button>
            <button class="deck-btn" type="button" data-act="full" aria-label="Layar penuh"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4"/></svg></button>
            <button class="deck-btn deck-btn--next" type="button" data-act="next"><span>Berikutnya</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></button>
          </div>
        </div>`;
      this.deck = this.root.querySelector('.deck');
      this.slideEls = [...this.root.querySelectorAll('.slide')];
      this.dots = [...this.root.querySelectorAll('[data-go]')];
      this.count = this.root.querySelector('.deck-count');
      this.nextBtn = this.root.querySelector('[data-act="next"]');

      this.root.querySelector('.deck-bar').addEventListener('click', (e) => {
        const go = e.target.closest('[data-go]');
        if (go) { this.go(Number(go.dataset.go)); return; }
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act;
        if (act === 'prev') this.go(this.i - 1);
        if (act === 'next') {
          if (this.i === this.slides.length - 1) { if (this.opts.onFinish) this.opts.onFinish(); }
          else this.go(this.i + 1);
        }
        if (act === 'replay') this.go(this.i, true);
        if (act === 'full') this.toggleFull();
      });
      this.deck.addEventListener('keydown', (e) => {
        if (e.target.closest('input, select, textarea')) return;
        if (e.key === 'ArrowRight' || e.key === 'PageDown') { this.go(this.i + 1); e.preventDefault(); }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { this.go(this.i - 1); e.preventDefault(); }
        if (e.key === 'Home') { this.go(0); e.preventDefault(); }
        if (e.key === 'End') { this.go(this.slides.length - 1); e.preventDefault(); }
      });

      // Geser untuk berpindah slide di layar sentuh.
      let sx = null;
      let sy = null;
      const stage = this.root.querySelector('.deck-stage');
      stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (sx === null) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) this.go(this.i + (dx < 0 ? 1 : -1));
        sx = null;
      });
      // Klik di sisi kanan/kiri panggung juga berpindah slide.
      stage.addEventListener('click', (e) => {
        if (e.target.closest('a, button, code, table')) return;
        const rect = stage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        if (x > 0.72) this.go(this.i + 1);
        else if (x < 0.28) this.go(this.i - 1);
      });
      this.onFsChange = () => this.deck.classList.toggle('is-full', document.fullscreenElement === this.deck);
      document.addEventListener('fullscreenchange', this.onFsChange);

      this.go(this.i, true);
    }

    clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; }
    later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }

    go(i, force) {
      const n = this.slides.length;
      if (i < 0 || i >= n) return;
      if (i === this.i && !force) return;
      const dir = i >= this.i ? 1 : -1;
      this.i = i;
      this.clearTimers();
      this.slideEls.forEach((el, j) => {
        el.classList.remove('is-active', 'is-back', 'is-played');
        el.hidden = j !== i;
        el.setAttribute('aria-hidden', j === i ? 'false' : 'true');
      });
      const el = this.slideEls[i];
      if (dir < 0) el.classList.add('is-back');
      void el.offsetWidth; // mulai ulang animasi CSS
      el.classList.add('is-active');
      el.querySelectorAll('[data-anim]').forEach((a, k) => a.style.setProperty('--d', `${k * 110}ms`));
      this.dots.forEach((d, j) => {
        d.classList.toggle('is-seen', j < i);
        d.classList.toggle('is-current', j === i);
        d.setAttribute('aria-selected', j === i ? 'true' : 'false');
      });
      this.count.textContent = `${i + 1} / ${n}`;
      this.root.querySelector('[data-act="prev"]').disabled = i === 0;
      const last = i === n - 1;
      this.nextBtn.querySelector('span').textContent = last ? (this.opts.finishLabel || 'Selesai') : 'Berikutnya';
      this.nextBtn.classList.toggle('is-finish', last);
      if (this.slides[i].t === 'formula') this.playFormula(el);
      if (last && this.opts.onLast) this.opts.onLast();
      if (this.opts.onChange) this.opts.onChange(i);
    }

    playFormula(el) {
      const box = el.querySelector('.demo-formula');
      const typed = box.querySelector('.typed');
      const text = box.dataset.formula;
      const outs = [...el.querySelectorAll('td.out')];
      const target = outs[0];
      el.classList.remove('refs-on', 'result-on');
      typed.innerHTML = '';
      if (reduceMotion()) {
        typed.innerHTML = formulaHTML(text);
        el.classList.add('refs-on', 'result-on', 'is-played');
        return;
      }
      const startAt = 650;
      const step = Math.max(28, Math.min(70, 1400 / text.length));
      for (let k = 1; k <= text.length; k++) {
        this.later(() => {
          // Warna referensi baru diterapkan saat rumus selesai diketik, agar tidak memotong token.
          typed.textContent = text.slice(0, k);
          if (target) target.dataset.typing = text.slice(0, k);
        }, startAt + k * step);
      }
      const done = startAt + text.length * step;
      this.later(() => { typed.innerHTML = formulaHTML(text); el.classList.add('refs-on'); }, done + 120);
      this.later(() => {
        if (target) delete target.dataset.typing;
        el.classList.add('result-on');
        outs.forEach((o, k) => o.style.setProperty('--d', `${k * 90}ms`));
      }, done + 900);
      this.later(() => el.classList.add('is-played'), done + 1400);
    }

    toggleFull() {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (this.deck.requestFullscreen) this.deck.requestFullscreen().catch(() => {});
    }

    destroy() {
      this.clearTimers();
      document.removeEventListener('fullscreenchange', this.onFsChange);
    }
  }

  /* ---------------- PDF ---------------- */

  /**
   * Menyiapkan semua slide dalam keadaan akhir (tanpa animasi) lalu membuka
   * dialog cetak, tempat pengguna memilih "Simpan sebagai PDF".
   */
  function printDeck(slides, meta) {
    const host = document.createElement('div');
    host.className = 'print-deck';
    host.innerHTML = slides.map((sl, i) => slideHTML(sl, meta, i, slides.length)).join('');
    host.querySelectorAll('.slide').forEach((el) => {
      el.classList.add('is-active', 'refs-on', 'result-on', 'is-played');
      const box = el.querySelector('.demo-formula');
      if (box) box.querySelector('.typed').innerHTML = formulaHTML(box.dataset.formula);
    });
    document.body.appendChild(host);
    document.body.classList.add('is-printing-deck');
    const oldTitle = document.title;
    document.title = `Selaras - Modul ${String(meta.no).padStart(2, '0')} - ${meta.title}`;
    const cleanup = () => {
      document.body.classList.remove('is-printing-deck');
      host.remove();
      document.title = oldTitle;
      global.removeEventListener('afterprint', cleanup);
    };
    global.addEventListener('afterprint', cleanup);
    setTimeout(() => global.print(), 60);
  }

  XL.SlideDeck = SlideDeck;
  XL.printDeck = printDeck;
  XL.formulaHTML = formulaHTML;
  XL.computeFormulaDemo = computeFormula;
})(window);
