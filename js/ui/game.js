// Écran de jeu : rangée des scores, zone des dés (dés de l'app ou pavé des vrais dés), dés gardés,
// pouvoirs, actions, relance tenue. Rendu simple sur les composants de css/app.css ; la mise en page
// propre à l'écran va dans css/game.css.
// Duel en ligne (game.online, js/ui/online.js) : compte à rebours sur la case du joueur qui joue, bandeau sur le
// tapis (connexion perdue, délais dépassés) ; ni Annuler, ni Trou de bite, ni vidage de la sélection (le serveur ne
// connaît que lancer, garder un dé, relancer, encaisser, rien ne marque, et Fion). Fion (PROTO 3) : bouton chez les
// deux joueurs exactement pendant la fenêtre du serveur (game.online.fion = { openAt, closeAt }), quoi qu'il y ait
// de choisi ; tant qu'elle n'est pas refermée, le lanceur peut choisir des dés mais ses boutons attendent.
// Bots (dés de l'app) : ils crient « Fion » d'ici (watchCry), au moment que donne js/bot.js après l'arrêt des dés.
// Partie reçue d'une table : tout s'affiche à travers G.tidy (aucune chaîne ne peut porter de HTML, hors noms échappés).
// Provocations (js/ui/taunts.js) : en duel, bouton à la place d'Annuler ; à une table (core.live), bouton dans la case
// libre à droite du menu (Annuler reste) ; leurs bulles s'ancrent sur [data-taunt-seat] (index du joueur).
//
// Contrat avec app.js : render(game, core) -> html, after(game, core), actions { 'game-*' },
// onAct(), settle(), leave(), busyUntil() (fin du lancer affiché, les bots attendent), rollsShown().
//
// Repères stables (tools/check/flows.cjs, tools/check/ui.cjs) :
//   [data-dice-zone]   zone des dés ; .is-rolling pendant un lancer
//   [data-toast-anchor] haut de la zone des dés : les toasts s'y posent
//   dés du lancer      button.die[data-act="game-toggle"][data-c][data-v], data-key="d<couleur>"
//   #btn-roll #btn-bank #btn-undo #btn-farkle (vrais dés), #game-burger (data-act="menu-open")
import * as G from '../game.js';
import { POWERS } from '../powers.js';
import { SCORE_TABLE } from '../rules.js';
import * as BOT from '../bot.js';
import { marksFor, dieLook, dieWord, styleOf, AFFINITY } from '../dice-styles.js';
import * as V3 from './dice3d.js';
import { dieHtml, showFace } from './die.js';
import * as modals from './modals.js';
import { powerBadge } from './power-icons.js';
import { lys, pennant, frameHtml, drawFrames } from './art.js';
import { headHtml } from '../heads.js';
import * as CUI from './campaign.js';
import { strikeLabel } from './camp/fight.js';
import * as C from '../campaign/engine.js';
import { isDesk, isWide } from './wide.js';
import { logHtml } from './ranking.js';
import { clockHtml, bandHtml, isOnlineGame } from './online.js';
import * as taunts from './taunts.js';
import * as tuto from './tuto.js';

const $app = () => document.getElementById('app');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROLL_MS = 1000;

/* ------------------------------------------------------------------ */
/* État local de la vue                                                */
/* ------------------------------------------------------------------ */

let picking = null; // vrais dés, mode pouvoirs : couleur du dé dont on choisit la face
let settling = false; // prochain rendu après une annulation : dés reposés sans animation
let lastKey = null; // clé du dernier lancer affiché
let rollEnd = 0; // fin du lancer affiché (ms)
let wait3d = null; // clé du lancer 3D qui attend la fin de la mise de côté : ses dés HTML restent cachés
let warned3d = false;
const rethrows = new Map(); // clé -> lancers 3D refaits faute de cubes (lancer remplacé, écran redimensionné)
let rollTimer = 0;
let rolls = 0; // lancers affichés (window.__dk.rollsShown)
let coreRef = null;

/* ------------------------------------------------------------------ */
/* Dés                                                                 */
/* ------------------------------------------------------------------ */

/** Pouvoir porté par chaque dé du joueur courant (mode Pouvoirs), sinon null. */
const gameOf = (core) => G.tidy(core.getGame()); // état sûr à écrire dans du HTML
/** L'app tutoie ; la Campagne garde le « vous ». */
const say = (g, tu, vous) => (g.campaign ? vous : tu);
const marksOf = (g) => marksFor(g, g.current);
/** Aspect affiché d'un dé : matière (dés de l'app) ou teinte (vrais dés) s'il porte un pouvoir, ivoire sinon. */
const tintOf = (g, c) => (c != null && (marksOf(g)[c] || (g.campaign && !g.virtual)) ? dieLook(g, c, g.current) : null);
/** Ordre d'affichage : les dés à pouvoir en haut, les ordinaires en bas (tri stable). */
const poweredFirst = (marks, colorOf) => (a, b) => (marks[colorOf(b)] ? 1 : 0) - (marks[colorOf(a)] ? 1 : 0);

/** Dés de l'app mis de côté pendant le tour, puis la sélection en cours (sortie du lancer, à retoucher pour la reprendre). */
function keptDiceOf(g) {
  let kept = (g.turn.aside ?? []).flatMap((grp) => grp.dice.map((v, k) => ({ v, c: grp.colors ? grp.colors[k] : null })));
  if (g.turn.roll) {
    const info = G.selectionInfo(g);
    const deadVals = info.valid ? [] : info.dead.slice();
    for (const d of g.turn.selection) {
      if (typeof d !== 'object') continue;
      const k = deadVals.indexOf(d.v);
      if (k >= 0) deadVals.splice(k, 1);
      kept.push({ v: d.v, c: d.c, pick: true, bad: k >= 0 });
    }
  }
  if (kept.length > g.diceCount) kept = kept.slice(kept.length - (kept.length % g.diceCount || g.diceCount));
  return kept;
}

/** Place d'un dé lancé sur le tapis : un peu de travers et décalé, comme jeté (même lancer = même place). */
function scatter(seed, c) {
  let h = 2166136261;
  for (const ch of `${seed}#${c}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (k) => (((h >>> (k * 5)) & 1023) / 1023) * 2 - 1; // -1 … 1
  return `style="--rot:${(r(0) * 13).toFixed(1)}deg;--dx:${(r(1) * 7).toFixed(1)}%;--dy:${(r(2) * 7).toFixed(1)}%"`;
}

/** Dé posé là où son cube 3D s'est arrêté (fractions de la zone des dés, angle en degrés). */
const placedStyle = (p) => `style="--x:${p.x.toFixed(4)};--y:${p.y.toFixed(4)};--rot:${p.rot.toFixed(1)}deg"`;

/** Dés de l'app : le lancer (à toucher pour garder), ou les dés en main avant de lancer / pendant la prise. */
function appDice(core, g, interactive) {
  const marks = marksOf(g);
  // tapis vide avant le lancer : une devise gravée dans le cuir
  if (!g.turn.roll) return `<p class="mat-motto" aria-hidden="true"><span class="mm-rule"></span>${lys('mm-lys')}<span class="mm-rule"></span><b>${say(g, 'Tente', 'Tentez')}<br>le sort</b></p>`;
  const chosen = new Set(G.selectionColors(g));
  const seed = rollKey(g);
  const at = V3.placed(seed); // lancer 3D posé : chaque dé sur son cube
  // tablette et ordinateur : un anneau frère de chaque dé posé, à sa place, visible quand le dé a le focus clavier
  // (le dé reste invisible au-dessus de son cube ; css/wide-game.css). Rien sur téléphone : DOM inchangé.
  const ring = at && isWide();
  // rien ne marque : le dé qui peut sauver le tour (Sorcière, Ange gardien), touché, propose son pouvoir (aucun indice à l'écran)
  const saves = interactive && !G.rollScores(g) ? new Map(G.rescues(g).filter((r) => r.c != null && r.id !== 'mendiant').map((r) => [r.c, r])) : new Map();
  const dice = g.turn.roll
    .filter((d) => !chosen.has(d.c))
    .sort(poweredFirst(marks, (d) => d.c))
    .map((d) => {
      const save = saves.get(d.c);
      const pos = at?.has(d.c) ? placedStyle(at.get(d.c)) : scatter(seed, d.c);
      const html = dieHtml(d.v, {
        color: tintOf(g, d.c),
        mark: marks[d.c],
        tag: 'button',
        key: `d${d.c}`,
        cls: V3.shows(seed, d.c, d.v) ? 'in3d' : '',
        attrs: save
          ? `${pos} data-act="game-rescue" data-id="${save.id}" data-c="${d.c}" aria-label="Dé ${dieWord(g, d.c)}"`
          : `${pos} data-act="game-toggle" data-c="${d.c}" aria-pressed="false" aria-label="Garder ${d.v}${marks[d.c] ? ` (dé ${dieWord(g, d.c)})` : ''}"${interactive ? '' : ' disabled'}`,
      });
      return ring && at.has(d.c) ? `${html}<span class="die-ring" data-key="r${d.c}" ${pos} aria-hidden="true"></span>` : html;
    })
    .join('');
  return dice;
}

/** Vrais dés : sélection posée, puis le pavé des faces (ou des couleurs en mode pouvoirs). */
function realZone(core, g) {
  const t = g.turn;
  const info = G.selectionInfo(g);
  const powered = G.isPowers(g);
  const full = !G.canAddDie(g);
  const marks = marksOf(g);
  const dead = info.dead.slice();
  const tray = t.selection
    .map((d, i) => {
      const v = typeof d === 'number' ? d : d.v;
      const c = typeof d === 'number' ? null : d.c;
      const k = dead.indexOf(v);
      const bad = !info.valid && k >= 0;
      if (bad) dead.splice(k, 1);
      return dieHtml(v, {
        color: tintOf(g, c),
        mark: c != null ? marks[c] : null,
        tag: 'button',
        cls: `kept${bad ? ' is-bad' : ''}`,
        attrs: `data-act="game-unkeep" data-i="${i}" aria-label="Retirer le ${v}${c == null ? '' : ` (dé ${dieWord(g, c)})`}"`,
      });
    })
    .join('');
  let pad;
  let prompt;
  if (!powered) {
    pad = [1, 2, 3, 4, 5, 6].map((v) => dieHtml(v, { tag: 'button', cls: 'pad-die', attrs: `data-act="game-keep" data-v="${v}" aria-label="Garder un ${v}"${full ? ' disabled' : ''}` })).join('');
    const again = t.diceLeft === 1 ? 'le dernier dé' : `${t.diceLeft} dés`;
    prompt = t.rolls === 0
      ? say(g, `Lance tes ${core.plural(t.diceLeft, 'dé')}, puis touche les faces gardées`, `Lancez vos ${core.plural(t.diceLeft, 'dé')}, puis touchez les faces gardées`)
      : say(g, `Relance ${again}, puis touche les faces gardées`, `Relancez ${again}, puis touchez les faces gardées`);
  } else if (picking !== null) {
    const pw = G.powerOf(g, g.current, picking);
    pad = [1, 2, 3, 4, 5, 6].map((v) => dieHtml(v, { color: tintOf(g, picking), mark: marks[picking], tag: 'button', cls: 'pad-die', attrs: `data-act="game-keep" data-v="${v}" data-c="${picking}" aria-label="Face ${v}"` })).join('');
    prompt = `Dé ${dieWord(g, picking)} : quelle face ?${pw ? ` (${core.esc(POWERS[pw.id].short)})` : ''}`;
  } else if (g.campaign) {
    // Campagne, vrais dés : le noir, le gris et le jaune un par un (ils peuvent porter un pouvoir),
    // les dés ordinaires par leur face
    const free = G.handColors(g).filter((c) => !G.selectionColors(g).includes(c));
    const special = free.filter((c) => c in AFFINITY);
    const plain = free.filter((c) => !(c in AFFINITY));
    pad =
      special
        .map((c) => {
          const pw = G.powerOf(g, g.current, c);
          return dieHtml(1 + (c % 6), { color: tintOf(g, c), mark: pw?.id ?? null, tag: 'button', cls: `pad-die pick${pw && G.powerSpent(g, g.current, pw.id) ? ' spent' : ''}`, attrs: `data-act="game-pick" data-c="${c}" aria-label="Dé ${dieWord(g, c)}${pw ? ` (${POWERS[pw.id].short})` : ''}"${full ? ' disabled' : ''}` });
        })
        .join('') +
      (plain.length ? `<span class="pad-sep" aria-hidden="true"></span>${[1, 2, 3, 4, 5, 6].map((v) => dieHtml(v, { tag: 'button', cls: 'pad-die', attrs: `data-act="game-keep" data-v="${v}" data-c="${plain[0]}" aria-label="Garder un ${v} (dé ordinaire)"${full ? ' disabled' : ''}` })).join('')}` : '');
    prompt = special.length && plain.length ? 'Touchez vos dés de couleur gardés, ou la face des dés ordinaires' : special.length ? 'Touchez vos dés de couleur gardés' : 'Touchez les faces gardées';
  } else {
    // seuls les dés encore sur la table : un dé gardé (ce lancer ou avant) sort du pavé
    pad = Array.from({ length: g.diceCount }, (_, c) => c).filter((c) => G.handColors(g).includes(c) && !G.selectionColors(g).includes(c)).sort(poweredFirst(marks, (c) => c)).map((c) => {
      const pw = G.powerOf(g, g.current, c);
      const spent = pw && G.powerSpent(g, g.current, pw.id);
      return dieHtml(1 + (c % 6), {
        color: tintOf(g, c),
        mark: pw?.id ?? null,
        tag: 'button',
        cls: `pad-die pick${spent ? ' spent' : ''}`,
        attrs: `data-act="game-pick" data-c="${c}" aria-label="Dé ${dieWord(g, c)}${pw ? ` (${POWERS[pw.id].short})` : ''}"${full ? ' disabled' : ''}`,
      });
    }).join('');
    prompt = 'Touche chaque dé gardé : à pouvoir ou ordinaire';
  }
  return `<div class="cluster real-tray ${t.selection.length ? '' : 'empty'}">${tray || `<p class="hint tray-prompt">${prompt}</p>`}${
    picking !== null ? `<button class="icon-btn tray-x" type="button" data-act="game-pick-cancel" aria-label="Choisir un autre dé">${core.ico('close')}</button>` : ''
  }</div>
    <div class="cluster pad ${powered && picking === null ? 'colors' : 'faces'}" role="group" aria-label="Dés gardés">${pad}</div>`;
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

function scoreboard(core, g) {
  const queue = G.lastTurnQueue(g);
  const me = core.mySeat();
  const duel = g.players.length === 2;
  const online = isOnlineGame(g);
  const anchors = online || taunts.tableOn(core); // cases où montent les bulles des provocations
  const items = g.players
    .map((p, i) => {
      const on = i === g.current;
      const last = queue.includes(i) && !on;
      // drapeau « a commencé », bot et « toi » : posés sur l'écusson (le nom garde toute la largeur) ; en double
      // dans le nom, pour les cases sans écusson (7 joueurs et plus, css/game.css)
      const start = i === g.starter ? `<span class="score-start" title="A commencé">${core.ico('star')}</span>` : '';
      const bot = p.bot ? core.ico('bot', 'score-bot') : '';
      const mine = i === me ? '<span class="score-me">toi</span>' : '';
      const name = `<span class="score-name">${start}${bot}<span class="score-n">${core.esc(p.name)}</span>${mine}</span>`;
      const crest = headHtml(core.headOf(p), `score-crest${on ? ' on' : ''}`).replace(/<\/span>$/, `${start}${bot}${mine}</span>`);
      return `<button class="score ${on ? 'is-current' : ''} ${last ? 'is-last' : ''}${duel ? ` duel-${i ? 'r' : 'l'}` : ''}" type="button" data-key="p${i}" data-act="game-profile" data-i="${i}"${anchors ? ` data-taunt-seat="${i}"` : ''} ${on ? 'aria-current="true"' : ''} aria-label="${core.esc(p.name)}${i === g.starter ? ' (a commencé)' : ''}, ${core.fmt(p.score)} points${last ? ', dernier tour' : ''}">
        ${crest}<span class="score-txt">${name}<span class="score-pts" data-pts="${p.score}">${core.fmt(p.score)}</span></span>${clockHtml(core, g, i)}
      </button>`;
    });
  // à deux : face à face, le fanion « VS » suspendu au-dessus du tapis
  const board = duel ? `${items[0]}<span class="duel-vs">${pennant('VS')}</span>${items[1]}` : items.join('');
  return `<header class="game-top">
    <button id="game-burger" class="icon-btn" type="button" data-act="menu-open" aria-haspopup="dialog" aria-label="Menu de la partie">${core.ico('menu')}</button>
    ${online ? '' : taunts.openButton(core, 'tt-top')}
    ${`<p class="goal" aria-label="${g.finalRound ? 'Dernier tour' : `Objectif ${core.fmt(g.target)} points`}">${lys('goal-lys')}${g.finalRound ? '<span class="goal-last">Dernier tour</span>' : `<span class="goal-k">Objectif</span> <span class="goal-v num">${core.fmt(g.target)}</span>`}${lys('goal-lys')}</p>`}
    <button class="icon-btn sel-open" type="button" data-act="game-bareme" aria-haspopup="dialog" aria-label="Barème des points">${core.ico('book')}</button>
    ${online ? taunts.openButton(core) || '<span class="icon-btn ol-no-undo" aria-hidden="true"></span>' : `<button id="btn-undo" class="icon-btn" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}</button>`}
  </header>
  <div class="scores${duel ? ' is-duel' : ''}" aria-label="Scores">${board}</div>`;
}

/** Pouvoirs du joueur qui joue ; à une table partagée, ceux du joueur de cet appareil (toujours en vue). */
function powerChips(core, g) {
  if (!G.isPowers(g)) return '';
  const me = core.mySeat();
  const who = me ?? g.current;
  // même ordre que les dés : noir, gris, jaune
  const list = (g.players[who].powers ?? []).slice().sort((a, b) => (a.c ?? 9) - (b.c ?? 9));
  if (!list.length) return '';
  const own = me != null;
  const live = who === g.current && core.isLocalTurn();
  return `<section class="powers${own ? ' is-mine' : ''}${live ? '' : ' is-idle'}" style="--n:${Math.min(list.length, 3)}" aria-label="${own ? say(g, 'Tes pouvoirs', 'Vos pouvoirs') : `Pouvoirs de ${core.esc(g.players[who].name)}`}">${list
    .map((pw) => {
      const spent = G.powerSpent(g, who, pw.id);
      const ready = !spent && live && g.virtual && g.turn.roll && (pw.id === 'fortune' || (['tricheur', 'heraut', 'plombe'].includes(pw.id) && !!G.rolledDieOf(g, pw.id)));
      return `<button class="chip pw-chip ${spent ? 'spent' : ''} ${ready ? 'ready' : ''}" type="button" data-key="${pw.id}" data-act="game-power" data-id="${pw.id}" data-seat="${who}" aria-label="${core.esc(POWERS[pw.id].name)}, dé ${dieWord(g, pw.c, who)}${spent ? ', utilisé' : ''}">${powerBadge(pw.id, dieLook(g, pw.c, who), '22px')}<span class="pwc-n">${core.esc(POWERS[pw.id].short)}</span></button>`;
    })
    .join('')}</section>`;
}

/** Ordinateur : journal des tours (le plus récent en haut, par manche), dans la rangée élastique de la colonne de
 *  droite. Rendu sur ordinateur seulement (DOM du téléphone et de la tablette inchangé) ; pas en campagne. */
function gameLog(core, g) {
  if (g.campaign || !isDesk()) return '';
  const log = logHtml(core, g, { limit: 120 });
  return `<section class="card game-log" data-key="log" aria-label="Journal de la partie">
      <h2 class="gl-title">Journal</h2>
      <div class="gl-scroll">${log || '<p class="gl-empty">Aucun tour joué.</p>'}</div>
    </section>`;
}

function deadMessage(dead) {
  if (!dead.length) return '';
  if (dead.length === 1) return `Le ${dead[0]} ne marque pas`;
  return `Ces dés ne marquent pas : ${dead.join(', ')}`;
}

/** Action principale : lancer, relancer, tout relancer, ou « rien ne marque » (dés de l'app). */
function centreAction(g, local, held) {
  const t = g.turn;
  const info = G.selectionInfo(g);
  const after = G.diceAfterKeep(g);
  if (g.virtual && !t.roll) return { act: 'game-roll', fn: 'rollDice', label: 'Lancer', sub: `${t.diceLeft} dés`, on: local };
  if (g.virtual && !G.rollScores(g)) return { act: 'game-farkle', fn: null, label: 'Rien ne marque', sub: held ? HELD : t.points ? `perd ${t.points}` : 'tour perdu', on: local && !held, danger: true };
  const all = info.valid && t.selection.length === t.diceLeft;
  return { act: 'game-reroll', fn: 'keepAndReroll', label: all ? 'Tout relancer' : 'Relancer', sub: held ? HELD : info.valid ? `${after} dé${after > 1 ? 's' : ''}` : '', on: local && info.valid && !held };
}
const HELD = 'après le Fion'; // duel : les boutons du lanceur attendent la fin de la fenêtre

/** Duel : fenêtre du Fion sur ce lancer (heures locales, posées par js/online.js), ou null une fois refermée. */
function fionWindow(g) {
  const f = g.online?.fion;
  if (!f || !g.turn.roll || !(Date.now() < f.closeAt)) return null;
  return { open: Date.now() >= f.openAt, next: Date.now() >= f.openAt ? f.closeAt : f.openAt };
}
// duel : lancer sur lequel cette place a déjà touché Fion à tort (g.last s'efface au premier dé choisi)
let fionLost = null;

export function render(state, core) {
  const g = G.tidy(state);
  const t = g.turn;
  const cur = g.players[g.current];
  const local = core.isLocalTurn();
  const virtual = !!g.virtual;
  const powered = G.isPowers(g);
  const duel = isOnlineGame(g);
  // en ligne : pas de Trou de bite (décision D6 du plan matchmaking) ; Fion depuis PROTO 2 (fionDuel, plus bas)
  const tdbOn = !duel && G.canTdb(g);
  // règles orales : « Trou de bite » ou « Fion », le premier qui le dit
  const oral = duel ? null : tdbOn ? 'tdb' : G.canFion(g) || G.canCallFion(g) ? 'fion' : null;
  // duel : « Fion » chez les deux tant que la fenêtre du serveur est ouverte, paire ou non (rien n'est révélé),
  // quoi qu'il y ait de choisi ; retiré pour qui vient de le toucher à tort sur ce lancer
  const mySeat = g.online?.seat;
  if (duel && g.last?.type === 'fion' && g.last.wrong && g.last.by === mySeat) fionLost = rollKey(g);
  const fionWin = duel ? fionWindow(g) : null;
  const fionDuel = !!fionWin?.open && fionLost !== rollKey(g);
  const held = !!fionWin && local; // le lanceur choisit ses dés, ses boutons attendent
  const info = G.selectionInfo(g);
  if (picking !== null && (!powered || virtual || !G.colorFree(g, picking))) picking = null;
  const dead = virtual && t.roll && !G.rollScores(g);
  const pending = G.pendingPoints(g);
  const c = centreAction(g, local, held);
  const kept = keptDiceOf(g);

  // ligne d'aide : points de la sélection, ou consigne utile
  let selText;
  let selCls = '';
  if (t.selection.length) {
    if (info.valid) {
      selText = `+${core.fmt(info.points)} ${info.combos.map((x) => core.esc(x.label)).join(' + ')}${info.tags?.length ? ` (${info.tags.map(core.esc).join(', ')})` : ''}`;
      selCls = 'combo';
    } else {
      selText = deadMessage(info.dead);
      selCls = 'invalid';
    }
  } else if (virtual && tdbOn) {
    selText = '2, 2, 4, 4, 6, 6 : le premier qui le dit !';
    selCls = 'tdb';
  } else if (virtual && oral === 'fion') {
    selText = g.campaign ? 'Une paire sur 3 dés : le premier qui le dit !' : 'Une paire ? Le premier qui crie « Fion »… à tort, ça coûte';
    selCls = 'tdb';
  } else if (fionDuel) {
    selText = `Une paire ? Le premier qui touche Fion… À tort : ${g.current === mySeat ? 'tour perdu' : `−${core.fmt(G.FION_WRONG)}`}`;
    selCls = 'tdb ol-fion-tip';
  } else if (held) {
    selText = 'Trois dés : un instant, un Fion est possible.';
    selCls = 'tdb ol-fion-tip';
  } else if (cur.bot) selText = `${core.esc(cur.name)} ${t.roll ? 'réfléchit…' : 'prend les dés…'}`;
  else if (!local && (core.live.active || duel)) selText = `${core.esc(cur.name)} joue${virtual ? '…' : ' sur son appareil…'}`;
  else if (dead) {
    const save = G.rescues(g).some((r) => r.c != null && r.id !== 'mendiant');
    selText = !save && powered && modals.hasPlayablePower(g) ? `Rien ne marque. Un pouvoir peut ${say(g, 'te', 'vous')} sauver.` : `Rien ne marque. ${t.points ? `${core.fmt(t.points)} points perdus.` : 'Tour perdu.'}`;
    selCls = 'invalid';
  } else if (virtual) selText = !t.roll ? say(g, 'Lance les dés', 'Lancez les dés') : t.rolls === 0 ? say(g, 'Garde un 1, un 5 ou une combinaison', 'Gardez un 1, un 5 ou une combinaison') : '';
  else selText = ''; // vrais dés : la consigne est déjà sur le plateau

  const marks = marksOf(g);
  const keptRow = kept
    .map((d, i) =>
      d.pick
        ? `<button class="kept-pick${d.bad ? ' is-bad' : ''}" type="button" data-act="game-toggle" data-c="${d.c}" data-key="p${d.c}" aria-pressed="true" aria-label="Reprendre le ${d.v}"${local ? '' : ' disabled'}>${dieHtml(d.v, { color: tintOf(g, d.c), mark: marks[d.c], cls: 'kept-die is-picked', attrs: `data-c="${d.c}"` })}</button>`
        : dieHtml(d.v, { color: tintOf(g, d.c), mark: d.c != null ? marks[d.c] : null, key: `k${i}`, cls: 'kept-die', attrs: d.c == null ? '' : `data-c="${d.c}"` })
    )
    .join('');
  const rolling = Date.now() < rollEnd;
  const rk = rollKey(g);
  const on3d = virtual && !!t.roll && (V3.flying(rk) || !!V3.placed(rk));
  const zone = virtual ? appDice(core, g, local) : realZone(core, g);
  // dés de l'app rangés en grille équilibrée : 4 -> 2 × 2, 5 et 6 -> 3 par rangée
  const nDice = virtual ? (zone.match(/class="die[ "]/g) || []).length : 3;
  const cols = [1, 1, 2, 3, 2, 3, 3][nDice] ?? 3;
  const canClear = t.selection.length > 0 && local && !(virtual && dead);
  // « Trou de bite » : bouton en vue quand les dés de l'app font 2-2, 4-4, 6-6 ; discret avec les vrais dés
  const tdbBtn = oral && virtual
    ? `<button class="chip tdb-btn is-on" type="button" data-act="game-oral">${oral === 'tdb' ? 'Trou de bite !' : 'Fion !'}</button>`
    : fionDuel
      ? `<button class="btn btn-primary ol-fion" type="button" data-act="game-fion" data-key="ol-fion"${core.online?.canFion?.() ? '' : ' disabled'}>Fion !</button>`
      : '';
  // vrais dés (hors campagne et duel) : le bouton reste toujours là ; la feuille dit ce qui s'applique
  const realOral = !virtual && !duel && !g.campaign && g.phase === 'playing';
  const tdbAct = (oral || realOral) && !virtual ? `<button id="btn-tdb" class="btn btn-secondary" type="button" data-act="game-oral">${g.campaign ? 'Cri de guerre' : 'Règles orales'}</button>` : '';
  // vrais dés, rien n'est encore joué : sans dés sous la main, la partie passe à ceux de l'app
  const appDiceBtn = local && G.canUseAppDice(g) ? `<button class="btn btn-ghost app-dice" type="button" data-act="game-app-dice">Pas de dés ? Joue avec ceux de l'app</button>` : '';
  // campagne : les points frappent l'ennemi (« Frapper », dégâts ou « frapper ou protéger » : js/ui/camp/fight.js)
  const bankT = g.campaign ? { ico: 'sword', ...strikeLabel(g, core, info.valid) } : { ico: 'purse', label: 'Encaisser', sub: held && info.valid ? HELD : info.valid ? `+${core.fmt(pending)}` : 'rien à encaisser' };

  return `
  <main class="screen game n${g.players.length}${duel ? ' is-online' : ''} ${cur.bot ? 'bot-turn' : ''} ${virtual ? 'mode-virtual' : 'mode-real'} ${powered ? 'mode-powers' : ''} ${picking !== null ? 'is-picking' : ''} ${dead ? 'is-dead' : ''} ${g.campaign ? `is-campaign${virtual ? '' : ' is-adventure-real'}` : ''}" data-dice="${g.diceCount}">
    ${g.campaign ? CUI.fightTop(g, core) : scoreboard(core, g)}
    ${powerChips(core, g)}
    <div class="table-area">
    ${bandHtml(core, g)}
    <section class="tray" aria-label="Dés" data-key="tray">
      ${frameHtml('cartouche', 'tray-frame')}
      <div class="tray-in" data-toast-anchor>
      <div class="cluster dice-zone ${virtual ? 'virtual' : 'real'}${rolling && !on3d ? ' is-rolling' : ''}${on3d ? ' is-placed' : ''}${V3.flying(rk) || (wait3d === rk && !!t.roll) ? ' is-3d' : ''}${virtual && V3.usable() ? ' gl' : ''}" data-dice-zone data-throw="${rolls % 2 ? 'r' : 'l'}" style="--cols:${cols}">${zone}</div>
      <div class="tray-foot">
        <div class="kept-row" aria-label="${core.plural(kept.length, 'dé')} mis de côté">${keptRow}</div>
        <p class="turn-pts"><span class="turn-k">Ce tour</span> <span class="turn-v num" data-pts="${t.points}">${core.fmt(t.points)}</span></p>
      </div>
      </div>
    </section>
    </div>
    <div class="sel-line">
      <p class="sel-text ${selCls}" aria-live="polite">${selText}</p>
      ${appDiceBtn}${tdbBtn}
      ${duel ? '<span class="icon-btn sel-clear ol-no-clear" aria-hidden="true"></span>' : `<button class="icon-btn sel-clear" type="button" data-act="game-clear" aria-label="Vider la sélection" ${canClear ? '' : 'disabled'}>${core.ico('close')}</button>`}
    </div>${gameLog(core, g)}
    <div class="actions">
      ${tdbAct}
      ${virtual ? '' : `<button id="btn-farkle" class="btn btn-danger" type="button" data-act="game-farkle" ${local ? '' : 'disabled'}>Rien ne marque<small>${t.points ? `perd ${core.fmt(t.points)}` : 'tour perdu'}</small></button>`}
      <button id="btn-bank" class="btn btn-secondary btn-lg btn-ico" type="button" data-act="game-bank" ${local && info.valid && !held ? '' : 'disabled'}>${core.ico(bankT.ico)}<span class="btn-t">${bankT.label}<small>${bankT.sub}</small></span></button>
      <button id="btn-roll" class="btn ${c.danger ? 'btn-danger' : 'btn-primary'} btn-lg btn-ico" type="button" data-act="${c.act}" ${c.on ? '' : 'disabled'}>${core.ico(c.danger ? 'close' : c.act === 'game-roll' ? 'dice' : 'reroll')}<span class="btn-t">${c.label}${c.sub ? `<small>${c.sub.replace(/(\d+)/, (m) => core.fmt(+m))}</small>` : '<small>choisir des dés</small>'}</span></button>
    </div>
  </main>`;
}

/* ------------------------------------------------------------------ */
/* Après le rendu : lancer affiché                                     */
/* ------------------------------------------------------------------ */

const rollKey = (g) => `${g.id}:${g.current}:${g.round}:${g.turn.rolls}:${g.turn.hotDice}:${g.turn.roll ? 'r' : 'h'}`;

/** Le lancer affiché est posé : déjà passé par after() (lancé ou posé), ni en vol, ni en attente de la mise de côté. */
function landed(g) {
  const rk = rollKey(g);
  return rk === lastKey && !V3.flying(rk) && wait3d !== rk && Date.now() >= busyUntil();
}

/* ---------- « Fion » crié par un bot (dés de l'app, hors duel et campagne) ---------- */

let cryTimer = 0;
let cryRoll = null; // { key, at } : lancer suivi, heure où ses dés se sont montrés (arrêt, dé rendu, face changée)
let hushNext = false; // coup annulé : les bots laissent passer le lancer rendu (sinon leur cri le reprendrait aussitôt)
let hushKey = null;

/** Rappelé à chaque rendu : js/bot.js dit quel bot crie sur ce lancer, et combien de temps après l'arrêt des dés. */
function watchCry(core) {
  clearTimeout(cryTimer);
  cryTimer = 0;
  const g = core.getGame();
  // les faces en font partie : une paire faite par un pouvoir (Héraut, Plombé) se découvre comme un nouveau lancer
  const key = g && `${rollKey(g)}:${g.seed}:${(g.turn?.roll ?? []).map((d) => d.v).join('')}`;
  if (hushNext) hushKey = key; // le lancer rendu par Annuler, et lui seul
  hushNext = false;
  if (!g?.virtual || g.online || !BOT.fionWait(g) || (core.testMode && window.__dk?.fast)) {
    cryRoll = null; // un dé est choisi : rendu, le bot reprend tout son temps
    return;
  }
  const { live } = core;
  if (g.host && g.host !== live.clientId && live.active) return; // table : l'appareil qui fait jouer les bots
  if (hushKey === key) return;
  const again = (ms) => (cryTimer = setTimeout(() => watchCry(core), ms));
  if (cryRoll?.key !== key) {
    if (!landed(g)) return void again(Math.max(60, busyUntil() - Date.now() + 30));
    cryRoll = { key, at: Date.now() };
  }
  const cry = BOT.fionCry(g);
  if (!cry) return;
  // une feuille est ouverte (quelqu'un répond déjà à « Qui l'a dit ? », lit les règles…) : le temps s'arrête
  if (core.windowOpen()) {
    cryRoll.at += 300;
    return void again(300);
  }
  const left = cryRoll.at + cry.ms - Date.now();
  if (left > 0) return void again(left);
  core.act(G.fion, cry.by);
}
let fionTimer = 0;

// Dame Fortune relance tout le lancer sous la même clé : nouveau lancer affiché, une seule fois par coup.
let fortuneSeen = '';
function fortuneOnce(g) {
  const ev = g.last;
  if (ev?.type !== 'power' || ev.id !== 'fortune') return false;
  const sig = `${rollKey(g)}|${JSON.stringify(ev)}|${(g.turn.roll ?? []).map((d) => d.v).join('')}`;
  if (sig === fortuneSeen) return false;
  fortuneSeen = sig;
  return true;
}

/** Un nouveau lancer est à l'écran : la zone des dés passe en .is-rolling ≈ 900 ms (CSS : css/app.css) : les dés
 *  arrivent en arc depuis un coin du tapis (gauche ou droite, en alternance : data-throw), roulent, rebondissent
 *  et se posent ; les faces défilent jusqu'au premier contact (≈ 55 % du lancer). */
let faceTimer = 0;
let setTimer = 0;
function showRoll(count = true) {
  if (count) rolls++;
  wait3d = null;
  const zone = $app()?.querySelector('[data-dice-zone]');
  if (!zone) return;
  if (V3.usable()) {
    // dés de l'app : toujours en 3D ; la bibliothèque encore en chargement lance dès qu'elle est prête.
    // Mouvements réduits : les cubes sont posés sans lancer.
    if (V3.ready()) {
      if (reduced() || !throw3d(zone)) place3d(zone);
    }
    else {
      // bibliothèque encore en chargement : personne ne joue avant que ces dés aient roulé
      rollEnd = Date.now() + 4000;
      V3.preload().then((ok) => (ok ? rescue3d() : coreRef?.render()));
    }
    return;
  }
  if (reduced()) return;
  rollEnd = Date.now() + ROLL_MS;
  zone.dataset.throw = rolls % 2 ? 'r' : 'l';
  zone.classList.remove('is-rolling');
  void zone.offsetWidth; // relance l'animation même si la zone tournait encore
  zone.classList.add('is-rolling');
  clearTimeout(rollTimer);
  clearInterval(faceTimer);
  const settleAt = Date.now() + ROLL_MS * 0.5; // faces fixées au petit saut
  const dice = () => [...($app()?.querySelectorAll('[data-dice-zone] .die[data-v]') ?? [])];
  faceTimer = setInterval(() => {
    const done = Date.now() >= settleAt;
    for (const el of dice()) showFace(el, done ? el.dataset.v : 1 + Math.floor(Math.random() * 6));
    if (done) clearInterval(faceTimer);
  }, 85);
  rollTimer = setTimeout(() => $app()?.querySelector('[data-dice-zone]')?.classList.remove('is-rolling'), ROLL_MS);
}

V3.onCleared(() => coreRef?.render());

/** Lancer en 3D (js/ui/dice3d.js) : les dés HTML se cachent, les cubes roulent ; à l'arrêt, nouveau rendu où
 *  chaque dé HTML est posé, invisible, sur son cube. false : pas de lancer 3D possible (la 2D prend le relais). */
function throw3d(zone) {
  const g = coreRef?.getGame();
  if (!g?.virtual || !g.turn.roll) return false;
  const els = [...zone.querySelectorAll('.die[data-c]')];
  if (!els.length) return false;
  const key = rollKey(g);
  const marks = marksOf(g);
  const dice = els.map((el) => {
    const c = Number(el.dataset.c);
    return { c, v: Number(el.dataset.v), style: marks[c] ? styleOf(g, c, g.current) : 'bone', mark: typeof marks[c] === 'string' ? marks[c] : null };
  });
  clearTimeout(rollTimer);
  clearInterval(faceTimer);
  zone.classList.remove('is-rolling');
  zone.classList.add('is-placed', 'is-3d'); // la zone prend tout le tapis avant d'être mesurée
  const size = els[0].offsetWidth || 60; // taille des dés posés (css/game.css : .is-placed)
  const done = V3.throwDice(key, zone, dice, size);
  // fin réelle du vol (connue dès le lancer) : les bots choisissent peu après l'arrêt, pas au bout de 4 s
  rollEnd = V3.landsAt() || Date.now() + 4000;
  done.then((ok) => {
    const now = coreRef?.getGame();
    if (!now?.turn?.roll || rollKey(now) !== key) return; // un autre lancer a pris la place
    rollEnd = Date.now();
    // lancer manqué (tapis pas encore mesurable, vol refusé) : on relance à l'image suivante, pas de dés posés d'office
    if (!ok && !V3.flying(key) && !V3.placed(key)) {
      requestAnimationFrame(() => rescue3d());
      return;
    }
    coreRef?.render();
  });
  return true;
}

/** Dés posés en 3D d'un coup (sans lancer) : chaque dé HTML, invisible, se place sur son cube au rendu suivant.
 *  Zone pas encore mesurable (écran en train d'apparaître) : on réessaie à l'image suivante. */
let placeTry = 0;
function place3d(zone) {
  const g = coreRef?.getGame();
  if (!g?.virtual || !g.turn.roll || !V3.ready()) return false;
  const key = rollKey(g);
  const els = [...(zone?.querySelectorAll('.die[data-c]') ?? [])];
  const marks = marksOf(g);
  const dice = els.map((el) => {
    const c = Number(el.dataset.c);
    return { c, v: Number(el.dataset.v), style: marks[c] ? styleOf(g, c, g.current) : 'bone', mark: typeof marks[c] === 'string' ? marks[c] : null };
  });
  clearTimeout(rollTimer);
  clearInterval(faceTimer);
  zone?.classList.remove('is-rolling');
  zone?.classList.add('is-placed');
  if (dice.length && V3.placeDice(key, zone, dice, els[0].offsetWidth || 60)) {
    placeTry = 0;
    rollEnd = Date.now();
    queueMicrotask(() => coreRef?.render()); // pas de rendu dans le rendu (place3d peut venir de after)
    return true;
  }
  if (placeTry++ < 120) requestAnimationFrame(() => rescue3d(true));
  return false;
}

/** Un lancer sans cubes (lancer remplacé trop vite, 3D vidée par un changement de taille, bibliothèque arrivée
 *  après coup) : relancé en 3D une fois ou deux, sinon posé en 3D. Jamais de dés 2D tant que WebGL marche. */
function rescue3d(placeOnly = false) {
  const g = coreRef?.getGame();
  if (!g?.virtual || !g.turn.roll || !V3.ready()) return;
  const key = rollKey(g);
  if (V3.flying(key) || V3.placed(key) || wait3d === key) return;
  const zone = $app()?.querySelector('[data-dice-zone]');
  if (!zone) return;
  const n = rethrows.get(key) ?? 0;
  if (rethrows.size > 50) rethrows.clear();
  rethrows.set(key, n + 1);
  // les dés de l'app roulent toujours : posés d'office seulement en mouvement réduit, ou après 6 lancers manqués
  if (placeOnly || reduced() || n >= 6 || !throw3d(zone)) place3d(zone);
}

/* ---------- Avant / après le rendu : dés gardés qui glissent (FLIP), scores qui comptent ---------- */

let flip = null; // { at: Map(couleur -> { rect, face, where }) }
const shownPts = new Map(); // clé -> points affichés au dernier rendu

const DICE_SEL = '[data-dice-zone] .die[data-c], .kept-row .die[data-c]';
const whereOf = (el) => (el.closest('.kept-row') ? 'kept' : 'zone');

/** Avant le rendu (app.js) : place de chaque dé (lancer ou côté), pour les faire voler ou glisser. */
export function before(g) {
  flip = null;
  const app = $app();
  if (!g?.virtual || !app || reduced()) return;
  const at = new Map();
  for (const el of app.querySelectorAll(DICE_SEL)) at.set(el.dataset.c, { rect: el.getBoundingClientRect(), face: el.dataset.v, where: whereOf(el), gl: !!el.closest('.gl') });
  flip = { at };
}

/** Durée de la mise de côté : les dés gardés quittent le tapis avant que les autres soient relancés. */
const SET_MS = 460;

/** Calque des doubles en vol, au-dessus de tout. Tant que la 3D est utilisable (ou en chargement), il est percé
 *  à l'endroit du tapis : un dé 2D ne s'y dessine jamais, quel que soit le moment du vol (sélection, relance
 *  rapide, dés chauds qui retournent au tapis). Le double n'apparaît qu'une fois sorti du tapis, et disparaît
 *  en y entrant. Repli 2D (3D abandonnée) : pas de trou, les doubles volent partout. */
let holeRaf = 0;
let holeRO = null;
function ghostLayer() {
  let layer = document.getElementById('die-ghosts');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'die-ghosts';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  cutHole(layer);
  // l'écran change de taille pendant un vol (barre d'adresse, rotation ; app.js recale la hauteur à l'image
  // suivante) : le tapis change de taille, le trou est recoupé après la mise en page, avant que l'image parte
  if (!holeRO && 'ResizeObserver' in window) holeRO = new ResizeObserver(() => layer.childElementCount && cutHole(layer));
  if (holeRO) {
    holeRO.disconnect();
    const zone = $app()?.querySelector('[data-dice-zone].virtual');
    for (const el of [document.documentElement, zone, zone?.closest('.tray-in')]) if (el) holeRO.observe(el);
  }
  // le trou suit le tapis à chaque image tant qu'un double vole
  if (!holeRaf) {
    const follow = () => {
      holeRaf = 0;
      if (!layer.childElementCount) return;
      cutHole(layer);
      holeRaf = requestAnimationFrame(follow);
    };
    holeRaf = requestAnimationFrame(follow);
  }
  return layer;
}

function cutHole(layer) {
  const zone = $app()?.querySelector('[data-dice-zone].virtual');
  const mat = zone?.closest('.tray-in') ?? zone;
  const Z = zone?.getBoundingClientRect();
  const M = mat?.getBoundingClientRect();
  if (!V3.usable() || !Z?.width || !M?.width) {
    delete layer.dataset.hole;
    layer.style.clipPath = '';
    return;
  }
  // tout l'écran, moins le tapis (de son cadre jusqu'au bas de la zone des dés : la rangée des dés gardés reste
  // visible). Contour extérieur dans un sens, trou dans l'autre (règle nonzero) : pas besoin d'evenodd.
  const l = Math.floor(Math.min(M.left, Z.left));
  const r = Math.ceil(Math.max(M.right, Z.right));
  const t = Math.floor(Math.min(M.top, Z.top));
  const b = Math.ceil(Z.bottom);
  const cp = `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 ${t}px, ${l}px ${t}px, ${l}px ${b}px, ${r}px ${b}px, ${r}px ${t}px, 0 ${t}px)`;
  if (layer.dataset.hole !== cp) {
    layer.dataset.hole = cp;
    layer.style.clipPath = cp;
  }
}

/** Les dés qui changent de place (lancer -> côté, ou retour) y volent en arc. Un double du dé vole au-dessus
 *  de tout (la rangée des dés gardés coupe ce qui déborde) ; le vrai dé apparaît à l'arrivée. */
function playFlip(f) {
  if (!f || !f.at.size) return 0;
  let n = 0;
  const g = coreRef?.getGame();
  const back3d = !!g?.turn?.roll && V3.ready() && !!V3.placed(rollKey(g));
  let layer = null;
  for (const el of $app()?.querySelectorAll(DICE_SEL) ?? []) {
    const was = f.at.get(el.dataset.c);
    if (!was || was.where === whereOf(el)) continue;
    // dé repris alors que le lancer est posé en 3D : c'est le cube qui retombe (V3.sync), pas de dé 2D en vol
    if (whereOf(el) === 'zone' && back3d) continue;
    const a = was.rect;
    const b = el.getBoundingClientRect();
    if (!b.width || !a.width) continue;
    const ghost = el.cloneNode(true);
    ghost.removeAttribute('data-key');
    ghost.classList.remove('is-picked', 'in3d');
    ghost.classList.add('die-ghost');
    Object.assign(ghost.style, { position: 'absolute', left: `${a.left}px`, top: `${a.top}px`, margin: '0', pointerEvents: 'none' });
    ghost.style.setProperty('--die', `${a.width}px`);
    layer ??= ghostLayer();
    layer.append(ghost);
    const dx = b.left - a.left;
    const dy = b.top - a.top;
    const s = b.width / a.width;
    const delay = n * 60;
    const lift = dy > 0 ? -36 : -18;
    n++;
    el.style.visibility = 'hidden';
    // un dé qui quitte le tapis 3D : son double n'apparaît qu'en route, jamais posé en 2D sur le tapis
    const from3d = was.where === 'zone' && was.gl;
    const anim = ghost.animate(
      [
        { transform: 'none', transformOrigin: '0 0', opacity: from3d ? 0 : 1 },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.4 + lift}px) scale(${1 + (s - 1) * 0.3 + 0.08}) rotate(${dy > 0 ? -10 : 10}deg)`, transformOrigin: '0 0', offset: 0.45, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: '0 0', opacity: 1 },
      ],
      { duration: SET_MS - 80, delay, easing: 'cubic-bezier(0.3, 0.6, 0.25, 1)', fill: 'both' }
    );
    const done = () => {
      ghost.remove();
      el.style.visibility = '';
    };
    anim.onfinish = done;
    anim.oncancel = done;
    setTimeout(done, SET_MS + delay + 200);
  }
  return n;
}

/** Les dés restés à leur place glissent jusqu'à la nouvelle (la grille se resserre) ; avant un lancer
 *  retardé, ceux du tapis gardent leur ancienne face. */
function slideRest(f, oldFaces) {
  if (!f) return;
  for (const el of $app()?.querySelectorAll(DICE_SEL) ?? []) {
    const was = f.at.get(el.dataset.c);
    if (!was || was.where !== whereOf(el)) continue;
    if (oldFaces && was.where === 'zone' && was.face != null) showFace(el, was.face);
    const a = was.rect;
    const b = el.getBoundingClientRect();
    if (!b.width || (Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1)) continue;
    const base = getComputedStyle(el).transform;
    const rest = base === 'none' ? '' : ` ${base}`;
    el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)${rest}` }, { transform: rest || 'none' }], { duration: 260, delay: oldFaces ? 120 : 40, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
  }
}

/** Les points qui montent défilent jusqu'à leur valeur (≈ 500 ms). */
function countUp(core) {
  const app = $app();
  if (!app) return;
  for (const el of app.querySelectorAll('[data-pts]')) {
    const key = el.closest('[data-key]')?.dataset.key ?? el.className;
    const to = Number(el.dataset.pts);
    const from = shownPts.get(key);
    shownPts.set(key, to);
    if (from == null || to <= from || reduced()) continue;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 500);
      if (Number(el.dataset.pts) !== to) return; // valeur changée entre-temps
      el.textContent = core.fmt(Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 5) * 5);
      if (k < 1) requestAnimationFrame(step);
      else el.textContent = core.fmt(to);
    };
    requestAnimationFrame(step);
  }
}

/** La case du joueur courant reste visible quand les scores défilent (beaucoup de joueurs). */
function revealCurrent() {
  const box = $app()?.querySelector('.game .scores');
  const cur = box?.querySelector('.score.is-current');
  if (!box || !cur) return;
  // ordinateur, fenêtre basse et beaucoup de joueurs : la colonne des scores défile en hauteur (css/wide-game.css)
  if (isDesk() && box.scrollHeight > box.clientHeight + 1) {
    const B = box.getBoundingClientRect();
    const R = cur.getBoundingClientRect();
    if (R.top < B.top || R.bottom > B.bottom) box.scrollTo({ top: Math.max(0, box.scrollTop + R.top - B.top - 8), behavior: reduced() ? 'auto' : 'smooth' });
    return;
  }
  if (box.scrollWidth <= box.clientWidth) return;
  const l = cur.offsetLeft - box.offsetLeft;
  if (l < box.scrollLeft || l + cur.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollTo({ left: Math.max(0, l - 24), behavior: reduced() ? 'auto' : 'smooth' });
}

export function after(state, core) {
  const g = G.tidy(state);
  coreRef = core;
  if (g.campaign) {
    CUI.afterFight(g, core);
    CUI.maybeIntro(g, core); // règles courtes au premier combat (js/ui/camp/start.js), une fois par campagne
  }
  drawFrames($app() ?? document);
  countUp(core);
  revealCurrent();
  tuto.maybe(state, core); // premier lancer avec les dés de l'app : trois cartes, une fois par appareil
  if (!g.virtual) {
    lastKey = null;
    V3.clear();
    return;
  }
  // sans WebGL du tout, la 3D est abandonnée : les dés cachés en attendant (.gl) s'affichent en 2D. Si un nouvel
  // essai réussit plus tard, la zone repasse en 3D (une seule fois : jamais d'aller-retour 2D / caché).
  V3.preload().then((ok) => {
    const zone = $app()?.querySelector('[data-dice-zone].virtual');
    if (!zone) return;
    // 3D prête après coup (rechargement en plein tour) : un lancer resté sans cubes part en 3D
    if (ok && zone.classList.contains('gl')) return void queueMicrotask(rescue3d);
    if (ok === zone.classList.contains('gl')) return;
    if (!ok && !warned3d) coreRef?.toast?.('Dés 3D indisponibles', { sub: V3.lastError || 'WebGL refusé par l’appareil', tone: 'bad', ms: 4000 });
    if (!ok) warned3d = true;
    coreRef?.render();
  });
  const key = rollKey(g);
  const sameGame = lastKey !== null && lastKey.split(':')[0] === g.id;
  const fresh = (key !== lastKey || fortuneOnce(g)) && !!g.turn.roll;
  const f = flip;
  flip = null;
  const moved = settling ? 0 : playFlip(f);
  if (!fresh && !settling) slideRest(f, false);
  if (fresh && sameGame && !settling) {
    if (moved && !reduced()) {
      // d'abord la mise de côté, puis seuls les dés restants roulent
      slideRest(f, true);
      rollEnd = Date.now() + SET_MS + ROLL_MS;
      clearTimeout(setTimer);
      rolls++;
      if (V3.ready()) {
        wait3d = key; // pas de dés 2D avant le lancer 3D
        $app()?.querySelector('[data-dice-zone]')?.classList.add('is-3d');
      }
      setTimer = setTimeout(() => showRoll(false), SET_MS);
    } else showRoll();
  } else if (fresh) rolls++;
  settling = false;
  lastKey = key;
  // cubes 3D : un dé revenu sur le tapis y retombe, une face changée se retourne ; les autres dés quittent la 3D
  const zoneEl = $app()?.querySelector('[data-dice-zone]');
  const els = [...(zoneEl?.querySelectorAll('.die[data-c]:is([data-act="game-toggle"], [data-act="game-rescue"])') ?? [])];
  const marks = marksOf(g);
  const shown = V3.sync(
    key,
    zoneEl,
    els.map((el) => {
      const c = Number(el.dataset.c);
      return { c, v: Number(el.dataset.v), style: marks[c] ? styleOf(g, c, g.current) : 'bone', mark: typeof marks[c] === 'string' ? marks[c] : null };
    })
  );
  for (const el of els) {
    if (!shown.has(Number(el.dataset.c))) continue;
    el.classList.add('in3d');
  }
  const keep = new Set([...(zoneEl?.querySelectorAll('.die.in3d[data-c]') ?? [])].map((el) => Number(el.dataset.c)));
  V3.prune(key, keep);
  // lancer à l'écran sans cubes ni lancer prévu : il part en 3D (jamais de dés 2D tant que la 3D marche)
  if (g.turn.roll && wait3d !== key && !(fresh && sameGame && !settling) && !V3.flying(key) && !V3.placed(key)) queueMicrotask(rescue3d);
  // duel : js/online.js redessine à l'ouverture et à la fermeture du Fion ; un filet ici, si son minuteur tombe juste avant
  clearTimeout(fionTimer);
  fionTimer = 0;
  const win = isOnlineGame(g) ? fionWindow(g) : null;
  if (win) fionTimer = setTimeout(() => coreRef?.render(), Math.max(30, win.next - Date.now() + 30));
  watchCry(core);
}

/* ------------------------------------------------------------------ */
/* Contrat : onAct, settle, leave, busyUntil, rollsShown               */
/* ------------------------------------------------------------------ */

export function onAct() {
  picking = null;
}

export function settle() {
  settling = true;
  hushNext = true;
  rollEnd = 0;
  clearTimeout(setTimer);
}

export function leave() {
  clearTimeout(fionTimer);
  fionTimer = 0;
  clearTimeout(cryTimer);
  cryTimer = 0;
  cryRoll = null;
  hushNext = false;
  tuto.leave();
  shownPts.clear();
  clearInterval(faceTimer);
  clearTimeout(setTimer);
  lastKey = null;
  rollEnd = 0;
  wait3d = null;
  V3.clear();
  V3.release();
}

// dés encore en vol (un lancer peut durer plus que prévu si l'écran se fige) : on attend qu'ils soient posés
export const busyUntil = () => (V3.rolling() ? Math.max(rollEnd, Date.now() + 120) : rollEnd);
/** Dés de l'app prêts à être lancés en 3D (ou 3D indisponible) : un bot ne lance pas avant. */
export const diceReady = () => !V3.usable() || V3.ready();
export const preload3d = () => V3.preload();
export const rollsShown = () => rolls;

/* ------------------------------------------------------------------ */
/* Feuilles : barème, fiche d'un joueur                                */
/* ------------------------------------------------------------------ */

function openBareme(core) {
  const g = gameOf(core);
  const rows = SCORE_TABLE.map((r) => `<li class="row"><span class="row-main">${r.what.replace(/ · /g, ', ')}</span><span class="row-end num">${r.points.replace(/ · /g, ', ')}</span></li>`).join('');
  core.openModal(
    `<h2 class="sheet-title">Barème</h2>
    <p class="sheet-text">Premier à ${core.fmt(g ? g.target : core.getSetup().target)} points${g && g.phase === 'playing' ? (g.finalRound ? ', dernier tour' : `, manche ${g.round}`) : ''}</p>
    <ul class="list bareme">${rows}</ul>`,
    'bareme-sheet'
  );
}

function openProfile(core, i) {
  const g = gameOf(core);
  const p = g?.players[i];
  if (!p) return;
  const prof = p.bot || p.guest ? null : (p.pid && core.profiles.get(p.pid)) || core.profiles.byName(p.name);
  const sub = p.bot
    ? `Bot ${BOT.BOT_LEVELS[p.bot]?.label ?? ''}`.trim()
    : prof && Number.isFinite(prof.trophies)
      ? `${core.fmt(prof.trophies)} trophées, ${core.plural(prof.games ?? 0, 'partie')}, ${core.plural(prof.wins ?? 0, 'victoire')}`
      : p.guest
        ? 'Invité, sans profil'
        : 'Pas encore de trophées';
  core.openModal(
    `<h2 class="sheet-title">${core.esc(p.name)}</h2>
    <p class="sheet-text">${core.esc(sub)}</p>
    <p class="t-22 num">${core.fmt(p.score)} <span class="t-15 muted">points dans cette partie</span></p>`,
    'profile-sheet'
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  ...tuto.actions,
  'game-app-dice': (_el, core) => {
    if (!core.isLocalTurn() || !core.act(G.useAppDice, Math.random)) return;
    // le tuto s'est peut-être ouvert à ce rendu : le focus reste à sa feuille
    if (!core.modalOpen()) document.getElementById('btn-roll')?.focus({ preventScroll: true });
  },
  'game-roll': (_el, core) => core.act(G.rollDice),
  'game-reroll': (_el, core) => core.act(G.keepAndReroll),
  'game-bank': (_el, core) => (core.getGame()?.campaign ? CUI.openBank(core) : core.act(G.bank)),
  'game-farkle': (_el, core) => modals.farkleOrRescue(core),
  'game-clear': (_el, core) => core.act(G.clearSelection),
  'game-toggle': (el, core) => core.act(G.toggleRolled, Number(el.dataset.c)),
  'game-rescue': (el, core) => modals.openRescue(core, el.dataset.id),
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
  'game-power': (el, core) => modals.openPower(core, el.dataset.id, Number(el.dataset.seat)),
  'game-oral': (_el, core) => {
    const g = core.getGame();
    if (!g?.campaign) return modals.openOral(core);
    CUI.openCry(core, G.canTdb(g) && G.canFion(g) && !g.virtual ? null : G.canTdb(g) ? 'tdb' : 'fion');
  },
  // duel : le premier qui touche Fion (les deux places, quel que soit le tour) ; le serveur tranche
  'game-fion': (_el, core) => core.online?.intent('fion'),
  'game-bareme': (_el, core) => openBareme(core),
  'game-profile': (el, core) => openProfile(core, Number(el.dataset.i)),
};
