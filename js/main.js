/*
 * Titik masuk Vite. Urutan impor sama dengan urutan <script> lama, karena tiap
 * berkas memasang dirinya ke window (XL, CURRICULUM, dll.) dan dipakai berkas
 * sesudahnya. Vite menggabungkan, memperkecil, dan memberi nama ber-hash.
 *
 * Data slide dan dataset tidak diimpor di sini: keduanya besar dan hanya dipakai
 * di halaman pelajaran dan dataset, jadi dimuat terpisah oleh app.js (lazyData).
 */
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '../css/styles.css';
import '../css/account.css';

import './config.js';
import './auth.js';
import './analytics.js';
import './points.js';
import './gamify.js';
import './formula.js';
import './sheet.js';
import './formula-assist.js';
import './data/lessons.js';
import './data/reference.js';
import './data/slide-index.js';
import './widgets.js';
import './figures.js';
import './slides.js';
import './mascot.js';
import './dialog.js';
import './account.js';
import './app.js';
