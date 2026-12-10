/*
 * Mesin rumus mirip Excel: tokenizer, parser, evaluator, dan format angka.
 * Tidak bergantung pada DOM, sehingga bisa diuji di Node.
 */
(function (global) {
  'use strict';

  const XL = global.XL || (global.XL = {});

  class XLError {
    constructor(code, message) {
      this.code = code;
      this.message = message || '';
    }
    toString() { return this.code; }
  }

  class FormulaSyntaxError extends Error {}

  const E = (code, message) => new XLError(code, message);
  const isErr = (v) => v instanceof XLError;
  const isArr = Array.isArray;

  /* ------------------------------------------------------------------ */
  /* Alamat sel                                                          */
  /* ------------------------------------------------------------------ */

  function colToIndex(letters) {
    let n = 0;
    for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }

  function indexToCol(i) {
    let s = '';
    let n = i + 1;
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function parseAddress(text) {
    const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(String(text).trim());
    if (!m) return null;
    return { r: parseInt(m[2], 10) - 1, c: colToIndex(m[1]) };
  }

  const toAddress = (r, c) => indexToCol(c) + (r + 1);

  /* ------------------------------------------------------------------ */
  /* Tanggal (nomor seri Excel, basis 1900)                              */
  /* ------------------------------------------------------------------ */

  const EPOCH = Date.UTC(1899, 11, 30);
  const DAY_MS = 86400000;

  function serialFromYMD(y, m, d) {
    if (y >= 0 && y < 1900) y += 1900;
    const t = Date.UTC(y, m - 1, d);
    return Math.round((t - EPOCH) / DAY_MS);
  }

  function ymdFromSerial(serial) {
    const dt = new Date(EPOCH + Math.floor(serial) * DAY_MS);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), wd: dt.getUTCDay() };
  }

  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

  /** '2024-01-15' -> nomor seri. */
  function dateSerial(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) throw new Error('Format tanggal harus YYYY-MM-DD: ' + iso);
    return serialFromYMD(+m[1], +m[2], +m[3]);
  }

  /* ------------------------------------------------------------------ */
  /* Tokenizer                                                           */
  /* ------------------------------------------------------------------ */

  const CELL_RE = /^(\$?)([A-Za-z]{1,3})(\$?)([1-9]\d{0,6})(?![A-Za-z0-9_(.])/;
  const COLRANGE_RE = /^\$?([A-Za-z]{1,3}):\$?([A-Za-z]{1,3})(?![A-Za-z0-9_(])/;
  const NUM_RE = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/;
  const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_.]*/;
  const TWO_CHAR_OPS = ['<=', '>=', '<>'];
  const ONE_CHAR_OPS = '+-*/^&=<>%(),;:';

  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }

      if (ch === '"') {
        let s = '';
        i++;
        for (;;) {
          if (i >= src.length) throw new FormulaSyntaxError('Tanda kutip " belum ditutup.');
          if (src[i] === '"') {
            if (src[i + 1] === '"') { s += '"'; i += 2; continue; }
            i++;
            break;
          }
          s += src[i++];
        }
        out.push({ type: 'str', value: s });
        continue;
      }

      const rest = src.slice(i);
      let m;
      if ((m = NUM_RE.exec(rest))) {
        out.push({ type: 'num', value: parseFloat(m[0]) });
        i += m[0].length;
        continue;
      }
      if ((m = COLRANGE_RE.exec(rest))) {
        out.push({ type: 'colrange', c1: colToIndex(m[1]), c2: colToIndex(m[2]) });
        i += m[0].length;
        continue;
      }
      if ((m = CELL_RE.exec(rest))) {
        out.push({ type: 'cell', r: parseInt(m[4], 10) - 1, c: colToIndex(m[2]) });
        i += m[0].length;
        continue;
      }
      if ((m = IDENT_RE.exec(rest))) {
        const name = m[0];
        i += name.length;
        let j = i;
        while (src[j] === ' ') j++;
        if (src[j] === '(') {
          out.push({ type: 'func', value: name.toUpperCase() });
          i = j + 1;
          continue;
        }
        const up = name.toUpperCase();
        if (up === 'TRUE' || up === 'FALSE') out.push({ type: 'bool', value: up === 'TRUE' });
        else out.push({ type: 'name', value: up });
        continue;
      }
      const two = src.substr(i, 2);
      if (TWO_CHAR_OPS.includes(two)) { out.push({ type: 'op', value: two }); i += 2; continue; }
      if (ONE_CHAR_OPS.includes(ch)) { out.push({ type: 'op', value: ch }); i++; continue; }
      throw new FormulaSyntaxError(`Karakter "${ch}" tidak dikenali.`);
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Parser (recursive descent, urutan operator mengikuti Excel)         */
  /* ------------------------------------------------------------------ */

  const COMPARE_OPS = ['=', '<>', '<', '>', '<=', '>='];

  function parse(src) {
    const tokens = tokenize(src);
    if (!tokens.length) throw new FormulaSyntaxError('Rumus masih kosong.');
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];
    const isOp = (t, v) => t && t.type === 'op' && t.value === v;
    const isSep = (t) => isOp(t, ',') || isOp(t, ';');

    function binaryLevel(ops, nextLevel) {
      return function () {
        let a = nextLevel();
        while (peek() && peek().type === 'op' && ops.includes(peek().value)) {
          const op = next().value;
          const b = nextLevel();
          a = { t: 'bin', op, a, b };
        }
        return a;
      };
    }

    function parseUnary() {
      const t = peek();
      if (isOp(t, '-')) { next(); return { t: 'neg', a: parseUnary() }; }
      if (isOp(t, '+')) { next(); return parseUnary(); }
      return parsePostfix();
    }

    function parsePostfix() {
      let a = parsePrimary();
      while (isOp(peek(), '%')) { next(); a = { t: 'pct', a }; }
      return a;
    }

    const parsePow = binaryLevel(['^'], parseUnary);
    const parseMul = binaryLevel(['*', '/'], parsePow);
    const parseAdd = binaryLevel(['+', '-'], parseMul);
    const parseConcat = binaryLevel(['&'], parseAdd);
    const parseCompare = binaryLevel(COMPARE_OPS, parseConcat);

    function parseArgs(name) {
      const args = [];
      if (isOp(peek(), ')')) { next(); return args; }
      for (;;) {
        const t = peek();
        if (!t) throw new FormulaSyntaxError(`Kurung tutup ")" untuk ${name} belum ada.`);
        if (isSep(t) || isOp(t, ')')) args.push({ t: 'blank' });
        else args.push(parseCompare());
        const after = next();
        if (isSep(after)) {
          if (isOp(peek(), ')')) { next(); args.push({ t: 'blank' }); return args; }
          continue;
        }
        if (isOp(after, ')')) return args;
        if (!after) throw new FormulaSyntaxError(`Kurung tutup ")" untuk ${name} belum ada.`);
        throw new FormulaSyntaxError(`Pemisah argumen di ${name} harus koma atau titik koma.`);
      }
    }

    function parsePrimary() {
      const t = next();
      if (!t) throw new FormulaSyntaxError('Rumus belum lengkap.');
      switch (t.type) {
        case 'num': return { t: 'num', v: t.value };
        case 'str': return { t: 'str', v: t.value };
        case 'bool': return { t: 'bool', v: t.value };
        case 'name': return { t: 'name', name: t.value };
        case 'colrange': return { t: 'colrange', c1: Math.min(t.c1, t.c2), c2: Math.max(t.c1, t.c2) };
        case 'cell': {
          if (isOp(peek(), ':')) {
            next();
            const t2 = next();
            if (!t2 || t2.type !== 'cell') throw new FormulaSyntaxError('Range harus berbentuk A1:B5.');
            return {
              t: 'range',
              r1: Math.min(t.r, t2.r), c1: Math.min(t.c, t2.c),
              r2: Math.max(t.r, t2.r), c2: Math.max(t.c, t2.c),
            };
          }
          return { t: 'ref', r: t.r, c: t.c };
        }
        case 'func': return { t: 'fn', name: t.value, args: parseArgs(t.value) };
        case 'op':
          if (t.value === '(') {
            const e = parseCompare();
            if (!isOp(next(), ')')) throw new FormulaSyntaxError('Kurung tutup ")" kurang.');
            return e;
          }
          if (t.value === ')') throw new FormulaSyntaxError('Ada kurung tutup ")" yang berlebih.');
          throw new FormulaSyntaxError(`Operator "${t.value}" tidak diharapkan di sini.`);
        default:
          throw new FormulaSyntaxError('Rumus tidak valid.');
      }
    }

    const ast = parseCompare();
    if (pos < tokens.length) {
      const t = tokens[pos];
      if (isOp(t, ')')) throw new FormulaSyntaxError('Ada kurung tutup ")" yang berlebih.');
      throw new FormulaSyntaxError('Ada bagian rumus yang tidak terbaca. Periksa operator atau pemisah.');
    }
    return ast;
  }

  /* ------------------------------------------------------------------ */
  /* Konversi tipe                                                       */
  /* ------------------------------------------------------------------ */

  const NUMERIC_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
  const PERCENT_RE = /^[+-]?(\d+\.?\d*|\.\d+)%$/;

  function toNum(v) {
    if (typeof v === 'number') return v;
    if (v === null || v === undefined) return 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (isErr(v)) return v;
    const s = String(v).trim();
    if (NUMERIC_RE.test(s)) return parseFloat(s);
    if (PERCENT_RE.test(s)) return parseFloat(s) / 100;
    return E('#VALUE!', `Teks "${v}" tidak bisa dihitung sebagai angka.`);
  }

  function toText(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return formatGeneral(v);
    if (isErr(v)) return v.code;
    return String(v);
  }

  function toBool(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (v === null || v === undefined) return false;
    if (isErr(v)) return v;
    const s = String(v).toUpperCase();
    if (s === 'TRUE') return true;
    if (s === 'FALSE') return false;
    return E('#VALUE!', `Teks "${v}" bukan nilai logika (TRUE/FALSE).`);
  }

  const numEq = (a, b) => Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));

  function typeRank(v) {
    if (typeof v === 'number') return 1;
    if (typeof v === 'string') return 2;
    if (typeof v === 'boolean') return 3;
    return 0;
  }

  /** Perbandingan gaya Excel: angka < teks < logika; teks tidak peka huruf besar/kecil. */
  function compareValues(a, b) {
    if (a === null && b === null) return 0;
    if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    const ra = typeRank(a);
    const rb = typeRank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    if (ra === 2) {
      const x = a.toLowerCase();
      const y = b.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    }
    if (ra === 3) return a === b ? 0 : a ? 1 : -1;
    if (numEq(a, b)) return 0;
    return a < b ? -1 : 1;
  }

  /* Pembantu yang melempar XLError, ditangkap oleh pemanggil fungsi. */
  function first(v) {
    while (isArr(v)) v = v[0][0];
    return v;
  }
  function N(v) {
    v = first(v);
    if (isErr(v)) throw v;
    const n = toNum(v);
    if (isErr(n)) throw n;
    return n;
  }
  function T(v) {
    v = first(v);
    if (isErr(v)) throw v;
    return toText(v);
  }
  function B(v) {
    v = first(v);
    if (isErr(v)) throw v;
    const b = toBool(v);
    if (isErr(b)) throw b;
    return b;
  }
  function V(v) {
    v = first(v);
    if (isErr(v)) throw v;
    return v === undefined ? null : v;
  }
  const A = (v) => (v === undefined ? [[null]] : isArr(v) ? v : [[v]]);
  const opt = (v, d) => (v === undefined ? d : v);
  const dims = (v) => (isArr(v) ? [v.length, v[0].length] : [1, 1]);

  function at(v, i, j) {
    if (!isArr(v)) return v;
    const h = v.length;
    const w = v[0].length;
    const ii = h === 1 ? 0 : i;
    const jj = w === 1 ? 0 : j;
    if (ii >= h || jj >= w) return E('#N/A');
    return v[ii][jj];
  }

  function broadcast(a, b, fn) {
    const [ha, wa] = dims(a);
    const [hb, wb] = dims(b);
    const h = Math.max(ha, hb);
    const w = Math.max(wa, wb);
    const out = [];
    for (let i = 0; i < h; i++) {
      const row = [];
      for (let j = 0; j < w; j++) row.push(fn(at(a, i, j), at(b, i, j)));
      out.push(row);
    }
    return out;
  }

  const mapArr = (v, fn) => (isArr(v) ? v.map((row) => row.map(fn)) : fn(v));

  function flatten(v) {
    const out = [];
    if (isArr(v)) { for (const row of v) for (const x of row) out.push(x); }
    else out.push(v);
    return out;
  }

  /** Mengambil semua angka dari argumen fungsi agregat (SUM, AVERAGE, dst.). */
  function nums(args) {
    const out = [];
    for (const a of args) {
      if (a === undefined) continue;
      if (isArr(a)) {
        for (const row of a) {
          for (const x of row) {
            if (isErr(x)) throw x;
            if (typeof x === 'number') out.push(x);
          }
        }
      } else {
        if (isErr(a)) throw a;
        if (a === null) continue;
        const n = toNum(a);
        if (isErr(n)) throw n;
        out.push(n);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Kriteria (COUNTIF, SUMIFS, ...) dan wildcard                        */
  /* ------------------------------------------------------------------ */

  function wildcardRe(pattern) {
    let re = '';
    for (let i = 0; i < pattern.length; i++) {
      const ch = pattern[i];
      if (ch === '~' && i + 1 < pattern.length && '*?~'.includes(pattern[i + 1])) {
        re += '\\' + pattern[++i];
        continue;
      }
      if (ch === '*') re += '[\\s\\S]*';
      else if (ch === '?') re += '[\\s\\S]';
      else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    return new RegExp('^' + re + '$', 'i');
  }

  const looksNumeric = (v) => typeof v === 'string' && NUMERIC_RE.test(v.trim());

  function makeCriteria(crit) {
    crit = first(crit);
    if (isErr(crit)) throw crit;
    if (typeof crit === 'number') {
      return (v) => (typeof v === 'number' && numEq(v, crit)) || (looksNumeric(v) && numEq(parseFloat(v), crit));
    }
    if (typeof crit === 'boolean') return (v) => v === crit;
    if (crit === null || crit === undefined) return (v) => v === null || v === '';

    const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(String(crit));
    const op = m[1] || '';
    const rhs = m[2];
    const rhsNum = NUMERIC_RE.test(rhs.trim()) ? parseFloat(rhs) : null;
    const rhsBool = /^(TRUE|FALSE)$/i.test(rhs) ? rhs.toUpperCase() === 'TRUE' : null;
    const isBlank = (v) => v === null || v === '';

    if (op === '' || op === '=') {
      if (rhs === '') return isBlank;
      if (rhsNum !== null) return (v) => (typeof v === 'number' && numEq(v, rhsNum)) || (looksNumeric(v) && numEq(parseFloat(v), rhsNum));
      if (rhsBool !== null) return (v) => v === rhsBool;
      const re = wildcardRe(rhs);
      return (v) => typeof v === 'string' && re.test(v);
    }
    if (op === '<>') {
      if (rhs === '') return (v) => !isBlank(v);
      if (rhsNum !== null) return (v) => !(typeof v === 'number' && numEq(v, rhsNum));
      if (rhsBool !== null) return (v) => v !== rhsBool;
      const re = wildcardRe(rhs);
      return (v) => !(typeof v === 'string' && re.test(v));
    }
    const pass = (c) => (op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0);
    if (rhsNum !== null) return (v) => typeof v === 'number' && pass(compareValues(v, rhsNum));
    return (v) => typeof v === 'string' && pass(compareValues(v, rhs));
  }

  /** Membangun mask TRUE/FALSE dari pasangan [range, kriteria]. */
  function criteriaMask(pairs) {
    let h = null;
    let w = null;
    let mask = null;
    for (const [rg, cr] of pairs) {
      const a = A(rg);
      if (h === null) { h = a.length; w = a[0].length; mask = a.map((row) => row.map(() => true)); }
      else if (a.length !== h || a[0].length !== w) throw E('#VALUE!', 'Semua range kriteria harus berukuran sama.');
      const test = makeCriteria(cr);
      for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if (mask[i][j] && !test(a[i][j])) mask[i][j] = false;
    }
    return mask;
  }

  function pairsFrom(args, startIndex) {
    const pairs = [];
    for (let i = startIndex; i < args.length; i += 2) {
      if (args[i + 1] === undefined) throw E('#VALUE!', 'Setiap range kriteria butuh pasangan kriterianya.');
      pairs.push([args[i], args[i + 1]]);
    }
    return pairs;
  }

  function maskedValues(valuesRange, mask) {
    const vals = A(valuesRange);
    const out = [];
    for (let i = 0; i < mask.length; i++) {
      for (let j = 0; j < mask[0].length; j++) {
        if (!mask[i][j]) continue;
        const v = vals[i] !== undefined ? vals[i][j] : undefined;
        if (isErr(v)) throw v;
        if (typeof v === 'number') out.push(v);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Pencocokan untuk fungsi lookup                                      */
  /* ------------------------------------------------------------------ */

  function sameKind(a, b) {
    return typeRank(a) === typeRank(b) || a === null || b === null;
  }

  function exactMatch(v, lookup, wildcard) {
    if (wildcard && typeof lookup === 'string' && typeof v === 'string' && /[*?]/.test(lookup)) {
      return wildcardRe(lookup).test(v);
    }
    if (!sameKind(v, lookup)) return false;
    return compareValues(v, lookup) === 0;
  }

  /** Mencari posisi di list 1 dimensi. mode: 0 tepat, -1 tepat/lebih kecil, 1 tepat/lebih besar. */
  function findIndex(list, lookup, mode, wildcard, reverse) {
    const order = list.map((_, i) => i);
    if (reverse) order.reverse();
    for (const i of order) if (exactMatch(list[i], lookup, wildcard)) return i;
    if (mode === 0) return -1;
    let best = -1;
    for (const i of order) {
      const v = list[i];
      if (v === null || typeRank(v) !== typeRank(lookup)) continue;
      const c = compareValues(v, lookup);
      if (mode === -1 && c < 0 && (best < 0 || compareValues(v, list[best]) > 0)) best = i;
      if (mode === 1 && c > 0 && (best < 0 || compareValues(v, list[best]) < 0)) best = i;
    }
    return best;
  }

  /** Pencarian perkiraan gaya VLOOKUP/MATCH(1): nilai terbesar yang <= lookup pada data terurut. */
  function approxAscending(list, lookup) {
    let found = -1;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (v === null || typeRank(v) !== typeRank(lookup)) continue;
      if (compareValues(v, lookup) <= 0) found = i;
      else break;
    }
    return found;
  }

  function vectorOf(v) {
    const a = A(v);
    if (a.length === 1) return { list: a[0].slice(), vertical: false };
    if (a[0].length === 1) return { list: a.map((r) => r[0]), vertical: true };
    throw E('#N/A', 'Range pencarian harus satu baris atau satu kolom.');
  }

  /* ------------------------------------------------------------------ */
  /* Format angka dan tanggal                                            */
  /* ------------------------------------------------------------------ */

  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const pad2 = (n) => String(n).padStart(2, '0');

  function formatGeneral(n) {
    if (!isFinite(n)) return '#NUM!';
    if (n === 0) return '0';
    const abs = Math.abs(n);
    if (abs >= 1e11 || abs < 1e-9) {
      return n.toExponential(5).replace(/\.?0+e/, 'e').replace('e+', 'E+').replace('e-', 'E-');
    }
    if (Number.isInteger(n)) return String(n);
    return String(parseFloat(n.toPrecision(10)));
  }

  function stripLiterals(code) {
    return code.replace(/"[^"]*"/g, '').replace(/\\./g, '');
  }

  function isDateCode(code) {
    const s = stripLiterals(code);
    if (/[dyhs]/i.test(s)) return true;
    return /m/i.test(s) && !/[0#]/.test(s);
  }

  function formatDate(serial, code) {
    const { y, m, d, wd } = ymdFromSerial(serial);
    const frac = serial - Math.floor(serial);
    const secs = Math.round(frac * 86400);
    const hh = Math.floor(secs / 3600) % 24;
    const mi = Math.floor((secs % 3600) / 60);
    const ss = secs % 60;
    let out = '';
    let i = 0;
    let afterHour = false;
    while (i < code.length) {
      const rest = code.slice(i);
      const low = rest.toLowerCase();
      if (rest[0] === '"') {
        const j = code.indexOf('"', i + 1);
        out += code.slice(i + 1, j < 0 ? code.length : j);
        i = j < 0 ? code.length : j + 1;
        continue;
      }
      if (rest[0] === '\\') { out += rest[1] || ''; i += 2; continue; }
      const nextIsSecond = /^m+[^a-z]*s/i.test(low);
      let tok = null;
      if (low.startsWith('yyyy')) { out += y; tok = 4; }
      else if (low.startsWith('yy')) { out += String(y).slice(-2); tok = 2; }
      else if (low.startsWith('mmmm')) { out += MONTHS[m - 1]; tok = 4; }
      else if (low.startsWith('mmm')) { out += MONTHS[m - 1].slice(0, 3); tok = 3; }
      else if (low.startsWith('mm')) { out += afterHour || nextIsSecond ? pad2(mi) : pad2(m); tok = 2; }
      else if (low.startsWith('m')) { out += afterHour || nextIsSecond ? mi : m; tok = 1; }
      else if (low.startsWith('dddd')) { out += DAYS[wd]; tok = 4; }
      else if (low.startsWith('ddd')) { out += DAYS[wd].slice(0, 3); tok = 3; }
      else if (low.startsWith('dd')) { out += pad2(d); tok = 2; }
      else if (low.startsWith('d')) { out += d; tok = 1; }
      else if (low.startsWith('hh')) { out += pad2(hh); tok = 2; afterHour = true; i += tok; continue; }
      else if (low.startsWith('h')) { out += hh; tok = 1; afterHour = true; i += tok; continue; }
      else if (low.startsWith('ss')) { out += pad2(ss); tok = 2; }
      else if (low.startsWith('s')) { out += ss; tok = 1; }
      if (tok) { i += tok; afterHour = false; continue; }
      out += rest[0];
      i++;
    }
    return out;
  }

  function splitSections(code) {
    const parts = [];
    let cur = '';
    let inQuote = false;
    for (const ch of code) {
      if (ch === '"') inQuote = !inQuote;
      if (ch === ';' && !inQuote) { parts.push(cur); cur = ''; continue; }
      cur += ch;
    }
    parts.push(cur);
    return parts;
  }

  function roundHalfAway(n, digits) {
    const f = Math.pow(10, digits);
    const scaled = parseFloat((Math.abs(n) * f).toPrecision(15));
    return (Math.sign(n) * Math.round(scaled)) / f;
  }

  function formatNumberCode(n, code) {
    const sections = splitSections(code);
    let sec = sections[0];
    let neg = false;
    if (n < 0) {
      if (sections[1] !== undefined && sections[1] !== '') { sec = sections[1]; n = -n; }
      else { neg = true; n = -n; }
    } else if (n === 0 && sections[2] !== undefined && sections[2] !== '') {
      sec = sections[2];
    }

    // Pisahkan literal dan pola angka.
    let prefix = '';
    let suffix = '';
    let pattern = '';
    let seenPattern = false;
    let percent = false;
    for (let i = 0; i < sec.length; i++) {
      const ch = sec[i];
      if (ch === '"') {
        const j = sec.indexOf('"', i + 1);
        const lit = sec.slice(i + 1, j < 0 ? sec.length : j);
        if (seenPattern) suffix += lit; else prefix += lit;
        i = j < 0 ? sec.length : j;
        continue;
      }
      if (ch === '\\') { const lit = sec[i + 1] || ''; if (seenPattern) suffix += lit; else prefix += lit; i++; continue; }
      if ('0#?'.includes(ch) || ((ch === ',' || ch === '.') && seenPattern && suffix === '')) {
        seenPattern = true;
        pattern += ch;
        continue;
      }
      if (ch === '%') percent = true;
      if (seenPattern) suffix += ch; else prefix += ch;
    }
    if (percent) n *= 100;
    if (!pattern) return (neg ? '-' : '') + prefix + suffix;

    const dot = pattern.indexOf('.');
    const intPat = dot < 0 ? pattern : pattern.slice(0, dot);
    const decPat = dot < 0 ? '' : pattern.slice(dot + 1);
    const grouping = intPat.includes(',');
    const decPlaces = (decPat.match(/[0#?]/g) || []).length;
    const minDec = (decPat.match(/0/g) || []).length;
    const minInt = (intPat.match(/0/g) || []).length;

    const rounded = roundHalfAway(n, decPlaces);
    let [ip, dp = ''] = rounded.toFixed(decPlaces).split('.');
    while (dp.length > minDec && dp.endsWith('0')) dp = dp.slice(0, -1);
    if (ip === '0' && minInt === 0) ip = '';
    ip = ip.padStart(minInt, '0');
    if (grouping) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let body = ip;
    if (decPlaces > 0 && (dp.length > 0 || decPat.includes('.'))) body += '.' + dp;
    else if (dp.length > 0) body += '.' + dp;
    if (body === '' ) body = '0';
    if (rounded === 0) neg = false;
    return (neg ? '-' : '') + prefix + body + suffix;
  }

  /** Format nilai dengan kode format Excel (subset). */
  function formatValue(v, code) {
    if (isErr(v)) return v.code;
    if (typeof v !== 'number') {
      if (typeof v === 'string' && code && code.includes('@')) return code.replace(/"([^"]*)"/g, '$1').replace('@', v);
      return toText(v);
    }
    if (!code || /^general$/i.test(code)) return formatGeneral(v);
    if (isDateCode(code)) {
      if (v < 0) return '#####';
      return formatDate(v, code);
    }
    return formatNumberCode(v, code);
  }

  /* ------------------------------------------------------------------ */
  /* Evaluator                                                           */
  /* ------------------------------------------------------------------ */

  function evalNode(node, ctx) {
    switch (node.t) {
      case 'num':
      case 'str':
      case 'bool':
        return node.v;
      case 'blank':
        return null;
      case 'ref':
        return ctx.getCell(node.r, node.c);
      case 'range':
        return rangeValues(ctx, node.r1, node.c1, node.r2, node.c2);
      case 'colrange':
        return rangeValues(ctx, 0, node.c1, Math.max(0, ctx.rows - 1), node.c2);
      case 'name':
        if (ctx.scope && ctx.scope.has(node.name)) return ctx.scope.get(node.name);
        return E('#NAME?', `Nama "${node.name}" tidak dikenal. Teks harus diapit tanda kutip "...".`);
      case 'neg':
        return mapArr(evalNode(node.a, ctx), (x) => {
          if (isErr(x)) return x;
          const n = toNum(x);
          return isErr(n) ? n : -n;
        });
      case 'pct':
        return mapArr(evalNode(node.a, ctx), (x) => {
          if (isErr(x)) return x;
          const n = toNum(x);
          return isErr(n) ? n : n / 100;
        });
      case 'bin': {
        const a = evalNode(node.a, ctx);
        const b = evalNode(node.b, ctx);
        if (isArr(a) || isArr(b)) return broadcast(a, b, (x, y) => binaryScalar(node.op, x, y));
        return binaryScalar(node.op, a, b);
      }
      case 'fn':
        return callFunction(node, ctx);
      default:
        return E('#VALUE!');
    }
  }

  function rangeValues(ctx, r1, c1, r2, c2) {
    if (r2 - r1 > 100000) return E('#REF!');
    const out = [];
    for (let r = r1; r <= r2; r++) {
      const row = [];
      for (let c = c1; c <= c2; c++) row.push(ctx.getCell(r, c));
      out.push(row);
    }
    return out;
  }

  function binaryScalar(op, a, b) {
    if (isErr(a)) return a;
    if (isErr(b)) return b;
    switch (op) {
      case '+': case '-': case '*': case '/': case '^': {
        const x = toNum(a);
        if (isErr(x)) return x;
        const y = toNum(b);
        if (isErr(y)) return y;
        if (op === '+') return x + y;
        if (op === '-') return x - y;
        if (op === '*') return x * y;
        if (op === '/') return y === 0 ? E('#DIV/0!', 'Pembagian dengan nol atau sel kosong.') : x / y;
        const r = Math.pow(x, y);
        return isFinite(r) ? r : E('#NUM!');
      }
      case '&':
        return toText(a) + toText(b);
      default: {
        const c = compareValues(a, b);
        switch (op) {
          case '=': return c === 0;
          case '<>': return c !== 0;
          case '<': return c < 0;
          case '>': return c > 0;
          case '<=': return c <= 0;
          case '>=': return c >= 0;
        }
      }
    }
    return E('#VALUE!');
  }

  const FN = {};

  /**
   * Mendaftarkan fungsi.
   * opts.min / opts.max : jumlah argumen.
   * opts.lift : indeks argumen yang dipetakan per elemen bila berupa array (atau true untuk semua).
   * opts.lazy : fungsi menerima node AST mentah (untuk IF, IFERROR, LET, ...).
   */
  function def(name, impl, opts) {
    FN[name] = Object.assign({ impl, min: 0, max: Infinity }, opts || {});
  }

  function callFunction(node, ctx) {
    const f = FN[node.name];
    if (!f) return E('#NAME?', `Fungsi ${node.name} tidak dikenal.`);
    const n = node.args.length;
    if (n < f.min) return E('#VALUE!', `${node.name} butuh minimal ${f.min} argumen.`);
    if (n > f.max) return E('#VALUE!', `${node.name} menerima maksimal ${f.max} argumen.`);
    try {
      if (f.lazy) return f.impl(node.args, ctx);
      const args = node.args.map((a) => {
        if (a.t === 'blank') return undefined;
        if (a.t === 'ref') return [[ctx.getCell(a.r, a.c)]];
        return evalNode(a, ctx);
      });
      if (f.lift) return liftCall(f, args, ctx);
      return f.impl(args, ctx);
    } catch (e) {
      if (isErr(e)) return e;
      throw e;
    }
  }

  function liftCall(f, args, ctx) {
    const idx = f.lift === true ? args.map((_, i) => i) : f.lift.filter((i) => i < args.length);
    let H = 1;
    let W = 1;
    let any = false;
    for (const i of idx) {
      const v = args[i];
      if (!isArr(v)) continue;
      if (v.length === 1 && v[0].length === 1) { args[i] = v[0][0]; continue; }
      any = true;
      H = Math.max(H, v.length);
      W = Math.max(W, v[0].length);
    }
    if (!any) return f.impl(args, ctx);
    const out = [];
    for (let i = 0; i < H; i++) {
      const row = [];
      for (let j = 0; j < W; j++) {
        const a2 = args.slice();
        for (const k of idx) a2[k] = at(args[k], i, j);
        try { row.push(first(f.impl(a2, ctx))); }
        catch (e) { if (isErr(e)) row.push(e); else throw e; }
      }
      out.push(row);
    }
    return out;
  }

  /** Evaluasi AST yang sudah diparse. ctx: { getCell(r,c), rows, cols, origin:{r,c} } */
  function evaluate(ast, ctx) {
    let v;
    try { v = evalNode(ast, ctx); }
    catch (e) {
      if (isErr(e)) v = e;
      else throw e;
    }
    return normalizeResult(v);
  }

  function normalizeResult(v) {
    if (v === undefined || v === null) return 0;
    if (isArr(v)) {
      if (v.length === 1 && v[0].length === 1) return normalizeResult(v[0][0]);
      return v.map((row) => row.map((x) => (x === null || x === undefined ? 0 : x)));
    }
    return v;
  }

  /* ------------------------------------------------------------------ */
  /* Pustaka fungsi                                                      */
  /* ------------------------------------------------------------------ */

  // Matematika & statistik ------------------------------------------------
  def('SUM', (a) => nums(a).reduce((s, x) => s + x, 0), { min: 1 });
  def('AVERAGE', (a) => {
    const v = nums(a);
    if (!v.length) throw E('#DIV/0!', 'Tidak ada angka untuk dirata-rata.');
    return v.reduce((s, x) => s + x, 0) / v.length;
  }, { min: 1 });
  def('MIN', (a) => { const v = nums(a); return v.length ? Math.min(...v) : 0; }, { min: 1 });
  def('MAX', (a) => { const v = nums(a); return v.length ? Math.max(...v) : 0; }, { min: 1 });
  def('MEDIAN', (a) => {
    const v = nums(a).sort((x, y) => x - y);
    if (!v.length) throw E('#NUM!');
    const mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  }, { min: 1 });
  def('PRODUCT', (a) => nums(a).reduce((s, x) => s * x, 1), { min: 1 });
  def('COUNT', (args) => {
    let n = 0;
    for (const a of args) {
      if (a === undefined) continue;
      if (isArr(a)) { for (const x of flatten(a)) if (typeof x === 'number') n++; }
      else if (typeof a === 'number' || typeof a === 'boolean' || looksNumeric(a)) n++;
    }
    return n;
  }, { min: 1 });
  def('COUNTA', (args) => {
    let n = 0;
    for (const a of args) {
      if (a === undefined) continue;
      for (const x of flatten(a)) if (x !== null && x !== undefined) n++;
    }
    return n;
  }, { min: 1 });
  def('COUNTBLANK', (a) => flatten(A(a[0])).filter((x) => x === null || x === '').length, { min: 1, max: 1 });

  def('ROUND', (a) => roundHalfAway(N(a[0]), Math.trunc(N(a[1]))), { min: 2, max: 2, lift: true });
  def('ROUNDUP', (a) => {
    const n = N(a[0]);
    const f = Math.pow(10, Math.trunc(N(a[1])));
    const s = parseFloat((Math.abs(n) * f).toPrecision(15));
    return (Math.sign(n) * Math.ceil(s)) / f;
  }, { min: 2, max: 2, lift: true });
  def('ROUNDDOWN', (a) => {
    const n = N(a[0]);
    const f = Math.pow(10, Math.trunc(N(a[1])));
    const s = parseFloat((Math.abs(n) * f).toPrecision(15));
    return (Math.sign(n) * Math.floor(s)) / f;
  }, { min: 2, max: 2, lift: true });
  def('INT', (a) => Math.floor(N(a[0])), { min: 1, max: 1, lift: true });
  def('ABS', (a) => Math.abs(N(a[0])), { min: 1, max: 1, lift: true });
  def('MOD', (a) => {
    const n = N(a[0]);
    const d = N(a[1]);
    if (d === 0) throw E('#DIV/0!');
    return n - d * Math.floor(n / d);
  }, { min: 2, max: 2, lift: true });
  def('POWER', (a) => {
    const r = Math.pow(N(a[0]), N(a[1]));
    if (!isFinite(r)) throw E('#NUM!');
    return r;
  }, { min: 2, max: 2, lift: true });
  def('SQRT', (a) => {
    const n = N(a[0]);
    if (n < 0) throw E('#NUM!', 'Akar dari bilangan negatif.');
    return Math.sqrt(n);
  }, { min: 1, max: 1, lift: true });

  // Statistik lanjutan --------------------------------------------------------------
  function variance(a, sample) {
    const v = nums(a);
    if (v.length < (sample ? 2 : 1)) throw E('#DIV/0!', sample ? 'Butuh minimal 2 angka.' : 'Tidak ada angka.');
    const m = v.reduce((s, x) => s + x, 0) / v.length;
    return v.reduce((s, x) => s + (x - m) * (x - m), 0) / (v.length - (sample ? 1 : 0));
  }
  def('VAR.S', (a) => variance(a, true), { min: 1 });
  def('VAR.P', (a) => variance(a, false), { min: 1 });
  def('STDEV.S', (a) => Math.sqrt(variance(a, true)), { min: 1 });
  def('STDEV.P', (a) => Math.sqrt(variance(a, false)), { min: 1 });
  FN.VAR = FN['VAR.S'];
  FN.STDEV = FN['STDEV.S'];

  function kth(a, k, largest) {
    const v = nums([a]).sort((x, y) => (largest ? y - x : x - y));
    if (k < 1 || k > v.length) throw E('#NUM!', `Urutan ke-${k} di luar jumlah data (${v.length}).`);
    return v[k - 1];
  }
  def('LARGE', (a) => kth(a[0], Math.ceil(N(a[1])), true), { min: 2, max: 2, lift: [1] });
  def('SMALL', (a) => kth(a[0], Math.ceil(N(a[1])), false), { min: 2, max: 2, lift: [1] });

  def('RANK.EQ', (a) => {
    const x = N(a[0]);
    const v = nums([a[1]]);
    const asc = a[2] === undefined ? false : N(a[2]) !== 0;
    if (!v.includes(x)) throw E('#N/A', 'Angka tidak ada di dalam range.');
    return 1 + v.filter((y) => (asc ? y < x : y > x)).length;
  }, { min: 2, max: 3, lift: [0] });
  FN.RANK = FN['RANK.EQ'];

  function percentileInc(list, p) {
    const v = list.slice().sort((x, y) => x - y);
    if (!v.length || p < 0 || p > 1) throw E('#NUM!', 'Persentil harus di antara 0 dan 1.');
    const pos = (v.length - 1) * p;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return v[lo] + (v[hi] - v[lo]) * (pos - lo);
  }
  def('PERCENTILE.INC', (a) => percentileInc(nums([a[0]]), N(a[1])), { min: 2, max: 2, lift: [1] });
  FN.PERCENTILE = FN['PERCENTILE.INC'];
  def('QUARTILE.INC', (a) => {
    const q = Math.trunc(N(a[1]));
    if (q < 0 || q > 4) throw E('#NUM!', 'Kuartil harus 0 sampai 4.');
    return percentileInc(nums([a[0]]), q / 4);
  }, { min: 2, max: 2, lift: [1] });
  FN.QUARTILE = FN['QUARTILE.INC'];

  def('MODE.SNGL', (a) => {
    const v = nums(a);
    const count = new Map();
    let best = null;
    let bestN = 1;
    for (const x of v) {
      const n = (count.get(x) || 0) + 1;
      count.set(x, n);
      if (n > bestN) { best = x; bestN = n; }
    }
    if (best === null) throw E('#N/A', 'Tidak ada angka yang muncul lebih dari sekali.');
    return best;
  }, { min: 1 });
  FN.MODE = FN['MODE.SNGL'];

  function pairs(a) {
    const x = flatten(A(a[0]));
    const y = flatten(A(a[1]));
    if (x.length !== y.length) throw E('#N/A', 'Kedua range harus sama panjang.');
    const px = [];
    const py = [];
    x.forEach((xi, i) => { if (typeof xi === 'number' && typeof y[i] === 'number') { px.push(xi); py.push(y[i]); } });
    if (px.length < 2) throw E('#DIV/0!');
    const mx = px.reduce((s, t) => s + t, 0) / px.length;
    const my = py.reduce((s, t) => s + t, 0) / py.length;
    let sxy = 0; let sxx = 0; let syy = 0;
    px.forEach((xi, i) => { sxy += (xi - mx) * (py[i] - my); sxx += (xi - mx) ** 2; syy += (py[i] - my) ** 2; });
    return { mx, my, sxy, sxx, syy };
  }
  def('CORREL', (a) => {
    const p = pairs(a);
    if (!p.sxx || !p.syy) throw E('#DIV/0!');
    return p.sxy / Math.sqrt(p.sxx * p.syy);
  }, { min: 2, max: 2 });
  // SLOPE/INTERCEPT memakai urutan Excel: (y, x)
  def('SLOPE', (a) => { const p = pairs([a[1], a[0]]); if (!p.sxx) throw E('#DIV/0!'); return p.sxy / p.sxx; }, { min: 2, max: 2 });
  def('INTERCEPT', (a) => { const p = pairs([a[1], a[0]]); if (!p.sxx) throw E('#DIV/0!'); return p.my - (p.sxy / p.sxx) * p.mx; }, { min: 2, max: 2 });
  def('FORECAST.LINEAR', (a) => {
    const x = N(a[0]);
    const p = pairs([a[2], a[1]]);
    if (!p.sxx) throw E('#DIV/0!');
    const b = p.sxy / p.sxx;
    return p.my - b * p.mx + b * x;
  }, { min: 3, max: 3, lift: [0] });
  FN.FORECAST = FN['FORECAST.LINEAR'];

  // Pembulatan ke kelipatan ---------------------------------------------------------
  const tidy = (n) => parseFloat(n.toPrecision(15));
  def('MROUND', (a) => {
    const n = N(a[0]);
    const m = N(a[1]);
    if (m === 0) return 0;
    if (Math.sign(n) * Math.sign(m) < 0) throw E('#NUM!', 'Angka dan kelipatan harus bertanda sama.');
    return tidy(roundHalfAway(n / m, 0) * m);
  }, { min: 2, max: 2, lift: true });
  def('CEILING.MATH', (a) => {
    const n = N(a[0]);
    const m = Math.abs(a[1] === undefined ? 1 : N(a[1]));
    if (m === 0) return 0;
    return tidy(Math.ceil(tidy(n / m)) * m);
  }, { min: 1, max: 2, lift: [0, 1] });
  def('FLOOR.MATH', (a) => {
    const n = N(a[0]);
    const m = Math.abs(a[1] === undefined ? 1 : N(a[1]));
    if (m === 0) return 0;
    return tidy(Math.floor(tidy(n / m)) * m);
  }, { min: 1, max: 2, lift: [0, 1] });
  FN.CEILING = FN['CEILING.MATH'];
  FN.FLOOR = FN['FLOOR.MATH'];

  // Keuangan -----------------------------------------------------------------------
  function annuity(rate, nper, pmt, pv, type) {
    if (rate === 0) return -(pv + pmt * nper);
    const g = Math.pow(1 + rate, nper);
    return -(pv * g + pmt * (1 + rate * type) * (g - 1) / rate);
  }
  def('PMT', (a) => {
    const rate = N(a[0]); const nper = N(a[1]); const pv = N(a[2]);
    const fv = a[3] === undefined ? 0 : N(a[3]);
    const type = a[4] === undefined ? 0 : (N(a[4]) ? 1 : 0);
    if (nper === 0) throw E('#NUM!', 'Jumlah periode tidak boleh 0.');
    if (rate === 0) return -(pv + fv) / nper;
    const g = Math.pow(1 + rate, nper);
    return -(rate * (pv * g + fv)) / ((1 + rate * type) * (g - 1));
  }, { min: 3, max: 5, lift: true });
  def('FV', (a) => {
    const type = a[4] === undefined ? 0 : (N(a[4]) ? 1 : 0);
    return annuity(N(a[0]), N(a[1]), a[2] === undefined ? 0 : N(a[2]), a[3] === undefined ? 0 : N(a[3]), type);
  }, { min: 3, max: 5, lift: true });
  def('PV', (a) => {
    const rate = N(a[0]); const nper = N(a[1]);
    const pmt = a[2] === undefined ? 0 : N(a[2]);
    const fv = a[3] === undefined ? 0 : N(a[3]);
    const type = a[4] === undefined ? 0 : (N(a[4]) ? 1 : 0);
    if (rate === 0) return -(fv + pmt * nper);
    const g = Math.pow(1 + rate, nper);
    return -(fv + pmt * (1 + rate * type) * (g - 1) / rate) / g;
  }, { min: 3, max: 5, lift: true });
  def('NPV', (a) => {
    const rate = N(a[0]);
    const flows = nums(a.slice(1));
    return flows.reduce((s, c, i) => s + c / Math.pow(1 + rate, i + 1), 0);
  }, { min: 2 });
  def('IRR', (a) => {
    const flows = nums([a[0]]);
    if (!flows.some((c) => c > 0) || !flows.some((c) => c < 0)) throw E('#NUM!', 'Arus kas harus punya nilai positif dan negatif.');
    let r = a[1] === undefined ? 0.1 : N(a[1]);
    for (let it = 0; it < 100; it++) {
      let f = 0; let df = 0;
      flows.forEach((c, i) => { f += c / Math.pow(1 + r, i); df -= (i * c) / Math.pow(1 + r, i + 1); });
      if (!df) break;
      const next = r - f / df;
      if (!isFinite(next)) break;
      if (Math.abs(next - r) < 1e-10) return next;
      r = next;
    }
    throw E('#NUM!', 'IRR tidak menemukan jawaban. Coba isi tebakan awal.');
  }, { min: 1, max: 2 });

  def('SUMPRODUCT', (args) => {
    const arrays = args.map(A);
    const [h, w] = dims(arrays[0]);
    for (const a of arrays) {
      if (a.length !== h || a[0].length !== w) throw E('#VALUE!', 'Semua array di SUMPRODUCT harus berukuran sama.');
    }
    let total = 0;
    for (let i = 0; i < h; i++) {
      for (let j = 0; j < w; j++) {
        let p = 1;
        for (const a of arrays) {
          const x = a[i][j];
          if (isErr(x)) throw x;
          p *= typeof x === 'number' ? x : 0;
        }
        total += p;
      }
    }
    return total;
  }, { min: 1 });

  const SUBTOTAL_MAP = { 1: 'AVERAGE', 2: 'COUNT', 3: 'COUNTA', 4: 'MAX', 5: 'MIN', 6: 'PRODUCT', 9: 'SUM' };
  def('SUBTOTAL', (args, ctx) => {
    const code = N(args[0]) % 100;
    const name = SUBTOTAL_MAP[code];
    if (!name) throw E('#VALUE!', 'Kode fungsi SUBTOTAL ini belum didukung di sini.');
    return FN[name].impl(args.slice(1), ctx);
  }, { min: 2 });

  // Kondisional -------------------------------------------------------------
  def('COUNTIF', (a) => {
    const range = A(a[0]);
    const test = makeCriteria(a[1]);
    return flatten(range).filter(test).length;
  }, { min: 2, max: 2, lift: [1] });
  def('COUNTIFS', (a) => {
    const mask = criteriaMask(pairsFrom(a, 0));
    return flatten(mask).filter(Boolean).length;
  }, { min: 2 });
  def('SUMIF', (a) => {
    const mask = criteriaMask([[a[0], a[1]]]);
    return maskedValues(a[2] === undefined ? a[0] : a[2], mask).reduce((s, x) => s + x, 0);
  }, { min: 2, max: 3, lift: [1] });
  def('SUMIFS', (a) => {
    const mask = criteriaMask(pairsFrom(a, 1));
    return maskedValues(a[0], mask).reduce((s, x) => s + x, 0);
  }, { min: 3 });
  def('AVERAGEIF', (a) => {
    const mask = criteriaMask([[a[0], a[1]]]);
    const v = maskedValues(a[2] === undefined ? a[0] : a[2], mask);
    if (!v.length) throw E('#DIV/0!', 'Tidak ada data yang memenuhi kriteria.');
    return v.reduce((s, x) => s + x, 0) / v.length;
  }, { min: 2, max: 3, lift: [1] });
  def('AVERAGEIFS', (a) => {
    const v = maskedValues(a[0], criteriaMask(pairsFrom(a, 1)));
    if (!v.length) throw E('#DIV/0!', 'Tidak ada data yang memenuhi kriteria.');
    return v.reduce((s, x) => s + x, 0) / v.length;
  }, { min: 3 });
  def('MAXIFS', (a) => {
    const v = maskedValues(a[0], criteriaMask(pairsFrom(a, 1)));
    return v.length ? Math.max(...v) : 0;
  }, { min: 3 });
  def('MINIFS', (a) => {
    const v = maskedValues(a[0], criteriaMask(pairsFrom(a, 1)));
    return v.length ? Math.min(...v) : 0;
  }, { min: 3 });

  // Logika ------------------------------------------------------------------
  def('IF', (nodes, ctx) => {
    const cond = evalNode(nodes[0], ctx);
    const branch = (k) => {
      if (k >= nodes.length) return k === 1 ? true : false;
      if (nodes[k].t === 'blank') return 0;
      return evalNode(nodes[k], ctx);
    };
    if (isArr(cond) && !(cond.length === 1 && cond[0].length === 1)) {
      const yes = branch(1);
      const no = branch(2);
      return cond.map((row, i) => row.map((c, j) => {
        if (isErr(c)) return c;
        const b = toBool(c);
        if (isErr(b)) return b;
        return first(at(b ? yes : no, i, j));
      }));
    }
    const b = B(cond);
    return branch(b ? 1 : 2);
  }, { min: 1, max: 3, lazy: true });

  def('IFS', (nodes, ctx) => {
    if (nodes.length % 2) throw E('#N/A', 'IFS butuh pasangan kondisi dan hasil.');
    for (let i = 0; i < nodes.length; i += 2) {
      if (B(evalNode(nodes[i], ctx))) return evalNode(nodes[i + 1], ctx);
    }
    throw E('#N/A', 'Tidak ada kondisi IFS yang terpenuhi. Tambahkan TRUE sebagai kondisi terakhir.');
  }, { min: 2, lazy: true });

  def('SWITCH', (a) => {
    const expr = V(a[0]);
    let i = 1;
    for (; i + 1 < a.length; i += 2) {
      if (compareValues(expr, V(a[i])) === 0 && typeRank(expr) === typeRank(V(a[i]))) return V(a[i + 1]);
    }
    if (i < a.length) return V(a[i]);
    throw E('#N/A');
  }, { min: 3 });

  function logicalValues(args) {
    const out = [];
    for (const a of args) {
      if (a === undefined) continue;
      if (isArr(a)) {
        for (const x of flatten(a)) {
          if (isErr(x)) throw x;
          if (typeof x === 'boolean') out.push(x);
          else if (typeof x === 'number') out.push(x !== 0);
        }
      } else out.push(B(a));
    }
    if (!out.length) throw E('#VALUE!');
    return out;
  }
  def('AND', (a) => logicalValues(a).every(Boolean), { min: 1 });
  def('OR', (a) => logicalValues(a).some(Boolean), { min: 1 });
  def('XOR', (a) => logicalValues(a).filter(Boolean).length % 2 === 1, { min: 1 });
  def('NOT', (a) => !B(a[0]), { min: 1, max: 1, lift: true });
  def('TRUE', () => true, { max: 0 });
  def('FALSE', () => false, { max: 0 });

  def('IFERROR', (nodes, ctx) => {
    const v = evalNode(nodes[0], ctx);
    const fallback = () => (nodes[1].t === 'blank' ? 0 : first(evalNode(nodes[1], ctx)));
    if (isArr(v)) return v.map((row) => row.map((x) => (isErr(x) ? fallback() : x)));
    return isErr(v) ? fallback() : v;
  }, { min: 2, max: 2, lazy: true });

  def('IFNA', (nodes, ctx) => {
    const v = evalNode(nodes[0], ctx);
    const isNA = (x) => isErr(x) && x.code === '#N/A';
    const fallback = () => (nodes[1].t === 'blank' ? 0 : first(evalNode(nodes[1], ctx)));
    if (isArr(v)) return v.map((row) => row.map((x) => (isNA(x) ? fallback() : x)));
    return isNA(v) ? fallback() : v;
  }, { min: 2, max: 2, lazy: true });

  // Informasi -----------------------------------------------------------------
  const rawScalar = (v) => (isArr(v) ? v[0][0] : v);
  def('ISNUMBER', (a) => typeof rawScalar(a[0]) === 'number', { min: 1, max: 1, lift: true });
  def('ISTEXT', (a) => typeof rawScalar(a[0]) === 'string', { min: 1, max: 1, lift: true });
  def('ISBLANK', (a) => rawScalar(a[0]) === null, { min: 1, max: 1, lift: true });
  def('ISERROR', (a) => isErr(rawScalar(a[0])), { min: 1, max: 1, lift: true });
  def('ISNA', (a) => { const v = rawScalar(a[0]); return isErr(v) && v.code === '#N/A'; }, { min: 1, max: 1, lift: true });

  def('ROW', (nodes, ctx) => {
    if (!nodes.length || nodes[0].t === 'blank') return ctx.origin ? ctx.origin.r + 1 : 1;
    const n = nodes[0];
    if (n.t === 'ref') return n.r + 1;
    if (n.t === 'range') {
      if (n.r1 === n.r2) return n.r1 + 1;
      const out = [];
      for (let r = n.r1; r <= n.r2; r++) out.push([r + 1]);
      return out;
    }
    throw E('#VALUE!', 'ROW butuh referensi sel.');
  }, { max: 1, lazy: true });
  def('COLUMN', (nodes, ctx) => {
    if (!nodes.length || nodes[0].t === 'blank') return ctx.origin ? ctx.origin.c + 1 : 1;
    const n = nodes[0];
    if (n.t === 'ref') return n.c + 1;
    if (n.t === 'range') {
      if (n.c1 === n.c2) return n.c1 + 1;
      const row = [];
      for (let c = n.c1; c <= n.c2; c++) row.push(c + 1);
      return [row];
    }
    throw E('#VALUE!', 'COLUMN butuh referensi sel.');
  }, { max: 1, lazy: true });
  def('ROWS', (a) => A(a[0]).length, { min: 1, max: 1 });
  def('COLUMNS', (a) => A(a[0])[0].length, { min: 1, max: 1 });

  // Teks ------------------------------------------------------------------------
  def('LEN', (a) => T(a[0]).length, { min: 1, max: 1, lift: true });
  def('LEFT', (a) => {
    const n = a[1] === undefined ? 1 : Math.trunc(N(a[1]));
    if (n < 0) throw E('#VALUE!');
    return T(a[0]).slice(0, n);
  }, { min: 1, max: 2, lift: true });
  def('RIGHT', (a) => {
    const n = a[1] === undefined ? 1 : Math.trunc(N(a[1]));
    if (n < 0) throw E('#VALUE!');
    const s = T(a[0]);
    return n === 0 ? '' : s.slice(-n);
  }, { min: 1, max: 2, lift: true });
  def('MID', (a) => {
    const start = Math.trunc(N(a[1]));
    const n = Math.trunc(N(a[2]));
    if (start < 1 || n < 0) throw E('#VALUE!', 'Posisi awal MID minimal 1.');
    return T(a[0]).substr(start - 1, n);
  }, { min: 3, max: 3, lift: true });
  def('UPPER', (a) => T(a[0]).toUpperCase(), { min: 1, max: 1, lift: true });
  def('LOWER', (a) => T(a[0]).toLowerCase(), { min: 1, max: 1, lift: true });
  def('PROPER', (a) => T(a[0]).toLowerCase().replace(/(^|[^a-zA-ZÀ-ɏ])([a-zà-ɏ])/g, (m, p, c) => p + c.toUpperCase()), { min: 1, max: 1, lift: true });
  def('TRIM', (a) => T(a[0]).replace(/ +/g, ' ').trim(), { min: 1, max: 1, lift: true });
  def('CONCAT', (args) => {
    let s = '';
    for (const a of args) {
      if (a === undefined) continue;
      for (const x of flatten(a)) { if (isErr(x)) throw x; s += toText(x); }
    }
    return s;
  }, { min: 1 });
  def('CONCATENATE', (a) => a.map((x) => (x === undefined ? '' : T(x))).join(''), { min: 1, lift: true });
  def('TEXTJOIN', (args) => {
    const delim = T(args[0]);
    const ignore = B(args[1]);
    const parts = [];
    for (const a of args.slice(2)) {
      if (a === undefined) { if (!ignore) parts.push(''); continue; }
      for (const x of flatten(a)) {
        if (isErr(x)) throw x;
        const s = toText(x);
        if (ignore && s === '') continue;
        parts.push(s);
      }
    }
    return parts.join(delim);
  }, { min: 3 });
  def('SUBSTITUTE', (a) => {
    const text = T(a[0]);
    const oldT = T(a[1]);
    const newT = T(a[2]);
    if (oldT === '') return text;
    if (a[3] === undefined) return text.split(oldT).join(newT);
    const nth = Math.trunc(N(a[3]));
    if (nth < 1) throw E('#VALUE!');
    let idx = -1;
    for (let k = 0; k < nth; k++) {
      idx = text.indexOf(oldT, idx + 1);
      if (idx < 0) return text;
    }
    return text.slice(0, idx) + newT + text.slice(idx + oldT.length);
  }, { min: 3, max: 4, lift: true });
  def('REPLACE', (a) => {
    const text = T(a[0]);
    const start = Math.trunc(N(a[1]));
    const n = Math.trunc(N(a[2]));
    if (start < 1 || n < 0) throw E('#VALUE!');
    return text.slice(0, start - 1) + T(a[3]) + text.slice(start - 1 + n);
  }, { min: 4, max: 4, lift: true });
  def('FIND', (a) => {
    const find = T(a[0]);
    const within = T(a[1]);
    const start = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    if (start < 1 || start > within.length + 1) throw E('#VALUE!');
    const idx = within.indexOf(find, start - 1);
    if (idx < 0) throw E('#VALUE!', `Teks "${find}" tidak ditemukan.`);
    return idx + 1;
  }, { min: 2, max: 3, lift: true });
  def('SEARCH', (a) => {
    const find = T(a[0]);
    const within = T(a[1]);
    const start = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    if (start < 1 || start > within.length + 1) throw E('#VALUE!');
    const re = new RegExp(wildcardRe(find).source.slice(1, -1), 'i');
    const sub = within.slice(start - 1);
    const m = re.exec(sub);
    if (!m) throw E('#VALUE!', `Teks "${find}" tidak ditemukan.`);
    return m.index + start;
  }, { min: 2, max: 3, lift: true });
  def('TEXTBEFORE', (a) => {
    const text = T(a[0]);
    const delim = T(a[1]);
    const inst = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    const parts = text.split(delim);
    if (parts.length <= Math.abs(inst)) throw E('#N/A', 'Pembatas tidak ditemukan.');
    return inst > 0 ? parts.slice(0, inst).join(delim) : parts.slice(0, parts.length + inst).join(delim);
  }, { min: 2, max: 3, lift: [0, 1, 2] });
  def('TEXTAFTER', (a) => {
    const text = T(a[0]);
    const delim = T(a[1]);
    const inst = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    const parts = text.split(delim);
    if (parts.length <= Math.abs(inst)) throw E('#N/A', 'Pembatas tidak ditemukan.');
    return inst > 0 ? parts.slice(inst).join(delim) : parts.slice(parts.length + inst).join(delim);
  }, { min: 2, max: 3, lift: [0, 1, 2] });
  def('REPT', (a) => {
    const n = Math.trunc(N(a[1]));
    if (n < 0) throw E('#VALUE!');
    return T(a[0]).repeat(n);
  }, { min: 2, max: 2, lift: true });
  def('EXACT', (a) => T(a[0]) === T(a[1]), { min: 2, max: 2, lift: true });
  def('TEXT', (a) => {
    const v = V(a[0]);
    const code = T(a[1]);
    if (typeof v === 'string') {
      const n = toNum(v);
      if (isErr(n)) return formatValue(v, code);
      return formatValue(n, code);
    }
    return formatValue(typeof v === 'boolean' ? v : v === null ? 0 : v, code);
  }, { min: 2, max: 2, lift: true });
  def('VALUE', (a) => {
    const v = V(a[0]);
    if (typeof v === 'number') return v;
    const s = toText(v).replace(/,/g, '').trim();
    const n = toNum(s);
    if (isErr(n) || s === '') throw E('#VALUE!', `"${toText(v)}" tidak bisa diubah menjadi angka.`);
    return n;
  }, { min: 1, max: 1, lift: true });

  // Tanggal ------------------------------------------------------------------------
  function serialArg(v) {
    const n = N(v);
    if (n < 0) throw E('#NUM!');
    return Math.floor(n);
  }
  def('DATE', (a) => {
    const s = serialFromYMD(Math.trunc(N(a[0])), Math.trunc(N(a[1])), Math.trunc(N(a[2])));
    if (s < 0) throw E('#NUM!');
    return s;
  }, { min: 3, max: 3, lift: true });
  def('TODAY', () => {
    const d = new Date();
    return serialFromYMD(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }, { max: 0 });
  def('NOW', () => {
    const d = new Date();
    const base = serialFromYMD(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return base + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400;
  }, { max: 0 });
  def('YEAR', (a) => ymdFromSerial(serialArg(a[0])).y, { min: 1, max: 1, lift: true });
  def('MONTH', (a) => ymdFromSerial(serialArg(a[0])).m, { min: 1, max: 1, lift: true });
  def('DAY', (a) => ymdFromSerial(serialArg(a[0])).d, { min: 1, max: 1, lift: true });
  def('WEEKDAY', (a) => {
    const wd = ymdFromSerial(serialArg(a[0])).wd;
    const type = a[1] === undefined ? 1 : Math.trunc(N(a[1]));
    if (type === 1) return wd + 1;
    if (type === 2) return wd === 0 ? 7 : wd;
    if (type === 3) return wd === 0 ? 6 : wd - 1;
    throw E('#NUM!');
  }, { min: 1, max: 2, lift: true });
  def('EOMONTH', (a) => {
    const { y, m } = ymdFromSerial(serialArg(a[0]));
    return serialFromYMD(y, m + Math.trunc(N(a[1])) + 1, 0);
  }, { min: 2, max: 2, lift: true });
  def('EDATE', (a) => {
    const { y, m, d } = ymdFromSerial(serialArg(a[0]));
    const months = Math.trunc(N(a[1]));
    const target = new Date(Date.UTC(y, m - 1 + months, 1));
    const ty = target.getUTCFullYear();
    const tm = target.getUTCMonth() + 1;
    return serialFromYMD(ty, tm, Math.min(d, daysInMonth(ty, tm)));
  }, { min: 2, max: 2, lift: true });
  def('DAYS', (a) => serialArg(a[0]) - serialArg(a[1]), { min: 2, max: 2, lift: true });
  def('DATEDIF', (a) => {
    const s = serialArg(a[0]);
    const e = serialArg(a[1]);
    const unit = T(a[2]).toUpperCase();
    if (s > e) throw E('#NUM!', 'Tanggal awal tidak boleh lebih besar dari tanggal akhir.');
    const A1 = ymdFromSerial(s);
    const B1 = ymdFromSerial(e);
    const months = (B1.y - A1.y) * 12 + (B1.m - A1.m) - (B1.d < A1.d ? 1 : 0);
    switch (unit) {
      case 'D': return e - s;
      case 'M': return months;
      case 'Y': return Math.floor(months / 12);
      case 'YM': return months % 12;
      case 'MD': {
        if (B1.d >= A1.d) return B1.d - A1.d;
        const pm = B1.m === 1 ? 12 : B1.m - 1;
        const py = B1.m === 1 ? B1.y - 1 : B1.y;
        return Math.max(0, daysInMonth(py, pm) - A1.d) + B1.d;
      }
      case 'YD': {
        let start = serialFromYMD(B1.y, A1.m, Math.min(A1.d, daysInMonth(B1.y, A1.m)));
        if (start > e) start = serialFromYMD(B1.y - 1, A1.m, Math.min(A1.d, daysInMonth(B1.y - 1, A1.m)));
        return e - start;
      }
      default: throw E('#NUM!', 'Satuan DATEDIF harus "Y", "M", "D", "YM", "MD", atau "YD".');
    }
  }, { min: 3, max: 3, lift: true });

  function holidaySet(v) {
    const set = new Set();
    if (v === undefined) return set;
    for (const x of flatten(A(v))) if (typeof x === 'number') set.add(Math.floor(x));
    return set;
  }
  const isWeekend = (serial) => { const wd = ymdFromSerial(serial).wd; return wd === 0 || wd === 6; };

  def('NETWORKDAYS', (a) => {
    let s = serialArg(a[0]);
    let e = serialArg(a[1]);
    const hol = holidaySet(a[2]);
    let sign = 1;
    if (s > e) { [s, e] = [e, s]; sign = -1; }
    let n = 0;
    for (let d = s; d <= e; d++) if (!isWeekend(d) && !hol.has(d)) n++;
    return n * sign;
  }, { min: 2, max: 3, lift: [0, 1] });
  def('WORKDAY', (a) => {
    let d = serialArg(a[0]);
    let left = Math.trunc(N(a[1]));
    const hol = holidaySet(a[2]);
    const step = left >= 0 ? 1 : -1;
    left = Math.abs(left);
    while (left > 0) {
      d += step;
      if (!isWeekend(d) && !hol.has(d)) left--;
    }
    return d;
  }, { min: 2, max: 3, lift: [0, 1] });

  // Pencarian -------------------------------------------------------------------
  def('VLOOKUP', (a) => {
    const lookup = V(a[0]);
    const table = A(a[1]);
    const col = Math.trunc(N(a[2]));
    const approx = a[3] === undefined ? true : B(a[3]);
    if (col < 1) throw E('#VALUE!', 'Nomor kolom VLOOKUP minimal 1.');
    if (col > table[0].length) throw E('#REF!', 'Nomor kolom melebihi lebar tabel.');
    const keys = table.map((r) => r[0]);
    const i = approx ? approxAscending(keys, lookup) : findIndex(keys, lookup, 0, true, false);
    if (i < 0) throw E('#N/A', 'Nilai yang dicari tidak ada di kolom pertama tabel.');
    return table[i][col - 1];
  }, { min: 3, max: 4, lift: [0] });

  def('HLOOKUP', (a) => {
    const lookup = V(a[0]);
    const table = A(a[1]);
    const row = Math.trunc(N(a[2]));
    const approx = a[3] === undefined ? true : B(a[3]);
    if (row < 1) throw E('#VALUE!');
    if (row > table.length) throw E('#REF!', 'Nomor baris melebihi tinggi tabel.');
    const keys = table[0];
    const i = approx ? approxAscending(keys, lookup) : findIndex(keys, lookup, 0, true, false);
    if (i < 0) throw E('#N/A', 'Nilai yang dicari tidak ada di baris pertama tabel.');
    return table[row - 1][i];
  }, { min: 3, max: 4, lift: [0] });

  def('MATCH', (a) => {
    const lookup = V(a[0]);
    const { list } = vectorOf(a[1]);
    const type = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    let i;
    if (type === 0) i = findIndex(list, lookup, 0, true, false);
    else if (type > 0) i = approxAscending(list, lookup);
    else {
      i = -1;
      for (let k = 0; k < list.length; k++) {
        const v = list[k];
        if (v === null || typeRank(v) !== typeRank(lookup)) continue;
        if (compareValues(v, lookup) >= 0) i = k;
        else break;
      }
    }
    if (i < 0) throw E('#N/A', 'Nilai tidak ditemukan.');
    return i + 1;
  }, { min: 2, max: 3, lift: [0] });

  def('XMATCH', (a) => {
    const lookup = V(a[0]);
    const { list } = vectorOf(a[1]);
    const mode = a[2] === undefined ? 0 : Math.trunc(N(a[2]));
    const search = a[3] === undefined ? 1 : Math.trunc(N(a[3]));
    const i = findIndex(list, lookup, mode === 2 ? 0 : mode, mode === 2, search < 0);
    if (i < 0) throw E('#N/A', 'Nilai tidak ditemukan.');
    return i + 1;
  }, { min: 2, max: 4, lift: [0] });

  def('INDEX', (a) => {
    const arr = A(a[0]);
    let row = a[1] === undefined ? 0 : Math.trunc(N(a[1]));
    let col = a[2] === undefined ? null : Math.trunc(N(a[2]));
    if (col === null) {
      if (arr.length === 1 && arr[0].length > 1) { col = row; row = 1; }
      else col = arr[0].length === 1 ? 1 : 0;
    }
    if (row < 0 || col < 0 || row > arr.length || col > arr[0].length) throw E('#REF!', 'Posisi INDEX di luar range.');
    if (row === 0 && col === 0) return arr;
    if (row === 0) return arr.map((r) => [r[col - 1]]);
    if (col === 0) return [arr[row - 1].slice()];
    return arr[row - 1][col - 1];
  }, { min: 2, max: 3, lift: [1, 2] });

  def('XLOOKUP', (a) => {
    const lookup = V(a[0]);
    const { list, vertical } = vectorOf(a[1]);
    const ret = A(a[2]);
    const mode = a[4] === undefined ? 0 : Math.trunc(N(a[4]));
    const search = a[5] === undefined ? 1 : Math.trunc(N(a[5]));
    if (vertical ? ret.length !== list.length : ret[0].length !== list.length) {
      throw E('#VALUE!', 'Range pencarian dan range hasil harus sama panjang.');
    }
    const i = findIndex(list, lookup, mode === 2 ? 0 : mode, mode === 2, search < 0);
    if (i < 0) {
      if (a[3] !== undefined) return first(a[3]);
      throw E('#N/A', 'Nilai tidak ditemukan.');
    }
    if (vertical) return ret[0].length === 1 ? ret[i][0] : [ret[i].slice()];
    return ret.length === 1 ? ret[0][i] : ret.map((r) => [r[i]]);
  }, { min: 3, max: 6, lift: [0] });

  def('CHOOSE', (a) => {
    const k = Math.trunc(N(a[0]));
    if (k < 1 || k >= a.length) throw E('#VALUE!');
    return a[k] === undefined ? 0 : a[k];
  }, { min: 2 });

  // Array dinamis --------------------------------------------------------------------
  def('FILTER', (a) => {
    const arr = A(a[0]);
    const inc = A(a[1]);
    const h = arr.length;
    const w = arr[0].length;
    const flags = (list) => list.map((x) => {
      if (isErr(x)) throw x;
      const b = toBool(x);
      if (isErr(b)) throw b;
      return b;
    });
    let out;
    if (inc[0].length === 1 && inc.length === h) {
      const f = flags(inc.map((r) => r[0]));
      out = arr.filter((_, i) => f[i]);
    } else if (inc.length === 1 && inc[0].length === w) {
      const f = flags(inc[0]);
      out = arr.map((r) => r.filter((_, j) => f[j]));
      if (!out[0].length) out = [];
    } else {
      throw E('#VALUE!', 'Ukuran kondisi FILTER harus sama dengan jumlah baris (atau kolom) data.');
    }
    if (!out.length) {
      if (a[2] !== undefined) return first(a[2]);
      throw E('#CALC!', 'FILTER tidak menemukan data. Isi argumen ketiga untuk pesan saat kosong.');
    }
    return out;
  }, { min: 2, max: 3 });

  function sortRows(rows, keyFns) {
    return rows
      .map((r, i) => ({ r, i }))
      .sort((x, y) => {
        for (const { key, order } of keyFns) {
          const c = compareValues(key(x), key(y));
          if (c !== 0) return c * order;
        }
        return x.i - y.i;
      })
      .map((o) => o.r);
  }
  const transpose = (m) => m[0].map((_, j) => m.map((r) => r[j]));

  def('SORT', (a) => {
    let arr = A(a[0]).map((r) => r.slice());
    const idx = a[1] === undefined ? 1 : Math.trunc(N(a[1]));
    const order = a[2] === undefined ? 1 : Math.trunc(N(a[2]));
    const byCol = a[3] === undefined ? false : B(a[3]);
    if (order !== 1 && order !== -1) throw E('#VALUE!', 'Urutan SORT harus 1 (naik) atau -1 (turun).');
    if (byCol) arr = transpose(arr);
    if (idx < 1 || idx > arr[0].length) throw E('#VALUE!', 'Indeks kolom SORT di luar range.');
    let out = sortRows(arr, [{ key: (o) => o.r[idx - 1], order }]);
    if (byCol) out = transpose(out);
    return out;
  }, { min: 1, max: 4 });

  def('SORTBY', (a) => {
    const arr = A(a[0]);
    const keys = [];
    for (let k = 1; k < a.length; k += 2) {
      const by = A(a[k]);
      if (by.length !== arr.length) throw E('#VALUE!', 'Array pengurut harus sama tinggi dengan data.');
      const order = a[k + 1] === undefined ? 1 : Math.trunc(N(a[k + 1]));
      keys.push({ key: (o) => by[o.i][0], order });
    }
    return sortRows(arr, keys);
  }, { min: 2 });

  def('UNIQUE', (a) => {
    let arr = A(a[0]);
    const byCol = a[1] === undefined ? false : B(a[1]);
    const once = a[2] === undefined ? false : B(a[2]);
    if (byCol) arr = transpose(arr);
    const keyOf = (row) => row.map((v) => typeRank(v) + ':' + (typeof v === 'string' ? v.toLowerCase() : String(v))).join('\u0001');
    const counts = new Map();
    for (const row of arr) counts.set(keyOf(row), (counts.get(keyOf(row)) || 0) + 1);
    const seen = new Set();
    let out = [];
    for (const row of arr) {
      const k = keyOf(row);
      if (seen.has(k)) continue;
      seen.add(k);
      if (once && counts.get(k) > 1) continue;
      out.push(row.slice());
    }
    if (!out.length) throw E('#CALC!');
    if (byCol) out = transpose(out);
    return out;
  }, { min: 1, max: 3 });

  def('SEQUENCE', (a) => {
    const rows = Math.trunc(N(a[0]));
    const cols = a[1] === undefined ? 1 : Math.trunc(N(a[1]));
    const start = a[2] === undefined ? 1 : N(a[2]);
    const step = a[3] === undefined ? 1 : N(a[3]);
    if (rows < 1 || cols < 1) throw E('#CALC!');
    if (rows * cols > 10000) throw E('#NUM!', 'SEQUENCE terlalu besar untuk lembar latihan ini.');
    const out = [];
    for (let i = 0; i < rows; i++) {
      const row = [];
      for (let j = 0; j < cols; j++) row.push(start + (i * cols + j) * step);
      out.push(row);
    }
    return out;
  }, { min: 1, max: 4 });

  def('TRANSPOSE', (a) => transpose(A(a[0])), { min: 1, max: 1 });

  // Membentuk array ----------------------------------------------------------------
  function pickIdx(n, k, label) {
    if (k === 0 || Math.abs(k) > n) throw E('#VALUE!', `${label} ${k} di luar range (1 sampai ${n}).`);
    return k > 0 ? k - 1 : n + k;
  }
  def('TAKE', (a) => {
    let arr = A(a[0]);
    const r = a[1] === undefined ? null : Math.trunc(N(a[1]));
    const c = a[2] === undefined ? null : Math.trunc(N(a[2]));
    if (r === 0 || c === 0) throw E('#CALC!', 'Jumlah baris/kolom TAKE tidak boleh 0.');
    if (r !== null) arr = r > 0 ? arr.slice(0, r) : arr.slice(Math.max(0, arr.length + r));
    if (c !== null) arr = arr.map((row) => (c > 0 ? row.slice(0, c) : row.slice(Math.max(0, row.length + c))));
    return arr;
  }, { min: 2, max: 3 });
  def('DROP', (a) => {
    let arr = A(a[0]);
    const r = a[1] === undefined ? 0 : Math.trunc(N(a[1]));
    const c = a[2] === undefined ? 0 : Math.trunc(N(a[2]));
    if (r) arr = r > 0 ? arr.slice(r) : arr.slice(0, Math.max(0, arr.length + r));
    if (c) arr = arr.map((row) => (c > 0 ? row.slice(c) : row.slice(0, Math.max(0, row.length + c))));
    if (!arr.length || !arr[0].length) throw E('#CALC!', 'DROP membuang semua data.');
    return arr;
  }, { min: 2, max: 3 });
  def('CHOOSECOLS', (a) => {
    const arr = A(a[0]);
    const ks = a.slice(1).flatMap((v) => flatten(A(v)).map((x) => Math.trunc(N(x))));
    return arr.map((row) => ks.map((k) => row[pickIdx(row.length, k, 'Kolom')]));
  }, { min: 2 });
  def('CHOOSEROWS', (a) => {
    const arr = A(a[0]);
    const ks = a.slice(1).flatMap((v) => flatten(A(v)).map((x) => Math.trunc(N(x))));
    return ks.map((k) => arr[pickIdx(arr.length, k, 'Baris')].slice());
  }, { min: 2 });
  def('VSTACK', (a) => {
    const parts = a.map(A);
    const w = Math.max(...parts.map((p) => p[0].length));
    return parts.flatMap((p) => p.map((row) => row.concat(Array(w - row.length).fill(E('#N/A')))));
  }, { min: 1 });
  def('HSTACK', (a) => {
    const parts = a.map(A);
    const h = Math.max(...parts.map((p) => p.length));
    const out = [];
    for (let i = 0; i < h; i++) out.push(parts.flatMap((p) => (p[i] ? p[i] : Array(p[0].length).fill(E('#N/A'))).slice()));
    return out;
  }, { min: 1 });

  // LET ------------------------------------------------------------------------------
  def('LET', (nodes, ctx) => {
    if (nodes.length < 3 || nodes.length % 2 === 0) throw E('#VALUE!', 'LET butuh pasangan nama-nilai lalu satu perhitungan akhir.');
    const scope = new Map(ctx.scope || []);
    const inner = Object.assign({}, ctx, { scope });
    for (let i = 0; i < nodes.length - 1; i += 2) {
      const nameNode = nodes[i];
      if (nameNode.t !== 'name') throw E('#NAME?', 'Nama di LET harus berupa kata, misalnya total atau harga (bukan alamat sel).');
      scope.set(nameNode.name, evalNode(nodes[i + 1], inner));
    }
    return evalNode(nodes[nodes.length - 1], inner);
  }, { min: 3, lazy: true });

  /* ------------------------------------------------------------------ */
  /* Utilitas AST dan rumus                                              */
  /* ------------------------------------------------------------------ */

  function walk(ast, visit) {
    if (!ast || typeof ast !== 'object') return;
    visit(ast);
    if (ast.a) walk(ast.a, visit);
    if (ast.b) walk(ast.b, visit);
    if (ast.args) ast.args.forEach((x) => walk(x, visit));
  }

  function functionsUsed(ast) {
    const set = new Set();
    walk(ast, (n) => { if (n.t === 'fn') set.add(n.name); });
    return set;
  }

  function hasReference(ast) {
    let found = false;
    walk(ast, (n) => { if (n.t === 'ref' || n.t === 'range' || n.t === 'colrange') found = true; });
    return found;
  }

  const REF_RE = /(^|[^A-Za-z0-9_$.])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g;

  function mapOutsideStrings(src, fn) {
    let out = '';
    let i = 0;
    while (i < src.length) {
      if (src[i] === '"') {
        let j = i + 1;
        while (j < src.length) {
          if (src[j] === '"') {
            if (src[j + 1] === '"') { j += 2; continue; }
            break;
          }
          j++;
        }
        out += src.slice(i, j + 1);
        i = j + 1;
        continue;
      }
      let j = src.indexOf('"', i);
      if (j < 0) j = src.length;
      out += fn(src.slice(i, j));
      i = j;
    }
    return out;
  }

  /** Menggeser referensi relatif seperti saat rumus disalin (copy-paste/fill). */
  function shiftFormula(src, dr, dc) {
    return mapOutsideStrings(src, (seg) => seg.replace(REF_RE, (m, pre, d1, col, d2, row) => {
      let c = colToIndex(col);
      let r = parseInt(row, 10) - 1;
      if (!d1) c += dc;
      if (!d2) r += dr;
      if (c < 0 || r < 0) return pre + '#REF!';
      return pre + d1 + indexToCol(c) + d2 + (r + 1);
    }));
  }

  /** Merapikan rumus: nama fungsi & alamat sel jadi huruf besar, seperti Excel. */
  function normalizeFormula(src) {
    return mapOutsideStrings(src, (seg) => seg
      .replace(/([A-Za-z_][A-Za-z0-9_.]*)(\s*\()/g, (m, name, paren) => name.toUpperCase() + paren)
      .replace(REF_RE, (m, pre, d1, col, d2, row) => pre + d1 + col.toUpperCase() + d2 + row));
  }

  /**
   * F4 seperti Excel: mengubah referensi di posisi kursor (atau di dalam teks
   * yang diblok) berurutan A1 → $A$1 → A$1 → $A1 → A1. Range A1:B2 diubah
   * kedua ujungnya sekaligus. Hasil null bila tidak ada referensi di sana.
   */
  function toggleAbsolute(src, selStart, selEnd) {
    if (selEnd == null) selEnd = selStart;
    const inString = new Array(src.length).fill(false);
    let quoted = false;
    for (let i = 0; i < src.length; i++) {
      if (src[i] === '"') { inString[i] = true; quoted = !quoted; continue; }
      inString[i] = quoted;
    }
    const refs = [];
    const re = new RegExp(REF_RE.source, 'g');
    let m;
    while ((m = re.exec(src))) {
      const start = m.index + m[1].length;
      if (inString[start]) continue;
      refs.push({ start, end: m.index + m[0].length, col: m[3], row: m[5], d1: m[2], d2: m[4] });
    }
    // Gabungkan A1:B2 menjadi satu kelompok.
    const groups = [];
    refs.forEach((ref) => {
      const last = groups[groups.length - 1];
      if (last && last.parts.length === 1 && src[last.end] === ':' && ref.start === last.end + 1) {
        last.parts.push(ref);
        last.end = ref.end;
      } else {
        groups.push({ start: ref.start, end: ref.end, parts: [ref] });
      }
    });
    const hit = selStart === selEnd
      ? groups.filter((g) => selStart >= g.start && selStart <= g.end).slice(-1)
      : groups.filter((g) => g.end > selStart && g.start < selEnd);
    if (!hit.length) return null;
    const first = hit[0].parts[0];
    const state = (first.d1 ? 2 : 0) + (first.d2 ? 1 : 0); // 0 A1, 3 $A$1, 1 A$1, 2 $A1
    const next = { 0: 3, 3: 1, 1: 2, 2: 0 }[state];
    const d1 = next & 2 ? '$' : '';
    const d2 = next & 1 ? '$' : '';
    let out = '';
    let pos = 0;
    let shift = 0;
    let caret = selStart;
    hit.forEach((g) => {
      g.parts.forEach((ref) => {
        const text = d1 + ref.col.toUpperCase() + d2 + ref.row;
        out += src.slice(pos, ref.start) + text;
        shift += text.length - (ref.end - ref.start);
        pos = ref.end;
      });
      caret = g.end + shift;
    });
    out += src.slice(pos);
    if (selStart === selEnd) return { value: out, start: caret, end: caret };
    return { value: out, start: Math.min(selStart, hit[0].start), end: caret };
  }

  const DATE_FUNCS = new Set(['DATE', 'TODAY', 'EOMONTH', 'EDATE', 'WORKDAY']);

  Object.assign(XL, {
    XLError,
    FormulaSyntaxError,
    isErr,
    isArr,
    colToIndex,
    indexToCol,
    parseAddress,
    toAddress,
    tokenize,
    parse,
    evaluate,
    compareValues,
    toText,
    toNum,
    formatGeneral,
    formatValue,
    isDateCode,
    dateSerial,
    serialFromYMD,
    ymdFromSerial,
    shiftFormula,
    toggleAbsolute,
    normalizeFormula,
    functionsUsed,
    hasReference,
    DATE_FUNCS,
    FUNCTIONS: FN,
  });
})(typeof window !== 'undefined' ? window : globalThis);
