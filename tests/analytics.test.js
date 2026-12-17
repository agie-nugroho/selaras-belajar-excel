/* Uji pembersih data analitik: token dan nama tidak boleh sampai ke PostHog. Jalankan: node tests/analytics.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const IMPORT = "import('posthog-js')";
const src = fs.readFileSync(path.join(__dirname, '../js/analytics.js'), 'utf8');
assert(src.includes(IMPORT), 'import posthog-js tidak ditemukan');

(async () => {
  let opts;
  const posthog = { init: (key, o) => { opts = o; }, capture() {} };
  const win = { SELARAS_CONFIG: { posthog: { key: 'phc_uji' } }, addEventListener() {} };
  new Function('window', 'muat', src.replace(IMPORT, 'muat()'))(win, () => Promise.resolve({ default: posthog }));
  await new Promise(setImmediate);

  const site = 'https://selaras.my.id/';
  const out = opts.before_send({
    event: '$pageview',
    properties: {
      $current_url: `${site}#access_token=RAHASIA&type=recovery`,
      $session_entry_url: `${site}?code=RAHASIA#/akun`,
      $referrer: `${site}?token_hash=RAHASIA`,
      biasa: `${site}#/pelajaran/xlookup`,
      jumlah: 3,
      kosong: null,
    },
    $set_once: { $initial_current_url: `${site}#refresh_token=RAHASIA` },
  });
  assert(!JSON.stringify(out).includes('RAHASIA'), JSON.stringify(out));
  assert.strictEqual(out.properties.$session_entry_url, `${site}#/akun`);
  assert.strictEqual(out.properties.biasa, `${site}#/pelajaran/xlookup`);
  assert.strictEqual(out.properties.jumlah, 3);
  assert.strictEqual(out.properties.kosong, null);

  assert.strictEqual(opts.mask_all_text, true);
  assert(opts.autocapture.element_attribute_ignorelist.includes('aria-label'));
  assert(opts.property_denylist.includes('title'));
  console.log('analitik: token dan nama tidak terkirim');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
