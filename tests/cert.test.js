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
    const want = lessons.filter((l) => l.level === L.id).map((l) => l.id);
    const got = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
    if (!got || got.join(',') !== want.join(',')) {
      fail++;
      console.error(`✗ ${file}: daftar pelajaran level ${L.id} tidak sama dengan lessons.js`);
    }
  }
}
if (fail) { console.error('Perbarui public.cert_lessons di file SQL di atas.'); process.exit(1); }
console.log(`sertifikat: daftar pelajaran ${levels.length} level sinkron dengan SQL`);
