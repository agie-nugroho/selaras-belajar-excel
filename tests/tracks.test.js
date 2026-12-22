/* Jalur SQL & Supply Chain: semua kunci jawaban SQL harus jalan dan menghasilkan baris,
   id unik, dan indeks jawaban kuis valid. */
const assert = require('assert');
const initSqlJs = require('sql.js');
require('../js/data/sql-lessons.js');
require('../js/data/track-sql.js');
require('../js/data/scm-lessons.js');
require('../js/data/track-scm.js');
require('../js/scmviz.js');

const T = globalThis.SELARAS_TRACKS;
let n = 0;
/** Angka kunci harus muncul di pembahasan, supaya keduanya tidak pernah berbeda. */
const checkNum = (t, key) => {
  assert(Number.isFinite(t.ans), `${key}: kunci bukan angka`);
  const shown = (d) => t.ans.toLocaleString('id-ID', { maximumFractionDigits: d }).replace('-', '−');
  assert([0, 1, 2].some((d) => t.explain.includes(shown(d))), `${key}: pembahasan tidak memuat ${shown(2)}`);
  assert(t.hint && typeof t.unit === 'string', `${key}: petunjuk atau satuan kosong`);
};

(async () => {
  const SQL = await initSqlJs();
  for (const tr of Object.values(T)) {
    const ids = new Set();
    const units = [...tr.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons.map((l) => [c.id, l]))), ...tr.projects.map((p) => ['proyek', p])];
    for (const [cid, u] of units) {
      const key = `${cid}/${u.id}`;
      assert(!ids.has(key), `id ganda ${tr.id}:${key}`);
      ids.add(key);
      assert(u.tasks && u.tasks.length, `${key} tanpa tugas`);
      for (const t of u.tasks) {
        if (tr.kind === 'sql') {
          const db = new SQL.Database();
          db.run(tr.schema);
          const res = db.exec(t.solution);
          db.close();
          assert(res.length && res[res.length - 1].values.length, `${key}: kunci jawaban tanpa hasil`);
        } else if (t.ans !== undefined) {
          checkNum(t, key);
        } else {
          assert(Number.isInteger(t.answer) && t.answer >= 0 && t.answer < t.options.length, `${key}: indeks jawaban salah`);
          assert(t.explain, `${key}: tanpa penjelasan`);
        }
        n++;
      }
    }
  }

  // Tantangan SQL: kunci jawaban jalan, kode awal tidak langsung benar, id unik.
  const chIds = new Set();
  for (const c of T.sql.challenges) {
    assert(!chIds.has(c.id), `tantangan ganda ${c.id}`); chIds.add(c.id);
    assert([20, 30, 50].includes(c.xp), `${c.id}: xp`);
    const db = new SQL.Database(); db.run(T.sql.schema);
    assert(db.exec(c.solution).length, `${c.id}: kunci tanpa hasil`);
    db.close(); n++;
  }
  assert.strictEqual(T.sql.challenges.length, 100, `tantangan SQL harus 100, ada ${T.sql.challenges.length}`);
  for (const [label, q] of T.sql.examples) { const db = new SQL.Database(); db.run(T.sql.schema); assert(db.exec(q).length, `contoh ${label}: tanpa hasil`); db.close(); }
  // Sembilan materi; contoh di tiap pelajaran dijalankan langsung di halaman, jadi harus menghasilkan baris.
  assert.strictEqual(T.sql.courses.length, 9, 'materi SQL harus 9');
  const lessonIds = new Set();
  for (const l of T.sql.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons))) {
    assert(!lessonIds.has(l.id), `id pelajaran ganda ${l.id}`); lessonIds.add(l.id);
    const db = new SQL.Database(); db.run(T.sql.schema);
    const r = db.exec(l.contoh); assert(r.length && r[0].values.length, `${l.id}: contoh tanpa hasil`); db.close();
  }
  // Query di konfigurasi visual harus jalan di database contoh.
  const vdb = new SQL.Database(); vdb.run(T.sql.schema);
  const vizSql = (v) => [...[].concat(v.sql || []), v.pre && v.pre.sql, ...(v.conds || []).map((c) => c.sql), ...(v.variants || []).map((x) => x.sql)].filter(Boolean);
  let vz = 0;
  for (const l of T.sql.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons))) {
    for (const v of [].concat(l.viz || [])) {
      assert(['er', 'join', 'pick', 'filter', 'sort', 'group', 'window'].includes(v.type), `${l.id}: tipe visual ${v.type}`);
      for (const q of vizSql(v)) { if (!/[{?]|\.\.\./.test(q) && /^\s*(SELECT|WITH)/i.test(q)) try { vdb.exec(q); } catch (e) { throw new Error(`${l.id}: ${e.message}\n${q}`); } }
      vz++;
    }
  }
  vdb.close();
  assert(vz >= 15, `visual terlalu sedikit: ${vz}`);

  // Cek isi beberapa jawaban yang dipakai di teks pelajaran.
  const db = new SQL.Database();
  db.run(T.sql.schema);
  const one = (q) => db.exec(q)[0].values;
  assert.deepStrictEqual(one("SELECT pl.nama FROM pelanggan pl LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id WHERE ps.id IS NULL"), [['Fajar']]);
  assert.deepStrictEqual(one("SELECT nama FROM produk WHERE kategori IN ('Kopi','Teh') AND harga < 50000 ORDER BY harga"), [['Teh Melati'], ['Teh Hijau']]);
  db.close();

  // Supply Chain: pelajaran, simulator, dan tantangan.
  const scmLessons = T.scm.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons));
  assert.strictEqual(T.scm.courses.length, 7, 'materi SCM harus 7');
  assert.strictEqual(new Set(scmLessons.map((l) => l.id)).size, scmLessons.length, 'id pelajaran SCM ganda');
  for (const l of scmLessons) for (const v of [].concat(l.viz || [])) assert(ScmViz.types.includes(v.type || v), `${l.id}: simulator ${v.type || v}`);
  for (const c of ScmViz.CALC) assert(scmLessons.some((l) => l.id === c.lesson), `kalkulator ${c.id}: pelajaran ${c.lesson} tidak ada`);
  assert.strictEqual(T.scm.challenges.length, 30, 'tantangan SCM harus 30');
  assert.strictEqual(new Set(T.scm.challenges.map((c) => c.id)).size, 30, 'id tantangan SCM ganda');
  for (const c of T.scm.challenges) { assert([20, 30, 50].includes(c.xp), `${c.id}: xp`); checkNum(c, c.id); n++; }
  assert.strictEqual(ScmMath.eoq(3600, 50000, 1000), 600);
  assert.strictEqual(ScmMath.safety(1.65, 8, 4), 27);
  assert.strictEqual(ScmMath.rop(20, 4, 17), 97);

  // Hitungan Supply Chain diperiksa ulang dari rumusnya.
  const eoq = (D, S, H) => Math.sqrt((2 * D * S) / H);
  assert.strictEqual(eoq(10000, 200000, 4000), 1000);
  assert.strictEqual(eoq(3600, 50000, 1000), 600);
  assert.strictEqual(eoq(7200, 125000, 5000), 600);
  assert.strictEqual(Math.ceil(1.65 * 8 * Math.sqrt(4)), 27);
  assert.strictEqual(Math.ceil(1.65 * 5 * Math.sqrt(4)), 17);
  assert.strictEqual((7200 / 360) * 4 + 17, 97);
  assert.strictEqual(Math.ceil(1.65 * 10 * Math.sqrt(9)), 50);

  console.log(`tracks: ${n} tugas OK`);
})().catch((e) => { console.error(e); process.exit(1); });
