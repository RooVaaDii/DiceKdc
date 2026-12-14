// Service worker : tout est mis en cache pour jouer hors ligne.
const CACHE = 'des-de-taverne-v15';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/game.js',
  'js/rules.js',
  'js/art.js',
  'js/store.js',
  'js/live.js',
  'js/powers.js',
  'js/fx.js',
  'img/diaper.svg',
  'fonts/unifraktur.woff2',
  'js/vendor/qrcode.mjs',
  'img/wood.svg',
  'img/parchment.svg',
  'fonts/grenze-gotisch.woff2',
  'fonts/alegreya-400.woff2',
  'fonts/alegreya-400-italic.woff2',
  'fonts/alegreya-700.woff2',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Code (page, scripts, styles) : réseau d'abord, pour toujours avoir la dernière version ;
// le cache sert hors ligne ou si le réseau traîne. Polices, images, icônes : cache d'abord.
const STATIC = /\/(fonts|img|icons)\//;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(STATIC.test(url.pathname) ? cacheFirst(req, e) : networkFirst(req));
});

async function cacheFirst(req, e) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  const network = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) {
    e.waitUntil(network);
    return cached;
  }
  return (await network) || Response.error();
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const network = fetch(req, { cache: 'no-store' }).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 3500, null));
  try {
    const res = await Promise.race([network, slow]);
    if (res) return res;
  } catch {
    /* hors ligne */
  }
  const cached = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
  if (cached) return cached;
  try {
    return await network;
  } catch {
    return Response.error();
  }
}
