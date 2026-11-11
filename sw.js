/* Mercedes-AMG ONE · 页面壳缓存（每次改动递增版本号） */
const CACHE = 'amg-one-v1';
const SHELL = [
  './',
  'index.html',
  'en.html',
  'css/style.css',
  'js/main.js',
  'shared/v1/lang.js',
  'fonts/mbcorpo-title-regular.woff2',
  'fonts/mbcorpo-title-bold.woff2',
  'fonts/mbcorpo-title-extrabold.woff2',
  'fonts/mbcorpo-text-regular.woff2',
  'fonts/mbcorpo-text-bold.woff2',
  'manifest.json',
  'assets/icon-192.png',
  'assets/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isHTML = req.mode === 'navigate' || /\.html?$/.test(new URL(req.url).pathname);

  if (isHTML) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => cached))
  );
});
