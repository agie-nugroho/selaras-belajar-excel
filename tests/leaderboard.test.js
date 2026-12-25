/* Uji nomor papan peringkat: tidak boleh ada yang kembar. Jalankan: node tests/leaderboard.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const win = { localStorage: { getItem: () => null, setItem() {} }, addEventListener() {} };
new Function('window', 'localStorage', fs.readFileSync(path.join(__dirname, '../js/points.js'), 'utf8'))(win, win.localStorage);
const nomor = (rows) => win.Points.uniqueRanks(rows).map((r) => r.rank);

// Fungsi server lama: XP sama mendapat nomor sama.
assert.deepStrictEqual(nomor([{ rank: 1 }, { rank: 2 }, { rank: 2 }, { rank: 2 }, { rank: 5 }]), [1, 2, 3, 4, 5]);
// Baris "kamu" di luar daftar tetap memakai nomor aslinya (dan bigint bisa datang sebagai teks).
assert.deepStrictEqual(nomor([{ rank: '1' }, { rank: '1' }, { rank: '57', is_me: true }]), [1, 2, 57]);
// Fungsi baru: nomor sudah unik, tidak berubah.
assert.deepStrictEqual(nomor([{ rank: 1 }, { rank: 2 }, { rank: 40 }, { rank: 41, is_me: true }]), [1, 2, 40, 41]);
console.log('Papan peringkat: semua uji lolos.');
