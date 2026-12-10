/*
 * QRIS: membaca teks QRIS statis dan membuat versi dinamis bernominal.
 *
 * Teks QRIS memakai format EMVCo: deretan TLV (tag 2 digit, panjang 2 digit,
 * nilai), diakhiri tag 63 berisi CRC16-CCITT. QRIS statis (tag 01 = "11")
 * meminta pembayar mengetik nominal. Versi dinamis (tag 01 = "12") membawa
 * nominal di tag 54, jadi aplikasi pembayar langsung mengisinya.
 *
 * Ini bukan QRIS dinamis resmi dari PJSP: merchant, NMID, dan rekening tujuan
 * tetap sama persis dengan QRIS statis milik merchant, hanya nominalnya yang
 * diisi. Uji dulu di beberapa aplikasi sebelum dipakai.
 */
(function (global) {
  'use strict';

  /** CRC-16/CCITT-FALSE (poly 0x1021, awal 0xFFFF), 4 digit hex huruf besar. */
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  /** Memecah teks QRIS menjadi [{ tag, value }]. Melempar galat bila formatnya rusak. */
  function parse(payload) {
    const s = String(payload || '').trim();
    const out = [];
    let i = 0;
    while (i < s.length) {
      const tag = s.slice(i, i + 2);
      const len = Number(s.slice(i + 2, i + 4));
      if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(s.slice(i + 2, i + 4)) || i + 4 + len > s.length) {
        throw new Error('Format QRIS tidak dikenali.');
      }
      out.push({ tag, value: s.slice(i + 4, i + 4 + len) });
      i += 4 + len;
    }
    return out;
  }

  const encode = (fields) => fields.map((f) => f.tag + String(f.value.length).padStart(2, '0') + f.value).join('');
  const get = (fields, tag) => (fields.find((f) => f.tag === tag) || {}).value;

  /**
   * Memeriksa teks QRIS. Mengembalikan { ok, error, merchant, city, dynamic }.
   * Tidak melempar galat.
   */
  function inspect(payload) {
    const s = String(payload || '').trim();
    try {
      if (!s.startsWith('000201')) throw new Error('Teks ini bukan QRIS (harus diawali 000201).');
      const fields = parse(s);
      const last = fields[fields.length - 1];
      if (!last || last.tag !== '63' || last.value.length !== 4) throw new Error('Kode pemeriksa (CRC) QRIS tidak ada.');
      if (crc16(s.slice(0, -4)) !== last.value.toUpperCase()) throw new Error('Kode pemeriksa (CRC) tidak cocok. Teksnya mungkin terpotong atau salah salin.');
      if (get(fields, '53') !== '360') throw new Error('Mata uang QRIS bukan rupiah.');
      if (!fields.some((f) => Number(f.tag) >= 26 && Number(f.tag) <= 51)) throw new Error('Data merchant QRIS tidak ditemukan.');
      return { ok: true, error: '', merchant: get(fields, '59') || '', city: get(fields, '60') || '', dynamic: get(fields, '01') === '12' };
    } catch (e) {
      return { ok: false, error: e.message, merchant: '', city: '', dynamic: false };
    }
  }

  /** Teks QRIS dinamis dengan nominal tetap (rupiah bulat). */
  function withAmount(payload, amount) {
    const s = String(payload || '').trim();
    const info = inspect(s);
    if (!info.ok) throw new Error(info.error);
    if (!Number.isInteger(amount) || amount <= 0 || amount > 9999999999) throw new Error('Nominal tidak valid.');
    // Buang CRC lama, nominal lama, dan permintaan tip (55–57): nominal harus pas.
    const fields = parse(s).filter((f) => !['54', '55', '56', '57', '63'].includes(f.tag));
    const ver = fields.find((f) => f.tag === '01');
    if (ver) ver.value = '12';
    else fields.splice(1, 0, { tag: '01', value: '12' });
    // Tag disusun naik: sisipkan 54 sebelum tag pertama yang lebih besar.
    const at = fields.findIndex((f) => Number(f.tag) > 54);
    fields.splice(at === -1 ? fields.length : at, 0, { tag: '54', value: String(amount) });
    const body = encode(fields) + '6304';
    return body + crc16(body);
  }

  const api = { crc16, parse, inspect, withAmount };
  global.QRIS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
