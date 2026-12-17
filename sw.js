// Service worker: cache cangkang aplikasi; panggilan API ke GAS tidak pernah di-cache.
const VERSI = 'k2-v1';
const CANGKANG = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/lib.js', 'js/app.js', 'js/views1.js', 'js/views2.js', 'manifest.json', 'icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(CANGKANG)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.hostname.endsWith('script.google.com') || u.hostname.endsWith('googleusercontent.com')) return;
  const sama = u.origin === location.origin;
  // Aset sendiri: jaringan dulu agar pembaruan cepat terlihat, cadangan dari cache saat offline.
  // Pustaka CDN & font: cache dulu.
  if (sama) {
    e.respondWith(fetch(r).then((res) => { const salin = res.clone(); caches.open(VERSI).then((c) => c.put(r, salin)); return res; }).catch(() => caches.match(r).then((m) => m || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { const salin = res.clone(); caches.open(VERSI).then((c) => c.put(r, salin)); return res; })));
  }
});
