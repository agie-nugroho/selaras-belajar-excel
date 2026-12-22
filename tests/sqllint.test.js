/* Pemeriksa SQL: tidak boleh menandai query yang benar, dan harus menangkap kesalahan umum. */
const assert = require('assert');
require('../js/data/sql-lessons.js');
require('../js/data/track-sql.js');
require('../js/sqllint.js');

const { check, tables, paint, suggest, PHRASES, DATA, FN } = globalThis.SqlLint;
const sql = globalThis.SELARAS_TRACKS.sql;
const db = tables(sql.schema);
assert.deepStrictEqual(Object.keys(db).sort(), ['detail_pesanan', 'pelanggan', 'pesanan', 'produk']);
assert.deepStrictEqual(db.pesanan, ['id', 'pelanggan_id', 'tanggal', 'status']);

const lessons = sql.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons));
const good = [...lessons.map((l) => l.contoh), ...lessons.flatMap((l) => l.tasks.map((t) => t.solution)), ...sql.projects.flatMap((p) => p.tasks.map((t) => t.solution)),
  ...sql.challenges.map((c) => c.solution), ...sql.examples.map((e) => e[1])];
let salah = 0;
for (const q of good) { const r = check(q, db); if (r.length) { salah++; console.error('ditandai padahal benar:\n ', q, '\n ', r.map((x) => x.msg)); } }
assert.strictEqual(salah, 0, `${salah} query benar ikut ditandai`);

const bad = [
  ['SELCT nama FROM produk', /SELECT/], ['SELECT nama FORM produk', /FROM/], ['SELECT nama FROM produk WEHRE harga > 1', /WHERE/],
  ['SELECT nama, FROM produk', /[Kk]oma/], ['SELECT nama harga FROM produk', /koma/], ['SELECT nma FROM produk', /nama/],
  ['SELECT nama FROM pelangan', /pelanggan/], ['SELECT nama FROM pelanggan WHERE kota = Jakarta', /kutip/], ['SELECT nama FROM pelanggan WHERE kota = "Jakarta"', /kutip satu/],
  ["SELECT nama FROM pelanggan WHERE kota = 'Jakarta", /belum ditutup/], ['SELECT nama FROM pelanggan WHERE kota = NULL', /IS NULL/],
  ['SELECT harga FROM pelanggan', /produk/], ['SELECT COUNT(* FROM produk', /belum ditutup/], ['SELECT kota, COUNT(*) FROM pelanggan', /GROUP BY/],
  ['SELECT kota, COUNT(*) FROM pelanggan WHERE COUNT(*) > 1 GROUP BY kota', /HAVING/], ['SELECT nama FROM produk ORDER BY harga WHERE harga > 1', /sebelum ORDER BY/],
  ['SELECT pl.nama FROM pelanggan pl JOIN pesanan ps', /ON/], ['SELECT pl.harga FROM pelanggan pl', /tidak ada di tabel pelanggan/], ['SELECT x.nama FROM pelanggan pl', /belum dikenal/],
  ['SELECT id FROM pelanggan pl JOIN pesanan ps ON ps.pelanggan_id = pl.id', /pl\.id atau ps\.id/], ['SELECT kota FROM pelanggan GROUP kota', /BY/],
  ["SELECT CASE WHEN harga > 1 THEN 'a' FROM produk", /END/], ['SELECT nama FROM produk WHERE', /belum ada isinya/], ['SELECT SUMM(harga) FROM produk', /SUM/],
];
for (const [q, re] of bad) { const r = check(q, db); assert(r.some((x) => re.test(x.msg)), `tidak tertangkap: ${q} -> ${JSON.stringify(r.map((x) => x.msg))}`); }

// Tombol Perbaiki harus benar-benar menghasilkan query yang bersih.
for (const q of ['SELCT nama FROM produk', 'SELECT nama, FROM produk', 'SELECT nama harga FROM produk', 'SELECT nama FROM pelangan', 'SELECT nama FROM pelanggan WHERE kota = Jakarta', 'SELECT nama FROM produk WHERE harga = NULL']) {
  const { fix } = check(q, db).find((x) => x.fix);
  const fixed = q.slice(0, fix.start) + fix.text + q.slice(fix.end);
  assert.deepStrictEqual(check(fixed, db), [], `perbaikan belum bersih: ${fixed}`);
}
assert(!paint('SELECT <b>').includes('<b>'), 'paint harus meng-escape HTML');
console.log(`sqllint: ${good.length} query benar lolos, ${bad.length} kesalahan tertangkap OK`);

/* Saran saat mengetik: | menandai kursor. */
const at = (q, force) => { const i = q.indexOf('|'); const t = q.replace('|', ''); const r = suggest(t, i, db, force); return r && { ...r, names: r.items.map((x) => x.label), apply: (k) => t.slice(0, r.items[k].from) + r.items[k].text + t.slice(r.end) }; };
const first = [
  ['sel|', 'SELECT'], ['SELECT nama fr|', 'FROM'], ['SELECT * FROM pro|', 'produk'], ['SELECT * FROM |', 'pelanggan'], ['SELECT * FROM produk wh|', 'WHERE'],
  ['SELECT ha|', 'harga'], ['SELECT cou|', 'COUNT()'], ['SELECT nama FROM produk ord|', 'ORDER BY'], ['SELECT nama FROM produk ORDER b|', 'ORDER BY'], ['SELECT nama FROM produk ORDER |BY', null],
  ['SELECT pl.| FROM pelanggan pl', 'id'], ['SELECT pl.ko| FROM pelanggan pl', 'kota'], ['SELECT nama FROM pelanggan pl le|', 'LEFT JOIN'], ['SELECT nama FROM produk WHERE nama IS N|', 'IS NULL'],
  ['SELECT SUM(ha|) FROM produk', 'harga'], ['SELECT nama FROM produk WHERE id IN (se|)', 'SELECT'], ['SELECT ROW_NUMBER() OVER (pa|)', 'PARTITION BY'], ['WITH jual AS (SELECT 1) SELECT * FROM j|', 'jual'],
  ["SELECT nama FROM produk WHERE nama = 'sel|'", null], ['-- sel|', null], ['SELECT nama AS se|', null], ['SELECT 12|', null], ['sel|ect', null],
];
for (const [q, want] of first) { const r = at(q); assert.strictEqual(r ? r.names[0] : null, want, `saran untuk ${q}: ${r && r.names}`); }
assert.strictEqual(at('SELECT nama FROM produk GROUP b|').apply(0), 'SELECT nama FROM produk GROUP BY');
assert.strictEqual(at('SELECT cou|').items[0].back, 1);
assert(!at('select|') && at('SELECT * FROM |').quiet && at('SELECT * FROM produk p|').quiet, 'Enter harus tetap membuat baris baru');
// Daftar terbuka sendiri setelah spasi, koma, atau kurung, dan tidak ada saran yang dipotong.
const has = [
  ['SELECT |', ['*', 'COUNT()', 'SUM()', 'AVG()', 'MIN()', 'MAX()', 'DISTINCT', 'nama']], ['SELECT kota, |', ['COUNT()', 'AVG()', 'kota']], ['SELECT COUNT(|)', ['*', 'nama']], ['SELECT AVG(|)', ['harga']],
  ['SELECT d|', ['DISTINCT', 'DATE()', 'DENSE_RANK()']], ['SELECT harga * a|', ['AVG()']], ['SELECT * a|', ['AS']], ['SELECT kota c|', ['COUNT()']], ['SELECT * FROM produk |', ['WHERE', 'JOIN', 'GROUP BY', 'ORDER BY', 'LIMIT']],
  ['SELECT * FROM produk WHERE |', ['harga', 'LOWER()']], ['SELECT * FROM produk WHERE harga |', ['BETWEEN', 'IN', 'IS NULL']], ['SELECT kota FROM pelanggan GROUP BY kota |', ['HAVING']], ['SELECT kota FROM pelanggan GROUP BY kota HAVING |', ['COUNT()', 'AVG()']],
  ['SELECT * FROM produk ORDER BY |', ['harga']], ['SELECT * FROM produk ORDER BY harga |', ['DESC', 'ASC', 'LIMIT']], ['SELECT * FROM produk GROUP |', ['GROUP BY']], ['SELECT RANK() OVER (|)', ['PARTITION BY', 'ORDER BY']],
  ['SELECT CASE WHEN harga > 1 |', ['THEN']], ['SELECT CASE WHEN harga > 1 THEN 1 END |', ['FROM']], ['ins|', ['INSERT INTO']], ['INSERT INTO |', ['produk']], ['SELECT * FROM produk WHERE NOT i|', ['NOT IN', 'IFNULL()']],
];
for (const [q, want] of has) { const r = at(q); for (const w of want) assert(r && r.names.includes(w), `${q} harus menyarankan ${w}: ${r && r.names.slice(0, 12)}`); }
assert.strictEqual(at('SELECT nama FROM produk LIMIT |'), null);
assert(at('SELECT |').quiet && at('SELECT * FROM produk |').quiet);
assert.deepStrictEqual(at('SELECT |').names.slice(0, 4), ['*', 'COUNT()', 'SUM()', 'AVG()']);
assert(!at('SELECT nama FROM produk u|').names.includes('UPDATE'), 'perintah pengubah data tidak mengganggu SELECT');
assert(at('|', true).names.includes('SELECT'), 'Ctrl+Spasi di editor kosong');
assert(at('SELECT i| FROM pelanggan pl JOIN pesanan ps ON 1').names.includes('pl.id'), 'kolom kembar diberi alias');
// Semua perintah dan fungsi bisa ditemukan dari beberapa huruf pertamanya.
for (const [k] of PHRASES) assert(at(`SELECT nama ${k.slice(0, -1)}|`)?.names.includes(k), `tidak disarankan: ${k}`);
for (const [k] of DATA) assert(at(`UPDATE produk ${k.slice(0, -1)}|`)?.names.includes(k), `tidak disarankan: ${k}`);
for (const f of Object.keys(FN)) assert(at(`SELECT ${f.slice(0, -1)}|`)?.names.includes(`${f}()`), `tidak disarankan: ${f}`);
console.log(`saran sintaks: ${PHRASES.length + DATA.length} perintah, ${Object.keys(FN).length} fungsi OK`);

// Menekan Enter di akhir baris saat mengetik query utuh tidak boleh memasukkan saran.
const ganggu = new Set();
for (const q of good) for (const m of q.matchAll(/\n|$/g)) {
  const t = q.slice(0, m.index); const r = t && suggest(t, t.length, db);
  if (r && !r.quiet) ganggu.add(`${JSON.stringify(t.slice(-40))} -> ${r.items[0].label}`);
}
assert.deepStrictEqual([...ganggu], [], 'Enter memasukkan saran yang tidak diminta');

// Daftar fungsi harus sama dengan yang benar-benar ada di mesin SQL: tidak kurang, tidak mengada-ada.
require('sql.js')().then((SQL) => {
  const ada = new Set(new SQL.Database().exec('SELECT DISTINCT upper(name) FROM pragma_function_list')[0].values.map((r) => r[0]));
  assert.deepStrictEqual(Object.keys(FN).filter((f) => f !== 'CAST' && !ada.has(f)), [], 'disarankan tetapi tidak ada di mesin');
  // Sengaja tidak disarankan: fungsi internal SQLite, pencarian teks penuh, JSON biner, dan bentuk fungsi dari operator.
  const internal = /^(->>?|[^A-Z].*|SQLITE_.*|FTS.*|RTREE.*|JSONB.*|MATCH|MATCHINFO|OFFSETS|OPTIMIZE|SNIPPET|HIGHLIGHT|BM25|LIKE|GLOB|LIKELY|UNLIKELY|LIKELIHOOD|SUBTYPE|LOAD_EXTENSION|UNISTR|UNISTR_QUOTE|CURRENT_.*|JSON_ERROR_POSITION|JSON_ARRAY_INSERT|ATN2)$/;
  assert.deepStrictEqual([...ada].filter((f) => !FN[f] && !internal.test(f)), [], 'ada di mesin tetapi belum disarankan');
  console.log('daftar fungsi cocok dengan mesin SQL OK');
}).catch((e) => { console.error(e); process.exit(1); });
