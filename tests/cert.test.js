/*
 * Memastikan daftar pelajaran per level di fungsi SQL public.cert_lessons
 * (supabase/schema.sql dan supabase/patch-sertifikat.sql) sama dengan
 * js/data/lessons.js. Bila berbeda, server menolak atau keliru menerbitkan sertifikat.
 */
'use strict';
const fs = require('fs');
const path = require('path');

global.window = global;
require('../js/formula.js');
require('../js/data/lessons.js');

const { levels, lessons } = global.CURRICULUM;
let fail = 0;
for (const file of ['schema.sql', 'patch-sertifikat.sql']) {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', file), 'utf8');
  for (const L of levels) {
    const m = sql.match(new RegExp(`when '${L.id}' then array\\[([^\\]]*)\\]`));
    const want = lessons.filter((l) => l.level === L.id && !l.intro).map((l) => l.id);
    const got = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
    if (!got || got.join(',') !== want.join(',')) {
      fail++;
      console.error(`✗ ${file}: daftar pelajaran level ${L.id} tidak sama dengan lessons.js`);
    }
  }
}
// Sertifikat per materi dihitung server dari point_items dengan pola ex:<materi>-% dan q:<materi>-%.
require('../js/data/sql-lessons.js');
require('../js/data/track-sql.js');
require('../js/data/scm-lessons.js');
require('../js/data/track-scm.js');
require('../js/data/exam-bank.js');
const xp = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'patch-xp.sql'), 'utf8');
const itemKeys = [...xp.matchAll(/\('((?:ex|q|sub|done):[^']+)'/g)].map((m) => m[1]);
for (const [id, pre] of [['sql', 'ex:sql-'], ['scm', 'q:scm-']]) {
  const tr = global.SELARAS_TRACKS[id];
  const ls = tr.courses.flatMap((c) => c.chapters.flatMap((h) => h.lessons).map((l) => [c, l]));
  const want = ls.flatMap(([c, l]) => l.tasks.map((_, i) => `${pre.split(':')[0]}:${c.id}-${l.id}:${i}`)).sort();
  const got = itemKeys.filter((k) => k.startsWith(pre)).sort();
  if (want.join() !== got.join()) { fail++; console.error(`✗ patch-xp.sql: kunci ${pre}* tidak sama dengan pelajaran ${id}`); }
  for (const c of tr.courses) {
    // Pola satu materi tidak boleh ikut menghitung pelajaran materi lain.
    const key = `${pre.split(':')[0]}:${c.id}-`;
    const n = c.chapters.flatMap((h) => h.lessons).reduce((s, l) => s + l.tasks.length, 0);
    const hit = itemKeys.filter((k) => k.startsWith(key)).length;
    if (hit !== n) { fail++; console.error(`✗ ${key}% cocok dengan ${hit} kunci, seharusnya ${n}`); }
  }
  const ids = tr.courses.map((c) => c.id).join();
  for (const file of ['schema.sql', 'patch-sertifikat.sql']) {
    const m = fs.readFileSync(path.join(__dirname, '..', 'supabase', file), 'utf8').match(new RegExp(`when '${id}' then array\\[([^\\]]*)\\]`));
    if (!m || m[1].replace(/[' ]/g, '') !== ids) { fail++; console.error(`✗ ${file}: cert_parts('${id}') tidak sama dengan daftar materi`); }
  }
  // Bank soal: tiap materi minimal 12 soal (ujiannya 10), jawaban valid, pilihan tidak kembar.
  const courseOf = new Map(ls.map(([c, l]) => [l.id, c.id]));
  for (const c of tr.courses) {
    const n = tr.exam.filter((q) => courseOf.get(q.l) === c.id).length;
    if (n < 12) { fail++; console.error(`✗ soal ujian ${c.id} baru ${n}, minimal 12`); }
  }
  for (const q of tr.exam) {
    if (!courseOf.has(q.l) || q.options.length !== 4 || new Set(q.options).size !== 4 || !(q.answer in q.options)) { fail++; console.error(`✗ soal ujian ${id} rusak: ${q.q}`); }
  }
  if (new Set(tr.exam.map((q) => q.q)).size !== tr.exam.length) { fail++; console.error(`✗ ada soal ujian ${id} yang kembar`); }
}
if (fail) { console.error('Samakan lagi file SQL dan data di atas.'); process.exit(1); }
console.log(`sertifikat: daftar pelajaran ${levels.length} level sinkron dengan SQL`);
