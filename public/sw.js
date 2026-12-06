/*
 * Service worker Selaras: membuat aplikasi tetap bisa dibuka saat offline.
 *
 * - assets/*: berkas hasil build Vite yang namanya ber-hash (isi berubah = nama
 *   berubah), jadi aman cache-first.
 * - Berkas lain milik situs (index.html, manifest, ikon): network-first, salinan
 *   cache dipakai hanya bila jaringan gagal.
 * - Permintaan ke domain lain (Supabase) tidak disentuh sama sekali, jadi data
 *   akun tidak pernah disimpan di cache.
 */
const VERSION = 'selaras-v4';
// Berkas ber-hash lama menumpuk setiap kali situs diperbarui; simpan yang terbaru saja.
const MAX_ASSETS = 60;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'js/boot.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function store(req, res) {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(req, copy).then(() => trimAssets(c)));
  }
  return res;
}

/** Hapus aset ber-hash paling lama bila jumlahnya melewati batas (urutan keys = urutan disimpan). */
function trimAssets(cache) {
  return cache.keys().then((keys) => {
    const assets = keys.filter((k) => new URL(k.url).pathname.includes('/assets/'));
    return Promise.all(assets.slice(0, Math.max(0, assets.length - MAX_ASSETS)).map((k) => cache.delete(k)));
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/assets/')) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => store(req, res))));
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => store(req, res))
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
