/* Alat bantu: Bedah Rumus, Bedah Query, Cek Stok, Cari cepat, dan jendela contoh beranda.
   Contoh di situs harus terbaca tanpa peringatan salah, dan setiap perbaikan otomatis harus benar-benar memperbaiki. */
const assert = require('assert');
const initSqlJs = require('sql.js');
globalThis.window = globalThis;
globalThis.document = globalThis.document || {};
['formula', 'data/reference', 'formula-assist', 'formula-explain', 'data/lessons', 'data/sql-lessons', 'data/track-sql', 'sqllint', 'sql-explain', 'scmviz', 'cek-stok', 'search', 'hero']
  .forEach((f) => require(`../js/${f}.js`));

const { REFERENCE, XL, CURRICULUM, SELARAS_TRACKS, SqlLint, SqlExplain, SelarasStok, SelarasSearch, SelarasHero } = globalThis;
let n = 0;

/* ---------- Bedah Rumus ---------- */
const lessonIds = new Set(CURRICULUM.lessons.map((l) => l.id));
Object.entries(REFERENCE.lessonOf).forEach(([fn, id]) => { assert(lessonIds.has(id), `lessonOf ${fn}: pelajaran ${id} tidak ada`); n++; });
REFERENCE.functions.forEach((f) => {
  const r = XL.explainFormula(f.example);
  assert(r.ok, `${f.name}: ${f.example} tidak terbaca (${r.error && r.error.msg})`);
  const salah = r.notes.filter((x) => x.kind === 'salah');
  assert(!salah.length, `${f.name}: ${f.example} dianggap salah: ${salah.map((x) => x.text)}`);
  assert(r.summary && r.steps.length, `${f.name}: tanpa penjelasan`);
  n++;
});
['=SUMM(A1:A3)', '=SUM(A1,B2', '=SUM(A1))', '=VLOOKUP(A2,F2:H6,3)', '=IF(10<A1<20,"ya","tidak")'].forEach((src) => {
  const r = XL.explainFormula(src);
  const fixes = [r.error && r.error.fix, ...(r.notes || []).map((x) => x.fix)].filter(Boolean);
  fixes.forEach((fix) => { assert(XL.explainFormula(fix).ok, `perbaikan ${src} -> ${fix} tidak terbaca`); });
  assert(fixes.length || (r.notes || []).length || r.error, `${src}: tidak ada peringatan`);
  n++;
});
['', '=', 'halo dunia', '=A1 B1'].forEach((src) => { assert.strictEqual(XL.explainFormula(src).ok, false, `"${src}" seharusnya ditolak`); n++; });

/* ---------- Cek Stok ---------- */
const S = SelarasStok.decide;
assert.deepStrictEqual(S({ stock: 40, day: 0, lead: 3, safe: 2, cover: 14 }), { kind: 'diam' });
assert.deepStrictEqual(S({ stock: 10, day: 5, lead: 3, safe: 2, cover: 14 }), { kind: 'kini', rop: 25, left: 2, qty: 85, gap: 1 });
assert.deepStrictEqual(S({ stock: 25, day: 5, lead: 3, safe: 2, cover: 14 }).kind, 'kini', 'tepat di titik pesan ulang harus pesan');
assert.deepStrictEqual(S({ stock: 61, day: 5, lead: 3, safe: 2, cover: 14 }), { kind: 'nanti', rop: 25, left: 12.2, wait: 8 });
assert.deepStrictEqual(SelarasStok.parseCells('Barang\tStok\tTerjual\tLama\r\nGula, pasir\t1.250\t30\t4\r\n'), [['Gula, pasir', '1.250', '30', '4']]);
assert.deepStrictEqual(SelarasStok.parseCells('Kopi;10;2;3\nTeh;5;1;3'), [['Kopi', '10', '2', '3'], ['Teh', '5', '1', '3']]);
n += 6;

/* ---------- Jendela stok di beranda ---------- */
for (let d = 2; d <= 10; d++) {
  for (let L = 1; L <= 7; L++) {
    const { rop, days } = SelarasHero.simulate(d, L);
    assert.strictEqual(rop, d * L + 10);
    assert(days.every((x) => x.stock > 0), `stok habis pada d=${d}, L=${L}`);
    n++;
  }
}

/* ---------- Cari cepat ---------- */
const items = [
  ...CURRICULUM.lessons.map((l) => ({ k: 'Pelajaran', t: l.title, d: l.summary || '' })),
  ...REFERENCE.functions.map((f) => ({ k: 'Fungsi', t: f.name, d: f.desc })),
];
const names = (q) => SelarasSearch.find(items, q).flatMap((g) => g.items.map((x) => x.t));
assert.strictEqual(names('sumif')[0], 'SUMIF');
assert(names('menjumlahkan angka').includes('SUM'), 'kata kerja berimbuhan tidak ketemu');
assert.deepStrictEqual(SelarasSearch.find(items, '   '), []);
assert.deepStrictEqual(SelarasSearch.find(items, 'qwxzptk'), []);
n += 4;

/* ---------- Bedah Query ---------- */
(async () => {
  const SQL = await initSqlJs();
  const tr = SELARAS_TRACKS.sql;
  const tables = SqlLint.tables(tr.schema);
  const lessons = tr.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons));
  const sqlIds = new Set(lessons.map((l) => l.id));
  const queries = [...tr.examples.map((e) => e[1]), ...tr.challenges.map((c) => c.solution),
    ...[...lessons, ...tr.projects].flatMap((u) => u.tasks.map((t) => t.solution))].filter(Boolean);
  const run = (sql) => {
    const db = new SQL.Database();
    try { db.run(tr.schema); const x = db.exec(sql); return x.length ? x[x.length - 1].values : []; } finally { db.close(); }
  };
  for (const q of queries) {
    const r = SqlExplain.explain(q, tables);
    assert(r.ok, `tidak terbaca: ${q}`);
    assert(!r.notes.some((x) => x.kind === 'salah'), `dianggap salah: ${q}`);
    r.words.forEach((w) => assert(!w.lesson || sqlIds.has(w.lesson), `kata ${w.w}: pelajaran ${w.lesson} tidak ada`));
    const steps = r.blocks.flatMap((b) => b.steps);
    steps.forEach((s) => { if (s.sql) run(s.sql); });
    const hasil = run(q);
    assert.deepStrictEqual(run(steps[steps.length - 1].sql), hasil, `langkah terakhir beda hasil: ${q}`);
    assert.deepStrictEqual(run(r.text), hasil, `versi rapi beda hasil: ${q}`);
    n++;
  }
  const salah = SqlExplain.explain('SELCT nama FROM pelanggan', tables);
  assert(!salah.ok && salah.error.msg, 'salah ketik SELECT harus ditolak dengan pesan');
  assert.strictEqual(SqlExplain.explain('', tables).ok, false);
  n += 2;
  console.log(`alat: ${n} pemeriksaan lolos`);
})().catch((e) => { console.error(e); process.exit(1); });
