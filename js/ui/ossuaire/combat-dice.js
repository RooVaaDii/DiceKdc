// L'Ossuaire, écran de combat : le tapis de dés (lancer 3D de js/ui/dice3d.js, repli 2D) et la rangée de côté.
//
// Même séquence que l'écran de jeu (js/ui/game.js : appDice, throw3d, place3d, rescue3d) :
// - une seule zone [data-dice-zone] ; les dés de la table y sont des button.die HTML (dieHtml), posés invisibles
//   sur leur cube (V3.placed) : toucher le cube, c'est toucher le dé ;
// - les valeurs viennent du moteur (run.combat.dice[].value) : le lancer 3D les fait sortir telles quelles ;
// - la clé du lancer dérive des rollId des dés en jeu : elle change à chaque relance, pas quand on garde un dé ;
// - mouvement réduit : cubes posés sans lancer (placeDice) ; 3D abandonnée (!V3.usable()) : dés 2D, grille.
//
// API :
//   bind(getter)                       getter() → { run, c, core } courant (ou null hors combat)
//   rollKey(run, c)                    clé du lancer
//   zoneHtml(core, run, c, opts)       HTML de la zone (opts.interactive : dés touchables)
//   rowHtml(core, run, c, opts)        HTML de la rangée des dés mis de côté (set, held, scellés)
//   settle(core, run, c, { delay })    après rendu : lance / pose / resynchronise les cubes (delay : lancer retardé)
//   landed()                           plus rien ne roule (3D ou 2D)
//   remember()                         avant rendu : place de chaque dé (pour les faire glisser vers la rangée)
//   glide()                            après rendu : les dés qui changent de place y glissent (FLIP)
//   reset()                            fin de combat : vide la 3D et l'état local
import * as V3 from '../dice3d.js';
import { dieHtml } from '../die.js';
import { ossDie } from './kit.js';
import { TRAITS } from '../../ossuaire/content/index.js';
import { dieName, dieStyle, faceName } from './combat-info.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $zone = () => document.querySelector('[data-dice-zone]');
const ROLL_2D_MS = 1000;

let source = () => null;
let lastKey = null;
let waitKey = null; // lancer retardé (tour ennemi lisible d'abord) : ses dés restent cachés
let waitTimer = 0;
let rolled2dUntil = 0;
let placeTry = 0;
const rethrows = new Map();
let flip = null;

export function bind(getter) {
  source = getter;
}

/** Clé du lancer : combat (biome, nœud), tour, rollId de chaque dé (+ Joker, dont la face 3D diffère). */
export function rollKey(run, c) {
  return `oss:${run.biomeIndex ?? 0}:${run.currentNodeId ?? '-'}:${c.turnNumber}:${c.dice.map((d) => `${d.rollId}${d.value === 0 ? 'j' : ''}`).join('.')}`;
}

const STAR = '<svg class="oss-cb-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.7 6.3 6.8.6-5.2 4.5 1.6 6.7L12 17.2l-5.9 3.5 1.6-6.7-5.2-4.5 6.8-.6z" fill="currentColor"/></svg>';
const placedStyle = (p) => `style="--x:${p.x.toFixed(4)};--y:${p.y.toFixed(4)};--rot:${p.rot.toFixed(1)}deg"`;

function label(run, d, extra = '') {
  const trait = run.dice[d.slot]?.trait;
  return `${dieName(run, d.slot)}${trait ? `, ${(TRAITS[trait]?.name ?? trait).toLowerCase()}` : ''}, face ${faceName(d.value)}${extra}`;
}

/** Zone des dés : les dés de la table (state 'table'), touchables pour les garder. */
export function zoneHtml(core, run, c, { interactive = false } = {}) {
  const key = rollKey(run, c);
  const at = V3.placed(key);
  const flying = V3.flying(key);
  const on3d = V3.usable() && (flying || !!at);
  const table = c.dice.filter((d) => d.state === 'table');
  const dice = table
    .map((d) => {
      const style = dieStyle(run.dice[d.slot]);
      const p = at?.get(d.slot);
      const html = dieHtml(d.value, {
        color: style === 'bone' ? null : style,
        tag: 'button',
        key: `d${d.slot}`,
        cls: `oss-cb-die${V3.shows(key, d.slot, d.value) ? ' in3d' : ''}`,
        attrs: `${p ? placedStyle(p) : ''} data-act="oss-cb-hold" data-slot="${d.slot}" data-style="${style}" data-cb-die="zone" aria-label="${core.esc(`Garder : ${label(run, d)}`)}"${interactive ? '' : ' disabled'}`,
      });
      return d.value === 0 ? html.replace(/<\/button>$/, `${STAR}</button>`) : html;
    })
    .join('');
  const cls = [
    'dice-zone virtual oss-cb-zone',
    on3d ? 'is-placed' : '',
    flying || waitKey === key ? 'is-3d' : '',
    V3.usable() ? 'gl' : '',
    !V3.usable() && Date.now() < rolled2dUntil ? 'is-rolling' : '',
  ].filter(Boolean).join(' ');
  return `<div class="${cls}" data-dice-zone data-throw="l" data-n="${table.length}">${dice}</div>`;
}

/** Rangée des dés hors de la table : mis de côté plus tôt (figés), gardés ce lancer (à toucher pour rendre), scellés. */
export function rowHtml(core, run, c, { interactive = false, dead = [] } = {}) {
  const order = { set: 0, held: 1, sealed: 2 };
  const out = c.dice
    .filter((d) => d.state !== 'table')
    .sort((a, b) => order[a.state] - order[b.state])
    .map((d) => {
      const inst = run.dice[d.slot];
      const die = { defId: inst?.defId, trait: inst?.trait, value: d.value };
      const isDead = d.state === 'held' && dead.includes(d.slot);
      const held = d.state === 'held';
      const extra = d.state === 'set' ? ', mis de côté' : d.state === 'sealed' ? ', scellé ce tour' : isDead ? ', ne marque pas : touchez pour le rendre' : ', gardé : touchez pour le rendre';
      const body = ossDie(die, { size: 'md', tag: 'span', state: d.state });
      const cls = `oss-cb-cell is-${d.state}${isDead ? ' is-dead' : ''}`;
      const aria = `aria-label="${core.esc(label(run, d, extra))}"`;
      // dé gardé : la case entière est le bouton (cible de 44 px), le dé du kit est dessiné dedans
      return held
        ? `<button class="${cls}" type="button" data-act="oss-cb-hold" data-key="r${d.slot}" data-slot="${d.slot}" data-cb-die="row" ${aria}${interactive ? '' : ' disabled'}>${body}</button>`
        : `<span class="${cls}" data-key="r${d.slot}" data-slot="${d.slot}" data-cb-die="row" role="img" ${aria}>${body}</span>`;
    })
    .join('');
  return out || '<span class="oss-cb-row-empty">Les dés gardés se rangent ici.</span>';
}

/* ------------------------------------------------------------------ */
/* Lancer, pose, reprise                                               */
/* ------------------------------------------------------------------ */

const diceOf = (zone) =>
  [...zone.querySelectorAll('.die[data-slot]')].map((el) => ({ c: Number(el.dataset.slot), v: Number(el.dataset.v), style: el.dataset.style || 'bone', mark: null }));

function currentKey() {
  const s = source();
  return s?.c ? rollKey(s.run, s.c) : null;
}

function throw3d(zone) {
  const s = source();
  if (!s?.c) return false;
  const dice = diceOf(zone);
  if (!dice.length) return false;
  const key = rollKey(s.run, s.c);
  zone.classList.add('is-placed', 'is-3d'); // la zone prend tout le tapis avant d'être mesurée
  const size = zone.querySelector('.die[data-slot]')?.offsetWidth || 56;
  V3.throwDice(key, zone, dice, size).then((ok) => {
    if (currentKey() !== key) return; // un autre lancer a pris la place
    if (!ok && !V3.flying(key) && !V3.placed(key)) {
      requestAnimationFrame(() => rescue());
      return;
    }
    source()?.core?.render();
  });
  return true;
}

function place3d(zone) {
  const s = source();
  if (!s?.c || !V3.ready() || !zone) return false;
  const key = rollKey(s.run, s.c);
  const dice = diceOf(zone);
  zone.classList.add('is-placed');
  const size = zone.querySelector('.die[data-slot]')?.offsetWidth || 56;
  if (dice.length && V3.placeDice(key, zone, dice, size)) {
    placeTry = 0;
    queueMicrotask(() => source()?.core?.render()); // pas de rendu dans le rendu
    return true;
  }
  if (placeTry++ < 120) requestAnimationFrame(() => rescue(true));
  return false;
}

/** Un lancer sans cubes (lancer remplacé, 3D vidée, bibliothèque arrivée après coup) : relancé, sinon posé. */
function rescue(placeOnly = false) {
  const s = source();
  if (!s?.c || !V3.ready()) return;
  const key = rollKey(s.run, s.c);
  if (V3.flying(key) || V3.placed(key) || waitKey === key) return;
  const zone = $zone();
  if (!zone || !zone.querySelector('.die[data-slot]')) return;
  const n = rethrows.get(key) ?? 0;
  if (rethrows.size > 50) rethrows.clear();
  rethrows.set(key, n + 1);
  if (placeOnly || reduced() || n >= 6 || !throw3d(zone)) place3d(zone);
}

function launch() {
  const zone = $zone();
  if (!zone) return;
  if (V3.usable()) {
    if (V3.ready()) {
      if (reduced() || !throw3d(zone)) place3d(zone);
    } else {
      V3.preload().then((ok) => (ok ? rescue() : source()?.core?.render()));
    }
    return;
  }
  // repli 2D : les dés roulent en CSS (.is-rolling, css/app.css)
  if (reduced()) return;
  rolled2dUntil = Date.now() + ROLL_2D_MS;
  zone.classList.remove('is-rolling');
  void zone.offsetWidth;
  zone.classList.add('is-rolling');
  setTimeout(() => $zone()?.classList.remove('is-rolling'), ROLL_2D_MS);
}

/** Après chaque rendu de l'écran de combat. `delay` : le nouveau lancer attend (ms), ses dés restent cachés. */
export function settle(core, run, c, { delay = 0 } = {}) {
  const zone = $zone();
  if (!zone) return;
  const key = rollKey(run, c);
  const fresh = key !== lastKey;
  lastKey = key;
  // 3D prête après coup : un lancer resté sans cubes part en 3D ; 3D abandonnée : nouveau rendu en 2D
  V3.preload().then((ok) => {
    const z = $zone();
    if (!z || currentKey() !== key) return;
    if (ok && z.classList.contains('gl')) return void queueMicrotask(() => rescue());
    if (ok !== z.classList.contains('gl')) source()?.core?.render();
  });
  if (fresh) {
    clearTimeout(waitTimer);
    if (delay > 0 && V3.usable() && !reduced()) {
      waitKey = key;
      zone.classList.add('is-3d');
      waitTimer = setTimeout(() => {
        waitKey = null;
        if (currentKey() === key) launch();
      }, delay);
    } else {
      waitKey = null;
      launch();
    }
    return;
  }
  if (waitKey === key) return;
  // même lancer : un dé rendu à la table y retombe ; les dés gardés quittent la 3D
  const els = [...zone.querySelectorAll('.die[data-slot]')];
  const shown = V3.sync(key, zone, diceOf(zone));
  for (const el of els) if (shown.has(Number(el.dataset.slot))) el.classList.add('in3d');
  const keep = new Set([...zone.querySelectorAll('.die.in3d[data-slot]')].map((el) => Number(el.dataset.slot)));
  V3.prune(key, keep);
  if (els.length && !V3.flying(key) && !V3.placed(key)) queueMicrotask(() => rescue());
}

/** Plus rien ne roule : ni cubes en vol, ni lancer retardé, ni dés 2D en train de rouler. */
export const landed = () => !V3.rolling() && waitKey === null && Date.now() >= rolled2dUntil;

export function reset() {
  clearTimeout(waitTimer);
  waitKey = null;
  lastKey = null;
  rolled2dUntil = 0;
  flip = null;
  rethrows.clear();
  V3.clear();
}

// La vue change de taille : dice3d recadre (ou vide) le tapis ; on repose les dés HTML sur leurs cubes.
// (dice3d.onCleared est occupé par l'écran de jeu : on écoute nous-mêmes, deux images plus tard.)
if (typeof window !== 'undefined') {
  addEventListener('resize', () => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const s = source();
        if (!s?.c || !$zone()) return;
        const key = rollKey(s.run, s.c);
        if (V3.placed(key) || V3.flying(key)) s.core?.render();
        else rescue();
      })
    );
  });
}

/* ------------------------------------------------------------------ */
/* Glissé table → rangée (FLIP)                                        */
/* ------------------------------------------------------------------ */

export function remember() {
  flip = null;
  if (reduced()) return;
  const at = new Map();
  for (const el of document.querySelectorAll('.oss-combat [data-cb-die]')) {
    at.set(el.dataset.slot, { rect: el.getBoundingClientRect(), where: el.dataset.cbDie });
  }
  flip = at;
}

export function glide() {
  const f = flip;
  flip = null;
  if (!f) return;
  let n = 0;
  for (const el of document.querySelectorAll('.oss-combat [data-cb-die]')) {
    const was = f.get(el.dataset.slot);
    const where = el.dataset.cbDie;
    if (!was || was.where === where) continue;
    // vers la table en 3D : c'est le cube qui retombe (V3.sync)
    if (where === 'zone' && V3.usable()) continue;
    const a = was.rect;
    const b = el.getBoundingClientRect();
    if (!a.width || !b.width) continue;
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    const s = a.width / b.width;
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: 'none' }],
      { duration: 240, delay: n++ * 40, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
    );
  }
}
