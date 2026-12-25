/*
 * Pembaca query SQL untuk halaman Bedah Query.
 *
 *   SqlExplain.explain(query, tables) -> {
 *     ok, src, error: { msg, at, fix } | null, summary, pretty: [{ s, a, t }], text,
 *     blocks: [{ title, note, steps: [{ n, name, a, b, code, text, args: [{ label, text }], sql }] }],
 *     notes: [{ kind: 'salah' | 'awas' | 'info', text, fix }], words: [{ w, d, lesson }], missing: [tabel] }
 *
 * `tables` = { nama: [kolom] } dari SqlLint.tables(). Langkah disusun menurut urutan database
 * mengerjakannya (FROM dulu, SELECT belakangan). `sql` pada langkah adalah query untuk
 * memperlihatkan isi tabel tepat setelah langkah itu.
 */
(function (global) {
  'use strict';

  const Lint = global.SqlLint;

  const WORDS = new Set(('SELECT DISTINCT ALL FROM WHERE AND OR NOT IN LIKE ILIKE GLOB IS NULL ORDER GROUP BY HAVING LIMIT OFFSET ASC DESC AS ON USING INNER LEFT RIGHT FULL OUTER CROSS NATURAL JOIN '
    + 'CASE WHEN THEN ELSE END WITH RECURSIVE OVER PARTITION ROWS RANGE BETWEEN UNBOUNDED PRECEDING FOLLOWING CURRENT ROW UNION INTERSECT EXCEPT EXISTS VALUES WINDOW FILTER NULLS '
    + 'INSERT INTO UPDATE SET DELETE CREATE TABLE VIEW DROP ALTER').split(' '));
  const CLAUSE = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'HAVING', 'WINDOW', 'ORDER', 'LIMIT', 'OFFSET'];
  const SETOP = { UNION: 1, INTERSECT: 1, EXCEPT: 1 };
  const JOINMOD = new Set(['INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL']);
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TOTAL', 'GROUP_CONCAT', 'STRING_AGG']);
  // Lazim di database lain, tetapi tidak dikenal database contoh (SQLite).
  const OTHER = {
    ILIKE: 'PostgreSQL', DATE_TRUNC: 'PostgreSQL', TO_CHAR: 'PostgreSQL dan Oracle', TO_DATE: 'PostgreSQL dan Oracle', EXTRACT: 'PostgreSQL dan MySQL', INTERVAL: 'PostgreSQL dan MySQL', NOW: 'PostgreSQL dan MySQL',
    DATE_FORMAT: 'MySQL', CURDATE: 'MySQL', DATE_ADD: 'MySQL', DATE_SUB: 'MySQL', YEAR: 'MySQL dan SQL Server', MONTH: 'MySQL dan SQL Server', DAY: 'MySQL dan SQL Server',
    DATEDIFF: 'MySQL dan SQL Server', DATEADD: 'SQL Server', GETDATE: 'SQL Server', ISNULL: 'SQL Server', TOP: 'SQL Server', NVL: 'Oracle', SAFE_DIVIDE: 'BigQuery', SPLIT_PART: 'PostgreSQL', QUALIFY: 'BigQuery dan Snowflake',
  };

  /* ---------- Potongan teks ---------- */
  const RE = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*(?:'|$))|("(?:[^"]|"")*(?:"|$)|`[^`]*(?:`|$)|\[[A-Za-z_][^\]\n]*\])|(\d+(?:\.\d+)?|\.\d+)|([A-Za-z_][\w$]*)|(::|\|\||<>|!=|<=|>=|==|[^\s])/g;
  const TYPES = ['cm', 'str', 'id', 'num', 'word', 'op'];
  function scan(src) {
    return [...src.matchAll(RE)].map((m) => {
      const type = TYPES[m.slice(1).findIndex((x) => x !== undefined)];
      return { type, v: m[0], up: type === 'word' ? m[0].toUpperCase() : m[0], a: m.index, b: m.index + m[0].length };
    });
  }
  const isKw = (t) => !!t && t.type === 'word' && WORDS.has(t.up);
  const isName = (t) => !!t && ((t.type === 'word' && !WORDS.has(t.up)) || t.type === 'id');
  const bare = (t) => (t.type === 'id' ? t.v.slice(1, -1) : t.v);
  const nf = (s) => { const n = Number(s); return Number.isInteger(n) ? n.toLocaleString('id-ID') : String(s).replace('.', ','); };
  const list = (xs, last = 'dan') => (xs.length < 3 ? xs.join(` ${last} `) : `${xs.slice(0, -1).join(', ')}, ${last} ${xs[xs.length - 1]}`);

  class Bad extends Error { constructor(msg, at) { super(msg); this.at = at; } }

  /** Satu query: token, pasangan kurung, dan semua kalimat yang dibentuk darinya. */
  function reader(src, T) {
    const stack = [];
    T.forEach((t, i) => {
      if (t.type === 'str' && (t.v.length < 2 || !t.v.endsWith("'"))) throw new Bad('Tanda kutip ini belum ditutup.', t.a);
      if (t.v === '(') stack.push(i);
      if (t.v === ')') {
        if (!stack.length) throw new Bad('Kurung tutup ini tidak punya pasangan.', t.a);
        const o = stack.pop(); T[o].close = i;
      }
    });
    if (stack.length) throw new Bad('Kurung ini belum ditutup.', T[stack.pop()].a);

    const cut = (i, j) => (j > i ? src.slice(T[i].a, T[j - 1].b).replace(/--[^\n]*/g, ' ').replace(/\s+/g, ' ') : '');
    const next = (i) => (T[i].v === '(' ? T[i].close + 1 : i + 1);
    const isSub = (i) => !!T[i] && T[i].v === '(' && T[i + 1] && (T[i + 1].up === 'SELECT' || T[i + 1].up === 'WITH');
    /** Posisi token di tingkat teratas (di luar kurung dan CASE) yang memenuhi syarat. */
    function tops(i, j, ok) {
      const out = []; let c = 0;
      for (let k = i; k < j; k = next(k)) {
        if (T[k].up === 'CASE') c++;
        if (!c && ok(T[k], k)) out.push(k);
        if (T[k].up === 'END' && c) c--;
      }
      return out;
    }
    function split(i, j, ok) {
      const out = []; let from = i;
      tops(i, j, ok).forEach((k) => { out.push([from, k]); from = k + 1; });
      out.push([from, j]);
      return out.filter(([x, y]) => y > x);
    }
    const commas = (i, j) => split(i, j, (t) => t.v === ',');
    const subNo = new Map(); // indeks kurung -> nomor subquery

    /* ---- Nilai dan perhitungan ---- */
    const code = (i, j) => `\`${cut(i, j)}\``;
    function expr(i, j) {
      if (j <= i) return '';
      if (T[i].v === '(' && T[i].close === j - 1) return isSub(i) ? `hasil subquery ${subNo.get(i) || ''}`.trim() : expr(i + 1, j - 1);
      if (j - i === 1) {
        const t = T[i];
        if (t.type === 'str') return `“${t.v.slice(1, -1).replace(/''/g, "'")}”`;
        if (t.type === 'num') return nf(t.v);
        if (t.up === 'NULL') return 'kosong (NULL)';
        if (t.up === 'CURRENT_DATE') return 'tanggal hari ini';
        return t.v === '*' ? 'semua kolom' : `\`${bare(t)}\``;
      }
      if (T[i].up === 'CASE' && T[j - 1].up === 'END' && !tops(i, j - 1, () => true).length) return caseText(i, j);
      const over = tops(i, j, (t) => t.up === 'OVER')[0];
      const op = (set) => tops(i, j, (t, k) => set.includes(t.v) && k > i && !(T[k - 1].type === 'op' && T[k - 1].v !== ')')).pop();
      if (j - i > 2 && T[j - 2].v === '::') return `${expr(i, j - 2)}, diubah jadi ${/^(INT|INTEGER|BIGINT)$/.test(T[j - 1].up) ? 'bilangan bulat' : /^(NUMERIC|DECIMAL|FLOAT|REAL)$/.test(T[j - 1].up) ? 'angka desimal' : /^(TEXT|VARCHAR)$/.test(T[j - 1].up) ? 'teks' : T[j - 1].up === 'DATE' ? 'tanggal' : T[j - 1].v}`;
      const cc = op(['||']);
      if (cc) return list(split(i, j, (t) => t.v === '||').map(([x, y]) => expr(x, y)), 'lalu') + ' disambung';
      const pm = op(['+', '-']);
      if (pm) {
        const day = (x, y) => (T[x].up === 'JULIANDAY' && T[x + 1].close === y - 1 ? expr(x + 2, y - 1) : null);
        const [l, r] = [day(i, pm), day(pm + 1, j)];
        if (l && r && T[pm].v === '-') return `selisih hari dari ${r} ke ${l}`;
        return `${expr(i, pm)} ${T[pm].v === '-' ? 'dikurangi' : 'ditambah'} ${expr(pm + 1, j)}`;
      }
      const md = op(['*', '/', '%']);
      if (md) return `${expr(i, md)} ${{ '*': '×', '/': '÷', '%': 'sisa bagi' }[T[md].v]} ${expr(md + 1, j)}`;
      if (over !== undefined && over + 2 <= j) return windowText(i, over, j);
      if (T[i].type === 'word' && T[i + 1].v === '(' && T[i + 1].close === j - 1) return fnText(T[i].up, i, j);
      return code(i, j);
    }
    function caseText(i, j) {
      const marks = [];
      let depth = 0;
      for (let k = i + 1; k < j - 1; k = next(k)) {
        if (T[k].up === 'CASE') depth++;
        else if (T[k].up === 'END') depth--;
        else if (!depth && ['WHEN', 'THEN', 'ELSE'].includes(T[k].up)) marks.push(k);
      }
      const base = marks.length && marks[0] > i + 1 ? expr(i + 1, marks[0]) : '';
      const part = []; let when = '';
      marks.forEach((k, n) => {
        const end = n + 1 < marks.length ? marks[n + 1] : j - 1;
        if (T[k].up === 'WHEN') when = base ? `${base} sama dengan ${expr(k + 1, end)}` : cond(k + 1, end);
        else if (T[k].up === 'THEN') part.push(`${expr(k + 1, end)} kalau ${when}`);
        else part.push(`selain itu ${expr(k + 1, end)}`);
      });
      return part.join('; ');
    }
    const FMT = { '%Y': 'tahun', '%m': 'bulan', '%d': 'tanggal', '%Y-%m': 'tahun dan bulan', '%w': 'nomor hari', '%H': 'jam', '%Y-%m-%d': 'tanggal' };
    const UNIT = { day: 'hari', days: 'hari', month: 'bulan', months: 'bulan', year: 'tahun', years: 'tahun', hour: 'jam', hours: 'jam' };
    function fnText(f, i, j) {
      const A = commas(i + 2, j - 1);
      const x = (n) => (A[n] ? expr(A[n][0], A[n][1]) : '');
      const lit = (n) => (A[n] && A[n][1] - A[n][0] === 1 && T[A[n][0]].type === 'str' ? T[A[n][0]].v.slice(1, -1) : null);
      if (f === 'COUNT') {
        if (!A.length || T[A[0][0]].v === '*') return 'jumlah baris';
        if (T[A[0][0]].up === 'DISTINCT') return `banyaknya ${expr(A[0][0] + 1, A[0][1])} yang berbeda`;
        return `banyaknya ${x(0)} yang terisi`;
      }
      if (A[0] && T[A[0][0]].up === 'DISTINCT') return code(i, j);
      switch (f) {
        case 'SUM': case 'TOTAL': return `total ${x(0)}`;
        case 'AVG': return `rata-rata ${x(0)}`;
        case 'MIN': return A.length > 1 ? `yang terkecil dari ${list(A.map((_, n) => x(n)))}` : `${x(0)} terkecil`;
        case 'MAX': return A.length > 1 ? `yang terbesar dari ${list(A.map((_, n) => x(n)))}` : `${x(0)} terbesar`;
        case 'ROUND': return `${x(0)}, dibulatkan${A[1] && x(1) !== '0' ? ` sampai ${x(1)} angka di belakang koma` : ''}`;
        case 'COALESCE': case 'IFNULL': case 'ISNULL': case 'NVL': return `${x(0)}, atau ${list(A.slice(1).map((_, n) => x(n + 1)), 'atau')} kalau kosong`;
        case 'UPPER': return `${x(0)} dalam huruf besar`;
        case 'LOWER': return `${x(0)} dalam huruf kecil`;
        case 'TRIM': return `${x(0)} tanpa spasi di tepinya`;
        case 'LENGTH': return `panjang teks ${x(0)}`;
        case 'ABS': return `${x(0)} tanpa tanda minus`;
        case 'GROUP_CONCAT': case 'STRING_AGG': return `${x(0)} yang digabung jadi satu teks`;
        case 'NULLIF': return `${x(0)}, dikosongkan kalau nilainya ${x(1)}`;
        case 'REPLACE': return `${x(0)} dengan ${x(1)} diganti ${x(2)}`;
        case 'SUBSTR': case 'SUBSTRING': return A[2] ? `${x(2)} huruf ${x(0)} mulai huruf ke-${x(1)}` : `${x(0)} mulai huruf ke-${x(1)}`;
        case 'INSTR': return `posisi ${x(1)} di dalam ${x(0)}`;
        case 'STRFTIME': return FMT[lit(0)] && A[1] ? `${FMT[lit(0)]} dari ${x(1)}` : code(i, j);
        case 'DATE': {
          const base = lit(0) === 'now' ? 'hari ini' : x(0);
          const m = /^([+-]?\d+) (\w+)$/.exec(lit(1) || '');
          if (A.length === 2 && m && UNIT[m[2]]) return `${Math.abs(m[1])} ${UNIT[m[2]]} ${m[1][0] === '-' ? 'sebelum' : 'setelah'} ${base}`;
          return A.length === 1 ? `tanggal ${base}` : code(i, j);
        }
        case 'CAST': {
          const as = tops(i + 2, j - 1, (t) => t.up === 'AS')[0];
          return as ? `${expr(i + 2, as)} yang diubah jadi ${{ INTEGER: 'bilangan bulat', INT: 'bilangan bulat', REAL: 'angka desimal', FLOAT: 'angka desimal', TEXT: 'teks', DATE: 'tanggal' }[T[as + 1].up] || `tipe ${T[as + 1].v}`}` : code(i, j);
        }
        default: return code(i, j);
      }
    }
    const order = (i, j) => commas(i, j).map(([x, y]) => {
      const nulls = tops(x, y, (t) => t.up === 'NULLS')[0]; const end = nulls || y;
      const last = T[end - 1].up; const dir = last === 'ASC' || last === 'DESC' ? 1 : 0;
      return { a: x, b: end - dir, desc: last === 'DESC' };
    });
    function windowText(i, over, j) {
      const f = T[i].up;
      const o = over + 1;
      const args = T[i + 1].v === '(' ? commas(i + 2, T[i + 1].close) : [];
      const arg = args[0] ? expr(args[0][0], args[0][1]) : '';
      const by = T[o].v === '(' ? tops(o + 1, T[o].close, (t) => t.up === 'PARTITION' || t.up === 'ORDER' || t.up === 'ROWS' || t.up === 'RANGE') : [];
      const seg = (w) => { const n = by.findIndex((k) => T[k].up === w); return n < 0 ? null : [by[n] + 2, by[n + 1] || T[o].close]; };
      const part = seg('PARTITION'); const ord = seg('ORDER');
      const word = {
        ROW_NUMBER: 'nomor urut', RANK: 'peringkat', DENSE_RANK: 'peringkat tanpa lompatan nomor', NTILE: `kelompok 1 sampai ${arg}`,
        LAG: `${arg} dari baris sebelumnya`, LEAD: `${arg} dari baris sesudahnya`, FIRST_VALUE: `${arg} pertama`, LAST_VALUE: `${arg} terakhir`,
      }[f] || (AGG.has(f) ? `${fnText(f, i, over)}${ord ? ' berjalan' : ''}` : code(i, over));
      const w = part ? ` di tiap ${list(commas(part[0], part[1]).map(([x, y]) => expr(x, y)))}` : AGG.has(f) && !ord ? ' dari semua baris' : '';
      const u = ord ? `, urut ${list(order(ord[0], ord[1]).map((x) => `${expr(x.a, x.b)} ${x.desc ? 'menurun' : 'menaik'}`), 'lalu')}` : '';
      return word + w + u;
    }

    /* ---- Syarat ---- */
    const CMP = { '=': 'sama dengan', '==': 'sama dengan', '<>': 'bukan', '!=': 'bukan', '>': 'lebih dari', '>=': 'minimal', '<': 'kurang dari', '<=': 'paling banyak' };
    function likeText(t) {
      const p = t.v.slice(1, -1); const core = p.replace(/^%|%$/g, '');
      if (t.type !== 'str' || /[%_]/.test(core) || !core) return `cocok dengan pola ${t.type === 'str' ? `“${p}”` : `\`${t.v}\``}`;
      return p.startsWith('%') && p.endsWith('%') ? `mengandung “${core}”` : p.endsWith('%') ? `diawali “${core}”` : p.startsWith('%') ? `diakhiri “${core}”` : `sama dengan “${core}”`;
    }
    /** AND milik BETWEEN bukan penghubung syarat. */
    const ands = (i, j) => { let open = 0; return tops(i, j, (t) => { if (t.up === 'BETWEEN') { open++; return false; } if (t.up === 'AND') { if (open) { open--; return false; } return true; } return false; }); };
    const splitAt = (i, j, ks) => { const out = []; let from = i; [...ks, j].forEach((k) => { if (k > from) out.push([from, k]); from = k + 1; }); return out; };
    function cond(i, j) {
      if (j <= i) return '';
      const ors = tops(i, j, (t) => t.up === 'OR');
      if (ors.length) return list(splitAt(i, j, ors).map(([x, y]) => cond(x, y)), 'atau');
      const an = ands(i, j);
      if (an.length) return splitAt(i, j, an).map(([x, y]) => (T[x].v === '(' && T[x].close === y - 1 && tops(x + 1, y - 1, (t) => t.up === 'OR').length ? `(${cond(x, y)})` : cond(x, y))).join(' dan ');
      if (T[i].v === '(' && T[i].close === j - 1 && !isSub(i)) return cond(i + 1, j - 1);
      if (T[i].up === 'NOT') return T[i + 1] && T[i + 1].up === 'EXISTS' ? `tidak ada baris di subquery ${subNo.get(i + 2) || ''}`.trim() : `bukan (${cond(i + 1, j)})`;
      if (T[i].up === 'EXISTS') return `ada baris di subquery ${subNo.get(i + 1) || ''}`.trim();
      const k = tops(i, j, (t) => CMP[t.v] || ['LIKE', 'ILIKE', 'GLOB', 'IN', 'BETWEEN', 'IS'].includes(t.up))[0];
      if (k === undefined || k === i) return expr(i, j);
      const no = T[k - 1].up === 'NOT'; const left = expr(i, no ? k - 1 : k); const tidak = no ? 'tidak ' : '';
      const { up } = T[k];
      if (CMP[T[k].v] && j - k === 2 && T[k + 1].up === 'NULL') return `${left} dibandingkan dengan NULL (tidak pernah cocok)`;
      if (CMP[T[k].v]) return `${left} ${CMP[T[k].v]} ${expr(k + 1, j)}`;
      if (up === 'IS') return T[k + 1] && T[k + 1].up === 'NOT' ? `${left} terisi` : `${left} kosong`;
      if (up === 'BETWEEN') {
        const and = tops(k + 1, j, (t) => t.up === 'AND')[0];
        return and ? `${left} ${tidak}di antara ${expr(k + 1, and)} dan ${expr(and + 1, j)}` : code(i, j);
      }
      if (up === 'IN') {
        const o = k + 1;
        if (!T[o] || T[o].v !== '(') return code(i, j);
        return isSub(o) ? `${left} ${no ? 'tidak ada' : 'ada'} di hasil subquery ${subNo.get(o) || ''}`.trim()
          : `${left} ${no ? 'bukan' : 'salah satu dari'} ${list(commas(o + 1, T[o].close).map(([x, y]) => expr(x, y)), no ? 'atau' : 'atau')}`;
      }
      return `${left} ${tidak}${T[k + 1] ? (j - k === 2 ? likeText(T[k + 1]) : `cocok dengan pola ${expr(k + 1, j)}`) : ''}`;
    }

    return { T, src, cut, next, isSub, tops, split, commas, expr, cond, order, ands, splitAt, subNo, code };
  }

  /* ---------- Susunan satu SELECT ---------- */
  function clausesOf(R, i, j) {
    const { T } = R; const at = R.tops(i, j, (t) => CLAUSE.includes(t.up)); const out = {};
    at.forEach((k, n) => {
      const w = T[k].up;
      if (out[w]) return;
      const from = k + (w === 'GROUP' || w === 'ORDER' ? (T[k + 1] && T[k + 1].up === 'BY' ? 2 : 1) : 1);
      const to = at[n + 1] || j;
      if (to <= from) throw new Bad(`Setelah ${w} belum ada isinya.`, T[k].a);
      out[w] = { k, from, to };
    });
    return out;
  }
  function selectItems(R, i, j) {
    const { T } = R;
    return R.commas(i, j).map(([a, b]) => {
      const as = R.tops(a, b, (t) => t.up === 'AS').pop();
      if (as && T[as + 1]) return { a, b: as, name: bare(T[as + 1]) };
      const p = T[b - 2];
      if (b - a > 1 && isName(T[b - 1]) && p && p.v !== '.' && (p.v === ')' || p.type !== 'op') && !isKw(p)) return { a, b: b - 1, name: bare(T[b - 1]) };
      return { a, b, name: '', col: b - a <= 3 && isName(T[b - 1]) ? bare(T[b - 1]) : '' };
    });
  }
  function tableRefs(R, i, j) {
    const { T } = R; const refs = [];
    const marks = R.tops(i, j, (t, k) => t.v === ',' || (t.up === 'JOIN') || (JOINMOD.has(t.up) && !JOINMOD.has((T[k - 1] || {}).up) && k > i));
    // LEFT dan JOIN sebagai satu pembuka: buang JOIN yang tepat didahului kata bantu.
    const starts = marks.filter((k) => !(T[k].up === 'JOIN' && JOINMOD.has((T[k - 1] || {}).up)));
    [i, ...starts].forEach((s, n, all) => {
      const end = all[n + 1] === undefined ? j : all[n + 1];
      let k = s; let kind = '';
      if (n) {
        if (T[k].v === ',') { kind = ','; k++; } else { const w = []; while (JOINMOD.has(T[k].up) || T[k].up === 'JOIN') { if (T[k].up !== 'OUTER') w.push(T[k].up); k++; if (!T[k]) break; } kind = w.join(' '); }
      }
      if (!T[k] || k >= end) throw new Bad(`Setelah ${kind || 'FROM'} belum ada nama tabelnya.`, T[s].a);
      const ref = { kind, a: s, b: end, at: k };
      if (T[k].v === '(') { ref.sub = R.isSub(k) ? k : null; ref.name = ''; k = T[k].close + 1; } else { ref.name = bare(T[k]); k++; while (T[k] && k < end && T[k].v === '.') { ref.name = bare(T[k + 1]); k += 2; } }
      if (k < end && T[k].up === 'AS') k++;
      if (k < end && isName(T[k])) { ref.alias = bare(T[k]); k++; }
      ref.id = ref.alias || ref.name;
      if (k < end && T[k].up === 'ON') ref.on = [k + 1, end];
      else if (k < end && T[k].up === 'USING') ref.using = [k + 2, T[k + 1].close];
      refs.push(ref);
    });
    return refs;
  }
  /** Pecah query menjadi CTE, cabang (UNION dkk.), dan urut/batas untuk keseluruhan. */
  function shape(R, i, j) {
    const { T } = R; const ctes = []; let recursive = false; let s = i;
    if (T[s].up === 'WITH') {
      s++;
      if (T[s] && T[s].up === 'RECURSIVE') { recursive = true; s++; }
      for (;;) {
        const nm = T[s]; const a = s;
        if (!isName(nm)) throw new Bad('Setelah WITH, tulis nama tabel sementaranya.', (nm || T[s - 1]).a);
        s++;
        if (T[s] && T[s].v === '(') s = T[s].close + 1;
        if (!T[s] || T[s].up !== 'AS' || !T[s + 1] || T[s + 1].v !== '(') throw new Bad(`Isi ${nm.v} ditulis seperti ini: ${nm.v} AS ( SELECT … ).`, nm.a);
        ctes.push({ name: bare(nm), a, from: s + 2, to: T[s + 1].close, end: T[s + 1].close + 1 });
        s = T[s + 1].close + 1;
        if (T[s] && T[s].v === ',') s++; else break;
      }
    }
    if (!T[s] || s >= j) throw new Bad('Setelah WITH, tulis SELECT yang memakai tabel sementaranya.', T[j - 1].a);
    const cuts = R.tops(s, j, (t) => !!SETOP[t.up]); const parts = []; let from = s;
    [...cuts, j].forEach((k) => { parts.push({ from, to: k, op: '' }); if (k < j) { const all = T[k + 1] && T[k + 1].up === 'ALL'; from = k + (all ? 2 : 1); parts[parts.length - 1].then = `${T[k].up}${all ? ' ALL' : ''}`; parts[parts.length - 1].opAt = k; } });
    parts.forEach((p) => { if (p.to <= p.from) throw new Bad('Di sini masih kurang satu SELECT.', T[Math.min(p.from, T.length - 1)].a); if (T[p.from].v === '(' && T[p.from].close === p.to - 1) { p.from++; p.to--; } });
    return { ctes, recursive, parts, from: s, to: j };
  }

  /* ---------- Penyusun penjelasan ---------- */
  const JOINTEXT = {
    JOIN: 'Hanya baris yang punya pasangan di kedua tabel yang ikut.',
    LEFT: 'Semua baris di sebelah kiri tetap ikut. Yang tidak punya pasangan diisi NULL.',
    RIGHT: 'Semua baris tabel yang baru digabung tetap ikut. Yang tidak punya pasangan diisi NULL.',
    FULL: 'Semua baris dari kedua sisi ikut. Yang tidak punya pasangan diisi NULL.',
    CROSS: 'Tiap baris dipasangkan dengan semua baris tabel ini.',
  };

  function explain(input, tables = {}) {
    const src = String(input || '').trim();
    const out = { ok: false, src, error: null, summary: '', pretty: [], text: '', blocks: [], notes: [], words: [], missing: [] };
    if (!src) return out;
    const all = scan(src);
    let T = all.filter((t) => t.type !== 'cm');
    while (T.length && T[T.length - 1].v === ';') T.pop();
    const semi = T.findIndex((t) => t.v === ';');
    if (semi > 0) { T = T.slice(0, semi); out.notes.push({ kind: 'info', text: 'Ada lebih dari satu query. Yang dijelaskan di sini hanya query pertama.' }); }
    const lintDb = () => {
      const words = [...new Set(T.filter((t) => t.type === 'word').map((t) => t.v.toLowerCase()))];
      return { ...tables, ...Object.fromEntries(out.missing.map((m) => [m.toLowerCase(), words])) };
    };
    const fixOf = (x) => (x && x.fix ? src.slice(0, x.fix.start) + x.fix.text + src.slice(x.fix.end) : undefined);
    try {
      if (!T.length) throw new Bad('Ini baru komentar. Tulis query-nya di bawah komentar itu.', 0);
      const smart = T.find((t) => /[‘’“”]/.test(t.v) && t.type === 'op');
      if (smart) throw Object.assign(new Bad("Tanda kutip miring tidak dikenali SQL. Pakai kutip lurus '.", smart.a), { fix: src.replace(/[‘’“”]/g, "'") });
      const first = T[0].up;
      if (!['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE', '('].includes(first)) {
        const hint = Lint.check(src, tables)[0];
        const known = /^(CREATE|DROP|ALTER|PRAGMA|EXPLAIN|TRUNCATE|MERGE|GRANT|BEGIN|COMMIT|ROLLBACK|SHOW|USE)$/.test(first);
        throw Object.assign(new Bad(known ? `Perintah ${first} belum bisa dijelaskan di sini. Yang bisa: SELECT, INSERT, UPDATE, dan DELETE.`
          : hint && hint.fix ? hint.msg : 'Ini belum berupa query. Query biasanya diawali SELECT, misalnya SELECT nama FROM pelanggan.', T[0].a), { fix: known ? undefined : fixOf(hint) });
      }
      // Kata kunci yang salah ketik mengubah arti seluruh query, jadi dibetulkan dulu sebelum dijelaskan.
      const typo = Lint.check(src, tables).find((x) => x.fix && /^(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|JOIN|ON|SET|VALUES)$/i.test(x.fix.text.trim()) && src.slice(x.fix.start, x.fix.end).trim());
      if (typo) throw Object.assign(new Bad(`Kata \`${src.slice(typo.fix.start, typo.fix.end).trim()}\` tidak dikenal. ${typo.msg}`, typo.fix.start), { fix: fixOf(typo) });
      const R = reader(src, T);
      build(R, out, tables);
      out.pretty = format(all.filter((t) => t.b <= T[T.length - 1].b || (t.type === 'cm' && semi < 0)));
      out.text = out.pretty.map((x) => x.s).join('');
      const other = [...new Set(T.filter((t) => OTHER[t.up] && t.type === 'word').map((t) => t.up))];
      other.forEach((w) => out.notes.push({ kind: 'info', text: `\`${w}\` dipakai di ${OTHER[w]}. Database contoh di Selaras (SQLite) tidak mengenalnya, jadi isi tabelnya tidak bisa ditampilkan.` }));
      if (!other.length && !T.some((t) => t.v === '::')) {
        const skip = out.missing.length ? /ada di beberapa tabel|di tabel .* yang belum dipakai/ : /^$/;
        Lint.check(src, lintDb()).filter((x) => !skip.test(x.msg)).slice(0, 4).reverse()
          .forEach((x) => out.notes.unshift({ kind: x.level === 'warn' ? 'awas' : 'salah', text: x.msg, fix: fixOf(x) }));
      } else out.foreign = true;
      const RANK = { salah: 0, awas: 1, info: 2 };
      out.notes.sort((a, b) => RANK[a.kind] - RANK[b.kind]);
      let n = 0;
      out.blocks.forEach((b) => b.steps.forEach((s) => { s.n = ++n; }));
      out.ok = true;
    } catch (e) {
      if (!(e instanceof Bad)) throw e;
      out.error = { msg: e.message, at: e.at || 0, fix: e.fix };
      out.blocks = []; out.notes = [];
    }
    return out;
  }

  function build(R, out, tables) {
    const { T } = R; const lower = (s) => String(s).toLowerCase();
    const has = Object.fromEntries(Object.entries(tables).map(([k, v]) => [lower(k), v]));
    const missing = new Set();
    const note = (kind, text, edit) => out.notes.push({ kind, text, fix: edit ? R.src.slice(0, edit[0]) + edit[2] + R.src.slice(edit[1]) : undefined });
    const raw = (i, j) => (j > i ? R.src.slice(T[i].a, T[j - 1].b).replace(/--[^\n]*/g, ' ') : '');
    let subs = 0;

    /**
     * Satu SELECT utuh. `ctx`: { pre, known: Set nama CTE, outer: Set alias luar, title, note, main }.
     * Mengembalikan kalimat ringkas dan menambahkan bloknya ke out.blocks.
     */
    function query(i, j, ctx) {
      const S = shape(R, i, j);
      let { pre } = ctx; const known = new Set(ctx.known);
      S.ctes.forEach((c, n) => {
        const last = S.ctes[n];
        const names = new Set([...known, ...(S.recursive ? [lower(c.name)] : [])]);
        const recursive = S.recursive && T.slice(c.from, c.to).some((t) => lower(t.v) === lower(c.name));
        if (recursive) {
          out.blocks.push({ title: `Tabel sementara \`${c.name}\``, note: 'Tabel ini memanggil dirinya sendiri: bagian sebelum UNION jadi baris awal, bagian sesudahnya diulang sampai tidak ada baris baru.',
            steps: [{ name: 'Isi tabel sementara', a: T[c.a].a, b: T[c.end - 1].b, code: R.cut(c.a, c.end), text: 'Hasilnya disimpan sementara, lalu dipakai seperti tabel biasa.', args: [],
              sql: `WITH RECURSIVE ${raw(S.ctes[0].a, last.end)} SELECT * FROM ${c.name}` }] });
        } else {
          query(c.from, c.to, { pre, known: names, outer: new Set(), title: `Tabel sementara \`${c.name}\``, note: 'Dihitung dulu dan diberi nama, lalu dipakai seperti tabel biasa.' });
        }
        known.add(lower(c.name));
        pre = `WITH ${S.recursive ? 'RECURSIVE ' : ''}${raw(S.ctes[0].a, last.end)} `;
        if (ctx.pre) pre = `${ctx.pre.trimEnd()}, ${raw(S.ctes[0].a, last.end)} `;
      });
      const inner = { ...ctx, pre, known };
      if (S.parts.length === 1) return single(S.parts[0].from, S.parts[0].to, { ...inner, title: ctx.title });

      // UNION dan kawan-kawan: tiap cabang dijelaskan, lalu digabung.
      const lastPart = S.parts[S.parts.length - 1]; const tail = clausesOf(R, lastPart.from, lastPart.to);
      const tailAt = Math.min(...['ORDER', 'LIMIT'].filter((w) => tail[w]).map((w) => tail[w].k), Infinity);
      const texts = S.parts.map((p, n) => single(p.from, p === lastPart ? Math.min(p.to, tailAt) : p.to, { ...inner, title: `${ctx.title ? `${ctx.title}, ` : ''}${ctx.title ? 'query' : 'Query'} ke-${n + 1}`, note: '', main: false }));
      const ops = S.parts.slice(0, -1);
      const T2 = { UNION: 'Hasil kedua query ditumpuk, lalu baris yang kembar dibuang.', 'UNION ALL': 'Hasil kedua query ditumpuk apa adanya, baris kembar tetap ada.', INTERSECT: 'Hanya baris yang ada di kedua hasil.', EXCEPT: 'Baris hasil pertama yang tidak ada di hasil kedua.' };
      const body = raw(S.from, Number.isFinite(tailAt) ? tailAt : S.to);
      const steps = [{ name: ops[0].then, a: T[ops[0].opAt].a, b: T[ops[0].opAt].b, code: [...new Set(ops.map((o) => o.then))].join(' dan '), text: [...new Set(ops.map((o) => T2[o.then] || T2.UNION))].join(' '), args: [], sql: `${pre}${body}` }];
      const top0 = clausesOf(R, S.parts[0].from, S.parts[0].to).SELECT;
      tailSteps(steps, tail, pre + body, top0 ? selectItems(R, top0.from + (/^(DISTINCT|ALL)$/.test(T[top0.from].up) ? 1 : 0), top0.to) : null);
      out.blocks.push({ title: 'Gabungkan hasilnya', note: '', steps });
      if (ops.some((o) => o.then === 'UNION')) note('info', 'UNION memeriksa dan membuang baris kembar. Kalau memang tidak ada yang kembar, UNION ALL lebih cepat.');
      return `Menumpuk hasil ${S.parts.length} query. ${texts[0]}`;
    }

    /** ORDER BY 1 berarti kolom pertama di SELECT. */
    const sortLabel = (x, items) => {
      const s = R.cut(x.a, x.b);
      const it = items && (/^\d+$/.test(s) ? items[Number(s) - 1] : null);
      return it ? (it.name ? `\`${it.name}\`` : R.expr(it.a, it.b)) : R.expr(x.a, x.b);
    };
    function tailSteps(steps, C, body, items) {
      let sql = body;
      if (C.ORDER) {
        const o = R.order(C.ORDER.from, C.ORDER.to);
        sql += ` ${raw(C.ORDER.k, C.ORDER.to)}`;
        const up = o.some((x) => !x.desc); const down = o.some((x) => x.desc);
        steps.push({ name: 'Urutkan', a: T[C.ORDER.k].a, b: T[C.ORDER.to - 1].b, code: R.cut(C.ORDER.k, C.ORDER.to),
          text: `Baris diurutkan menurut ${list(o.map((x) => `${sortLabel(x, items)} ${x.desc ? 'menurun' : 'menaik'}`), 'lalu')}. ${down ? 'Menurun: angka terbesar, tanggal terbaru, dan huruf Z di atas.' : ''}${down && up ? ' ' : ''}${up ? 'Menaik: angka terkecil, tanggal terlama, dan huruf A di atas.' : ''}`, args: [], sql });
      }
      if (C.LIMIT || C.OFFSET) {
        const L = C.LIMIT; const c = L ? R.commas(L.from, L.to) : [];
        const n = L ? R.cut(...c[c.length - 1]) : ''; const off = C.OFFSET ? R.cut(C.OFFSET.from, C.OFFSET.to) : c.length > 1 ? R.cut(...c[0]) : '';
        const a = (L || C.OFFSET).k; const b = Math.max(L ? L.to : 0, C.OFFSET ? C.OFFSET.to : 0);
        sql += ` ${raw(a, b)}`;
        steps.push({ name: 'Batasi jumlah baris', a: T[a].a, b: T[b - 1].b, code: R.cut(a, b), text: `${off ? `Lewati ${off} baris pertama, lalu ambil` : 'Ambil'} ${n ? `${n} baris` : 'sisanya'}${C.ORDER ? ' dari yang sudah terurut' : ''}.`, args: [], sql });
      }
    }

    function single(i, j, ctx) {
      const C = clausesOf(R, i, j);
      if (T[i].up === 'VALUES') { out.blocks.push({ title: ctx.title || '', note: '', steps: [{ name: 'Tulis baris langsung', a: T[i].a, b: T[j - 1].b, code: R.cut(i, j), text: 'Barisnya ditulis langsung, tidak diambil dari tabel.', args: [], sql: `${ctx.pre}${raw(i, j)}` }] }); return 'Baris yang ditulis langsung.'; }
      if (!C.SELECT) throw new Bad('Bagian ini belum punya SELECT.', T[i].a);
      const sf = C.SELECT.from; const distinct = T[sf].up === 'DISTINCT';
      let from0 = sf + (distinct || T[sf].up === 'ALL' ? 1 : 0);
      const topAt = T[from0] && T[from0].up === 'TOP' ? from0 : -1;
      if (topAt >= 0) from0 += T[from0 + 1] && T[from0 + 1].v === '(' ? T[from0 + 1].close - from0 + 1 : 2;
      if (from0 >= C.SELECT.to) throw new Bad('Setelah SELECT, tulis kolom yang ingin ditampilkan.', T[C.SELECT.k].a);
      const items = selectItems(R, from0, C.SELECT.to);
      const refs = C.FROM ? tableRefs(R, C.FROM.from, C.FROM.to) : [];
      const ids = new Set(refs.map((r) => lower(r.id)));
      const outer = new Set([...ctx.outer, ...ids]);

      /* Subquery dijelaskan lebih dulu karena memang dihitung lebih dulu. */
      const inFrom = new Set(refs.filter((r) => r.sub !== undefined && r.sub !== null).map((r) => r.sub));
      const seen = [];
      for (let k = i; k < j; k++) if (R.isSub(k)) { seen.push(k); k = T[k].close; }
      seen.forEach((k) => {
        const no = ++subs; R.subNo.set(k, no);
        const ref = refs.find((r) => r.sub === k);
        const own = new Set(); // tabel di dalam subquery itu sendiri
        for (let q = k; q < T[k].close; q++) if ((T[q].up === 'FROM' || T[q].up === 'JOIN' || T[q].v === ',') && isName(T[q + 1])) { own.add(lower(bare(T[q + 1]))); const al = T[q + 2] && T[q + 2].up === 'AS' ? T[q + 3] : T[q + 2]; if (isName(al)) own.add(lower(bare(al))); }
        let linked = false;
        for (let q = k; q < T[k].close; q++) if (T[q].v === '.' && isName(T[q - 1]) && !own.has(lower(bare(T[q - 1]))) && outer.has(lower(bare(T[q - 1])))) linked = true;
        query(k + 1, T[k].close, { pre: ctx.pre, known: ctx.known, outer, linked: linked || ctx.linked, sub: true,
          title: ref && ref.alias ? `Subquery ${no}, diberi nama \`${ref.alias}\`` : `Subquery ${no}`,
          note: linked ? 'Subquery ini memakai kolom dari query luar, jadi dihitung ulang untuk tiap baris.' : inFrom.has(k) ? 'Hasilnya dipakai seperti tabel.' : 'Dihitung lebih dulu, hasilnya dipakai query di bawah.' });
      });

      refs.forEach((r) => { if (r.name && !has[lower(r.name)] && !ctx.known.has(lower(r.name))) missing.add(r.name); });
      const steps = []; const run = (sql) => (ctx.linked ? null : `${ctx.pre}${sql}`);
      const fromTo = (b) => ` FROM ${raw(C.FROM.from, b)}`;

      /** Kolom untuk potret FROM, JOIN, dan WHERE: hanya yang disebut di query, diberi nama tabelnya. */
      const star = items.some((x) => T[x.b - 1].v === '*');
      const cols = (upto) => {
        const rs = refs.slice(0, upto);
        const picked = rs.map((r) => {
          const own = has[lower(r.name)];
          if (!own || ctx.known.has(lower(r.name))) return [`${r.id}.*`];
          const used = own.filter((c) => { for (let k = i; k < j; k++) { if (lower(bare(T[k])) === c && isName(T[k]) && (T[k - 1].v === '.' ? lower(bare(T[k - 2])) === lower(r.id) : true)) return true; } return false; });
          return (star || !used.length ? own : used).map((c) => `${r.id}.${c} AS "${rs.length > 1 ? `${r.id}.` : ''}${c}"`);
        }).flat();
        return refs.every((r) => r.id) ? picked.join(', ') : '*';
      };
      const refName = (r) => (r.name ? `\`${r.name}\`` : r.alias ? `\`${r.alias}\`` : 'hasil subquery');

      if (refs.length) {
        const r = refs[0];
        steps.push({ name: 'Ambil tabel', a: T[C.FROM.k].a, b: T[r.b - 1].b, code: `FROM ${R.cut(r.a, r.b)}`, text: `Mulai dari ${r.sub ? 'hasil subquery' : 'tabel'} ${refName(r)}.${r.alias && r.name ? ` Di query ini tabelnya dipanggil \`${r.alias}\`.` : ''}`, args: [], sql: run(`SELECT ${cols(1)}${fromTo(r.b)}`) });
        refs.slice(1).forEach((x, n) => {
          const type = x.kind.split(' ').find((w) => JOINTEXT[w]) || 'JOIN'; const comma = x.kind === ',';
          const onAt = x.on || x.using;
          steps.push({ name: comma ? 'Tambah tabel' : 'Gabungkan tabel', a: T[x.a].a, b: T[x.b - 1].b, code: R.cut(x.a, x.b),
            text: `${comma ? `Tabel ${refName(x)} ikut dipakai. Tiap baris dipasangkan dengan semua barisnya, lalu disaring di WHERE.` : `Tempelkan ${refName(x)}${x.alias && x.name ? ` (dipanggil \`${x.alias}\`)` : ''}${x.on ? `, dipasangkan lewat ${R.code(x.on[0], x.on[1])}` : x.using ? ` lewat kolom ${R.code(x.using[0], x.using[1])} yang sama` : ''}. ${x.kind.includes('NATURAL') ? 'Pasangannya dicari lewat semua kolom yang namanya sama. ' : ''}${!onAt && type === 'JOIN' && !x.kind.includes('NATURAL') ? JOINTEXT.CROSS : JOINTEXT[type]}`}`,
            args: [], sql: run(`SELECT ${cols(n + 2)}${fromTo(x.b)}`) });
        });
      }
      const base = C.FROM ? fromTo(C.FROM.to) : '';
      let where = '';
      if (C.WHERE) {
        where = ` ${raw(C.WHERE.k, C.WHERE.to)}`;
        const parts = R.tops(C.WHERE.from, C.WHERE.to, (t) => t.up === 'OR').length ? [] : R.splitAt(C.WHERE.from, C.WHERE.to, R.ands(C.WHERE.from, C.WHERE.to));
        steps.push({ name: 'Saring baris', a: T[C.WHERE.k].a, b: T[C.WHERE.to - 1].b, code: R.cut(C.WHERE.k, C.WHERE.to),
          text: parts.length > 1 ? 'Baris disimpan hanya kalau semua syarat ini terpenuhi:' : `Yang disimpan hanya baris dengan ${R.cond(C.WHERE.from, C.WHERE.to)}.`,
          args: parts.length > 1 ? parts.map(([x, y], n) => ({ label: `syarat ${n + 1}`, text: R.cond(x, y) })) : [], sql: run(`SELECT ${refs.length ? cols(refs.length) : '*'}${base}${where}`) });
      }
      const isAgg = (x) => { for (let k = x.a; k < x.b; k++) { if (R.isSub(k)) { k = T[k].close; continue; } if (AGG.has(T[k].up) && T[k + 1] && T[k + 1].v === '(' && (T[T[k + 1].close + 1] || {}).up !== 'OVER') return true; } return false; };
      const listSql = raw(from0, C.SELECT.to); let group = ''; let groupNames = [];
      if (C.GROUP) {
        const g = R.commas(C.GROUP.from, C.GROUP.to).map(([a, b]) => {
          const s = R.cut(a, b); const it = /^\d+$/.test(s) ? items[Number(s) - 1] : items.find((x) => x.name && lower(x.name) === lower(s));
          return it ? { sql: raw(it.a, it.b), label: it.name || it.col || R.cut(it.a, it.b), text: it.name ? `\`${it.name}\`` : R.expr(it.a, it.b) } : { sql: raw(a, b), label: s, text: R.expr(a, b) };
        });
        group = ` ${raw(C.GROUP.k, C.GROUP.to)}`; groupNames = g.map((x) => x.text);
        steps.push({ name: 'Kelompokkan', a: T[C.GROUP.k].a, b: T[C.GROUP.to - 1].b, code: R.cut(C.GROUP.k, C.GROUP.to), text: `Baris dengan ${list(groupNames)} yang sama dijadikan satu kelompok. Mulai dari sini, satu baris mewakili satu kelompok.`, args: [],
          sql: run(`SELECT ${g.map((x) => `${x.sql} AS "${x.label.replace(/"/g, '')}"`).join(', ')}, COUNT(*) AS "isi kelompok"${base}${where} GROUP BY ${g.map((x) => x.sql).join(', ')}`) });
      }
      let having = '';
      if (C.HAVING) {
        having = ` ${raw(C.HAVING.k, C.HAVING.to)}`;
        steps.push({ name: 'Saring kelompok', a: T[C.HAVING.k].a, b: T[C.HAVING.to - 1].b, code: R.cut(C.HAVING.k, C.HAVING.to), text: `Yang disimpan hanya kelompok dengan ${R.cond(C.HAVING.from, C.HAVING.to)}. HAVING menyaring setelah pengelompokan, WHERE sebelumnya.`, args: [], sql: run(`SELECT ${listSql}${base}${where}${group}${having}`) });
      }
      const win = C.WINDOW ? ` ${raw(C.WINDOW.k, C.WINDOW.to)}` : '';
      const agg = items.some(isAgg); const over = items.some((x) => R.tops(x.a, x.b, (t) => t.up === 'OVER').length);
      const plain = `${base}${where}${group}${having}${win}`;
      const desc = (x) => { const s = R.expr(x.a, x.b); return T[x.b - 1].v === '*' && x.b - x.a > 1 ? `semua kolom \`${bare(T[x.a])}\`` : s; };
      const simple = items.length === 1 && star;
      const asIs = !simple && items.every((x) => x.col && !x.name);
      steps.push({ name: 'Pilih kolom', a: T[C.SELECT.k].a, b: T[C.SELECT.to - 1].b, code: R.cut(C.SELECT.k, C.SELECT.to),
        text: `${agg && !C.GROUP ? 'Tanpa GROUP BY, semua baris dirangkum jadi satu. ' : ''}${over ? 'Kolom dengan OVER dihitung di sini, tanpa mengurangi jumlah baris. ' : ''}${simple ? 'Semua kolom ditampilkan.' : `Hasilnya punya ${items.length} kolom${star ? ' atau lebih' : ''}: ${asIs ? `${list(items.map((x) => `\`${x.col}\``))}.` : ''}`}`.trim(),
        args: simple || asIs ? [] : items.map((x) => ({ label: x.name || x.col || R.cut(x.a, x.b), text: x.name || !x.col ? desc(x) : `langsung dari kolom ${desc(x)}` })), sql: run(`SELECT ${listSql}${plain}`) });
      let body = `SELECT ${listSql}${plain}`;
      if (distinct) {
        body = `SELECT DISTINCT ${listSql}${plain}`;
        steps.push({ name: 'Buang yang kembar', a: T[sf].a, b: T[sf].b, code: 'DISTINCT', text: 'Baris yang isinya sama persis hanya ditampilkan sekali.', args: [], sql: run(body) });
      }
      const at = steps.length;
      tailSteps(steps, C, body, items);
      if (topAt >= 0) steps.push({ name: 'Batasi jumlah baris', a: T[topAt].a, b: T[from0 - 1].b, code: R.cut(topAt, from0), text: `Ambil ${R.cut(topAt + 1, from0).replace(/[()]/g, '')} baris${C.ORDER ? ' dari yang sudah terurut' : ''}. Di SQLite, MySQL, dan PostgreSQL ditulis \`LIMIT\` di akhir query.`, args: [], sql: null });
      steps.slice(at).forEach((s) => { s.sql = s.sql && run(s.sql); });
      out.blocks.push({ title: ctx.title || '', note: ctx.note || '', steps });

      /* ---- Hal yang sering keliru ---- */
      if (star && ctx.main && C.FROM && !ctx.sub) note('info', '`SELECT *` mengambil semua kolom. Untuk laporan, sebut kolom yang perlu saja supaya mudah dibaca.');
      if (C.LIMIT && !C.ORDER) note('awas', '`LIMIT` tanpa `ORDER BY`: baris mana yang terambil tidak dijamin. Tambahkan `ORDER BY` kalau maksudnya yang terbesar atau terbaru.');
      refs.filter((r) => /^(LEFT|FULL)/.test(r.kind)).forEach((r) => {
        if (C.WHERE && !R.tops(C.WHERE.from, C.WHERE.to, (t) => t.up === 'OR').length) {
          const bad = R.splitAt(C.WHERE.from, C.WHERE.to, R.ands(C.WHERE.from, C.WHERE.to)).find(([a, b]) => T[a + 1] && T[a + 1].v === '.' && lower(bare(T[a])) === lower(r.id) && !T.slice(a, b).some((t) => t.up === 'IS'));
          if (bad) note('awas', `Syarat ${R.code(bad[0], bad[1])} ada di \`WHERE\`, jadi baris tanpa pasangan ikut terbuang dan \`LEFT JOIN\` berlaku seperti \`JOIN\` biasa. Kalau barisnya harus tetap ada, pindahkan syarat itu ke bagian \`ON\`.`);
        }
        if (C.GROUP) for (let k = from0; k < C.SELECT.to; k++) if (T[k].up === 'COUNT' && T[k + 2] && T[k + 2].v === '*') { note('awas', `\`COUNT(*)\` menghitung baris, termasuk baris yang tidak punya pasangan, jadi hasil terkecilnya 1. Untuk mendapat 0, hitung kolom dari \`${r.id}\`, misalnya \`COUNT(${r.id}.id)\`.`); break; }
      });
      for (let k = i; k < j; k++) if (T[k].up === 'IN' && T[k - 1].up === 'NOT' && R.isSub(k + 1)) note('awas', '`NOT IN` dengan subquery: kalau subquery itu menghasilkan satu saja nilai NULL, hasilnya kosong semua. Saring dulu dengan `IS NOT NULL`, atau pakai `NOT EXISTS`.');
      if (C.WHERE) {
        const w = C.WHERE;
        if (R.tops(w.from, w.to, (t) => t.up === 'OR').length && R.ands(w.from, w.to).length) note('awas', '`AND` dikerjakan lebih dulu daripada `OR`. Beri kurung di bagian yang harus dibaca sebagai satu syarat.');
      }
      if (refs.some((r) => r.kind === ',') && !C.WHERE) note('awas', 'Dua tabel ditulis dengan koma tanpa syarat, jadi tiap baris dipasangkan dengan semua baris tabel lain.');

      /* ---- Ringkasan ---- */
      const short = (s) => s.replace(/`[\w$]+\.([\w$*]+)`/g, '`$1`');
      const name = (x) => (x.name ? `\`${x.name}\`${R.cut(x.a, x.b).length < 60 && !T.slice(x.a, x.b).some((t) => t.up === 'CASE' || t.up === 'OVER' || t.up === 'SELECT') ? ` (${short(desc(x))})` : ''}` : short(desc(x)));
      const shown = items.slice(0, 4).map(name); if (items.length > 4) shown.push(`${items.length - 4} kolom lain`);
      let s = `Menampilkan ${distinct ? 'nilai unik ' : ''}${list(shown)}`;
      if (refs.length) s += ` dari ${refName(refs[0])}${refs.length > 1 ? ` yang digabung dengan ${list(refs.slice(1).map(refName))}` : ''}`;
      s += '.';
      const more = [];
      if (C.WHERE) more.push(`hanya baris dengan ${short(R.cond(C.WHERE.from, C.WHERE.to))}`);
      if (C.GROUP) more.push(`dirangkum per ${short(list(groupNames))}`);
      if (C.HAVING) more.push(`kelompok dengan ${short(R.cond(C.HAVING.from, C.HAVING.to))} saja`);
      if (C.ORDER) more.push(`diurutkan menurut ${list(R.order(C.ORDER.from, C.ORDER.to).map((x) => `${short(sortLabel(x, items))} ${x.desc ? 'menurun' : 'menaik'}`), 'lalu')}`);
      if (C.LIMIT) more.push(`diambil ${R.cut(C.LIMIT.from, C.LIMIT.to).split(',').pop().trim()} baris${C.ORDER ? ' teratas' : ''}`);
      if (topAt >= 0) more.push(`diambil ${R.cut(topAt + 1, from0).replace(/[()]/g, '')} baris${C.ORDER ? ' teratas' : ''}`);
      if (more.length) { const m = more.join(', '); s += ` ${m[0].toUpperCase()}${m.slice(1)}.`; }
      return s;
    }

    /** INSERT, UPDATE, DELETE. */
    function change() {
      const op = T[0].up; const nameAt = op === 'UPDATE' ? 1 : 2; const t = T[nameAt];
      if (!isName(t)) throw new Bad(`Setelah ${op === 'INSERT' ? 'INSERT INTO' : op === 'DELETE' ? 'DELETE FROM' : 'UPDATE'}, tulis nama tabelnya.`, T[0].a);
      const name = bare(t); if (!has[lower(name)]) missing.add(name);
      const w = R.tops(0, T.length, (x) => x.up === 'WHERE')[0]; const end = T.length; const steps = [];
      const syarat = w ? R.cond(w + 1, end) : '';
      if (op === 'INSERT') {
        const sel = R.tops(nameAt, end, (x) => x.up === 'SELECT' || x.up === 'WITH')[0]; const val = R.tops(nameAt, end, (x) => x.up === 'VALUES')[0];
        const cols = T[nameAt + 1] && T[nameAt + 1].v === '(' ? R.commas(nameAt + 2, T[nameAt + 1].close).map(([a, b]) => R.cut(a, b)) : has[lower(name)] || [];
        if (sel) {
          const s = query(sel, end, { pre: '', known: new Set(), outer: new Set(), title: 'Baris yang akan ditambahkan', note: '' });
          out.blocks.push({ title: 'Simpan ke tabel', note: '', steps: [{ name: 'Tambahkan baris', a: T[0].a, b: T[nameAt].b, code: R.cut(0, sel), text: `Semua baris hasil SELECT ditambahkan ke tabel \`${name}\`.`, args: [], sql: null }] });
          return `Menambah baris ke \`${name}\` dari hasil SELECT. ${s}`;
        }
        if (!val) throw new Bad('Setelah nama tabel, tulis VALUES lalu isi barisnya.', T[nameAt].a);
        const rows = R.commas(val + 1, end); const one = rows[0]; const vals = T[one[0]].v === '(' ? R.commas(one[0] + 1, T[one[0]].close) : [];
        if (cols.length && vals.length !== cols.length) note('salah', `Ada ${cols.length} kolom, tetapi ${vals.length} nilai. Jumlahnya harus sama.`);
        steps.push({ name: 'Tambahkan baris', a: T[0].a, b: T[end - 1].b, code: R.cut(0, end), text: `${rows.length} baris baru ditambahkan ke \`${name}\`.${rows.length > 1 ? ' Isi baris pertama:' : ' Isinya:'}`, args: vals.map(([a, b], n) => ({ label: cols[n] || `nilai ${n + 1}`, text: R.expr(a, b) })), sql: null });
        out.blocks.push({ title: '', note: '', steps });
        return `Menambahkan ${rows.length} baris ke tabel \`${name}\`.`;
      }
      const whereSql = w ? ` ${raw(w, end)}` : '';
      steps.push({ name: 'Cari barisnya', a: w ? T[w].a : T[0].a, b: w ? T[end - 1].b : T[nameAt].b, code: w ? R.cut(w, end) : name, text: w ? `Yang kena hanya baris \`${name}\` dengan ${syarat}.` : `Tidak ada WHERE, jadi semua baris \`${name}\` kena.`, args: [], sql: `SELECT * FROM ${name}${whereSql}` });
      if (!w) note('awas', `Tanpa \`WHERE\`, semua baris di \`${name}\` ${op === 'UPDATE' ? 'ikut berubah' : 'terhapus'}. Jalankan dulu SELECT dengan syarat yang sama untuk memastikan barisnya.`);
      if (op === 'DELETE') {
        steps.push({ name: 'Hapus', a: T[0].a, b: T[nameAt].b, code: R.cut(0, nameAt + 1), text: 'Baris yang ditemukan dihapus dari tabel. Kolomnya tetap ada.', args: [], sql: null });
        out.blocks.push({ title: '', note: '', steps });
        return `Menghapus ${w ? `baris \`${name}\` dengan ${syarat}` : `semua baris di \`${name}\``}.`;
      }
      const set = R.tops(0, end, (x) => x.up === 'SET')[0];
      if (!set) throw new Bad('Setelah nama tabel, tulis SET lalu kolom yang diubah.', T[nameAt].a);
      const parts = R.commas(set + 1, w || end).map(([a, b]) => { const e = R.tops(a, b, (x) => x.v === '=')[0]; if (!e) throw new Bad('Isi baru ditulis seperti ini: kolom = nilai.', T[a].a); return { label: R.cut(a, e), text: `jadi ${R.expr(e + 1, b)}` }; });
      steps.push({ name: 'Isi nilai baru', a: T[set].a, b: T[(w || end) - 1].b, code: R.cut(set, w || end), text: 'Kolom ini diganti isinya:', args: parts, sql: null });
      out.blocks.push({ title: '', note: '', steps });
      return `Mengubah ${list(parts.map((p) => `\`${p.label}\` ${p.text}`))} ${w ? `untuk baris \`${name}\` dengan ${syarat}` : `di semua baris \`${name}\``}.`;
    }

    out.summary = ['INSERT', 'UPDATE', 'DELETE'].includes(T[0].up) ? change()
      : query(0, T.length, { pre: '', known: new Set(), outer: new Set(), title: '', note: '', main: true });
    const lastBlock = out.blocks[out.blocks.length - 1];
    if (out.blocks.length > 1 && !lastBlock.title) lastBlock.title = 'Query utama';
    out.missing = [...missing];
    out.words = glossary(T);
    const once = new Set();
    out.notes = out.notes.filter((n) => !once.has(n.text) && once.add(n.text));
  }

  /* ---------- Daftar perintah yang dipakai, dengan pelajarannya ---------- */
  const LESSON = {
    SELECT: 'select', WHERE: 'where', AND: 'and-or', OR: 'and-or', BETWEEN: 'and-or', IN: 'subquery-in', LIKE: 'like', DISTINCT: 'unik', 'ORDER BY': 'urut', LIMIT: 'urut', 'GROUP BY': 'group-by', HAVING: 'having',
    JOIN: 'inner-join', 'INNER JOIN': 'inner-join', 'LEFT JOIN': 'left-join', CASE: 'case', WITH: 'cte', UNION: 'union', 'UNION ALL': 'union', 'IS NULL': 'null', 'IS NOT NULL': 'null', OVER: 'rank', 'PARTITION BY': 'nomor',
    COUNT: 'agregat', SUM: 'agregat', AVG: 'agregat', MIN: 'agregat', MAX: 'agregat', ROUND: 'persen', COALESCE: 'coalesce', IFNULL: 'coalesce', STRFTIME: 'tanggal-bulan', DATE: 'tanggal-tambah', JULIANDAY: 'tanggal-selisih',
    UPPER: 'teks-rapi', LOWER: 'teks-rapi', TRIM: 'teks-rapi', SUBSTR: 'teks-potong', LENGTH: 'teks-potong', RANK: 'rank', DENSE_RANK: 'rank', ROW_NUMBER: 'nomor', LAG: 'lag', LEAD: 'lag',
  };
  const PHRASE = Object.fromEntries(Lint.PHRASES);
  const EASY = new Set(['AS', 'ON', 'BY', 'ASC', 'DESC', 'NULL', 'WHEN', 'THEN', 'ELSE', 'END', 'FROM']);
  function glossary(T) {
    const out = new Map();
    const add = (w, d) => { if (d && !EASY.has(w) && !out.has(w)) out.set(w, { w, d, lesson: LESSON[w] || '' }); };
    for (let i = 0; i < T.length; i++) {
      if (T[i].type !== 'word') continue;
      const three = T.slice(i, i + 3).map((t) => t.up).join(' '); const two = T.slice(i, i + 2).map((t) => t.up).join(' ');
      if (PHRASE[three]) { add(three, PHRASE[three]); i += 2; } else if (PHRASE[two]) { add(two, PHRASE[two]); i += 1; } else if (T[i + 1] && T[i + 1].v === '(' && Lint.FN[T[i].up]) add(T[i].up, Lint.FN[T[i].up]); else if (WORDS.has(T[i].up)) add(T[i].up, PHRASE[T[i].up]);
    }
    return [...out.values()];
  }

  /* ---------- Perapi: satu bagian per baris, kata kunci huruf besar ---------- */
  const TIGHT = new Set(['.', '::']);
  const BREAKS = new Set(['SELECT', 'FROM', 'WHERE', 'GROUP', 'HAVING', 'WINDOW', 'ORDER', 'LIMIT', 'UNION', 'INTERSECT', 'EXCEPT', 'SET', 'VALUES']);
  function format(T) {
    const out = []; const stack = [{ q: true, ind: 0, cl: '', between: 0 }];
    const top = () => stack[stack.length - 1];
    const real = T.filter((t) => t.type !== 'cm');
    // Daftar SELECT dipecah per baris hanya kalau panjang.
    const long = new Set();
    T.forEach((t, i) => {
      if (t.up !== 'SELECT') return;
      let d = 0; let len = 0;
      for (let k = i + 1; k < T.length; k++) { if (T[k].v === '(') d++; if (T[k].v === ')' && --d < 0) break; if (!d && T[k].up === 'FROM') break; len += T[k].v.length + 1; }
      if (len > 48) long.add(t);
    });
    let prev = null; let prev2 = null; let nl = null; let line = 0;
    const push = (s, t) => { if (nl !== null && out.length) { out.push({ s: `\n${' '.repeat(nl)}`, t: 'ws' }); line = nl; } else if (t.gap) out.push({ s: ' ', t: 'ws' }); nl = null; out.push({ s, a: t.a, t: t.kind }); };
    T.forEach((t, i) => {
      const c = top();
      if (t.type === 'cm') { if (out.length) nl = c.ind; push(t.v.trimEnd(), { a: t.a, kind: 'cm' }); nl = c.ind; prev = null; return; }
      const nx = real[real.indexOf(t) + 1];
      const fnCall = t.type === 'word' && nx && nx.v === '(' && (Lint.FN[t.up] || OTHER[t.up]) && !['IN', 'AS', 'OVER'].includes(t.up);
      const kw = isKw(t) && !fnCall;
      const s = kw || fnCall ? t.up : t.v;
      if (t.v === ')') { stack.pop(); if (c.q) nl = c.back; }
      const k = top();
      if (kw && k.q && t.v !== ')') {
        const joinStart = (JOINMOD.has(t.up) || t.up === 'JOIN') && !(prev && JOINMOD.has(prev.up));
        if (BREAKS.has(t.up) || joinStart) { if (out.length && !(t.up === 'SELECT' && prev && prev.v === '(') && !(prev && prev.up === 'DELETE')) nl = k.ind; k.cl = joinStart ? 'JOIN' : t.up; }
        else if (t.up === 'BETWEEN') k.between++;
        else if (t.up === 'AND' && k.between) k.between--;
        else if ((t.up === 'AND' || t.up === 'OR') && (k.cl === 'WHERE' || k.cl === 'HAVING') && !k.cs) nl = k.ind + 2;
        if (t.up === 'CASE') k.cs = (k.cs || 0) + 1;
        if (t.up === 'END' && k.cs) k.cs--;
      }
      const noGap = !prev || prev.v === '(' || t.v === ',' || t.v === ')' || t.v === ';' || TIGHT.has(t.v) || TIGHT.has(prev.v)
        || (t.v === '(' && prev.type !== 'op' && !(isKw(prev) && !prev.fn) && !(prev2 && prev2.up === 'INTO')) || prev.unary;
      push(s, { a: t.a, gap: !noGap, kind: kw ? 'kw' : fnCall ? 'fn' : t.type === 'op' ? 'op' : t.type });
      t.fn = fnCall;
      t.unary = (t.v === '-' || t.v === '+') && (!prev || (prev.type === 'op' && prev.v !== ')') || isKw(prev));
      if (t.v === '(') {
        const q = nx && (nx.up === 'SELECT' || nx.up === 'WITH');
        const at = nl === null ? line : nl;
        stack.push({ q, ind: at + 2, back: at, cl: '', between: 0 });
        if (q) nl = at + 2;
      }
      if (t.v === ',' && k.q) { if ((k.cl === 'SELECT' && k.long)) nl = k.ind + 2; else if (k.cl === '') nl = k.ind; }
      if (t.up === 'SELECT') { k.long = long.has(t); if (k.long && nx && nx.up !== 'DISTINCT') nl = k.ind + 2; }
      if (t.up === 'DISTINCT' && k.long && prev && prev.up === 'SELECT') nl = k.ind + 2;
      prev2 = prev; prev = t;
    });
    return out;
  }

  global.SqlExplain = { explain };
})(typeof window !== 'undefined' ? window : globalThis);
