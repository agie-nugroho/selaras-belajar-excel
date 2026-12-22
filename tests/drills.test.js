/* Uji bank soal Latihan per fungsi dan Tantangan. Jalankan: node tests/drills.test.js */
'use strict';
const assert = require('assert');
global.window = global;
require('../js/formula.js');
require('../js/sheet.js');
require('../js/data/lessons.js');
require('../js/data/drills.js');
require('../js/data/challenges.js');

const XL = global.XL;
const { DRILLS, CHALLENGES } = global;
const ROLES = new Set(Object.keys(DRILLS.roles));
const LV = new Set(['Mudah', 'Sedang', 'Sulit']);
const DOMAINS = new Set(CHALLENGES.domains.map((x) => x.id));

// Jumlah isi yang ditulis di beranda utama harus sama dengan datanya.
require('../js/data/reference.js');
require('../js/data/datasets.js');
require('../js/scmviz.js');
const app = require('fs').readFileSync(require('path').join(__dirname, '../js/app.js'), 'utf8');
for (const teks of [
  `'Latihan per fungsi', '${DRILLS.fns.reduce((a, f) => a + f.soal.length, 0)} soal'`,
  `'Tantangan', '${CHALLENGES.list.length} soal'`,
  `'Dataset CSV', '${new Set(global.DATASETS.list.map((d) => d.field)).size} bidang'`,
  `<strong>${global.DATASETS.list.length}</strong><span>dataset CSV`,
  `'Kamus fungsi', '${global.REFERENCE.functions.length} fungsi'`,
  `'Kalkulator', '${global.ScmViz.CALC.length} alat'`,
]) assert(app.includes(teks), `beranda tidak memuat ${teks}`);

/** Sama dengan buildModel() di js/app.js. */
function buildModel(data, size, minRows = 0, minCols = 0) {
  const width = data.reduce((m, r) => Math.max(m, r.length), 0);
  const rows = size ? size[0] : Math.max(data.length + 2, 6);
  const cols = size ? size[1] : Math.max(width + 1, 4);
  return new XL.SheetModel(Math.max(rows, minRows), Math.max(cols, minCols)).load(data);
}

function checkSheet(ex, at, mustUse) {
  const model = buildModel(ex.data, ex.size);
  const a = XL.parseAddress(ex.answer);
  const b = ex.fill ? XL.parseAddress(ex.fill) : a;
  if (b.r >= model.rows || b.c >= model.cols) { bad(at, `sel jawaban ${ex.fill || ex.answer} di luar lembar ${model.rows}x${model.cols}`); return; }
  const used = XL.functionsUsed(XL.parse(ex.solution.slice(1)));
  if (mustUse && !used.has(mustUse)) bad(at, `solusi tidak memakai ${mustUse}`);
  for (const r of ex.requires || []) if (!used.has(r)) bad(at, `solusi tidak memakai fungsi wajib ${r}`);
  if (!XL.hasReference(XL.parse(ex.solution.slice(1)))) bad(at, 'solusi tidak merujuk sel');
  for (let r = a.r; r <= b.r; r++) {
    for (let c = a.c; c <= b.c; c++) {
      const cell = model.getCell(r, c);
      if (cell && cell.raw !== '' && cell.raw !== null) bad(at, `sel jawaban ${XL.toAddress(r, c)} sudah berisi data`);
      model.setCell(r, c, XL.shiftFormula(ex.solution, r - a.r, c - a.c), ex.answerFormat);
    }
  }
  model.recalc();
  // Lembar di halaman soal diberi baris/kolom kosong tambahan; hasilnya tidak boleh ikut berubah.
  const wide = buildModel(ex.data, ex.size, 15, 12);
  for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) wide.setCell(r, c, XL.shiftFormula(ex.solution, r - a.r, c - a.c), ex.answerFormat);
  wide.recalc();
  for (let r = 0; r < model.rows; r++) for (let c = 0; c < model.cols; c++) if (model.displayText(r, c) !== wide.displayText(r, c)) bad(at, `${XL.toAddress(r, c)} berubah di lembar besar: ${model.displayText(r, c)} -> ${wide.displayText(r, c)}`);
  for (let r = a.r; r <= b.r; r++) {
    for (let c = a.c; c <= b.c; c++) {
      const v = model.valueAt(r, c);
      if (XL.isErr(v)) bad(at, `${XL.toAddress(r, c)} menghasilkan ${v.code}`);
      if (v === null || v === undefined || v === '') bad(at, `${XL.toAddress(r, c)} kosong`);
    }
  }
}

let fail = 0;
let count = 0;
const bad = (where, msg) => { fail++; console.error(`GAGAL ${where}: ${msg}`); };
const slugs = new Set();

for (const fn of DRILLS.fns) {
  if (slugs.has(fn.slug)) bad(fn.name, 'slug ganda');
  slugs.add(fn.slug);
  if (!XL.FUNCTIONS[fn.name]) bad(fn.name, 'fungsi tidak didukung mesin rumus');
  if (!fn.soal.length) bad(fn.name, 'tidak ada soal');
  fn.soal.forEach((ex, i) => {
    count++;
    const at = `${fn.name} #${i + 1}`;
    if (!ROLES.has(ex.role)) bad(at, `role tidak dikenal: ${ex.role}`);
    if (!LV.has(ex.lv)) bad(at, `tingkat tidak dikenal: ${ex.lv}`);
    for (const k of ['title', 'prompt', 'answer', 'solution', 'hint', 'explain']) if (!ex[k]) bad(at, `kolom ${k} kosong`);
    checkSheet(ex, at, fn.name);
  });
}

for (const l of global.CURRICULUM.lessons) {
  l.exercises.forEach((ex, i) => { count++; checkSheet(ex, `pelajaran ${l.id} #${i + 1}`, null); });
}

if (XL.bumpDecimals('#,##0', 1) !== '#,##0.0' || XL.bumpDecimals('0.0%', -1) !== '0%' || XL.bumpDecimals(null, 1) !== '0.0' || XL.bumpDecimals('dd/mm/yyyy', 1) !== 'dd/mm/yyyy') bad('format', 'tambah/kurangi desimal salah');

const chSlugs = new Set();
for (const ch of CHALLENGES.list) {
  const at = `tantangan ${ch.slug}`;
  if (chSlugs.has(ch.slug)) bad(at, 'slug ganda');
  chSlugs.add(ch.slug);
  if (!DOMAINS.has(ch.domain)) bad(at, `domain tidak dikenal: ${ch.domain}`);
  if (!LV.has(ch.lv)) bad(at, `tingkat tidak dikenal: ${ch.lv}`);
  if (!ch.hints || !ch.hints.length) bad(at, 'tidak ada petunjuk');
  for (const k of ['title', 'prompt', 'answer', 'solution', 'explain']) if (!ch[k]) bad(at, `kolom ${k} kosong`);
  for (const r of ch.requires || []) if (!XL.FUNCTIONS[r]) bad(at, `fungsi ${r} tidak didukung`);
  checkSheet(ch, at, null);
}
const akun = require('fs').readFileSync(require('path').join(__dirname, '../js/account.js'), 'utf8');
const chAngka = `ch: [${CHALLENGES.list.filter((c) => c.free).length}, ${CHALLENGES.list.length}]`;
if (!akun.includes(chAngka)) bad('halaman harga', `angka tantangan Excel harus ${chAngka}`);
for (const d of DOMAINS) if (!CHALLENGES.list.some((c) => c.domain === d && c.free)) bad(`domain ${d}`, 'tidak ada tantangan gratis');

if (fail) { console.error(`\n${fail} masalah di ${count} soal latihan dan ${CHALLENGES.list.length} tantangan.`); process.exit(1); }
console.log(`drills: ${DRILLS.fns.length} fungsi, ${count} soal; tantangan: ${CHALLENGES.list.length}; semua valid`);
