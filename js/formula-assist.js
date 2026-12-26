/*
 * Asisten rumus untuk spreadsheet Selaras.
 *
 * Saat pengguna mengetik rumus (diawali "="), kartu kecil muncul di bawah
 * editor dan berisi:
 *   1. Saran fungsi: ketik "=IF" lalu pilih dengan ↑ ↓ dan Tab/Enter.
 *   2. Petunjuk sintaks: argumen yang sedang diisi ditebalkan.
 *   3. Linter: kurung/kutip yang belum ditutup, nama fungsi yang salah ketik,
 *      teks tanpa tanda kutip, dan kesalahan sintaks lain.
 */
(function (global) {
  'use strict';

  const XL = global.XL;

  // Fungsi yang ada di mesin rumus tapi belum punya entri di halaman Referensi.
  const EXTRA = {
    TRUE: { syntax: 'TRUE()', desc: 'Nilai logika benar.' },
    FALSE: { syntax: 'FALSE()', desc: 'Nilai logika salah.' },
    ISNA: { syntax: 'ISNA(nilai)', desc: 'TRUE jika nilainya error #N/A.' },
    COLUMNS: { syntax: 'COLUMNS(array)', desc: 'Jumlah kolom dalam range.' },
    CONCATENATE: { syntax: 'CONCATENATE(teks1, [teks2], ...)', desc: 'Menggabungkan teks. Versi lama dari CONCAT.' },
    REPT: { syntax: 'REPT(teks, jumlah)', desc: 'Mengulang teks sebanyak jumlah kali.' },
  };

  const MAX_ITEMS = 8;
  const CELL_RE = /^\$?[A-Za-z]{1,3}\$?\d+$/;
  const IDENT_START = /[A-Za-z_]/;
  const IDENT_CHAR = /[A-Za-z0-9_.]/;

  let catalog = null;
  function getCatalog() {
    if (catalog) return catalog;
    const ref = new Map(((global.REFERENCE && global.REFERENCE.functions) || []).map((f) => [f.name, f]));
    const names = Object.keys((XL && XL.FUNCTIONS) || {}).filter((n) => n !== 'TRUE' && n !== 'FALSE').sort();
    catalog = names.map((name) => {
      const r = ref.get(name) || EXTRA[name] || {};
      return { name, syntax: r.syntax || name + '(...)', desc: r.desc || '', cat: r.cat || '' };
    });
    catalog.byName = new Map(catalog.map((f) => [f.name, f]));
    return catalog;
  }

  /* ---------- Analisis teks rumus ---------- */

  /**
   * Memindai rumus (tanpa "=" di depan) dan mengembalikan token identifier,
   * keseimbangan kurung, status kutip, dan konteks fungsi di posisi caret.
   */
  function scan(src, caret) {
    const idents = [];
    const stack = [];          // { name, arg, start }
    let callAtCaret = null;
    let inStr = false;
    let depth = 0;
    let extraClose = 0;
    let braces = 0;
    for (let i = 0; i <= src.length; i++) {
      if (i === caret) callAtCaret = stack.length ? Object.assign({}, stack[stack.length - 1]) : null;
      if (i === src.length) break;
      const ch = src[i];
      if (inStr) {
        if (ch === '"') {
          if (src[i + 1] === '"') { i++; if (caret === i) callAtCaret = stack.length ? Object.assign({}, stack[stack.length - 1]) : null; continue; }
          inStr = false;
        }
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (IDENT_START.test(ch)) {
        let j = i;
        while (j < src.length && IDENT_CHAR.test(src[j])) j++;
        let k = j;
        while (k < src.length && /\s/.test(src[k])) k++;
        idents.push({ name: src.slice(i, j), start: i, end: j, call: src[k] === '(', prev: src[i - 1] || '', next: src[j] || '' });
        if (caret > i && caret < j) callAtCaret = stack.length ? Object.assign({}, stack[stack.length - 1]) : null;
        i = j - 1;
        continue;
      }
      if (ch === '{') { braces++; continue; }
      if (ch === '}') { braces = Math.max(0, braces - 1); continue; }
      if (ch === '(') {
        const last = idents[idents.length - 1];
        const name = last && last.call && src.slice(last.end, i).trim() === '' ? last.name.toUpperCase() : null;
        stack.push({ name, arg: 0, open: i });
        depth++;
        continue;
      }
      if (ch === ')') {
        if (depth === 0) extraClose++;
        else { depth--; stack.pop(); }
        continue;
      }
      if ((ch === ',' || ch === ';') && !braces && stack.length) stack[stack.length - 1].arg++;
    }
    return { idents, open: depth, extraClose, inStr, call: callAtCaret };
  }

  function editDistance(a, b) {
    const m = a.length;
    const n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function closest(name) {
    let best = null;
    let bestD = 3;
    for (const f of getCatalog()) {
      const d = editDistance(name, f.name);
      if (d < bestD) { best = f.name; bestD = d; }
    }
    return best;
  }

  /** Daftar fungsi yang cocok dengan awalan; awalan lebih dulu, lalu yang mengandung. */
  function suggest(prefix) {
    const p = prefix.toUpperCase();
    const starts = [];
    const contains = [];
    for (const f of getCatalog()) {
      if (f.name === p) starts.unshift(f);
      else if (f.name.startsWith(p)) starts.push(f);
      else if (p.length >= 3 && f.name.includes(p)) contains.push(f);
    }
    return starts.concat(contains).slice(0, MAX_ITEMS);
  }

  /** Memecah "IF(kondisi, jika_benar, [jika_salah])" menjadi daftar argumen. */
  function splitSyntax(syntax) {
    const open = syntax.indexOf('(');
    const close = syntax.lastIndexOf(')');
    if (open < 0 || close < open) return { name: syntax, args: [] };
    const inner = syntax.slice(open + 1, close).trim();
    return { name: syntax.slice(0, open), args: inner ? inner.split(/\s*,\s*/) : [] };
  }

  /** Indeks argumen yang perlu ditebalkan, termasuk untuk argumen berulang ("..."). */
  function activeArg(args, index) {
    if (index < args.length && args[index] !== '...') return index;
    const dots = args.indexOf('...');
    if (dots <= 0) return -1;
    // Pola berulang: SUM(angka1, [angka2], ...) atau SUMIFS(..., range1, kriteria1, ...).
    const first = args.findIndex((a) => /1\]?$/.test(a));
    if (first < 0 || first >= dots) return dots - 1;
    const period = dots - first <= 1 ? 1 : dots - first;
    return first + ((index - first) % period + period) % period;
  }

  /** Pemeriksaan rumus. Mengembalikan { kind: ok|info|warn|error, text }. */
  function lint(text, caret) {
    const src = text.slice(1);
    const c = Math.max(0, caret - 1);
    if (src.trim() === '') return { kind: 'info', text: 'Ketik nama fungsi, misalnya SUM atau IF, atau klik sel untuk memakai alamatnya.' };
    const s = scan(src, c);
    const cat = getCatalog();

    for (const id of s.idents) {
      if (!id.call) continue;
      const up = id.name.toUpperCase();
      if (!cat.byName.has(up)) {
        const near = closest(up);
        return { kind: 'error', text: near ? `Fungsi ${up} tidak dikenal. Maksudnya ${near}?` : `Fungsi ${up} tidak dikenal. Cek ejaannya di halaman Referensi.` };
      }
    }

    if (s.inStr) return { kind: 'info', text: 'Teks belum ditutup. Akhiri dengan tanda kutip ".' };
    if (s.extraClose) return { kind: 'error', text: 'Ada kurung tutup ")" yang tidak punya pasangan "(".' };

    const usesNames = /\b(LET|LAMBDA)\s*\(/i.test(src);
    if (!usesNames) {
      for (const id of s.idents) {
        if (id.call) continue;
        const up = id.name.toUpperCase();
        if (CELL_RE.test(id.name) || up === 'TRUE' || up === 'FALSE') continue;
        if (id.prev === '$' || id.prev === ':' || id.next === ':' || id.next === '!' || id.next === '$') continue;
        if (/^[A-Za-z]{1,3}$/.test(id.name) && (src[id.end] === ':' || src[id.start - 1] === ':')) continue;
        if (c >= id.start && c <= id.end) continue; // masih diketik
        if (cat.byName.has(up)) return { kind: 'warn', text: `${up} adalah fungsi. Tambahkan kurung: ${up}(...).` };
        return { kind: 'warn', text: `"${id.name}" dibaca sebagai nama, bukan teks. Kalau maksudnya teks, apit dengan kutip: "${id.name}".` };
      }
    }

    // Kata yang sedang diketik di posisi caret.
    const typing = s.idents.find((id) => !id.call && c >= id.start && c <= id.end && id.prev !== '$' && id.next !== '$');
    if (typing && !CELL_RE.test(typing.name) && !/^(TRUE|FALSE)$/i.test(typing.name) && !usesNames) {
      const up = typing.name.toUpperCase();
      if (cat.byName.has(up)) return { kind: 'info', text: `Lanjutkan dengan kurung buka: ${up}( atau tekan Tab.` };
      return { kind: 'info', text: 'Lanjutkan mengetik nama fungsi atau alamat sel.' };
    }

    if (s.open > 0) {
      return { kind: 'info', text: s.open === 1 ? 'Masih ada 1 kurung yang belum ditutup.' : `Masih ada ${s.open} kurung yang belum ditutup.` };
    }

    try {
      XL.parse(src);
    } catch (err) {
      return { kind: 'error', text: (err && err.message) || 'Penulisan rumus belum benar.' };
    }
    return { kind: 'ok', text: 'Rumus lengkap. Tekan Enter untuk menjalankan.' };
  }

  /* ---------- Komponen ---------- */

  // Satu kartu dipakai bersama oleh semua spreadsheet di halaman, supaya
  // pergantian halaman tidak meninggalkan elemen atau listener yatim.
  let shared = null;
  function getShared() {
    if (shared && shared.card.isConnected) return shared;
    const card = document.createElement('div');
    card.className = 'fassist';
    card.hidden = true;
    card.innerHTML = `
      <ul class="fassist-list" role="listbox" id="fassist-list" aria-label="Saran fungsi"></ul>
      <div class="fassist-sig"></div>
      <p class="fassist-lint" role="status" aria-live="polite"></p>`;
    document.body.appendChild(card);
    shared = {
      card,
      list: card.querySelector('.fassist-list'),
      sig: card.querySelector('.fassist-sig'),
      lintEl: card.querySelector('.fassist-lint'),
      owner: null,
    };
    // Klik pada kartu tidak boleh mengambil fokus dari editor.
    card.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const li = e.target.closest('li[data-i]');
      if (li && shared.owner) shared.owner.accept(+li.dataset.i);
    });
    // Selama memblok sel dengan mouse/jari, kartu dibuat tembus supaya tidak menghalangi.
    document.addEventListener('pointerdown', (e) => { if (!card.hidden && e.target.closest && e.target.closest('.sheet-grid')) card.classList.add('is-dim'); }, true);
    document.addEventListener('pointerup', () => card.classList.remove('is-dim'), true);
    document.addEventListener('pointercancel', () => card.classList.remove('is-dim'), true);
    const reposition = () => { if (!card.hidden && shared.owner) shared.owner.place(); };
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return shared;
  }

  class FormulaAssist {
    constructor(view) {
      this.view = view;
      this.input = null;
      this.items = [];
      this.active = 0;
      this.word = null;
      this.dismissed = null;   // teks saat saran ditutup dengan Esc
    }

    get ui() { return getShared(); }
    get card() { return this.ui.card; }
    get list() { return this.ui.list; }
    get sig() { return this.ui.sig; }
    get lintEl() { return this.ui.lintEl; }

    attach(input) {
      input.setAttribute('aria-autocomplete', 'list');
      input.setAttribute('aria-controls', 'fassist-list');
      input.setAttribute('aria-expanded', 'false');
      const refresh = () => { if (this.view.editing && this.view.editing.input === input) this.update(input); };
      input.addEventListener('keyup', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) refresh();
      });
      input.addEventListener('click', refresh);
    }

    /** Dipanggil setiap isi editor atau posisi caret berubah. */
    update(input) {
      this.input = input;
      this.ui.owner = this;
      const val = input.value;
      if (val[0] !== '=') { this.hide(); return; }
      const caret = input.selectionStart == null ? val.length : input.selectionStart;
      const before = val.slice(1, caret);
      const s = scan(val.slice(1), caret - 1);

      // Kata yang sedang diketik tepat sebelum caret.
      this.word = null;
      let items = [];
      // Alamat sel seperti A1 atau $B$2 tidak memicu saran.
      const m = !s.inStr && /([A-Za-z_][A-Za-z0-9_.]*)$/.exec(before);
      const after = val.slice(caret);
      if (m && !IDENT_CHAR.test(after[0] || '') && !CELL_RE.test(m[1]) && before[m.index - 1] !== '$') {
        this.word = { start: m.index + 1, end: caret, text: m[1] };
        if (this.dismissed !== val) items = suggest(m[1]);
        // Nama sudah lengkap dan kurungnya sudah ada: tidak perlu daftar.
        if (items.length === 1 && items[0].name === m[1].toUpperCase() && after[0] === '(') items = [];
      }
      if (items.length) {
        const prevName = this.items[this.active] && this.items[this.active].name;
        this.items = items;
        const keep = items.findIndex((f) => f.name === prevName);
        this.active = keep >= 0 ? keep : 0;
      } else {
        this.items = [];
        this.active = 0;
      }
      this.renderList();

      // Petunjuk sintaks: dari item yang disorot, atau dari fungsi tempat caret berada.
      if (this.items.length) this.renderSig(this.items[this.active], -1);
      else if (s.call && s.call.name && getCatalog().byName.has(s.call.name)) this.renderSig(getCatalog().byName.get(s.call.name), s.call.arg);
      else this.renderSig(null);

      const l = lint(val, caret);
      this.lintEl.className = 'fassist-lint is-' + l.kind;
      this.lintEl.textContent = l.text;

      this.show();
    }

    renderList() {
      const input = this.input;
      if (!this.items.length) {
        this.list.hidden = true;
        this.list.innerHTML = '';
        if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
        return;
      }
      this.list.hidden = false;
      this.list.innerHTML = this.items.map((f, i) => `
        <li role="option" id="fassist-o${i}" data-i="${i}" aria-selected="${i === this.active}" class="${i === this.active ? 'is-active' : ''}">
          <span class="fassist-name">${f.name}</span>
          <span class="fassist-desc">${escapeHtml(shorten(f.desc))}</span>
        </li>`).join('');
      if (input) {
        input.setAttribute('aria-expanded', 'true');
        input.setAttribute('aria-activedescendant', `fassist-o${this.active}`);
      }
      const act = this.list.children[this.active];
      if (act) act.scrollIntoView({ block: 'nearest' });
    }

    renderSig(fn, argIndex) {
      if (!fn) { this.sig.hidden = true; this.sig.innerHTML = ''; return; }
      const { name, args } = splitSyntax(fn.syntax);
      const hi = argIndex >= 0 ? activeArg(args, argIndex) : -1;
      const parts = args.map((a, i) => i === hi ? `<b>${escapeHtml(a)}</b>` : escapeHtml(a));
      const tail = this.items.length ? '<span class="fassist-key">Tab</span> untuk memakai' : '';
      this.sig.hidden = false;
      this.sig.innerHTML = `
        <code class="fassist-syntax">${escapeHtml(name)}(${parts.join(', ')})</code>
        ${fn.desc ? `<span class="fassist-help">${escapeHtml(fn.desc)}</span>` : ''}
        ${tail ? `<span class="fassist-tip">${tail}</span>` : ''}`;
    }

    /** Menangani tombol saat kartu terbuka. Mengembalikan true bila tombol sudah dipakai. */
    handleKey(e) {
      if (this.card.hidden || !this.items.length) return false;
      const k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        const n = this.items.length;
        this.active = (this.active + (k === 'ArrowDown' ? 1 : -1) + n) % n;
        this.renderList();
        this.renderSig(this.items[this.active], -1);
        this.place();
        return true;
      }
      // Seperti Excel: Tab memilih saran, Enter tetap menjalankan rumus.
      if (k === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        this.accept(this.active);
        return true;
      }
      if (k === 'Escape') {
        e.preventDefault();
        this.dismissed = this.input.value;
        this.items = [];
        this.update(this.input);
        return true;
      }
      return false;
    }

    accept(i) {
      const f = this.items[i];
      const input = this.input;
      if (!f || !input || !this.word) return;
      const val = input.value;
      const hasParen = val[this.word.end] === '(';
      const insert = f.name + (hasParen ? '' : '(');
      input.value = val.slice(0, this.word.start) + insert + val.slice(this.word.end);
      const pos = this.word.start + insert.length + (hasParen ? 1 : 0);
      input.focus();
      input.setSelectionRange(pos, pos);
      this.items = [];
      // Beri tahu SheetView agar sel dan bilah rumus ikut sinkron.
      this.view.onEditorInput(input);
    }

    show() {
      if (this.card.hidden) this.card.hidden = false;
      this.place();
    }

    hide() {
      if (this.ui.owner !== this && this.ui.owner) return;
      this.card.hidden = true;
      this.items = [];
      this.dismissed = null;
      if (this.input) {
        this.input.setAttribute('aria-expanded', 'false');
        this.input.removeAttribute('aria-activedescendant');
      }
    }

    /** Kotak layar yang memuat semua sel berisi (sampai baris & kolom terakhir yang terisi). */
    dataRect() {
      const v = this.view;
      if (!v.tds || !v.model) return null;
      let R = -1; let C = -1;
      for (let r = 0; r < v.model.rows; r++) {
        for (let c = 0; c < v.model.cols; c++) if (v.model.displayText(r, c)) { if (r > R) R = r; if (c > C) C = c; }
      }
      if (R < 0) return null;
      const last = v.tds[R][C].getBoundingClientRect();
      const box = v.scroll.getBoundingClientRect();
      return { bottom: Math.min(last.bottom, box.bottom), right: Math.min(last.right, box.right) };
    }

    place() {
      const input = this.input;
      if (!input || !input.isConnected) { this.hide(); return; }
      const r = input.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const width = Math.min(380, vw - 16);
      this.card.style.width = width + 'px';
      let left = Math.min(Math.max(8, r.left), vw - width - 8);
      const h = this.card.offsetHeight;
      let top = r.bottom + 4;
      if (top + h > vh - 8 && r.top - h - 4 > 8) top = r.top - h - 4;
      // Jangan menutupi sel berisi data: pengguna sering memblok sel di sana saat menulis rumus.
      // Urutan: di bawah area data, di atas bilah rumus, lalu di kanan area data.
      const data = this.dataRect();
      if (data) {
        const bar = this.view.root.querySelector('.sheet-bar');
        const head = document.querySelector('.site-header');
        const minTop = (head ? head.getBoundingClientRect().bottom : 0) + 8;
        const below = Math.max(r.bottom, data.bottom) + 6;
        const above = (bar ? bar.getBoundingClientRect().top : r.top) - h - 6;
        if (below + h <= vh - 8) top = below;
        else if (above >= minTop) top = above;
        else if (vw - data.right - 8 >= width + 8) { left = data.right + 8; top = Math.min(Math.max(minTop, r.top), vh - h - 8); }
      }
      this.card.style.left = left + 'px';
      this.card.style.top = top + 'px';
      // Sembunyikan bila editornya sudah tergulir keluar layar.
      this.card.style.visibility = r.bottom < 0 || r.top > vh ? 'hidden' : '';
    }
  }

  function shorten(text) {
    if (!text) return '';
    const first = text.replace(/\.\s[^]*$/, '.');
    return first.length > 70 ? first.slice(0, 68) + '…' : first;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  XL.FormulaAssist = FormulaAssist;
  XL.lintFormula = lint;
  XL.suggestFunctions = suggest;
  XL.functionCatalog = getCatalog;
  XL.splitSyntax = splitSyntax;
  XL.activeArg = activeArg;
  XL.closestFunction = closest;
  XL.editDistance = editDistance;
})(window);
