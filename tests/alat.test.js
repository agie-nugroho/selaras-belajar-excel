/* Alat bantu: Bedah Rumus, Bedah Query, Cek Stok, Cari cepat, dan jendela contoh beranda.
   Contoh di situs harus terbaca tanpa peringatan salah, dan setiap perbaikan otomatis harus benar-benar memperbaiki. */
const assert = require('assert');
const initSqlJs = require('sql.js');
globalThis.window = globalThis;
globalThis.document = globalThis.document || {};
['formula', 'data/reference', 'formula-assist', 'formula-explain', 'data/lessons', 'data/sql-lessons', 'data/track-sql', 'sqllint', 'sql-explain', 'scmviz', 'cek-stok', 'search', 'hero', 'sheet', 'data/scm-lessons', 'data/track-scm', 'kilat', 'data/datasets', 'lab']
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
// Hitung langsung di kotak pencarian: hanya rumus utuh yang tidak menunjuk sel.
const hasil = (f) => (SelarasSearch.hitung(f) || {}).teks;
assert.strictEqual(hasil('=15%*200000'), '30.000');
assert.strictEqual(hasil('=SUM(1;2;3)'), '6');
assert.strictEqual(hasil('=PROPER("budi santoso")'), 'Budi Santoso');
assert.strictEqual(hasil('=DATE(2026,12,1)+30'), '31/12/2026');
assert.strictEqual(SelarasSearch.hitung('=1/4').salin, '0.25');
['=', '=1+', '=A1+1', '=SUM(A1:A3)', '=1/0', '=SUMM(1)', '=SEQUENCE(3)'].forEach((f) => assert.strictEqual(SelarasSearch.hitung(f), null, f));
n += 4;

/* ---------- Kilat 60 detik ---------- */
const K = globalThis.SelarasKilat;
const benih = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const judulAda = (pel) => {
  const [p, c, id] = pel.split('/');
  if (p === 'excel') return lessonIds.has(c);
  const kursus = SELARAS_TRACKS[p].courses.find((x) => x.id === c);
  return !!kursus && kursus.chapters.flatMap((h) => h.lessons).some((l) => l.id === id);
};
const soalSql = [];
Object.entries(K.BANK).forEach(([p, bank]) => bank.forEach((buat, i) => {
  for (let s = 1; s <= 60; s++) {
    const q = buat(K.pengacak(benih(s * 7919)));
    const apa = `kilat ${p}[${i}] ${q.jenis} benih ${s}: ${JSON.stringify(q)}`;
    assert.strictEqual(q.opsi.length, 4, `bukan 4 pilihan: ${apa}`);
    assert.strictEqual(new Set(q.opsi).size, 4, `pilihan kembar: ${apa}`);
    assert(q.opsi.includes(q.jawab), `jawaban tidak ada di pilihan: ${apa}`);
    assert(!q.opsi.some((o) => /NaN|undefined|Infinity|null/.test(o)), `pilihan rusak: ${apa}`);
    assert(judulAda(q.pel), `pelajaran tidak ada: ${apa}`);
    assert(q.jenis === 'galat' || !q.jawab.startsWith('#'), `rumus galat: ${apa}`);
    if (q.tampak.sql) soalSql.push(q);
    n++;
  }
}));
assert.deepStrictEqual([1, 2, 5, 9].map(K.nilai), [10, 20, 50, 50]);
{ const lalu = []; const a = K.pengacak(benih(5)); for (let i = 0; i < 40; i++) { const q = K.soal('campur', i, lalu, a, ['excel', 'sql']); assert(q.p !== 'scm', 'jalur mati ikut keluar'); lalu.push(q.p + q.jenis); } n++; }

/* ---------- Bedah Query ---------- */
(async () => {
  const SQL = await initSqlJs();
  // Jawaban soal Kilat SQL harus sama dengan hasil SQLite sungguhan.
  for (const q of soalSql) {
    const db = new SQL.Database();
    db.run('CREATE TABLE pesanan (id INTEGER, kota TEXT, total INTEGER)');
    q.tampak.baris.forEach((b) => db.run('INSERT INTO pesanan VALUES (?, ?, ?)', b));
    const baris = db.exec(q.tampak.sql)[0].values; db.close();
    assert.strictEqual(q.jawab, String(q.ask.startsWith('Berapa baris') ? baris.length : baris[0][0]), `kunci salah: ${JSON.stringify(q)}`);
    n++;
  }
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
  /* ---------- Lab Data ---------- */
  // Angka di grafik, rumus Excel, dan query SQL yang ditampilkan harus menghasilkan nilai yang sama.
  const Lab = globalThis.SelarasLab;
  const dekat = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  for (const d of globalThis.DATASETS.list) {
    const D = Lab.siapkan(d); const S0 = Lab.awal(D);
    const lembar = new XL.SheetModel(d.rows.length + 1, d.columns.length + 1); const data = [d.columns.map((c) => ({ v: c.name })), ...d.rows.map((r) => r.map((v, j) => (v === '' ? null : d.columns[j].type === 'tanggal' ? { v: XL.interpretInput(v).raw, f: XL.DATE_FMT } : v)))];
    const db = new SQL.Database(); const q = (x) => `"${x}"`;
    db.run(`CREATE TABLE ${D.tabel} (${d.columns.map((c) => `${q(c.name)} ${['teks', 'tanggal'].includes(c.type) ? 'TEXT' : 'NUMERIC'}`).join(', ')})`);
    const isi = db.prepare(`INSERT INTO ${D.tabel} VALUES (${d.columns.map(() => '?').join(',')})`);
    d.rows.forEach((r) => isi.run(r.map((v) => (v === '' ? null : v)))); isi.free();
    const pilihan = [...D.grup.flatMap((k) => ['hitung', 'jumlah', 'rata'].filter((a) => Lab.bisa(D, a)).map((aksi) => ({ ...S0, aksi, g: k.j }))), ...D.angka.map((k) => ({ ...S0, aksi: 'sebar', s: k.j })), ...(D.angka.length > 1 ? D.angka.map((k, i) => ({ ...S0, aksi: 'hubung', x: k.j, y: D.angka[(i + 1) % D.angka.length].j })) : [])];
    assert(pilihan.length > 5, `${d.id}: pilihan lab terlalu sedikit`);
    // Semua rumus dipasang sekaligus di kolom terakhir, jadi lembarnya cukup dihitung sekali.
    const semua = pilihan.map((S) => [S, Lab.hasil(D, S)]); const rumus = [...new Set(semua.flatMap(([, R]) => (R.aksi === 'hubung' ? [R.rumus(0)] : R.grup.map((g, i) => R.rumus(i)))).filter(Boolean))];
    assert(rumus.length <= data.length, `${d.id}: rumus lebih banyak daripada baris`); rumus.forEach((f, i) => { data[i][d.columns.length] = f; }); lembar.load(data); lembar.recalc();
    const excel = (f) => Number(lembar.valueAt(rumus.indexOf(f), d.columns.length));
    for (const [S, R] of semua) { const apa = `lab ${d.id} ${JSON.stringify(S)}`; const baris = db.exec(R.sql)[0].values;
      assert(R.kalimat && !/NaN|undefined|Infinity/.test(R.kalimat + JSON.stringify(R.tabel)), `${apa}: ${R.kalimat}`);
      assert.strictEqual(R.grup.reduce((a, g) => a + g.baris.length, 0) + R.lewat, D.n, `${apa}: ada baris hilang`);
      if (S.aksi === 'hubung') { assert.strictEqual(baris.length, R.n, `${apa}: SQL`); assert(dekat(excel(R.rumus(0)), R.r) || !R.r, `${apa}: ${R.rumus(0)}`); n++; continue; }
      const berisi = R.grup.filter((g) => g.baris.length); if (!berisi.some((g) => g.label === 'Lainnya')) assert.strictEqual(baris.filter((b) => b[1] !== null).length, berisi.length, `${apa}: jumlah kelompok SQL`);
      R.grup.forEach((g, i) => {
        const f = R.rumus(i); if (f) { assert(dekat(excel(f), g.nilai), `${apa}: ${f} = ${excel(f)}, di grafik ${g.nilai}`); n++; }
        if (!g.baris.length || g.label === 'Lainnya') return;
        assert(baris.some((b) => dekat(b[1], g.nilai) && (S.aksi === 'sebar' ? dekat(b[0], g.lo) : String(b[0]) === String(g.key) || (b[0] === null && g.label === '(kosong)'))), `${apa}: ${g.label} tidak cocok dengan SQL`); n++;
      });
    }
    db.close();
  }
  const T = Lab.dariTeks('Tanggal\tKota\tOmzet\tDiskon\n1/12/2026\tSolo\tRp1.250.000\t10%\n15/12/2026\tTegal\tRp900.000\t5%\n03/01/2027\tSolo\t\t12,5%\n');
  assert.deepStrictEqual(T.columns.map((c) => c.type), ['tanggal', 'teks', 'rupiah', 'persen']);
  assert.deepStrictEqual(T.rows, [['2026-12-01', 'Solo', 1250000, 0.1], ['2026-12-15', 'Tegal', 900000, 0.05], ['2027-01-03', 'Solo', '', 0.125]]);
  assert.deepStrictEqual(Lab.dariTeks('nama;nilai\n"Budi; S";7,5\nAni;8\n"Si ""Oki""";9').rows, [['Budi; S', 7.5], ['Ani', 8], ['Si "Oki"', 9]]);
  assert.deepStrictEqual(Lab.dariTeks('a,1.234\nb,2.500\nc,900').columns.map((c) => c.name), ['Kolom A', 'Kolom B'], 'tabel tanpa judul kolom');
  assert.deepStrictEqual(Lab.dariTeks('x,y\na,1.5\nb,2.250\nc,3.1').rows.map((r) => r[1]), [1.5, 2.25, 3.1], 'titik desimal');
  assert.throws(() => Lab.dariTeks('halo dunia'), /belum terbaca/);
  n += 6;

  console.log(`alat: ${n} pemeriksaan lolos`);
})().catch((e) => { console.error(e); process.exit(1); });
