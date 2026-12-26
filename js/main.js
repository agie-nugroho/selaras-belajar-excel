/*
 * Titik masuk Vite. Urutan impor sama dengan urutan <script> lama, karena tiap
 * berkas memasang dirinya ke window (XL, CURRICULUM, dll.) dan dipakai berkas
 * sesudahnya. Vite menggabungkan, memperkecil, dan memberi nama ber-hash.
 *
 * Data contoh rumus, dataset, dan gambar interaktif tidak diimpor di sini: besar dan hanya dipakai
 * di halaman pelajaran dan dataset, jadi dimuat terpisah oleh app.js (lazyData).
 */
import '@fontsource/geist-sans/latin-400.css';
import '@fontsource/geist-sans/latin-500.css';
import '@fontsource/geist-sans/latin-600.css';
import '@fontsource/geist-sans/latin-700.css';
import '@fontsource/geist-mono/latin-400.css';
import '@fontsource/geist-mono/latin-500.css';
import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '../css/styles.css';
import '../css/account.css';
import '../css/live.css';

import './config.js';
import './auth.js';
import './analytics.js';
import './points.js';
import './gamify.js';
import './formula.js';
import './sheet.js';
import './formula-assist.js';
import './ribbon.js';
import './data/lessons.js';
import './data/reference.js';
import './widgets.js';
import './demos.js';
import './mascot.js';
import './covers.js';
import './field.js';
import './skymap.js';
import './hero.js';
import './suara.js';
import './dialog.js';
import './data/sql-lessons.js';
import './data/track-sql.js';
import './data/scm-lessons.js';
import './data/track-scm.js';
import './data/exam-bank.js';
import './sqllint.js';
import './tracks.js';
import './account.js';
import './search.js';
import './app.js';
import './effects.js';
