// Service worker : tout est mis en cache pour jouer hors ligne.
const CACHE = 'des-de-taverne-v29';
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
  'icons/icon-v3.svg',
  'icons/icon-192-v3.png',
  'icons/icon-512-v3.png',
  'icons/icon-maskable-512-v3.png',
  'icons/apple-touch-icon-v3.png',
  'css/livre.css',
  'css/anim.css',
  'css/cabinet.css',
  'css/ref.css',
  'js/anim.js',
  'js/dice3d.js',
  'js/bot.js',
  'img/ui/phyl-ink.svg',
  'img/ui/phyl-azur.svg',
  'fonts/ebgaramond-var.woff2',
  'fonts/ebgaramond-var-italic.woff2',
  'img/tex/gold.jpg',
  'img/tex/leather.jpg',
  'img/tex/marble.jpg',
  'img/tex/vellum.jpg',
  'img/tex/boiserie.jpg',
  'img/cab/arcade.webp',
  'img/cab/band.webp',
  'img/cab/bourse.webp',
  'img/cab/cuir-brun.jpg',
  'img/cab/embleme.webp',
  'img/cab/lettrine.webp',
  'img/cab/miniature.webp',
  'img/cab/parchemin.jpg',
  'img/cab/plaque-crimson.webp',
  'img/cab/plaque-navy.webp',
  'img/cab/plaque-slate.webp',
  'img/cab/ribbon.webp',
  'img/cab/rinc-h.webp',
  'img/cab/rinc-parch.webp',
  'img/cab/rinc-v.webp',
  'img/cab/shield-az.webp',
  'img/cab/shield-gu.webp',
  'img/cab/tab-on.webp',
  'img/cab/tab.webp',
  'img/cab/walnut.jpg',
  'img/ref/arc.webp',
  'img/ref/band.webp',
  'img/ref/btn-navy.webp',
  'img/ref/btn-slate.webp',
  'img/ref/cuir.webp',
  'img/ref/lion.webp',
  'img/ref/os-1.webp',
  'img/ref/os-2.webp',
  'img/ref/os-3.webp',
  'img/ref/os-4.webp',
  'img/ref/os-5.webp',
  'img/ref/os-6.webp',
  'img/ref/ribbon.webp',
  'img/ref/shield-az.webp',
  'img/ref/shield-gu.webp',
  'img/ref/side-l.webp',
  'img/ref/side-r.webp',
  'img/ref/slot.webp',
  'img/ref/tab-on.webp',
  'img/ref/tab.webp',
  'img/ref/tapis-bord.webp',
  'img/ui/banner-gold.svg',
  'img/ui/banner-verm.svg',
  'img/ui/btn-azur.svg',
  'img/ui/btn-gold.svg',
  'img/ui/btn-ink.svg',
  'img/ui/btn-verm.svg',
  'img/ui/btn-vert.svg',
  'img/ui/cuir-edge.svg',
  'img/ui/cuir-mask.svg',
  'img/ui/lattice.svg',
  'img/ui/phyl-gold.svg',
  'img/ui/phyl-verm.svg',
  'img/ui/plaque-azur.svg',
  'img/ui/plaque-gold.svg',
  'img/ui/plaque-velin.svg',
  'img/ui/plaque-verm.svg',
  'img/ui/rinceaux.svg',
  'img/ui/roundel-azur.svg',
  'img/ui/roundel-velin.svg',
  'img/ui/roundel.svg',
  'img/ui/seal.svg',
  'img/ui/shield-velin.svg',
  'img/ui/underline.svg',
  'img/ui/velin-edge.svg',
  'img/ui/velin-mask.svg',
  'img/ui/gilt.svg',
  'img/ui/plaque-navy.svg',
  'img/ui/plaque-crimson.svg',
  'img/ui/plaque-slate.svg',
  'img/ui/plaque-gilt.svg',
  'img/ui/tab-wood.svg',
  'img/ui/tab-navy.svg',
  'img/ui/fleur.svg',
  'img/ui/ribbon-velin.svg',
  'img/ui/frame-wood.svg',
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
