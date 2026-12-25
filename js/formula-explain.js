/*
 * Bedah rumus: membaca rumus Excel apa pun lalu menjelaskannya dengan bahasa sehari-hari.
 * Parser-nya terpisah dari js/formula.js karena rumus dari luar memakai hal yang tidak dipakai
 * lembar latihan: $ pada alamat, nama sheet, kolom tabel, pemisah titik koma, dan desimal koma.
 *
 *   XL.explainFormula(teks) → {
 *     ok, src, error: { msg, at } | null,
 *     summary,                 kalimat inti
 *     steps: [{ n, name, a, b, segs, text, args: [{ label, segs, note }] }],   a dan b letaknya di src
 *     notes: [{ kind: 'salah'|'awas'|'info', text, fix }],   fix: rumus yang sudah dibetulkan, kalau ada
 *     fns: [nama fungsi], pretty: segs, comma, semicolon   (rumus versi koma dan titik koma)
 *   }
 * Di dalam teks penjelasan, bagian rumus diapit `tanda ini`.
 */
(function (global) {
  'use strict';

  const XL = global.XL || (global.XL = {});

  class Oops extends Error {
    constructor(msg, at) { super(msg); this.at = at; }
  }

  /* ---------- Teks menjadi token ---------- */

  const SHEET = "(?:'(?:[^']|'')+'!|(?:\\[[^\\]]+\\])?[A-Za-z_\\u00C0-\\uFFFF][\\w.\\u00C0-\\uFFFF]*!)?";
  const RE = {
    ws: /\s+/y,
    str: /"(?:[^"]|"")*"/y,
    err: /#(?:N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!|SPILL!|CALC!)/iy,
    ref: new RegExp(`${SHEET}(?:\\$?[A-Za-z]{1,3}\\$?\\d{1,7}(?:\\s*:\\s*\\$?[A-Za-z]{1,3}\\$?\\d{1,7})?#?|\\$?[A-Za-z]{1,3}:\\$?[A-Za-z]{1,3}|\\$?\\d{1,7}:\\$?\\d{1,7})(?![\\w.(\\[!])`, 'y'),
    struct: /(?:[A-Za-z_\u00C0-\uFFFF][\w.\u00C0-\uFFFF]*)?\[(?:[^[\]]|\[[^[\]]*\])*\]/y,
    name: /[A-Za-z_\\\u00C0-\uFFFF][\w.\u00C0-\uFFFF]*/y,
    op: /<=|>=|<>|[=<>&+\-*/^%(),;{}@]/y,
  };

  /** Merapikan hal yang sering ikut tersalin: kutip melengkung, spasi khusus, dan awalan versi. */
  const clean = (raw) => String(raw).replace(/[“”„]/g, '"').replace(/[\u00A0\u200B\uFEFF]/g, ' ').replace(/[–−]/g, '-').replace(/_xl(?:fn|ws)\.(?:_xlws\.)?/gi, '')
    .trim().replace(/^\{\s*=([\s\S]*)\}$/, '=$1').replace(/^[=+]\s*/, '').trimEnd();

  /** Titik koma di luar kutip dan kurung kurawal berarti Excel dengan pengaturan Indonesia. */
  const usesSemicolon = (src) => src.replace(/"(?:[^"]|"")*"/g, '').replace(/\{[^}]*\}/g, '').includes(';');

  function tokenize(src) {
    const semi = usesSemicolon(src);
    const out = [];
    let i = 0;
    let depth = 0;
    let brace = 0;
    const read = (re) => { re.lastIndex = i; const m = re.exec(src); return m && m[0]; };
    const push = (t, s, extra) => { out.push(Object.assign({ t, s, a: i, b: i + s.length }, extra)); i += s.length; };
    while (i < src.length) {
      let s = read(RE.ws);
      if (s) { i += s.length; continue; }
      if (src[i] === '"') {
        s = read(RE.str);
        if (!s) throw new Oops('Teks ini belum ditutup. Tambahkan tanda kutip " di akhirnya.', i);
        push('str', s, { v: s.slice(1, -1).replace(/""/g, '"') });
      } else if ((s = read(RE.err))) push('err', s.toUpperCase());
      else if ((s = read(RE.ref))) push('ref', s);
      else if (/[\d.]/.test(src[i])) {
        // Koma di antara angka adalah desimal bila pemisahnya titik koma, atau bila di luar kurung.
        const re = semi || !depth ? /\d*(?:[.,]\d+)?(?:E[+-]?\d+)?/iy : /\d*(?:\.\d+)?(?:E[+-]?\d+)?/iy;
        s = read(re);
        if (!s) throw new Oops(`Tanda ${src[i]} ini tidak pada tempatnya.`, i);
        push('num', s, { v: Number(s.replace(',', '.')) });
      } else if ((s = read(RE.struct))) push('struct', s);
      else if ((s = read(RE.name))) {
        const call = /^\s*\(/.test(src.slice(i + s.length));
        push(call ? 'fn' : /^(true|false)$/i.test(s) ? 'bool' : 'name', s);
      } else if ((s = read(RE.op))) {
        if (s === '(') depth++;
        if (s === ')') depth--;
        if (s === '{') brace++;
        if (s === '}') brace--;
        push(s === ',' || s === ';' ? 'sep' : 'op', s, { brace: brace > 0 });
      } else throw new Oops(`Tanda ${src[i]} tidak dikenal di rumus.`, i);
    }
    return out;
  }

  /* ---------- Token menjadi pohon ---------- */

  const LEVELS = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['*', '/'], ['^']];
  const COMPARE = LEVELS[0];

  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    const is = (s) => toks[p] && (toks[p].t === 'op' || toks[p].t === 'sep') && toks[p].s === s;
    const node = (t, a, b, extra) => Object.assign({ t, a, b }, extra);

    function binary(level) {
      if (level === LEVELS.length) return unary();
      let left = binary(level + 1);
      while (peek() && peek().t === 'op' && LEVELS[level].includes(peek().s)) {
        const op = toks[p++].s;
        const right = binary(level + 1);
        left = node('bin', left.a, right.b, { op, l: left, r: right });
      }
      return left;
    }
    function unary() {
      const k = peek();
      if (k && k.t === 'op' && (k.s === '-' || k.s === '+' || k.s === '@')) {
        p++;
        const x = unary();
        return k.s === '-' ? node('neg', k.a, x.b, { x }) : Object.assign({}, x, { a: k.a });
      }
      let x = primary();
      while (is('%')) x = node('pct', x.a, toks[p++].b, { x });
      return x;
    }
    function primary() {
      const k = toks[p++];
      if (!k) {
        const last = toks[toks.length - 1];
        throw new Oops(last ? `Rumus ini berhenti setelah ${last.s}. Masih ada bagian yang kurang.` : 'Rumusnya masih kosong.', src.length);
      }
      if (['num', 'str', 'ref', 'struct', 'name', 'bool', 'err'].includes(k.t)) return node(k.t, k.a, k.b, { v: k.v, s: k.s });
      if (k.t === 'fn') return call(k);
      if (k.s === '(') {
        const x = binary(0);
        const items = [x];
        while (peek() && peek().t === 'sep') { p++; items.push(binary(0)); }
        if (!is(')')) throw missing(k.a, 'Kurung buka ini belum punya kurung tutup.');
        const b = toks[p++].b;
        return items.length > 1 ? node('union', k.a, b, { items }) : node('par', k.a, b, { x });
      }
      if (k.s === '{') {
        while (peek() && !is('}')) p++;
        if (!peek()) throw new Oops('Kurung kurawal ini belum ditutup dengan }.', k.a);
        return node('arr', k.a, toks[p++].b);
      }
      if (k.s === ')') throw new Oops(p > 1 && toks[p - 2].t === 'sep' ? 'Ada pemisah berlebih sebelum kurung tutup ini.' : 'Kurung tutup ini tidak punya pasangan, atau ada bagian yang kurang sebelumnya.', k.a);
      if (k.t === 'sep') throw new Oops(`Pemisah ${k.s} ini tidak didahului apa pun.`, k.a);
      throw new Oops(p > 1 ? `Setelah ${toks[p - 2].s} tidak bisa langsung ${k.s}.` : `Rumus tidak bisa dimulai dengan ${k.s}.`, k.a);
    }
    /** Kurung yang belum ditutup, atau dua bagian yang menempel tanpa pemisah. */
    function missing(at, msg) {
      const k = peek();
      return k && k.s !== ')' ? new Oops(`Sebelum ${k.s} ini harus ada pemisah atau operator, misalnya koma atau +.`, k.a) : new Oops(msg, at);
    }
    function call(k) {
      p++; // kurung buka
      const args = [];
      const name = k.s.toUpperCase();
      if (is(')')) return node('fn', k.a, toks[p++].b, { name, args });
      for (;;) {
        const here = peek();
        // Argumen yang dikosongkan, misalnya INDEX(A1:C9, , 2).
        if (here && (here.t === 'sep' || here.s === ')')) args.push(node('blank', here.a, here.a));
        else args.push(binary(0));
        if (peek() && peek().t === 'sep') { p++; continue; }
        if (is(')')) return node('fn', k.a, toks[p++].b, { name, args });
        throw missing(k.a, `Kurung fungsi ${name} belum ditutup.`);
      }
    }

    const root = binary(0);
    const k = peek();
    if (k) throw new Oops(k.s === ')' ? 'Kurung tutup ini tidak punya pasangan.' : `Sebelum ${k.s} ini harus ada operator, misalnya + atau &.`, k.a);
    return { root, toks };
  }

  /* ---------- Alat bantu pohon ---------- */

  const bare = (n) => (n && n.t === 'par' ? bare(n.x) : n);
  const kids = (n) => (n.t === 'fn' ? n.args : n.t === 'bin' ? [n.l, n.r] : n.t === 'union' ? n.items : n.x ? [n.x] : []);
  const walk = (n, f, parent) => { f(n, parent); kids(n).forEach((k) => walk(k, f, n)); };
  const isFn = (n, ...names) => !!n && n.t === 'fn' && (!names.length || names.includes(n.name));
  const isCompare = (n) => !!n && n.t === 'bin' && COMPARE.includes(n.op);
  const isRange = (n) => !!n && ((n.t === 'ref' && n.s.includes(':')) || n.t === 'struct');
  const flat = (n, op) => { const x = bare(n); return x.t === 'bin' && x.op === op ? [...flat(x.l, op), ...flat(x.r, op)] : [n]; };
  const numOf = (n) => { const x = bare(n); return !x ? null : x.t === 'num' ? x.v : x.t === 'neg' && x.x.t === 'num' ? -x.x.v : null; };
  /** TRUE untuk TRUE dan 1, FALSE untuk FALSE, 0, dan argumen kosong. */
  const flag = (n) => { const x = bare(n); if (!x) return null; if (x.t === 'bool') return x.s.toUpperCase() === 'TRUE'; if (x.t === 'blank') return false; return x.t === 'num' ? x.v !== 0 : null; };
  const fmt = (v) => (Math.abs(v) >= 1e4 ? v.toLocaleString('id-ID', { maximumFractionDigits: 10 }) : String(v).replace('.', ','));
  const and = (list, word = 'dan') => (list.length < 2 ? list.join('') : list.length === 2 ? `${list[0]} ${word} ${list[1]}` : `${list.slice(0, -1).join(', ')}, ${word} ${list[list.length - 1]}`);

  /* ---------- Kalimat ---------- */

  const OPS = { '+': 'ditambah', '-': 'dikurangi', '*': 'dikali', '/': 'dibagi', '^': 'pangkat', '=': 'sama dengan', '<>': 'tidak sama dengan', '<': 'kurang dari', '>': 'lebih dari', '<=': 'kurang dari atau sama dengan', '>=': 'lebih dari atau sama dengan' };
  const BULAT = { '-1': 'puluhan', '-2': 'ratusan', '-3': 'ribuan', '-4': 'puluh ribuan', '-5': 'ratus ribuan', '-6': 'jutaan' };
  const DATEDIF = { Y: 'dalam tahun penuh', M: 'dalam bulan penuh', D: 'dalam hari', YM: 'berupa sisa bulan setelah tahunnya dibuang', MD: 'berupa sisa hari setelah bulannya dibuang', YD: 'berupa sisa hari setelah tahunnya dibuang' };
  const SUBTOTAL = { 1: 'rata-rata', 2: 'banyaknya angka di', 3: 'banyaknya sel terisi di', 4: 'nilai terbesar', 5: 'nilai terkecil', 9: 'jumlah' };
  const NOUN = { SUM: 'jumlah', AVERAGE: 'rata-rata', MAX: 'nilai terbesar', MIN: 'nilai terkecil', MEDIAN: 'nilai tengah', COUNT: 'banyaknya angka di', COUNTA: 'banyaknya sel terisi di' };
  /** Kata benda yang bisa berdiri sendiri setelah kata kerjanya dibuang, misalnya "menghitung banyaknya …". */
  const LEPAS = /^(?:menghitung|mengambil|mencari(?= (?:nilai|sisa|peringkat|posisi|tanggal|nomor|akar|median))) /;
  const DALAM_SYARAT = ['AND', 'OR', 'NOT', 'ISNUMBER', 'ISBLANK', 'ISTEXT', 'ISERROR', 'ISNA'];

  /**
   * Penyusun kalimat. mode 'langkah' menyebut fungsi di dalam sebagai "hasil langkah n",
   * mode 'inti' menguraikannya satu tingkat supaya jadi satu kalimat ringkas.
   */
  function speaker(src, mode, depth = 0) {
    const code = (n) => '`' + src.slice(n.a, n.b).replace(/`/g, '´') + '`';
    const inner = () => speaker(src, mode, depth + 1);

    function say(node) {
      const n = bare(node);
      if (!n || n.t === 'blank') return 'kosong';
      switch (n.t) {
        case 'num': return fmt(n.v);
        case 'str': return n.v === '' ? 'teks kosong' : n.v === ' ' ? 'satu spasi' : `“${n.v.replace(/`/g, '´')}”`;
        case 'pct': return n.x.t === 'num' ? `${fmt(n.x.v)}%` : `${say(n.x)} persen`;
        case 'neg': return n.x.t === 'num' ? fmt(-n.x.v) : `minus ${say(n.x)}`;
        case 'fn': {
          if (n.name === 'NA') return 'error #N/A';
          if (mode === 'langkah') return n.step ? `hasil langkah ${n.step}` : verb(n);
          if (n.name === 'TODAY') return 'tanggal hari ini';
          if (n.name === 'NOW') return 'tanggal dan jam sekarang';
          if (NOUN[n.name]) return `${NOUN[n.name]} ${semua(n.args)}`;
          if (['MATCH', 'XMATCH'].includes(n.name) && n.args[1]) return `urutan ${say(n.args[0])} di ${say(n.args[1])}`;
          if (depth > 0 || ['IF', 'IFS', 'SWITCH', 'LET', 'IFERROR', 'IFNA', 'LAMBDA'].includes(n.name)) return `hasil ${n.name}`;
          const v = inner().verb(n);
          return LEPAS.test(v) ? v.replace(LEPAS, '') : `hasil ${v}`;
        }
        case 'bin': {
          if (n.op === '&') return `gabungan ${and(flat(n, '&').map(say))}`;
          const side = (x) => (bare(x).t === 'bin' && (x.t === 'par' || bare(x).op !== n.op) ? `(${say(x)})` : say(x));
          return `${side(n.l)} ${OPS[n.op]} ${side(n.r)}`;
        }
        case 'union': return and(n.items.map(say));
        default: return code(n);
      }
    }

    /** "minimal 85" lebih enak dibaca daripada "lebih dari atau sama dengan 85", tapi hanya untuk angka. */
    const banding = (op, r) => (numOf(r) !== null && { '>=': 'minimal', '<=': 'maksimal' }[op]) || OPS[op];
    const semua = (g) => and(g.filter((x) => x.t !== 'blank').map(say));

    /** Syarat di IF, IFS, FILTER: "`B2` lebih dari 75". */
    function cond(node, not) {
      const n = bare(node);
      const no = not ? 'tidak ' : '';
      if (isCompare(n)) {
        const l = say(n.l);
        const r = bare(n.r);
        const op = not ? { '=': '<>', '<>': '=', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }[n.op] : n.op;
        if (r.t === 'str' && r.v === '' && (op === '=' || op === '<>')) return `${l} ${op === '=' ? 'kosong' : 'tidak kosong'}`;
        if (r.t === 'str' && op === '=') return `${l} berisi ${say(r)}`;
        if (r.t === 'str' && op === '<>') return `${l} bukan ${say(r)}`;
        return `${l} ${banding(op, r)} ${say(r)}`;
      }
      if (n.t === 'bin' && n.op === '*' && !not) return flat(n, '*').map((x) => cond(x)).join(' dan ');
      if (n.t === 'bin' && n.op === '+' && !not) return flat(n, '+').map((x) => cond(x)).join(' atau ');
      if (isFn(n, 'AND')) return n.args.map((x) => cond(x, not)).join(not ? ' atau ' : ' dan ');
      if (isFn(n, 'OR')) return n.args.map((x) => cond(x, not)).join(not ? ' dan ' : ' atau ');
      if (isFn(n, 'NOT') && n.args[0]) return cond(n.args[0], !not);
      if (isFn(n, 'ISNUMBER') && isFn(bare(n.args[0]), 'SEARCH', 'FIND')) { const f = bare(n.args[0]); return `${say(f.args[1])} ${no}mengandung ${say(f.args[0])}`; }
      if (isFn(n, 'ISNUMBER')) return `${say(n.args[0])} ${no}berupa angka`;
      if (isFn(n, 'ISTEXT')) return `${say(n.args[0])} ${no}berupa teks`;
      if (isFn(n, 'ISBLANK')) return `${say(n.args[0])} ${no}kosong`;
      if (isFn(n, 'ISERROR')) return `${say(n.args[0])} ${no}error`;
      if (isFn(n, 'ISNA')) return `${say(n.args[0])} ${not ? 'ketemu' : 'tidak ketemu (#N/A)'}`;
      return `${say(n)} bernilai ${not ? 'FALSE' : 'TRUE'}`;
    }

    /** Kriteria SUMIF, COUNTIF, dan sejenisnya: ">1000" jadi "lebih dari 1.000". */
    function crit(node) {
      const n = bare(node);
      if (n.t === 'bin' && n.op === '&' && bare(n.l).t === 'str' && COMPARE.includes(bare(n.l).v)) return `${OPS[bare(n.l).v]} ${bare(n.r).t === 'ref' ? 'isi ' : ''}${say(n.r)}`;
      if (n.t === 'bin' && n.op === '&') return `cocok dengan ${say(n)}`;
      if (n.t !== 'str') return n.t === 'ref' ? `sama dengan isi ${say(n)}` : `sama dengan ${say(n)}`;
      const [, op, rest] = n.v.match(/^(<=|>=|<>|=|<|>)?([\s\S]*)$/);
      const angka = rest.trim() !== '' && !Number.isNaN(Number(rest));
      const isi = angka ? fmt(Number(rest)) : `“${rest}”`;
      if (op === '<>') return rest === '' ? 'tidak kosong' : `bukan ${isi}`;
      if (op && op !== '=') return `${(angka && { '>=': 'minimal', '<=': 'maksimal' }[op]) || OPS[op]} ${isi}`;
      if (rest === '') return 'kosong';
      const w = rest.match(/^(\*?)([^*?]+)(\*?)$/);
      if (w && w[1] && w[3]) return `mengandung “${w[2]}”`;
      if (w && w[3]) return `diawali “${w[2]}”`;
      if (w && w[1]) return `diakhiri “${w[2]}”`;
      return angka ? `sama dengan ${isi}` : `berisi ${isi}`;
    }

    const urutan = (n) => (numOf(n) === null ? `sesuai ${say(n)}` : `ke-${fmt(numOf(n))}`);
    const geser = (n, satuan) => (numOf(n) === null ? `${say(n)} ${satuan}` : `${fmt(Math.abs(numOf(n)))} ${satuan}`);
    /** Pasangan range dan kriteria mulai argumen ke-i. */
    const pasangan = (g, i) => {
      const out = [];
      for (; i + 1 < g.length; i += 2) out.push(`${say(g[i])} ${crit(g[i + 1])}`);
      return and(out);
    };
    const kasus = (n) => {
      const g = n.args;
      const out = [];
      let rest = null;
      if (n.name === 'IFS') {
        for (let i = 0; i + 1 < g.length; i += 2) {
          if (flag(g[i]) === true) { rest = g[i + 1]; break; }
          out.push([g[i], g[i + 1]]);
        }
      } else {
        let x = n;
        while (isFn(x, 'IF')) {
          out.push([x.args[0], x.args[1]]);
          rest = x.args[2] || null;
          x = bare(rest);
        }
      }
      return { out, rest };
    };

    const T = {
      SUM: (g) => `menjumlahkan ${semua(g)}`,
      AVERAGE: (g) => `menghitung rata-rata ${semua(g)}`,
      MEDIAN: (g) => `mencari nilai tengah dari ${semua(g)}`,
      MIN: (g) => `mencari nilai terkecil dari ${semua(g)}`,
      MAX: (g) => `mencari nilai terbesar dari ${semua(g)}`,
      COUNT: (g) => `menghitung banyaknya sel berisi angka di ${semua(g)}`,
      COUNTA: (g) => `menghitung banyaknya sel yang terisi di ${semua(g)}`,
      COUNTBLANK: (g) => `menghitung banyaknya sel kosong di ${say(g[0])}`,
      PRODUCT: (g) => `mengalikan ${and(g.map(say))}`,
      ROUND: (g) => bulat(g, ''), ROUNDUP: (g) => bulat(g, ' ke atas'), ROUNDDOWN: (g) => bulat(g, ' ke bawah'),
      INT: (g) => `membulatkan ${say(g[0])} ke bawah jadi angka bulat`,
      MROUND: (g) => `membulatkan ${say(g[0])} ke kelipatan ${say(g[1])} terdekat`,
      'CEILING.MATH': (g) => `membulatkan ${say(g[0])} ke atas ke kelipatan ${g[1] ? say(g[1]) : 1}`,
      'FLOOR.MATH': (g) => `membulatkan ${say(g[0])} ke bawah ke kelipatan ${g[1] ? say(g[1]) : 1}`,
      MOD: (g) => `mencari sisa pembagian ${say(g[0])} oleh ${say(g[1])}`,
      ABS: (g) => `mengambil besar ${say(g[0])} tanpa tanda minus`,
      POWER: (g) => `memangkatkan ${say(g[0])} dengan ${say(g[1])}`,
      SQRT: (g) => `mencari akar kuadrat ${say(g[0])}`,
      SUMPRODUCT: sumproduct,
      SUBTOTAL: (g) => {
        const k = numOf(g[0]);
        const s = SUBTOTAL[k % 100];
        return s ? `menghitung ${s} ${and(g.slice(1).map(say))}, hanya dari baris yang lolos filter` : null;
      },
      SUMIF: (g) => `menjumlahkan ${say(g[2] || g[0])}, khusus baris dengan ${pasangan(g, 0)}`,
      AVERAGEIF: (g) => `menghitung rata-rata ${say(g[2] || g[0])}, khusus baris dengan ${pasangan(g, 0)}`,
      COUNTIF: (g) => `menghitung banyaknya sel di ${say(g[0])} yang ${crit(g[1])}`,
      COUNTIFS: (g) => `menghitung banyaknya baris dengan ${pasangan(g, 0)}`,
      SUMIFS: (g) => `menjumlahkan ${say(g[0])}, khusus baris dengan ${pasangan(g, 1)}`,
      AVERAGEIFS: (g) => `menghitung rata-rata ${say(g[0])}, khusus baris dengan ${pasangan(g, 1)}`,
      MAXIFS: (g) => `mencari nilai terbesar di ${say(g[0])}, khusus baris dengan ${pasangan(g, 1)}`,
      MINIFS: (g) => `mencari nilai terkecil di ${say(g[0])}, khusus baris dengan ${pasangan(g, 1)}`,
      LARGE: (g) => `mengambil nilai terbesar ${urutan(g[1])} dari ${say(g[0])}`,
      SMALL: (g) => `mengambil nilai terkecil ${urutan(g[1])} dari ${say(g[0])}`,
      'RANK.EQ': (g) => `mencari peringkat ${say(g[0])} di antara ${say(g[1])}, dihitung dari yang ${flag(g[2]) ? 'terkecil' : 'terbesar'}`,
      IF: percabangan, IFS: percabangan,
      SWITCH: (g) => {
        const out = [];
        let i = 1;
        for (; i + 1 < g.length; i += 2) out.push(`${say(g[i])} jadi ${say(g[i + 1])}`);
        return `mencocokkan ${say(g[0])}: ${out.join(', ')}${i < g.length ? `. Selain itu ${say(g[i])}` : ''}`;
      },
      AND: (g) => `mengecek apakah semua syarat ini benar: ${and(g.map((x) => cond(x)))}`,
      OR: (g) => `mengecek apakah salah satu syarat ini benar: ${and(g.map((x) => cond(x)), 'atau')}`,
      NOT: (g) => `mengecek apakah ${cond(g[0], true)}`,
      IFERROR: (g) => jaga(g, 'error'),
      IFNA: (g) => jaga(g, 'tidak ketemu (#N/A)'),
      LET: (g) => {
        const out = [];
        for (let i = 0; i + 1 < g.length - 1; i += 2) out.push(`\`${src.slice(g[i].a, g[i].b)}\` untuk ${say(g[i + 1])}`);
        return `memberi nama ${and(out)}, lalu menghitung ${say(g[g.length - 1])}`;
      },
      LEN: (g) => `menghitung banyaknya karakter di ${say(g[0])}`,
      LEFT: (g) => potong(g, 'pertama'),
      RIGHT: (g) => potong(g, 'terakhir'),
      MID: (g) => `mengambil ${say(g[2])} karakter dari ${say(g[0])}, mulai karakter ${urutan(g[1])}`,
      FIND: (g) => `mencari posisi ${say(g[0])} di ${say(g[1])}${mode === 'inti' ? '' : ' (huruf besar dan kecil dibedakan)'}`,
      SEARCH: (g) => `mencari posisi ${say(g[0])} di ${say(g[1])}${mode === 'inti' ? '' : ' (huruf besar dan kecil dianggap sama)'}`,
      TRIM: (g) => `membuang spasi berlebih di ${say(g[0])}`,
      PROPER: (g) => `membuat huruf pertama tiap kata di ${say(g[0])} jadi kapital`,
      UPPER: (g) => `mengubah ${say(g[0])} jadi huruf besar semua`,
      LOWER: (g) => `mengubah ${say(g[0])} jadi huruf kecil semua`,
      SUBSTITUTE: (g) => (bare(g[2]).v === '' ? `menghapus ${say(g[1])} dari ${say(g[0])}` : `mengganti ${say(g[1])} dengan ${say(g[2])} di ${say(g[0])}`),
      CONCAT: (g) => `menggabungkan ${and(g.map(say))} jadi satu teks`,
      TEXTJOIN: (g) => `menggabungkan ${and(g.slice(2).map(say))} dengan pemisah ${say(g[0])}${flag(g[1]) ? ', sel kosong dilewati' : ''}`,
      TEXT: (g) => `mengubah ${say(g[0])} jadi teks dengan format ${say(g[1])}`,
      VALUE: (g) => `mengubah teks ${say(g[0])} jadi angka`,
      TEXTBEFORE: (g) => `mengambil teks sebelum ${say(g[1])} dari ${say(g[0])}`,
      TEXTAFTER: (g) => `mengambil teks sesudah ${say(g[1])} dari ${say(g[0])}`,
      EXACT: (g) => `mengecek apakah ${say(g[0])} persis sama dengan ${say(g[1])}, termasuk besar kecil hurufnya`,
      DATE: (g) => `membentuk tanggal dari tahun ${numOf(g[0]) === null ? say(g[0]) : numOf(g[0])}, bulan ${say(g[1])}, tanggal ${say(g[2])}`,
      TODAY: () => 'mengambil tanggal hari ini',
      NOW: () => 'mengambil tanggal dan jam sekarang',
      YEAR: (g) => `mengambil tahun dari ${say(g[0])}`,
      MONTH: (g) => `mengambil nomor bulan dari ${say(g[0])}`,
      DAY: (g) => `mengambil tanggalnya saja (1 sampai 31) dari ${say(g[0])}`,
      WEEKDAY: (g) => `mencari nomor hari dari ${say(g[0])}${numOf(g[1]) === 2 ? ' (Senin = 1)' : !g[1] || numOf(g[1]) === 1 ? ' (Minggu = 1)' : ''}`,
      EOMONTH: (g) => (numOf(g[1]) === 0 ? `mencari tanggal terakhir di bulan ${say(g[0])}` : `mencari tanggal terakhir di bulan yang berjarak ${geser(g[1], 'bulan')} ${numOf(g[1]) < 0 ? 'sebelum' : 'sesudah'} ${say(g[0])}`),
      EDATE: (g) => `menggeser ${say(g[0])} ${numOf(g[1]) < 0 ? 'mundur' : 'maju'} ${geser(g[1], 'bulan')}`,
      DATEDIF: (g) => { const u = bare(g[2]); return `menghitung jarak dari ${say(g[0])} sampai ${say(g[1])}, ${DATEDIF[String(u.v).toUpperCase()] || `satuan ${say(u)}`}`; },
      DAYS: (g) => `menghitung selisih hari dari ${say(g[1])} sampai ${say(g[0])}`,
      NETWORKDAYS: (g) => `menghitung hari kerja dari ${say(g[0])} sampai ${say(g[1])}, tanpa Sabtu dan Minggu${g[2] ? `, juga tanpa libur di ${say(g[2])}` : ''}`,
      WORKDAY: (g) => `mencari tanggal ${geser(g[1], 'hari kerja')} ${numOf(g[1]) < 0 ? 'sebelum' : 'sesudah'} ${say(g[0])}${g[2] ? `, libur di ${say(g[2])} dilewati` : ''}`,
      VLOOKUP: (g) => `mencari ${say(g[0])} di kolom pertama ${say(g[1])}, lalu mengambil isi kolom ${urutan(g[2])} di baris yang sama`,
      HLOOKUP: (g) => `mencari ${say(g[0])} di baris pertama ${say(g[1])}, lalu mengambil isi baris ${urutan(g[2])} di kolom yang sama`,
      XLOOKUP: (g) => `mencari ${say(g[0])} di ${say(g[1])}, lalu mengambil isi ${say(g[2])} di posisi yang sama${g[3] && g[3].t !== 'blank' ? `. Kalau tidak ketemu, hasilnya ${say(g[3])}` : ''}`,
      MATCH: (g) => `mencari ${say(g[0])} ada di urutan ke berapa di ${say(g[1])}`,
      XMATCH: (g) => `mencari ${say(g[0])} ada di urutan ke berapa di ${say(g[1])}`,
      INDEX: (g) => {
        const m = bare(g[1]);
        if (mode === 'inti' && isFn(m, 'MATCH', 'XMATCH') && !g[2]) return `mencari ${say(m.args[0])} di ${say(m.args[1])}, lalu mengambil isi ${say(g[0])} di posisi yang sama`;
        return `mengambil isi ${say(g[0])} di ${m && m.t !== 'blank' ? `baris ${urutan(g[1])}` : 'semua baris'}${g[2] ? `, kolom ${urutan(g[2])}` : ''}`;
      },
      CHOOSE: (g) => `memilih pilihan ${urutan(g[0])} dari ${and(g.slice(1).map(say))}`,
      INDIRECT: (g) => `membaca alamat sel yang ditulis di ${say(g[0])}`,
      FILTER: (g) => `menyaring ${say(g[0])}, hanya baris dengan ${cond(g[1])}${g[2] ? `. Kalau tidak ada, hasilnya ${say(g[2])}` : ''}`,
      SORT: (g) => `mengurutkan ${say(g[0])}${g[1] && g[1].t !== 'blank' ? ` menurut kolom ${urutan(g[1])}` : ''} dari ${numOf(g[2]) === -1 ? 'besar ke kecil' : 'kecil ke besar'}`,
      SORTBY: (g) => `mengurutkan ${say(g[0])} menurut ${say(g[1])} dari ${numOf(g[2]) === -1 ? 'besar ke kecil' : 'kecil ke besar'}`,
      UNIQUE: (g) => `mengambil isi ${say(g[0])} tanpa yang kembar`,
      TRANSPOSE: (g) => `memutar ${say(g[0])}, baris jadi kolom dan kolom jadi baris`,
      TAKE: (g) => `mengambil ${geser(g[1], 'baris')} ${numOf(g[1]) < 0 ? 'terakhir' : 'pertama'} dari ${say(g[0])}`,
      DROP: (g) => `membuang ${geser(g[1], 'baris')} ${numOf(g[1]) < 0 ? 'terakhir' : 'pertama'} dari ${say(g[0])}`,
      VSTACK: (g) => `menumpuk ${and(g.map(say))} dari atas ke bawah`,
      HSTACK: (g) => `menjejerkan ${and(g.map(say))} ke samping`,
      ROWS: (g) => `menghitung banyaknya baris di ${say(g[0])}`,
      COLUMNS: (g) => `menghitung banyaknya kolom di ${say(g[0])}`,
      ROW: (g) => (g[0] ? `mengambil nomor baris ${say(g[0])}` : 'mengambil nomor baris tempat rumus ini ditulis'),
      COLUMN: (g) => (g[0] ? `mengambil nomor kolom ${say(g[0])}` : 'mengambil nomor kolom tempat rumus ini ditulis'),
      PMT: (g) => `menghitung cicilan tetap untuk pinjaman ${say(g[2])}, bunga ${say(g[0])} per periode, dibayar ${say(g[1])} kali`,
    };
    ['ISNUMBER', 'ISTEXT', 'ISBLANK', 'ISERROR', 'ISNA'].forEach((f) => { T[f] = (g, n) => `mengecek apakah ${cond(n)}`; });
    T.CONCATENATE = T.CONCAT;
    T.RANK = T['RANK.EQ'];

    function potong(g, sisi) {
      const x = bare(g[1]);
      if (!x || x.t === 'num' || x.t === 'ref') return `mengambil ${x ? say(x) : 1} karakter ${sisi} dari ${say(g[0])}`;
      return `mengambil karakter ${sisi} dari ${say(g[0])}, sebanyak ${say(x)}`;
    }
    function bulat(g, arah) {
      const d = numOf(g[1]);
      if (d === null) return `membulatkan ${say(g[0])}${arah} ke ${say(g[1])} angka di belakang koma`;
      if (d === 0) return `membulatkan ${say(g[0])}${arah} jadi angka bulat`;
      return d > 0 ? `membulatkan ${say(g[0])}${arah} ke ${d} angka di belakang koma` : `membulatkan ${say(g[0])}${arah} ke ${BULAT[d] || `kelipatan 10 pangkat ${-d}`}`;
    }
    function jaga(g, bila) {
      const isi = bare(g[0]);
      if (mode === 'inti' && (isi.t === 'fn' || isi.t === 'bin')) return `${verb(isi)}. Kalau hasilnya ${bila}, yang tampil ${say(g[1])}`;
      return `memakai ${say(g[0])} apa adanya, tapi kalau ${bila}, yang tampil ${say(g[1])}`;
    }
    function percabangan(g, n) {
      const { out, rest } = kasus(n);
      const akhir = rest && rest.t !== 'blank' ? say(rest) : n.name === 'IFS' ? 'error #N/A' : 'FALSE';
      return `mengecek syarat: kalau ${out.map(([c, v]) => `${cond(c)}, yang tampil ${say(v)}`).join('; kalau tidak, tapi ')}. Selain itu, ${akhir}`;
    }
    function sumproduct(g) {
      const parts = g.flatMap((x) => flat(x, '*'));
      const strip = (x) => { let y = bare(x); while (y.t === 'neg') y = bare(y.x); return y; };
      const conds = parts.filter((x) => isCompare(strip(x)));
      const vals = parts.filter((x) => !conds.includes(x));
      const syarat = and(conds.map((x) => cond(strip(x))));
      if (!conds.length) return vals.length > 1 ? `mengalikan ${and(vals.map(say))} baris demi baris, lalu menjumlahkan semuanya` : `menjumlahkan ${say(vals[0])}`;
      if (!vals.length) return `menghitung banyaknya baris dengan ${syarat}`;
      return `${vals.length > 1 ? `mengalikan ${and(vals.map(say))} baris demi baris lalu menjumlahkannya` : `menjumlahkan ${say(vals[0])}`}, khusus baris dengan ${syarat}`;
    }

    /** Kalimat kerja untuk satu simpul, diawali huruf kecil. */
    function verb(node) {
      const n = bare(node);
      if (n.t === 'fn') {
        const f = XL.functionCatalog().byName.get(n.name);
        const min = f ? minArgs(f) : 0;
        const text = T[n.name] && n.args.length >= min ? T[n.name](n.args, n) : null;
        if (text) return text;
        return f && f.desc ? `memakai ${n.name}: ${f.desc.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}` : `menjalankan ${n.name}${n.args.length ? ` dengan ${and(n.args.map(say))}` : ''}`;
      }
      if (isCompare(n)) return `mengecek apakah ${cond(n)}. Hasilnya TRUE atau FALSE`;
      if (n.t === 'bin' && n.op === '&') return `menggabungkan ${and(flat(n, '&').map(say))} jadi satu teks`;
      if (n.t === 'bin' || n.t === 'pct' || n.t === 'neg') return `menghitung ${say(n)}`;
      return n.t === 'ref' || n.t === 'struct' || n.t === 'name' ? `menampilkan isi ${say(n)}` : `menampilkan ${say(n)}`;
    }
    return { verb, say, cond };
  }

  /* ---------- Argumen ---------- */

  const argsOf = (f) => XL.splitSyntax(f.syntax).args;
  const minArgs = (f) => { const g = argsOf(f); const i = g.findIndex((x) => x[0] === '[' || x === '...'); return i < 0 ? g.length : i; };
  const LABEL = (s) => s.replace(/[[\]]/g, '').replace(/\d+$/, '').replace(/_/g, ' ');
  const COCOK = { true: 'boleh yang mendekati', false: 'harus persis sama' };
  /** Arti nilai yang sulit ditebak dari angkanya saja. */
  function argNote(name, i, n) {
    const v = numOf(n);
    if ((name === 'VLOOKUP' || name === 'HLOOKUP') && i === 3) return COCOK[flag(n)] || '';
    if (name === 'MATCH' && i === 2) return { 0: 'harus persis sama', 1: 'yang terbesar di bawahnya, data harus urut naik', '-1': 'yang terkecil di atasnya, data harus urut turun' }[v] || '';
    if ((name === 'XLOOKUP' && i === 4) || (name === 'XMATCH' && i === 2)) return { 0: 'harus persis sama', 1: 'kalau tidak ada, ambil yang di atasnya', '-1': 'kalau tidak ada, ambil yang di bawahnya', 2: 'boleh memakai * dan ?' }[v] || '';
    if ((name === 'SORT' || name === 'SORTBY') && i === 2) return { 1: 'kecil ke besar', '-1': 'besar ke kecil' }[v] || '';
    if ((name === 'RANK.EQ' || name === 'RANK') && i === 2) return flag(n) ? 'dari yang terkecil' : 'dari yang terbesar';
    if (name === 'TEXTJOIN' && i === 1) return flag(n) ? 'sel kosong dilewati' : 'sel kosong ikut digabung';
    return '';
  }

  /* ---------- Catatan dan peringatan ---------- */

  const BARU = {
    'Excel 2019': ['IFS', 'SWITCH', 'TEXTJOIN', 'CONCAT', 'MAXIFS', 'MINIFS'],
    'Excel 2021': ['XLOOKUP', 'XMATCH', 'FILTER', 'SORT', 'SORTBY', 'UNIQUE', 'SEQUENCE', 'RANDARRAY', 'LET'],
    'Excel 2024': ['TEXTBEFORE', 'TEXTAFTER', 'TEXTSPLIT', 'VSTACK', 'HSTACK', 'TAKE', 'DROP', 'CHOOSECOLS', 'CHOOSEROWS', 'LAMBDA', 'MAP', 'REDUCE', 'SCAN', 'BYROW', 'BYCOL', 'MAKEARRAY', 'TOCOL', 'TOROW', 'EXPAND', 'WRAPROWS', 'WRAPCOLS'],
  };
  /** Fungsi Excel asli yang tidak ada di kamus Selaras, supaya tidak dikira salah ketik. */
  const LAIN = new Set(('OFFSET INDIRECT RAND RANDBETWEEN RANDARRAY HYPERLINK HOUR MINUTE SECOND TIME DATEVALUE TIMEVALUE WEEKNUM ISOWEEKNUM ISERR ISLOGICAL ISFORMULA ISREF ISEVEN ISODD CELL INFO TYPE N T NA ADDRESS AREAS LOOKUP AGGREGATE CLEAN CHAR CODE UNICHAR UNICODE FIXED DOLLAR NUMBERVALUE TEXTSPLIT LAMBDA MAP REDUCE SCAN BYROW BYCOL MAKEARRAY TOCOL TOROW EXPAND WRAPROWS WRAPCOLS GETPIVOTDATA TRUNC SIGN EVEN ODD EXP LN LOG LOG10 PI RATE NPER IPMT PPMT XNPV XIRR MIRR SLN SYD DB DDB EFFECT NOMINAL CUMIPMT CUMPRINC AVEDEV AVERAGEA MAXA MINA COMBIN FACT GCD LCM QUOTIENT SUMSQ SUMXMY2 FREQUENCY TRIMMEAN GEOMEAN HARMEAN STDEVP VARP PERCENTRANK PERCENTRANK.INC PERCENTILE.EXC QUARTILE.EXC RSQ RANK.AVG MODE.MULT NORM.DIST NORM.INV NORM.S.DIST NORM.S.INV T.TEST T.INV T.INV.2T CONFIDENCE.NORM CHISQ.TEST LINEST LOGEST TREND GROWTH FORMULATEXT WORKDAY.INTL NETWORKDAYS.INTL DAYS360 YEARFRAC CONVERT ROMAN ARABIC BASE DECIMAL SHEET SHEETS ERROR.TYPE IMAGE WEBSERVICE ENCODEURL LEFTB RIGHTB MIDB LENB FINDB SEARCHB').split(' '));
  /** Range pencarian yang biasanya harus dikunci sebelum rumus disalin ke bawah: [indeks yang dicari, indeks range]. */
  const KUNCI = { VLOOKUP: [0, [1]], HLOOKUP: [0, [1]], XLOOKUP: [0, [1, 2]], MATCH: [0, [1]], XMATCH: [0, [1]], COUNTIF: [1, [0]], SUMIF: [1, [0, 2]], AVERAGEIF: [1, [0, 2]], 'RANK.EQ': [0, [1]], RANK: [0, [1]], SUMIFS: [2, [0, 1]], COUNTIFS: [1, [0]] };

  const lock = (s) => s.replace(/(^|[!:])\$?([A-Za-z]{1,3})\$?(\d+)/g, (m, pre, c, r) => `${pre}$${c.toUpperCase()}$${r}`);
  const q = (s) => '`' + s + '`';

  function notesOf(root, src, toks) {
    const out = [];
    /** `edits` = [[a, b, teks pengganti]]; dipasang dari belakang supaya letaknya tidak bergeser. */
    const add = (kind, text, edits) => {
      if (out.some((x) => x.text === text)) return;
      const fix = edits && '=' + edits.sort((x, y) => y[0] - x[0]).reduce((s, [a, b, to]) => s.slice(0, a) + to + s.slice(b), src);
      out.push({ kind, text, fix });
    };
    const sep = usesSemicolon(src) ? '; ' : ', ';
    const text = (n) => src.slice(n.a, n.b);
    const cat = XL.functionCatalog().byName;
    const letNames = new Set();
    walk(root, (n) => { if (isFn(n, 'LET', 'LAMBDA')) n.args.slice(0, -1).forEach((x) => { if (x.t === 'name') letNames.add(x.s.toUpperCase()); }); });

    const loose = new Map();
    walk(root, (n, parent) => {
      const g = n.args || [];
      if (n.t === 'err') add('salah', n.s === '#REF!' ? '`#REF!` artinya sel yang dirujuk sudah terhapus. Ganti bagian itu dengan alamat sel yang benar.' : `Ada ${q(n.s)} tertulis di dalam rumus. Ganti dengan alamat atau nilai yang benar.`);
      if (n.t === 'name' && !letNames.has(n.s.toUpperCase())) add('awas', `${q(n.s)} dibaca Excel sebagai nama range. Kalau maksudnya teks, apit dengan tanda kutip: ${q(`"${n.s}"`)}.`);
      if (n.t === 'fn') {
        const f = cat.get(n.name);
        if (g.length > 1 && g[g.length - 1].t === 'blank') add('awas', `Ada pemisah berlebih di akhir ${n.name}, jadi bagian terakhirnya kosong dan dibaca sebagai 0.`);
        if (!f && !LAIN.has(n.name)) {
          const near = XL.closestFunction(n.name);
          if (near) add('salah', `Fungsi ${q(n.name)} tidak ada di Excel, jadi hasilnya #NAME?. Maksudnya ${q(near)}?`, [[n.a, n.a + n.name.length, near]]);
          else add('salah', `Fungsi ${q(n.name)} tidak dikenal. Cek ejaannya, kecuali itu fungsi buatan sendiri.`);
        } else if (f) {
          const all = argsOf(f);
          const min = minArgs(f);
          if (g.length < min) add('salah', `${n.name} butuh minimal ${min} bagian, baru ada ${g.length}. Urutannya: ${q(f.syntax)}.`);
          else if (!all.includes('...') && g.length > all.length) add('salah', `${n.name} paling banyak ${all.length} bagian, tapi di sini ada ${g.length}. Urutannya: ${q(f.syntax)}.`);
        }
      }
      if (isFn(n, 'VLOOKUP', 'HLOOKUP') && g.length >= 3 && (!g[3] || flag(g[3]) === true)) add('awas', `${n.name} ini memakai pencarian kira-kira${g[3] ? '' : ' karena bagian ke-4 tidak diisi'}. Kalau datanya tidak urut, hasilnya bisa salah tanpa peringatan. Isi bagian ke-4 dengan \`FALSE\` untuk mencari yang persis sama.`, [g[3] ? [g[3].a, g[3].b, 'FALSE'] : [n.b - 1, n.b - 1, `${sep}FALSE`]]);
      if (isFn(n, 'MATCH') && g.length === 2) add('awas', 'MATCH tanpa bagian ke-3 memakai pencarian kira-kira dan butuh data yang urut naik. Tambahkan `0` untuk mencari yang persis sama.', [[n.b - 1, n.b - 1, `${sep}0`]]);
      const [key, ranges] = isFn(n, 'INDEX') && isFn(bare(g[1]), 'MATCH', 'XMATCH') ? [bare(g[1]).args[0], [g[0]]] : KUNCI[n.name] ? [g[KUNCI[n.name][0]], KUNCI[n.name][1].map((i) => g[i])] : [];
      const k = bare(key);
      if (k && k.t === 'ref' && !k.s.includes(':') && !/\$\d/.test(k.s)) ranges.map(bare).forEach((x) => { if (x && x.t === 'ref' && /\d:/.test(x.s) && !/\$\d/.test(x.s)) loose.set(x.a, x); });
      if (isFn(n, 'IFERROR') && isFn(bare(g[0]), 'VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'MATCH', 'INDEX')) add('info', 'IFERROR menutupi semua jenis error, termasuk salah tulis rumus. Kalau yang ingin ditangani hanya data yang tidak ketemu, `IFNA` lebih aman.');
      if (isCompare(n) && (isCompare(n.l) || isCompare(n.r))) add('salah', `Excel tidak membaca ${q(text(n))} sebagai rentang nilai. Pisahkan jadi dua syarat di dalam \`AND(…, …)\`.`);
      if (isCompare(n)) [n.l, n.r].forEach((x) => { if (x.t === 'str' && /^\d+([.,]\d+)?$/.test(x.v)) add('awas', `${q(text(x))} ditulis di dalam kutip, jadi dianggap teks, bukan angka. Hapus kutipnya kalau yang dibandingkan angka.`); });
      if (isFn(n, 'IF', 'IFS') && !(isFn(parent, 'IF') && isFn(n, 'IF'))) {
        let deep = 0;
        for (let x = n; isFn(x, 'IF'); x = bare(x.args[2])) deep++;
        if (deep >= 4) add('info', `Ada ${deep} IF bertumpuk. Tabel kecil berisi batas dan hasilnya, dibaca dengan \`XLOOKUP\` atau \`VLOOKUP\`, lebih mudah diubah nanti.`);
      }
      if (isFn(n, 'SUM') && g.length === 1 && bare(g[0]).t === 'bin') { let r = false; walk(g[0], (x) => { if (isRange(x)) r = true; }); if (!r) add('info', `SUM di sini tidak diperlukan. ${q('=' + text(g[0]))} memberi hasil yang sama.`); }
      if (isFn(n, 'SUMIFS', 'SUMIF', 'COUNTIFS', 'AVERAGEIFS') && /IFS$/.test(n.name)) {
        const size = (r) => { const m = r && r.t === 'ref' && r.s.match(/\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$/i); return m ? m[4] - m[2] : null; };
        const rs = g.filter((x, i) => (n.name === 'COUNTIFS' ? i % 2 === 0 : i === 0 || i % 2 === 1)).map(size).filter((x) => x !== null);
        if (new Set(rs).size > 1) add('salah', `Range di ${n.name} harus sama panjang. Di sini panjangnya berbeda, jadi hasilnya #VALUE!.`);
      }
      if (n.t === 'bin' && n.op === '/' && ['ref', 'struct'].includes(bare(n.r).t)) {
        let aman = false;
        walk(root, (x) => { if (isFn(x, 'IFERROR', 'IF', 'IFS') && x.a <= n.a && x.b >= n.b) aman = true; });
        if (!aman && !isRange(bare(n.r))) add('info', `Kalau ${q(text(n.r))} kosong atau 0, hasilnya #DIV/0!.`);
      }
      if (n.t === 'bin' && (n.op === '/' || n.op === '-')) {
        const m = src.slice(n.a, n.b).replace(/\s/g, '').match(/^\(([^()]+)-([^()]+)\)\/\2$/) || src.slice(n.a, n.b).replace(/\s/g, '').match(/^([^()/]+)\/([^()/-]+)-1$/);
        if (m && /^\$?[A-Z]+\$?\d+$/i.test(m[1]) && /^\$?[A-Z]+\$?\d+$/i.test(m[2])) add('info', `Pola ini menghitung persentase perubahan dari ${q(m[2])} ke ${q(m[1])}. Format selnya jadi persen supaya mudah dibaca.`);
      }
      if (isFn(n, 'TODAY', 'NOW')) add('info', `${n.name} berubah sendiri setiap file dibuka. Untuk tanggal yang tetap, ketik langsung tanggalnya (pintasan Ctrl+;).`);
      if (isFn(n, 'OFFSET', 'INDIRECT')) add('info', `${n.name} dihitung ulang setiap ada sel yang berubah, jadi bisa melambatkan file besar.`);
    });
    if (loose.size) {
      const all = [...loose.values()];
      const names = [...new Set(all.map((x) => x.s))];
      add('awas', `Kalau rumus ini disalin ke bawah, ${and(names.map(q))} ikut bergeser. Kunci dengan F4: ${and(names.map((x) => q(lock(x))))}.`, all.map((x) => [x.a, x.b, lock(x.s)]));
    }
    const names = [...new Set(toks.filter((t) => t.t === 'fn').map((t) => t.s.toUpperCase()))];
    Object.entries(BARU).forEach(([ver, list]) => {
      const hit = names.filter((x) => list.includes(x));
      if (hit.length) add('info', `${and(hit)} tersedia mulai ${ver} dan Microsoft 365. Di versi lebih lama hasilnya #NAME?.`);
    });
    const berat = { salah: 0, awas: 1, info: 2 };
    return out.sort((a, b) => berat[a.kind] - berat[b.kind]);
  }

  /* ---------- Potongan berwarna ---------- */

  const refKey = (s) => s.replace(/\$/g, '').toUpperCase();

  function paint(toks, src) {
    const colors = new Map();
    toks.forEach((t) => { if (t.t === 'ref' || t.t === 'struct') { const k = refKey(t.s); if (!colors.has(k)) colors.set(k, colors.size % 5); } });
    const seg = (t) => ({ t: t.t, s: t.t === 'fn' || t.t === 'bool' ? t.s.toUpperCase() : t.s, c: t.t === 'ref' || t.t === 'struct' ? colors.get(refKey(t.s)) : undefined });

    /** Potongan rumus dari a sampai b. Simpul di `skip` diganti penanda langkah. */
    function slice(a, b, skip = []) {
      const out = [];
      let end = a;
      toks.forEach((t) => {
        if (t.a < a || t.b > b) return;
        const s = skip.find((n) => t.a >= n.a && t.b <= n.b);
        if (s) {
          if (t.a === s.a) { if (src.slice(end, t.a).trim() === '' && t.a > end) out.push({ t: 'ws', s: ' ' }); out.push({ t: 'step', n: s.step }); }
          end = s.b;
          return;
        }
        if (t.a > end) out.push({ t: 'ws', s: ' ' });
        out.push(seg(t));
        end = t.b;
      });
      return out;
    }

    /** Rumus utuh; yang panjang dipecah per baris mengikuti kurungnya. */
    function pretty(root) {
      const broken = new Set();
      const seps = new Map();
      const indent = (n, d) => {
        if (n.t === 'fn' && n.args.length > 1 && n.b - n.a > 48) {
          broken.add(n);
          n.args.forEach((x) => seps.set(x.a, d + 1));
          seps.set(n.b - 1, d);
          n.args.forEach((x) => indent(x, d + 1));
        } else kids(n).forEach((x) => indent(x, d));
      };
      indent(root, 0);
      const out = [];
      let end = 0;
      toks.forEach((t) => {
        if (broken.size && seps.has(t.a) && (t.s !== ')' || out.length)) out.push({ t: 'ws', s: '\n' + '  '.repeat(seps.get(t.a)) });
        else if (t.a > end && out.length) out.push({ t: 'ws', s: ' ' });
        out.push(Object.assign(seg(t), { a: t.a }));
        end = t.b;
      });
      return out;
    }
    return { slice, pretty };
  }

  /** Rumus dengan pemisah lain: koma dan titik desimal, atau titik koma dan koma desimal. */
  function convert(toks, src, sep) {
    let out = '=';
    let end = 0;
    toks.forEach((t) => {
      out += src.slice(end, t.a).replace(/\s+/g, ' ');
      out += t.t === 'sep' && !t.brace ? sep : t.t === 'num' ? t.s.replace(/[.,]/, sep === ';' ? ',' : '.') : t.s;
      end = t.b;
    });
    return out;
  }

  /* ---------- Rangkaian ---------- */

  function explainFormula(raw) {
    const src = clean(raw);
    const base = { ok: false, src, error: null, summary: '', steps: [], notes: [], fns: [], pretty: [], comma: '', semicolon: '' };
    // Teks biasa, bukan rumus: tanpa =, tanpa kurung, tanpa operator, tanpa angka.
    if (src && !/^[\s{]*[=+]/.test(raw) && !/[(+*/^&<>=\d]/.test(src)) return Object.assign(base, { error: { msg: 'Ini belum berupa rumus. Rumus diawali tanda sama dengan, misalnya =SUM(A1:A5).', at: 0 } });
    let tree;
    try { tree = parse(src); } catch (e) {
      if (!(e instanceof Oops)) throw e;
      return Object.assign(base, { error: { msg: e.message, at: e.at } });
    }
    const { root, toks } = tree;
    const art = paint(toks, src);
    const list = [];

    // Urutan pengerjaan: dari dalam ke luar. IF bertumpuk dan syarat di dalamnya dijelaskan sekaligus.
    function collect(node, asCond) {
      const n = bare(node);
      if (n.t !== 'fn') { kids(n).forEach((k) => collect(k, asCond)); return; }
      if (asCond && DALAM_SYARAT.includes(n.name)) {
        const f = bare(n.args[0]);
        if (n.name === 'ISNUMBER' && isFn(f, 'SEARCH', 'FIND')) f.args.forEach((k) => collect(k));
        else n.args.forEach((k) => collect(k, true));
        return;
      }
      if (n.name === 'IF') {
        for (let x = n; ;) {
          if (x.args[0]) collect(x.args[0], true);
          if (x.args[1]) collect(x.args[1]);
          const rest = bare(x.args[2]);
          if (!isFn(rest, 'IF')) { if (rest) collect(rest); break; }
          x = rest;
        }
      } else n.args.forEach((k, i) => collect(k, (n.name === 'IFS' && i % 2 === 0) || (n.name === 'FILTER' && i === 1) || DALAM_SYARAT.includes(n.name)));
      n.step = list.push(n);
    }
    collect(root);
    const top = bare(root);
    if (top.t === 'bin' || top.t === 'neg' || top.t === 'pct') { top.step = list.push(top); }

    const talk = speaker(src, 'langkah');
    const cap = (s) => s.replace(/^./, (c) => c.toUpperCase()) + (/[.?]$/.test(s) ? '' : '.');
    /** Langkah lain yang berada langsung di dalam simpul ini. */
    const nested = (n) => { const out = []; const go = (x) => { if (x !== n && x.step) { out.push(x); return; } kids(x).forEach(go); }; kids(n).forEach(go); return out; };
    const cat = XL.functionCatalog().byName;

    const steps = list.map((n) => {
      const skip = nested(n);
      const f = n.t === 'fn' && cat.get(n.name);
      const labels = f ? argsOf(f) : [];
      return {
        n: n.step,
        name: n.t === 'fn' ? n.name : 'Hitung',
        a: n.a,
        b: n.b,
        segs: art.slice(n.a, n.b, skip),
        text: cap(talk.verb(n)),
        args: f && n.args.length > 1 ? n.args.map((x, i) => {
          const k = XL.activeArg(labels, i);
          return { label: k >= 0 && labels[k] !== '...' ? LABEL(labels[k]) : `bagian ${i + 1}`, segs: x.t === 'blank' ? [{ t: 'ws', s: '(kosong)' }] : art.slice(x.a, x.b, skip.concat(x.step ? [x] : [])), note: argNote(n.name, i, x) };
        }) : [],
      };
    });

    const short = cap(speaker(src, 'inti').verb(top));
    return Object.assign(base, {
      ok: true,
      summary: short.length <= 320 ? short : cap(speaker(src, 'inti', 1).verb(top)),
      steps,
      notes: notesOf(root, src, toks),
      fns: [...new Set(toks.filter((t) => t.t === 'fn').map((t) => t.s.toUpperCase()))],
      pretty: art.pretty(root),
      comma: convert(toks, src, ','),
      semicolon: convert(toks, src, ';'),
    });
  }

  XL.explainFormula = explainFormula;
})(typeof window !== 'undefined' ? window : globalThis);
