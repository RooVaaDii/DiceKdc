// Images : chargées et décodées avant que leur écran ne s'affiche, puis montrées sans vide.
//
//   ahead(urls)      ce que l'écran suivant peut montrer, le plus probable d'abord : chargé et décodé, deux à la fois ;
//                    remplace la demande précédente (ce qui est déjà en route se termine) ; les trois premières seulement
//                    en économie de données
//   fill(urls)       le reste, un fichier à la fois, au repos : téléchargé seulement (le service worker le garde), pas
//                    décodé. Rien en économie de données ni en 2G (thrifty)
//   held(url)        image gardée prête en mémoire : elle se dessine avec l'écran (js/ui/ossuaire/art.js la demande alors
//                    tout de suite, sans loading="lazy")
//   busyIf(fn)       fn() vrai : ni ahead ni fill ne démarrent (dés en vol)
//   soft             attribut à mettre sur une <img> : si elle n'est pas là au moment où son écran s'affiche, elle entre
//                    en fondu une fois décodée, au lieu de surgir
//
// Rien n'est demandé hors ligne, page cachée, doigt posé, ni tant qu'une image à l'écran se charge encore (elle passe
// d'abord). Les images gardées tiennent dans KEEP octets une fois décodées : la plus ancienne sort.

export const KEEP = 24e6;
const LANES = 2;
/** Après un toucher : un temps, pour que le geste et ce qu'il anime passent d'abord. */
const CALM = 250;
const FADE = 160;
export const soft = 'data-soft';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const idle = () => new Promise((r) => (globalThis.requestIdleCallback ? requestIdleCallback(r, { timeout: 1000 }) : setTimeout(r, 50)));

/* ---------- Moments ---------- */

const busy = [];
export const busyIf = (fn) => void busy.push(fn);
let pressed = false;
let touched = -1e4;
/** Images à l'écran pas encore arrivées. */
const pending = new Set();

/** Économie de données demandée, ou réseau très lent. */
export function thrifty() {
  const c = navigator.connection;
  return !!c?.saveData || /2g/.test(c?.effectiveType ?? '') || !!globalThis.matchMedia?.('(prefers-reduced-data: reduce)').matches;
}
function free() {
  if (document.visibilityState === 'hidden' || navigator.onLine === false) return false;
  // un doigt levé peut échapper à la page : pas plus de 5 s d'attente pour un appui
  if (performance.now() - touched < (pressed ? 5000 : CALM)) return false;
  for (const im of pending) if (im.complete || !im.isConnected) pending.delete(im);
  return ![...pending].some(onScreen) && !busy.some((fn) => fn());
}
/** Plus bas dans la page, une image loading="lazy" n'est pas demandée : elle ne fait attendre personne. */
function onScreen(el) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
}
async function untilFree() {
  while (!free()) await wait(150);
}

/* ---------- Images gardées ---------- */

const kept = new Map(); // url -> { img, bytes, ok, done }, la plus récente à la fin
const failed = new Set();
let plan = []; // la dernière demande de ahead, le plus probable d'abord
export const held = (url) => kept.get(url)?.ok === true;

/** Trop d'images gardées : sortent d'abord celles que l'écran suivant ne montrera pas, puis les moins probables. */
function trim() {
  let sum = 0;
  for (const k of kept.values()) sum += k.bytes;
  const out = [...kept.keys()].filter((u) => !plan.includes(u)).concat([...plan].reverse());
  for (const url of out) {
    if (sum <= KEEP) return;
    const k = kept.get(url);
    if (!k?.ok) continue; // en route
    kept.delete(url);
    sum -= k.bytes;
  }
}
function load(url) {
  const had = kept.get(url);
  if (had) return had.done;
  const img = new Image();
  const k = { img, bytes: 0, ok: false };
  img.fetchPriority = 'low';
  img.decoding = 'async';
  img.src = url;
  k.done = img.decode().then(
    () => {
      k.ok = true;
      k.bytes = img.naturalWidth * img.naturalHeight * 4;
      trim();
    },
    () => {
      kept.delete(url);
      if (navigator.onLine !== false) failed.add(url);
    }
  );
  kept.set(url, k);
  return k.done;
}

/* ---------- D'avance ---------- */

let next = [];
let rest = [];
let lanes = 0;
let filling = false;
const filled = new Set();

export function ahead(urls) {
  plan = [...new Set(urls)].filter((u) => !failed.has(u));
  if (thrifty()) plan.length = Math.min(plan.length, 3);
  next = plan.filter((u) => !kept.has(u));
  while (lanes < LANES && lanes < next.length) lane();
}
async function lane() {
  lanes += 1;
  for (;;) {
    await untilFree();
    const url = next.shift();
    if (!url) break;
    await load(url);
  }
  lanes -= 1;
}

export function fill(urls) {
  rest = [...new Set(urls)].filter((u) => !filled.has(u) && !failed.has(u));
  if (!filling && rest.length) drip();
}
/** Première visite : le service worker s'installe d'abord ; avant qu'il réponde, il ne garderait rien de ce qui passe. */
async function guarded() {
  const sw = navigator.serviceWorker;
  if (!sw || sw.controller) return;
  await Promise.race([new Promise((r) => sw.addEventListener('controllerchange', r, { once: true })), wait(30000)]);
}
async function drip() {
  filling = true;
  await guarded();
  while (rest.length && !thrifty()) {
    await idle();
    await untilFree();
    if (next.length || lanes) {
      await wait(300);
      continue;
    }
    const url = rest.shift();
    if (!url) break;
    try {
      if (!(await globalThis.caches?.match(url))) {
        const r = await fetch(url, { priority: 'low' });
        await r.arrayBuffer(); // jusqu'au bout : le navigateur garde aussi le fichier
        await wait(150);
      }
      filled.add(url);
    } catch {
      break; // réseau perdu : inutile d'insister fichier par fichier, l'écran suivant relancera le remplissage
    }
  }
  filling = false;
}

/* ---------- À l'écran ---------- */

/** Une image qui vient d'être posée et n'est pas encore là : transparente, puis un fondu quand elle est décodée. */
function soften(img) {
  if (img.complete) return;
  pending.add(img);
  const fade = img.hasAttribute(soft) ? img.animate?.([{ opacity: 0, offset: 0 }], { duration: FADE, easing: 'ease-out', fill: 'backwards' }) : null;
  fade?.pause();
  const show = () => {
    pending.delete(img);
    fade?.play();
  };
  img.addEventListener('load', () => img.decode().then(show, show), { once: true });
  img.addEventListener('error', show, { once: true });
}
function watch() {
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') soften(n);
      else if (n.firstElementChild) n.querySelectorAll('img').forEach(soften);
    }
  }).observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll('img').forEach(soften);
  const on = { capture: true, passive: true };
  for (const t of ['pointerdown', 'pointerup', 'pointercancel']) {
    addEventListener(t, () => {
      pressed = t === 'pointerdown';
      touched = performance.now();
    }, on);
  }
}
if (typeof MutationObserver === 'function' && globalThis.document?.body) watch();
