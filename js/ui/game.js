// Écran de jeu (agent D) : bandeau des scores, ruban, tapis (dés de l'app ou pavé des vrais dés),
// emplacements des dés gardés, ligne de sélection, plaques d'action, relance tenue.
// Une seule structure pour les trois compositions : la place de chaque bloc vient du CSS
// (game-wide.css, game-portrait.css, game-low.css).
//
// Contrat (PLAN section 7) : render(game, core) -> html, after(game, core), actions { 'game-*' },
// et (contrat E) onAct, settle, leave, busyUntil.
// Modules de l'agent C (dice-view.js, dice2d.js) chargés à part : absents, l'écran reste jouable
// (dés 2D de repli, faces vectorielles).
import * as G from '../game.js';
import * as A from '../art.js';
import * as BOT from '../bot.js';
import { POWERS, COLOR_NAMES } from '../powers.js';
import { DIR, SHIELDS, SHIELD_ACTIVE } from '../sprites.js';
import * as modals from './modals.js';
import * as panel from './panel.js';

const load = (path) =>
  import(path).catch((e) => {
    console.warn(`[jeu] ${path} indisponible`, e?.message ?? e);
    return null;
  });
const [DVm, D2, DS, UI] = await Promise.all([load('../dice-view.js'), load('../dice2d.js'), load('../dice-styles.js'), load('../anim.js')]);
const DV = DVm ? (DVm.default && typeof DVm.default.sync === 'function' ? DVm.default : DVm) : null;

const $app = () => document.getElementById('app');
const rarityOf = (id) => POWERS[id].rarity;
const safe = (fn, dflt) => {
  try {
    return fn();
  } catch (e) {
    console.warn('[jeu]', e);
    return dflt;
  }
};

/* ------------------------------------------------------------------ */
/* Dés : matières, dessins 2D                                          */
/* ------------------------------------------------------------------ */

function stylesOf(g) {
  const n = g.diceCount;
  if (DS?.stylesFor) {
    const s = safe(() => DS.stylesFor(g, g.current), null);
    if (Array.isArray(s)) return s;
  }
  return Array.from({ length: n }, () => 'bone');
}

/** Pouvoir porté par chaque dé (mode Pouvoirs) : icône sur sa face 1 (dice-styles.js marksFor). */
function marksOf(g) {
  const m = DS?.marksFor ? safe(() => DS.marksFor(g, g.current), null) : null;
  return Array.isArray(m) ? m : [];
}
const markOpt = (marks, c) => (c != null && marks[c] ? { mark: marks[c] } : {});

/** Dé 2D : sprite peint (dice2d.js, agent C) ou dessin vectoriel de repli. */
function die2d(v, style = 'bone', cls = '', opts = {}) {
  if (D2?.dieHtml) {
    const h = safe(() => D2.dieHtml(v, style, cls, opts), null);
    if (h) return h;
  }
  return A.die(v, cls);
}

/* ------------------------------------------------------------------ */
/* État local de la vue                                                */
/* ------------------------------------------------------------------ */

let picking = null; // vrais dés, mode pouvoirs : couleur du dé dont on choisit la face
let settling = false; // prochain rendu après une annulation : dés reposés sans animation
let lastKey = null; // clé du dernier lancer synchronisé
let dvReady = false; // DiceView initialisé
let lastView = null; // dernier argument de sync (rafraîchi au redimensionnement)
let flyFrom = new Map(); // couleur -> position écran avant le coup (vol vers les cases)
let pendingThrow = null; // vitesse de la relance tenue, consommée par after()
let seen = null; // pour animer seulement ce qui change (scores, points du tour, cases)

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

const shieldSrc = (i) => `${DIR}${SHIELDS[((i | 0) % SHIELDS.length + SHIELDS.length) % SHIELDS.length]}.webp`;

function crestBtn(core, g, i, info) {
  const on = i === g.current;
  return `<button class="crest-btn abs" type="button" data-act="game-profile" data-i="${i}" aria-label="Fiche de ${core.esc(info.name)}">
      <img class="glow" src="${DIR}${SHIELD_ACTIVE}.webp" alt="" width="121" height="141" draggable="false">
      <img class="shield" src="${shieldSrc(info.crest)}" alt="" width="93" height="122" draggable="false">
      ${i === g.starter ? `<span class="starter" title="Commence">${A.crown('mini')}</span>` : ''}
    </button>`;
}

function badgeOf(g, i, queue) {
  if (g.finalRound && g.finalRound.by === i) return `<span class="pl-badge gold">objectif</span>`;
  if (queue.includes(i) && i !== g.current) return `<span class="pl-badge">dernier tour</span>`;
  return '';
}

/** Menu de la partie (portrait, low) : remplace les onglets pendant la partie (bug 11). */
function burger() {
  return `<button id="game-burger" class="burger" type="button" data-act="menu-open" aria-haspopup="dialog" aria-label="Menu : table, classement, règles, abandon"><span class="burger-bars" aria-hidden="true"><i></i><i></i><i></i></span></button>`;
}

function scoreboard(core, g) {
  const n = g.players.length;
  const queue = G.lastTurnQueue(g);
  const infos = g.players.map((_, i) => panel.playerInfo(core, g, i));
  const t = g.turn;
  const cur = g.players[g.current];
  const info = G.selectionInfo(g);
  const sel = t.selection.length ? (info.valid ? `+ ${core.fmt(info.points)}` : '+ —') : '';
  const ribbonMain = cur.bot ? (t.points ? `${core.esc(cur.name)} : ${core.fmt(t.points)}` : `${core.esc(cur.name)} réfléchit…`) : `Tour : ${core.fmt(t.points)}`;
  const long = (ribbonMain + sel).length > 16;
  const ribbon = `<div class="ribbon abs ${long ? 'long' : ''}" aria-label="Points du tour"><div class="turn-text" data-fit="11"><span class="ink">${ribbonMain}</span>${
    sel ? `<span class="sel ink ${info.valid ? '' : 'bad'}">${sel}</span>` : ''
  }</div></div>`;
  const goal = `<div class="goal" aria-label="Objectif : ${core.fmt(g.target)} points"><span class="goal-label ink">${g.finalRound ? 'Dernier tour' : 'Objectif'}</span><span class="goal-value ink">${core.fmt(g.target)}</span></div>`;
  // portrait : l'objectif et la manche encadrent le ruban (le centre du bandeau porte le menu)
  const caps = `<p class="hd-cap hd-goal" data-fit="9"><span class="ink">Objectif ${core.fmt(g.target)}</span></p><p class="hd-cap hd-round ${g.finalRound ? 'final' : ''}" data-fit="9"><span class="ink">${g.finalRound ? 'Dernier tour !' : `Manche ${g.round}`}</span></p>`;
  const name = (p) => `<span class="pl-name ink" data-fit="9">${p.bot ? A.botIcon('pl-bot') : ''}${core.esc(p.name)}</span>`;

  if (n === 2) {
    const side = (i) => {
      const p = g.players[i];
      return `<div class="pl pl-${i} ${i === g.current ? 'on' : ''} ${p.score >= g.target ? 'reached' : ''}" data-i="${i}" ${i === g.current ? 'aria-current="true"' : ''}>
        ${crestBtn(core, g, i, infos[i])}
        <span class="who abs">${name(p)}<span class="pl-total ink" data-score="${p.score}" data-fit="11">${core.fmt(p.score)}</span>${badgeOf(g, i, queue)}</span>
      </div>`;
    };
    return `<section class="scoreboard duo" aria-label="Scores">
      <div class="band abs" aria-hidden="true"></div>
      ${side(0)}${goal}${burger()}${side(1)}
      <img class="star star-l abs" src="${DIR}ornament-star.webp" alt="" width="34" height="35" draggable="false">
      <img class="star star-r abs" src="${DIR}ornament-star.webp" alt="" width="34" height="35" draggable="false">
      <div class="turn-row">${caps}${ribbon}</div>
    </section>`;
  }
  const items = g.players
    .map((p, i) => {
      const pct = Math.min(100, (p.score / g.target) * 100).toFixed(1);
      return `<li class="pl ${i === g.current ? 'on' : ''} ${p.score >= g.target ? 'reached' : ''}" data-i="${i}" ${i === g.current ? 'aria-current="true"' : ''}>
        ${crestBtn(core, g, i, infos[i])}
        <span class="who">${name(p)}<span class="pl-total ink" data-score="${p.score}" data-fit="10">${core.fmt(p.score)}</span></span>
        <span class="gauge" aria-hidden="true"><i style="width:${pct}%"></i></span>
        ${badgeOf(g, i, queue)}
      </li>`;
    })
    .join('');
  return `<section class="scoreboard crowd n${n}" aria-label="Scores">
    <div class="band abs" aria-hidden="true"></div>
    <p class="goal-line">Objectif ${core.fmt(g.target)} · ${g.finalRound ? '<b>Dernier tour !</b>' : `Manche ${g.round}`}</p>
    ${burger()}
    <ol class="crests">${items}</ol>
    <div class="turn-row">${caps}${ribbon}</div>
  </section>`;
}

/** Puce d'un pouvoir : couleur de la matière de son dé (obsidienne, marbre, ambre), rareté en gemme. */
function powerChips(core, g) {
  if (!G.isPowers(g)) return '';
  const list = g.players[g.current].powers ?? [];
  if (!list.length) return '';
  const styles = stylesOf(g);
  return `<section class="powers abs" aria-label="Pouvoirs de ${core.esc(g.players[g.current].name)}">${list
    .map((pw) => {
      const spent = G.powerSpent(g, g.current, pw.id);
      const m = styles[pw.c] ?? 'bone';
      const ready = !spent && g.virtual && core.isLocalTurn() && g.turn.roll && (pw.id === 'fortune' || (['tricheur', 'heraut', 'plombe'].includes(pw.id) && !!G.rolledDieOf(g, pw.id)));
      return `<button class="pw-chip m-${m} r-${rarityOf(pw.id)} ${spent ? 'spent' : ''} ${ready ? 'ready' : ''}" type="button" data-act="game-power" data-id="${pw.id}" aria-label="${core.esc(POWERS[pw.id].name)}, dé ${COLOR_NAMES[pw.c]}${spent ? ', utilisé' : ''}">${modals.powerDie(m, pw.id, 'chip-die')}<span class="chip-name ink" data-fit="10">${core.esc(POWERS[pw.id].short)}</span><i class="chip-gem" aria-hidden="true"></i></button>`;
    })
    .join('')}</section>`;
}

function deadMessage(dead) {
  if (!dead.length) return '';
  if (dead.length === 1) return `Le ${dead[0]} ne marque pas`;
  return `Ces dés ne marquent pas : ${dead.join(', ')}`;
}

/** Dés de l'app mis de côté pendant le tour (cases sous le tapis). */
function keptDiceOf(g) {
  let kept = (g.turn.aside ?? []).flatMap((grp) => grp.dice.map((v, k) => ({ v, c: grp.colors ? grp.colors[k] : null })));
  if (kept.length > g.diceCount) kept = kept.slice(kept.length - (kept.length % g.diceCount || g.diceCount));
  return kept;
}

/** Vrais dés : sélection posée sur le tapis, puis le pavé des faces (ou des couleurs en mode pouvoirs). */
function realZone(core, g, styles) {
  const t = g.turn;
  const info = G.selectionInfo(g);
  const powered = G.isPowers(g);
  const full = !G.canAddDie(g);
  const tint = (c) => (DS?.TINTS?.[c] ? ` style="--tint:${DS.TINTS[c]}"` : '');
  const dead = info.dead.slice();
  const tray = t.selection
    .map((d, i) => {
      const v = typeof d === 'number' ? d : d.v;
      const c = typeof d === 'number' ? null : d.c;
      const k = dead.indexOf(v);
      const bad = !info.valid && k >= 0;
      if (bad) dead.splice(k, 1);
      return `<button class="kept ${bad ? 'bad' : ''}" type="button" data-act="game-unkeep" data-i="${i}" aria-label="Retirer le ${v}${c == null ? '' : ` ${COLOR_NAMES[c]}`}">${die2d(v, c == null ? 'bone' : styles[c] ?? 'bone', 'tray-die', c == null ? {} : { tint: c, ...markOpt(marksOf(g), c) })}</button>`;
    })
    .join('');
  let pad;
  let prompt;
  if (!powered) {
    pad = [1, 2, 3, 4, 5, 6].map((v) => `<button class="pad-die" type="button" data-act="game-keep" data-v="${v}" ${full ? 'disabled' : ''} aria-label="Garder un ${v}">${die2d(v, 'bone', 'pad-face')}</button>`).join('');
    prompt = t.rolls === 0 ? `Lancez vos ${core.plural(t.diceLeft, 'dé')}, puis touchez les faces gardées` : `Relancez ${t.diceLeft === 1 ? 'le dernier dé' : `${t.diceLeft} dés`}, puis touchez les faces gardées`;
  } else if (picking !== null) {
    const pw = G.powerOf(g, g.current, picking);
    pad = [1, 2, 3, 4, 5, 6].map((v) => `<button class="pad-die" type="button" data-act="game-keep" data-v="${v}" data-c="${picking}"${tint(picking)} aria-label="Face ${v}">${die2d(v, styles[picking] ?? 'bone', 'pad-face')}</button>`).join('');
    prompt = `Dé ${COLOR_NAMES[picking]} : quelle face ?${pw ? ` <b>${core.esc(POWERS[pw.id].short)}</b>` : ''}`;
  } else {
    pad = Array.from({ length: g.diceCount }, (_, c) => {
      const pw = G.powerOf(g, g.current, c);
      const spent = pw && G.powerSpent(g, g.current, pw.id);
      return `<button class="pad-die pick ${pw ? 'has-pw' : ''} ${spent ? 'spent' : ''}" type="button" data-act="game-pick" data-c="${c}"${tint(c)} ${G.colorFree(g, c) ? '' : 'disabled'} aria-label="Dé ${COLOR_NAMES[c]}${pw ? ` (${POWERS[pw.id].short})` : ''}"><span class="pad-face-wrap">${A.blankDie(c, 'pad-face')}${pw ? modals.powerIconHtml(pw.id, 'pad-ico') : ''}</span><span class="pad-name">${COLOR_NAMES[c]}</span></button>`;
    }).join('');
    prompt = 'Touchez la couleur de chaque dé gardé';
  }
  return `<div class="real-tray ${t.selection.length ? '' : 'empty'}">${tray || `<p class="tray-prompt">${prompt}</p>`}${
    picking !== null ? `<button class="tray-x" type="button" data-act="game-pick-cancel" aria-label="Choisir un autre dé">${core.ico('close')}</button>` : ''
  }</div>
    <div class="pad ${powered && picking === null ? 'colors' : 'faces'}" role="group" aria-label="Dés gardés">${pad}</div>`;
}

/** Repli 2D quand DiceView (agent C) est absent : dés du lancer en boutons. */
function fallbackDice(g, styles, interactive) {
  const roll = g.turn.roll ?? [];
  const chosen = new Set(G.selectionColors(g));
  return `<div class="dice-fallback">${roll
    .map(
      (d) =>
        `<button class="die2d fb-die ${chosen.has(d.c) ? 'selected' : ''}" type="button" data-act="game-toggle" data-c="${d.c}" data-v="${d.v}" aria-pressed="${chosen.has(d.c)}" ${interactive ? '' : 'disabled'} aria-label="${d.v} ${COLOR_NAMES[d.c]}">${A.die(d.v)}</button>`
    )
    .join('')}</div>`;
}

/** Action de la plaque centrale : lancer, relancer, tout relancer, ou « rien ne marque » (dés de l'app). */
function centreAction(g, local) {
  const t = g.turn;
  const info = G.selectionInfo(g);
  const after = G.diceAfterKeep(g);
  if (g.virtual && !t.roll) return { act: 'game-roll', fn: 'rollDice', label: 'Lancer', sub: `${t.diceLeft} dés`, on: local, cls: 'blue' };
  if (g.virtual && !G.rollScores(g)) return { act: 'game-farkle', fn: null, label: 'Rien ne marque', sub: t.points ? `perd ${t.points}` : 'tour perdu', on: local, cls: 'crimson' };
  const all = info.valid && t.selection.length === t.diceLeft;
  return {
    act: 'game-reroll',
    fn: 'keepAndReroll',
    label: all ? 'Tout relancer' : 'Relancer',
    sub: info.valid ? `${after} dé${after > 1 ? 's' : ''}` : '',
    on: local && info.valid,
    cls: 'blue',
  };
}

export function render(g, core) {
  const t = g.turn;
  const n = g.players.length;
  const cur = g.players[g.current];
  const local = core.isLocalTurn();
  const virtual = !!g.virtual;
  const powered = G.isPowers(g);
  const info = G.selectionInfo(g);
  const styles = stylesOf(g);
  if (picking !== null && (!powered || virtual || !G.colorFree(g, picking))) picking = null;
  const dead = virtual && t.roll && !G.rollScores(g);
  const pending = G.pendingPoints(g);
  const c = centreAction(g, local);
  const kept = keptDiceOf(g);

  // ligne de sélection : points, combinaisons, pouvoirs, ou consigne
  let selText;
  let selCls = '';
  if (t.selection.length) {
    if (info.valid) {
      selText = `<b>+${core.fmt(info.points)}</b> ${info.combos.map((x) => core.esc(x.label)).join(' · ')}${info.tags?.length ? ` <span class="sel-tags">✦ ${info.tags.map(core.esc).join(' · ')}</span>` : ''}`;
      selCls = 'combo';
    } else {
      selText = `${deadMessage(info.dead)}`;
      selCls = 'invalid';
    }
  } else if (cur.bot) selText = `${core.esc(cur.name)} ${t.roll ? 'réfléchit…' : 'prend le cornet…'}`;
  else if (dead) {
    selText = powered && modals.hasPlayablePower(g) ? '<b>Rien ne marque !</b> Un pouvoir peut vous sauver.' : `<b>Rien ne marque !</b> ${t.points ? `${core.fmt(t.points)} points s'envolent.` : 'Tour perdu.'}`;
    selCls = 'invalid';
  } else if (virtual) selText = !t.roll ? 'Lancez, ou maintenez pour secouer les dés' : t.rolls === 0 ? 'Gardez un 1, un 5 ou une combinaison' : 'Gardez des dés, puis relancez ou encaissez';
  else selText = powered ? 'Touchez la couleur, puis la face' : 'Touchez les faces des dés gardés';

  const slots = Array.from({ length: g.diceCount }, (_, i) => {
    const d = kept[i];
    return `<span class="slot ${d ? 'filled' : ''}" data-i="${i}">${d ? die2d(d.v, d.c == null ? 'bone' : styles[d.c] ?? 'bone', 'slot-die in-slot', markOpt(marksOf(g), d.c)) : ''}</span>`;
  }).join('');

  const zone = virtual ? (DV ? '' : fallbackDice(g, styles, local)) : realZone(core, g, styles);
  const canClear = t.selection.length > 0 && local && !(virtual && dead);

  return `
  <main class="screen game n${n} ${n === 2 ? 'duo' : 'crowd'} ${cur.bot ? 'bot-turn' : ''} ${virtual ? 'mode-virtual' : 'mode-real'} ${powered ? 'mode-powers' : ''} ${picking !== null ? 'is-picking' : ''} ${dead ? 'is-dead' : ''}" data-dice="${g.diceCount}">
    ${scoreboard(core, g)}
    ${powerChips(core, g)}
    <section class="mat-area abs" aria-label="Tapis de jeu">
      <div class="mat">
        <img class="mat-img" src="${DIR}mat-velvet-landscape.webp" alt="" width="1672" height="941" draggable="false">
        <div class="mat-velvet" aria-hidden="true"></div>
        <div class="dice-zone ${virtual ? 'virtual' : 'real'}" data-dice-zone>${zone}</div>
      </div>
    </section>
    <div class="selbar abs">
      <p class="sel-text ${selCls}" aria-live="polite" data-fit="10.5">${selText}</p>
    </div>
    <div class="keep-row">
      <button class="sel-clear ${canClear ? '' : 'is-off'}" type="button" data-act="game-clear" aria-label="Vider la sélection" ${canClear ? '' : 'disabled tabindex="-1"'}>${core.ico('close')}</button>
      <div class="slots abs" aria-label="${core.plural(kept.length, 'dé')} mis de côté">${slots}</div>
      <button class="sel-open" type="button" data-act="game-bareme" aria-haspopup="dialog" aria-label="Barème des points"><img src="${DIR}ico-scroll.webp" alt="" width="95" height="99" draggable="false"><span class="ink">Barème</span></button>
    </div>
    <div class="actions ${virtual ? 'is-virtual' : 'is-real'}">
      <button id="btn-undo" class="plate brown side abs" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Reprendre : annuler la dernière action" title="Reprendre">
        <img src="${DIR}ico-undo.webp" alt="" width="81" height="82" draggable="false"><span class="lbl"><span class="ink" data-fit="11">Reprendre</span></span>
      </button>
      <button id="btn-roll" class="plate ${c.cls} long roll abs ${c.fn ? 'can-hold' : ''}" type="button" data-act="${c.act}" ${c.on ? '' : 'disabled'}>
        <span class="lbl"><span class="ink" data-fit="12">${c.label}</span>${c.sub ? `<small class="cap" data-fit="10">${c.sub.replace(/(\d+)/, (m) => core.fmt(+m))}</small>` : ''}</span>
      </button>
      <button id="btn-bank" class="plate gray side abs" type="button" data-act="game-bank" ${local && info.valid ? '' : 'disabled'}>
        <img src="${DIR}ico-check.webp" alt="" width="93" height="75" draggable="false"><span class="lbl"><span class="ink" data-fit="11">Encaisser</span><small class="cap" data-fit="10">${info.valid ? `+${core.fmt(pending)}` : '—'}</small></span>
      </button>
      ${virtual ? '' : `<button id="btn-farkle" class="plate gray farkle abs" type="button" data-act="game-farkle" ${local ? '' : 'disabled'}><span class="lbl"><span class="ink" data-fit="10">Rien ne marque</span><small class="cap" data-fit="9">${t.points ? `perd ${core.fmt(t.points)}` : 'tour perdu'}</small></span></button>`}
    </div>
  </main>`;
}

/* ------------------------------------------------------------------ */
/* Après le rendu : dés (DiceView), animations, vol vers les cases      */
/* ------------------------------------------------------------------ */

function rollKey(g) {
  return `${g.id}:${g.current}:${g.round}:${g.turn.rolls}:${g.turn.hotDice}`;
}

function viewOf(g, core) {
  const zoneEl = $app()?.querySelector('[data-dice-zone]');
  const styles = stylesOf(g);
  // dés à pouvoir du joueur qui lance (mode Pouvoirs) : icône du pouvoir sur la face 1 (null ailleurs)
  const marks = (DS?.marksFor && safe(() => DS.marksFor(g, g.current), null)) || [];
  const info = G.selectionInfo(g);
  const chosen = new Set(G.selectionColors(g));
  const deadVals = info.valid ? [] : info.dead.slice();
  const bad = new Set();
  for (const d of g.turn.selection) {
    if (typeof d !== 'object') continue;
    const k = deadVals.indexOf(d.v);
    if (k >= 0) {
      deadVals.splice(k, 1);
      bad.add(d.c);
    }
  }
  return {
    // clé du lancer : change à chaque jet. turn.rolls ne compte que les relances : le premier jet du tour
    // (« Lancer », celui du bot) garde rolls = 0, d'où la marque « dés en main / dés jetés » en fin de clé.
    // Sans elle, ce jet avait la clé de l'état « dés en main » et DiceView le posait sans animation.
    key: `${rollKey(g)}:${g.turn.roll ? 'r' : 'h'}`,
    dice: (g.turn.roll ?? []).map((d) => ({ c: d.c, v: d.v, style: styles[d.c] ?? 'bone', mark: marks[d.c] ?? null, selected: chosen.has(d.c), bad: bad.has(d.c) })),
    zoneEl,
    interactive: core.isLocalTurn(),
    invalid: g.turn.selection.length > 0 && !info.valid,
    from: core.lastOrigin() === 'local' ? 'bottom' : 'top',
    animate: true,
    force: fortuneOnce(g),
  };
}

// Dame Fortune relance tout le lancer sous la même clé : nouveau lancer forcé, une seule fois par coup
// (un simple redessin du même état ne relance pas).
let fortuneSeen = '';
function fortuneOnce(g) {
  const ev = g.last;
  if (ev?.type !== 'power' || ev.id !== 'fortune') return false;
  const sig = `${rollKey(g)}|${JSON.stringify(ev)}|${(g.turn.roll ?? []).map((d) => d.v).join('')}`;
  if (sig === fortuneSeen) return false;
  fortuneSeen = sig;
  return true;
}

let coreRef = null;
function ensureDV(core) {
  if (!DV || dvReady) return dvReady;
  const layer = document.getElementById('dice-layer');
  if (!layer) return false;
  try {
    DV.init({
      layer,
      onDieClick: (c) => {
        const g = core.getGame();
        if (!g || !core.isLocalTurn() || hold) return;
        core.act(G.toggleRolled, Number(c));
      },
    });
    dvReady = true;
  } catch (e) {
    console.warn('[jeu] DiceView.init', e);
  }
  return dvReady;
}

function syncDice(g, core) {
  if (!g.virtual) {
    if (dvReady) safe(() => DV.sync(null)); // vrais dés : mode 'off', aucune toile
    lastKey = null;
    return;
  }
  if (!ensureDV(core)) return;
  const view = viewOf(g, core);
  view.animate = !settling && lastKey !== null && lastKey.split(':')[0] === g.id;
  settling = false;
  lastView = view;
  if (!g.turn.roll) {
    lastKey = view.key;
    if (pendingThrow) {
      pendingThrow = null;
      safe(() => DV.cancelGrab?.());
    }
    safe(() => DV.sync(view));
    return;
  }
  if (pendingThrow && safe(() => DV.holding?.(), false)) {
    const v = pendingThrow;
    pendingThrow = null;
    lastKey = view.key;
    safe(() => DV.release(view, v));
    return;
  }
  pendingThrow = null;
  lastKey = view.key;
  safe(() => DV.sync(view));
}

/** Nouveaux dés dans les cases : ils volent depuis leur place sur le tapis (dés de l'app). */
function flyToSlots(g, prev) {
  const app = $app();
  if (!app || !prev || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const filled = [...app.querySelectorAll('.slots .slot.filled')];
  const added = filled.length - prev.kept;
  if (added <= 0 || prev.turnKey !== `${g.current}:${g.round}`) return;
  const kept = keptDiceOf(g);
  filled.slice(-added).forEach((slot, k) => {
    const d = kept[filled.length - added + k];
    const from = d && d.c != null ? flyFrom.get(d.c) : null;
    const el = slot.firstElementChild;
    if (!el) return;
    if (!from) {
      el.animate?.([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: k * 60, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
      return;
    }
    const r = el.getBoundingClientRect();
    const dx = from.x - (r.left + r.width / 2);
    const dy = from.y - (r.top + r.height / 2);
    const grow = from.size && r.width ? from.size / r.width : 1;
    el.animate?.(
      [{ transform: `translate(${dx}px, ${dy}px) rotate(${from.angle ?? 0}deg) scale(${grow})` }, { transform: 'none' }],
      { duration: 460, easing: 'cubic-bezier(.3,.7,.2,1)' }
    );
  });
}

function animateScores(g, prev) {
  const app = $app();
  if (!app || !prev || prev.id !== g.id) return;
  app.querySelectorAll('.pl[data-i]').forEach((row) => {
    const i = +row.dataset.i;
    const p = g.players[i];
    if (!p || p.score === prev.scores[i]) return;
    const el = row.querySelector('.pl-total');
    row.classList.add(p.score > prev.scores[i] ? 'score-up' : 'score-down');
    if (UI?.countUp && el) safe(() => UI.countUp(el, prev.scores[i], p.score, 900));
  });
}

/* Bug 2 : app.js redessine #app par innerHTML à chaque coup ; images (écus, puces, plaques) et fonds
   étaient recréés puis décodés de nouveau (clignement, surtout sur WebKit). Le rendu frais sert de
   modèle : l'écran déjà affiché est mis à jour sur place (panel.morph) puis remis dans #app, dans la
   même tâche (aucune image peinte entre les deux). Les nœuds inchangés restent les mêmes. */
let liveMain = null;
function adopt() {
  const app = $app();
  const fresh = app?.firstElementChild;
  if (!fresh || !fresh.classList.contains('game')) {
    liveMain = null;
    return;
  }
  if (liveMain && liveMain !== fresh && !liveMain.isConnected) {
    try {
      panel.morph(liveMain, fresh);
      app.replaceChild(liveMain, fresh);
    } catch (e) {
      console.warn('[jeu] morph', e);
      liveMain = fresh;
      return;
    }
  }
  liveMain = app.firstElementChild;
}

/* Aucun texte ne déborde (pas d'ellipse) : un texte trop long pour sa boîte est réduit jusqu'à
   data-fit (px), puis passe à la ligne s'il le faut encore. */
function fitText(root = liveMain) {
  if (!root) return;
  const els = [...root.querySelectorAll('[data-fit]')];
  for (const el of els) {
    el.style.fontSize = '';
    el.style.whiteSpace = '';
    el.style.overflowWrap = '';
  }
  for (const el of els) {
    if (!el.clientWidth) continue;
    const min = parseFloat(el.dataset.fit) || 10;
    for (let k = 0; k < 4 && el.scrollWidth > el.clientWidth + 0.5; k++) {
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs <= min) {
        el.style.whiteSpace = 'normal';
        el.style.overflowWrap = 'anywhere';
        break;
      }
      el.style.fontSize = `${Math.max(min, Math.floor(fs * (el.clientWidth / el.scrollWidth) * 4) / 4 - 0.25)}px`;
    }
  }
}
let fitT = 0;
addEventListener('resize', () => {
  clearTimeout(fitT);
  fitT = setTimeout(() => document.body.dataset.screen === 'game' && fitText(), 60);
});
addEventListener('dk:layout', () => requestAnimationFrame(() => fitText()));
document.fonts?.addEventListener?.('loadingdone', () => document.body.dataset.screen === 'game' && fitText());

export function after(g, core) {
  coreRef = core;
  adopt();
  fitText();
  const prev = seen && seen.id === g.id ? seen : null;
  syncDice(g, core);
  animateScores(g, prev);
  flyToSlots(g, prev);
  flyFrom = new Map();
  seen = { id: g.id, turnKey: `${g.current}:${g.round}`, scores: g.players.map((p) => p.score), kept: keptDiceOf(g).length };
}

/* ------------------------------------------------------------------ */
/* Contrat E : onAct, settle, leave, busyUntil                         */
/* ------------------------------------------------------------------ */

export function onAct() {
  picking = null;
  // positions des dés choisis avant que le coup ne les range dans les cases
  const g = coreRef?.getGame?.();
  if (!g || !g.virtual || !dvReady || flyFrom.size) return;
  for (const c of G.selectionColors(g)) {
    const w = safe(() => DV.where?.(c), null);
    if (w) flyFrom.set(c, w);
  }
}

export function settle() {
  settling = true;
  if (hold) cancelHold(false);
  pendingThrow = null;
}

export function leave() {
  liveMain = null;
  if (hold) cancelHold(false);
  if (dvReady) safe(() => DV.sync(null));
  lastKey = null;
  lastView = null;
  seen = null;
}

export function busyUntil() {
  return dvReady ? safe(() => DV.busyUntil?.() ?? 0, 0) : 0;
}

/* ------------------------------------------------------------------ */
/* Relance tenue (PLAN 5) : appui > 220 ms ou glissé > 8 px sur la     */
/* plaque centrale = dés en main ; au lâcher, lancer avec la vitesse.  */
/* ------------------------------------------------------------------ */

const HOLD_MS = 220;
const HOLD_PX = 8;
const VEL_MS = 80;
let hold = null; // { id, x, y, x0, y0, timer, active, grabbed, samples, fn }
let eatClick = false;

function canHold(core) {
  const g = core.getGame();
  if (!g || !g.virtual || !core.isLocalTurn() || core.windowOpen()) return null;
  const c = centreAction(g, true);
  return c.on && c.fn ? c.fn : null;
}

// Échantillons du geste (prototype mobile final) : un par pointermove, 40 au plus.
function sample(e) {
  hold.samples.push({ t: e.timeStamp || performance.now(), x: e.clientX, y: e.clientY });
  if (hold.samples.length > 40) hold.samples.shift();
}

// Vitesse du doigt (px CSS/s) sur les ≈ VEL_MS dernières ms de mouvement avant le lâcher ; 0 si le doigt
// était arrêté depuis plus de VEL_MS. Fenêtre d'un seul échantillon (évènements espacés) : on prend
// l'échantillon précédent, jusqu'à 2 × VEL_MS. (Repris tel quel du prototype mobile final.)
function velocity(tUp) {
  const s = hold.samples;
  const last = s[s.length - 1];
  if (!last || tUp - last.t > VEL_MS) return { vx: 0, vy: 0 };
  let i = s.length - 1;
  while (i > 0 && last.t - s[i - 1].t <= VEL_MS) i--;
  if (i === s.length - 1 && i > 0 && last.t - s[i - 1].t <= 2 * VEL_MS) i--;
  const first = s[i];
  const dt = (last.t - first.t) / 1000;
  if (dt < 0.008) return { vx: 0, vy: 0 };
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

function holdUi(on) {
  document.getElementById('btn-roll')?.classList.toggle('is-holding', on);
  document.getElementById('shell')?.classList.toggle('grabbing', on);
}

/** Dés du prochain lancer : nombre et matières (couleurs encore en main, sans la sélection). */
function predictNext(g) {
  const styles = stylesOf(g);
  const sel = new Set(G.selectionColors(g));
  let colors = G.handColors(g);
  if (g.turn.roll) {
    colors = colors.filter((c) => !sel.has(c));
    if (!colors.length) colors = Array.from({ length: g.diceCount }, (_, c) => c);
  }
  const marks = marksOf(g);
  return { count: colors.length, styles: colors.map((c) => styles[c] ?? 'bone'), marks: colors.map((c) => marks[c] ?? null) };
}

/** Aperçu : les dés choisis rejoignent les cases pendant la prise. */
function previewSlots(g) {
  const app = $app();
  const styles = stylesOf(g);
  const empty = [...(app?.querySelectorAll('.slots .slot:not(.filled)') ?? [])];
  g.turn.selection.forEach((d, k) => {
    const slot = empty[k];
    if (!slot || typeof d !== 'object') return;
    slot.classList.add('filled', 'preview');
    slot.innerHTML = die2d(d.v, styles[d.c] ?? 'bone', 'slot-die in-slot', markOpt(marksOf(g), d.c));
  });
}

function enterHand() {
  if (!hold || hold.active || !coreRef) return;
  clearTimeout(hold.timer);
  const core = coreRef;
  const fn = canHold(core);
  if (!fn || !dvReady || typeof DV.grab !== 'function') {
    hold = null;
    return;
  }
  hold.active = true;
  hold.fn = fn;
  const g = core.getGame();
  onAct(); // positions des dés choisis, pour le vol vers les cases au lâcher
  const nx = predictNext(g);
  hold.grabbed = !!safe(() => DV.grab({ count: nx.count, styles: nx.styles, marks: nx.marks, x: hold.x, y: hold.y }), false);
  if (hold.grabbed) {
    previewSlots(g);
    try {
      navigator.vibrate?.(10);
    } catch {
      /* silencieux */
    }
  }
  holdUi(true);
}

function cancelHold(redraw = true) {
  if (!hold) return;
  const h = hold;
  hold = null;
  clearTimeout(h.timer);
  const btn = document.getElementById('btn-roll');
  try {
    if (btn?.hasPointerCapture(h.id)) btn.releasePointerCapture(h.id);
  } catch {
    /* déjà relâché */
  }
  holdUi(false);
  if (!h.active) return;
  eatClick = true;
  if (h.grabbed) safe(() => DV.cancelGrab?.());
  flyFrom = new Map();
  if (redraw && coreRef) {
    settling = true; // le lancer d'avant revient tel quel
    lastKey = null;
    coreRef.render();
  }
}

function onPointerDown(e) {
  const btn = e.target.closest?.('#btn-roll');
  if (!btn || hold || e.button !== 0 || !e.isPrimary || btn.disabled || !coreRef || !canHold(coreRef)) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, active: false, grabbed: false, samples: [] };
  sample(e);
  try {
    btn.setPointerCapture(e.pointerId);
  } catch {
    /* pointeur déjà relâché */
  }
  hold.timer = setTimeout(enterHand, HOLD_MS);
}

function onPointerMove(e) {
  if (!hold || e.pointerId !== hold.id) return;
  hold.x = e.clientX;
  hold.y = e.clientY;
  sample(e);
  if (!hold.active) {
    if (Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > HOLD_PX) enterHand();
    return;
  }
  if (hold.grabbed) safe(() => DV.moveHand(e.clientX, e.clientY));
}

function onPointerUp(e) {
  if (!hold || e.pointerId !== hold.id) return;
  clearTimeout(hold.timer);
  if (!hold.active) {
    hold = null; // appui court : le clic qui suit lance normalement
    return;
  }
  hold.x = e.clientX;
  hold.y = e.clientY;
  const prev = hold.samples[hold.samples.length - 1]; // le lâcher ne compte que s'il a bougé
  if (!prev || prev.x !== e.clientX || prev.y !== e.clientY) sample(e);
  const v = velocity(e.timeStamp || performance.now());
  const { fn, grabbed } = hold;
  hold = null;
  eatClick = true;
  holdUi(false);
  const core = coreRef;
  if (!core || !canHold(core) || !grabbed) {
    if (grabbed) safe(() => DV.cancelGrab?.());
    core?.render();
    return;
  }
  pendingThrow = v;
  if (!core.act(G[fn])) {
    pendingThrow = null;
    safe(() => DV.cancelGrab?.());
    core.render();
  }
}

function onPointerCancel(e) {
  if (hold && e.pointerId === hold.id) cancelHold();
}

document.addEventListener('pointerdown', onPointerDown);
// suivi sur window (capture) : le glissé continue même si la capture du pointeur est perdue en route
// (#app redessiné pendant la prise, par exemple) — comme le prototype mobile final.
window.addEventListener('pointermove', onPointerMove, true);
window.addEventListener('pointerup', onPointerUp, true);
window.addEventListener('pointercancel', onPointerCancel, true);
document.addEventListener('contextmenu', (e) => {
  if (hold) e.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && hold) cancelHold();
});
// Échap pendant la prise : rien n'est lancé (avant la fermeture des fenêtres d'app.js)
window.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && hold) {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancelHold();
    }
  },
  true
);
// Le clic qui conclut une prise (lâcher, ou Échap puis lâcher) ne lance pas une seconde fois.
window.addEventListener(
  'click',
  (e) => {
    if (eatClick && e.detail !== 0) {
      eatClick = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  true
);
window.addEventListener('pointerdown', () => (eatClick = false), true);

// Disposition ou taille changée : la zone des dés a bougé, DiceView la relit (même clé, sans animation).
let resizeT = 0;
function rezone() {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    const g = coreRef?.getGame?.();
    if (!dvReady || !lastView || !g || !g.virtual || document.body.dataset.screen !== 'game') return;
    const zoneEl = $app()?.querySelector('[data-dice-zone]');
    if (zoneEl) safe(() => DV.sync({ ...lastView, zoneEl, animate: false, force: false }));
  }, 120);
}
addEventListener('resize', rezone);
addEventListener('dk:layout', rezone);

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  'game-roll': (_el, core) => core.act(G.rollDice),
  'game-reroll': (_el, core) => core.act(G.keepAndReroll),
  'game-bank': (_el, core) => core.act(G.bank),
  'game-farkle': (_el, core) => modals.farkleOrRescue(core),
  'game-clear': (_el, core) => core.act(G.clearSelection),
  'game-toggle': (el, core) => core.act(G.toggleRolled, Number(el.dataset.c)),
  'game-keep': (el, core) => core.act(G.addDie, Number(el.dataset.v), el.dataset.c === undefined ? undefined : Number(el.dataset.c)),
  'game-unkeep': (el, core) => {
    const i = Number(el.dataset.i);
    if (!Number.isNaN(i)) core.act(G.removeDie, i);
  },
  'game-pick': (el, core) => {
    picking = Number(el.dataset.c);
    core.render();
  },
  'game-pick-cancel': (_el, core) => {
    picking = null;
    core.render();
  },
  'game-power': (el, core) => modals.openPower(core, el.dataset.id),
  'game-bareme': (_el, core) => panel.openBareme(core),
  'game-profile': (el, core) => panel.openProfile(core, Number(el.dataset.i)),
};
