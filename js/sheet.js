/*
 * Model lembar kerja (perhitungan, spill array) dan komponen grid interaktif.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const { isErr, isArr } = XL;
  const DATE_FMT = 'dd/mm/yyyy';

  const key = (r, c) => r + ':' + c;

  function parseLiteral(raw) {
    if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
    if (raw === null || raw === undefined || raw === '') return null;
    const s = String(raw);
    if (s[0] === "'") return s.slice(1);
    const t = s.trim();
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return parseFloat(t);
    if (/^true$/i.test(t)) return true;
    if (/^false$/i.test(t)) return false;
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Model                                                               */
  /* ------------------------------------------------------------------ */

  class SheetModel {
    constructor(rows, cols) {
      this.rows = rows;
      this.cols = cols;
      this.cells = new Map();   // key -> { raw, f, s }
      this.values = new Map();  // key -> { v, f, spillFrom }
      this.astCache = new Map();
    }

    getCell(r, c) { return this.cells.get(key(r, c)) || null; }

    setCell(r, c, raw, f, s) {
      const k = key(r, c);
      const prev = this.cells.get(k);
      const style = s !== undefined ? s : prev ? prev.s : null;
      const fmt = f !== undefined ? f : prev ? prev.f : null;
      const value = raw === null || raw === undefined ? '' : raw;
      if (value === '' && !fmt && !style) this.cells.delete(k);
      else this.cells.set(k, { raw: value, f: fmt || null, s: style || null });
    }

    /** data: array baris; sel bisa berupa nilai biasa atau { v, f, s }. */
    load(data, r0 = 0, c0 = 0) {
      data.forEach((row, i) => {
        row.forEach((cell, j) => {
          if (cell === undefined || cell === null) return;
          if (typeof cell === 'object') this.setCell(r0 + i, c0 + j, cell.v === undefined ? '' : cell.v, cell.f, cell.s);
          else this.setCell(r0 + i, c0 + j, cell);
        });
      });
      return this;
    }

    snapshot() {
      return [...this.cells.entries()].map(([k, v]) => [k, v.raw, v.f, v.s]);
    }

    restore(list) {
      this.cells.clear();
      if (!Array.isArray(list)) return;
      for (const item of list) {
        // Data dari localStorage bisa rusak atau diubah tangan: terima hanya bentuk yang sah.
        if (!Array.isArray(item) || typeof item[0] !== 'string' || !/^\d+:\d+$/.test(item[0])) continue;
        const [k, raw, f, s] = item;
        const [r, c] = k.split(':').map(Number);
        const okRaw = typeof raw === 'number' ? Number.isFinite(raw) : typeof raw === 'string' || typeof raw === 'boolean';
        if (!okRaw || r >= this.rows || c >= this.cols) continue;
        this.cells.set(k, {
          raw: typeof raw === 'string' ? raw.slice(0, 2000) : raw,
          f: typeof f === 'string' ? f.slice(0, 40) : null,
          s: s && typeof s === 'object' && !Array.isArray(s) ? s : null,
        });
      }
    }

    ast(raw) {
      let ast = this.astCache.get(raw);
      if (ast === undefined) {
        try { ast = XL.parse(raw.slice(1)); }
        catch (e) { ast = { t: 'syntaxError', message: e.message }; }
        this.astCache.set(raw, ast);
      }
      return ast;
    }

    /** Menilai rumus di posisi tertentu memakai nilai yang sudah dihitung. */
    evaluateAt(formula, r, c) {
      const ast = this.ast(formula);
      if (ast.t === 'syntaxError') return new XL.XLError('#ERROR!', ast.message);
      return XL.evaluate(ast, {
        rows: this.rows,
        cols: this.cols,
        origin: { r, c },
        getCell: (rr, cc) => this.valueAt(rr, cc),
      });
    }

    valueAt(r, c) {
      if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) return new XL.XLError('#REF!');
      const v = this.values.get(key(r, c));
      return v ? v.v : null;
    }

    formatOf(r, c) {
      const cell = this.getCell(r, c);
      if (cell && cell.f) return cell.f;
      const v = this.values.get(key(r, c));
      return v ? v.f : null;
    }

    /** Hitung ulang seluruh lembar. Dua putaran agar sel yang merujuk hasil spill ikut benar. */
    recalc() {
      let spill = new Map();
      let blocked = new Set();
      let cache = new Map();

      for (let pass = 0; pass < 2; pass++) {
        cache = new Map();
        const visiting = new Set();
        const getCell = (r, c) => {
          if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) return new XL.XLError('#REF!', 'Referensi di luar lembar.');
          const k = key(r, c);
          const cell = this.cells.get(k);
          const raw = cell ? cell.raw : '';
          if (raw === '' || raw === null) {
            const s = spill.get(k);
            return s ? s.v : null;
          }
          if (typeof raw === 'string' && raw[0] === '=' && raw.length > 1) {
            let res;
            if (cache.has(k)) res = cache.get(k);
            else if (visiting.has(k)) return new XL.XLError('#CIRC!', 'Referensi melingkar: rumus ini merujuk ke dirinya sendiri.');
            else {
              visiting.add(k);
              const ast = this.ast(raw);
              res = ast.t === 'syntaxError'
                ? new XL.XLError('#ERROR!', ast.message)
                : XL.evaluate(ast, { getCell, rows: this.rows, cols: this.cols, origin: { r, c } });
              visiting.delete(k);
              cache.set(k, res);
            }
            if (isArr(res)) return blocked.has(k) ? new XL.XLError('#SPILL!') : res[0][0];
            return res;
          }
          return parseLiteral(raw);
        };

        for (const k of this.cells.keys()) {
          const [r, c] = k.split(':').map(Number);
          getCell(r, c);
        }

        const nextSpill = new Map();
        const nextBlocked = new Set();
        const origins = [...cache.entries()]
          .filter(([, v]) => isArr(v))
          .map(([k, v]) => { const [r, c] = k.split(':').map(Number); return { k, r, c, v }; })
          .sort((a, b) => a.r - b.r || a.c - b.c);
        for (const o of origins) {
          const h = o.v.length;
          const w = o.v[0].length;
          let ok = o.r + h <= this.rows && o.c + w <= this.cols;
          for (let i = 0; ok && i < h; i++) {
            for (let j = 0; ok && j < w; j++) {
              if (i === 0 && j === 0) continue;
              const k2 = key(o.r + i, o.c + j);
              const cell = this.cells.get(k2);
              if ((cell && cell.raw !== '') || nextSpill.has(k2)) ok = false;
            }
          }
          if (!ok) { nextBlocked.add(o.k); continue; }
          for (let i = 0; i < h; i++) {
            for (let j = 0; j < w; j++) {
              if (i === 0 && j === 0) continue;
              nextSpill.set(key(o.r + i, o.c + j), { v: o.v[i][j], from: o.k, i, j });
            }
          }
        }
        spill = nextSpill;
        blocked = nextBlocked;
      }

      // Simpan hasil akhir.
      const values = new Map();
      for (const [k, cell] of this.cells) {
        if (cell.raw === '' || cell.raw === null) continue;
        const [r, c] = k.split(':').map(Number);
        if (typeof cell.raw === 'string' && cell.raw[0] === '=' && cell.raw.length > 1) {
          let v = cache.get(k);
          let spillShape = null;
          if (isArr(v)) {
            if (blocked.has(k)) v = new XL.XLError('#SPILL!', 'Area hasil (spill) terhalang sel lain yang berisi data.');
            else { spillShape = [v.length, v[0].length]; v = v[0][0]; }
          }
          values.set(k, { v, f: cell.f || this.inferFormat(cell.raw, 0, 0), formula: true, spillShape });
        } else {
          values.set(k, { v: parseLiteral(cell.raw), f: cell.f });
        }
      }
      for (const [k, s] of spill) {
        const [or, oc] = s.from.split(':').map(Number);
        const originCell = this.cells.get(s.from);
        const cell = this.cells.get(k);
        values.set(k, {
          v: s.v,
          f: (cell && cell.f) || this.inferFormat(originCell.raw, s.i, s.j, or, oc),
          spillFrom: s.from,
        });
      }
      this.values = values;
      return this;
    }

    /** Menebak format hasil rumus (mis. DATE menghasilkan tanggal). */
    inferFormat(raw, i, j) {
      const ast = this.ast(raw);
      if (ast.t === 'syntaxError') return null;
      const fmtOfRef = (r, c) => {
        const cell = this.getCell(r, c);
        return cell && cell.f ? cell.f : null;
      };
      const walk = (n) => {
        if (!n) return null;
        if (n.t === 'ref') return fmtOfRef(n.r, n.c);
        if (n.t === 'range') {
          const cc = n.c1 + Math.min(j, n.c2 - n.c1);
          return fmtOfRef(n.r1 + Math.min(i, n.r2 - n.r1), cc) || fmtOfRef(Math.min(n.r1 + 1, n.r2), cc);
        }
        if (n.t === 'bin' && (n.op === '+' || n.op === '-')) {
          const fa = walk(n.a);
          if (fa && XL.isDateCode(fa)) return n.op === '-' && walk(n.b) && XL.isDateCode(walk(n.b)) ? null : fa;
          return null;
        }
        if (n.t === 'fn') {
          if (XL.DATE_FUNCS.has(n.name)) return DATE_FMT;
          if (['FILTER', 'SORT', 'SORTBY', 'UNIQUE', 'MIN', 'MAX', 'SUM', 'AVERAGE', 'SUMIF', 'SUMIFS', 'MAXIFS', 'MINIFS', 'IFERROR', 'IFNA', 'ROUND'].includes(n.name)) {
            const src = n.name === 'SUMIF' ? (n.args[2] || n.args[0]) : n.args[0];
            const f = walk(src);
            return ['SUM', 'AVERAGE', 'SUMIF', 'SUMIFS'].includes(n.name) && f && XL.isDateCode(f) ? null : f;
          }
          if (n.name === 'XLOOKUP' || n.name === 'INDEX') return walk(n.name === 'XLOOKUP' ? n.args[2] : n.args[0]);
        }
        return null;
      };
      return walk(ast);
    }

    displayText(r, c) {
      const v = this.values.get(key(r, c));
      if (!v) return '';
      return SheetModel.format(v.v, v.f);
    }

    static format(v, f) {
      if (v === null || v === undefined) return '';
      if (isErr(v)) return v.code;
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      if (typeof v === 'number') return f ? XL.formatValue(v, f) : XL.formatGeneral(v);
      return String(v);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Input pengguna -> isi sel (tanggal, persen, angka)                  */
  /* ------------------------------------------------------------------ */

  function interpretInput(text) {
    const s = text.trim();
    if (text[0] === '=' ) return { raw: XL.normalizeFormula(text.trim()) };
    let m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
    if (m) {
      const d = +m[1], mo = +m[2], y = +m[3];
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return { raw: XL.serialFromYMD(y, mo, d), f: DATE_FMT };
    }
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (m) return { raw: XL.serialFromYMD(+m[1], +m[2], +m[3]), f: DATE_FMT };
    m = /^([+-]?\d+\.?\d*)%$/.exec(s);
    if (m) return { raw: parseFloat(m[1]) / 100, f: '0%' };
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return { raw: parseFloat(s) };
    return { raw: text };
  }

  /** Tambah (d=1) atau kurangi (d=-1) jumlah angka desimal pada kode format. */
  function bumpDecimals(code, d) {
    if (code && XL.isDateCode(code)) return code;
    return (code && !/^general$/i.test(code) ? code : '0').replace(/0(?:\.([0#]+))?(?=[^0#.]*$)/, (m, dec = '') => {
      const n = Math.max(0, Math.min(10, dec.length + d));
      return n ? '0.' + '0'.repeat(n) : '0';
    });
  }

  function rawToEditText(cell) {
    if (!cell) return '';
    const raw = cell.raw;
    if (typeof raw === 'number') {
      if (cell.f && XL.isDateCode(cell.f)) return XL.formatValue(raw, DATE_FMT);
      if (cell.f && cell.f.includes('%')) return XL.formatGeneral(raw * 100) + '%';
      return XL.formatGeneral(raw);
    }
    if (typeof raw === 'boolean') return raw ? 'TRUE' : 'FALSE';
    return raw == null ? '' : String(raw);
  }

  /* ------------------------------------------------------------------ */
  /* Tampilan grid                                                       */
  /* ------------------------------------------------------------------ */

  const REF_TRIGGER = /[=(,;+\-*/^&<>:]\s*$/;
  let uid = 0;

  class SheetView {
    constructor(root, model, opts) {
      this.root = root;
      this.model = model;
      this.opts = Object.assign({
        editable: true,
        isLocked: null,          // fungsi (r,c) -> true bila sel terkunci
        formulaBar: true,
        statusBar: true,
        colWidths: [],
        defaultColWidth: 96,
        label: 'Lembar kerja',
        onChange: null,
        onPick: null,            // dipanggil saat sel diklik; kembalikan true bila klik sudah ditangani
        highlight: null,         // { r1, c1, r2, c2 }
        initial: null,           // { r, c }
        layoutKey: null,         // kunci localStorage untuk mengingat lebar kolom & tinggi baris
        chrome: null,            // { file, tab } -> bingkai ala Excel (judul, ribbon, tab lembar)
      }, opts || {});
      // Baris Excel lebih rapat; di layar sentuh tetap 28 supaya mudah diketuk.
      this.rowH = this.opts.chrome && !(global.matchMedia && matchMedia('(pointer: coarse)').matches) ? 24 : 28;
      this.id = 'sheet' + (++uid);
      this.sel = { r: 0, c: 0, r2: 0, c2: 0 };
      if (this.opts.initial) this.sel = { r: this.opts.initial.r, c: this.opts.initial.c, r2: this.opts.initial.r, c2: this.opts.initial.c };
      this.editing = null;
      this.undoStack = [];
      this.redoStack = [];
      this.clip = null;
      this.prevSel = [];
      this.build();
      const saved = this.loadLayout();
      this.model.recalc();
      if (!saved) {
        this.fitColumns();
        // Lebar diukur ulang setelah font web selesai dimuat (ukuran huruf cadangan berbeda).
        if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (!this.userSized && this.root.isConnected) { this.fitColumns(); this.afterResize(); } });
      }
      this.renderValues();
      this.updateSelection(false);
    }

    canEdit(r, c) {
      if (!this.opts.editable) return false;
      return !(this.opts.isLocked && this.opts.isLocked(r, c));
    }

    /* ---------- DOM ---------- */

    build() {
      const o = this.opts;
      const m = this.model;
      this.root.classList.add('sheet');
      this.root.innerHTML = '';
      this.root.style.setProperty('--row-h', this.rowH + 'px');
      const chrome = o.chrome ? XL.sheetChrome(this, o.chrome) : null;
      if (chrome) {
        this.root.classList.add('sheet--xl');
        this.root.appendChild(chrome.top);
      }

      if (o.formulaBar) {
        const bar = document.createElement('div');
        bar.className = 'sheet-bar';
        this.nameBox = document.createElement('input');
        this.nameBox.className = 'sheet-namebox';
        this.nameBox.type = 'text';
        this.nameBox.spellcheck = false;
        this.nameBox.autocomplete = 'off';
        this.nameBox.setAttribute('aria-label', 'Name Box: sel aktif. Ketik alamat lalu Enter untuk berpindah.');
        this.nameBox.addEventListener('focus', () => this.nameBox.select());
        this.nameBox.addEventListener('blur', () => this.updateSelection(false));
        this.nameBox.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return;
          e.preventDefault();
          if (e.key === 'Enter') this.goTo(this.nameBox.value);
          this.scroll.focus({ preventScroll: true });
        });
        const fx = document.createElement('span');
        fx.className = 'sheet-fx';
        fx.textContent = 'fx';
        fx.setAttribute('aria-hidden', 'true');
        this.barInput = document.createElement('input');
        this.barInput.className = 'sheet-formula';
        this.barInput.type = 'text';
        this.barInput.spellcheck = false;
        this.barInput.autocomplete = 'off';
        this.barInput.setAttribute('aria-label', 'Isi sel aktif');
        if (o.editable) {
          // Tombol ✕ dan ✓ seperti di Formula Bar; hanya aktif saat sel sedang diisi.
          const ok = document.createElement('span');
          ok.className = 'sheet-okno';
          ok.innerHTML = '<button type="button" data-ed="no" tabindex="-1" title="Batal (Esc)" aria-label="Batalkan isi sel">✕</button><button type="button" data-ed="ok" tabindex="-1" title="Simpan (Enter)" aria-label="Simpan isi sel">✓</button>';
          ok.addEventListener('mousedown', (e) => e.preventDefault());
          ok.addEventListener('click', (e) => {
            const b = e.target.closest('[data-ed]');
            if (!b || !this.editing) return;
            if (b.dataset.ed === 'ok') this.commitEdit(true);
            else { this.cancelEdit(); this.scroll.focus({ preventScroll: true }); }
          });
          bar.classList.add('has-okno');
          bar.append(this.nameBox, ok, fx, this.barInput);
        } else bar.append(this.nameBox, fx, this.barInput);
        this.root.appendChild(bar);
        this.barInput.addEventListener('focus', () => this.onBarFocus());
        this.barInput.addEventListener('input', () => this.onEditorInput(this.barInput));
        this.barInput.addEventListener('keydown', (e) => this.onEditorKey(e));
        this.barInput.addEventListener('blur', () => this.onEditorBlur(this.barInput));
      }

      // Saran fungsi, petunjuk sintaks, dan linter rumus.
      this.assist = XL.FormulaAssist && o.editable ? new XL.FormulaAssist(this) : null;
      if (this.assist && this.barInput) this.assist.attach(this.barInput);

      const scroll = document.createElement('div');
      scroll.className = 'sheet-scroll';
      scroll.tabIndex = 0;
      scroll.setAttribute('role', 'region');
      scroll.setAttribute('aria-label', o.label + '. Gunakan tombol panah untuk berpindah sel' + (o.editable ? ', ketik untuk mengisi, Enter untuk menyimpan.' : '.'));
      this.scroll = scroll;

      const table = document.createElement('table');
      table.className = 'sheet-grid';
      table.setAttribute('role', 'presentation');
      const colgroup = document.createElement('colgroup');
      const rh = document.createElement('col');
      rh.style.width = '40px';
      colgroup.appendChild(rh);
      this.colEls = [];
      this.widths = [];
      for (let c = 0; c < m.cols; c++) {
        const col = document.createElement('col');
        const w = o.colWidths[c] || o.defaultColWidth;
        col.style.width = w + 'px';
        colgroup.appendChild(col);
        this.colEls.push(col);
        this.widths.push(w);
      }
      // Kolom pengisi: menyerap sisa lebar sehingga grid selalu selebar kotaknya.
      colgroup.appendChild(document.createElement('col'));
      table.appendChild(colgroup);

      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      const corner = document.createElement('th');
      corner.className = 'corner';
      corner.title = 'Pilih semua sel (Ctrl+A)';
      hr.appendChild(corner);
      this.colHeads = [];
      for (let c = 0; c < m.cols; c++) {
        const th = document.createElement('th');
        th.textContent = XL.indexToCol(c);
        th.dataset.c = c;
        th.className = 'col-head';
        const grip = document.createElement('span');
        grip.className = 'col-resizer';
        grip.dataset.c = c;
        grip.title = 'Seret untuk mengubah lebar kolom. Klik ganda: sesuaikan dengan isi.';
        th.appendChild(grip);
        hr.appendChild(th);
        this.colHeads.push(th);
      }
      const fillHead = document.createElement('th');
      fillHead.className = 'col-fill';
      fillHead.setAttribute('aria-hidden', 'true');
      hr.appendChild(fillHead);
      thead.appendChild(hr);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      this.tds = [];
      this.rowHeads = [];
      this.rowEls = [];
      for (let r = 0; r < m.rows; r++) {
        const tr = document.createElement('tr');
        this.rowEls.push(tr);
        const th = document.createElement('th');
        th.textContent = r + 1;
        th.className = 'row-head';
        th.dataset.r = r;
        const grip = document.createElement('span');
        grip.className = 'row-resizer';
        grip.dataset.r = r;
        grip.title = 'Seret untuk mengubah tinggi baris. Klik ganda: kembalikan tinggi semula.';
        th.appendChild(grip);
        tr.appendChild(th);
        this.rowHeads.push(th);
        const row = [];
        for (let c = 0; c < m.cols; c++) {
          const td = document.createElement('td');
          td.dataset.r = r;
          td.dataset.c = c;
          tr.appendChild(td);
          row.push(td);
        }
        const fill = document.createElement('td');
        fill.className = 'cell-fill';
        fill.setAttribute('aria-hidden', 'true');
        tr.appendChild(fill);
        this.tds.push(row);
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      scroll.appendChild(table);
      this.table = table;
      // Bingkai pilihan yang meluncur halus antarsel, seperti Excel versi baru.
      this.selBox = document.createElement('div');
      this.selBox.className = 'sel-box';
      this.selBox.setAttribute('aria-hidden', 'true');
      scroll.appendChild(this.selBox);
      // Bingkai putus-putus untuk sel/rentang yang sedang ditunjuk saat menulis rumus.
      this.refBox = document.createElement('div');
      this.refBox.className = 'ref-box';
      this.refBox.setAttribute('aria-hidden', 'true');
      this.refBox.hidden = true;
      scroll.appendChild(this.refBox);
      this.root.classList.add('has-selbox');
      if (!o.editable && global.ResizeObserver) {
        let raf0 = 0;
        new ResizeObserver(() => { cancelAnimationFrame(raf0); raf0 = requestAnimationFrame(() => this.placeSelBox()); }).observe(table);
      }
      if (o.editable) {
        // Kotak kecil di pojok kanan bawah pilihan: seret untuk menyalin rumus seperti Excel.
        const handle = document.createElement('div');
        handle.className = 'fill-handle';
        handle.title = 'Seret untuk menyalin ke bawah atau ke samping. Klik ganda: isi ke bawah otomatis.';
        handle.addEventListener('mousedown', (e) => this.onHandleDown(e));
        handle.addEventListener('dblclick', (e) => { e.preventDefault(); e.stopPropagation(); this.autoFillDown(); });
        scroll.appendChild(handle);
        this.handle = handle;
        // Posisi kotak dihitung dari tata letak; hitung ulang saat lembar baru tampil atau berubah ukuran.
        if (global.ResizeObserver) {
          let raf = 0;
          // Ditunda satu frame agar tidak memicu peringatan "ResizeObserver loop".
          new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (this.sel) { this.placeHandle(); this.placeSelBox(); } }); }).observe(table);
        }
      }
      this.root.appendChild(scroll);

      this.live = document.createElement('div');
      this.live.className = 'visually-hidden';
      this.live.setAttribute('aria-live', 'polite');
      this.root.appendChild(this.live);

      if (chrome) this.root.appendChild(chrome.foot);
      if (o.statusBar) {
        this.status = document.createElement('div');
        this.status.className = 'sheet-status';
        this.status.innerHTML = '<span></span><span></span>';
        this.root.appendChild(this.status);
      }

      scroll.addEventListener('pointerdown', (e) => this.onResizeDown(e));
      scroll.addEventListener('mousedown', (e) => this.onMouseDown(e));
      scroll.addEventListener('mouseover', (e) => this.onMouseOver(e));
      scroll.addEventListener('dblclick', (e) => this.onDblClick(e));
      scroll.addEventListener('click', (e) => this.onTap(e));
      scroll.addEventListener('keydown', (e) => this.onGridKey(e));
      scroll.addEventListener('paste', (e) => this.onPaste(e));
      scroll.addEventListener('copy', (e) => { if (!this.editing) e.preventDefault(); });
    }

    /* ---------- Render ---------- */

    renderValues() {
      const m = this.model;
      const hl = this.opts.highlight;
      for (let r = 0; r < m.rows; r++) {
        for (let c = 0; c < m.cols; c++) {
          const td = this.tds[r][c];
          if (this.editing && this.editing.r === r && this.editing.c === c && this.editing.inCell) continue;
          const entry = m.values.get(key(r, c));
          const cell = m.getCell(r, c);
          let cls = '';
          let text = '';
          td.removeAttribute('title');
          if (entry) {
            text = SheetModel.format(entry.v, entry.f);
            const v = entry.v;
            if (isErr(v)) {
              cls = 'is-err';
              td.title = v.message ? v.code + ' — ' + v.message : v.code;
            } else if (typeof v === 'number') cls = 'is-num';
            else if (typeof v === 'boolean') cls = 'is-bool';
            else cls = 'is-text';
            if (entry.spillFrom) cls += ' is-spill';
            if (entry.spillShape) cls += ' is-spill-origin';
          }
          if (cell && cell.s === 'h') cls += ' is-head';
          if (this.opts.isLocked && this.opts.isLocked(r, c)) cls += ' is-locked';
          if (hl && r >= hl.r1 && r <= hl.r2 && c >= hl.c1 && c <= hl.c2) cls += ' is-target';
          // Sel yang nilainya baru berubah berkedip sebentar (ikut terlihat saat rumus lain ikut terhitung ulang).
          if (this.rendered && td._t !== text && text !== '') cls += ' is-changed';
          td._t = text;
          td.className = cls.trim();
          td.textContent = text;
        }
      }
      this.markOverflow();
      this.rendered = true;
      this.updateStatus();
    }

    placeSelBox() {
      const box = this.selBox;
      if (!box) return;
      const { r0, r1, c0, c1 } = this.range();
      this.placeBox(box, r0, c0, r1, c1);
      if (!box.classList.contains('is-ready')) requestAnimationFrame(() => box.classList.add('is-ready'));
    }

    showRefBox() {
      const box = this.refBox;
      if (!box) return;
      const ref = this.editing && this.lastRef;
      if (!ref) { box.hidden = true; return; }
      const a = ref.anchor;
      const z = ref.cur;
      const r0 = ref.kind === 'col' ? 0 : Math.min(a.r, z.r);
      const r1 = ref.kind === 'col' ? this.model.rows - 1 : Math.max(a.r, z.r);
      box.hidden = false;
      this.placeBox(box, r0, Math.min(a.c, z.c), r1, Math.max(a.c, z.c));
      const td = this.tds[z.r][z.c];
      if (td && td.scrollIntoView) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    placeBox(box, r0, c0, r1, c1) {
      const sc = this.scroll;
      const b = sc.getBoundingClientRect();
      if (!b.width) return;
      const a = this.tds[r0][c0].getBoundingClientRect();
      const z = this.tds[r1][c1].getBoundingClientRect();
      const left = a.left - b.left + sc.scrollLeft - sc.clientLeft - 1;
      const top = a.top - b.top + sc.scrollTop - sc.clientTop - 1;
      box.style.transform = `translate(${left}px, ${top}px)`;
      box.style.width = (z.right - a.left + 1) + 'px';
      box.style.height = (z.bottom - a.top + 1) + 'px';
    }

    /**
     * Seperti Excel: teks yang lebih panjang dari selnya meluber ke sel kosong
     * di sebelah kanan, dan terpotong di sel berikutnya yang berisi.
     */
    markOverflow() {
      const m = this.model;
      for (let r = 0; r < m.rows; r++) {
        for (let c = 0; c < m.cols; c++) {
          const td = this.tds[r][c];
          if (!td.classList.contains('is-text') || !td.textContent) continue;
          if (this.editing && this.editing.r === r && this.editing.c === c && this.editing.inCell) continue;
          let room = this.widths[c];
          let cc = c + 1;
          while (cc < m.cols && !this.filled(r, cc)) { room += this.widths[cc]; cc++; }
          if (cc === m.cols) room += 4000; // sisa lembar di kanan kosong
          if (room <= this.widths[c]) continue;
          const span = document.createElement('span');
          span.className = 'cell-ovf';
          span.textContent = td.textContent;
          span.style.maxWidth = (room - 8) + 'px';
          td.textContent = '';
          td.appendChild(span);
          td.classList.add('is-overflow');
        }
      }
    }

    /* ---------- Lebar kolom & tinggi baris ---------- */

    setColWidth(c, w) {
      w = Math.max(24, Math.min(640, Math.round(w)));
      this.widths[c] = w;
      this.colEls[c].style.width = w + 'px';
    }

    setRowHeight(r, h) {
      h = Math.max(20, Math.min(240, Math.round(h)));
      this.rowEls[r].style.setProperty('--row-h', h + 'px');
      this.rowEls[r].classList.toggle('is-sized', h !== this.rowH);
    }

    /** Lebar yang pas untuk isi terpanjang di kolom (klik ganda pada batas kolom). */
    autoFitCol(c) {
      const probe = this.tds[0][c];
      const cs = getComputedStyle(probe);
      const ctx = (SheetView.canvas || (SheetView.canvas = document.createElement('canvas'))).getContext('2d');
      let best = 0;
      for (let r = 0; r < this.model.rows; r++) {
        const text = this.model.displayText(r, c);
        if (!text) continue;
        const cell = this.model.getCell(r, c);
        ctx.font = (cell && cell.s === 'h' ? '700 ' : cs.fontWeight + ' ') + cs.fontSize + ' ' + cs.fontFamily;
        best = Math.max(best, ctx.measureText(String(text)).width);
      }
      this.setColWidth(c, best ? best + 18 : this.opts.defaultColWidth);
    }

    /** Saat pertama dibuka: kolom berisi selebar isinya supaya angka tidak terpotong.
     *  Di layar sempit kolom boleh lebih ramping dari lebar bawaan agar tidak perlu banyak geser. */
    fitColumns() {
      const avail = this.scroll.clientWidth;
      const narrow = avail > 0 && avail < 640;
      const ctx = (SheetView.canvas || (SheetView.canvas = document.createElement('canvas'))).getContext('2d');
      const cs = getComputedStyle(this.tds[0][0]);
      for (let c = 0; c < this.model.cols; c++) {
        const given = this.opts.colWidths[c] || this.opts.defaultColWidth;
        let best = 0;
        for (let r = 0; r < this.model.rows; r++) {
          const text = this.model.displayText(r, c);
          if (!text) continue;
          const cell = this.model.getCell(r, c);
          ctx.font = (cell && cell.s === 'h' ? '700 ' : cs.fontWeight + ' ') + cs.fontSize + ' ' + cs.fontFamily;
          best = Math.max(best, ctx.measureText(String(text)).width);
        }
        const fit = best ? Math.ceil(best + (narrow ? 16 : 18)) : 0;
        this.setColWidth(c, narrow ? Math.max(fit, best ? 48 : Math.min(given, 64)) : Math.max(fit, given));
      }
    }

    onResizeDown(e) {
      const grip = e.target.closest && e.target.closest('.col-resizer, .row-resizer');
      if (!grip || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.userSized = true;
      e.preventDefault();
      e.stopPropagation();
      if (this.editing) this.commitEdit(false);
      const isCol = grip.classList.contains('col-resizer');
      const idx = +(isCol ? grip.dataset.c : grip.dataset.r);
      const now = Date.now();
      // Klik ganda pada batas: kolom menyesuaikan isi, baris kembali ke tinggi semula.
      if (this.lastGrip && this.lastGrip.el === grip && now - this.lastGrip.t < 350) {
        this.lastGrip = null;
        if (isCol) this.autoFitCol(idx); else this.setRowHeight(idx, this.rowH);
        this.afterResize();
        return;
      }
      this.lastGrip = { el: grip, t: now };
      const start = isCol ? e.clientX : e.clientY;
      const base = isCol ? this.widths[idx] : this.rowEls[idx].getBoundingClientRect().height;
      const tip = document.createElement('div');
      tip.className = 'resize-tip';
      this.root.appendChild(tip);
      this.root.classList.add(isCol ? 'is-col-resizing' : 'is-row-resizing');
      grip.classList.add('is-active');
      const show = (v) => {
        tip.textContent = isCol ? `Lebar: ${v}px` : `Tinggi: ${v}px`;
        const rr = this.root.getBoundingClientRect();
        tip.style.left = Math.max(4, e.clientX - rr.left + 12) + 'px';
        tip.style.top = Math.max(4, (isCol ? 40 : e.clientY - rr.top - 34)) + 'px';
      };
      show(Math.round(base));
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
      const move = (ev) => {
        const d = (isCol ? ev.clientX : ev.clientY) - start;
        if (isCol) this.setColWidth(idx, base + d); else this.setRowHeight(idx, base + d);
        e = ev;
        this.placeSelBox();
        show(isCol ? this.widths[idx] : Math.max(20, Math.min(240, Math.round(base + d))));
        this.placeHandle();
      };
      const up = () => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('pointercancel', up);
        grip.classList.remove('is-active');
        tip.remove();
        this.root.classList.remove('is-col-resizing', 'is-row-resizing');
        this.afterResize();
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('pointercancel', up);
    }

    afterResize() {
      this.renderValues();
      this.placeHandle();
      this.placeSelBox();
      this.saveLayout();
    }

    saveLayout() {
      const k = this.opts.layoutKey;
      if (!k) return;
      const heights = {};
      this.rowEls.forEach((tr, r) => { const h = tr.style.getPropertyValue('--row-h'); if (h && h !== this.rowH + 'px') heights[r] = parseInt(h, 10); });
      try { localStorage.setItem('xlbelajar:layout:' + k, JSON.stringify({ w: this.widths, h: heights })); } catch (e) { /* abaikan */ }
    }

    loadLayout() {
      const k = this.opts.layoutKey;
      if (!k) return;
      try {
        const v = JSON.parse(localStorage.getItem('xlbelajar:layout:' + k) || 'null');
        if (!v) return false;
        (v.w || []).forEach((w, c) => { if (c < this.widths.length && w > 0) this.setColWidth(c, w); });
        Object.keys(v.h || {}).forEach((r) => { if (this.rowEls[r]) this.setRowHeight(+r, v.h[r]); });
        return true;
      } catch (e) { /* abaikan */ }
      return false;
    }

    /** Kembalikan lebar kolom & tinggi baris ke ukuran awal. */
    resetLayout() {
      this.userSized = false;
      this.fitColumns();
      this.rowEls.forEach((tr, r) => this.setRowHeight(r, this.rowH));
      this.afterResize();
    }

    /** Klik kepala kolom/baris memilih seluruh kolom/baris; klik pojok memilih semua. */
    selectHeader(kind, idx, extend) {
      const R = this.model.rows - 1;
      const C = this.model.cols - 1;
      if (kind === 'all') this.sel = { r: 0, c: 0, r2: R, c2: C };
      else if (kind === 'col') {
        if (extend) { this.sel.r = 0; this.sel.r2 = R; this.sel.c2 = idx; }
        else this.sel = { r: 0, c: idx, r2: R, c2: idx };
      } else if (extend) { this.sel.c = 0; this.sel.c2 = C; this.sel.r2 = idx; }
      else this.sel = { r: idx, c: 0, r2: idx, c2: C };
      this.updateSelection(false);
    }

    range() {
      const s = this.sel;
      return {
        r0: Math.min(s.r, s.r2), r1: Math.max(s.r, s.r2),
        c0: Math.min(s.c, s.c2), c1: Math.max(s.c, s.c2),
      };
    }

    updateSelection(scrollIntoView = true) {
      for (const el of this.prevSel) el.classList.remove('in-sel', 'is-active', 'hl', 'is-full');
      this.prevSel = [];
      const { r0, r1, c0, c1 } = this.range();
      const multi = r0 !== r1 || c0 !== c1;
      const fullCols = r0 === 0 && r1 === this.model.rows - 1;
      const fullRows = c0 === 0 && c1 === this.model.cols - 1;
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const td = this.tds[r][c];
          if (multi) { td.classList.add('in-sel'); this.prevSel.push(td); }
        }
        this.rowHeads[r].classList.add('hl');
        if (fullRows) this.rowHeads[r].classList.add('is-full');
        this.prevSel.push(this.rowHeads[r]);
      }
      for (let c = c0; c <= c1; c++) {
        this.colHeads[c].classList.add('hl');
        if (fullCols) this.colHeads[c].classList.add('is-full');
        this.prevSel.push(this.colHeads[c]);
      }
      const active = this.tds[this.sel.r][this.sel.c];
      active.classList.add('is-active');
      this.prevSel.push(active);

      const addr = XL.toAddress(this.sel.r, this.sel.c);
      if (this.nameBox && document.activeElement !== this.nameBox) this.nameBox.value = multi ? `${XL.toAddress(r0, c0)}:${XL.toAddress(r1, c1)}` : addr;
      if (this.barInput && !this.editing) {
        this.barInput.value = rawToEditText(this.model.getCell(this.sel.r, this.sel.c));
        this.barInput.readOnly = !this.canEdit(this.sel.r, this.sel.c);
      }
      this.placeHandle();
      this.placeSelBox();
      const shown = this.model.displayText(this.sel.r, this.sel.c);
      this.live.textContent = `${addr}, ${shown || 'kosong'}`;
      if (scrollIntoView) this.scrollToActive();
      this.updateStatus();
    }

    scrollToActive() {
      const td = this.tds[this.sel.r][this.sel.c];
      const sc = this.scroll;
      const headH = this.rowH;
      const headW = 40;
      const top = td.offsetTop;
      const left = td.offsetLeft;
      if (top - headH < sc.scrollTop) sc.scrollTop = top - headH;
      else if (top + td.offsetHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = top + td.offsetHeight - sc.clientHeight;
      if (left - headW < sc.scrollLeft) sc.scrollLeft = left - headW;
      else if (left + td.offsetWidth > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = left + td.offsetWidth - sc.clientWidth;
    }

    updateStatus() {
      if (!this.status) return;
      const ed = this.editing;
      this.root.classList.toggle('is-typing', !!ed);
      this.status.firstChild.textContent = !ed ? 'Siap' : ed.mode === 'edit' ? 'Edit' : 'Masukkan';
      this.say('');
      if (ed) return;
      const { r0, r1, c0, c1 } = this.range();
      if (r0 === r1 && c0 === c1) {
        const entry = this.model.values.get(key(this.sel.r, this.sel.c));
        const cell = this.model.getCell(this.sel.r, this.sel.c);
        if (entry && isErr(entry.v) && entry.v.message) this.say(`${entry.v.code}: ${entry.v.message}`);
        else if (entry && entry.spillFrom) {
          const [or, oc] = entry.spillFrom.split(':').map(Number);
          this.say(`Hasil spill dari rumus di ${XL.toAddress(or, oc)}`);
        } else if (cell && this.opts.isLocked && this.opts.isLocked(this.sel.r, this.sel.c) && this.opts.editable) this.say('Sel ini terkunci.');
        return;
      }
      let count = 0;
      let numCount = 0;
      let sum = 0;
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const e = this.model.values.get(key(r, c));
          if (!e || e.v === null || e.v === '') continue;
          count++;
          if (typeof e.v === 'number') { numCount++; sum += e.v; }
        }
      }
      const parts = [];
      if (numCount) parts.push(`Rata-rata: ${XL.formatValue(sum / numCount, '#,##0.##')}`);
      parts.push(`Hitung: ${count}`);
      if (numCount) parts.push(`Jumlah: ${XL.formatValue(sum, '#,##0.##')}`);
      this.say(parts.join('   ·   '));
    }

    /** Keterangan di sisi kanan bilah status. */
    say(text) {
      if (this.status) this.status.lastChild.textContent = text;
    }

    /** Name Box: pindah ke alamat atau range yang diketik, misalnya C5 atau B2:D6. */
    goTo(text) {
      const p = String(text).split(':').map((t) => XL.parseAddress(t));
      if (p.length > 2 || p.some((a) => !a || a.r < 0 || a.r >= this.model.rows || a.c >= this.model.cols)) return false;
      const z = p[1] || p[0];
      this.sel = { r: p[0].r, c: p[0].c, r2: z.r, c2: z.c };
      this.updateSelection();
      return true;
    }

    /** AutoSum: usulkan SUM dari deret angka di atas sel, atau di kirinya. */
    autoSum() {
      const { r, c } = this.sel;
      if (!this.canEdit(r, c)) { this.say('Sel ini terkunci. Pilih sel kosong dulu.'); return; }
      const num = (rr, cc) => { const e = this.model.values.get(key(rr, cc)); return !!e && typeof e.v === 'number'; };
      let r0 = r; let c0 = c;
      while (r0 > 0 && num(r0 - 1, c)) r0--;
      if (r0 === r) while (c0 > 0 && num(r, c0 - 1)) c0--;
      const rg = r0 < r ? [r0, c, r - 1, c] : c0 < c ? [r, c0, r, c - 1] : null;
      this.startEdit('enter', rg ? `=SUM(${XL.toAddress(rg[0], rg[1])}:${XL.toAddress(rg[2], rg[3])})` : '=SUM(');
    }

    /** Ganti format angka semua sel pilihan yang boleh diubah. */
    setFormat(fn) {
      const { r0, r1, c0, c1 } = this.range();
      const changes = [];
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (!this.canEdit(r, c)) continue;
          const cell = this.model.getCell(r, c);
          changes.push({ r, c, raw: cell ? cell.raw : '', f: fn(cell ? cell.f : null) });
        }
      }
      if (changes.length) this.apply(changes); else this.say('Sel ini terkunci, formatnya tidak bisa diubah.');
    }

    /** Warnai sel yang dirujuk rumus yang sedang diketik, seperti Excel. */
    paintRefs(text) {
      (this.refMarks || []).forEach((el) => el.remove());
      this.refMarks = [];
      if (!text || text[0] !== '=') return;
      const seen = [];
      const bare = text.replace(/"[^"]*"?/g, (m) => ' '.repeat(m.length));
      // Tanpa lookbehind: Safari sebelum iOS 16.4 gagal memuat seluruh berkas ini kalau ada.
      for (const m of bare.matchAll(/[^A-Za-z0-9_$.!](\$?[A-Za-z]{1,3}\$?\d+)(?::(\$?[A-Za-z]{1,3}\$?\d+))?(?![A-Za-z0-9_(])/g)) {
        const a = XL.parseAddress(m[1]);
        const z = m[2] ? XL.parseAddress(m[2]) : a;
        const id = [Math.min(a.r, z.r), Math.min(a.c, z.c), Math.max(a.r, z.r), Math.max(a.c, z.c)];
        if (id[0] < 0 || id[2] >= this.model.rows || id[3] >= this.model.cols || seen.includes(String(id))) continue;
        seen.push(String(id));
        const box = document.createElement('div');
        box.className = 'ref-mark';
        box.dataset.k = (seen.length - 1) % 5;
        this.scroll.appendChild(box);
        this.placeBox(box, ...id);
        this.refMarks.push(box);
      }
    }

    /* ---------- Seleksi & navigasi ---------- */

    select(r, c, extend) {
      r = Math.max(0, Math.min(this.model.rows - 1, r));
      c = Math.max(0, Math.min(this.model.cols - 1, c));
      if (extend) { this.sel.r2 = r; this.sel.c2 = c; }
      else this.sel = { r, c, r2: r, c2: c };
      this.updateSelection();
    }

    filled(r, c) {
      const cell = this.model.getCell(r, c);
      if (cell && cell.raw !== '') return true;
      return this.model.values.has(key(r, c));
    }

    jump(r, c, dr, dc) {
      const inb = (rr, cc) => rr >= 0 && cc >= 0 && rr < this.model.rows && cc < this.model.cols;
      if (!inb(r + dr, c + dc)) return [r, c];
      let nr = r;
      let nc = c;
      if (this.filled(r, c) && this.filled(r + dr, c + dc)) {
        while (inb(nr + dr, nc + dc) && this.filled(nr + dr, nc + dc)) { nr += dr; nc += dc; }
        return [nr, nc];
      }
      nr += dr;
      nc += dc;
      while (inb(nr + dr, nc + dc) && !this.filled(nr, nc)) { nr += dr; nc += dc; }
      return [nr, nc];
    }

    move(dr, dc, extend, toEdge) {
      const fromR = extend ? this.sel.r2 : this.sel.r;
      const fromC = extend ? this.sel.c2 : this.sel.c;
      let [r, c] = [fromR + dr, fromC + dc];
      if (toEdge) [r, c] = this.jump(fromR, fromC, dr, dc);
      this.select(r, c, extend);
    }

    cellFromEvent(e) {
      const td = e.target.closest && e.target.closest('td[data-r]');
      if (!td || !this.scroll.contains(td)) return null;
      return { r: +td.dataset.r, c: +td.dataset.c };
    }

    onMouseDown(e) {
      if (e.button !== 0) return;
      if (e.target.closest && e.target.closest('.col-resizer, .row-resizer')) return;
      const head = e.target.closest && e.target.closest('th.col-head, th.row-head, th.corner');
      if (head && this.scroll.contains(head)) {
        e.preventDefault();
        if (this.editing && head.classList.contains('col-head') && this.canInsertRef()) {
          this.insertColRef(+head.dataset.c, e.shiftKey);
          this.refDrag = 'col';
          const upCol = () => { this.refDrag = null; document.removeEventListener('mouseup', upCol); };
          document.addEventListener('mouseup', upCol);
          return;
        }
        if (this.editing) this.commitEdit(false);
        this.scroll.focus({ preventScroll: true });
        if (head.classList.contains('corner')) { this.selectHeader('all'); return; }
        const kind = head.classList.contains('col-head') ? 'col' : 'row';
        this.selectHeader(kind, +(kind === 'col' ? head.dataset.c : head.dataset.r), e.shiftKey);
        this.headDrag = kind;
        const up = () => { this.headDrag = null; document.removeEventListener('mouseup', up); };
        document.addEventListener('mouseup', up);
        return;
      }
      const pos = this.cellFromEvent(e);
      if (!pos) return;
      if (this.editing && this.canInsertRef() && !e.target.closest('.cell-editor')) {
        e.preventDefault();
        this.insertRef(pos.r, pos.c, e.shiftKey);
        // Seperti Excel: tahan dan seret untuk memilih rentang (A1 → A1:C5).
        this.refDrag = 'cell';
        const upRef = () => { this.refDrag = null; document.removeEventListener('mouseup', upRef); };
        document.addEventListener('mouseup', upRef);
        return;
      }
      if (this.opts.onPick && this.opts.onPick(pos.r, pos.c, e)) { e.preventDefault(); return; }
      if (this.editing && e.target.closest('.cell-editor')) return;
      if (this.editing) this.commitEdit();
      e.preventDefault();
      this.scroll.focus({ preventScroll: true });
      this.select(pos.r, pos.c, e.shiftKey);
      this.dragging = true;
      const up = () => { this.dragging = false; document.removeEventListener('mouseup', up); };
      document.addEventListener('mouseup', up);
    }

    onMouseOver(e) {
      if (this.filling) { this.onFillOver(e); return; }
      if (this.refDrag && this.editing) {
        if (this.refDrag === 'col') {
          const head = e.target.closest && e.target.closest('th.col-head');
          if (head && this.lastRef && this.lastRef.cur.c !== +head.dataset.c) this.insertColRef(+head.dataset.c, true);
          return;
        }
        const pos = this.cellFromEvent(e);
        if (pos && this.lastRef && (pos.r !== this.lastRef.cur.r || pos.c !== this.lastRef.cur.c)) this.insertRef(pos.r, pos.c, true);
        return;
      }
      if (this.headDrag) {
        const head = e.target.closest && e.target.closest(this.headDrag === 'col' ? 'th.col-head' : 'th.row-head');
        if (head) this.selectHeader(this.headDrag, +(this.headDrag === 'col' ? head.dataset.c : head.dataset.r), true);
        return;
      }
      if (!this.dragging) return;
      const pos = this.cellFromEvent(e);
      if (pos && (pos.r !== this.sel.r2 || pos.c !== this.sel.c2)) this.select(pos.r, pos.c, true);
    }

    /** Di layar sentuh, satu ketukan pada sel jawaban yang kosong langsung membuka keyboard. */
    onTap(e) {
      if (e.pointerType !== 'touch' || this.editing || this.clip) return;
      const td = e.target.closest('td.is-target');
      const pos = td && this.cellFromEvent(e);
      if (pos && pos.r === this.sel.r && pos.c === this.sel.c && !td.textContent) this.startEdit('edit');
    }

    onDblClick(e) {
      const pos = this.cellFromEvent(e);
      if (!pos || !this.canEdit(pos.r, pos.c)) return;
      this.select(pos.r, pos.c, false);
      this.startEdit('edit');
    }

    onGridKey(e) {
      // Tombol dari editor di dalam sel sudah ditangani onEditorKey; jangan diproses dua kali
      // (tanpa ini Enter memindahkan kursor dua baris).
      if (this.editing || e.target !== this.scroll) return;
      const k = e.key;
      const ctrl = e.ctrlKey || e.metaKey;
      const lower = k.length === 1 ? k.toLowerCase() : k;

      if (ctrl && lower === 'c') { this.copy(false); e.preventDefault(); return; }
      if (ctrl && lower === 'x') { if (this.opts.editable) this.copy(true); e.preventDefault(); return; }
      if (ctrl && lower === 'v') {
        if (!this.opts.editable) return;
        this.pendingPaste = true;
        setTimeout(() => { if (this.pendingPaste) { this.pendingPaste = false; this.pasteInternal(); } }, 80);
        return;
      }
      if (ctrl && lower === 'd') { if (this.opts.editable) this.fillDown(); e.preventDefault(); return; }
      if (ctrl && lower === 'z') { this.undo(); e.preventDefault(); return; }
      if (ctrl && lower === 'y') { this.redo(); e.preventDefault(); return; }
      if (ctrl && k === ' ') { this.selectHeader('col', this.sel.c); e.preventDefault(); return; }
      if (e.shiftKey && !ctrl && k === ' ') { this.selectHeader('row', this.sel.r); e.preventDefault(); return; }
      if (ctrl && lower === 'a') { this.sel = { r: 0, c: 0, r2: this.model.rows - 1, c2: this.model.cols - 1 }; this.updateSelection(false); e.preventDefault(); return; }

      switch (k) {
        case 'ArrowUp': this.move(-1, 0, e.shiftKey, ctrl); e.preventDefault(); return;
        case 'ArrowDown': this.move(1, 0, e.shiftKey, ctrl); e.preventDefault(); return;
        case 'ArrowLeft': this.move(0, -1, e.shiftKey, ctrl); e.preventDefault(); return;
        case 'ArrowRight': this.move(0, 1, e.shiftKey, ctrl); e.preventDefault(); return;
        case 'Enter': this.move(e.shiftKey ? -1 : 1, 0, false, false); e.preventDefault(); return;
        case 'Home': if (ctrl) this.select(0, 0, e.shiftKey); else this.select(this.sel.r, 0, e.shiftKey); e.preventDefault(); return;
        case 'F2': if (this.canEdit(this.sel.r, this.sel.c)) { this.startEdit('edit'); e.preventDefault(); } return;
        case 'Delete':
        case 'Backspace': if (this.opts.editable) { this.clearSelection(); e.preventDefault(); } return;
        case 'Escape': if (this.clip) { this.clip = null; this.markCopy(); } return;
        default: break;
      }
      if (!ctrl && !e.altKey && k.length === 1 && this.canEdit(this.sel.r, this.sel.c)) {
        e.preventDefault();
        this.startEdit('enter', k);
      }
    }

    /* ---------- Edit ---------- */

    startEdit(mode, initial) {
      const { r, c } = this.sel;
      if (!this.canEdit(r, c)) return;
      // Simpan pilihan sebelum diciutkan: Ctrl+Enter mengisi seluruh range ini.
      this.editRange = this.range();
      this.sel.r2 = r;
      this.sel.c2 = c;
      this.updateSelection(false);
      const td = this.tds[r][c];
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'cell-editor';
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.setAttribute('aria-label', 'Edit sel ' + XL.toAddress(r, c));
      const original = rawToEditText(this.model.getCell(r, c));
      input.value = initial !== undefined ? initial : original;
      td.textContent = '';
      td.classList.add('is-editing');
      td.appendChild(input);
      this.editing = { r, c, mode, original, input, inCell: true };
      if (this.handle) this.handle.hidden = true;
      input.addEventListener('input', () => this.onEditorInput(input));
      input.addEventListener('keydown', (e) => this.onEditorKey(e));
      input.addEventListener('blur', () => this.onEditorBlur(input));
      if (this.assist) this.assist.attach(input);
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
      this.syncEditors(input);
      if (this.assist) this.assist.update(input);
    }

    onBarFocus() {
      if (this.editing && this.editing.input === this.barInput) return;
      const { r, c } = this.sel;
      if (!this.canEdit(r, c)) return;
      if (this.editing) this.commitEdit(false);
      this.editRange = this.range();
      this.sel.r2 = r;
      this.sel.c2 = c;
      this.updateSelection(false);
      this.editing = { r, c, mode: 'edit', original: this.barInput.value, input: this.barInput, inCell: false };
      this.paintRefs(this.barInput.value);
      this.updateStatus();
    }

    onEditorInput(source) {
      this.lastRef = null;
      this.showRefBox();
      this.syncEditors(source);
      if (this.assist) this.assist.update(source);
    }

    syncEditors(source) {
      if (!this.editing) return;
      const val = source.value;
      this.paintRefs(val);
      this.updateStatus();
      if (this.barInput && source !== this.barInput) this.barInput.value = val;
      if (!this.editing.inCell) {
        const td = this.tds[this.editing.r][this.editing.c];
        td.textContent = val;
        td.className = 'is-active is-text';
      } else if (source !== this.editing.input) {
        this.editing.input.value = val;
      }
      if (this.editing.inCell) {
        const input = this.editing.input;
        input.style.width = Math.max(input.parentElement.offsetWidth, val.length * 8.2 + 20) + 'px';
      }
    }

    onEditorKey(e) {
      if (!this.editing) return;
      if (this.assist && this.assist.handleKey(e)) return;
      const k = e.key;
      if (k === 'Enter' && (e.ctrlKey || e.metaKey)) {
        // Seperti Excel: simpan isi dan tetap di sel yang sama; bila tadi ada range terpilih, isi semuanya.
        e.preventDefault();
        e.stopPropagation();
        const rg = this.editRange;
        const { r, c } = this.editing;
        this.commitEdit(false, rg && (rg.r0 !== rg.r1 || rg.c0 !== rg.c1) ? rg : null);
        if (rg && (rg.r0 !== rg.r1 || rg.c0 !== rg.c1)) {
          this.sel = { r, c, r2: r === rg.r0 ? rg.r1 : rg.r0, c2: c === rg.c0 ? rg.c1 : rg.c0 };
          this.updateSelection(false);
        }
        this.scroll.focus({ preventScroll: true });
        return;
      }
      if (k === 'Enter') { e.preventDefault(); this.commitEdit(); this.move(e.shiftKey ? -1 : 1, 0, false, false); this.scroll.focus({ preventScroll: true }); return; }
      if (k === 'Tab') { e.preventDefault(); this.commitEdit(); this.move(0, e.shiftKey ? -1 : 1, false, false); this.scroll.focus({ preventScroll: true }); return; }
      if (k === 'Escape') { e.preventDefault(); this.cancelEdit(); this.scroll.focus({ preventScroll: true }); return; }
      if (k === 'F4') { e.preventDefault(); this.toggleAbsolute(e.target); return; }
      if (k === 'F2') {
        // Seperti Excel: F2 berpindah antara mode Edit (panah menggeser kursor teks)
        // dan mode Enter (panah menunjuk sel).
        e.preventDefault();
        this.editing.mode = this.editing.mode === 'edit' ? 'enter' : 'edit';
        this.lastRef = null;
        this.showRefBox();
        return;
      }
      const arrows = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (this.editing.mode === 'enter' && this.editing.inCell && arrows[k] && this.canInsertRef()) {
        // Mode tunjuk: panah memilih sel untuk rumus, Shift+panah memperluas rentang,
        // Ctrl+panah melompat ke ujung data.
        e.preventDefault();
        const d = arrows[k];
        const pointing = this.lastRef && this.lastRef.kind === 'cell' && e.target.selectionStart === this.lastRef.end;
        const from = pointing ? this.lastRef.cur : { r: this.editing.r, c: this.editing.c };
        let [r, c] = [from.r + d[0], from.c + d[1]];
        if (e.ctrlKey || e.metaKey) [r, c] = this.jump(from.r, from.c, d[0], d[1]);
        r = Math.max(0, Math.min(this.model.rows - 1, r));
        c = Math.max(0, Math.min(this.model.cols - 1, c));
        this.insertRef(r, c, e.shiftKey && pointing);
        return;
      }
      if (this.editing.mode === 'enter' && this.editing.inCell && arrows[k]) {
        e.preventDefault();
        this.commitEdit();
        const d = arrows[k];
        this.move(d[0], d[1], false, false);
        this.scroll.focus({ preventScroll: true });
      }
    }

    onEditorBlur(input) {
      // Tunda agar klik sel (sisip referensi) atau fokus ke editor lain sempat ditangani.
      setTimeout(() => {
        if (!this.editing || this.editing.input !== input) return;
        const active = document.activeElement;
        if (active === this.barInput || (active && active.classList && active.classList.contains('cell-editor'))) {
          if (active !== input) this.editing.input = active;
          return;
        }
        this.commitEdit();
      }, 0);
    }

    canInsertRef() {
      if (!this.editing) return false;
      const input = this.editing.input;
      const val = input.value;
      if (val[0] !== '=') return false;
      const caret = input.selectionStart == null ? val.length : input.selectionStart;
      if (this.lastRef && caret === this.lastRef.end) return true;
      return REF_TRIGGER.test(val.slice(0, caret));
    }

    insertRef(r, c, extend) {
      const keep = extend && this.lastRef && this.lastRef.kind === 'cell';
      const a = keep ? this.lastRef.anchor : { r, c };
      const text = a.r === r && a.c === c
        ? XL.toAddress(r, c)
        : `${XL.toAddress(Math.min(a.r, r), Math.min(a.c, c))}:${XL.toAddress(Math.max(a.r, r), Math.max(a.c, c))}`;
      this.writeRef(text, { kind: 'cell', anchor: a, cur: { r, c } });
    }

    /** Referensi satu kolom penuh (A:A) atau beberapa kolom (A:C). */
    insertColRef(c, extend) {
      const keep = extend && this.lastRef && this.lastRef.kind === 'col';
      const a = keep ? this.lastRef.anchor : { r: 0, c };
      const col = (i) => XL.toAddress(0, i).replace(/\d+$/, '');
      const text = `${col(Math.min(a.c, c))}:${col(Math.max(a.c, c))}`;
      this.writeRef(text, { kind: 'col', anchor: a, cur: { r: 0, c } });
    }

    /** Menulis referensi di kursor; referensi yang baru disisipkan diganti, bukan ditambah. */
    writeRef(text, info) {
      const input = this.editing.input;
      const val = input.value;
      const caret = input.selectionStart == null ? val.length : input.selectionStart;
      const start = this.lastRef && caret === this.lastRef.end ? this.lastRef.start : caret;
      input.value = val.slice(0, start) + text + val.slice(caret);
      const end = start + text.length;
      input.focus();
      input.setSelectionRange(end, end);
      this.lastRef = Object.assign({ start, end }, info);
      this.showRefBox();
      this.syncEditors(input);
      if (this.assist) this.assist.update(input);
    }

    /** F4: kunci baris/kolom referensi di kursor ($A$1 → A$1 → $A1 → A1). */
    toggleAbsolute(input) {
      const val = input.value;
      if (val[0] !== '=') return false;
      const s0 = input.selectionStart == null ? val.length : input.selectionStart;
      const s1 = input.selectionEnd == null ? s0 : input.selectionEnd;
      const res = XL.toggleAbsolute(val, s0, s1);
      if (!res) return false;
      input.value = res.value;
      input.setSelectionRange(res.start, res.end);
      // Referensi yang baru diklik ikut bergeser, supaya klik berikutnya tetap menggantinya.
      if (this.lastRef && s0 === s1 && s0 === this.lastRef.end) this.lastRef.end = res.end;
      else this.lastRef = null;
      this.showRefBox();
      this.syncEditors(input);
      if (this.assist) this.assist.update(input);
      return true;
    }

    commitEdit(refocus, fillRange) {
      const ed = this.editing;
      if (!ed) return;
      const value = ed.input.value;
      this.editRange = null;
      this.editing = null;
      this.lastRef = null;
      this.paintRefs();
      if (this.refBox) this.refBox.hidden = true;
      if (this.assist) this.assist.hide();
      if (ed.inCell) {
        ed.input.remove();
        this.tds[ed.r][ed.c].classList.remove('is-editing');
      }
      if (fillRange) {
        const parsed = value === '' ? { raw: '' } : interpretInput(value);
        const changes = [];
        for (let r = fillRange.r0; r <= fillRange.r1; r++) {
          for (let c = fillRange.c0; c <= fillRange.c1; c++) {
            if (!this.canEdit(r, c)) continue;
            const cell = this.model.getCell(r, c);
            const raw = typeof parsed.raw === 'string' && parsed.raw[0] === '=' ? XL.shiftFormula(parsed.raw, r - ed.r, c - ed.c) : parsed.raw;
            changes.push({ r, c, raw, f: parsed.f !== undefined ? parsed.f : cell ? cell.f : null });
          }
        }
        if (changes.length) this.apply(changes); else this.renderValues();
      } else if (value !== ed.original) {
        const cell = this.model.getCell(ed.r, ed.c);
        const parsed = value === '' ? { raw: '' } : interpretInput(value);
        const f = parsed.f !== undefined ? parsed.f : cell ? cell.f : null;
        this.apply([{ r: ed.r, c: ed.c, raw: parsed.raw, f }]);
      } else {
        this.renderValues();
      }
      this.updateSelection(false);
      if (refocus) this.scroll.focus({ preventScroll: true });
    }

    cancelEdit() {
      const ed = this.editing;
      if (!ed) return;
      this.editing = null;
      this.editRange = null;
      this.lastRef = null;
      this.paintRefs();
      if (this.refBox) this.refBox.hidden = true;
      if (this.assist) this.assist.hide();
      if (ed.inCell) {
        ed.input.remove();
        this.tds[ed.r][ed.c].classList.remove('is-editing');
      }
      this.renderValues();
      this.updateSelection(false);
    }

    /* ---------- Perubahan, undo, salin-tempel ---------- */

    apply(changes, record = true) {
      const before = [];
      for (const ch of changes) {
        const prev = this.model.getCell(ch.r, ch.c);
        before.push({ r: ch.r, c: ch.c, raw: prev ? prev.raw : '', f: prev ? prev.f : null, s: prev ? prev.s : null });
        this.model.setCell(ch.r, ch.c, ch.raw, ch.f === undefined ? (prev ? prev.f : null) : ch.f, ch.s === undefined ? (prev ? prev.s : null) : ch.s);
      }
      if (record) {
        this.undoStack.push({ before, after: changes.map((c) => Object.assign({}, c)) });
        if (this.undoStack.length > 100) this.undoStack.shift();
        this.redoStack = [];
      }
      this.model.recalc();
      this.renderValues();
      this.updateSelection(false);
      if (this.opts.onChange) this.opts.onChange(this.model);
    }

    undo() {
      const step = this.undoStack.pop();
      if (!step) return;
      this.redoStack.push(step);
      this.apply(step.before, false);
    }

    redo() {
      const step = this.redoStack.pop();
      if (!step) return;
      this.undoStack.push(step);
      this.apply(step.after, false);
    }

    clearSelection() {
      const { r0, r1, c0, c1 } = this.range();
      const changes = [];
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const cell = this.model.getCell(r, c);
          if (cell && cell.raw !== '' && this.canEdit(r, c)) changes.push({ r, c, raw: '' });
        }
      }
      if (changes.length) this.apply(changes);
    }

    copy(cut) {
      const { r0, r1, c0, c1 } = this.range();
      const cells = [];
      const lines = [];
      for (let r = r0; r <= r1; r++) {
        const row = [];
        const line = [];
        for (let c = c0; c <= c1; c++) {
          const cell = this.model.getCell(r, c);
          row.push(cell ? { raw: cell.raw, f: cell.f, s: cell.s } : null);
          line.push(this.model.displayText(r, c));
        }
        cells.push(row);
        lines.push(line.join('\t'));
      }
      const text = lines.join('\n');
      this.clip = { r0, c0, r1, c1, cells, text, cut };
      try { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); } catch (e) { /* abaikan */ }
      this.markCopy();
    }

    markCopy() {
      this.scroll.querySelectorAll('.is-copied').forEach((td) => td.classList.remove('is-copied'));
      if (!this.clip) return;
      for (let r = this.clip.r0; r <= this.clip.r1; r++) {
        for (let c = this.clip.c0; c <= this.clip.c1; c++) this.tds[r][c].classList.add('is-copied');
      }
    }

    onPaste(e) {
      if (this.editing || !this.opts.editable) return;
      const text = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
      this.pendingPaste = false;
      e.preventDefault();
      const norm = text.replace(/\r\n/g, '\n').replace(/\n$/, '');
      if (this.clip && (norm === this.clip.text || !norm)) { this.pasteInternal(); return; }
      if (!norm) return;
      const rows = norm.split('\n').map((l) => l.split('\t'));
      const { r0, c0 } = this.range();
      const changes = [];
      rows.forEach((row, i) => row.forEach((val, j) => {
        const r = r0 + i;
        const c = c0 + j;
        if (r >= this.model.rows || c >= this.model.cols || !this.canEdit(r, c)) return;
        const parsed = val === '' ? { raw: '' } : interpretInput(val);
        changes.push({ r, c, raw: parsed.raw, f: parsed.f });
      }));
      if (changes.length) this.apply(changes);
    }

    pasteInternal() {
      const clip = this.clip;
      if (!clip) return;
      const { r0, r1, c0, c1 } = this.range();
      const h = clip.cells.length;
      const w = clip.cells[0].length;
      const single = h === 1 && w === 1;
      const targetH = single ? r1 - r0 + 1 : h;
      const targetW = single ? c1 - c0 + 1 : w;
      const changes = [];
      const written = new Set();
      for (let i = 0; i < targetH; i++) {
        for (let j = 0; j < targetW; j++) {
          const r = r0 + i;
          const c = c0 + j;
          if (r >= this.model.rows || c >= this.model.cols || !this.canEdit(r, c)) continue;
          const src = clip.cells[single ? 0 : i][single ? 0 : j];
          const srcR = clip.r0 + (single ? 0 : i);
          const srcC = clip.c0 + (single ? 0 : j);
          let raw = src ? src.raw : '';
          if (!clip.cut && typeof raw === 'string' && raw[0] === '=') raw = XL.shiftFormula(raw, r - srcR, c - srcC);
          changes.push({ r, c, raw, f: src ? src.f : null, s: src ? src.s : null });
          written.add(key(r, c));
        }
      }
      if (clip.cut) {
        for (let r = clip.r0; r <= clip.r1; r++) {
          for (let c = clip.c0; c <= clip.c1; c++) {
            if (!written.has(key(r, c)) && this.canEdit(r, c)) changes.push({ r, c, raw: '', f: null, s: null });
          }
        }
        this.clip = null;
        this.markCopy();
      }
      if (changes.length) this.apply(changes);
    }

    /** Ctrl+D: salin baris teratas pilihan ke baris di bawahnya, rumus ikut bergeser. */
    fillDown(r0In, c0In, r1In, c1In) {
      const rg = r0In === undefined ? this.range() : { r0: r0In, c0: c0In, r1: r1In, c1: c1In };
      if (rg.r1 <= rg.r0) return 0;
      const changes = [];
      for (let c = rg.c0; c <= rg.c1; c++) {
        const src = this.model.getCell(rg.r0, c);
        const raw = src ? src.raw : '';
        for (let r = rg.r0 + 1; r <= rg.r1; r++) {
          if (!this.canEdit(r, c)) continue;
          const next = typeof raw === 'string' && raw[0] === '=' ? XL.shiftFormula(raw, r - rg.r0, 0) : raw;
          changes.push({ r, c, raw: next, f: src ? src.f : null, s: src ? src.s : null });
        }
      }
      if (changes.length) this.apply(changes);
      return changes.length;
    }

    /* ---------- Fill handle (seret rumus) ---------- */

    placeHandle() {
      const h = this.handle;
      if (!h) return;
      const { r1, c1 } = this.range();
      if (this.editing) { h.hidden = true; return; }
      const td = this.tds[r1][c1];
      h.hidden = false;
      const sc = this.scroll;
      const a = td.getBoundingClientRect();
      const b = sc.getBoundingClientRect();
      if (!b.width) return;
      h.style.left = (a.right - b.left + sc.scrollLeft - sc.clientLeft - 4) + 'px';
      h.style.top = (a.bottom - b.top + sc.scrollTop - sc.clientTop - 4) + 'px';
    }

    onHandleDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (this.editing) this.commitEdit(false);
      this.scroll.focus({ preventScroll: true });
      this.filling = { src: this.range(), target: null };
      this.root.classList.add('is-filling');
      const up = () => {
        document.removeEventListener('mouseup', up);
        const f = this.filling;
        this.filling = null;
        this.root.classList.remove('is-filling');
        this.markFillPreview(null);
        if (f && f.target) this.fillRange(f.src, f.target);
      };
      document.addEventListener('mouseup', up);
    }

    onFillOver(e) {
      const pos = this.cellFromEvent(e);
      if (!pos) return;
      const s = this.filling.src;
      // Satu sumbu saja, seperti Excel: pilih arah dengan jarak terbesar dari range sumber.
      const down = pos.r > s.r1 ? pos.r - s.r1 : 0;
      const up = pos.r < s.r0 ? s.r0 - pos.r : 0;
      const right = pos.c > s.c1 ? pos.c - s.c1 : 0;
      const left = pos.c < s.c0 ? s.c0 - pos.c : 0;
      const best = Math.max(down, up, right, left);
      let t = null;
      if (best === 0) t = null;
      else if (best === down) t = { r0: s.r0, r1: pos.r, c0: s.c0, c1: s.c1 };
      else if (best === up) t = { r0: pos.r, r1: s.r1, c0: s.c0, c1: s.c1 };
      else if (best === right) t = { r0: s.r0, r1: s.r1, c0: s.c0, c1: pos.c };
      else t = { r0: s.r0, r1: s.r1, c0: pos.c, c1: s.c1 };
      this.filling.target = t;
      this.markFillPreview(t);
    }

    markFillPreview(t) {
      for (const td of this.fillMarked || []) td.classList.remove('fill-preview', 'fp-t', 'fp-b', 'fp-l', 'fp-r');
      this.fillMarked = [];
      if (!t) return;
      for (let r = t.r0; r <= t.r1; r++) {
        for (let c = t.c0; c <= t.c1; c++) {
          const td = this.tds[r][c];
          td.classList.add('fill-preview');
          if (r === t.r0) td.classList.add('fp-t');
          if (r === t.r1) td.classList.add('fp-b');
          if (c === t.c0) td.classList.add('fp-l');
          if (c === t.c1) td.classList.add('fp-r');
          this.fillMarked.push(td);
        }
      }
    }

    /** Menyalin blok sumber berulang ke seluruh target; rumus bergeser mengikuti jaraknya. */
    fillRange(src, t) {
      const h = src.r1 - src.r0 + 1;
      const w = src.c1 - src.c0 + 1;
      const mod = (a, n) => ((a % n) + n) % n;
      const changes = [];
      for (let r = t.r0; r <= t.r1; r++) {
        for (let c = t.c0; c <= t.c1; c++) {
          if (r >= src.r0 && r <= src.r1 && c >= src.c0 && c <= src.c1) continue;
          if (!this.canEdit(r, c)) continue;
          const sr = src.r0 + mod(r - src.r0, h);
          const sc = src.c0 + mod(c - src.c0, w);
          const cell = this.model.getCell(sr, sc);
          const raw = cell ? cell.raw : '';
          const next = typeof raw === 'string' && raw[0] === '=' ? XL.shiftFormula(raw, r - sr, c - sc) : raw;
          changes.push({ r, c, raw: next, f: cell ? cell.f : null, s: cell ? cell.s : null });
        }
      }
      const top = Math.min(src.r0, t.r0);
      const lft = Math.min(src.c0, t.c0);
      this.sel = { r: top, c: lft, r2: Math.max(src.r1, t.r1), c2: Math.max(src.c1, t.c1) };
      if (changes.length) this.apply(changes); else this.updateSelection(false);
      return changes.length;
    }

    /** Klik ganda fill handle: isi ke bawah sepanjang data di kolom sebelahnya. */
    autoFillDown() {
      const s = this.range();
      const has = (r, c) => c >= 0 && c < this.model.cols && this.filled(r, c);
      let end = s.r1;
      const probe = has(s.r1 + 1, s.c0 - 1) ? s.c0 - 1 : has(s.r1 + 1, s.c1 + 1) ? s.c1 + 1 : -1;
      if (probe < 0) return 0;
      while (end + 1 < this.model.rows && has(end + 1, probe)) end++;
      if (end === s.r1) return 0;
      return this.fillRange(s, { r0: s.r0, r1: end, c0: s.c0, c1: s.c1 });
    }

    /** Dipakai halaman latihan: mengganti isi sel tanpa riwayat undo. */
    setCells(changes) {
      for (const ch of changes) this.model.setCell(ch.r, ch.c, ch.raw, ch.f);
      this.model.recalc();
      this.renderValues();
      this.updateSelection(false);
    }
  }

  XL.SheetModel = SheetModel;
  XL.SheetView = SheetView;
  XL.interpretInput = interpretInput;
  XL.bumpDecimals = bumpDecimals;
  XL.DATE_FMT = DATE_FMT;
})(window);
