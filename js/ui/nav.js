// Changements de page : glissement horizontal entre les pages de navigation, et geste retour (glisser vers la droite).
//
//   pageOf(html)          { key, depth } de la page décrite par le HTML d'une vue, ou null (partie, campagne, fin…)
//   prepare(html)         app.js, avant de poser le HTML : choisit la transition et détache l'ancienne page
//   finish(tr)            app.js, à la fin du rendu : lance la transition, remet le défilement au retour
//   lift() / drop(ls)     calques de transition mis de côté pendant un morph (le morph retirerait ces enfants de #app)
//   init({ app, pane })   gestes, une fois
//   state()               mode test (window.__dk.nav) : page, dernière transition, geste, pages gardées
//
// Pages (déduites de la racine <main class="screen …"> rendue, sans toucher aux vues) :
//   accueil des modes (.setup-home) 0 ; page d'un mode (.setup-mode.mode-X) et En ligne (.setup-online) 1 ;
//   accueil de l'Ossuaire (data-oss-screen="home") 1 ; préparation et Chapelle 2. Tout le reste (partie, tirage,
//   campagne, fin, descente en cours…) n'est pas une page : les changements d'écran gardent leur fondu.
// Aller (plus profond) : la page arrive par la droite, l'ancienne recule d'un tiers sous un voile. Retour : la page
//   repart vers la droite et découvre la précédente. Ordinateur, ou mouvement réduit : fondu court, sans glissement.
// L'ancienne page n'est pas recopiée : c'est son nœud, détaché de #app puis posé dans un calque (.nav-ghost) le temps
//   du glissement, puis gardé (une par profondeur) pour servir de fond au geste retour et rendre son défilement.
// Geste retour (téléphone, tablette) : sur une page qui a un bouton retour visible (#app : .sm-back, .oss-home-out,
//   .oss-back ; panneau : .pf-back du profil). Décision sur les 10 premiers px : horizontal franc vers la droite
//   seulement, sinon le défilement suit son cours. La page suit le doigt ; lâchée au-delà d'un tiers de la largeur (ou
//   d'un geste rapide), elle part et le bouton retour est touché ; en deçà, elle revient. Jamais pendant une partie,
//   ni feuille ou dialogue ouvert, ni depuis un champ, une poignée, une ligne qui glisse (touch-action propre) ou une
//   zone qui défile en largeur. Mouvement réduit : la page ne suit pas le doigt, le retour se fait en fondu.
import { isDesk } from './wide.js';

const DUR = 300; // glissement complet (ms)
const FADE = 160; // fondu (ordinateur, mouvement réduit)
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const PARALLAX = 0.3; // recul de la page de dessous (fraction de la largeur)
const SLOP = 10; // px avant de décider du sens du geste
const FRANK = 1.8; // horizontal franc : |dx| > FRANK × |dy|
const FLICK = 0.45; // px/ms : un geste rapide suffit
const APP_BACK = '.sm-top .sm-back, .oss-home-out, .oss-head .oss-back';
const PANE_BACK = '.pf-back';
// écrans où le panneau (profil ouvert depuis le classement) accepte le geste : pas pendant une partie
const PANE_SCREENS = new Set(['setup', 'over']);

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Page décrite par le HTML d'une vue (racine <main class="screen …">), ou null. */
export function pageOf(html) {
  const m = /<main\b([^>]*)>/.exec(html ?? '');
  if (!m) return null;
  const cls = (/\bclass="([^"]*)"/.exec(m[1])?.[1] ?? '').split(/\s+/);
  const has = (c) => cls.includes(c);
  if (!has('screen')) return null;
  if (has('setup-home')) return { key: 'home', depth: 0 };
  if (has('setup-online')) return { key: 'online', depth: 1 };
  if (has('setup-mode')) return { key: cls.find((c) => c.startsWith('mode-')) ?? 'mode', depth: 1 };
  if (has('oss')) {
    const s = /\bdata-oss-screen="([^"]+)"/.exec(m[1])?.[1];
    if (s === 'home') return { key: 'oss-home', depth: 1 };
    if (s === 'prerun' || s === 'chapel') return { key: `oss-${s}`, depth: 2 };
  }
  return null;
}

let $app = null;
let $pane = null;
let cur = null; // page affichée
let next = null; // page en cours de pose (prepare → finish)
let run = null; // glissement ou fondu en cours { anims, layers, end }
let swipe = null; // geste en cours
let bg = ''; // fond de la page affichée (celui de <body>)
let last = null; // dernière transition (mode test)
let noClickUntil = 0; // un geste engagé n'est pas un toucher
const under = new Map(); // profondeur → { key, node, scroll, bg } : page quittée par un aller

const rootOf = (box) => box?.querySelector(':scope > .screen') ?? null;
const visible = (el) => (el && !el.disabled && el.getClientRects().length ? el : null);
const backOf = (root) => visible(root?.querySelector(APP_BACK));

/** Calque de transition (fond de page ou voile), hors de l'arbre accessible. */
function layer(cls, node = null, paint = '') {
  const el = document.createElement('div');
  el.className = `nav-layer ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.inert = true;
  if (paint) el.style.backgroundColor = paint;
  if (node) {
    node.classList.remove('screen-in');
    el.append(node);
  }
  return el;
}

/** Remet le défilement de la page posée dans un calque (un nœud détaché le perd). */
function rescroll(ls) {
  for (const l of ls) {
    const n = l.firstElementChild;
    if (n && l.dataset.scroll) n.scrollTop = Number(l.dataset.scroll);
  }
}

/** Sur une colonne plus étroite que l'écran (tablette), la page en mouvement prend toute la largeur, contenu au même endroit. */
function fill(box, root) {
  const extra = (box.clientWidth - root.offsetWidth) / 2;
  if (extra < 1) return;
  const cs = getComputedStyle(root);
  box.style.setProperty('--nav-pl', `${parseFloat(cs.paddingLeft) + extra}px`);
  box.style.setProperty('--nav-pr', `${parseFloat(cs.paddingRight) + extra}px`);
  box.dataset.navFill = '';
}

/** La page en mouvement a besoin d'un fond : celui de <body>, sauf si elle a le sien. */
function paint(box, root) {
  const cs = getComputedStyle(root);
  if (cs.backgroundImage !== 'none' || !/^rgba\(.*,\s*0\)$|^transparent$/.test(cs.backgroundColor)) return;
  box.style.setProperty('--nav-bg', getComputedStyle(document.body).backgroundColor);
  box.dataset.navPaint = '';
}

function unmark(box) {
  if (!box) return;
  for (const k of ['nav', 'navFill', 'navPaint']) delete box.dataset[k];
  for (const p of ['--nav-pl', '--nav-pr', '--nav-bg', '--nav-x']) box.style.removeProperty(p);
}

/* ------------------------------------------------------------------ */
/* Transitions de page (#app)                                          */
/* ------------------------------------------------------------------ */

/** Transition en cours : posée à sa fin tout de suite (nouveau changement de page). */
function settle() {
  run?.end();
}

/** Avant de poser le HTML d'une vue : transition à faire (l'ancienne page est alors détachée), ou null (morph, fondu d'écran). */
export function prepare(html) {
  if (!$app) return null;
  next = pageOf(html);
  const from = cur;
  const to = next;
  const changed = !!from && !!to && from.key !== to.key;
  // autre page ou autre écran : une transition en cours se pose à sa fin tout de suite
  if (run && (from?.key ?? null) !== (to?.key ?? null)) settle();
  // geste lâché au-delà du seuil : ce rendu vient de son bouton retour
  if (swipe?.phase === 'commit' && changed && !swipe.calm) {
    settle();
    const old = rootOf($app);
    old?.remove();
    const tr = { mode: 'swipe', from, to, old, scroll: 0, bg, snap: swipe.snap };
    swipe.phase = 'done';
    return tr;
  }
  // la page change sous un geste (table, profil arrivé…) : le geste s'efface
  if (swipe && swipe.phase !== 'commit' && (!to || !from || from.key !== to.key)) clearGesture();
  if (!changed) return null;
  settle();
  const old = rootOf($app);
  if (!old) return null;
  const mode = isDesk() || reduced() ? 'fade' : to.depth > from.depth ? 'fwd' : to.depth < from.depth ? 'back' : 'fade';
  const tr = { mode, from, to, old, scroll: old.scrollTop, bg };
  old.remove();
  return tr;
}

/** Fin du rendu : page courante, geste possible, transition lancée. */
export function finish(tr) {
  if (!$app) return;
  cur = next;
  // hors des pages (partie, campagne, fin…) : les pages gardées ne servent plus (défilement, fond du geste)
  if (!cur) under.clear();
  const root = rootOf($app);
  markBack(root);
  if (cur) bg = getComputedStyle(document.body).backgroundColor;
  if (!tr || !root) return;
  const { from, to, mode } = tr;
  last = { mode, from: from.key, to: to.key, at: Date.now() };
  // l'Ossuaire pose son propre fondu d'écran : le glissement le remplace
  root.classList.remove('screen-in');
  // pages gardées : la quittée au départ d'un aller ; au retour, celle d'arrivée rend son défilement
  const saved = under.get(to.depth);
  for (const d of [...under.keys()]) if (d >= Math.min(to.depth, from.depth + 1)) under.delete(d);
  if (to.depth > from.depth) under.set(from.depth, { key: from.key, node: tr.old, scroll: tr.scroll, bg: tr.bg });
  else if (saved?.key === to.key && saved.scroll) root.scrollTop = saved.scroll;

  if (mode === 'swipe') {
    // la page est déjà partie sous le doigt : la vraie page prend la place de son image, sans autre mouvement
    clearGesture();
    if (!tr.snap) fadeIn(root);
    return;
  }
  if (mode === 'fade') {
    fadeIn(root);
    return;
  }
  slide(tr, root);
}

function fadeIn(el) {
  const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'ease-out' });
  const r = {
    anims: [a],
    layers: [],
    end() {
      if (run !== r) return;
      run = null;
      a.cancel();
    },
  };
  run = r;
  a.finished.then(() => r.end(), () => {});
}

function slide(tr, root) {
  const fwd = tr.mode === 'fwd';
  const ghost = layer('nav-ghost', tr.old, tr.bg);
  ghost.dataset.scroll = String(tr.scroll || '');
  const dim = layer('nav-dim');
  $app.dataset.nav = tr.mode;
  fill($app, root);
  paint($app, root);
  $app.append(ghost, dim);
  rescroll([ghost]);
  const opt = { duration: DUR, easing: EASE, fill: 'both' };
  const back = `translateX(${-PARALLAX * 100}%)`;
  const anims = fwd
    ? [
      root.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], opt),
      ghost.animate([{ transform: 'translateX(0)' }, { transform: back }], opt),
      dim.animate([{ opacity: 0 }, { opacity: 1 }], opt),
    ]
    : [
      ghost.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], opt),
      root.animate([{ transform: back }, { transform: 'translateX(0)' }], opt),
      dim.animate([{ opacity: 1 }, { opacity: 0 }], opt),
    ];
  const r = {
    anims,
    layers: [ghost, dim],
    end() {
      if (run !== r) return;
      run = null;
      for (const a of anims) a.cancel();
      ghost.remove();
      dim.remove();
      unmark($app);
      markBack(rootOf($app));
    },
  };
  run = r;
  Promise.all(anims.map((a) => a.finished)).then(() => r.end(), () => {});
}

/** Calques de #app mis de côté pendant un morph (même écran, même page). */
export function lift() {
  if (!$app) return [];
  const ls = [...$app.querySelectorAll(':scope > .nav-layer')];
  for (const l of ls) l.remove();
  return ls;
}
export function drop(ls) {
  if (!ls?.length || !$app) return;
  $app.append(...ls);
  rescroll(ls);
}

/** Geste possible sur la page affichée : touch-action pan-y sur sa racine (css/nav.css), posé avant tout toucher. */
function markBack(root) {
  const on = !isDesk() && !!cur && cur.depth > 0 && !!backOf(root);
  if (on) $app.dataset.navBack = '';
  else delete $app.dataset.navBack;
}

/* ------------------------------------------------------------------ */
/* Geste retour                                                        */
/* ------------------------------------------------------------------ */

/** Une feuille, une révélation ou un autre dialogue modal est ouvert. */
function dialogOpen() {
  if (document.querySelector('#sheet:not([hidden])')) return true;
  return [...document.querySelectorAll('[aria-modal="true"]')].some((el) => !el.closest('[hidden]') && el.getClientRects().length);
}

/** Le toucher part d'un élément qui a son propre geste : champ, poignée, ligne qui glisse, zone qui défile en largeur. */
function owned(target, stop) {
  if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), .p-grip, .troph-row')) return true;
  for (let el = target; el && el !== stop; el = el.parentElement) {
    const cs = getComputedStyle(el);
    const ta = cs.touchAction;
    if (ta && ta !== 'auto' && ta !== 'manipulation' && !(ta.includes('pan-x') && ta.includes('pan-y'))) return true;
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1) return true;
  }
  return false;
}

/** Contexte du geste au toucher, ou null. */
function contextOf(target) {
  if (!target?.closest || isDesk() || run || dialogOpen()) return null;
  if ($pane && !$pane.hidden && $pane.contains(target)) {
    if (!PANE_SCREENS.has(document.body.dataset.screen)) return null;
    const page = $pane.querySelector(':scope > .pane');
    const btn = visible($pane.querySelector(PANE_BACK));
    if (!page || !btn || owned(target, $pane)) return null;
    return { kind: 'pane', box: $pane, page, btn };
  }
  if (!$app.contains(target) || ($pane && !$pane.hidden) || (document.body.dataset.tab ?? 'jouer') !== 'jouer') return null;
  if (!cur || cur.depth < 1) return null;
  const page = rootOf($app);
  const btn = backOf(page);
  if (!page || !btn || !page.contains(target) || owned(target, page)) return null;
  return { kind: 'app', box: $app, page, btn };
}

function onDown(e) {
  if (swipe || e.pointerType === 'mouse' || !e.isPrimary) return;
  const ctx = contextOf(e.target);
  if (!ctx) return;
  swipe = { id: e.pointerId, x0: e.clientX, y0: e.clientY, phase: 'wait', ctx, x: 0, pts: [] };
}

function engage(e) {
  const { ctx } = swipe;
  swipe.phase = 'drag';
  swipe.xe = e.clientX;
  swipe.W = ctx.box.clientWidth || 1;
  swipe.calm = reduced();
  if (swipe.calm) return;
  const { box, page } = ctx;
  box.dataset.nav = 'drag';
  box.style.setProperty('--nav-x', '0px');
  if (ctx.kind !== 'app') return;
  fill(box, page);
  paint(box, page);
  // fond : la page quittée par le dernier aller (son image), à défaut le papier
  const depth = Math.max(-1, ...[...under.keys()].filter((d) => d < cur.depth));
  const snap = under.get(depth) ?? null;
  swipe.snap = snap;
  const low = layer('nav-ghost', snap?.node ?? null, snap?.bg || bg);
  low.dataset.scroll = String(snap?.scroll || '');
  const dim = layer('nav-dim');
  swipe.layers = [low, dim];
  box.append(low, dim);
  rescroll([low]);
  setX(0);
}

function setX(x) {
  swipe.x = x;
  if (swipe.calm) return;
  const p = Math.min(1, x / swipe.W);
  swipe.ctx.box.style.setProperty('--nav-x', `${x}px`);
  const [low, dim] = swipe.layers ?? [];
  if (low) low.style.transform = `translateX(${-PARALLAX * 100 * (1 - p)}%)`;
  if (dim) dim.style.opacity = String(1 - p);
}

function onMove(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x0;
  const dy = e.clientY - swipe.y0;
  if (swipe.phase === 'wait') {
    if (Math.hypot(dx, dy) < SLOP) return;
    // horizontal franc vers la droite seulement ; sinon le geste n'est pas le nôtre jusqu'au prochain toucher
    if (dx > 0 && dx > FRANK * Math.abs(dy)) engage(e);
    else {
      swipe = null;
      return;
    }
  }
  if (swipe.phase !== 'drag') return;
  swipe.pts.push([e.timeStamp, e.clientX]);
  while (swipe.pts.length > 2 && e.timeStamp - swipe.pts[0][0] > 100) swipe.pts.shift();
  setX(Math.max(0, e.clientX - swipe.xe));
}

function onUp(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  if (swipe.phase !== 'drag') {
    if (swipe.phase === 'wait') swipe = null;
    return;
  }
  noClickUntil = performance.now() + 450;
  const [p0, p1] = [swipe.pts[0], swipe.pts[swipe.pts.length - 1]];
  const v = p0 && p1 && p1[0] > p0[0] ? (p1[1] - p0[1]) / (p1[0] - p0[0]) : 0;
  const go = swipe.x > swipe.W / 3 || (v > FLICK && swipe.x > 24);
  if (go) commit();
  else snapBack();
}

function onCancel(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  if (swipe.phase === 'drag') snapBack();
  else if (swipe.phase === 'wait') swipe = null;
}

/** Durée du reste du trajet, proportionnelle à la distance. */
const rest = (dist) => Math.round(Math.max(140, Math.min(DUR, (dist / swipe.W) * DUR)));

function commit() {
  const s = swipe;
  s.phase = 'out';
  if (s.calm) return press(s);
  const { page } = s.ctx;
  const [low, dim] = s.layers ?? [];
  const opt = { duration: rest(s.W - s.x), easing: EASE, fill: 'forwards' };
  s.anims = [page.animate([{ transform: `translateX(${s.x}px)` }, { transform: `translateX(${s.W}px)` }], opt)];
  if (low) s.anims.push(low.animate([{ transform: low.style.transform || 'translateX(0)' }, { transform: 'translateX(0)' }], opt));
  if (dim) s.anims.push(dim.animate([{ opacity: dim.style.opacity || 1 }, { opacity: 0 }], opt));
  s.anims[0].finished.then(() => swipe === s && press(s), () => {});
}

/** Page partie : le bouton retour est touché (le rendu qui suit pose la vraie page, voir prepare / finish). */
function press(s) {
  s.phase = 'commit';
  const { btn, page } = s.ctx;
  btn.click();
  if (swipe !== s || s.phase !== 'commit') return;
  // pas de rendu de #app : panneau, ou retour sans changement de page
  if (!btn.isConnected || !page.isConnected) {
    clearGesture();
    if (page.isConnected) page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'ease-out' });
  } else {
    s.phase = 'drag';
    s.x = s.calm ? 0 : s.W;
    snapBack();
  }
}

function snapBack() {
  const s = swipe;
  s.phase = 'back';
  if (s.calm) return clearGesture();
  const { page } = s.ctx;
  const [low, dim] = s.layers ?? [];
  for (const a of s.anims ?? []) a.cancel();
  const opt = { duration: rest(s.x), easing: EASE, fill: 'forwards' };
  s.anims = [page.animate([{ transform: `translateX(${s.x}px)` }, { transform: 'translateX(0)' }], opt)];
  if (low) s.anims.push(low.animate([{ transform: low.style.transform || 'translateX(0)' }, { transform: `translateX(${-PARALLAX * 100}%)` }], opt));
  if (dim) s.anims.push(dim.animate([{ opacity: dim.style.opacity || 0 }, { opacity: 1 }], opt));
  s.anims[0].finished.then(() => swipe === s && clearGesture(), () => {});
}

/** Le geste s'efface : calques retirés, page en place. */
function clearGesture() {
  const s = swipe;
  if (!s) return;
  swipe = null;
  for (const a of s.anims ?? []) a.cancel();
  for (const l of s.layers ?? []) l.remove();
  // le fond venait d'une page gardée : elle le reste (son nœud ressort du calque, détaché)
  if (s.snap?.node) s.snap.node.remove();
  unmark(s.ctx.box);
  if (s.ctx.kind === 'app') markBack(rootOf($app));
}

/** Gestes, une fois. Écouteurs passifs : le défilement vertical n'attend jamais ce module. */
let started = false;
export function init({ app, pane } = {}) {
  $app = app ?? document.getElementById('app');
  $pane = pane ?? document.getElementById('pane');
  if (started) return;
  started = true;
  const passive = { passive: true };
  document.addEventListener('pointerdown', onDown, passive);
  document.addEventListener('pointermove', onMove, passive);
  document.addEventListener('pointerup', onUp, passive);
  document.addEventListener('pointercancel', onCancel, passive);
  // un geste engagé ne se termine pas en toucher (le bouton retour, lui, est touché par le code : isTrusted faux)
  document.addEventListener(
    'click',
    (e) => {
      if (e.isTrusted && performance.now() < noClickUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}

/** Mode test : état lisible. */
export function state() {
  return {
    page: cur?.key ?? null,
    depth: cur?.depth ?? null,
    last,
    running: !!run,
    gesture: swipe?.phase ?? null,
    under: [...under].map(([d, s]) => [d, s.key, s.scroll]),
    back: !!$app?.hasAttribute('data-nav-back'),
  };
}
