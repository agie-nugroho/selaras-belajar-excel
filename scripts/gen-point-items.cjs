/*
 * Membuat daftar item ber-XP (tabel public.point_items) dari js/data/lessons.js,
 * drills.js (latihan per fungsi), dan challenges.js (tantangan),
 * supaya server selalu mengenal setiap latihan, soal kuis, sub-materi, dan
 * pelajaran. Tanpa ini, pelajaran baru tidak memberi XP untuk akun yang masuk.
 *
 *   node scripts/gen-point-items.cjs          menulis blok di supabase/schema.sql
 *                                             dan supabase/patch-xp.sql
 *   node scripts/gen-point-items.cjs --check  gagal bila schema.sql belum sinkron
 *
 * Nilai XP harus sama dengan RULES di js/points.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');

global.window = global;
require('../js/formula.js');
require('../js/data/lessons.js');
require('../js/data/drills.js');
require('../js/data/challenges.js');
require('../js/data/sql-lessons.js');
require('../js/data/track-sql.js');
require('../js/data/scm-lessons.js');
require('../js/data/track-scm.js');

const XP = { exercise: 20, quiz: 10, sub: 5, lesson: 25 };

/** Jumlah sub-materi, dihitung sama seperti splitBody() di js/app.js (dipecah per <h2>). */
function subCount(html) {
  const parts = String(html || '').split(/<h2[\s>]/i);
  const hasText = (s) => s.replace(/<[^>]*>/g, '').trim() !== '' || /<(?!\/)[a-z]/i.test(s);
  const intro = hasText(parts[0]) ? 1 : 0;
  return Math.max(1, intro + parts.length - 1);
}

const rows = [];
for (const l of global.CURRICULUM.lessons) {
  (l.exercises || []).forEach((_, i) => rows.push([`ex:${l.id}:${i}`, XP.exercise]));
  (l.quiz || []).forEach((_, i) => rows.push([`q:${l.id}:${i}`, XP.quiz]));
  for (let i = 0; i < subCount(l.body); i++) rows.push([`sub:${l.id}:${i}`, XP.sub]);
  rows.push([`done:${l.id}`, XP.lesson]);
}
// Latihan per fungsi (halaman #/latihan): kunci ex:fn-<slug>:<i>.
let drillCount = 0;
for (const fn of global.DRILLS.fns) {
  fn.soal.forEach((_, i) => { rows.push([`ex:${fn.id}:${i}`, XP.exercise]); drillCount++; });
}
// Tantangan (halaman #/tantangan): satu soal per tantangan, kunci ex:ch-<slug>:0.
for (const ch of global.CHALLENGES.list) rows.push([`ex:${ch.id}:0`, ch.xp]);
// Selaras SQL & Supply Chain (js/tracks.js): latihan SQL ex:, kuis SCM q:, tantangan ex:sqlch-<id>:0 dan ex:scmch-<id>:0.
let trackCount = 0;
for (const tr of Object.values(global.SELARAS_TRACKS)) {
  const pre = tr.kind === 'sql' ? 'ex' : 'q';
  const amt = tr.kind === 'sql' ? XP.exercise : XP.quiz;
  const units = [...tr.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons.map((l) => [`${c.id}-${l.id}`, l]))), ...tr.projects.map((p) => [`${tr.id}p-${p.id}`, p])];
  for (const [id, u] of units) u.tasks.forEach((_, i) => { rows.push([`${pre}:${id}:${i}`, amt]); trackCount++; });
}
for (const [tr, pre] of [['sql', 'sqlch'], ['scm', 'scmch']]) for (const ch of global.SELARAS_TRACKS[tr].challenges) { rows.push([`ex:${pre}-${ch.id}:0`, ch.xp]); trackCount++; }

const BEGIN = '-- >>> point_items (dibuat otomatis oleh scripts/gen-point-items.cjs; jangan diubah manual)';
const END = '-- <<< point_items';
const block = [
  BEGIN,
  `-- ${global.CURRICULUM.lessons.length} pelajaran, ${drillCount} soal latihan fungsi, ${global.CHALLENGES.list.length} tantangan, ${trackCount} soal SQL/SCM, ${rows.length} item.`,
  'insert into public.point_items (key, amount) values',
  rows.map(([k, v]) => `  ('${k}', ${v})`).join(',\n'),
  'on conflict (key) do update set amount = excluded.amount;',
  END,
].join('\n');

const schemaFile = path.join(__dirname, '..', 'supabase', 'schema.sql');
const schema = fs.readFileSync(schemaFile, 'utf8').replace(/\r\n/g, '\n');
const a = schema.indexOf(BEGIN);
const b = schema.indexOf(END);
if (a < 0 || b < a) { console.error('Penanda point_items tidak ditemukan di supabase/schema.sql'); process.exit(1); }
const next = schema.slice(0, a) + block + schema.slice(b + END.length);

if (process.argv.includes('--check')) {
  if (next !== schema) { console.error('point_items di schema.sql tidak sinkron. Jalankan: node scripts/gen-point-items.cjs'); process.exit(1); }
  console.log(`point_items sinkron (${rows.length} item)`);
} else {
  fs.writeFileSync(schemaFile, next);
  fs.writeFileSync(path.join(__dirname, '..', 'supabase', 'patch-xp.sql'),
    '-- Patch XP: daftarkan semua pelajaran, sub-materi, pelajaran selesai, dan soal latihan per fungsi sebagai item ber-XP.\n'
    + '-- Jalankan di Supabase > SQL Editor. Aman dijalankan berulang.\n\n' + block + '\n');
  console.log(`point_items ditulis (${rows.length} item)`);
}

module.exports = { subCount };
