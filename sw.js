// Service worker : tout est mis en cache pour jouer hors ligne.
const CACHE = 'des-de-taverne-v100-pages';
// Liste générée depuis le disque par tools/assets/gen-precache.cjs : ne pas éditer à la main.
// precache:start
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'css/banner-fx.css',
  'css/camp-fight.css',
  'css/camp-kit.css',
  'css/camp-rewards.css',
  'css/camp-route.css',
  'css/camp-start.css',
  'css/game.css',
  'css/keys.css',
  'css/nav.css',
  'css/online.css',
  'css/ossuaire-combat.css',
  'css/ossuaire-decor.css',
  'css/ossuaire-fx.css',
  'css/ossuaire-home.css',
  'css/ossuaire-kit.css',
  'css/ossuaire-mat.css',
  'css/ossuaire-route.css',
  'css/ossuaire-tuto.css',
  'css/panes.css',
  'css/plate.css',
  'css/pointer.css',
  'css/profile.css',
  'css/setup.css',
  'css/taunts.css',
  'css/wide-game.css',
  'css/wide-online.css',
  'css/wide-panes.css',
  'css/wide-profile.css',
  'css/wide-setup.css',
  'css/wide-shell.css',
  'js/app.js',
  'js/bot.js',
  'js/campaign/cloud.js',
  'js/campaign/data.js',
  'js/campaign/engine.js',
  'js/campaign/store.js',
  'js/core.js',
  'js/dice-styles.js',
  'js/elo.js',
  'js/game.js',
  'js/heads.js',
  'js/live.js',
  'js/online.js',
  'js/online/names.js',
  'js/online/pairing.js',
  'js/online/proto.js',
  'js/online/referee.js',
  'js/ossuaire/content/affixes.js',
  'js/ossuaire/content/biomes.js',
  'js/ossuaire/content/cercles.js',
  'js/ossuaire/content/combos.js',
  'js/ossuaire/content/curses.js',
  'js/ossuaire/content/dice.js',
  'js/ossuaire/content/enemies.js',
  'js/ossuaire/content/events.js',
  'js/ossuaire/content/heritages.js',
  'js/ossuaire/content/index.js',
  'js/ossuaire/content/relics.js',
  'js/ossuaire/content/runcurses.js',
  'js/ossuaire/content/runes.js',
  'js/ossuaire/content/traits.js',
  'js/ossuaire/content/unlocks.js',
  'js/ossuaire/core/combat.js',
  'js/ossuaire/core/meta.js',
  'js/ossuaire/core/mods.js',
  'js/ossuaire/core/rng.js',
  'js/ossuaire/core/run.js',
  'js/ossuaire/core/scoring.js',
  'js/ossuaire/core/types.js',
  'js/ossuaire/index.js',
  'js/power-events.js',
  'js/powers.js',
  'js/profiles.js',
  'js/rules.js',
  'js/stats.js',
  'js/store.js',
  'js/ui/arms.js',
  'js/ui/art.js',
  'js/ui/bank-fx.js',
  'js/ui/camp-art.js',
  'js/ui/camp-orn.js',
  'js/ui/camp/fight-fx.js',
  'js/ui/camp/fight.js',
  'js/ui/camp/kit.js',
  'js/ui/camp/motion.js',
  'js/ui/camp/rewards.js',
  'js/ui/camp/route.js',
  'js/ui/camp/start.js',
  'js/ui/campaign.js',
  'js/ui/dice3d.js',
  'js/ui/die.js',
  'js/ui/draft.js',
  'js/ui/feedback.js',
  'js/ui/fields.js',
  'js/ui/fx.js',
  'js/ui/game.js',
  'js/ui/icons.js',
  'js/ui/intro.js',
  'js/ui/keys.js',
  'js/ui/me.js',
  'js/ui/mine.js',
  'js/ui/modals.js',
  'js/ui/morph.js',
  'js/ui/nav.js',
  'js/ui/online.js',
  'js/ui/ossuaire.js',
  'js/ui/ossuaire/art.js',
  'js/ui/ossuaire/chapel.js',
  'js/ui/ossuaire/combat-dice.js',
  'js/ui/ossuaire/combat-info.js',
  'js/ui/ossuaire/combat.js',
  'js/ui/ossuaire/cursed.js',
  'js/ui/ossuaire/end.js',
  'js/ui/ossuaire/entry.js',
  'js/ui/ossuaire/event.js',
  'js/ui/ossuaire/forge.js',
  'js/ui/ossuaire/fx.js',
  'js/ui/ossuaire/gamble.js',
  'js/ui/ossuaire/glossary.js',
  'js/ui/ossuaire/home.js',
  'js/ui/ossuaire/kit.js',
  'js/ui/ossuaire/map.js',
  'js/ui/ossuaire/mat.js',
  'js/ui/ossuaire/passeur.js',
  'js/ui/ossuaire/prerun.js',
  'js/ui/ossuaire/reward.js',
  'js/ui/ossuaire/sanctuary.js',
  'js/ui/ossuaire/session.js',
  'js/ui/ossuaire/shop.js',
  'js/ui/ossuaire/treasure.js',
  'js/ui/ossuaire/tuto.js',
  'js/ui/over.js',
  'js/ui/plate.js',
  'js/ui/power-icons.js',
  'js/ui/prestige.js',
  'js/ui/profile.js',
  'js/ui/ranking.js',
  'js/ui/reveal.js',
  'js/ui/rules.js',
  'js/ui/setup.js',
  'js/ui/shell.js',
  'js/ui/table.js',
  'js/ui/taunts.js',
  'js/ui/wide.js',
  'js/unlocks.js',
  'js/vendor/dice3d-lib.js',
  'js/vendor/qrcode.mjs',
  'icons/apple-touch-icon-v6.png',
  'icons/icon-192-v6.png',
  'icons/icon-512-v6.png',
  'icons/icon-maskable-512-v6.png',
  'fonts/alegreya-sc-500.woff2',
  'fonts/alegreya-var.woff2',
  'fonts/taverne-fraktur-700.woff2',
  'img/bank/farkle.webp',
  'img/bank/tier-0.webp',
  'img/bank/tier-1.webp',
  'img/bank/tier-2.webp',
  'img/bank/tier-3.webp',
  'img/bank/tier-4.webp',
  'img/camp/brigands-card.webp',
  'img/camp/brigands.webp',
  'img/camp/chevalier_noir-card.webp',
  'img/camp/chevalier_noir.webp',
  'img/camp/cultistes-card.webp',
  'img/camp/cultistes.webp',
  'img/camp/dragon-card.webp',
  'img/camp/dragon.webp',
  'img/camp/feux_follets-card.webp',
  'img/camp/feux_follets.webp',
  'img/camp/gargouilles-card.webp',
  'img/camp/gargouilles.webp',
  'img/camp/goules-card.webp',
  'img/camp/goules.webp',
  'img/camp/liche-card.webp',
  'img/camp/liche.webp',
  'img/camp/loups-card.webp',
  'img/camp/loups.webp',
  'img/camp/roi_mort-card.webp',
  'img/camp/roi_mort.webp',
  'img/camp/sanglier-card.webp',
  'img/camp/sanglier.webp',
  'img/camp/seigneur_brigand-card.webp',
  'img/camp/seigneur_brigand.webp',
  'img/camp/sorciere-card.webp',
  'img/camp/sorciere.webp',
  'img/camp/spectres-card.webp',
  'img/camp/spectres.webp',
  'img/camp/troll-card.webp',
  'img/camp/troll.webp',
  'img/heads/alchimiste.webp',
  'img/heads/archer.webp',
  'img/heads/barbare.webp',
  'img/heads/chaperon.webp',
  'img/heads/chevalier.webp',
  'img/heads/cuisinier.webp',
  'img/heads/druide.webp',
  'img/heads/erudit.webp',
  'img/heads/eveque.webp',
  'img/heads/mage.webp',
  'img/heads/medecin.webp',
  'img/heads/moine.webp',
  'img/heads/mousquetaire.webp',
  'img/heads/ombre.webp',
  'img/heads/pirate.webp',
  'img/heads/roi.webp',
  'img/heads/troubadour.webp',
  'img/heads/viking.webp',
  'img/modes/adventure.webp',
  'img/modes/classic.webp',
  'img/modes/ossuaire.webp',
  'img/modes/powers.webp',
  'img/taunts/bailler.webp',
  'img/taunts/poule.webp',
  'img/taunts/rire.webp',
  'img/taunts/salut.webp',
  'img/taunts/sante.webp',
  'img/taunts/tremble.webp',
  'img/taunts/veine.webp',
  'img/taunts/vielle.webp',
];
// precache:end

// Installation qui ne peut pas échouer : chaque fichier est demandé au serveur (jamais au cache HTTP du navigateur),
// un par un ; un fichier qui ne vient pas (réseau mobile capricieux) n'empêche pas la nouvelle version de s'installer,
// il sera pris sur le réseau à sa première demande. Avant, un seul échec (addAll) gardait l'ancienne version en place.
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.allSettled(
        ASSETS.map((a) =>
          fetch(new Request(a, { cache: 'reload' })).then((res) => {
            if (res.ok) return c.put(a, res);
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Icônes et bibliothèques tierces figées (js/vendor) : cache d'abord, rafraîchi en arrière-plan.
// /api/ n'est jamais intercepté.
const STATIC = /\/icons\/|\/js\/vendor\//;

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

// En ligne, l'app s'ouvre depuis le cache : chaque version a son cache rempli d'un coup à l'installation
// (CACHE change à chaque déploiement), et l'app se recharge dès qu'une nouvelle version prend la main
// (controllerchange, js/app.js). Réseau d'abord seulement en développement local, pour voir ses modifications.
const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // sw.js toujours au réseau : c'est par lui que l'app sait quelle version est en ligne (js/app.js, checkStale)
  if (url.pathname.endsWith('/sw.js')) return;
  if (STATIC.test(url.pathname)) e.respondWith(cacheFirst(req, e));
  else e.respondWith(DEV ? networkFirst(req) : cachedApp(req));
});

/** Fichier de la version installée : le cache d'abord, sans le remplacer en douce (pas de mélange de versions). */
async function cachedApp(req) {
  const cache = await caches.open(CACHE);
  const cached = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (cacheable(req, res)) cache.put(req, res.clone());
    return res;
  } catch {
    return Response.error();
  }
}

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
