// L'Ossuaire, la carte du biome (phase 'map').
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-map-sel (choisir un nœud), oss-map-enter (entrer : enterNode),
//                             oss-map-biome (feuille du biome : règle, légende des salles)
// La fiole se boit depuis la HUD du kit (oss-info fiole → oss-fiole).
//
// La descente se lit de haut en bas : une rangée du moteur par bande, chaque bande un peu plus proche de la
// suie que la précédente (--oss-mix, calculé ici), le gardien tout en bas. Les arêtes sont un SVG sous la
// grille (3 colonnes × N rangées, viewBox en unités de grille). Chaque nœud est un bouton : le toucher le
// choisit et sa fiche s'affiche dans la barre du bas (nom, adversaire, affixe d'élite, ce que la salle offre)
// avec « Entrer » s'il est atteignable. Un seul atteignable : il est choisi d'office.
// État d'interface : s.ui.map = { key, sel, scrolled } (routeUi).
import * as session from './session.js';
import { infoAttrs, NODE_INFO } from './kit.js';
import { routeScreen, routeUi, art, tintOf } from './reward.js';
import { run as R, content as C } from '../../ossuaire/index.js';

/** Libellé et phrase d'un type de nœud (kit NODE_INFO, partagé avec la feuille d'info). */
const nodeLabel = (kind) => NODE_INFO[kind]?.label ?? kind;
const nodeHint = (kind) => NODE_INFO[kind]?.hint ?? '';

const STATE_TEXT = { current: 'vous êtes ici', reachable: 'accessible', visited: 'déjà visité', locked: 'hors de portée' };
/** Assombrissement de la dernière bande (le gardien), en % de suie mêlée au fond. */
const DEEPEST = 46;

const st = () => session.state();

function stateOf(run, node, reachable) {
  if (node.id === run.currentNodeId) return 'current';
  if (reachable.has(node.id)) return 'reachable';
  if (node.visited) return 'visited';
  return 'locked';
}

const affixOf = (node) => (node.affix ? C.AFFIXES[node.affix] ?? null : null);
const foeOf = (node) => (node.enemyId ? C.ENEMIES[node.enemyId] ?? null : null);

/** Arêtes : SVG en unités de grille (colonne + 0,5, rangée + 0,5). */
function edges(run, rows, reachable) {
  const byId = new Map(run.map.nodes.map((n) => [n.id, n]));
  const lines = [];
  for (const from of run.map.nodes) {
    for (const toId of from.next) {
      const to = byId.get(toId);
      if (!to) continue;
      let cls = 'oss-rt-edge';
      if (from.visited && to.visited) cls += ' is-walked';
      else if (from.id === run.currentNodeId && reachable.has(to.id)) cls += ' is-open';
      lines.push(`<line class="${cls}" x1="${from.col + 0.5}" y1="${from.row + 0.5}" x2="${to.col + 0.5}" y2="${to.row + 0.5}" vector-effect="non-scaling-stroke"/>`);
    }
  }
  return `<svg class="oss-rt-edges" viewBox="0 0 3 ${rows}" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-key="edges">${lines.join('')}</svg>`;
}

function nodeButton(ctx, run, node, state, sel) {
  const { core } = ctx;
  const foe = foeOf(node);
  const affix = affixOf(node);
  const label = nodeLabel(node.kind);
  const aria = `${label}${foe ? ` : ${foe.name}` : ''}${affix ? `, ${affix.name}` : ''}, ${STATE_TEXT[state]}`;
  return `<button type="button" class="oss-rt-node" data-act="oss-map-sel" data-id="${core.esc(node.id)}" data-kind="${core.esc(node.kind)}" data-state="${state}"
    data-key="n-${core.esc(node.id)}" aria-pressed="${sel ? 'true' : 'false'}"${state === 'current' ? ' aria-current="location"' : ''}
    aria-label="${core.esc(aria)}" style="grid-row:${node.row + 1};grid-column:${node.col + 1}">
    <span class="oss-rt-node-ico" aria-hidden="true">${art('nodeIcon', node.kind, { size: 26 })}</span>
    <span class="oss-rt-node-name" aria-hidden="true">${core.esc(label)}</span>
    ${affix ? `<span class="oss-rt-node-affix" aria-hidden="true">${core.esc(affix.name)}</span>` : ''}
  </button>`;
}

function head(ctx, run, biome) {
  const { core } = ctx;
  const tier = biome.tier ?? 1;
  const step = tier >= 4 ? 'Dernier biome' : `Profondeur ${tier} sur 4`;
  return `<header class="oss-rt-map-head" style="--oss-tint:${core.esc(tintOf(biome.id))}">
    <button type="button" class="oss-rt-map-id" data-act="oss-map-biome" aria-label="${core.esc(`${biome.name} : la règle et les salles`)}">
      <span class="oss-rt-map-emblem" aria-hidden="true">${art('biomeEmblem', biome.id, { size: 52 })}</span>
      <span class="oss-rt-map-names">
        <span class="oss-rt-map-step">${core.esc(step)}</span>
        <span class="oss-rt-map-title">${core.esc(biome.name)}</span>
        <span class="oss-rt-map-rule">${core.esc(biome.rule ? `Règle : ${biome.rule.name}` : 'Pas de règle particulière')}</span>
      </span>
      <span class="oss-rt-map-more" aria-hidden="true">${core.ico('info')}</span>
    </button>
  </header>`;
}

/** Fiche du nœud choisi, dans la barre du bas. */
function bar(ctx, run, node, state, reachableCount) {
  const { core } = ctx;
  if (!node) {
    const msg = reachableCount > 0 ? 'Touchez une salle éclairée pour la voir de près.' : 'Aucune salle accessible.';
    return `<p class="oss-rt-bar-note oss-rt-map-idle">${core.esc(msg)}</p>`;
  }
  const foe = foeOf(node);
  const affix = affixOf(node);
  const label = nodeLabel(node.kind);
  const lines = [];
  if (affix) lines.push(`<span class="oss-rt-pick-affix"><b>${core.esc(affix.name)}</b> ${core.esc(affix.desc)}</span>`);
  if (!foe || node.kind === 'boss') lines.push(`<span class="oss-rt-pick-hint">${core.esc(nodeHint(node.kind))}</span>`);
  if (state !== 'reachable') lines.push(`<span class="oss-rt-pick-state">${core.esc(STATE_TEXT[state][0].toUpperCase() + STATE_TEXT[state].slice(1))}.</span>`);
  const pic = foe ? art('enemySigil', foe.id, { size: 44, elite: node.kind === 'elite', boss: node.kind === 'boss' }) : art('nodeIcon', node.kind, { size: 32 });
  const who = foe
    ? `<button type="button" class="oss-rt-pick-foe" ${infoAttrs('enemy', foe.id)}>${core.esc(foe.name)}${core.ico('info')}</button>`
    : '';
  return `<div class="oss-rt-pick" data-kind="${core.esc(node.kind)}" data-key="pick">
      <span class="oss-rt-pick-art" aria-hidden="true">${pic}</span>
      <div class="oss-rt-pick-text">
        <span class="oss-rt-pick-name">${core.esc(label)}</span>
        ${who}
        ${lines.join('')}
      </div>
    </div>
    ${state === 'reachable' ? `<button type="button" class="btn btn-primary btn-lg" data-act="oss-map-enter" data-id="${core.esc(node.id)}">Entrer</button>` : ''}`;
}

export function render(ctx) {
  const { s } = ctx;
  const run = s.run;
  const biome = C.BIOMES[run.map.biome] ?? { id: run.map.biome, name: run.map.biome, tier: 1 };
  const ui = routeUi(s, 'map');
  const reachableList = R.reachableNodes(run);
  const reachable = new Set(reachableList.map((n) => n.id));
  const rows = Math.max(run.map.rows ?? 0, ...run.map.nodes.map((n) => n.row + 1));
  if (ui.sel && !run.map.nodes.some((n) => n.id === ui.sel)) ui.sel = null;
  if (!ui.sel && reachableList.length === 1) ui.sel = reachableList[0].id;

  const bands = Array.from({ length: rows }, (_, r) => {
    const mix = rows > 1 ? Math.round((r / (rows - 1)) * DEEPEST) : 0;
    return `<div class="oss-rt-band${r === rows - 1 ? ' is-boss' : ''}" style="grid-row:${r + 1};--oss-mix:${mix}%" data-key="b-${r}" aria-hidden="true"></div>`;
  }).join('');
  const nodes = run.map.nodes.map((n) => nodeButton(ctx, run, n, stateOf(run, n, reachable), ui.sel === n.id)).join('');
  const selNode = ui.sel ? run.map.nodes.find((n) => n.id === ui.sel) : null;

  const body = `${head(ctx, run, biome)}
    <div class="oss-rt-shaft" style="--oss-rows:${rows};--oss-tint:${ctx.core.esc(tintOf(biome.id))}" role="group" aria-label="${ctx.core.esc(`Carte : ${biome.name}, de l’entrée au gardien`)}">
      ${bands}${edges(run, rows, reachable)}${nodes}
    </div>`;
  return routeScreen(ctx, 'map', body, bar(ctx, run, selNode, selNode ? stateOf(run, selNode, reachable) : null, reachableList.length));
}

/** Amène la rangée jouable à l'écran quand on arrive sur la carte ou qu'on change de nœud. */
export function after(ctx) {
  const { s } = ctx;
  const ui = routeUi(s, 'map');
  if (ui.scrolled) return;
  ui.scrolled = true;
  const target = document.querySelector('.oss-map .oss-rt-node[data-state="reachable"]');
  target?.scrollIntoView({ block: 'center', inline: 'nearest' });
}

/** Feuille du biome : description, règle, malédiction permanente, et la légende des salles. */
function biomeSheet(core, run) {
  const b = C.BIOMES[run.map.biome];
  if (!b) return;
  const rule = b.rule;
  const curse = rule?.curse ? C.CURSES[rule.curse] : null;
  const kinds = [...new Set(run.map.nodes.map((n) => n.kind))];
  const order = Object.keys(NODE_INFO).filter((k) => kinds.includes(k));
  const legend = order
    .map((k) => `<li class="oss-rt-legend-row"><span class="oss-rt-legend-ico" aria-hidden="true">${art('nodeIcon', k, { size: 24 })}</span>
      <span><b>${core.esc(nodeLabel(k))}</b> <span class="muted">${core.esc(nodeHint(k))}</span></span></li>`)
    .join('');
  const final = (b.tier ?? 1) >= 4
    ? `<p class="sheet-text">${core.esc(`Dernier biome : ${run.map.rows - 1} rangées de salles, puis le gardien du Puits. Le vaincre termine la descente.`)}</p>`
    : '';
  core.openModal(`<div class="oss-rt-sheet-body" style="--oss-tint:${core.esc(tintOf(b.id))}">
    <span class="oss-rt-sheet-emblem" aria-hidden="true">${art('biomeEmblem', b.id, { size: 64 })}</span>
    <h2 class="sheet-title">${core.esc(b.name)}</h2>
    <p class="sheet-text">${core.esc(b.desc ?? '')}</p>
    ${final}
    ${rule
      ? `<section class="oss-rt-rule-box"><h3 class="oss-rt-rule-name">${core.esc(`Règle : ${rule.name}`)}</h3><p>${core.esc(rule.desc)}</p>
        ${curse ? `<p class="muted">${core.esc(`Malédiction permanente : ${curse.name}. ${curse.desc}`)}</p>` : ''}</section>`
      : '<p class="sheet-text">Pas de règle particulière dans ce biome.</p>'}
    <h3 class="oss-rt-sec-title">Les salles</h3>
    <ul class="oss-rt-legend">${legend}</ul>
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
