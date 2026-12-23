// Service worker : l'app s'ouvre et se joue hors ligne.
//
// Les trois listes et le nom du cache sont écrits par scripts/build.mjs, depuis dist/ : { fichier: empreinte }.
// CACHE dérive de leur contenu : une version, un nom, rien à changer à la main. Dans les sources (npm start) elles sont
// vides : réseau d'abord, pour voir ses modifications.
//   MUST  page, scripts, styles : sans eux la version ne s'active pas
//   MAY   manifeste, images, polices, icônes : installés aussi, mais un manquant est repris plus tard
//   LAZY  images de L'Ossuaire : gardées dès que la page les demande (écran, ou d'avance : js/ui/images.js), recopiées
//         d'une version à l'autre
// L'installation demande tout en priorité basse : à la première visite, les images à l'écran passent devant.
/* build:start */
const CACHE = 'des-de-taverne-dev';
const MUST = {};
const MAY = {};
const LAZY = {};
/* build:end */

const DEV = CACHE.endsWith('-dev');
const PREFIX = 'des-de-taverne';
const LISTED = { ...MAY, ...LAZY, ...MUST };
const TRIES = 3;
const LANES = 6; // téléchargements de front
const SLOW_LANES = 2; // images : elles ne disputent pas le réseau à celles que l'écran attend
const CODE = /^(js|css)\//;

const pathOf = (url) => decodeURIComponent(new URL(url).pathname.slice(new URL(self.registration.scope).pathname.length)) || 'index.html';
const isHtml = (res) => /text\/html/i.test(res.headers.get('content-type') || '');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Caches des versions d'avant, la plus récente en tête. */
const oldCaches = async () => Promise.all((await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE).reverse().map((k) => caches.open(k)));
async function fromOld(path) {
  for (const c of await oldCaches()) {
    const r = await c.match(path, { ignoreSearch: true });
    if (r) return r;
  }
  return null;
}

async function digest(buf) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Garde un fichier de la version s'il est bien celui attendu : jamais une page HTML à la place d'un script absent,
 *  ni un fichier d'une autre version servi pendant un déploiement. */
async function keep(cache, path, res) {
  if (!res?.ok) return false;
  const buf = await res.arrayBuffer();
  if ((await digest(buf)) !== LISTED[path]) return false;
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  await cache.put(path, new Response(buf, { headers }));
  return true;
}

/** Un fichier : déjà là, recopié de l'ancienne version, ou téléchargé (3 essais). Rend faux s'il manque encore. */
async function take(cache, path, olds, net = true) {
  if (await cache.match(path)) return true;
  // la page n'est pas recopiée : ses en-têtes de sécurité ont pu changer sans elle
  if (path !== 'index.html') {
    for (const old of olds) {
      const r = await old.match(path);
      if (r && (await keep(cache, path, r).catch(() => false))) return true;
    }
  }
  for (let k = 0; net && k < TRIES; k++) {
    if (k) await wait(500 * 3 ** (k - 1));
    try {
      // le navigateur vient souvent de charger ce fichier : son cache suffit, l'empreinte fait foi ; ensuite, le réseau
      const res = await fetch(path, { priority: 'low', cache: k || path === 'index.html' ? 'reload' : 'default', signal: AbortSignal.timeout?.(30000) });
      if (await keep(cache, path, res)) return true;
    } catch {
      /* réseau : essai suivant */
    }
  }
  return false;
}

/** Remplit le cache ; rend les fichiers qui manquent encore. */
async function fill(cache, list, olds, net, lanes = LANES) {
  const todo = Object.keys(list);
  const missing = [];
  const lane = async () => {
    for (let p = todo.shift(); p; p = todo.shift()) if (!(await take(cache, p, olds, net).catch(() => false))) missing.push(p);
  };
  await Promise.all(Array.from({ length: lanes }, lane));
  return missing;
}

/* ---------- Installation ---------- */

// Un fichier obligatoire manque : l'installation échoue, l'ancienne version continue de servir. Ce qui est déjà
// arrivé reste dans le nouveau cache : l'essai suivant (js/app.js, registerSW) ne reprend que le reste.
self.addEventListener('install', (e) => {
  self.skipWaiting();
  if (!DEV) e.waitUntil(install());
});
async function install() {
  const cache = await caches.open(CACHE);
  const olds = await oldCaches();
  const missing = await fill(cache, MUST, olds);
  if (missing.length) throw new Error(`installation incomplète : ${missing.join(', ')}`);
  await fill(cache, MAY, olds, true, SLOW_LANES);
  await fill(cache, LAZY, olds, false);
}

/* ---------- Activation, ménage ---------- */

self.addEventListener('activate', (e) => e.waitUntil(tidy().then(() => self.clients.claim())));

/** Retire les anciennes versions une fois celle-ci complète, si aucune page ouverte ne peut encore en avoir besoin.
 *  `running` : une page de cette version vient de s'afficher ; les fichiers qui manquent sont redemandés au réseau. */
async function tidy(running = false) {
  const missing = await fill(await caches.open(CACHE), { ...MUST, ...MAY }, await oldCaches(), running, SLOW_LANES);
  const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (missing.length || tabs.length > (running ? 1 : 0)) return;
  // du plus ancien au plus récent : ce qui suit CACHE est la version suivante, en train de s'installer
  for (const k of await caches.keys()) {
    if (k === CACHE) break;
    if (k.startsWith(PREFIX)) await caches.delete(k);
  }
}

// Envoyé par js/app.js une fois l'app affichée, et au retour du réseau.
self.addEventListener('message', (e) => {
  if (e.data?.type === 'ready' && `js/${e.data.entry}` in MUST) e.waitUntil(tidy(true));
});

/* ---------- Requêtes ---------- */

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // sw.js toujours au réseau : c'est par lui que l'app sait quelle version est en ligne (js/app.js, liveVersion)
  if (url.pathname.endsWith('/sw.js')) return;
  e.respondWith(DEV ? networkFirst(req) : cachedApp(req, e));
});

// Chemin inconnu : le serveur renvoie index.html en 200 (application d'une seule page). Une page HTML n'est gardée ou
// servie que pour une navigation ou une adresse de page, jamais sous le nom d'un script ou d'une image absents.
const wantsPage = (req) => req.mode === 'navigate' || /(\/|\.html)$/.test(new URL(req.url).pathname);

/** Fichier de la version installée : le cache d'abord, sans le remplacer en douce (pas de mélange de versions). */
async function cachedApp(req, e) {
  const cache = await caches.open(CACHE);
  const path = pathOf(req.url);
  const page = wantsPage(req);
  const cached = (await cache.match(path, { ignoreSearch: true })) || (page && (await cache.match('index.html')));
  if (cached) return cached;
  // script ou style d'une version d'avant, demandé par une page encore ouverte dessus : le serveur ne l'a plus
  if (CODE.test(path)) {
    const old = await fromOld(path);
    if (old) return old;
  }
  const res = await fetch(req).catch(() => null);
  if (res && (page || !isHtml(res))) {
    if (res.ok && !page) {
      const copy = res.clone();
      e.waitUntil((path in LISTED ? keep(cache, path, copy) : cache.put(path, copy)).catch(() => {}));
    }
    return res;
  }
  return (await fromOld(path)) || (res ? new Response('', { status: 404 }) : Response.error());
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const network = fetch(req, { cache: 'no-store' }).then((res) => {
    if (res.ok && (wantsPage(req) || !isHtml(res))) cache.put(req, res.clone());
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
