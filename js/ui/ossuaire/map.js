// L'Ossuaire, la carte du biome (phase 'map') : la descente, vécue dans le décor.
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-map-sel (choisir une salle ouverte, ou lire ce qu'est une salle plus loin),
//                             oss-map-enter (entrer : enterNode), oss-map-biome (feuille du biome : règle, légende)
// La fiole se boit depuis la barre du haut (oss-info fiole → oss-fiole).
//
// L'écran, du fond vers l'avant : le décor peint du biome, fixe, qui glisse plus lentement que le chemin ; le puits
// (./map-geo.js : 320 px de large, centré) où un escalier de pierre descend de salle en salle jusqu'au gardien, debout
// tout au fond ; la barre du haut, avec le nom du biome et sa règle (toucher : la feuille du biome) ; en bas, les
// salles ouvertes en portes côte à côte, puis « Entrer ».
// Aucune étiquette sur le chemin : un médaillon n'est jamais recouvert. Le genre d'une salle se lit à son signe ; la
// toucher le dit en une ligne, au-dessus des portes, sans perdre la porte choisie.
// Escalier : marches estompées à venir ; filet d'os vers les portes ouvertes ; plein rouille une fois descendu ;
// filet d'or vers la porte choisie. Une seule porte ouverte : elle est choisie d'office.
//
// Mouvement (Web Animations : transform, opacity, clip-path, stroke-dashoffset ; ./passage.js) :
//   première arrivée   le texte de l'écran d'entrée s'efface, son décor reste ; le gardien rejoint son médaillon au
//                      fond, la vue remonte à l'entrée, les herses se lèvent (1,4 s au plus)
//   retour d'une salle le sceau de cire tombe, la vue descend, les chemins se tracent, les herses se lèvent
//   Entrer             la salle est ouverte et sauvegardée tout de suite, dessous ; au-dessus, l'ancienne carte joue le
//                      dé qui descend l'escalier, la vue qui le suit, puis l'iris depuis le médaillon (1,1 s au plus)
// Tout s'abrège d'un toucher ; mouvement réduit : un fondu. Pendant le défilement, seul le décor bouge (transform).
// État d'interface : s.ui.map = { key, sel, far, arrived, traced } (routeUi).
import * as session from './session.js';
import { infoAttrs, NODE_INFO, hpBar, cendreIcon, ossDie } from './kit.js';
import { routeUi, art, tintOf } from './reward.js';
import { kwText } from './glossary.js';
import { layout, edgeTo, along, camera, centre, irisFrames, SHAFT } from './map-geo.js';
import * as passage from './passage.js';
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

const st = () => session.state();
const nodeLabel = (kind) => NODE_INFO[kind]?.label ?? kind;
const affixOf = (node) => (node.affix ? C.AFFIXES[node.affix] ?? null : null);
const foeOf = (node) => (node.enemyId ? C.ENEMIES[node.enemyId] ?? null : null);

/** Ce qu'on y gagne, ou ce qu'on y fait : une ligne par genre de salle (portes, ligne d'une salle lointaine, légende). */
export const STAKE = {
  combat: 'Or et butin',
  elite: 'Butin et parchemin',
  boss: 'Relique, parchemin, cendres, soin',
  shop: 'Reliques, dés et runes à vendre',
  forge: 'Une face ou un trait à graver',
  event: 'Un choix et ses conséquences',
  treasure: 'Une relique gratuite',
  cursed: 'Une relique contre une malédiction',
  sanctuary: 'Soin, purification ou fiole',
  gamble: 'De l’or à miser aux dés',
};
const stakeOf = (run, node) => (node.kind === 'boss' && R.isFinalBiome(run) ? 'Le vaincre finit la descente' : STAKE[node.kind] ?? '');

const STATE_TEXT = { here: 'vous êtes ici', open: 'accessible', next: 'plus loin', done: 'déjà visité', shut: 'hors de votre chemin' };
/** États lus par les contrôles (tools/check) et les lecteurs d'écran, au vocabulaire du moteur. */
const DATA_STATE = { here: 'current', open: 'reachable', next: 'ahead', done: 'visited', shut: 'shut' };

/* ------------------------------------------------------------------ */
/* Médaillons : SVG 100 × 100, couleurs par classes (css/ossuaire-map.css) */
/* ------------------------------------------------------------------ */

const n1 = (n) => Math.round(n * 10) / 10;
/** Bord festonné : n lobes entre rIn (creux) et rOut (bosse), centre 50. */
function festoon(n, rIn, rOut) {
  let d = '';
  for (let k = 0; k < n; k++) {
    const p = (a, r) => `${n1(50 + r * Math.cos(a))} ${n1(50 + r * Math.sin(a))}`;
    const a0 = (k / n) * 2 * Math.PI - Math.PI / 2;
    d += `${k ? '' : `M${p(a0, rIn)}`}Q${p(a0 + Math.PI / n, rOut)} ${p(a0 + (2 * Math.PI) / n, rIn)}`;
  }
  return `${d}Z`;
}
const WAX = festoon(11, 40, 58);
const GOLD = festoon(18, 44, 53);

const SEAL = {
  room: '<circle class="s-rim" cx="50" cy="50" r="50"/><circle class="s-face" cx="50" cy="50" r="44"/><circle class="s-line" cx="50" cy="50" r="36.5"/>',
  elite: '<circle class="s-rim" cx="50" cy="50" r="50"/><circle class="s-band" cx="50" cy="50" r="44"/><circle class="s-rim" cx="50" cy="50" r="35"/><circle class="s-face" cx="50" cy="50" r="32"/>',
  boss: `<path class="s-gold" d="${GOLD}"/><circle class="s-rim" cx="50" cy="50" r="41"/><circle class="s-face" cx="50" cy="50" r="38"/>`,
};
const wax = `<path class="s-wax" d="${WAX}"/><circle class="s-waxline" cx="50" cy="50" r="32"/>`;

/** Médaillon d'une salle. state : here | open | next | done | shut ; size : côté en px. */
function sealHtml(kind, state, size, inner = '') {
  const shape = kind === 'boss' ? 'boss' : kind === 'elite' ? 'elite' : 'room';
  const waxed = state === 'here' || state === 'done';
  return `<span class="oss-mp-seal is-${shape}${waxed ? ' is-wax' : ''}" data-state="${state}" style="--s:${size}px" aria-hidden="true">
    <svg class="oss-mp-seal-bg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${waxed && shape !== 'boss' ? wax : SEAL[shape]}</svg>
    ${inner || `<span class="oss-mp-seal-ico">${art('nodeIcon', kind, { size: Math.round(size * (shape === 'elite' ? 0.46 : 0.54)) })}</span>`}
  </span>`;
}

/* ------------------------------------------------------------------ */
/* Le puits : escalier et salles                                        */
/* ------------------------------------------------------------------ */

function stairsSvg(L, sel) {
  const p = (cls, e) => `<path class="${cls}" d="${e.d}" data-e="${e.id}"/>`;
  // trois passes, pour que deux volées qui partent de la même salle se fondent : l'encre, les marches, le filet
  const order = { shut: 0, next: 1, open: 2, walked: 3 };
  const list = [...L.edges].sort((a, b) => order[a.state] - order[b.state]);
  const chosen = sel ? edgeTo(L, sel) : null;
  return `<svg class="oss-mp-stairs" viewBox="0 0 ${L.w} ${L.h}" width="${L.w}" height="${L.h}" aria-hidden="true" focusable="false" data-key="stairs">
    <g>${list.map((e) => p(`st-ink is-${e.state}`, e)).join('')}</g>
    <g>${list.map((e) => p(`st-step is-${e.state}`, e)).join('')}</g>
    <g>${list.filter((e) => e.state === 'open' || e.state === 'walked').map((e) => `<path class="st-core is-${e.state}" d="${e.d}" pathLength="1" data-e="${e.id}"/>`).join('')}</g>
    <path class="st-core is-chosen" d="${chosen?.d ?? 'M0 0'}" pathLength="1" data-key="trace"${chosen ? '' : ' visibility="hidden"'}/>
  </svg>`;
}

function roomButton(ctx, run, n, ui) {
  const { core } = ctx;
  const { node, state } = n;
  const foe = foeOf(node);
  const affix = affixOf(node);
  const aria = `${nodeLabel(node.kind)}${foe ? ` : ${foe.name}` : ''}${affix ? `, ${affix.name}` : ''}, ${STATE_TEXT[state]}`;
  const sel = ui.sel === n.id;
  // le gardien : son portrait peint dans le médaillon d'or ; repli d'art.js : son sceau
  const inner = node.kind === 'boss' && foe ? `<span class="oss-mp-boss">${art('enemyPortrait', foe.id, { sticker: true, size: Math.round(n.r * 1.62), lazy: false })}</span>` : '';
  return `<button type="button" class="oss-mp-room" data-act="oss-map-sel" data-id="${core.esc(n.id)}" data-kind="${core.esc(node.kind)}" data-state="${DATA_STATE[state]}"
    data-key="n-${core.esc(n.id)}" aria-pressed="${sel}"${state === 'here' ? ' aria-current="location"' : ''}${ui.far === n.id ? ' data-far="1"' : ''} aria-label="${core.esc(aria)}"
    style="left:${n.x}px;top:${n.y}px;--box:${n.box}px;--ring:${2 * n.ring}px">
    ${sealHtml(node.kind, state, 2 * n.r, inner)}
  </button>`;
}

function shaft(ctx, run, biome, L, ui) {
  const { core } = ctx;
  const boss = L.nodes.find((n) => n.node.kind === 'boss');
  const foe = boss && foeOf(boss.node);
  const last = R.isFinalBiome(run);
  const tail = boss
    ? `<div class="oss-mp-end" style="top:${boss.y + boss.ring + 12}px">
        ${foe ? `<b class="oss-mp-end-name">${art('rankBanner', core.esc(foe.name), 'boss') || core.esc(foe.name)}</b>` : ''}
        <span class="oss-mp-end-next">${last ? 'Le fond du Puits' : 'Derrière lui, le Passeur'}</span>
      </div>`
    : '';
  return `<div class="oss-mp-world" data-key="world" style="width:${SHAFT}px;height:${L.h}px" role="group" aria-label="${core.esc(`Carte : ${biome.name}, de l’entrée au gardien`)}">
    ${stairsSvg(L, ui.sel)}
    <span class="oss-mp-in" style="left:${L.entry.x}px;top:${L.entry.y}px" aria-hidden="true"></span>
    ${L.nodes.map((n) => roomButton(ctx, run, n, ui)).join('')}
    ${tail}
    <span class="oss-mp-die" data-key="die" style="left:${L.here.x}px;top:${L.here.y}px" aria-hidden="true">${ossDie({ defId: 'os', value: 5 }, { size: 'sm' })}</span>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Barre du haut                                                        */
/* ------------------------------------------------------------------ */

function head(ctx, run, biome) {
  const { core } = ctx;
  const f = run.fioles;
  const blocked = R.fiolesBlocked(run);
  const rule = biome.rule ? `Règle : ${biome.rule.name}` : 'Aucune règle ici';
  const curses = (run.runCurses ?? []).filter((c) => c.combatsLeft > 0).length;
  return `<header class="oss-mp-head" data-key="head">
    <div class="oss-mp-top">
      <button class="icon-btn oss-hud-menu" type="button" data-act="oss-menu" aria-label="Menu">${core.ico('menu')}</button>
      <button class="oss-mp-where" type="button" data-act="oss-map-biome" aria-label="${core.esc(`${biome.name}. ${rule}. Voir la règle et les salles`)}">
        <span class="oss-mp-name">${core.esc(biome.name)}</span>
        <span class="oss-mp-rule">${core.esc(rule)}${core.ico('info')}</span>
      </button>
      <button class="icon-btn oss-hud-bag" type="button" data-act="oss-bag" aria-label="Ouvrir le sac">${core.ico('purse')}</button>
    </div>
    <div class="oss-hud-stats">
      <span class="oss-hud-hp" role="img" aria-label="${run.hp} PV sur ${run.maxHp}">${hpBar(run.hp, run.maxHp)}<span class="num oss-hud-hpn"><b>${run.hp}</b>/${run.maxHp}</span></span>
      <span class="oss-stat oss-hud-gold" aria-label="${core.fmt(run.gold)} or">${core.ico('coin')}<span class="num">${core.fmt(run.gold)}</span></span>
      <button class="oss-stat oss-hud-fiole${blocked ? ' is-blocked' : ''}" type="button" ${infoAttrs('fiole', 'fiole')} aria-label="Fioles : ${f.charges} sur ${f.max}${blocked ? ', inutilisables' : ''}">${core.ico('potion')}<span class="num">${f.charges}/${f.max}</span></button>
      <button class="oss-stat oss-hud-cendres" type="button" ${infoAttrs('cendres', 'cendres')} aria-label="${core.esc(`${core.plural(run.cendres, 'cendre')} sur vous`)}">${cendreIcon()}<span class="num">${core.fmt(run.cendres)}</span></button>
      ${curses ? `<button class="oss-stat oss-hud-curse" type="button" data-act="oss-bag" aria-label="${core.esc(core.plural(curses, 'malédiction'))}">${core.ico('skull')}<span class="num">${curses}</span></button>` : ''}
    </div>
  </header>`;
}

/* ------------------------------------------------------------------ */
/* Les portes                                                           */
/* ------------------------------------------------------------------ */

/** Ce qu'on voit dans l'embrasure : l'adversaire, l'hôte du lieu ou le lieu ; sinon le signe gravé, en grand. */
function doorPic(node, foe) {
  const figure = (html) => (html ? `<span class="oss-mp-fig">${html}</span>` : '');
  const o = { sticker: true, size: 96, lazy: false };
  if (foe) return figure(art('enemyPortrait', foe.id, o));
  switch (node.kind) {
    case 'shop': return art('sceneArt', 'event-colporteur', { lazy: false, pos: '24% 40%' });
    case 'forge': return figure(art('heritagePortrait', 'forgeron', o));
    case 'gamble': return figure(art('enemyPortrait', 'tenancier', o));
    case 'sanctuary': return art('sceneArt', 'sanctuaire', { lazy: false });
    default: return `<span class="oss-mp-sign">${art('nodeIcon', node.kind, { size: 48 })}</span>`;
  }
}

function door(ctx, run, node, sel) {
  const { core } = ctx;
  const foe = foeOf(node);
  const affix = affixOf(node);
  const kind = nodeLabel(node.kind);
  const stake = stakeOf(run, node);
  const name = foe?.name ?? kind;
  const rank = foe ? `${kind}${affix ? `, ${affix.name}` : ''}` : '';
  return `<button type="button" class="oss-mp-door" data-act="oss-map-sel" data-id="${core.esc(node.id)}" data-kind="${core.esc(node.kind)}" data-key="d-${core.esc(node.id)}"
    aria-pressed="${sel}" aria-label="${core.esc(`${rank ? `${rank} : ` : ''}${name}. ${stake}`)}">
    <span class="oss-mp-arch" aria-hidden="true">
      <span class="oss-mp-arch-in">
        ${doorPic(node, foe)}
        <span class="oss-mp-lit"></span>
        <span class="oss-mp-herse"></span>
      </span>
      <span class="oss-mp-key">${art('nodeIcon', node.kind, { size: 18 })}</span>
    </span>
    <span class="oss-mp-door-txt" aria-hidden="true">
      <b class="oss-mp-door-name">${core.esc(name)}</b>
      ${rank ? `<span class="oss-mp-door-kind">${core.esc(rank)}</span>` : ''}
      <span class="oss-mp-door-stake">${core.esc(stake)}</span>
    </span>
  </button>`;
}

/** La ligne au-dessus des portes : la salle lointaine qu'on vient de toucher, sinon la porte choisie. */
function line(ctx, run, L, ui, open) {
  const { core } = ctx;
  const far = ui.far ? L.nodes.find((n) => n.id === ui.far) : null;
  if (far) {
    const foe = foeOf(far.node);
    const affix = affixOf(far.node);
    const who = `${nodeLabel(far.node.kind)}${affix ? `, ${affix.name}` : ''}`;
    const text = far.state === 'next' ? (foe ? foe.name : stakeOf(run, far.node)) : STATE_TEXT[far.state];
    return `<b>${core.esc(who)}</b> : ${core.esc(text)}.`;
  }
  const sel = open.find((n) => n.id === ui.sel);
  if (!sel) return open.length ? 'Choisissez une porte.' : 'Aucune salle accessible.';
  const affix = affixOf(sel);
  if (affix) return `<b>${core.esc(affix.name)}</b> : ${kw(core, affix.desc)}`;
  return `Salle ${sel.row + 1} sur ${Math.max(run.map.rows ?? 0, sel.row + 1)}.`;
}

function foot(ctx, run, L, ui, open) {
  const { core } = ctx;
  const sel = open.find((n) => n.id === ui.sel) ?? null;
  const foe = sel && foeOf(sel);
  const info = sel ? infoAttrs(foe ? 'enemy' : 'node', foe ? foe.id : sel.id) : '';
  return `<div class="action-bar oss-foot oss-mp-foot" data-key="foot">
    <p class="oss-mp-line" aria-live="polite">${line(ctx, run, L, ui, open)}</p>
    <div class="oss-mp-doors" data-n="${open.length}" role="group" aria-label="Salles accessibles">${open.map((n) => door(ctx, run, n, n.id === ui.sel)).join('')}</div>
    <div class="oss-mp-go">
      <button type="button" class="btn btn-secondary oss-mp-info" ${info || 'disabled'} aria-label="${core.esc(sel ? `La fiche : ${foe?.name ?? nodeLabel(sel.kind)}` : 'La fiche de la salle')}">${core.ico('info')}</button>
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-map-enter" data-id="${core.esc(sel?.id ?? '')}"${sel ? '' : ' disabled'}>Entrer</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Écran                                                                */
/* ------------------------------------------------------------------ */

/** Marges du puits, mesurées par fit() et redites par render() : sans elles, un rendu les perdrait un instant et la vue,
 *  près du fond, remonterait toute seule. */
let margins = '';

const biomeOf = (run) => C.BIOMES[run.map.biome] ?? { id: run.map.biome, name: run.map.biome, tier: 1 };

export function render(ctx) {
  const { s, core } = ctx;
  const run = s.run;
  const biome = biomeOf(run);
  const ui = routeUi(s, 'map');
  const L = layout(run);
  // les portes suivent l'ordre des médaillons, de gauche à droite
  const open = L.nodes.filter((n) => n.state === 'open').sort((a, b) => a.x - b.x).map((n) => n.node);
  if (ui.sel && !open.some((n) => n.id === ui.sel)) ui.sel = null;
  if (ui.far && !L.nodes.some((n) => n.id === ui.far)) ui.far = null;
  if (!ui.sel && open.length === 1) ui.sel = open[0].id;
  return `<main class="screen oss oss-map" data-oss-screen="map" data-biome="${core.esc(biome.id)}" data-key="oss-map-${run.biomeIndex}-${core.esc(biome.id)}" style="--oss-tint:${core.esc(tintOf(biome.id))}">
    <span class="oss-mp-bg" aria-hidden="true" data-key="bg">${art('biomeArt', biome.id, { size: 'lg', lazy: false })}</span>
    <span class="oss-mp-veil" aria-hidden="true" data-key="veil"></span>
    <div class="oss-mp-scroll" data-scroll data-key="scroll"${margins ? ` style="${margins}"` : ''}>
      <div class="oss-mp-well" data-key="well"><span class="oss-mp-deep" aria-hidden="true"></span>${shaft(ctx, run, biome, L, ui)}</div>
    </div>
    ${head(ctx, run, biome)}
    ${foot(ctx, run, L, ui, open)}
  </main>`;
}

const partsOf = (root) => ({
  root,
  bg: root.querySelector('.oss-mp-bg'),
  veil: root.querySelector('.oss-mp-veil'),
  scroll: root.querySelector('.oss-mp-scroll'),
  deep: root.querySelector('.oss-mp-deep'),
  world: root.querySelector('.oss-mp-world'),
  head: root.querySelector('.oss-mp-head'),
  foot: root.querySelector('.oss-mp-foot'),
  die: root.querySelector('.oss-mp-die'),
});
const roomEl = (root, id) => [...root.querySelectorAll('.oss-mp-room')].find((b) => b.dataset.id === id) ?? null;

/* le décor glisse d'environ un huitième du chemin, et reste plus grand que l'écran */
const BG_SHIFT = 5.5; // % de la hauteur, de part et d'autre
const BG_ZOOM = 1.13;
const bgAt = (p) => `translate3d(0, ${((0.5 - p) * 2 * BG_SHIFT).toFixed(3)}%, 0) scale(${BG_ZOOM})`;

function drift(p) {
  const max = p.scroll.scrollHeight - p.scroll.clientHeight;
  p.bg.style.transform = bgAt(max > 0 ? Math.min(1, Math.max(0, p.scroll.scrollTop / max)) : 0);
}

/** Le puits commence sous la barre du haut et finit au-dessus des portes : leurs hauteurs vont en marges. */
function fit(p) {
  const side = getComputedStyle(p.root).getPropertyValue('--mp-side').trim() === '1'; // téléphone couché : portes à droite
  const top = p.head.offsetHeight;
  const bot = side ? 0 : p.foot.offsetHeight;
  p.scroll.style.setProperty('--mp-top', `${top}px`);
  p.scroll.style.setProperty('--mp-bot', `${bot}px`);
  margins = `--mp-top: ${top}px; --mp-bot: ${bot}px;`;
  return { top, bot, view: Math.max(80, p.root.clientHeight - top - bot) };
}

const heard = new WeakSet();
const placed = new WeakMap(); // zone qui défile → largeur pour laquelle sa vue a été cadrée
let watch = null;
let watched = null;
/** Cadre la vue sur la salle courante et ses portes. */
function place(p, L, view) {
  p.scroll.scrollTop = camera(L, view);
  placed.set(p.scroll, p.root.clientWidth);
}
function listen(p) {
  if (!heard.has(p.scroll)) {
    heard.add(p.scroll);
    p.scroll.addEventListener('scroll', () => p.bg.isConnected && drift(p), { passive: true });
  }
  if (watched === p.foot || typeof ResizeObserver === 'undefined') return;
  watch?.disconnect();
  watched = p.foot;
  watch = new ResizeObserver(() => {
    if (!p.foot.isConnected || p.root.closest('.oss-passage')) {
      // carte quittée : rien ne la retient
      watch.disconnect();
      watched = null;
      return;
    }
    const { view } = fit(p);
    const run = session.state().run;
    // téléphone tourné : la fenêtre change de forme, la vue se recadre
    if (run?.map && placed.get(p.scroll) !== p.root.clientWidth) place(p, layout(run), view);
    drift(p);
  });
  watch.observe(p.foot);
  watch.observe(p.root);
}

export function after(ctx) {
  const root = document.querySelector('#app .oss-map');
  if (!root) return;
  const run = ctx.s.run;
  const ui = routeUi(ctx.s, 'map');
  const p = partsOf(root);
  const L = layout(run);
  const { view } = fit(p);
  listen(p);
  if (!ui.arrived) {
    ui.arrived = true;
    ui.traced = ui.sel;
    place(p, L, view);
    const rest = camera(L, view);
    drift(p);
    const from = passage.take('descent');
    if (passage.reduced() || !passage.canMove()) from?.g.end();
    else if (from) descend(p, L, view, rest, from);
    else arrive(p, L, view, rest);
    return;
  }
  // retour de l'accueil : même salle, mais une page neuve, à recadrer (rien à rejouer)
  if (!placed.has(p.scroll)) place(p, L, view);
  drift(p);
  if (ui.sel === ui.traced) return;
  ui.traced = ui.sel;
  if (!ui.sel) return;
  const n = L.nodes.find((x) => x.id === ui.sel);
  const y = n.y - p.scroll.scrollTop;
  const still = passage.reduced();
  if (y - n.ring < 0 || y + n.ring > view) p.scroll.scrollTo({ top: camera(L, view), behavior: still ? 'auto' : 'smooth' });
  if (!still && passage.canMove()) {
    root.querySelector('.st-core.is-chosen')?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320, easing: OUT });
  }
}

/* ------------------------------------------------------------------ */
/* Mouvement                                                            */
/* ------------------------------------------------------------------ */

const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const SOFT = 'cubic-bezier(0.45, 0, 0.25, 1)';
const glide = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

/** Les portes : chacune monte à sa place, puis sa herse se lève. */
function doorsRise(p, at, step) {
  return [...p.foot.querySelectorAll('.oss-mp-door')].flatMap((d, i) => [
    d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { delay: at + i * step, duration: 220, easing: OUT, fill: 'backwards' }),
    d.querySelector('.oss-mp-herse')?.animate([{ transform: 'none' }, { transform: 'none', offset: 0.2 }, { transform: 'translateY(-102%)' }], { delay: at + i * step, duration: 400, easing: SOFT, fill: 'backwards' }),
  ]);
}

/** Les salles ouvertes s'éclairent : leur médaillon grandit, leur escalier se trace. */
function roomsLight(p, L, at, step) {
  const open = L.nodes.filter((n) => n.state === 'open').sort((a, b) => a.x - b.x);
  return open.flatMap((n, i) => {
    const o = { delay: at + i * step, fill: 'backwards' };
    const e = edgeTo(L, n.id);
    const draw = [...p.root.querySelectorAll('.st-core')].filter((c) => c.dataset.e === e?.id || (c.classList.contains('is-chosen') && open.length === 1));
    return [
      ...draw.map((c) => c.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ...o, duration: 380, easing: SOFT })),
      roomEl(p.root, n.id)?.querySelector('.oss-mp-seal')?.animate([{ transform: 'scale(0.68)' }, { transform: 'none' }], { ...o, delay: o.delay + 200, duration: 300, easing: OUT }),
    ];
  });
}

/** Retour d'une salle (ou reprise) : le sceau tombe, la vue descend, les chemins puis les portes s'ouvrent. 1 s. */
function arrive(p, L, view, rest) {
  const shift = rest - centre(L, view, L.here.y);
  const max = Math.max(1, L.h - view);
  const seal = roomEl(p.root, L.here.id)?.querySelector('.oss-mp-seal');
  passage.track([
    p.world.animate([{ transform: `translate3d(0, ${shift}px, 0)` }, { transform: 'none' }], { duration: 620, easing: SOFT }),
    p.bg.animate([{ transform: bgAt(Math.max(0, (rest - shift) / max)) }, { transform: p.bg.style.transform }], { duration: 620, easing: SOFT }),
    seal?.animate([{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(0.94)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { delay: 80, duration: 280, easing: 'ease-in', fill: 'backwards' }),
    ...roomsLight(p, L, 260, 70),
    ...doorsRise(p, 380, 80),
  ]);
}

/** Première arrivée : du fond (le gardien) à l'entrée, dans le décor de l'écran d'entrée. 1,4 s au plus. */
function descend(p, L, view, rest, { g }) {
  p.root.classList.remove('screen-in'); // sans coupure : pas de fondu par-dessus le décor
  const ghost = g.root;
  // le décor de l'écran d'entrée passe dans la carte : la même image, déjà décodée, au même cadrage
  const pic = ghost.querySelector('.oss-dc-bg > .oss-pic');
  if (pic && p.bg.firstElementChild && pic.className === p.bg.firstElementChild.className) {
    const img = pic.querySelector('img');
    if (img) img.decoding = 'sync';
    p.bg.replaceChildren(pic);
  }
  g.el.classList.add('is-bare');
  const boss = L.nodes.find((n) => n.node.kind === 'boss');
  const low = boss ? centre(L, view, boss.y) : rest;
  // places du gardien (son portrait d'entrée, son médaillon une fois la vue au fond), lues avant toute animation
  const from = ghost.querySelector('.oss-entry-boss-pic');
  const to = boss && roomEl(p.root, boss.id)?.querySelector('.oss-mp-boss');
  const a = from?.getBoundingClientRect();
  const b = to?.getBoundingClientRect();
  const live = [
    p.world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }),
    p.world.animate([{ transform: `translate3d(0, ${rest - low}px, 0)` }, { transform: 'none' }], { delay: 400, duration: 760, easing: SOFT, fill: 'backwards' }),
    p.bg.animate([{ transform: 'none' }, { transform: bgAt(1), offset: 0.34, easing: SOFT }, { transform: p.bg.style.transform }], { duration: 1160, easing: 'ease-out' }),
    ...[p.veil, p.deep, p.head].map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' })),
    p.foot.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 760, duration: 200, fill: 'backwards' }),
    p.die.animate([{ opacity: 0, transform: 'translateY(-30px) rotate(-90deg)' }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: 'none' }], { delay: 860, duration: 300, easing: 'ease-in', fill: 'backwards' }),
    ...roomsLight(p, L, 680, 60),
    ...doorsRise(p, 760, 60),
  ];

  // l'écran d'entrée : le texte s'efface ; le gardien rejoint son médaillon, au fond
  const off = [...ghost.querySelectorAll('.oss-entry-head, .oss-entry-boss-cap, .oss-entry-fade, .oss-entry-bar')];
  const anims = off.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }));
  if (a?.height && b?.height) {
    const dx = b.left + b.width / 2 - a.left - a.width / 2;
    const dy = b.top + b.height / 2 + rest - low - a.top - a.height / 2;
    const move = `translate(${n1(dx)}px, ${n1(dy)}px) scale(${(b.height / a.height).toFixed(3)})`;
    anims.push(from.animate([{ transform: 'none', opacity: 1 }, { transform: move, opacity: 1, offset: 0.86 }, { transform: move, opacity: 0 }], { duration: 440, easing: SOFT, fill: 'forwards' }));
    live.push(to.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 440 }));
  }
  passage.track(live);
  g.add(anims);
  Promise.allSettled(anims.map((a) => a.finished)).then(() => g.end());
}

const WALK = 600; // le dé descend l'escalier (ms)
const IRIS_AT = 610;
const IRIS = 430; // la salle s'ouvre : fin à 1,04 s

/** « Entrer » : l'ancienne carte, en calque, joue la descente ; la salle est déjà dessous. */
function walk(root, L, id) {
  const e = edgeTo(L, id);
  const target = L.nodes.find((n) => n.id === id);
  if (!e || !target) return null;
  const top = root.querySelector('.oss-mp-scroll').scrollTop;
  passage.drop();
  const g = passage.lift(root, 'is-walk');
  if (!g) return null;
  const p = partsOf(root);
  p.scroll.scrollTop = top;
  if (passage.reduced()) {
    const a = g.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    g.add([a]);
    a.finished.then(() => g.end(), () => {});
    return g;
  }
  const box = g.el.getBoundingClientRect();
  const w = p.world.getBoundingClientRect();
  p.world.style.transformOrigin = `${target.x}px ${target.y}px`;
  const goal = box.height * 0.46; // où la salle se pose à l'écran
  const shift = goal - (w.top - box.top + target.y);
  const N = 30;
  const pts = along(e.curve, N);
  const turn = target.x < L.here.x ? -360 : 360;
  const steps = Array.from({ length: N + 1 }, (_, i) => glide(i / N));
  // la courbe est lue à pas égal : la position du dé suit `glide`, entre deux points
  const spot = (k) => {
    const f = k * N;
    const i = Math.min(N - 1, Math.floor(f));
    return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * (f - i), y: pts[i].y + (pts[i + 1].y - pts[i].y) * (f - i) };
  };
  const o = { duration: WALK, easing: 'linear', fill: 'forwards' };
  const die = p.die.animate(steps.map((k) => {
    const q = spot(k);
    const hop = Math.abs(Math.sin(k * Math.PI * 4)) * 7 * (1 - k * 0.6);
    return { transform: `translate(${n1(q.x - L.here.x)}px, ${n1(q.y - L.here.y - hop)}px) rotate(${n1(turn * k)}deg)` };
  }), o);
  const trace = root.querySelector('.st-core.is-chosen');
  const walked = trace?.cloneNode(false);
  if (walked) {
    walked.setAttribute('class', 'st-core is-walked');
    walked.setAttribute('d', e.d);
    walked.removeAttribute('visibility');
    trace.after(walked);
  }
  const iris = g.el.animate(irisFrames(w.left - box.left + target.x, goal, box.width, box.height).map((clipPath) => ({ clipPath })), { delay: IRIS_AT, duration: IRIS, easing: 'cubic-bezier(0.55, 0, 0.3, 1)', fill: 'forwards' });
  g.add([
    die,
    // la vue suit le dé, puis s'approche de la salle pendant que l'iris s'ouvre
    p.world.animate([
      ...steps.map((k, i) => ({ offset: (i / N) * (WALK / (IRIS_AT + IRIS)), transform: `translate3d(0, ${n1(shift * k)}px, 0) scale(${(1 + 0.07 * k).toFixed(4)})` })),
      { offset: 1, transform: `translate3d(0, ${n1(shift)}px, 0) scale(1.4)` },
    ], { ...o, duration: IRIS_AT + IRIS }),
    p.bg.animate(steps.map((k) => ({ transform: `translate3d(0, ${n1(shift * k * 0.13)}px, 0) ${p.bg.style.transform}` })), o),
    walked?.animate(steps.map((k) => ({ strokeDashoffset: n1((1 - k) * 100) / 100 })), o),
    p.foot.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' }),
    p.head.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }),
    iris,
  ]);
  iris.finished.then(() => g.end(), () => {});
  return g;
}

/* ------------------------------------------------------------------ */
/* Feuille du biome                                                     */
/* ------------------------------------------------------------------ */

function biomeSheet(core, run) {
  const b = C.BIOMES[run.map.biome];
  if (!b) return;
  const rule = b.rule;
  const kinds = new Set(run.map.nodes.map((n) => n.kind));
  const rows = Object.keys(NODE_INFO).filter((k) => kinds.has(k))
    .map((k) => `<li>${sealHtml(k, 'open', 36)}<span><b>${core.esc(nodeLabel(k))}</b><span class="muted">${core.esc(stakeOf(run, { kind: k }))}</span></span></li>`).join('');
  core.openModal(`<div class="oss-mp-sheet" style="--oss-tint:${core.esc(tintOf(b.id))}">
    <h2 class="sheet-title">${core.esc(b.name)}</h2>
    ${rule
      ? `<p class="sheet-text"><b>${core.esc(rule.name)}.</b> ${kw(core, rule.desc)}</p>`
      : '<p class="sheet-text">Aucune règle particulière : on joue comme partout.</p>'}
    <h3 class="oss-mp-sheet-h">Les salles</h3>
    <ul class="oss-mp-legend">${rows}</ul>
  </div>`, 'oss-sheet oss-route-sheet');
}

export const actions = {
  'oss-map-sel': (el, core) => {
    const ui = routeUi(st(), 'map');
    const id = el.dataset.id;
    if (R.reachableNodes(st().run).some((n) => n.id === id)) Object.assign(ui, { sel: id, far: null });
    else ui.far = ui.far === id ? null : id;
    core.render();
  },
  'oss-map-enter': (el, core) => {
    const run = st().run;
    const id = el.dataset.id || routeUi(st(), 'map').sel;
    if (!run || !R.reachableNodes(run).some((n) => n.id === id)) return;
    const root = document.querySelector('#app .oss-map');
    const g = root ? walk(root, layout(run), id) : null;
    session.act(core, R.enterNode, id);
    if (st().run?.phase === 'map') g?.end();
  },
  'oss-map-biome': (_el, core) => biomeSheet(core, st().run),
};
