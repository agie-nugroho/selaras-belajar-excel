/*
 * Analitik produk (PostHog).
 *
 * Aktif hanya bila SELARAS_CONFIG.posthog.key diisi. Kunci proyek PostHog
 * (phc_...) memang kunci publik untuk peramban, aman berada di kode klien.
 *
 * Yang dikirim: kunjungan halaman (#/rute), klik tombol/tautan (tanpa teksnya), dan ID akun
 * Supabase setelah masuk. Tidak dikirim: email, nama, isi kolom isian,
 * rekaman layar, atau token dari tautan email (dibersihkan di sanitize()).
 * Event funnel pembelian dikirim lewat window.Track(nama, properti): paywall_viewed,
 * signed_up, checkout_viewed, order_created, payment_claimed, plan_activated.
 * Properti hanya id paket/produk/materi dan nominal, tidak pernah data pribadi.
 * Skrip tambahan PostHog tidak dimuat dari CDN, sehingga CSP script-src tetap 'self'.
 * Pustakanya dimuat terpisah (import dinamis) dan hanya bila key diisi.
 */
(function (global) {
  'use strict';

  // Selalu ada, supaya pemanggil tidak perlu mengecek. Tanpa key: tidak melakukan apa-apa.
  global.Track = function () {};
  const CFG = (global.SELARAS_CONFIG && global.SELARAS_CONFIG.posthog) || {};
  if (!CFG.key) return;

  // Tautan email Supabase membawa token di hash/query (#access_token=…, ?code=…).
  const SECRET_HASH = /access_token|refresh_token|provider_token|type=recovery|error_description/i;
  function cleanUrl(url) {
    try {
      const u = new URL(url);
      if (SECRET_HASH.test(u.hash)) u.hash = '#/[tautan-akun]';
      ['code', 'token', 'token_hash', 'access_token', 'refresh_token'].forEach((k) => u.searchParams.delete(k));
      return u.toString();
    } catch (e) {
      return url;
    }
  }
  // Bersihkan semua URL di event, termasuk $session_entry_url dan $set_once.
  function sanitize(v) {
    if (typeof v === 'string') return /^https?:/i.test(v) ? cleanUrl(v) : v;
    if (v && typeof v === 'object' && !(v instanceof Date)) Object.keys(v).forEach((k) => { v[k] = sanitize(v[k]); });
    return v;
  }

  // Uji coba lokal tidak dicatat agar angka pengunjung tetap bersih.
  if (/^(localhost|127\.0\.0\.1)$/.test(global.location?.hostname || '')) return;
  // Event sebelum pustaka selesai dimuat ditampung dulu, lalu dikirim saat start().
  const pending = [];
  global.Track = (name, props) => { if (pending.length < 50) pending.push([name, props]); };
  import('posthog-js').then(({ default: posthog }) => start(posthog))
    .catch((e) => console.warn('Selaras: analitik tidak dimuat.', e.message));

  function start(posthog) {
    posthog.init(CFG.key, {
      api_host: CFG.host || 'https://us.i.posthog.com',
      person_profiles: 'identified_only',
      capture_pageview: false, // rute memakai hash, dikirim manual di bawah
      capture_pageleave: true,
      // Menu akun memuat nama/email di teks dan aria-label, jadi keduanya tidak dikirim.
      autocapture: { dom_event_allowlist: ['click', 'submit'], element_attribute_ignorelist: ['aria-label', 'title', 'alt', 'value'] },
      mask_all_text: true,
      persistence: 'localStorage',
      respect_dnt: true,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      property_denylist: ['title', '$title'], // judul halaman sertifikat memuat nama lengkap
      before_send: sanitize,
    });

    function pageview() {
      posthog.capture('$pageview');
    }
    pageview();
    global.addEventListener('hashchange', pageview);
    global.Track = (name, props) => posthog.capture(name, props);
    pending.splice(0).forEach(([n, p]) => posthog.capture(n, p));

    // Hubungkan kunjungan dengan akun (hanya ID, tanpa email/nama).
    let lastId = null;
    if (global.Auth && global.Auth.on) {
      const sync = (state) => {
        const id = state.user && state.user.id;
        if (id && id !== lastId) {
          posthog.identify(id, { plan: global.Auth.plan() });
        } else if (!id && lastId) {
          posthog.reset();
        }
        lastId = id || null;
      };
      global.Auth.on(sync);
      if (global.Auth.state.ready) sync(global.Auth.state);
    }
  }
})(window);
