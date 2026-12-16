// Service worker : tout est mis en cache pour jouer hors ligne.
const CACHE = 'des-de-taverne-v32';
// Liste générée depuis le disque par tools/assets/gen-precache.cjs : ne pas éditer à la main.
// precache:start
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/anim.css',
  'css/base.css',
  'css/dice.css',
  'css/game-low.css',
  'css/game-portrait.css',
  'css/game-wide.css',
  'css/notify.css',
  'css/screens.css',
  'js/anim.js',
  'js/app.js',
  'js/art.js',
  'js/bot.js',
  'js/core.js',
  'js/dice-styles.js',
  'js/dice-view.js',
  'js/dice2d.js',
  'js/elo.js',
  'js/fx.js',
  'js/game.js',
  'js/live.js',
  'js/notify.js',
  'js/power-events.js',
  'js/powers.js',
  'js/profiles.js',
  'js/rules.js',
  'js/sprites.js',
  'js/store.js',
  'js/ui/draft.js',
  'js/ui/game.js',
  'js/ui/modals.js',
  'js/ui/over.js',
  'js/ui/panel.js',
  'js/ui/ranking.js',
  'js/ui/rules.js',
  'js/ui/setup.js',
  'js/ui/shell.js',
  'js/ui/table.js',
  'js/vendor/dice3d.bundle.js',
  'js/vendor/qrcode.mjs',
  'fonts/ebgaramond-var-italic.woff2',
  'fonts/ebgaramond-var.woff2',
  'fonts/grenze-gotisch.woff2',
  'icons/apple-touch-icon-v3.png',
  'icons/icon-192-v3.png',
  'icons/icon-512-v3.png',
  'icons/icon-maskable-512-v3.png',
  'icons/icon-v3.svg',
  'img/v2/bg-desktop.webp',
  'img/v2/bg-mobile.webp',
  'img/v2/die-face-amber.webp',
  'img/v2/die-face-bone.webp',
  'img/v2/die-face-marble.webp',
  'img/v2/die-face-obsidian.webp',
  'img/v2/frame-dark.webp',
  'img/v2/frame-parchment.webp',
  'img/v2/gain-1000.webp',
  'img/v2/gain-1500.webp',
  'img/v2/gain-250.webp',
  'img/v2/gain-3000.webp',
  'img/v2/gain-500.webp',
  'img/v2/ico-book.webp',
  'img/v2/ico-chart.webp',
  'img/v2/ico-check.webp',
  'img/v2/ico-close.webp',
  'img/v2/ico-dice.webp',
  'img/v2/ico-scroll.webp',
  'img/v2/ico-star.webp',
  'img/v2/ico-swords.webp',
  'img/v2/ico-trophy.webp',
  'img/v2/ico-undo.webp',
  'img/v2/mat-velvet-landscape.webp',
  'img/v2/mat-velvet-portrait.webp',
  'img/v2/nav-column-full.webp',
  'img/v2/nav-pointer.webp',
  'img/v2/nav-tab-active.webp',
  'img/v2/nav-tab-inactive.webp',
  'img/v2/ornament-fleur.webp',
  'img/v2/ornament-star.webp',
  'img/v2/parchment.webp',
  'img/v2/plate-blue-long.webp',
  'img/v2/plate-brown-long.webp',
  'img/v2/plate-brown.webp',
  'img/v2/plate-gray.webp',
  'img/v2/plate-parchment-long.webp',
  'img/v2/player-panel-bg.webp',
  'img/v2/player-panel-clean.webp',
  'img/v2/player-portrait.webp',
  'img/v2/player-ribbon.webp',
  'img/v2/player-rinceau.webp',
  'img/v2/player-separator.webp',
  'img/v2/player-tag.webp',
  'img/v2/player-vignette.webp',
  'img/v2/pw-alchimiste.webp',
  'img/v2/pw-ange.webp',
  'img/v2/pw-chevalier.webp',
  'img/v2/pw-dragon.webp',
  'img/v2/pw-forgeron.webp',
  'img/v2/pw-fortune.webp',
  'img/v2/pw-fou.webp',
  'img/v2/pw-heraut.webp',
  'img/v2/pw-jumeau.webp',
  'img/v2/pw-mage.webp',
  'img/v2/pw-mendiant.webp',
  'img/v2/pw-menestrel.webp',
  'img/v2/pw-percepteur.webp',
  'img/v2/pw-plombe.webp',
  'img/v2/pw-porte.webp',
  'img/v2/pw-prieur.webp',
  'img/v2/pw-seigneur.webp',
  'img/v2/pw-sorciere.webp',
  'img/v2/pw-tricheur.webp',
  'img/v2/pw-usurier.webp',
  'img/v2/pw-voleur.webp',
  'img/v2/ribbon-parchment.webp',
  'img/v2/score-herald.webp',
  'img/v2/score-lettrine.webp',
  'img/v2/score-ornament-top.webp',
  'img/v2/score-panel-bg.webp',
  'img/v2/score-separator.webp',
  'img/v2/score-title.webp',
  'img/v2/shield-active-glow.webp',
  'img/v2/shield-blue-fleur.webp',
  'img/v2/shield-checker.webp',
  'img/v2/shield-disabled.webp',
  'img/v2/shield-eagle.webp',
  'img/v2/shield-red-lion.webp',
  'img/v2/shield-stripes.webp',
  'img/v2/shield-tower.webp',
  'img/v2/swatch-brown.webp',
  'img/tex/boiserie.jpg',
  'img/tex/gold.jpg',
  'img/tex/leather.jpg',
  'img/tex/marble.jpg',
  'img/tex/vellum.jpg',
];
// precache:end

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
// le cache sert hors ligne ou si le réseau traîne. Polices, images, icônes et bibliothèques
// tierces figées (js/vendor) : cache d'abord. /api/ n'est jamais intercepté.
const STATIC = /\/(fonts|img|icons)\/|\/js\/vendor\//;

// Chemin inconnu : le serveur renvoie index.html en 200 (application d'une seule page). Une page HTML
// n'est donc gardée en cache que pour une navigation ou une adresse de page (/, *.html) : jamais sous
// le nom d'un script, d'une feuille de style ou d'une image absents.
function cacheable(req, res) {
  if (!res || !res.ok) return false;
  const type = res.headers.get('content-type') || '';
  if (!/text\/html/i.test(type)) return true;
  const path = new URL(req.url).pathname;
  return req.mode === 'navigate' || path.endsWith('/') || path.endsWith('.html');
}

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
      if (cacheable(req, res)) cache.put(req, res.clone());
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
    if (cacheable(req, res)) cache.put(req, res.clone());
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
