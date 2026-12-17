// Lancer en 3D (Dice3D, three.js : js/vendor/dice3d.bundle.js, recoloré par tools/art/dice3d-da.py).
//
// Les dés de l'app restent des éléments HTML (morph, sélection, dés gardés) : pendant un lancer, ils sont masqués
// et un calque WebGL au-dessus du tapis fait rouler de vrais cubes jusqu'aux faces tirées. À l'arrêt, chaque dé
// HTML est posé, invisible, exactement sur son cube (position et angle) : on touche le cube, on touche le dé.
// Un dé qui quitte le tapis (gardé) ou dont la face change (pouvoir) quitte la 3D et redevient un dé HTML.
//
// API : preload() → Promise<bool>   charge le bundle, monte le calque (WebGL 2 requis, sinon reste à 'off')
//       ready()                     3D utilisable
//       throwDice(key, zoneEl, dice:[{c, v, style}], size) → Promise<bool>  lancer ; false si remplacé ou raté
//       placed(key) → Map c -> {x, y, rot} | null   places à l'arrêt (fractions de la zone, degrés)
//       flying(key)                 lancer en cours pour cette clé
//       shows(key, c, v)            le cube de c (face v) est sur le tapis : le dé HTML reste invisible
//       prune(key, keep:Set<c>)     retire de la 3D les cubes qui ne sont plus montrés
//       clear()                     vide le tapis 3D ; timeLeft() : ms restantes du lancer en cours

const BUNDLE = new URL('../vendor/dice3d.bundle.js', import.meta.url).href;
const SAFETY_MS = 5500;

let phase = 'idle'; // idle | loading | ready | off
let loading = null;
let D3 = null;
let layer = null;
let dieSize = 60;
let token = 0;
let inFlight = null; // clé du lancer en cours
let throws = 0;
let shownKey = null; // clé des cubes posés
const onTable = new Map(); // c -> { i, v }
let landed = null; // { key, at: Map }
let onReset = null;

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const ready = () => phase === 'ready';
export const flying = (key) => inFlight !== null && inFlight === key;
export const placed = (key) => (landed && landed.key === key ? landed.at : null);
export const shows = (key, c, v) => shownKey === key && onTable.get(c)?.v === v;
export const timeLeft = () => {
  if (!inFlight || !D3) return 0;
  try {
    return D3.rollTimeLeft();
  } catch {
    return 0;
  }
};

/** Appelé quand la 3D est vidée d'elle-même (taille de l'écran changée) : l'app redessine ses dés. */
export function onCleared(fn) {
  onReset = fn;
}

function loadScript() {
  if (window.Dice3D) return Promise.resolve(window.Dice3D);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = BUNDLE;
    s.async = true;
    s.onload = () => (window.Dice3D ? resolve(window.Dice3D) : reject(new Error('Dice3D absent')));
    s.onerror = () => reject(new Error('bundle Dice3D introuvable'));
    document.head.appendChild(s);
  });
}

export function preload() {
  if (phase === 'ready') return Promise.resolve(true);
  if (phase === 'off') return Promise.resolve(false);
  if (loading) return loading;
  if (reduced()) {
    phase = 'off';
    return Promise.resolve(false);
  }
  phase = 'loading';
  loading = loadScript()
    .then((lib) => {
      if (!lib.isSupported()) throw new Error('WebGL 2 indisponible');
      layer = document.createElement('div');
      layer.id = 'dice-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
      lib.mount(layer, { background: false, zone: [0.1, 0.1, 0.9, 0.9], dieSize: () => dieSize, reducedMotion: 'auto', maxPixelRatio: 2 });
      D3 = lib;
      phase = 'ready';
      let last = `${innerWidth}x${innerHeight}`;
      addEventListener('resize', () => {
        const now = `${innerWidth}x${innerHeight}`;
        if (now === last) return;
        last = now;
        if (onTable.size || inFlight) {
          clear();
          onReset?.();
        }
      });
      return true;
    })
    .catch((e) => {
      console.warn('[dés 3D]', e.message);
      phase = 'off';
      layer?.remove();
      layer = null;
      return false;
    });
  return loading;
}

function zoneOf(el) {
  const L = layer.getBoundingClientRect();
  const Z = el.getBoundingClientRect();
  if (!L.width || !L.height || !Z.width || !Z.height) return null;
  const f = (v) => Math.min(1, Math.max(0, v));
  return { L, Z, frac: [f((Z.left - L.left) / L.width), f((Z.top - L.top) / L.height), f((Z.right - L.left) / L.width), f((Z.bottom - L.top) / L.height)] };
}

/** Lance les dés : se résout à l'arrêt (true) ; false si un autre lancer l'a remplacé ou si la 3D a échoué. */
export async function throwDice(key, zoneEl, dice, size) {
  if (phase !== 'ready' || !zoneEl || !dice.length) return false;
  const z = zoneOf(zoneEl);
  if (!z) return false;
  const my = ++token;
  inFlight = key;
  shownKey = null;
  onTable.clear();
  landed = null;
  dieSize = Math.max(28, Math.min(110, size || 60));
  let safety = 0;
  try {
    D3.setZone(z.frac);
    D3.setInteractive(false);
    globalThis.__d3c = (throws++ % 2) ? 2 : 3; // coin de départ : bas gauche, bas droite en alternance (patch du bundle)
    const p = D3.roll(
      dice.map((d) => d.v),
      { from: 'top-left', styles: dice.map((d) => d.style || 'bone') }
    );
    safety = setTimeout(() => {
      try {
        D3.remove([]); // termine un lancer resté en plan (onglet masqué…)
      } catch {
        /* rien */
      }
    }, SAFETY_MS);
    await p;
  } catch (e) {
    console.warn('[dés 3D]', e?.message ?? e);
    clearTimeout(safety);
    if (my === token) {
      inFlight = null;
      clear();
    }
    return false;
  }
  clearTimeout(safety);
  if (my !== token) return false;
  inFlight = null;
  const Z = zoneEl.isConnected ? zoneEl.getBoundingClientRect() : z.Z;
  const L = layer.getBoundingClientRect();
  const at = new Map();
  dice.forEach((d, i) => {
    let sp = null;
    try {
      sp = D3.screenPosition(i);
    } catch {
      sp = null;
    }
    if (!sp) return;
    onTable.set(d.c, { i, v: d.v });
    at.set(d.c, { x: (sp.x + L.left - Z.left) / Z.width, y: (sp.y + L.top - Z.top) / Z.height, rot: sp.angle ?? 0 });
  });
  shownKey = key;
  landed = { key, at };
  return true;
}

/** Retire de la 3D les cubes que le rendu ne montre plus (dé gardé, face changée, autre lancer). */
export function prune(key, keep) {
  if (phase !== 'ready' || inFlight) return;
  if (shownKey !== key) {
    if (onTable.size) clear();
    return;
  }
  const out = [];
  for (const [c, t] of onTable) if (!keep.has(c)) out.push([c, t.i]);
  if (!out.length) return;
  try {
    D3.remove(out.map(([, i]) => i));
  } catch (e) {
    console.warn('[dés 3D]', e?.message ?? e);
  }
  for (const [c] of out) onTable.delete(c);
}

export function clear() {
  token++;
  inFlight = null;
  shownKey = null;
  onTable.clear();
  if (phase !== 'ready') return;
  try {
    D3.clear();
  } catch {
    /* rien */
  }
}
