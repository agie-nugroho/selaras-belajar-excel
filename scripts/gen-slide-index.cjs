/*
 * Membuat js/data/slide-index.js: jumlah slide per pelajaran.
 * Halaman Beranda dan Kurikulum hanya butuh angka ini, jadi data slide lengkap
 * (js/data/slides.js, ~95 KB) cukup dimuat saat pelajaran dibuka.
 * Dijalankan otomatis sebelum build (npm run build). Cek: node scripts/gen-slide-index.cjs --check
 */
'use strict';
const fs = require('fs');
const path = require('path');

global.window = global;
require('../js/formula.js');
require('../js/data/slides.js');

const counts = {};
for (const [id, list] of Object.entries(global.SLIDES)) counts[id] = list.length;

const out = `/* Dibuat otomatis oleh scripts/gen-slide-index.cjs. Jangan diubah manual. */
(function (global) {
  'use strict';
  global.SLIDE_COUNT = ${JSON.stringify(counts)};
})(window);
`;
const file = path.join(__dirname, '..', 'js', 'data', 'slide-index.js');
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== out) { console.error('js/data/slide-index.js tidak sinkron. Jalankan: node scripts/gen-slide-index.cjs'); process.exit(1); }
  console.log('slide-index sinkron (' + Object.keys(counts).length + ' pelajaran)');
} else {
  fs.writeFileSync(file, out);
  console.log('slide-index ditulis (' + Object.keys(counts).length + ' pelajaran)');
}
