/*
 * Membaca gambar QRIS statis (PNG) dan menyimpan teksnya ke js/config.js.
 *
 *   node scripts/qris-read.cjs public/qris.png           # periksa saja
 *   node scripts/qris-read.cjs public/qris.png --write   # simpan ke config
 *
 * Gambar JPG/PDF? Ambil screenshot QR-nya lalu simpan sebagai PNG.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const jsQR = require('jsqr');
const QRIS = require('../js/qris.js');

const file = process.argv[2];
if (!file) { console.error('Pakai: node scripts/qris-read.cjs <gambar.png> [--write]'); process.exit(1); }

let png;
try { png = PNG.sync.read(fs.readFileSync(file)); } catch (e) {
  console.error('Gagal membaca gambar. Pastikan berkasnya PNG: ' + e.message);
  process.exit(1);
}
const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!code) { console.error('Kode QR tidak terbaca. Pakai gambar yang lebih tajam dan tidak terpotong.'); process.exit(1); }

const payload = code.data.trim();
const info = QRIS.inspect(payload);
if (!info.ok) { console.error('Bukan QRIS yang valid: ' + info.error); process.exit(1); }
if (info.dynamic) { console.error('Ini QRIS dinamis (sudah bernominal). Pakai QRIS statis dari GoPay Merchant.'); process.exit(1); }

console.log('QRIS statis valid');
console.log('  Merchant :', info.merchant);
console.log('  Kota     :', info.city);

if (process.argv.includes('--write')) {
  const cfg = path.join(__dirname, '..', 'js', 'config.js');
  let src = fs.readFileSync(cfg, 'utf8');
  const re = /payload: '[^']*'/;
  if (!re.test(src)) { console.error("Baris payload: '' tidak ditemukan di js/config.js."); process.exit(1); }
  src = src.replace(re, `payload: '${payload.replace(/'/g, "\'")}'`);
  if (/merchant: ''/.test(src)) src = src.replace(/merchant: ''/, `merchant: '${info.merchant.replace(/'/g, "\'")}'`);
  fs.writeFileSync(cfg, src);
  console.log('Tersimpan di js/config.js (qris.payload' + (info.merchant ? ' dan qris.merchant' : '') + ').');
} else {
  console.log('\nJalankan lagi dengan --write untuk menyimpannya ke js/config.js.');
}
