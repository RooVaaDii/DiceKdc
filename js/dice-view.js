// DiceView : les dés de l'app sur le tapis. Rendu Dice3D (js/vendor/dice3d.bundle.js, mode calque) quand
// WebGL 2 est là, sinon dés 2D (dice2d.js). Porté du prototype v2 (dice-view-3d.js + dice-view.js).
//
// API (module ES) :
//   init({ layer, onDieClick(c) })   calque persistant (#dice-layer, pointer-events: none, hors de #app)
//   sync(view)                       view = { key, dice:[{c, v, style, mark, selected, bad}], zoneEl, interactive,
//                                     invalid, from:'bottom'|'top', animate, force } ; sync(null) = pas de dés
//                                     de l'app (vrais dés, autre écran) : mode 'off', aucun canvas.
//     - nouvelle key : lancer animé (animate:false = pose directe : annuler, recharger, rejoindre) ;
//     - même key, un seul dé changé (Tricheur, Héraut, Plombé) : ce dé quitte la 3D (Dice3D.remove) et un
//       dé 2D est posé à sa place, qui culbute vers sa nouvelle face ; il reste 2D jusqu'au lancer suivant ;
//     - même key, plusieurs dés changés, ou force:true (Dame Fortune) : nouveau lancer ;
//     - sélection : Dice3D.setSelected (le dé se soulève et se redresse), setInvalid si elle ne marque pas ;
//     - mark : dé à pouvoir, id du pouvoir (marksFor, dice-styles.js) ou URL : icône sur la face 1, en 3D
//       (Dice3D opts.marks) comme en 2D (dieHtml { mark }) ; null ou absent : face 1 ordinaire.
//   where(c) → {x, y, size, angle} | null   px client ; dernière position connue, même d'un dé retiré
//   grab({count, styles, marks?, x, y}) → bool ; moveHand(x, y) ; release(view, {vx, vy}) → Promise ;
//   cancelGrab() ; holding()          relance tenue (coordonnées client, vitesses en px/s)
//   flash(c)                          fait pulser le dé c (table, ou dé 2D [data-c] dans #app : emplacements)
//   busyUntil() → horodatage          fin du lancer en cours (les bots attendent) : durée réelle du lancer
//                                     Dice3D (rollTimeLeft) quand le bundle la donne, sinon ROLL_MS
//   clear()                           vide la table (le mode reste)
//   preload() → Promise               charge le bundle à l'avance (facultatif)
//   mode                              '3d' | '2d' | 'off'
//
// Repli : pas de WebGL 2, bundle absent, mount() qui échoue, contexte WebGL perdu ou lancer refusé :
// bascule à chaud sur la 2D, avec l'état courant.

import { Table2D, dieEl, tumble, markUrl, preloadMarks } from './dice2d.js';

const BUNDLE = new URL('./vendor/dice3d.bundle.js', import.meta.url).href;
const SAFETY_MS = 4500; // un lancer Dice3D dure ≤ 2,8 s ; au-delà (onglet masqué…), on le termine
const ROLL_MS = 2900;
const FLASH_MS = 1300;

export let mode = 'off';

const st = {
  layer: null,
  onDieClick: null,
  phase: 'idle', // idle | loading | ready
  D3: null,
  t2: null, // Table2D
  cur: null, // dernière vue appliquée
  pending: null, // vue reçue pendant le chargement
  held: null, // vue reçue pendant que des dés sont en main
  ids: [], // index Dice3D -> couleur
  onTable: new Map(), // couleur -> index Dice3D
  sel: new Map(), // couleur -> sélection appliquée (3D)
  flats: new Map(), // couleur -> { el, fx, fy } dé 2D posé sur la 3D (fractions du calque)
  last: new Map(), // couleur -> {x, y, size, angle} en px du calque
  proxies: new Map(),
  proxyBox: null,
  token: 0,
  busy: 0,
  holding: false,
  zoneEl: null,
  zone: [0, 0, 1, 1],
  interactive: false,
  invalid: false,
  ro: null,
  unsubClick: null,
  waitSize: false,
};

const now = () => Date.now();
/** URL absolue de la marque d'un dé (Dice3D charge l'image lui-même) ; null sans marque. */
function markSrc(mark) {
  const u = markUrl(mark);
  if (!u) return null;
  try {
    return new URL(u, document.baseURI).href;
  } catch {
    return u;
  }
}
const warn = (...a) => console.warn('[dés]', ...a);
const cloneView = (v) => ({ ...v, dice: (v.dice ?? []).map((d) => ({ ...d })) });
const layoutName = () => document.documentElement.dataset.layout || document.body?.dataset.layout || '';

/* ------------------------------------------------------------------ */
/* Géométrie                                                           */
/* ------------------------------------------------------------------ */

function layerRect() {
  return st.layer.getBoundingClientRect();
}
function hasSize() {
  return !!st.layer && st.layer.clientWidth > 0 && st.layer.clientHeight > 0;
}
/** Zone de jeu en px du calque. */
function zoneRect() {
  const L = layerRect();
  if (!st.zoneEl || !st.zoneEl.isConnected) return { x: 0, y: 0, w: L.width, h: L.height };
  const Z = st.zoneEl.getBoundingClientRect();
  const x0 = Math.max(0, Z.left - L.left);
  const y0 = Math.max(0, Z.top - L.top);
  const x1 = Math.min(L.width, Z.right - L.left);
  const y1 = Math.min(L.height, Z.bottom - L.top);
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}
function zoneFractions() {
  const L = layerRect();
  const z = zoneRect();
  if (!L.width || !L.height || !z.w || !z.h) return null;
  const f = (v) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;
  return [f(z.x / L.width), f(z.y / L.height), f((z.x + z.w) / L.width), f((z.y + z.h) / L.height)];
}
/** Arête d'un dé (px CSS) pour une zone zw × zh : --die3d sur la zone si posé, sinon selon la disposition. */
function dieSizeFor(zw, zh) {
  const css = st.zoneEl ? parseFloat(getComputedStyle(st.zoneEl).getPropertyValue('--die3d')) : NaN;
  if (css > 0) return css;
  if (layoutName() === 'wide') return Math.max(24, Math.min(zw * 0.0605, zh * 0.1075)); // 46 px pour 760 × 428
  return Math.max(28, Math.min(43, zw / 6.3, zh / 6.1)); // proto mobile
}
function toClient(p) {
  if (!p) return null;
  const L = layerRect();
  return { x: p.x + L.left, y: p.y + L.top, size: p.size, angle: p.angle ?? 0 };
}
function toLayer(x, y) {
  const L = layerRect();
  return { x: x - L.left, y: y - L.top };
}
function remember(c, p) {
  if (!p) return;
  st.last.set(c, { x: p.x, y: p.y, size: p.size, angle: p.angle ?? 0 });
}

function updateZone() {
  if (!st.layer) return;
  if (mode === '3d') {
    const z = zoneFractions();
    if (z && z.some((v, i) => Math.abs(v - st.zone[i]) > 0.0005)) {
      st.zone = z;
      try {
        st.D3.setZone(z);
      } catch (e) {
        warn(e);
      }
    }
    placeFlats();
    requestAnimationFrame(refreshProxies);
  } else if (mode === '2d' && st.t2) {
    const z = zoneRect();
    st.t2.setSize(dieSizeFor(z.w, z.h) * 1.15);
    st.t2.setZone(z);
  }
  if (st.waitSize && hasSize()) {
    st.waitSize = false;
    const v = st.cur;
    st.cur = null;
    if (v) apply(v, false);
  }
}

function observe() {
  if (!st.ro && typeof ResizeObserver === 'function') {
    let t = 0;
    st.ro = new ResizeObserver(() => {
      cancelAnimationFrame(t);
      t = requestAnimationFrame(updateZone);
    });
  }
  if (!st.ro) return;
  st.ro.disconnect();
  st.ro.observe(st.layer);
  if (st.zoneEl) st.ro.observe(st.zoneEl);
}

/* ------------------------------------------------------------------ */
/* Chargement de Dice3D                                                */
/* ------------------------------------------------------------------ */

let loading = null;
function loadBundle() {
  if (window.Dice3D) return Promise.resolve(window.Dice3D);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = BUNDLE;
    s.async = true;
    const t = setTimeout(() => resolve(null), 15000);
    s.onload = () => {
      clearTimeout(t);
      resolve(window.Dice3D ?? null);
    };
    s.onerror = () => {
      clearTimeout(t);
      resolve(null);
    };
    document.head.appendChild(s);
  }).then((D3) => {
    if (!D3) loading = null; // un autre essai plus tard (réseau revenu)
    return D3;
  });
  return loading;
}

export function preload() {
  return loadBundle().then((D3) => !!D3);
}

function supported(D3) {
  try {
    return !!(D3 && typeof D3.isSupported === 'function' && D3.isSupported());
  } catch {
    return false;
  }
}

function mount3d(D3) {
  const z = zoneFractions() ?? [0.1, 0.1, 0.9, 0.9];
  st.zone = z;
  D3.mount(st.layer, {
    background: false,
    zone: z,
    dieSize: (w, h) => dieSizeFor((st.zone[2] - st.zone[0]) * w, (st.zone[3] - st.zone[1]) * h),
    reducedMotion: 'auto',
    maxPixelRatio: 2,
  });
  st.D3 = D3;
  mode = '3d';
  st.unsubClick = D3.onDieClick((index) => {
    if (mode !== '3d' || !st.interactive || !st.onDieClick) return;
    const c = st.ids[index];
    if (c != null && st.onTable.get(c) === index) st.onDieClick(c);
  });
  const canvas = st.layer.querySelector('canvas');
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
      degrade('contexte WebGL perdu');
    });
  }
  st.proxyBox = document.createElement('div');
  st.proxyBox.className = 'dice-proxies';
  st.layer.appendChild(st.proxyBox);
}

function start() {
  st.phase = 'loading';
  loadBundle().then((D3) => {
    if (st.phase !== 'loading') return; // sync(null) entre-temps
    st.phase = 'ready';
    if (supported(D3)) {
      try {
        mount3d(D3);
      } catch (e) {
        warn('Dés 3D indisponibles, repli sur les dés 2D :', e?.message ?? e);
        unmount3d();
        to2d();
      }
    } else to2d();
    const v = st.pending;
    st.pending = null;
    if (v) apply(v, v.animate !== false);
  });
}

function to2d() {
  mode = '2d';
  if (!st.t2) st.t2 = new Table2D(st.layer, { onClick: (c) => st.onDieClick?.(c) });
  const z = zoneRect();
  st.t2.setSize(dieSizeFor(z.w, z.h) * 1.15);
  st.t2.setZone(z);
  st.t2.setInteractive(st.interactive);
  st.t2.setInvalid(st.invalid);
}

function unmount3d() {
  st.unsubClick?.();
  st.unsubClick = null;
  if (st.D3) {
    try {
      st.D3.unmount();
    } catch {
      /* déjà libéré */
    }
  }
  st.D3 = null;
  st.onTable.clear();
  st.sel.clear();
  clearFlats();
  clearProxies();
  st.proxyBox?.remove();
  st.proxyBox = null;
}

/** Repli 2D à chaud, avec l'état courant. */
function degrade(reason) {
  if (mode !== '3d') return;
  warn('Dés 3D indisponibles, repli sur les dés 2D :', reason?.message ?? reason);
  const wasRolling = st.busy > now();
  st.token++;
  st.holding = false;
  unmount3d();
  to2d();
  const v = st.held ?? st.cur;
  st.held = null;
  st.cur = null;
  if (v) apply(v, wasRolling);
}

/* ------------------------------------------------------------------ */
/* 3D                                                                  */
/* ------------------------------------------------------------------ */

function rememberAll() {
  if (mode === '3d') {
    st.onTable.forEach((i, c) => {
      try {
        const sp = st.D3.screenPosition(i);
        if (sp) remember(c, sp);
      } catch {
        /* table vide */
      }
    });
    st.flats.forEach((f, c) => remember(c, flatPos(f)));
  } else if (mode === '2d' && st.t2) st.t2.positions().forEach((p, c) => remember(c, p));
}

function setTable(dice) {
  st.ids = dice.map((d) => d.c);
  st.onTable.clear();
  st.sel.clear();
  dice.forEach((d, i) => st.onTable.set(d.c, i));
}

function settle3d(p, token, animated) {
  // fin réelle du lancer (Dice3D.rollTimeLeft, bundle à jour) + une image de marge ; sinon le plafond
  let left = ROLL_MS;
  if (animated && typeof st.D3?.rollTimeLeft === 'function') {
    try {
      left = st.D3.rollTimeLeft() + 60;
    } catch {
      left = ROLL_MS;
    }
  }
  st.busy = animated ? now() + left : now();
  const safety = setTimeout(() => {
    if (token === st.token && mode === '3d') {
      try {
        st.D3.remove([]); // termine le lancer, résout p
      } catch {
        /* rien */
      }
    }
  }, SAFETY_MS);
  return p.then(
    () => {
      clearTimeout(safety);
      if (token !== st.token || mode !== '3d') return;
      st.busy = now();
      st.sel.clear(); // setSelected n'agit que sur un dé posé : on réapplique
      if (st.cur) paint(st.cur);
      refreshProxies();
    },
    (err) => {
      clearTimeout(safety);
      if (token !== st.token) return;
      degrade(err);
    }
  );
}

function roll3d(view, animated) {
  rememberAll();
  clearFlats();
  clearProxies();
  const token = ++st.token;
  const dice = view.dice;
  if (!dice.length) {
    st.D3.clear();
    st.onTable.clear();
    st.busy = now();
    return Promise.resolve();
  }
  setTable(dice);
  st.D3.setInvalid(false);
  const values = dice.map((d) => d.v);
  const styles = dice.map((d) => d.style || 'bone');
  const marks = dice.map((d) => markSrc(d.mark));
  let p;
  try {
    p = st.D3.roll(values, { from: view.from === 'top' ? 'top' : 'bottom', styles, marks });
  } catch (e) {
    p = Promise.reject(e);
  }
  if (!animated) {
    try {
      st.D3.remove([]); // pose directe : le lancer est terminé sur-le-champ
    } catch {
      /* rien */
    }
  }
  return settle3d(p, token, animated);
}

function flatPos(f) {
  const L = layerRect();
  return { x: f.fx * L.width, y: f.fy * L.height, size: f.size, angle: f.angle };
}
function placeFlats() {
  st.flats.forEach((f) => {
    const p = flatPos(f);
    f.el.style.left = `${p.x - f.size / 2}px`;
    f.el.style.top = `${p.y - f.size / 2}px`;
  });
}
function clearFlats() {
  st.flats.forEach((f) => f.el.remove());
  st.flats.clear();
}

/** Un dé change de face seul : il quitte la 3D, un dé 2D culbute à sa place. */
function reface3d(d, before) {
  const f = st.flats.get(d.c);
  if (f) {
    tumble(f.el, d.v, d.style);
    return;
  }
  if (!st.onTable.has(d.c)) return;
  let pos = null;
  try {
    pos = st.D3.remove([st.onTable.get(d.c)])[0] ?? null;
  } catch (e) {
    warn(e);
  }
  st.onTable.delete(d.c);
  st.sel.delete(d.c);
  removeProxy(d.c);
  if (!pos) return;
  remember(d.c, pos);
  const L = layerRect();
  const size = Math.max(20, pos.size * 1.08);
  const el = dieEl(before ?? d.v, d.style, 'flat', { tag: 'button', c: d.c, rot: pos.angle, mark: d.mark ?? null });
  el.style.width = el.style.height = `${size}px`;
  el.addEventListener('click', (e) => {
    e.preventDefault();
    if (st.interactive && st.onDieClick) st.onDieClick(d.c);
  });
  st.layer.appendChild(el);
  const rec = { el, fx: pos.x / L.width, fy: pos.y / L.height, size, angle: pos.angle };
  st.flats.set(d.c, rec);
  placeFlats();
  tumble(el, d.v, d.style);
}

/* ------------------------------------------------------------------ */
/* Relais clavier (dés 3D)                                             */
/* ------------------------------------------------------------------ */

function proxyFor(c) {
  let b = st.proxies.get(c);
  if (b) return b;
  b = document.createElement('button');
  b.type = 'button';
  b.className = 'die-proxy';
  b.dataset.c = c;
  b.addEventListener('click', (e) => {
    e.preventDefault();
    if (st.interactive && st.onDieClick && st.onTable.has(c)) st.onDieClick(c);
  });
  st.proxies.set(c, b);
  return b;
}
function removeProxy(c) {
  st.proxies.get(c)?.remove();
  st.proxies.delete(c);
}
function clearProxies() {
  st.proxies.forEach((b) => b.remove());
  st.proxies.clear();
}
function refreshProxies() {
  if (mode !== '3d' || !st.proxyBox || st.holding) return;
  const items = [];
  st.onTable.forEach((i, c) => {
    let sp = null;
    try {
      sp = st.D3.screenPosition(i);
    } catch {
      sp = null;
    }
    if (sp) items.push({ c, sp });
  });
  const keep = new Set(items.map((it) => it.c));
  st.proxies.forEach((b, c) => !keep.has(c) && removeProxy(c));
  items.sort((a, b) => a.sp.x - b.sp.x || a.sp.y - b.sp.y);
  const face = new Map((st.cur?.dice ?? []).map((d) => [d.c, d]));
  items.forEach((it) => {
    const b = proxyFor(it.c);
    const s = it.sp.size;
    Object.assign(b.style, { left: `${it.sp.x - s / 2}px`, top: `${it.sp.y - s / 2}px`, width: `${s}px`, height: `${s}px`, transform: `rotate(${it.sp.angle}deg)` });
    const d = face.get(it.c);
    b.setAttribute('aria-pressed', d?.selected ? 'true' : 'false');
    b.setAttribute('aria-label', `Dé ${d?.v ?? ''}${d?.selected ? ', choisi' : ''}`);
    b.disabled = !st.interactive;
    if (b.parentNode !== st.proxyBox) st.proxyBox.appendChild(b);
  });
}

/* ------------------------------------------------------------------ */
/* Application d'une vue                                               */
/* ------------------------------------------------------------------ */

function paint(view) {
  st.interactive = !!view.interactive;
  st.invalid = !!view.invalid;
  if (mode === '3d') {
    try {
      st.D3.setInteractive(st.interactive);
      st.D3.setInvalid(st.invalid);
    } catch {
      /* rien */
    }
    for (const d of view.dice) {
      const on = !!d.selected;
      if (st.onTable.has(d.c)) {
        if (st.sel.get(d.c) !== on) {
          try {
            st.D3.setSelected(st.onTable.get(d.c), on);
            st.sel.set(d.c, on);
          } catch {
            /* lancer en cours : réappliqué à l'arrêt */
          }
        }
      }
      const f = st.flats.get(d.c);
      if (f) {
        f.el.classList.toggle('selected', on);
        f.el.classList.toggle('invalid', on && (st.invalid || !!d.bad));
        f.el.setAttribute('aria-pressed', on ? 'true' : 'false');
        f.el.disabled = !st.interactive;
      }
    }
    refreshProxies();
  } else if (mode === '2d' && st.t2) {
    st.t2.setInteractive(st.interactive);
    st.t2.invalid = st.invalid;
    for (const d of view.dice) st.t2.setSelected(d.c, !!d.selected, !!d.bad);
  }
}

const sameSet = (a, b) => a.length === b.length && a.every((d, i) => d.c === b[i].c);

function apply(view, animated) {
  const prev = st.cur;
  const dice = view.dice;
  if (!hasSize()) {
    st.cur = cloneView(view);
    st.waitSize = true;
    return;
  }
  if (mode === '3d') updateZone();
  else if (mode === '2d') updateZone();
  const same = prev && prev.key === view.key;
  let promise = null;
  if (!same || !sameSet(prev.dice, dice)) {
    promise = full(view, same ? false : animated);
  } else {
    const before = new Map(prev.dice.map((d) => [d.c, d.v]));
    const changed = dice.filter((d) => before.get(d.c) !== d.v);
    if (view.force || changed.length > 1) promise = full(view, animated);
    else if (changed.length === 1) {
      const d = changed[0];
      if (mode === '3d') reface3d(d, before.get(d.c));
      else st.t2?.reface(d.c, d.v, d.style);
      st.busy = Math.max(st.busy, now() + 560);
    }
  }
  st.cur = cloneView(view);
  paint(st.cur);
  return promise;
}

function full(view, animated) {
  if (mode === '3d') return roll3d(view, animated);
  if (mode === '2d' && st.t2) {
    rememberAll();
    const token = ++st.token;
    st.busy = animated ? now() + 1000 : now();
    st.t2.setInvalid(false);
    return st.t2.roll(view.dice, { from: view.from === 'top' ? 'top' : 'bottom', animate: animated }).then(() => {
      if (token === st.token) st.busy = now();
    });
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

export function init({ layer, onDieClick } = {}) {
  if (!layer) throw new Error('DiceView.init : calque manquant');
  if (st.layer && st.layer !== layer) setOff();
  st.layer = layer;
  st.onDieClick = onDieClick ?? null;
  // les relais clavier des dés 3D doivent rester lisibles par les lecteurs d'écran
  layer.removeAttribute('aria-hidden');
  layer.classList.add('dice-layer');
  observe();
}

function setOff() {
  st.token++;
  st.phase = 'idle';
  st.pending = null;
  st.held = null;
  st.holding = false;
  st.cur = null;
  st.busy = 0;
  unmount3d();
  st.t2?.destroy();
  st.t2 = null;
  st.last.clear();
  mode = 'off';
}

export function sync(view) {
  if (!st.layer) return;
  if (!view || !Array.isArray(view.dice)) {
    if (mode !== 'off' || st.phase !== 'idle') setOff();
    return;
  }
  if (view.zoneEl && view.zoneEl !== st.zoneEl) {
    st.zoneEl = view.zoneEl;
    observe();
  }
  preloadMarks(view.dice.map((d) => d.mark).filter(Boolean)); // dés 2D (repli, dé retourné) : icône prête
  if (st.holding) {
    st.held = cloneView(view); // appliquée au lâcher (ou à l'annulation)
    return;
  }
  if (st.phase === 'idle' || st.phase === 'loading') {
    // les bots attendent que le premier lancer soit montré
    if (view.animate !== false && view.dice.length && (!st.pending || st.pending.key !== view.key)) st.busy = Math.max(st.busy, now() + ROLL_MS);
    st.pending = cloneView(view);
    if (st.phase === 'idle') start();
    return;
  }
  apply(view, view.animate !== false);
}

export function where(c) {
  if (!st.layer) return null;
  if (mode === '3d') {
    if (st.onTable.has(c) && !st.holding) {
      let sp = null;
      try {
        sp = st.D3.screenPosition(st.onTable.get(c));
      } catch {
        sp = null;
      }
      if (sp) {
        remember(c, sp);
        return toClient(sp);
      }
    }
    const f = st.flats.get(c);
    if (f) return toClient(flatPos(f));
  } else if (mode === '2d' && st.t2?.has(c)) {
    const p = st.t2.where(c);
    remember(c, p);
    return toClient(p);
  }
  return toClient(st.last.get(c) ?? null);
}

export function grab({ count, styles, marks, x, y } = {}) {
  if (!st.layer || st.holding || !(count >= 1) || !hasSize()) return false;
  const p = toLayer(x, y);
  if (mode === '3d') {
    if (typeof st.D3.grab !== 'function' || typeof st.D3.release !== 'function') return false;
    rememberAll();
    let ok = false;
    try {
      ok = !!st.D3.grab({ count, styles, ...(Array.isArray(marks) ? { marks: marks.map(markSrc) } : {}), x: p.x, y: p.y });
    } catch {
      ok = false;
    }
    if (!ok) return false;
    st.token++;
    st.onTable.clear(); // la main remplace la table
    st.sel.clear();
    clearFlats();
    clearProxies();
    st.holding = true;
    return true;
  }
  if (mode === '2d' && st.t2) {
    rememberAll();
    const ok = st.t2.grab({ count, styles, marks, x: p.x, y: p.y });
    if (ok) st.holding = true;
    return ok;
  }
  return false;
}

export function moveHand(x, y) {
  if (!st.holding) return;
  const p = toLayer(x, y);
  if (mode === '3d') st.D3.moveHand?.(p.x, p.y);
  else st.t2?.moveHand(p.x, p.y);
}

export function release(view, v = {}) {
  view = view ?? st.held ?? st.cur;
  st.held = null;
  if (!view || !Array.isArray(view.dice)) {
    cancelGrab();
    return Promise.resolve();
  }
  if (view.zoneEl && view.zoneEl !== st.zoneEl) {
    st.zoneEl = view.zoneEl;
    observe();
  }
  if (!st.holding) {
    if (st.phase !== 'ready') {
      sync(view);
      return Promise.resolve();
    }
    // lancer normal (une vue déjà appliquée par sync ne relance pas)
    const p = apply(view, true);
    return p ?? new Promise((r) => setTimeout(r, Math.max(0, st.busy - now())));
  }
  st.holding = false;
  st.cur = cloneView(view);
  const dice = view.dice;
  if (mode === '3d') {
    const token = ++st.token;
    setTable(dice);
    st.D3.setInvalid(false);
    const opts = { styles: dice.map((d) => d.style || 'bone'), marks: dice.map((d) => markSrc(d.mark)) };
    if (Number.isFinite(v?.vx)) opts.vx = v.vx; // absent : Dice3D estime la vitesse du geste
    if (Number.isFinite(v?.vy)) opts.vy = v.vy;
    let p;
    try {
      p = st.D3.release(dice.map((d) => d.v), opts);
    } catch (e) {
      p = Promise.reject(e);
    }
    return settle3d(p, token, true);
  }
  if (mode === '2d' && st.t2) {
    const token = ++st.token;
    st.busy = now() + 1000;
    return st.t2.release(dice).then(() => {
      if (token === st.token) {
        st.busy = now();
        paint(st.cur);
      }
    });
  }
  return Promise.resolve();
}

export function cancelGrab() {
  if (!st.holding) return;
  st.holding = false;
  if (mode === '3d') {
    try {
      st.D3.cancelGrab();
    } catch {
      /* main déjà vide */
    }
  } else st.t2?.dropHand();
  // la table a été vidée par la main : on repose (sans animation) ce qui doit y être
  const v = st.held ?? st.cur;
  st.held = null;
  st.cur = null;
  if (v) apply({ ...v, animate: false }, false);
}

export function holding() {
  if (mode === '3d' && st.D3 && typeof st.D3.holding === 'function') return st.holding && st.D3.holding();
  return st.holding;
}

export function flash(c) {
  if (!Number.isInteger(c) || !st.layer) return;
  let p = null;
  if (mode === '3d' && st.onTable.has(c) && !st.holding) {
    try {
      p = st.D3.screenPosition(st.onTable.get(c));
    } catch {
      p = null;
    }
  } else if (mode === '3d' && st.flats.has(c)) p = flatPos(st.flats.get(c));
  else if (mode === '2d' && st.t2?.has(c)) p = st.t2.where(c);
  if (p) {
    const ring = document.createElement('i');
    ring.className = 'die-flash';
    const s = p.size * 1.35;
    Object.assign(ring.style, { left: `${p.x - s / 2}px`, top: `${p.y - s / 2}px`, width: `${s}px`, height: `${s}px`, transform: `rotate(${p.angle ?? 0}deg)` });
    st.layer.appendChild(ring);
    setTimeout(() => ring.remove(), FLASH_MS);
    return;
  }
  // dé gardé (emplacements) ou dé 2D ailleurs dans l'app
  const el = document.querySelector(`#app .die2d[data-c="${c}"], #app [data-die-c="${c}"]`);
  if (el) {
    el.classList.remove('die-pulse');
    void el.offsetWidth;
    el.classList.add('die-pulse');
    setTimeout(() => el.classList.remove('die-pulse'), FLASH_MS);
  }
}

export function busyUntil() {
  // lancer 3D en cours : fin réelle (la lecture peut avoir été décalée par une image en retard)
  if (mode === '3d' && typeof st.D3?.rollTimeLeft === 'function') {
    try {
      const left = st.D3.rollTimeLeft();
      if (left > 0) return Math.max(st.busy, now() + left + 60);
    } catch {
      /* rien */
    }
  }
  return st.busy;
}

export function clear() {
  st.token++;
  st.cur = null;
  st.held = null;
  st.pending = null;
  st.holding = false;
  st.busy = 0;
  if (mode === '3d') {
    try {
      st.D3.clear();
    } catch {
      /* rien */
    }
    st.onTable.clear();
    st.sel.clear();
    clearFlats();
    clearProxies();
  } else st.t2?.clear();
}

/** État interne, pour les contrôles (tools/check/dice.cjs). */
export function _state() {
  return {
    mode,
    phase: st.phase,
    key: st.cur?.key ?? null,
    onTable: [...st.onTable.entries()],
    flats: [...st.flats.keys()],
    holding: st.holding,
    busy: st.busy,
    zone: st.zone,
    canvas: !!st.layer?.querySelector('canvas'),
    dice2d: st.t2 ? [...st.layer.querySelectorAll('.dice2d .die2d:not(.leaving):not(.in-hand)')].map((e) => +e.dataset.face) : [],
  };
}

const DiceView = {
  init,
  sync,
  where,
  grab,
  moveHand,
  release,
  cancelGrab,
  holding,
  flash,
  busyUntil,
  clear,
  preload,
  get mode() {
    return mode;
  },
};
export default DiceView;
