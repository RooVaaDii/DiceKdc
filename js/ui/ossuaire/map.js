// L'Ossuaire, la carte du biome (phase 'map').
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-map-sel (choisir un nœud), oss-map-enter (entrer : enterNode),
//                             oss-map-biome (feuille du biome : règle, légende des salles)
// La fiole se boit depuis la HUD du kit (oss-info fiole → oss-fiole).
//
// La carte est une page de manuscrit : un feuillet crème cerné d'encre, au filet rouille (cadre 'panel' de
// js/ui/art.js, le même que les cartes de fin de l'hôte), qui garde son encre sombre jusqu'au fond du Puits.
// En tête, le décor peint du biome (art.js biomeArt), et posée dans son centre libre une plaque crème opaque (cernée
// d'encre, filet rouille) : le nom du biome en lettrine sur le champ de sa couleur, la profondeur, la règle ; la plaque
// garde ses couleurs à tous les paliers. Le bas du décor se fond dans le crème du feuillet (DECISIONS-DECORS.md). Puis un filet à fleur de lys ; puis la descente,
// une rangée du moteur par ligne de la grille (3 colonnes), le gardien tout en bas et, sous lui, le Passeur.
// Les chemins sont tracés à l'encre (SVG sous la grille, courbes un peu tremblées, déterministes) : pointillés
// d'encre à venir, rubrique rouille pour la route faite, tirets rouille vers les salles atteignables.
// Chaque salle est un sceau (sealHtml) : médaillon gravé (combat, lieux), médaillon à bande rouille (élite),
// sceau festonné d'or (gardien), cachet d'encre (déjà vue), sceau de cire rouille (vous êtes ici).
// Le toucher choisit la salle ; sa fiche s'affiche dans la barre du bas, en cartouche (même cadre) : nom, adversaire,
// affixe en clair (kwText de ./glossary.js), ce que la salle offre, et « Entrer » si elle est atteignable.
// Un seul atteignable : il est choisi d'office.
// État d'interface : s.ui.map = { key, sel, scrolled } (routeUi).
import * as session from './session.js';
import { infoAttrs, NODE_INFO } from './kit.js';
import { routeScreen, routeUi, art, tintOf } from './reward.js';
import { frameHtml, drawFrames, lys } from '../art.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

/** Texte de règle : échappé, mots-clés touchables (kwText) ; un échec du glossaire ne casse pas la carte. */
const kw = (core, text) => {
  const t = String(text ?? '');
  try {
    return kwText(t);
  } catch {
    return core.esc(t);
  }
};

/** Libellé et phrase d'un type de nœud (kit NODE_INFO, partagé avec la feuille d'info). */
const nodeLabel = (kind) => NODE_INFO[kind]?.label ?? kind;
const nodeHint = (kind) => NODE_INFO[kind]?.hint ?? '';

const STATE_TEXT = { current: 'vous êtes ici', reachable: 'accessible', visited: 'déjà visité', locked: 'hors de portée' };
/** Unités du dessin des chemins : une colonne = COL, une rangée = ROW (≈ hauteur CSS d'une rangée). */
const COL = 100;
const ROW = 100;

const st = () => session.state();

function stateOf(run, node, reachable) {
  if (node.id === run.currentNodeId) return 'current';
  if (reachable.has(node.id)) return 'reachable';
  if (node.visited) return 'visited';
  return 'locked';
}

const affixOf = (node) => (node.affix ? C.AFFIXES[node.affix] ?? null : null);
const foeOf = (node) => (node.enemyId ? C.ENEMIES[node.enemyId] ?? null : null);

/** Hachage stable (tremblement des chemins : même carte, même tracé). */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const r1 = (n) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ */
/* Sceaux : SVG 48 × 48, couleurs par classes (css/ossuaire-route.css)  */
/* ------------------------------------------------------------------ */

/** Bord festonné : n lobes entre rIn (creux) et rOut (bosse). */
function festoon(n, rIn, rOut) {
  let d = '';
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI - Math.PI / 2;
    const am = a0 + Math.PI / n;
    const a1 = a0 + (2 * Math.PI) / n;
    const P0 = [24 + rIn * Math.cos(a0), 24 + rIn * Math.sin(a0)];
    const Q = [24 + rOut * Math.cos(am), 24 + rOut * Math.sin(am)];
    const P1 = [24 + rIn * Math.cos(a1), 24 + rIn * Math.sin(a1)];
    d += `${k ? '' : `M${r1(P0[0])} ${r1(P0[1])}`}Q${r1(Q[0])} ${r1(Q[1])} ${r1(P1[0])} ${r1(P1[1])}`;
  }
  return `${d}Z`;
}
/** Rosace à douze lobes du sceau de cire de l'hôte (js/ui/camp-art.js, sealIcon), en grille 48. */
const WAX =
  'M24 3L28.66 6.62L34.5 5.82L36.72 11.28L42.18 13.5L41.38 19.34L45 24L41.38 28.66L42.18 34.5L36.72 36.72L34.5 42.18L28.66 41.38L24 45L19.34 41.38L13.5 42.18L11.28 36.72L5.82 34.5L6.62 28.66L3 24L6.62 19.34L5.82 13.5L11.28 11.28L13.5 5.82L19.34 6.62z';
const FESTOON = festoon(16, 20.2, 23.6);

const SEALS = {
  // médaillon gravé : disque crème cerné d'encre, filet rouille (le cadre 'panel' de l'hôte, en rond)
  medal: '<circle class="s-disc" cx="24" cy="24" r="21.6"/><circle class="s-filet" cx="24" cy="24" r="17.4"/>',
  // élite : bande rouille entre deux cercles d'encre
  elite: '<circle class="s-band" cx="24" cy="24" r="21.6"/><circle class="s-disc s-thin" cx="24" cy="24" r="16.6"/>',
  // gardien : festons d'or cernés d'encre, champ d'encre, filet d'or
  boss: `<path class="s-gold" d="${FESTOON}"/><circle class="s-field" cx="24" cy="24" r="18.2"/><circle class="s-goldline" cx="24" cy="24" r="15.4"/>`,
  // déjà vue : cachet d'encre
  stamp: '<circle class="s-stamp" cx="24" cy="24" r="19"/><circle class="s-stampline" cx="24" cy="24" r="15.6"/>',
  // vous êtes ici : sceau de cire rouille, anneau rouille sombre
  wax: `<path class="s-wax" d="${WAX}"/><circle class="s-waxline" cx="24" cy="24" r="12.6"/>`,
};

function sealVariant(kind, state) {
  if (state === 'current') return 'wax';
  if (state === 'visited') return 'stamp';
  if (kind === 'boss') return 'boss';
  if (kind === 'elite') return 'elite';
  return 'medal';
}

/** Sceau d'une salle (fond + charge gravée). size : côté en px. */
function sealHtml(kind, state, size = 48, cls = '') {
  const v = sealVariant(kind, state);
  return `<span class="oss-rt-seal is-${v}${cls ? ` ${cls}` : ''}" style="--seal:${size}px" aria-hidden="true">
    <svg class="oss-rt-seal-bg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${SEALS[v]}</svg>
    <span class="oss-rt-seal-ico">${art('nodeIcon', kind, { size: Math.round(size * 0.5) })}</span>
  </span>`;
}

/* ------------------------------------------------------------------ */
/* Chemins à l'encre                                                    */
/* ------------------------------------------------------------------ */

/** Courbe d'encre de (x1, y1) à (x2, y2), un peu tremblée selon la clé. */
function inkPath(cls, key, x1, y1, x2, y2) {
  const h = hash(key);
  const w1 = ((h % 17) - 8) * 1.4;
  const w2 = (((h >>> 5) % 17) - 8) * 1.4;
  const dy = y2 - y1;
  return `<path class="${cls}" d="M${r1(x1)} ${r1(y1)}C${r1(x1 + w1)} ${r1(y1 + dy * 0.48)} ${r1(x2 + w2)} ${r1(y2 - dy * 0.48)} ${r1(x2)} ${r1(y2)}" vector-effect="non-scaling-stroke"/>`;
}

function edges(run, rows, reachable, sel) {
  const byId = new Map(run.map.nodes.map((n) => [n.id, n]));
  const open = (id) => (id === sel ? ' is-open is-chosen' : ' is-open');
  const paths = [];
  for (const from of run.map.nodes) {
    for (const toId of from.next) {
      const to = byId.get(toId);
      if (!to) continue;
      let cls = 'oss-rt-edge';
      if (from.visited && to.visited) cls += ' is-walked';
      else if (from.id === run.currentNodeId && reachable.has(to.id)) cls += open(to.id);
      paths.push(inkPath(cls, `${from.id}>${to.id}`, (from.col + 0.5) * COL, (from.row + 0.5) * ROW, (to.col + 0.5) * COL, (to.row + 0.5) * ROW));
    }
  }
  // l'entrée du biome : tant qu'on n'est entré nulle part, un trait part du haut de la page vers chaque salle de la
  // première rangée (ce sont alors les salles atteignables)
  if (run.currentNodeId == null) {
    for (const n of run.map.nodes.filter((x) => x.row === 0)) {
      const cls = `oss-rt-edge${reachable.has(n.id) ? open(n.id) : ''}`;
      paths.push(inkPath(cls, `in>${n.id}`, 1.5 * COL, -8, (n.col + 0.5) * COL, 0.5 * ROW));
    }
  }
  return `<svg class="oss-rt-edges" viewBox="0 0 ${3 * COL} ${rows * ROW}" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-key="edges">${paths.join('')}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Salles                                                               */
/* ------------------------------------------------------------------ */

function nodeButton(ctx, node, state, sel) {
  const { core } = ctx;
  const foe = foeOf(node);
  const affix = affixOf(node);
  const label = nodeLabel(node.kind);
  const aria = `${label}${foe ? ` : ${foe.name}` : ''}${affix ? `, ${affix.name}` : ''}, ${STATE_TEXT[state]}`;
  const size = node.kind === 'boss' ? 60 : 48;
  return `<button type="button" class="oss-rt-node" data-act="oss-map-sel" data-id="${core.esc(node.id)}" data-kind="${core.esc(node.kind)}" data-state="${state}"
    data-key="n-${core.esc(node.id)}" aria-pressed="${sel ? 'true' : 'false'}"${state === 'current' ? ' aria-current="location"' : ''}
    aria-label="${core.esc(aria)}" style="grid-row:${node.row + 1};grid-column:${node.col + 1}">
    ${sealHtml(node.kind, state, size)}
    <span class="oss-rt-node-tag" aria-hidden="true">
      <span class="oss-rt-node-name">${core.esc(label)}</span>
      ${affix ? `<span class="oss-rt-node-affix">${core.esc(affix.name)}</span>` : ''}
    </span>
  </button>`;
}

/**
 * En-tête de la page : le décor du biome, et posée dans son centre libre la plaque (lettrine, nom, profondeur, règle) ;
 * le bas du décor se fond dans le crème du feuillet, où le chemin continue. Le toucher de la plaque ouvre la feuille
 * du biome.
 */
function head(ctx, biome) {
  const { core } = ctx;
  const tier = biome.tier ?? 1;
  const step = tier >= 4 ? 'Dernier biome' : `Profondeur ${tier} sur 4`;
  const name = String(biome.name ?? '');
  const pic = art('biomeArt', biome.id, { size: 'lg' });
  return `<header class="oss-rt-chart-head${pic ? ' has-pic' : ''}">
    ${pic ? `<span class="oss-rt-map-pic" aria-hidden="true">${pic}</span><span class="oss-rt-map-fade" aria-hidden="true"></span>` : ''}
    <button type="button" class="oss-rt-map-id" data-act="oss-map-biome" aria-label="${core.esc(`${name}, ${step} : la règle et les salles`)}">
      <span class="oss-rt-map-text" aria-hidden="true">
        <span class="oss-rt-lettrine">${core.esc(name.slice(0, 1))}</span>
        <span class="oss-rt-map-title">${core.esc(name.slice(1))}</span>
        <span class="oss-rt-map-step">${core.esc(step)}</span>
        <span class="oss-rt-map-rule">${core.esc(biome.rule ? `Règle : ${biome.rule.name}` : 'Pas de règle particulière')}</span>
      </span>
      <span class="oss-rt-map-more" aria-hidden="true">${core.ico('info')}</span>
    </button>
  </header>
  <div class="oss-rt-chart-rule" aria-hidden="true"><i></i>${lys('oss-rt-chart-lys')}<i></i></div>`;
}

/** Pied de la page : ce qui suit le gardien. */
function foot(ctx, biome) {
  const { core } = ctx;
  const last = (biome.tier ?? 1) >= 4;
  const text = last ? 'Le gardien vaincu, la descente est finie.' : 'Après le gardien, le Passeur : déposer vos cendres, choisir le biome suivant.';
  return `<p class="oss-rt-chart-end">${last ? '' : `<span class="oss-rt-chart-end-ico" aria-hidden="true">${art('nodeIcon', 'passeur', { size: 22 })}</span>`}<span>${core.esc(text)}</span></p>`;
}

/** Fiche de la salle choisie, en cartouche dans la barre du bas. */
function bar(ctx, node, state, reachableCount) {
  const { core } = ctx;
  if (!node) {
    const msg = reachableCount > 0 ? 'Touchez une salle cerclée de rouille pour la voir de près.' : 'Aucune salle accessible.';
    return `<p class="oss-rt-bar-note oss-rt-map-idle">${core.esc(msg)}</p>`;
  }
  const foe = foeOf(node);
  const affix = affixOf(node);
  const label = nodeLabel(node.kind);
  const lines = [];
  if (affix) lines.push(`<p class="oss-rt-room-affix"><b>${core.esc(affix.name)}</b> : ${kw(core, affix.desc)}</p>`);
  lines.push(`<p class="oss-rt-room-hint">${kw(core, nodeHint(node.kind))}</p>`);
  if (state !== 'reachable') lines.push(`<p class="oss-rt-room-state">${core.esc(STATE_TEXT[state][0].toUpperCase() + STATE_TEXT[state].slice(1))}.</p>`);
  // l'ennemi : son portrait peint sur le médaillon du rang de la salle (élite : ruban de l'affixe ; gardien : couronne
  // et nom en banderole) ; repli : son sceau
  const rank = node.kind === 'boss' ? 'boss' : node.kind === 'elite' ? 'elite' : 'normal';
  const pic = foe
    ? art('enemyPortrait', foe.id, { size: 60, rank, ribbon: rank === 'elite' ? (affix?.name ?? 'Élite') : false }) ||
      art('enemySigil', foe.id, { size: 48, elite: rank === 'elite', boss: rank === 'boss' })
    : sealHtml(node.kind, 'reachable', 48);
  const foeName = art('rankBanner', core.esc(foe?.name ?? ''), rank) || core.esc(foe?.name ?? '');
  const who = foe
    ? `<button type="button" class="oss-rt-room-foe" ${infoAttrs('enemy', foe.id)}>${foeName}${core.ico('info')}</button>`
    : '';
  return `<div class="oss-rt-room${foe ? ' has-foe' : ''}" data-kind="${core.esc(node.kind)}" data-key="room">
      ${frameHtml('panel', 'oss-rt-room-frame')}
      <span class="oss-rt-room-art" aria-hidden="true">${pic}</span>
      <div class="oss-rt-room-text">
        <h2 class="oss-rt-room-name">${core.esc(label)}</h2>
        ${who}
        ${lines.join('')}
      </div>
    </div>
    ${state === 'reachable' ? `<button type="button" class="btn btn-primary btn-lg" data-act="oss-map-enter" data-id="${core.esc(node.id)}">Entrer</button>` : ''}`;
}

export function render(ctx) {
  const { s, core } = ctx;
  const run = s.run;
  const biome = C.BIOMES[run.map.biome] ?? { id: run.map.biome, name: run.map.biome, tier: 1 };
  const ui = routeUi(s, 'map');
  const reachableList = R.reachableNodes(run);
  const reachable = new Set(reachableList.map((n) => n.id));
  const rows = Math.max(run.map.rows ?? 0, ...run.map.nodes.map((n) => n.row + 1));
  if (ui.sel && !run.map.nodes.some((n) => n.id === ui.sel)) ui.sel = null;
  if (!ui.sel && reachableList.length === 1) ui.sel = reachableList[0].id;

  const nodes = run.map.nodes.map((n) => nodeButton(ctx, n, stateOf(run, n, reachable), ui.sel === n.id)).join('');
  const selNode = ui.sel ? run.map.nodes.find((n) => n.id === ui.sel) : null;

  const body = `<section class="oss-rt-chart" data-key="chart" style="--oss-tint:${core.esc(tintOf(biome.id))}">
      ${frameHtml('panel', 'oss-rt-chart-frame')}
      ${head(ctx, biome)}
      <div class="oss-rt-shaft" style="--oss-rows:${rows}" role="group" aria-label="${core.esc(`Carte : ${biome.name}, de l’entrée au gardien`)}">
        ${edges(run, rows, reachable, ui.sel)}${nodes}
      </div>
      ${foot(ctx, biome)}
    </section>`;
  return routeScreen(ctx, 'map', body, bar(ctx, selNode, selNode ? stateOf(run, selNode, reachable) : null, reachableList.length));
}

/**
 * Dessine les cadres (page et cartouche) ; amène la rangée jouable à l'écran à l'arrivée sur la carte ; garde la
 * salle qu'on vient de choisir au-dessus de sa fiche (la barre du bas grandit avec elle).
 */
export function after(ctx) {
  const { s } = ctx;
  const root = document.querySelector('#app .oss-map');
  if (!root) return;
  drawFrames(root);
  const ui = routeUi(s, 'map');
  if (!ui.scrolled) {
    ui.scrolled = true;
    root.querySelector('.oss-rt-node[data-state="reachable"]')?.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  if (ui.sel && ui.shown !== ui.sel) {
    ui.shown = ui.sel;
    const seal = [...root.querySelectorAll('.oss-rt-node')].find((b) => b.dataset.id === ui.sel)?.querySelector('.oss-rt-seal');
    const barTop = root.querySelector('.oss-rt-bar')?.getBoundingClientRect().top;
    if (!seal || barTop == null) return;
    const over = seal.getBoundingClientRect().bottom + 16 - barTop;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (over > 0) root.scrollBy({ top: over, behavior: still ? 'auto' : 'smooth' });
  }
}

/** Feuille du biome : description, règle, malédiction permanente, et la légende des salles et des sceaux. */
function biomeSheet(core, run) {
  const b = C.BIOMES[run.map.biome];
  if (!b) return;
  const rule = b.rule;
  const curse = rule?.curse ? C.CURSES[rule.curse] : null;
  const kinds = [...new Set(run.map.nodes.map((n) => n.kind))];
  const order = Object.keys(NODE_INFO).filter((k) => kinds.includes(k));
  const row = (seal, name, text) => `<li class="oss-rt-legend-row">${seal}<span><b>${core.esc(name)}</b> <span class="muted">${text}</span></span></li>`;
  const legend = order.map((k) => row(sealHtml(k, 'reachable', 40, 'oss-rt-legend-seal'), nodeLabel(k), kw(core, nodeHint(k)))).join('');
  const marks =
    row(sealHtml('combat', 'current', 40, 'oss-rt-legend-seal'), 'Sceau de cire', 'La salle où vous êtes.') +
    row(sealHtml('combat', 'visited', 40, 'oss-rt-legend-seal'), 'Cachet d’encre', 'Une salle déjà traversée.');
  const final = (b.tier ?? 1) >= 4
    ? `<p class="sheet-text">${core.esc(`Dernier biome : ${run.map.rows - 1} rangées de salles, puis le gardien du Puits. Le vaincre termine la descente.`)}</p>`
    : '';
  core.openModal(`<div class="oss-rt-sheet-body" style="--oss-tint:${core.esc(tintOf(b.id))}">
    <span class="oss-rt-sheet-emblem" aria-hidden="true">${art('biomeEmblem', b.id, { size: 64 })}</span>
    <h2 class="sheet-title">${core.esc(b.name)}</h2>
    <p class="sheet-text">${kw(core, b.desc ?? '')}</p>
    ${final}
    ${rule
      ? `<section class="oss-rt-rule-box"><h3 class="oss-rt-rule-name">${core.esc(`Règle : ${rule.name}`)}</h3><p>${kw(core, rule.desc)}</p>
        ${curse ? `<p class="muted">Malédiction permanente : <b>${core.esc(curse.name)}</b>. ${kw(core, curse.desc)}</p>` : ''}</section>`
      : '<p class="sheet-text">Pas de règle particulière dans ce biome.</p>'}
    <h3 class="oss-rt-sec-title">Les salles</h3>
    <ul class="oss-rt-legend">${legend}${marks}</ul>
  </div>`, 'oss-sheet oss-route-sheet');
}

export const actions = {
  'oss-map-sel': (el, core) => {
    const ui = routeUi(st(), 'map');
    ui.sel = el.dataset.id;
    core.render();
  },
  'oss-map-enter': (el, core) => {
    const id = el.dataset.id;
    routeUi(st(), 'map').sel = null;
    session.act(core, R.enterNode, id);
  },
  'oss-map-biome': (_el, core) => biomeSheet(core, st().run),
};
