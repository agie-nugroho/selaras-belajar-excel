/* Uji QRIS dinamis. Jalankan: node tests/qris.test.js */
'use strict';
const Q = require('../js/qris.js');

let pass = 0;
let fail = 0;
function ok(name, cond, info) {
  if (cond) pass++;
  else { fail++; console.log('GAGAL:', name, info === undefined ? '' : info); }
}

// QRIS statis FIKTIF (bukan merchant sungguhan), dibangun lalu diberi CRC.
const tlv = (t, v) => t + String(v.length).padStart(2, '0') + v;
const merchantInfo = tlv('00', 'ID.CO.CONTOH.WWW') + tlv('01', '936000000000000001') + tlv('02', 'ID1020000000001') + tlv('03', 'UMI');
const body = tlv('00', '01') + tlv('01', '11') + tlv('26', merchantInfo) + tlv('51', tlv('00', 'ID.CO.QRIS.WWW') + tlv('02', 'ID1020000000001') + tlv('03', 'UMI'))
  + tlv('52', '5812') + tlv('53', '360') + tlv('55', '01') + tlv('58', 'ID') + tlv('59', 'TOKO CONTOH') + tlv('60', 'PURWOKERTO') + tlv('61', '53111') + '6304';
const STATIC = body + Q.crc16(body);

ok('crc16 vektor standar', Q.crc16('123456789') === '29B1', Q.crc16('123456789'));

const info = Q.inspect(STATIC);
ok('statis valid', info.ok, info.error);
ok('nama merchant', info.merchant === 'TOKO CONTOH', info.merchant);
ok('statis bukan dinamis', info.dynamic === false);

const dyn = Q.withAmount(STATIC, 29347);
const d = Q.inspect(dyn);
const f = Q.parse(dyn);
const get = (t) => (f.find((x) => x.tag === t) || {}).value;
ok('dinamis valid (CRC benar)', d.ok, d.error);
ok('tag 01 = 12', get('01') === '12');
ok('nominal di tag 54', get('54') === '29347');
ok('permintaan tip dibuang', get('55') === undefined);
ok('tag tersusun naik', f.every((x, i) => i === 0 || Number(f[i - 1].tag) < Number(x.tag)), f.map((x) => x.tag).join(','));
ok('data merchant tidak berubah', get('26') === merchantInfo && get('59') === 'TOKO CONTOH');
ok('CRC di akhir', /6304[0-9A-F]{4}$/.test(dyn));

const again = Q.withAmount(dyn, 129000);
ok('nominal bisa diganti ulang', Q.inspect(again).ok && Q.parse(again).filter((x) => x.tag === '54').length === 1 && (Q.parse(again).find((x) => x.tag === '54') || {}).value === '129000');

const broken = STATIC.slice(0, -1) + (STATIC.endsWith('0') ? '1' : '0');
ok('CRC salah ditolak', !Q.inspect(broken).ok);
ok('bukan QRIS ditolak', !Q.inspect('https://contoh.id').ok);
let threw = false;
try { Q.withAmount(STATIC, 0); } catch (e) { threw = true; }
ok('nominal 0 ditolak', threw);
threw = false;
try { Q.withAmount(STATIC, 29000.5); } catch (e) { threw = true; }
ok('nominal pecahan ditolak', threw);

console.log(`\nQRIS: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
