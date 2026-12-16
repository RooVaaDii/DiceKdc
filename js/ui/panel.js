// Panneau du joueur et barème (agent D).
//
// - Travées de la scène wide (#bay-l : le joueur, planche C posée à 1:1 ; #bay-r : le barème), remplies
//   à chaque rendu de #app par shell.js, quel que soit l'écran (préparation : celui qui commence ;
//   partie : le joueur courant ; tirage : celui qui tire ; fin : le vainqueur).
// - Portrait et low : fiche du joueur (planche C à native/2, nom et trophées en texte vivant dans
//   l'en-tête) et feuille du barème (parchemin tuilé, ornements à native/2), ouvertes dans #modal.
import * as G from '../game.js';
import * as BOT from '../bot.js';
import { DIR, SHIELDS } from '../sprites.js';

const img = (name, cls, w, h, alt = '') =>
  `<img class="${cls}" src="${DIR}${name}.webp" alt="${alt}" width="${w}" height="${h}" draggable="false" decoding="async">`;

/* ------------------------------------------------------------------ */
/* Barème                                                              */
/* ------------------------------------------------------------------ */

// Lignes (dés d'exemple, libellé, points) ; `end` : fin de groupe (séparateur).
export const BAREME = [
  { id: 'one', dice: [1], label: 'Un 1', pts: '100' },
  { id: 'five', dice: [5], label: 'Un 5', pts: '50', end: true },
  { id: 'kind1', dice: [1, 1, 1], label: 'Trois 1', pts: '1 000' },
  { id: 'kind', dice: [4, 4, 4], label: 'Brelan', pts: 'valeur × 100', end: true },
  { id: 'k4', n: 4, label: 'Carré', pts: 'brelan × 2' },
  { id: 'k5', n: 5, label: 'Cinq dés', pts: 'brelan × 4' },
  { id: 'k6', n: 6, label: 'Six dés', pts: 'brelan × 8', end: true },
  { id: 's15', dice: [1, 2, 3, 4, 5], label: 'Suite 1 à 5', pts: '500' },
  { id: 's26', dice: [2, 3, 4, 5, 6], label: 'Suite 2 à 6', pts: '750' },
  { id: 's16', dice: [1, 2, 3, 4, 5, 6], label: 'Suite 1 à 6', pts: '1 500' },
];

/** Lignes du barème qui correspondent aux combinaisons d'une sélection (d'après leurs dés). */
export function rowsFor(combos = []) {
  const out = new Set();
  for (const c of combos) {
    const d = (c?.dice ?? []).slice().sort((a, b) => a - b);
    if (!d.length) continue;
    const same = d.every((v) => v === d[0]);
    if (d.length === 1) {
      if (d[0] === 1) out.add('one');
      if (d[0] === 5) out.add('five');
    } else if (same && d.length >= 3) {
      out.add(d[0] === 1 ? 'kind1' : 'kind');
      if (d.length >= 4) out.add(`k${d.length}`);
    } else if (!same && d.length >= 5) {
      const key = d.join('');
      if (key === '12345') out.add('s15');
      else if (key === '23456') out.add('s26');
      else if (key === '123456') out.add('s16');
    }
  }
  return out;
}

// Grille 3 × 3 des pastilles (x, y en -1/0/1)
const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
function mini(v, size) {
  const pips = v ? PIPS[v].map(([x, y]) => `<i style="--gx:${x};--gy:${y}"></i>`).join('') : '';
  return `<span class="mini ${v ? '' : 'blank'}" style="--m:${size}">${pips}</span>`;
}

/** Lignes du barème (rôles ARIA de tableau) ; hl : lignes à surligner. */
export function baremeRows(hl = new Set()) {
  return BAREME.map((r) => {
    const n = r.dice ? r.dice.length : r.n;
    const size = Math.min(13, (80 - (n - 1) * 2) / n).toFixed(2);
    const minis = (r.dice ?? Array(n).fill(0)).map((v) => mini(v, size)).join('');
    const aria = r.dice ? `dés ${r.dice.join(', ')}` : `${n} dés identiques`;
    return `<div class="row ${r.end ? 'group-end' : ''} ${hl.has(r.id) ? 'hl' : ''}" role="row" data-row="${r.id}">
        <span class="minis" role="cell" aria-label="${aria}">${minis}</span><span class="label" role="cell">${r.label}</span><span class="pts" role="cell">${r.pts.replace(/ /g, ' ')}</span>
      </div>${r.end && r.id !== 's16' ? '<div class="sep" aria-hidden="true"></div>' : ''}`;
  }).join('');
}

/** Lignes à surligner pour la partie en cours (sélection qui marque). */
export function highlights(game) {
  if (!game || game.phase !== 'playing') return new Set();
  try {
    const info = G.selectionInfo(game);
    return info.valid ? rowsFor(info.combos) : new Set();
  } catch {
    return new Set();
  }
}

function goalText(core, game) {
  const target = game ? game.target : core.getSetup().target;
  return `Premier à ${core.fmt(target)} points`;
}
function roundText(game) {
  if (!game || game.phase !== 'playing') return '';
  return game.finalRound ? 'Dernier tour !' : `Manche ${game.round}`;
}

/* ------------------------------------------------------------------ */
/* Joueur montré                                                       */
/* ------------------------------------------------------------------ */

/** Nom, écu, trophées d'un joueur de la partie (ou de la préparation si game est nul). */
export function playerInfo(core, game, i) {
  let name;
  let bot = null;
  let pid = null;
  let guest = false;
  if (game) {
    const p = game.players[i] ?? game.players[0];
    name = p.name;
    bot = p.bot ?? null;
    pid = p.pid ?? null;
    guest = !!p.guest;
  } else {
    const s = core.getSetup();
    name = core.placeholders(s.names, s.bots)[i] ?? '';
    bot = s.bots[i] ?? null;
    guest = !bot && !s.names[i]?.trim();
  }
  const prof = bot || guest ? null : (pid && core.profiles.get(pid)) || core.profiles.byName(name);
  const crest = Number.isInteger(prof?.crest) ? prof.crest : i;
  let trophies;
  if (bot) trophies = `Bot · ${BOT.BOT_LEVELS[bot]?.label ?? ''}`;
  else if (prof && Number.isFinite(prof.trophies)) trophies = core.fmt(prof.trophies);
  else trophies = '—';
  return { name, bot, guest, crest, trophies, prof, isNumber: !bot && !!prof && Number.isFinite(prof?.trophies) };
}

/** Joueur à montrer dans la travée gauche selon l'écran. */
function shownPlayer(game, core) {
  if (!game) return core.getSetup().starter;
  if (game.phase === 'draft') return game.draft?.player ?? game.current;
  if (game.phase === 'over') return game.winners?.[0] ?? game.current;
  return game.current;
}

const shieldOf = (i) => SHIELDS[((i | 0) % SHIELDS.length + SHIELDS.length) % SHIELDS.length];

/* ------------------------------------------------------------------ */
/* Travées wide                                                        */
/* ------------------------------------------------------------------ */

function bayLeft(core, game) {
  const i = shownPlayer(game, core);
  const info = playerInfo(core, game, i);
  const label = info.bot ? info.trophies : info.isNumber ? `${info.trophies} trophées` : 'sans trophées';
  return `<div class="bay" aria-hidden="true"><span class="pl-field"></span><span class="pl-margin l"></span><span class="pl-margin r"></span><span class="bay-edge left"></span></div>
    ${img('player-panel-clean', 'pl-panel', 260, 793)}
    <span class="pl-crest" aria-hidden="true">${img(shieldOf(info.crest), 'pl-shield', 93, 122)}</span>
    <p class="player-name ${info.name.length > 14 ? 'xlong' : info.name.length > 11 ? 'long' : ''}"><span class="ink">${core.esc(info.name)}</span></p>
    <p class="player-purse ${info.bot ? 'is-bot' : ''}"><span class="sr-only">Trophées : </span><span class="ink">${core.esc(info.trophies)}</span></p>
    <span class="sr-only">${core.esc(info.name)}, ${core.esc(label)}</span>`;
}

function bayRight(core, game) {
  const round = roundText(game);
  return `<div class="bay" aria-hidden="true">
      <span class="crop sc-parch top"></span><span class="crop sc-parch"></span>
      <span class="crop sc-parch top edge"></span><span class="crop sc-parch edge"></span>
      <span class="bay-edge right"></span>
    </div>
    <h2 class="score-head">${img('score-lettrine', 'score-lettrine', 126, 123)}${img('score-title', 'score-title', 156, 75)}<span class="sr-only">Barème</span></h2>
    ${img('score-ornament-top', 'score-orn', 221, 102)}
    <div class="scores" role="table" aria-label="Barème des points">${baremeRows(highlights(game))}</div>
    <p class="score-goal"><span class="ink">${goalText(core, game)}</span></p>
    ${round ? `<p class="score-round ${game.finalRound ? 'final' : ''}"><span class="ink">${round}</span></p>` : ''}
    ${img('score-herald', 'score-herald', 193, 222)}`;
}

/* ------------------------------------------------------------------ */
/* Mise à jour sur place (bug 2 : pas de nœud recréé, pas d'image redécodée) */
/* ------------------------------------------------------------------ */

const keyOf = (n) => (n.nodeType === 1 ? `${n.tagName}#${n.id}|${n.dataset?.key ?? ''}` : n.nodeType);

function syncAttrs(a, b) {
  for (const at of [...a.attributes]) if (!b.hasAttributeNS(at.namespaceURI, at.localName)) a.removeAttributeNS(at.namespaceURI, at.localName);
  for (const at of b.attributes) {
    if (a.getAttributeNS(at.namespaceURI, at.localName) === at.value) continue;
    if (at.namespaceURI) a.setAttributeNS(at.namespaceURI, at.name, at.value);
    else a.setAttribute(at.name, at.value);
  }
  // propriétés que l'attribut ne suit plus une fois touchées
  if (a.tagName === 'INPUT' && a.value !== b.value) a.value = b.value;
}

/**
 * Met le nœud vivant `a` à l'image de `b` (même balise) : attributs, texte, enfants (par position et
 * par balise / id / data-key). Les nœuds qui correspondent sont gardés tels quels ; seuls les
 * différents sont remplacés. `b` est consommé.
 */
export function morph(a, b) {
  syncAttrs(a, b);
  morphChildren(a, b);
}

function morphChildren(a, b) {
  const ac = [...a.childNodes];
  const bc = [...b.childNodes];
  let i = 0;
  for (; i < bc.length; i++) {
    const bn = bc[i];
    const an = ac[i];
    if (an && keyOf(an) === keyOf(bn)) {
      if (an.nodeType === 1) morph(an, bn);
      else if (an.nodeValue !== bn.nodeValue) an.nodeValue = bn.nodeValue;
    } else if (an) a.replaceChild(bn, an);
    else a.appendChild(bn);
  }
  for (; i < ac.length; i++) ac[i].remove();
}

/** Remplace le contenu d'un conteneur par du HTML, en gardant les nœuds inchangés. */
export function morphHtml(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const ghost = document.createElement(el.tagName);
  ghost.append(t.content);
  morphChildren(el, ghost);
}

const lastHtml = { l: '', r: '' };
/** Remplit les travées sur place (barème surligné à chaque sélection : images gardées). */
export function updateBays(core) {
  const l = document.getElementById('bay-l');
  const r = document.getElementById('bay-r');
  if (!l || !r) return;
  const game = core.getGame();
  const hl = bayLeft(core, game);
  const hr = bayRight(core, game);
  if (hl !== lastHtml.l) {
    morphHtml(l, hl);
    lastHtml.l = hl;
  }
  if (hr !== lastHtml.r) {
    morphHtml(r, hr);
    lastHtml.r = hr;
  }
}

/* ------------------------------------------------------------------ */
/* Feuilles : barème et fiche du joueur (portrait, low ; wide aussi)    */
/* ------------------------------------------------------------------ */

export function openBareme(core) {
  const game = core.getGame();
  const round = roundText(game);
  core.openModal(
    `<header class="bareme-head">${img('score-lettrine', 'lettrine', 126, 123)}${img('score-title', 'scale-title', 156, 75)}<h2 class="sr-only">Barème des points</h2></header>
    <p class="scale-sub">${goalText(core, game)}${round ? ` · ${round}` : ''}</p>
    <div class="scores" role="table" aria-label="Barème des points">${baremeRows(highlights(game))}</div>
    <div class="herald-wrap" aria-hidden="true">${img('score-herald', 'herald', 193, 222)}</div>`,
    'bareme-sheet'
  );
}

export function openProfile(core, i) {
  const game = core.getGame();
  const info = playerInfo(core, game, i);
  const p = info.prof;
  const stats = p && Number.isFinite(p.games) ? `${core.plural(p.games, 'partie')} · ${core.plural(p.wins ?? 0, 'victoire')}` : '';
  const sub = info.bot ? info.trophies : info.isNumber ? `${core.ico('trophy', 'troph-ico')}<b>${info.trophies}</b> trophées` : info.guest ? 'Invité, sans profil' : 'Pas encore de trophées';
  core.openModal(
    `<div class="profile-card">
      <div class="profile-art">${img('player-panel-clean', 'profile-panel', 260, 793)}<span class="profile-crest">${img(shieldOf(info.crest), 'profile-shield', 93, 122)}</span></div>
      <div class="profile-text">
        <h2 class="sheet-title profile-name">${core.esc(info.name)}</h2>
        <p class="profile-troph">${sub}</p>
        ${stats ? `<p class="profile-stats">${stats}</p>` : ''}
        ${game && game.players[i] ? `<p class="profile-score">${core.fmt(game.players[i].score)} points dans cette partie</p>` : ''}
      </div>
    </div>`,
    'profile-sheet'
  );
}
