/*
 * Pemeriksa SQL untuk editor Selaras: menandai salah ketik, koma, kutip, nama kolom,
 * dan urutan perintah saat pengguna mengetik, dengan penjelasan bahasa Indonesia.
 *
 *   SqlLint.tables(schema)        -> { nama_tabel: [kolom, ...] }
 *   SqlLint.check(query, tables)  -> [{ start, end, line, level, msg, fix? }]
 *   SqlLint.paint(query, issues)  -> HTML berwarna untuk lapisan di belakang textarea
 *   SqlLint.suggest(query, kursor, tables) -> saran perintah, fungsi, tabel, dan kolom
 *   SqlLint.explain(pesan, tables)-> terjemahan pesan error SQLite
 */
(function (global) {
  'use strict';

  const KEYWORDS = new Set(('SELECT DISTINCT ALL FROM WHERE AND OR NOT IN LIKE GLOB IS NULL ORDER GROUP BY HAVING LIMIT OFFSET ASC DESC AS ON USING INNER LEFT RIGHT FULL OUTER CROSS NATURAL JOIN '
    + 'CASE WHEN THEN ELSE END WITH RECURSIVE OVER PARTITION ROWS RANGE GROUPS BETWEEN UNBOUNDED PRECEDING FOLLOWING CURRENT ROW UNION INTERSECT EXCEPT EXISTS VALUES WINDOW FILTER CAST COLLATE NOCASE ESCAPE NULLS FIRST LAST TRUE FALSE INTEGER REAL TEXT NUMERIC BLOB CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP '
    + 'INSERT INTO UPDATE SET DELETE CREATE TABLE VIEW INDEX DROP ALTER ADD COLUMN RENAME TO PRIMARY FOREIGN KEY REFERENCES UNIQUE CHECK DEFAULT AUTOINCREMENT RETURNING CONFLICT EXPLAIN BEGIN COMMIT ROLLBACK').split(' '));
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TOTAL', 'GROUP_CONCAT', 'STRING_AGG', 'MEDIAN', 'MODE', 'STDEV', 'VARIANCE', 'LOWER_QUARTILE', 'UPPER_QUARTILE', 'JSON_GROUP_ARRAY', 'JSON_GROUP_OBJECT']);
  const FUNCS = new Set(AGG); // dilengkapi dari FN di bawah
  // Kata yang paling sering salah ketik; dicek lebih dulu sebelum sebuah kata dianggap alias.
  const MAIN = ['SELECT', 'DISTINCT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'JOIN', 'INNER', 'LEFT', 'BETWEEN', 'UNION', 'PARTITION', 'LIKE', 'DESC', 'WHEN', 'THEN', 'ELSE'];
  const RANK = { SELECT: 1, FROM: 2, WHERE: 3, GROUP: 4, HAVING: 5, ORDER: 6, LIMIT: 7 };
  const SETOP = new Set(['UNION', 'INTERSECT', 'EXCEPT']);
  const BREAK = new Set([...Object.keys(RANK), ...SETOP, 'JOIN', 'INNER', 'LEFT', 'CROSS', 'ON']);

  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  /** Jarak ketik (Damerau-Levenshtein): huruf tertukar dihitung satu kesalahan. */
  function dist(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function nearest(word, list, cap) {
    const w = word.toLowerCase();
    const max = cap || (w.length > 5 ? 2 : 1);
    let best = null; let bd = max + 1;
    for (const x of list) { const k = dist(w, x.toLowerCase()); if (k < bd) { bd = k; best = x; } }
    return best;
  }

  function tables(schema) {
    const out = {};
    for (const m of String(schema).matchAll(/CREATE TABLE (\w+)\s*\(([\s\S]*?)\);/gi)) {
      out[m[1].toLowerCase()] = m[2].replace(/\([^()]*\)/g, '').split(',').map((s) => s.trim().split(/\s+/)[0].toLowerCase())
        .filter((c) => c && !/^(primary|foreign|unique|check|constraint)$/.test(c));
    }
    return out;
  }

  const TOKEN = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*(?:'|$))|("[^"\n]*(?:"|(?=\n)|$))|([‘’“”])|(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(\|\||<>|!=|<=|>=|==|[^\s])/g;
  const TYPES = ['cm', 'str', 'dq', 'smart', 'num', 'word', 'op'];
  function scan(text) {
    return [...text.matchAll(TOKEN)].map((m) => {
      const type = TYPES[m.slice(1).findIndex((x) => x !== undefined)];
      return { type, v: m[0], up: type === 'word' ? m[0].toUpperCase() : m[0], start: m.index, end: m.index + m[0].length };
    });
  }

  function check(text, db) {
    const issues = [];
    const add = (t, msg, fix, level = 'error') => issues.push({ start: t.start, end: t.end, line: text.slice(0, t.start).split('\n').length, level, msg, ...(fix ? { fix } : {}) });
    const swap = (t, label, to) => ({ label, start: t.start, end: t.end, text: to });
    const T = scan(text).filter((t) => t.type !== 'cm');
    if (!T.length) return issues;

    T.forEach((t) => {
      if (t.type === 'smart') add(t, 'Tanda kutip miring (‘ ’ “ ”) tidak dikenali SQL. Pakai kutip lurus \'.', swap(t, "Ganti jadi '", "'"));
      if (t.type === 'str' && (t.v.length < 2 || !t.v.endsWith("'"))) add({ start: t.start, end: t.start + 1 }, 'Tanda kutip ini belum ditutup.');
      if (t.type === 'dq') add(t, 'Teks di SQL memakai kutip satu, bukan kutip dua.', t.v.length > 1 && t.v.endsWith('"') ? swap(t, 'Ganti kutipnya', `'${t.v.slice(1, -1)}'`) : null);
    });

    // Kurung dan CASE ... END
    const open = []; const cases = [];
    T.forEach((t) => {
      if (t.v === '(') open.push(t);
      else if (t.v === ')' && !open.pop()) add(t, 'Kurung tutup ini tidak punya pasangan.', swap(t, 'Hapus', ''));
      else if (t.up === 'CASE') cases.push(t);
      else if (t.up === 'END') cases.pop();
    });
    open.forEach((t) => add(t, 'Kurung ini belum ditutup. Tambahkan ) di akhir bagiannya.'));
    cases.forEach((t) => add(t, 'CASE belum ditutup dengan END.'));

    const first = T[0];
    if (first.up !== 'SELECT' && first.up !== 'WITH') {
      const guess = first.type === 'word' && nearest(first.v, ['SELECT', 'WITH']);
      if (guess) add(first, `Maksudnya ${guess}?`, swap(first, `Ganti jadi ${guess}`, guess));
      else if (!/^(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|PRAGMA|EXPLAIN|REPLACE|VALUES|BEGIN|COMMIT)$/.test(first.up)) add(first, 'Query biasanya dimulai dengan SELECT.');
      return issues.sort((a, b) => a.start - b.start);
    }

    /* ---- Nama: tabel, alias, CTE, judul kolom ---- */
    const known = (t) => t && t.type === 'word' && (KEYWORDS.has(t.up) || (FUNCS.has(t.up)));
    const isWord = (t) => t && t.type === 'word' && !KEYWORDS.has(t.up);
    const typo = (t) => (t.v.length >= 4 && !allCols.has(t.v.toLowerCase()) && !db[t.v.toLowerCase()] ? nearest(t.v, MAIN, 1) : null);
    const allCols = new Set(Object.values(db).flat());
    const ctes = new Set(); const alias = new Map(); const labels = new Set(); const used = new Set();
    const role = new Map(); // indeks token -> 'table' | 'alias' | 'skip'

    T.forEach((t, i) => {
      if (isWord(t) && T[i + 1] && T[i + 1].up === 'AS' && T[i + 2] && T[i + 2].v === '(') { ctes.add(t.v.toLowerCase()); role.set(i, 'skip'); }
      // WITH nama(kolom, ...) AS (...)
      if (isWord(t) && i && (T[i - 1].up === 'WITH' || T[i - 1].up === 'RECURSIVE') && T[i + 1] && T[i + 1].v === '(') {
        ctes.add(t.v.toLowerCase()); role.set(i, 'skip');
        for (let k = i + 2; T[k] && T[k].v !== ')'; k++) if (isWord(T[k])) { labels.add(T[k].v.toLowerCase()); role.set(k, 'skip'); }
      }
    });
    const depthOf = []; { let d = 0; T.forEach((t, i) => { if (t.v === ')') d--; depthOf[i] = d; if (t.v === '(') d++; }); }

    function readTable(i) {
      const t = T[i];
      if (!t) return;
      if (t.v === '(') return; // tabel turunan; aliasnya ditangkap lewat ") alias"
      if (!isWord(t)) return;
      const name = t.v.toLowerCase();
      role.set(i, 'table');
      if (!db[name] && !ctes.has(name)) {
        const g = nearest(name, [...Object.keys(db), ...ctes], name.length > 6 ? 3 : 2);
        add(t, `Tabel "${t.v}" tidak ada.${g ? ` Maksudnya ${g}?` : ` Pilihannya: ${Object.keys(db).join(', ')}.`}`, g ? swap(t, `Ganti jadi ${g}`, g) : null);
        used.add(g || '?');
      } else used.add(name);
      alias.set(name, db[name] ? name : null);
      let j = i + 1;
      if (T[j] && T[j].up === 'AS') j++;
      if (isWord(T[j]) && !(typo(T[j]) && T[j - 1].up !== 'AS')) { alias.set(T[j].v.toLowerCase(), db[name] ? name : null); role.set(j, 'alias'); j++; }
      if (T[j] && T[j].v === ',' && depthOf[j] === depthOf[i]) readTable(j + 1);
    }
    T.forEach((t, i) => { if (t.up === 'FROM' || t.up === 'JOIN') readTable(i + 1); });

    /* ---- Bagian per bagian, tiap kurung punya urutannya sendiri ---- */
    const scopes = [{ rank: 0, seen: {} }];
    const flush = (s) => {
      if (s.agg && s.bare && !s.seen.GROUP) add(s.bare, `Kolom ${s.bare.v} dicampur dengan ${s.agg.up}(). Tambahkan GROUP BY ${s.bare.v}, atau hapus kolom ini.`, null, 'warn');
    };
    let where = null;
    const closeOf = (i) => { let d = 0; for (let k = i; k < T.length; k++) { if (T[k].v === '(') d++; else if (T[k].v === ')' && --d === 0) return k; } return T.length; };

    T.forEach((t, i) => {
      const s = scopes[scopes.length - 1];
      const nx = T[i + 1]; const pv = T[i - 1];
      const ends = !nx || nx.v === ';' || nx.v === ')';
      if (t.v === '(') { scopes.push({ rank: 0, seen: {}, over: pv && pv.up === 'OVER' }); return; }
      if (t.v === ')') { if (scopes.length > 1) flush(scopes.pop()); return; }

      if (SETOP.has(t.up)) { flush(s); Object.assign(s, { rank: 0, seen: {}, agg: null, bare: null }); return; }
      if (RANK[t.up] && t.type === 'word' && !s.over) {
        const r = RANK[t.up];
        if (s.seen[t.up] && t.up !== 'SELECT') add(t, t.up === 'WHERE' ? 'WHERE cukup sekali. Sambung syarat berikutnya dengan AND atau OR.' : `${t.up}${t.up === 'GROUP' || t.up === 'ORDER' ? ' BY' : ''} cukup ditulis sekali.`);
        else if (r < s.rank) {
          const before = Object.keys(RANK).filter((k) => RANK[k] > r && s.seen[k]);
          add(t, `${t.up}${t.up === 'GROUP' || t.up === 'ORDER' ? ' BY' : ''} harus ditulis sebelum ${before[0]}${before[0] === 'GROUP' || before[0] === 'ORDER' ? ' BY' : ''}.`);
        }
        s.seen[t.up] = true; s.rank = Math.max(s.rank, r); s.now = t.up;
      }
      if (t.up === 'WHERE') where = i;
      if (t.type === 'word' && BREAK.has(t.up) && t.up !== 'INNER' && t.up !== 'LEFT' && t.up !== 'CROSS') {
        const bad = ends || (nx.type === 'word' && BREAK.has(nx.up) && nx.up !== 'SELECT');
        if (bad && t.up !== 'GROUP' && t.up !== 'ORDER') add(t, `Setelah ${t.up} belum ada isinya.`);
      }
      if ((t.up === 'GROUP' || t.up === 'ORDER') && (!nx || nx.up !== 'BY')) add(t, `${t.up} harus diikuti BY.`, swap(t, `Ganti jadi ${t.up} BY`, `${t.up} BY`));
      if (t.up === 'BY' && (ends || BREAK.has(nx.up))) add(t, 'Setelah BY, tulis nama kolomnya.');
      if ((t.up === 'AND' || t.up === 'OR' || /^(=|==|<>|!=|<|>|<=|>=)$/.test(t.v)) && (ends || (nx.type === 'word' && BREAK.has(nx.up) && nx.up !== 'LEFT'))) add(t, `Setelah ${t.v} masih kurang satu bagian.`);

      if (t.v === ',' && (ends || (nx.type === 'word' && (BREAK.has(nx.up))))) add(t, 'Koma ini berlebih. Kolom terakhir tidak diikuti koma.', swap(t, 'Hapus koma', ''));
      if (/^(=|==|<>|!=)$/.test(t.v) && nx && nx.up === 'NULL') { const w = t.v.startsWith('=') ? 'IS' : 'IS NOT'; add(t, `Sel kosong dicek dengan ${w} NULL, bukan ${t.v} NULL.`, swap(t, `Ganti jadi ${w}`, w)); }
      if (t.up === 'JOIN' && !(pv && (pv.up === 'CROSS' || pv.up === 'NATURAL'))) {
        let k = i + 1; let ok = false;
        for (; k < T.length; k++) {
          if (depthOf[k] < depthOf[i]) break;
          if (depthOf[k] > depthOf[i]) continue;
          if (T[k].up === 'ON' || T[k].up === 'USING') { ok = true; break; }
          if (T[k].type === 'word' && (RANK[T[k].up] || T[k].up === 'JOIN')) break;
        }
        if (!ok && nx) add(t, 'JOIN ini belum punya ON. Tulis kolom mana yang dipasangkan, misalnya ON pl.id = ps.pelanggan_id.', null, 'warn');
      }

      if (t.type !== 'word') return;
      const isCall = nx && nx.v === '(';
      if (isCall && AGG.has(t.up)) {
        const c = closeOf(i + 1);
        const over = T[c + 1] && T[c + 1].up === 'OVER';
        if (s.now === 'WHERE' && where !== null && !over) add(t, `${t.up}() belum bisa dipakai di WHERE. Taruh syarat ini di HAVING, setelah GROUP BY.`);
        if (s.now === 'SELECT' && !over) s.agg = s.agg || t;
      }
      if (known(t) && !(FUNCS.has(t.up) && !isCall)) return;
      if (role.has(i)) return;
      const low = t.v.toLowerCase();

      // tabel.kolom
      if (nx && nx.v === '.') {
        if (!alias.has(low)) {
          const g = nearest(low, [...alias.keys()], 1);
          const real = db[low] ? ` Tabel ini belum ditulis di FROM atau JOIN.` : g ? ` Maksudnya ${g}?` : ' Nama pendek tabel ditulis di FROM atau JOIN.';
          add(t, `"${t.v}" belum dikenal.${real}`, g && !db[low] ? swap(t, `Ganti jadi ${g}`, g) : null);
        }
        return;
      }
      if (pv && pv.v === '.') {
        const own = T[i - 2] && alias.get(T[i - 2].v.toLowerCase());
        if (own && !db[own].includes(low)) {
          const g = nearest(low, db[own], 2);
          add(t, `Kolom "${t.v}" tidak ada di tabel ${own}.${g ? ` Maksudnya ${g}?` : ` Isinya: ${db[own].join(', ')}.`}`, g ? swap(t, `Ganti jadi ${g}`, g) : null);
        } else if (s.now === 'SELECT' && !s.bare && !s.over) s.bare = { ...t, v: `${T[i - 2].v}.${t.v}`, start: T[i - 2].start };
        return;
      }
      if (pv && pv.up === 'AS') { labels.add(low); return; }

      // Kata tepat setelah sebuah nilai = judul kolom, kecuali sebenarnya salah ketik atau kurang koma.
      const afterValue = pv && (pv.v === ')' || pv.type === 'num' || pv.type === 'str' || pv.up === 'END' || (isWord(pv) && !(known(pv) && pv.type !== 'word')) || (pv.v === '*' && !isCall));
      const g0 = typo(t);
      if (g0 && !isCall) { add(t, `Maksudnya ${g0}?`, swap(t, `Ganti jadi ${g0}`, g0)); return; }
      if (afterValue && pv.v !== '*') {
        if (s.now === 'SELECT' && isWord(pv) && [...used].some((u) => db[u] && db[u].includes(low))) add(t, `Sepertinya kurang koma sebelum ${t.v}.`, { label: 'Tambah koma', start: pv.end, end: pv.end, text: ',' }, 'warn');
        else if (s.now && s.now !== 'SELECT' && s.now !== 'FROM') add(t, `Kata "${t.v}" tidak terduga di sini. Mungkin kurang AND, koma, atau tanda kutip.`);
        else labels.add(low);
        return;
      }
      if (isCall) {
        if (!FUNCS.has(t.up)) { const g = nearest(low, [...FUNCS], 2); add(t, `Fungsi ${t.v}() tidak dikenal.${g ? ` Maksudnya ${g}?` : ''}`, g ? swap(t, `Ganti jadi ${g}`, g) : null); }
        return;
      }
      t.col = true; t.now = s.now;
      if (s.now === 'SELECT' && !s.bare && !s.over && allCols.has(low)) s.bare = t;
    });
    flush(scopes[0]);

    /* ---- Nama kolom berdiri sendiri (dicek setelah semua judul kolom terkumpul) ---- */
    const real = [...used].filter((u) => db[u]);
    const strict = !ctes.size && !used.has('?');
    const single = T.filter((t) => t.up === 'SELECT').length === 1;
    const cols = new Set(real.flatMap((u) => db[u]));
    T.forEach((t, i) => {
      if (!t.col) return;
      const low = t.v.toLowerCase();
      if (labels.has(low) || alias.has(low) || ctes.has(low)) return;
      if (!allCols.has(low)) {
        const pv = T[i - 1];
        if (pv && /^(=|==|<>|!=)$/.test(pv.v) || pv && pv.up === 'LIKE') { add(t, `Kalau ini teks, beri kutip satu: '${t.v}'.`, swap(t, 'Beri kutip', `'${t.v}'`)); return; }
        const g = nearest(low, [...cols, ...labels], 2);
        add(t, `Kolom "${t.v}" tidak ada.${g ? ` Maksudnya ${g}?` : real.length ? ` Kolom di ${real.join(' dan ')}: ${[...cols].join(', ')}.` : ''}`, g ? swap(t, `Ganti jadi ${g}`, g) : null);
        return;
      }
      if (!real.length && strict) { if (!T.some((x) => x.up === 'FROM')) add(t, `Belum ada FROM. Tulis ${t.v} diambil dari tabel mana.`, null, 'warn'); return; }
      if (strict && !cols.has(low)) { add(t, `Kolom ${t.v} ada di tabel ${Object.keys(db).filter((k) => db[k].includes(low)).join(' / ')}, yang belum dipakai di query ini.`); return; }
      if (strict && single && t.now !== 'ORDER' && real.filter((u) => db[u].includes(low)).length > 1) {
        const short = [...alias].filter(([, v]) => v && db[v].includes(low)).map(([k, v]) => [k, v]);
        const pick = real.filter((u) => db[u].includes(low)).map((u) => (short.filter(([, v]) => v === u).pop() || [u])[0]);
        add(t, `Kolom ${t.v} ada di beberapa tabel. Tulis asalnya: ${pick.map((p) => `${p}.${t.v}`).join(' atau ')}.`);
      }
    });

    const seen = new Set();
    return issues.filter((x) => !seen.has(x.start) && seen.add(x.start)).sort((a, b) => a.start - b.start);
  }

  function paint(text, issues = []) {
    let out = ''; let at = 0;
    for (const t of scan(text)) {
      out += esc(text.slice(at, t.start));
      const cls = [t.type === 'word' ? (KEYWORDS.has(t.up) ? 'kw' : FUNCS.has(t.up) && /^\s*\(/.test(text.slice(t.end)) ? 'fn' : '') : t.type === 'str' || t.type === 'dq' ? 'st' : t.type === 'num' ? 'nu' : t.type === 'cm' ? 'cm' : ''];
      const hit = issues.find((x) => t.start < x.end && t.end > x.start);
      if (hit) cls.push(hit.level === 'warn' ? 'is-warn' : 'is-err');
      const c = cls.filter(Boolean).join(' ');
      out += c ? `<span class="${c}">${esc(t.v)}</span>` : esc(t.v);
      at = t.end;
    }
    return `${out + esc(text.slice(at))}\n`;
  }

  /** Pesan error mesin SQL (bahasa Inggris) -> kalimat yang bisa ditindaklanjuti. */
  function explain(msg, db = {}) {
    const m = String(msg);
    let x;
    if ((x = m.match(/no such column: (.+)/i))) return `Kolom "${x[1]}" tidak ditemukan. Cek ejaannya dan apakah tabelnya sudah ada di FROM atau JOIN.`;
    if ((x = m.match(/no such table: (.+)/i))) return `Tabel "${x[1]}" tidak ada. Pilihannya: ${Object.keys(db).join(', ')}.`;
    if ((x = m.match(/ambiguous column name: (.+)/i))) return `Kolom "${x[1]}" ada di beberapa tabel. Tulis nama tabelnya di depan, misalnya pl.${x[1]}.`;
    if ((x = m.match(/no such function: (.+)/i))) return `Fungsi ${x[1]}() tidak dikenal.`;
    if (/misuse of aggregate|misuse of window/i.test(m)) return 'Fungsi hitungan ini tidak bisa dipakai di WHERE. Pakai HAVING, atau hitung dulu di dalam WITH.';
    if (/incomplete input/i.test(m)) return 'Query belum selesai. Cek bagian paling akhir: mungkin ada kurung, kutip, atau nama yang kurang.';
    if (/unrecognized token/i.test(m)) return 'Ada tanda yang tidak dikenali. Cek kutip yang belum ditutup.';
    if ((x = m.match(/near "(.+?)": syntax error/i))) return `Ada yang salah tepat di sekitar "${x[1]}". Sering kali penyebabnya ada sedikit sebelum kata itu.`;
    if (/SELECTs to the left and right/i.test(m)) return 'Jumlah kolom di atas dan di bawah UNION harus sama.';
    return m;
  }

  /* ---------- Saran saat mengetik ---------- */
  const PHRASES = Object.entries({
    SELECT: 'pilih kolom yang ditampilkan', DISTINCT: 'nilai unik saja', FROM: 'tabel sumber datanya', WHERE: 'saring baris',
    'GROUP BY': 'kelompokkan baris', HAVING: 'saring hasil kelompok', 'ORDER BY': 'urutkan hasil', ASC: 'urut naik', DESC: 'urut turun',
    LIMIT: 'batasi jumlah baris', OFFSET: 'lewati beberapa baris pertama', JOIN: 'gabungkan tabel yang cocok', 'INNER JOIN': 'hanya baris yang cocok di kedua tabel',
    'LEFT JOIN': 'semua baris tabel kiri tetap ikut', 'RIGHT JOIN': 'semua baris tabel kanan tetap ikut', 'FULL JOIN': 'semua baris dari kedua tabel', 'LEFT OUTER JOIN': 'sama dengan LEFT JOIN', 'RIGHT OUTER JOIN': 'sama dengan RIGHT JOIN', 'FULL OUTER JOIN': 'sama dengan FULL JOIN',
    'NATURAL JOIN': 'gabung lewat semua kolom bernama sama',
    'CROSS JOIN': 'pasangkan semua baris', ON: 'syarat penggabungan tabel', USING: 'gabung lewat kolom bernama sama', AS: 'beri nama lain',
    AND: 'kedua syarat harus benar', OR: 'salah satu syarat cukup', NOT: 'kebalikan syarat', IN: 'cocok dengan salah satu isi daftar', 'NOT IN': 'tidak ada di daftar',
    BETWEEN: 'di antara dua nilai', 'NOT BETWEEN': 'di luar dua nilai', LIKE: 'cocokkan pola teks', 'NOT LIKE': 'tidak cocok dengan pola', GLOB: 'cocokkan pola, huruf besar kecil dibedakan', 'NOT GLOB': 'tidak cocok dengan pola GLOB', ESCAPE: 'karakter pelolos untuk LIKE',
    'IS NULL': 'nilainya kosong', 'IS NOT NULL': 'nilainya terisi', 'IS DISTINCT FROM': 'berbeda, NULL ikut dibandingkan', 'IS NOT DISTINCT FROM': 'sama, NULL ikut dibandingkan', NULL: 'nilai kosong', EXISTS: 'ada hasil di subquery', 'NOT EXISTS': 'tidak ada hasil di subquery',
    CASE: 'mulai logika jika-maka', WHEN: 'jika syarat ini benar', THEN: 'maka hasilnya', ELSE: 'selain itu', END: 'tutup CASE',
    WITH: 'buat tabel sementara (CTE)', 'WITH RECURSIVE': 'CTE yang memanggil dirinya', UNION: 'gabung hasil, buang yang kembar', 'UNION ALL': 'gabung semua hasil',
    INTERSECT: 'baris yang ada di kedua hasil', EXCEPT: 'baris yang hanya ada di hasil pertama', VALUES: 'tulis baris data langsung',
    OVER: 'jendela untuk window function', 'PARTITION BY': 'bagi jendela per kelompok', WINDOW: 'beri nama jendela', FILTER: 'saring baris sebelum dihitung',
    'ROWS BETWEEN': 'batas jendela per baris', 'RANGE BETWEEN': 'batas jendela per nilai', 'GROUPS BETWEEN': 'batas jendela per kelompok nilai', 'UNBOUNDED PRECEDING': 'dari baris pertama',
    'UNBOUNDED FOLLOWING': 'sampai baris terakhir', 'CURRENT ROW': 'baris saat ini', PRECEDING: 'baris sebelumnya', FOLLOWING: 'baris sesudahnya',
    'NULLS FIRST': 'nilai kosong di atas', 'NULLS LAST': 'nilai kosong di bawah', COLLATE: 'aturan banding teks', NOCASE: 'abaikan huruf besar kecil',
    TRUE: 'benar', FALSE: 'salah', INTEGER: 'tipe bilangan bulat', REAL: 'tipe bilangan desimal', TEXT: 'tipe teks', NUMERIC: 'tipe angka', BLOB: 'tipe data mentah',
    CURRENT_DATE: 'tanggal hari ini', CURRENT_TIME: 'jam sekarang (UTC)', CURRENT_TIMESTAMP: 'tanggal dan jam sekarang (UTC)',
  });
  // Perintah pengubah data: hanya disarankan di awal query atau di dalam query sejenis, supaya tidak mengganggu SELECT.
  const DATA = Object.entries({
    'INSERT INTO': 'tambah baris', 'REPLACE INTO': 'tambah atau timpa baris', UPDATE: 'ubah isi baris', SET: 'isi kolom dengan nilai baru', 'DELETE FROM': 'hapus baris',
    'CREATE TABLE': 'buat tabel', 'CREATE VIEW': 'simpan query sebagai tabel maya', 'CREATE INDEX': 'percepat pencarian', 'CREATE UNIQUE INDEX': 'indeks tanpa nilai kembar', 'ALTER TABLE': 'ubah struktur tabel',
    'ADD COLUMN': 'tambah kolom', 'DROP COLUMN': 'hapus kolom', 'RENAME TO': 'ganti nama tabel', 'RENAME COLUMN': 'ganti nama kolom', 'DROP TABLE': 'hapus tabel', 'DROP VIEW': 'hapus view', 'DROP INDEX': 'hapus indeks',
    'IF EXISTS': 'hanya jika ada', 'IF NOT EXISTS': 'hanya jika belum ada', 'PRIMARY KEY': 'kunci utama', 'FOREIGN KEY': 'kunci penghubung', REFERENCES: 'merujuk ke tabel lain', 'NOT NULL': 'wajib diisi',
    UNIQUE: 'nilainya tidak boleh kembar', CHECK: 'syarat isi kolom', DEFAULT: 'nilai bawaan', AUTOINCREMENT: 'nomor naik otomatis', RETURNING: 'tampilkan baris yang berubah',
    'ON CONFLICT': 'jika kuncinya sudah ada', 'DO NOTHING': 'lewati', 'DO UPDATE SET': 'perbarui barisnya', 'EXPLAIN QUERY PLAN': 'lihat rencana kerja query', BEGIN: 'mulai transaksi', COMMIT: 'simpan transaksi', ROLLBACK: 'batalkan transaksi',
  });
  const FN = {
    COUNT: 'hitung jumlah baris', SUM: 'jumlahkan', AVG: 'rata-rata', MIN: 'nilai terkecil', MAX: 'nilai terbesar', TOTAL: 'jumlah, hasilnya desimal', GROUP_CONCAT: 'gabung teks satu kelompok',
    ROUND: 'bulatkan angka', ABS: 'nilai mutlak', COALESCE: 'nilai pertama yang tidak kosong', IFNULL: 'pengganti jika kosong', NULLIF: 'kosongkan jika sama', IIF: 'jika-maka singkat', CAST: 'ubah tipe data',
    UPPER: 'huruf besar semua', LOWER: 'huruf kecil semua', TRIM: 'buang spasi di tepi', LTRIM: 'buang spasi kiri', RTRIM: 'buang spasi kanan', LENGTH: 'panjang teks',
    SUBSTR: 'ambil sebagian teks', SUBSTRING: 'ambil sebagian teks', REPLACE: 'ganti teks', INSTR: 'cari posisi teks', PRINTF: 'format tampilan angka', FORMAT: 'format tampilan angka',
    DATE: 'ambil atau geser tanggal', TIME: 'ambil jam', DATETIME: 'tanggal dan jam', JULIANDAY: 'tanggal jadi angka hari', STRFTIME: 'format tanggal, misalnya bulan',
    ROW_NUMBER: 'nomor urut baris', RANK: 'peringkat, nomor bisa lompat', DENSE_RANK: 'peringkat tanpa lompat', NTILE: 'bagi jadi beberapa kelompok rata', LAG: 'nilai baris sebelumnya', LEAD: 'nilai baris sesudahnya',
    FIRST_VALUE: 'nilai pertama di jendela', LAST_VALUE: 'nilai terakhir di jendela', NTH_VALUE: 'nilai urutan ke-n', PERCENT_RANK: 'peringkat dalam persen', CUME_DIST: 'sebaran kumulatif',
    TYPEOF: 'cek tipe data', CEIL: 'bulatkan ke atas', CEILING: 'bulatkan ke atas', FLOOR: 'bulatkan ke bawah', POWER: 'pangkat', SQRT: 'akar kuadrat', MOD: 'sisa bagi', SIGN: 'tanda positif atau negatif', RANDOM: 'angka acak',
    MEDIAN: 'nilai tengah', MODE: 'nilai paling sering muncul', STDEV: 'simpangan baku', VARIANCE: 'ragam', LOWER_QUARTILE: 'kuartil bawah', UPPER_QUARTILE: 'kuartil atas', STRING_AGG: 'gabung teks dengan pemisah',
    CONCAT: 'sambung beberapa teks', CONCAT_WS: 'sambung teks dengan pemisah', LEFTSTR: 'ambil teks dari kiri', RIGHTSTR: 'ambil teks dari kanan', CHARINDEX: 'cari posisi teks', REVERSE: 'balik urutan huruf', PROPER: 'huruf besar di awal kata',
    REPLICATE: 'ulang teks', PADL: 'tambah spasi di kiri', PADR: 'tambah spasi di kanan', PADC: 'tambah spasi di kedua sisi', STRFILTER: 'sisakan huruf tertentu saja', CHAR: 'huruf dari kode', UNICODE: 'kode dari huruf', QUOTE: 'teks jadi literal SQL', HEX: 'ubah ke heksadesimal', UNHEX: 'baca heksadesimal', OCTET_LENGTH: 'ukuran dalam byte',
    IF: 'jika-maka singkat', TIMEDIFF: 'selisih dua waktu', UNIXEPOCH: 'waktu jadi detik Unix', TRUNC: 'buang angka desimal', SQUARE: 'kuadrat', POW: 'pangkat', EXP: 'pangkat bilangan e', LN: 'logaritma natural', LOG: 'logaritma', LOG10: 'logaritma basis 10', LOG2: 'logaritma basis 2',
    PI: 'nilai pi', RADIANS: 'derajat ke radian', DEGREES: 'radian ke derajat', SIN: 'sinus', COS: 'kosinus', TAN: 'tangen', COT: 'kotangen', ASIN: 'arcsinus', ACOS: 'arckosinus', ATAN: 'arctangen', ATAN2: 'arctangen dari y dan x',
    SINH: 'sinus hiperbolik', COSH: 'kosinus hiperbolik', TANH: 'tangen hiperbolik', COTH: 'kotangen hiperbolik', ASINH: 'arcsinus hiperbolik', ACOSH: 'arckosinus hiperbolik', ATANH: 'arctangen hiperbolik',
    JSON: 'rapikan teks JSON', JSON_EXTRACT: 'ambil isi JSON', JSON_ARRAY: 'buat daftar JSON', JSON_OBJECT: 'buat objek JSON', JSON_ARRAY_LENGTH: 'panjang daftar JSON', JSON_TYPE: 'tipe isi JSON', JSON_VALID: 'cek JSON valid', JSON_SET: 'isi atau ubah JSON', JSON_INSERT: 'tambah isi JSON',
    JSON_REPLACE: 'ganti isi JSON', JSON_REMOVE: 'hapus isi JSON', JSON_PATCH: 'gabung dua JSON', JSON_QUOTE: 'nilai jadi JSON', JSON_PRETTY: 'JSON dengan indentasi', JSON_GROUP_ARRAY: 'kumpulkan jadi daftar JSON', JSON_GROUP_OBJECT: 'kumpulkan jadi objek JSON',
    DIFFERENCE: 'kemiripan bunyi dua teks', RANDOMBLOB: 'data acak', ZEROBLOB: 'data kosong', CHANGES: 'jumlah baris yang baru berubah', TOTAL_CHANGES: 'total baris yang berubah', LAST_INSERT_ROWID: 'nomor baris terakhir ditambahkan',
  };
  Object.keys(FN).forEach((f) => FUNCS.add(f));
  const NOARG = new Set(['ROW_NUMBER', 'RANK', 'DENSE_RANK', 'PERCENT_RANK', 'CUME_DIST', 'RANDOM', 'PI', 'CHANGES', 'TOTAL_CHANGES', 'LAST_INSERT_ROWID']);
  // Lanjutan yang lazim di tiap bagian query, muncul begitu spasi diketik.
  const NEXT = {
    SELECT: ['FROM', 'AS'], FROM: ['WHERE', 'JOIN', 'LEFT JOIN', 'GROUP BY', 'ORDER BY', 'LIMIT', 'INNER JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN', 'AS', 'UNION', 'UNION ALL'], JOIN: ['ON', 'USING', 'AS'],
    ON: ['WHERE', 'JOIN', 'LEFT JOIN', 'AND', 'OR', 'GROUP BY', 'ORDER BY', 'LIMIT'],
    WHERE: ['AND', 'OR', 'IN', 'NOT IN', 'LIKE', 'NOT LIKE', 'BETWEEN', 'IS NULL', 'IS NOT NULL', 'GROUP BY', 'ORDER BY', 'LIMIT', 'UNION'], GROUP: ['HAVING', 'ORDER BY', 'LIMIT'],
    HAVING: ['AND', 'OR', 'BETWEEN', 'ORDER BY', 'LIMIT'], ORDER: ['DESC', 'ASC', 'LIMIT', 'NULLS LAST', 'NULLS FIRST'], LIMIT: ['OFFSET'], OVER: ['PARTITION BY', 'ORDER BY', 'ROWS BETWEEN', 'DESC', 'ASC', 'AND', 'CURRENT ROW'],
    CASE: ['WHEN', 'THEN', 'ELSE', 'END', 'AND', 'OR', 'IS NULL', 'BETWEEN', 'IN', 'LIKE'],
  };

  /**
   * Saran di posisi kursor: { start, end, quiet, items: [{ label, text, kind, note, back }] } atau null.
   * quiet: kata sudah lengkap atau sedang menulis alias, jadi Enter tetap membuat baris baru.
   * back: kursor mundur sekian huruf setelah teks dimasukkan (ke dalam kurung fungsi).
   */
  function suggest(text, caret, db, force) {
    if (/\w/.test(text[caret] || '')) return null;
    const all = scan(text);
    if (all.some((t) => t.start < caret && ((t.type === 'cm' && (caret < t.end || (t.v.startsWith('--') && caret === t.end) || (t.v.startsWith('/*') && !t.v.endsWith('*/'))))
      || ((t.type === 'str' || t.type === 'dq') && (caret < t.end || t.v.length < 2 || t.v.slice(-1) !== t.v[0]))))) return null;
    const before = text.slice(0, caret);
    const word = /(?:^|[^\w])([A-Za-z_]\w*)$/.exec(before);
    const pre = word ? word[1] : '';
    if (!pre && /\w$/.test(before)) return null; // angka
    const low = pre.toLowerCase();
    const toks = all.filter((t) => t.type !== 'cm');
    const past = toks.filter((t) => t.end <= caret - pre.length);
    const p = past[past.length - 1]; const pv = p ? p.up : '';

    // Nama yang dipakai query: alias tabel, CTE, dan judul kolom.
    const alias = new Map(); const ctes = new Set(); const labels = new Set();
    toks.forEach((t, i) => {
      const a = toks[i + 1]; const b = toks[i + 2];
      if (t.type !== 'word') return;
      if (a && a.up === 'AS' && b && b.v === '(' && !FUNCS.has(t.up)) ctes.add(t.v);
      if (toks[i - 1] && toks[i - 1].up === 'AS' && !KEYWORDS.has(t.up) && t.start !== caret - pre.length) labels.add(t.v);
      if (db[t.v.toLowerCase()] && i && /^(FROM|JOIN|,)$/.test(toks[i - 1].up)) {
        const n = a && a.up === 'AS' ? b : a;
        alias.set(n && n.type === 'word' && !KEYWORDS.has(n.up) && n.end !== caret ? n.v.toLowerCase() : t.v.toLowerCase(), t.v.toLowerCase());
      }
    });

    const items = []; const seen = new Set();
    const push = (label, kind, note, o = {}) => { if (!seen.has(label.toLowerCase())) { seen.add(label.toLowerCase()); items.push({ label, text: label, kind, note, back: 0, ...o }); } };
    const hit = (name) => name.toLowerCase().startsWith(low);
    const done = (quiet) => {
      const exact = items.findIndex((x) => x.label.toLowerCase() === low || x.label.toLowerCase() === `${low}()`);
      const full = exact >= 0 || toks.some((t) => t.end !== caret && t.v.toLowerCase() === low) || KEYWORDS.has(pre.toUpperCase()) || (!!db[low]);
      const list = items.filter((x) => x.label.toLowerCase() !== low);
      return list.length ? { start: list[0].from ?? caret - pre.length, end: caret, quiet: quiet || full, items: list } : null;
    };

    if (pv === '.') {
      const own = past[past.length - 2]; const t = own && (alias.get(own.v.toLowerCase()) || own.v.toLowerCase());
      (db[t] || []).filter(hit).forEach((c) => push(c, 'kolom', `dari tabel ${t}`));
      return done(false);
    }
    if (pv === 'AS' && text[caret - pre.length - 1] !== '(') return null;

    const pv2 = past.length > 1 ? past[past.length - 2].up : '';
    const from = /^(FROM|JOIN|INTO)$/.test(pv) || (pv === 'UPDATE' && pv2 !== 'DO') || (pv === 'TABLE' && /^(DROP|ALTER)$/.test(pv2));
    // auto: daftar terbuka sendiri setelah spasi, koma, atau kurung, tanpa menunggu huruf pertama.
    const auto = !pre && !from && !force;
    if (auto && (!p || !/[\s,(]$/.test(before) || /^(LIMIT|OFFSET|OVER|VALUES|;)$/.test(pv))) return null;
    // Bagian query tempat kursor berada, pada kurung yang sama.
    let clause = ''; let cs = 0;
    for (let i = past.length - 1, d = 0; i >= 0 && !clause; i--) {
      const v = past[i].up;
      if (v === ')') d++;
      else if (v === '(') { if (d) d--; else clause = past[i - 1] && past[i - 1].up === 'OVER' ? 'OVER' : '('; } else if (!d && v === 'END') cs--; else if (!d && v === 'CASE') { if (++cs > 0) clause = v; }
      else if (!d && NEXT[v] && past[i].type === 'word') clause = v;
    }
    const head = past.filter((t, i) => !i || past[i - 1].v === ';').pop();
    const changing = head && head.v !== ';' && !/^(SELECT|WITH)$/.test(head.up);
    if (from) {
      [...ctes].filter(hit).forEach((c) => push(c, 'CTE', 'tabel sementara'));
      Object.keys(db).filter(hit).forEach((t) => push(t, 'tabel', db[t].slice(0, 4).join(', ')));
      return done(!pre);
    }

    const phrases = () => {
      const start = !p || pv === '(' || pv === ';' || SETOP.has(pv) || (pv === 'ALL' && past.length > 1);
      const rows = [];
      for (const [k, note] of start && pv !== '(' || changing ? [...PHRASES, ...DATA] : PHRASES) {
        // "GROUP B" juga cocok dengan GROUP BY: bandingkan kata-kata terakhir sekaligus.
        const n = k.split(' ').length;
        for (let w = n; w >= 1; w--) {
          const m = new RegExp(`(?:^|[^\\w.])((?:\\w+\\s+){${w - 1}}\\w${w > 1 ? '*' : '+'})$`).exec(before);
          const typed = m && m[1].replace(/\s+/g, ' ').toUpperCase();
          if (typed && k.startsWith(typed) && (pre || force || w > 1)) { rows.push([k, note, caret - m[1].length, w]); break; }
          if (!pre && force && w === 1) rows.push([k, note, caret, 0]);
        }
      }
      rows.sort((a, b) => b[3] - a[3] || (start ? Number(/^(SELECT|WITH)/.test(b[0])) - Number(/^(SELECT|WITH)/.test(a[0])) : 0));
      const top = rows.length ? rows[0][3] : 0;
      rows.filter((r) => r[3] === top).forEach(([k, note, at]) => push(k, 'perintah', note, { from: at }));
      return top;
    };
    const names = () => {
      const tabs = alias.size ? [...alias] : Object.keys(db).map((t) => [t, t]);
      if (!pre && (pv === 'SELECT' || (pv === '(' && pv2 === 'COUNT'))) push('*', pv === '(' ? 'baris' : 'kolom', pv === '(' ? 'semua baris' : 'semua kolom');
      tabs.forEach(([a, t]) => db[t].forEach((c) => {
        if (!hit(c) && !(low.length > 1 && c.includes(`_${low}`))) return;
        const twin = alias.size > 1 && tabs.filter(([, x]) => db[x].includes(c)).length > 1;
        push(twin ? `${a}.${c}` : c, 'kolom', `dari tabel ${t}`);
      }));
      if (alias.size > 1) tabs.filter(([a, t]) => pre && a !== t && hit(a) && a !== low).forEach(([a, t]) => push(a, 'alias', `tabel ${t}`));
      [...labels].filter(hit).forEach((l) => push(l, 'judul', 'judul kolom buatanmu'));
    };
    const funcs = (only) => {
      const open = text[caret] === '(';
      Object.keys(FN).filter((f) => hit(f) && (!only || only.has(f))).forEach((f) => push(`${f}()`, 'fungsi', FN[f], { text: open ? f : `${f}()`, back: open || NOARG.has(f) ? 0 : 1 }));
    };

    // Setelah sebuah nilai biasanya menyusul perintah; di tempat lain biasanya kolom atau fungsi.
    const times = pv === '*' && !/^(SELECT|DISTINCT|ALL|,|\(|\.)$/.test(pv2); // bintang sebagai perkalian
    const afterValue = p && (p.type === 'num' || p.type === 'str' || pv === ')' || (pv === '*' && !times) || /^(END|NULL|ASC|DESC|TRUE|FALSE|ROW|PRECEDING|FOLLOWING|CURRENT_\w+)$/.test(pv) || (p.type === 'word' && !KEYWORDS.has(pv)));
    const inList = p && !afterValue && pv !== '(' && pv !== ';' && !SETOP.has(pv);
    const ahead = (list) => PHRASES.filter(([k]) => list.includes(k)).sort((a, b) => list.indexOf(a[0]) - list.indexOf(b[0])).forEach(([k, note]) => push(k, 'perintah', note));
    if (auto && afterValue) {
      if (clause === '(' || (clause === 'CASE' && pv === 'CASE')) return null;
      ahead(NEXT[clause] || []);
    } else if (auto) {
      phrases();
      if (!items.length) {
        if (clause === 'OVER' && pv === '(') ahead(NEXT.OVER.slice(0, 3));
        else {
          if (pv === '(' && !FUNCS.has(pv2)) push('SELECT', 'perintah', 'query di dalam query');
          if (pv === 'CASE') push('WHEN', 'perintah', 'jika syarat ini benar');
          if (pv === 'SELECT') push('*', 'kolom', 'semua kolom');
          if (clause === 'SELECT' || clause === 'HAVING') funcs(AGG);
          if (pv === 'SELECT') ahead(['DISTINCT']);
          names(); funcs(); ahead(['CASE', 'NOT', 'EXISTS']);
        }
      }
    } else if (inList || (pv === '(' && FUNCS.has(pv2))) { names(); funcs(); phrases(); } else { phrases(); if (!afterValue || force || !/^(FROM|JOIN)$/.test(clause)) funcs(); if (p && (!afterValue || force)) names(); }
    // Frasa yang sudah separuh ditulis ("GROUP b") menang sendiri; setelah NOT, kolom dan fungsi tetap ikut.
    const half = items.filter((x) => (x.from ?? caret) < caret - pre.length);
    if (half.length) items.splice(0, items.length, ...half, ...(pv === 'NOT' ? items.filter((x) => !half.includes(x)) : []));
    items.forEach((x) => { if (x.from === undefined) x.from = caret - pre.length; });
    const aliasSpot = /^(FROM|JOIN)$/.test(clause) && p.type === 'word' && !KEYWORDS.has(pv) && pre.length < 3;
    return done(!pre || !!aliasSpot);
  }

  global.SqlLint = { tables, check, paint, explain, suggest, PHRASES, DATA, FN };
})(typeof window !== 'undefined' ? window : globalThis);
