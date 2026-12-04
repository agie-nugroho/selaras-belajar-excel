/*
 * Service worker Selaras: membuat aplikasi tetap bisa dibuka saat offline.
 *
 * - Berkas milik situs: network-first (selalu versi terbaru saat online,
 *   salinan cache dipakai hanya bila jaringan gagal).
 * - Google Fonts: cache-first (berkas font tidak berubah).
 * - Permintaan lain (Supabase, CDN pustaka login) tidak disentuh sama sekali,
 *   jadi data akun tidak pernah disimpan di cache.
 */
const VERSION = 'selaras-v2';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg',
  'css/styles.css', 'css/account.css',
  'js/boot.js', 'js/config.js', 'js/auth.js', 'js/points.js', 'js/gamify.js', 'js/formula.js', 'js/sheet.js',
  'js/formula-assist.js', 'js/data/lessons.js', 'js/data/reference.js', 'js/data/slides.js',
  'js/widgets.js', 'js/figures.js', 'js/slides.js', 'js/account.js', 'js/app.js',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
    );
    return;
  }

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(VERSION + ':fonts').then((c) => c.put(req, copy));
        }
        return res;
      })),
    );
  }
});
