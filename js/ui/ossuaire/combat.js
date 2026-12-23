// L'Ossuaire : écran de combat (combat normal et partie de taverne du tripot).
//
// Contrats : docs/ossuaire/CONTRAT.md §3, §8 et CONTRAT-V2-UX.md §combat. render(ctx) → HTML, before(ctx), after(ctx),
// actions { 'oss-cb-*' }. ctx = { core, s } ; s = session.state(). Aucune règle de jeu ici : on appelle
// js/ossuaire/core/combat.js et run.js par session.act (seul chemin qui mute la run), puis on raconte.
//
// De haut en bas (téléphone, une main, 320 × 568 à 393 × 852 sans défilement) :
//   HUD compact (kit) · la scène (variante A de docs/ossuaire/labo-biomes.html, choix de Romain dans
//   DECISIONS-DECORS.md) : le décor du biome courant, l'ennemi debout dans son centre libre, son intention à droite,
//   ses pastilles d'état à gauche, sa plaque (nom, PV avec cran de phase 2) sur le sol, le bas fondu dans le papier ·
//   plateau du biome (mat.js : cadre et cuir de l'hôte) : l'en-tête du tour (« À vous » / « Au tour de… ») sur son bord,
//   la zone 3D, la rangée des dés de côté et LE COMPTEUR (POINTS × MULT = DÉGÂTS) · bande Garde / Grâce / runes /
//   fiole / reliques · barre d'action.
//   Téléphone couché : la scène à gauche (sous le HUD, sur la bande et la barre), le tapis à droite.
//
// Le tour en trois temps :
//   1. « Lancer » : le moteur a déjà tiré le lancer de début de tour (startCombat, runEnemyTurn, acknowledgeBust).
//      Tant que le joueur n'a pas touché « Lancer » (`launched`), le tapis est vide, aucune valeur dans le DOM ; un seul
//      bouton, « Lancer », et la ligne qui résume l'échange d'avant. Après un rechargement, on revient là.
//   2. Les dés roulent ; RIEN de ce lancer ne se devine avant que tous les cubes soient posés (dice.landing()) : ni
//      Farkle, ni PV perdus, ni Garde gagnée, ni Grâce dépensée (shownView).
//   3. Le joueur garde : le compteur dit d'avance ce que la sélection ajoute, et les dégâts exacts si l'on encaisse
//      (forecast). Puis [Garder le meilleur] [Encaisser] [Relancer].
//
// UN SEUL COMPTEUR, une seule grammaire (combat-story.js compte, ici on montre) : la source s'allume, son nom et son gain
// se posent sous le compteur, la pastille entre dans son bloc, le bloc change. Un temps par source, dans l'ordre du moteur.
//   Relance : les dés repartent dans le geste ; les gains arrivent pendant qu'ils roulent, sans rien bloquer (`flow`).
//   Encaisser : les gains, puis POINTS et MULT se rejoignent en DÉGÂTS, puis ce nombre frappe : bouclier, puis PV.
//   Tour ennemi : l'en-tête bascule ; poison, régénération, coup, malédictions, un temps chacun, sur la barre concernée.
//   Farkle : ce qu'on perd tombe du compteur, puis la bannière.
// L'état ne dépend d'aucune animation : `disp` (séquence) ou `flow` (relance) portent les chiffres montrés, et sans eux
// l'écran montre le moteur. Un toucher pendant une séquence la finit en une demi-seconde. Les tutos du combat (tuto.js)
// passent aux moments calmes : aucun dé en vol, aucune séquence, aucune feuille ouverte.
//
// Contrôles (?test=1) : window.__oss.combat.debug() → { throwAt, landedAt, firstEffectAt, early, trace, … } (horodatages
// Date.now ; `early` liste les effets montrés pendant qu'un lancer roulait : doit rester vide ; `trace` : chaque gain
// montré et chaque état du compteur lu dans le DOM).
import * as session from './session.js';
import { hud, relicChip } from './kit.js';
import { biomeArt, biomeTint, enemyPortrait, rankBanner, runeIcon } from './art.js';
import { drawFrames } from '../art.js';
import { morph } from '../morph.js';
import * as dice from './combat-dice.js';
import {
  acknowledgeBust,
  bank,
  canCommit,
  currentIntent,
  holdBest,
  previewHeld,
  rollAgain,
  runEnemyTurn,
  toggleHold,
  useRune,
} from '../../ossuaire/core/combat.js';
import { finishCombat, fioleHeal, fiolesBlocked, useFiole } from '../../ossuaire/core/run.js';
import { AFFIXES, CURSES, RUNES } from '../../ossuaire/content/index.js';
import { comboLabel } from '../../ossuaire/core/scoring.js';
import { bustStory, diffStory, enemyStory, foeWords, forecast, lostOnBust, lostStep, maskBust, product, scoreStory, splitBust, turnOf, viewOf } from './combat-story.js';
import {
  EXT,
  fioleSheet,
  foeSheet,
  hasTerm,
  intentGlyph,
  noteSheet,
  passiveInfo,
  phaseMark,
  poisonLoss,
  rerollInfo,
  runeSheet,
  safeEnemy,
  tallySheet,
} from './combat-info.js';

const { mat: MAT, fx: FX, gl: GL, tuto: TUTO } = EXT;

/* ------------------------------------------------------------------ */
/* Rythme (ms)                                                         */
/* ------------------------------------------------------------------ */

const LEAD = 160; // les dés gardés se rangent
const JOIN = 440; // POINTS et MULT se rejoignent
const HIT = 260; // le nombre vole jusqu'à la barre
const SHIELD = 260; // bouclier entamé, avant les PV
const REST = 480; // les PV perdus se lisent
const TURN = 420; // l'en-tête bascule
const FALL = 480; // le compteur se vide sur un Farkle
const FOE = 620; // un temps du tour ennemi
const FLOW = 1000; // relance : tous les gains, au plus
const FAST = 36; // chaque pause après un toucher
/** Durée d'un gain à l'encaissement : 1,4 s en tout jusqu'à 3 sources, 3,1 s à partir de 8. */
export const beatMs = (n) => Math.max(140, Math.min(520, (1400 + Math.max(0, Math.min(n, 8) - 3) * 340) / Math.max(1, n)));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* État local (non sauvegardé)                                         */
/* ------------------------------------------------------------------ */

let ctxRef = null;
let fight = null; // combat à l'écran : un autre combat (descente abandonnée, puis une nouvelle) repart d'un état neuf
let epoch = 0; // change à chaque sortie : les séquences en cours s'arrêtent
let busy = false; // une séquence se joue : gestes coupés
let hurry = false; // le joueur a touché pendant la séquence
let plan = null; // vue et places des dés avant l'action (snapshot)
let disp = null; // vue montrée pendant une séquence
let flow = null; // vue montrée pendant qu'une relance roule (rien n'est bloqué)
let scoring = false; // encaissement en cours de récit (la barre d'action le dit, victoire comprise)
let counting = false; // encaissement : DÉGÂTS attend que POINTS et MULT soient complets
let side = null; // en-tête forcé pendant une séquence : 'you' | 'foe'
let lastHp = null; // PV montrés à la fin du dernier récit (mort sur un Farkle : le moteur est déjà à zéro)
let revealed = null; // Farkle avec rune salvatrice : surimpression de choix
let fell = ''; // tour dont un Farkle a vidé le compteur (srcKey) : ses points ne reviennent plus à l'écran
let armed = new Set(); // étapes automatiques déjà programmées (clés)
let journal = { key: '', steps: [], prev: null }; // sources du tour, pour le détail ; prev : le tour d'avant
let recap = null; // { key, you, foe } : la ligne qui reste après l'échange
let graceSeen = ''; // tour dont la Grâce a déjà été annoncée
// issue (Farkle, fin de combat) déjà annoncée : avant, rien ne la trahit (ligne perdue, légende, bouton Continuer),
// ni avant « Lancer », ni pendant le vol, ni pendant les annonces de la mise de côté
let told = '';
let timers = [];
let wake = null; // réveille la pause en cours (un toucher)
let tutoQ = [];
let tutoHold = []; // tutos levés par une relance : ils attendent le prochain moment calme qui n'en est pas une
let renderedCalm = false;
let landWatch = false;
/** Combat → numéro du tour dont le joueur a touché « Lancer » (verrou d'interface, non sauvegardé). */
const launched = new WeakMap();
const effects = []; // { kind, t, early } : contrôles
const trace = []; // { t, … } : contrôles (?test=1)

const st = () => session.state();
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const wait = (ms) => new Promise((r) => later(ms, r));
/** Pause d'une séquence : un toucher la coupe, et raccourcit les suivantes. */
const pause = (ms) =>
  new Promise((r) => {
    const end = () => {
      if (wake === end) wake = null;
      r();
    };
    wake = end;
    later(hurry ? Math.min(ms, FAST) : ms, end);
  });

dice.bind(() => {
  const s = st();
  const c = s?.view == null ? s?.run?.combat : null;
  return c && s.run.phase === 'combat' ? { run: s.run, c, core: ctxRef?.core } : null;
});

/** Combat affiché et toujours le même (garde des étapes différées). */
function live(my) {
  const s = st();
  return my === epoch && !!ctxRef && session.active() && s.view == null && s.run?.phase === 'combat' && !!s.run.combat;
}

/** Comme live ; si l'écran a été quitté (menu, abandon), la séquence s'arrête et l'état local repart à zéro. */
function alive(my) {
  if (live(my)) return true;
  if (my === epoch) resetState();
  return false;
}

const srcKey = (run, c) => `${run.currentNodeId}:${c.turnNumber}`;
const bustKey = (run, c) => `bust:${dice.rollKey(run, c)}:${c.turn.rolls}`;
const endKey = (c) => `end:${c.phase}:${c.turnNumber}`;
const ENDED = ['won', 'lost', 'wagerLost'];
/** Clé de l'issue de la phase courante (Farkle ou fin), ou null. */
const outcomeKey = (run, c) => (c.phase === 'busted' ? bustKey(run, c) : ENDED.includes(c.phase) ? endKey(c) : null);
/** L'issue (Farkle, fin) n'est pas encore annoncée : l'écran ne doit pas la laisser deviner. */
const veiled = (run, c) => {
  const k = outcomeKey(run, c);
  return !!k && (told !== k || !dice.landed());
};

/**
 * Le tour attend son « Lancer » : début de tour (un seul lancer, rien de gardé) que le joueur n'a pas encore lancé.
 * Un tour déjà entamé (relance faite, dés gardés : reprise d'une sauvegarde) est tenu pour lancé.
 */
function isGated(c) {
  if (!c || (c.phase !== 'selecting' && c.phase !== 'busted')) return false;
  if (launched.get(c) === c.turnNumber) return false;
  if (c.turn.rolls > 1 || c.dice.some((d) => d.state === 'held' || d.state === 'set')) {
    launched.set(c, c.turnNumber);
    return false;
  }
  return true;
}

/**
 * Ce que l'écran montre : la vue d'une séquence, celle d'une relance qui roule, sinon le moteur, moins ce que le
 * lancer en cours a déjà changé et que le joueur ne doit pas encore savoir (Farkle, Grâce).
 */
function shownView(run, c) {
  if (disp) return disp;
  if (flow) return flow.view;
  const v = viewOf(run, c);
  if (isGated(c) || veiled(run, c)) {
    maskBust(v, run, c);
    if (c.phase === 'lost' && lastHp !== null) v.hp = lastHp;
  }
  if (c.turn.graceUsed && graceSeen !== srcKey(run, c)) v.grace += 1;
  if (fell === srcKey(run, c)) Object.assign(v, { points: 0, mult: 0, xmult: 1 });
  return v;
}

/** Copies de la descente et du combat aux chiffres de la vue : tout le rendu les lit, sans rien savoir des séquences. */
function shownState(run, c) {
  const v = shownView(run, c);
  const c2 = {
    ...c,
    enemy: v.foe,
    turn: { ...c.turn, points: v.points, mult: v.mult, xmult: v.xmult },
    playerGuard: v.guard,
    grace: v.grace,
    banks: v.banks,
    activeCurses: v.active,
    pendingCurses: v.pending,
  };
  return { run: { ...run, hp: v.hp, gold: v.gold, combat: c2 }, c: c2 };
}

/** Avant une action : la vue, l'intention annoncée, et la place des dés gardés (d'où partiront leurs gains). */
function snapshot(kind, run, c, from = null) {
  const rects = new Map();
  for (const el of document.querySelectorAll('.oss-combat [data-cb-die]')) rects.set(Number(el.dataset.slot), el.getBoundingClientRect());
  return { kind, view: shownView(run, c), combos: c.turn.combos.length, shifted: c.phaseShift !== null, grace: c.grace, rects, from };
}

// Une feuille ouverte pendant une séquence dit ce que l'écran montre, pas la suite déjà calculée par le moteur.
GL?.bindShown?.((run) => (run?.combat ? shownState(run, run.combat).run : run));

function resetState() {
  epoch++;
  FX?.fxClear?.(); // une annonce en cours ou en file ne déborde pas sur l'écran suivant
  for (const t of timers) clearTimeout(t);
  if (flow) for (const t of flow.timers) clearTimeout(t);
  timers = [];
  wake = null;
  busy = false;
  hurry = false;
  plan = null;
  disp = null;
  flow = null;
  scoring = false;
  counting = false;
  side = null;
  lastHp = null;
  revealed = null;
  fell = '';
  armed = new Set();
  journal = { key: '', steps: [], prev: null };
  recap = null;
  graceSeen = '';
  told = '';
  tutoQ = [];
  tutoHold = [];
  landWatch = false;
}

/* ------------------------------------------------------------------ */
/* Contrôles (?test=1)                                                 */
/* ------------------------------------------------------------------ */

/** Un effet se montre (annonce, Farkle, tuto…) : horodaté, et noté « trop tôt » si un lancer roule encore. */
function noteEffect(kind) {
  effects.push({ kind, t: Date.now(), early: dice.flying() });
  if (effects.length > 80) effects.splice(0, effects.length - 80);
}

const testing = () => typeof window !== 'undefined' && !!window.__oss;
function track(entry) {
  if (!testing()) return;
  trace.push({ t: Date.now(), ...entry });
  if (trace.length > 400) trace.splice(0, trace.length - 400);
}

/** Le compteur et les barres tels qu'ils sont écrits à l'écran. */
function readScreen() {
  const x = (sel) => $(sel)?.textContent.replace(/\s+/g, ' ').trim() ?? '';
  return { points: x('[data-cb-points]'), mult: x('[data-cb-mult]'), damage: x('[data-cb-total]'), foe: x('.oss-cb-foe-hp'), hp: x('.oss-hud-hpn'), guard: x('.is-guard .num'), marks: x('[data-cb-marks]'), turn: x('.oss-cb-turn') };
}

function debug() {
  const s = st();
  const c = s.run?.combat ?? null;
  const t = dice.times();
  const first = effects.find((e) => e.t >= t.throwAt && t.throwAt > 0) ?? null;
  return {
    phase: c?.phase ?? null,
    gated: c ? isGated(c) : false,
    busy,
    landed: dice.landed(),
    throwAt: t.throwAt,
    landedAt: t.landedAt,
    firstEffectAt: first?.t ?? null,
    firstEffect: first?.kind ?? null,
    early: effects.filter((e) => e.early).map((e) => e.kind),
    effects: effects.slice(-24),
    trace: trace.slice(),
  };
}

function installDebug() {
  const o = typeof window !== 'undefined' ? window.__oss : null;
  if (!o || !o.combat || o.combat.debug === debug) return;
  // window.__oss.combat est l'espace de noms du moteur (non extensible) : copie, plus debug
  o.combat = Object.assign({}, o.combat, { debug });
}

/* ------------------------------------------------------------------ */
/* Morceaux                                                            */
/* ------------------------------------------------------------------ */

const num = (core, n) => core.fmt(Math.round(n * 100) / 100);
const pct = (n, max) => `${(Math.max(0, Math.min(1, max > 0 ? n / max : 0)) * 100).toFixed(1)}%`;

function hpText(core, c, hp, shield) {
  return `<b class="num">${core.fmt(Math.round(hp))}</b><span class="num"> / ${core.fmt(c.enemy.maxHp)}</span>${shield > 0 ? ` <span class="oss-cb-shield">${core.ico('shield')}<span class="num">${core.fmt(Math.round(shield))}</span></span>` : ''}`;
}

/** Repli sans glossaire : pastilles non touchables (le détail est dans la feuille de l'ennemi). */
function foeMarksPlain(core, c) {
  const e = c.enemy;
  const out = [];
  const m = (cls, text, icon = '') => out.push(`<span class="oss-cb-mark ${cls}">${icon ? core.ico(icon) : ''}<span>${core.esc(text)}</span></span>`);
  if (e.affix) m('is-affix', AFFIXES[e.affix]?.name ?? e.affix);
  if (e.passive) {
    const p = passiveInfo(e.passive, c.banks ?? 0);
    m(`is-passive${e.passive.kind === 'evasive' && c.banks > 0 ? ' is-spent' : ''}`, `${p.name} ${e.passive.value}${['regen', 'armored', 'vampiric', 'evasive'].includes(e.passive.kind) ? ' %' : ''}`);
  }
  if (e.poison > 0) m('is-poison', `Poison ${e.poison} · −${core.fmt(poisonLoss(e.maxHp, e.poison, e.hp))} PV`, 'drop');
  if (e.strength > 0) m('is-force', `+${e.strength} force`);
  return out.join('');
}

/** Pastilles d'état de l'ennemi (glossaire : chacune ouvre son terme), puis malédictions du tour (feuille de l'ennemi). */
function marksHtml(core, run, c) {
  const e = c.enemy;
  let out = GL?.statusChips ? GL.statusChips(e, { banks: c.banks ?? 0 }) : foeMarksPlain(core, c);
  // malédictions du tour : la feuille du terme quand le glossaire l'a, sinon celle de l'ennemi (qui les détaille)
  const curse = (cls, id, text) => {
    const act = hasTerm(`curse-${id}`) ? `data-act="oss-kw" data-k="curse-${core.esc(id)}"` : 'data-act="oss-cb-foe"';
    return `<button class="oss-cb-mark is-btn ${cls}" type="button" ${act} aria-label="${core.esc(`${text}. Toucher pour l’explication.`)}"><span>${core.ico('skull')}${core.esc(text)}</span></button>`;
  };
  for (const id of c.activeCurses) out += curse('is-curse', id, CURSES[id]?.name ?? 'Malédiction');
  for (const id of c.pendingCurses) out += curse('is-pending', id, `Ensuite : ${CURSES[id]?.name ?? 'malédiction'}`);
  return out;
}

/**
 * L'ennemi dans la scène (variante A de docs/ossuaire/labo-biomes.html) : le décor du biome courant en fond, cadré
 * sur son centre libre, et son bas fondu dans le papier ; l'ennemi y est debout (portrait détouré, sans médaillon),
 * l'intention à sa droite, les pastilles d'état à sa gauche, sa plaque (nom, PV) sur le sol, devant ses pieds.
 * Le rang ne tient pas qu'à l'image : taille (normal < élite < boss), liseré de la silhouette (encre, rouille, or),
 * ruban d'affixe de l'élite, couronne et halo de suie du boss, anneau de la plaque, nom du boss sur sa banderole.
 * Repli : décor absent, le fond reste teinté de la couleur du biome ; portrait absent, le sceau SVG (art.js).
 */
function sceneOpen(core, run, attrs) {
  const biome = run.map?.biome;
  const decor = biome ? biomeArt(biome, { lazy: false, cls: 'oss-cb-decor-pic' }) : '';
  return `<div class="oss-cb-scene" data-key="foe" ${attrs} style="--cb-tint:${core.esc(biome ? biomeTint(biome) : '#6b5a48')}">
    <div class="oss-cb-decor" aria-hidden="true">${decor}</div>`;
}

/** L'ennemi debout : toucher sa silhouette ouvre sa feuille (doublon de la plaque, hors lecteur d'écran). */
function standHtml(e, rank, ribbon) {
  const pt = enemyPortrait(e.defId, { rank, lazy: false, ribbon: false, cls: 'oss-cb-pt' });
  return `<button class="oss-cb-sigil" type="button" data-act="oss-cb-foe" data-cb-sigil tabindex="-1" aria-hidden="true">${pt}${ribbon}</button>`;
}

/** `run` et `c` : ce que l'écran montre (shownState), pas forcément où en est le moteur ; `cast` : aperçu de la sélection. */
function foeHtml(core, run, c, cast) {
  const e = c.enemy;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const { hp, shield } = e;
  const rank = def?.tier === 'boss' ? 'boss' : def?.tier === 'elite' ? 'elite' : 'normal';
  if (c.wager) {
    const done = product(c.turn);
    const ghost = cast ? cast.damage : null;
    const t = c.wager.target;
    const gap = Math.max(0, Math.ceil(t - done));
    const left = gap ? `il manque ${core.fmt(gap)}` : 'cible atteinte';
    return `${sceneOpen(core, run, 'data-rank="normal" data-tavern="1"')}
      ${standHtml(e, 'normal', '')}
      <div class="oss-cb-marks"><span class="oss-cb-mark"><span>Mise ${core.fmt(c.wager.stake)} or</span></span><span class="oss-cb-mark"><span>Un seul tour</span></span><span class="oss-cb-mark"><span>Aucun PV en jeu</span></span></div>
      <button class="oss-cb-intent is-wager" type="button" data-act="oss-cb-foe" aria-label="${core.esc(`${core.fmt(c.wager.stake * 2)} or à gagner. Toucher pour le détail.`)}"><b class="num">${core.fmt(c.wager.stake * 2)}</b><small>or à gagner</small></button>
      <div class="oss-cb-plate">
        <button class="oss-cb-foe-hit" type="button" data-act="oss-cb-foe" aria-label="${core.esc(`${name} : mise ${c.wager.stake} or, cible ${t}, ${left}. Toucher pour le détail.`)}">
          <span class="oss-cb-foe-name"><span class="oss-cb-nm">${core.esc(name)}</span><small>${left}</small></span>
          <span class="oss-cb-foe-life">
            <span class="oss-cb-bar is-gauge${done >= t ? ' is-reached' : ''}" aria-hidden="true"><i class="oss-cb-ghost" style="--v:${pct(ghost ?? 0, t)}"></i><i class="oss-cb-fill" style="--v:${pct(done, t)}"></i></span>
            <span class="oss-cb-foe-hp"><b class="num">${core.fmt(done)}</b><span class="num"> / ${core.fmt(t)}</span></span>
          </span>
        </button>
      </div>
    </div>`;
  }
  const intent = currentIntent(c, run);
  const g = intentGlyph(intent);
  const mark = phaseMark(def, e.phase ?? 1);
  const tier = def?.tier === 'boss' ? (e.phase === 2 ? 'seconde phase' : 'gardien') : def?.tier === 'elite' ? 'élite' : '';
  const ribbon = rank === 'elite' ? `<span class="oss-pt-rib oss-cb-rib">${core.esc(AFFIXES[e.affix]?.name ?? 'Élite')}</span>` : '';
  return `${sceneOpen(core, run, `data-rank="${rank}" data-phase="${e.phase ?? 1}"`)}
    ${standHtml(e, rank, ribbon)}
    <div class="oss-cb-marks" data-cb-marks data-scroll>${marksHtml(core, run, c)}</div>
    <button class="oss-cb-intent" type="button" data-act="oss-cb-foe" data-kind="${intent.kind}" data-cb-intent aria-label="${core.esc(`Intention : ${GL.intentName(intent)}. Toucher pour le détail.`)}"><small class="oss-cb-intent-k">Intention</small>${core.ico(g.icon)}${g.big ? `<b class="num">${core.esc(g.big)}</b>` : ''}<small>${core.esc(g.small)}</small></button>
    <div class="oss-cb-plate">
      <button class="oss-cb-foe-hit" type="button" data-act="oss-cb-foe" aria-label="${core.esc(`${name}, ${Math.round(hp)} PV sur ${e.maxHp}. Intention : ${GL.intentName(intent)}. Toucher pour le détail.`)}">
        <span class="oss-cb-foe-name"><span class="oss-cb-nm">${rankBanner(core.esc(name), rank)}</span>${tier ? `<small>${tier}</small>` : ''}</span>
        <span class="oss-cb-foe-life">
          <span class="oss-cb-bar" aria-hidden="true"><i class="oss-cb-trail" style="--v:${pct(hp, e.maxHp)}"></i><i class="oss-cb-fill" style="--v:${pct(hp, e.maxHp)}"></i><i class="oss-cb-shieldbar" style="--v:${pct(shield, e.maxHp)}"></i>${mark !== null ? `<i class="oss-cb-notch" style="inset-inline-start:${(mark * 100).toFixed(1)}%"></i>` : ''}</span>
          <span class="oss-cb-foe-hp" data-cb-hptext>${hpText(core, c, hp, shield)}</span>
        </span>
      </button>
    </div>
  </div>`;
}

/** L'en-tête du tour, sur le bord du plateau : à qui c'est. */
function turnHtml(core, run, c) {
  // tombé sous un coup, ou ennemi mort du poison : la fin se lit encore pendant SON tour
  const his = c.phase === 'enemyTurn' || (!c.wager && c.lastDamage === null && (c.phase === 'won' || (c.phase === 'lost' && !lostOnBust(run, c))));
  const who = side ?? (his ? 'foe' : 'you');
  const text = who === 'foe' ? turnOf(safeEnemy(c)?.name ?? 'l’ennemi') : 'À vous';
  return `<p class="oss-cb-turn is-${who}" data-key="turn-${who}"><span>${core.esc(text)}</span></p>`;
}

/** Ce qui reste écrit sur le tapis vide après l'échange, jusqu'au prochain lancer. */
function recapHtml(core, run, c) {
  if (!recap || recap.key !== srcKey(run, c)) return '';
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  return `<p class="oss-cb-recap" data-key="recap"><span><b>Vous</b> : ${core.esc(recap.you)}.</span><span><b>${core.esc(name)}</b> : ${core.esc(recap.foe)}.</span></p>`;
}

/** Combinaisons de la sélection : « Brelan de 4, 2 as ». */
function comboNames(combos) {
  const n = new Map();
  for (const cb of combos) n.set(comboLabel(cb), (n.get(comboLabel(cb)) ?? 0) + 1);
  return [...n].map(([name, k]) => (k > 1 ? `${k} ${name.toLowerCase()}` : name)).join(', ');
}

/** La ligne sous le compteur : le nom de la combinaison, ou ce qu'il y a à faire. Vide pendant une séquence. */
function captionHtml(core, run, c, preview, cast, gate) {
  if (disp || flow) return '';
  if (gate) {
    if (recap?.key === srcKey(run, c)) return '';
    const n = c.dice.filter((d) => d.state !== 'sealed').length;
    return `Touchez « Lancer » : ${n} ${n > 1 ? 'dés' : 'dé'} sur le tapis.`;
  }
  if (c.phase === 'enemyTurn') return '';
  if (!dice.landed()) return 'Les dés roulent…';
  if (veiled(run, c)) return '';
  if (c.phase === 'selecting' && preview && c.dice.some((d) => d.state === 'held')) {
    if (preview.valid) {
      const more = cast?.bonus.length ? `<span class="oss-cb-more">Encaisser : ${cast.bonus.map((b) => `<b class="is-${b.q}">${core.esc(b.text)}</b>`).join(' ')}</span>` : '';
      return `<b class="oss-cb-combo">${core.esc(comboNames(preview.combos))}</b>${more}`;
    }
    const n = preview.deadSlots.length;
    return n > 0 ? (n > 1 ? `${n} dés ne marquent pas : rendez-les` : '1 dé ne marque pas : rendez-le') : 'Sélection impossible';
  }
  if (c.phase === 'busted') return 'Rien ne marque : le tour est perdu';
  if (c.phase !== 'selecting') return '';
  if (c.turn.hotDice > 0) return 'Dés brûlants : touchez les dés qui marquent';
  return c.turn.rolls > 1 ? `Lancer ${c.turn.rolls} : touchez les dés qui marquent` : 'Touchez les dés qui marquent (1, 5, brelans…)';
}

/** Bouton d'une colonne de la ligne de calcul : la feuille du terme si le glossaire l'a, sinon le détail du tour. */
function termAttrs(id) {
  return hasTerm(id) ? `data-act="oss-kw" data-k="${id}"` : 'data-act="oss-cb-tally"';
}

/** LE compteur : POINTS × MULT = DÉGÂTS, et d'avance ce que la sélection ajoute. */
function tallyHtml(core, run, c, preview, cast, gate) {
  const v = c.turn;
  const held = c.phase === 'selecting' && c.dice.some((d) => d.state === 'held');
  const next = !disp && !flow && cast ? cast.set : null;
  const invalid = held && preview && !preview.valid && !disp && !flow;
  const eff = v.mult * v.xmult;
  const pts = core.fmt(Math.round(v.points));
  const mult = num(core, eff);
  const total = core.fmt(cast && next ? cast.damage : product(v));
  const dp = next ? Math.round(next.points - v.points) : 0;
  const plusP = dp ? `${dp > 0 ? '+' : '−'}${core.fmt(Math.abs(dp))}` : '';
  // le mult monte par ajouts (« +1 ») ; dès qu'un facteur joue, on écrit où il arrive (« → 10,5 »)
  const eff2 = next ? next.mult * next.xmult : eff;
  const plain = next && Math.abs(v.xmult - 1) < 1e-9 && Math.abs(next.xmult - 1) < 1e-9;
  const plusM = Math.abs(eff2 - eff) < 1e-9 ? '' : plain ? `${eff2 > eff ? '+' : '−'}${num(core, Math.abs(eff2 - eff))}` : `→ ${num(core, eff2)}`;
  const parts = Math.abs(v.xmult - 1) > 1e-9 ? `${num(core, v.mult)} ×${num(core, v.xmult)}` : '';
  const pTerm = hasTerm('tour') ? 'tour' : 'points';
  const block = (q, attrs, label, id, value, plus, sub, aria) => {
    // trop long pour une ligne : l'ajout passe sous le total, tous deux plus grands
    const n = value.length + (plus ? plus.length * 0.8 + 0.6 : 0);
    const two = plus && n > 9;
    return `<button class="oss-cb-q is-${q}${two ? ' is-two' : ''}" type="button" data-cb-q="${q}" ${attrs} style="--n:${two ? Math.max(value.length, plus.length) : n}" aria-label="${core.esc(aria)}"><b><span ${id}>${value}</span>${plus ? `<i>${core.esc(plus)}</i>` : ''}</b><small>${label}${sub ? ` <em>${core.esc(sub)}</em>` : ''}</small></button>`;
  };
  const cap = captionHtml(core, run, c, preview, cast, gate);
  return `<div class="oss-cb-tally${counting ? ' is-counting' : ''}" data-key="tally" data-cb-tally>
    <div class="oss-cb-count num">
      ${block('points', termAttrs(pTerm), 'Points', 'data-cb-points', pts, plusP, '', `Points du tour : ${pts}${plusP ? `, ${plusP} avec la sélection` : ''}. Toucher pour l’explication.`)}
      <span class="oss-cb-op" aria-hidden="true">×</span>
      ${block('mult', termAttrs('mult'), 'Mult', 'data-cb-mult', mult, plusM, parts, `Mult du tour : ${mult}${plusM ? `, ${plusM} avec la sélection` : ''}. Toucher pour l’explication.`)}
      <span class="oss-cb-op" aria-hidden="true">=</span>
      ${block('damage', 'data-act="oss-cb-tally"', 'Dégâts', 'data-cb-total', counting ? '' : total, '', '', counting ? 'Dégâts, en cours de calcul' : `${total} dégâts si vous encaissez. Toucher pour le détail du tour.`)}
    </div>
    <p class="oss-cb-cap${invalid ? ' is-bad' : ''}" data-cb-cap aria-live="polite">${cap}</p>
  </div>`;
}

function runeShort(name) {
  const s = String(name).replace(/^Rune (de |du |d’|d')/i, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function bandHtml(core, run, c, gate) {
  const out = [];
  if (c.playerGuard > 0) out.push(`<button class="oss-cb-tok is-guard" type="button" data-act="oss-cb-note" data-k="garde" data-key="garde" aria-label="Garde ${c.playerGuard}">${core.ico('shield')}<span class="num">${c.playerGuard}</span></button>`);
  if (c.grace > 0) out.push(`<button class="oss-cb-tok is-grace" type="button" data-act="oss-cb-note" data-k="grace" data-key="grace" aria-label="${c.grace} Grâce${c.grace > 1 ? 's' : ''}">${core.ico('star')}<span class="num">${c.grace}</span></button>`);
  run.runes.forEach((id, i) => {
    const def = RUNES[id];
    const ok = !!def?.usableIn.includes(c.phase) && !gate;
    out.push(`<button class="oss-cb-tok is-rune${ok ? '' : ' is-idle'}" type="button" data-act="oss-cb-rune" data-i="${i}" data-key="rune${i}-${core.esc(id)}" aria-label="${core.esc(def?.name ?? 'Rune')}">${runeIcon(id, { size: 22 })}<span>${core.esc(runeShort(def?.name ?? id))}</span></button>`);
  });
  const f = run.fioles;
  out.push(`<button class="oss-cb-tok is-fiole${f.charges > 0 ? '' : ' is-idle'}" type="button" data-act="oss-cb-fiole" data-key="fiole" aria-label="${core.esc(`Fiole : ${f.charges} sur ${f.max}, +${fioleHeal(run)} PV`)}">${core.ico('potion')}<span class="num">${f.charges}</span></button>`);
  if (run.relics.length) {
    out.push('<span class="oss-cb-sep" aria-hidden="true"></span>');
    for (const r of run.relics) out.push(`<span class="oss-cb-relic" data-uid="${core.esc(r.uid)}" data-key="relic-${core.esc(r.uid)}">${relicChip(r, {})}</span>`);
  }
  return `<div class="oss-cb-band" data-scroll data-key="band" aria-label="Garde, runes, fiole et reliques">${out.join('')}</div>`;
}

/** « Garder le meilleur » changerait-il la sélection ? (essai sur une copie : sinon le bouton ne ferait rien) */
function bestChanges(run, c) {
  const dice2 = c.dice.map((d) => ({ ...d }));
  holdBest({ ...run, combat: { ...c, dice: dice2 } });
  return dice2.some((d, i) => d.state !== c.dice[i].state);
}

const waitBar = (core, text) => `<div class="action-bar oss-cb-actions is-wait"><p class="oss-cb-wait" aria-live="polite">${core.esc(text)}</p></div>`;

function actionsHtml(core, run, c, cast, gate, calm) {
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  if (gate) {
    const n = c.dice.filter((d) => d.state !== 'sealed').length;
    return `<div class="action-bar oss-cb-actions is-roll">
      <button class="btn btn-primary btn-lg btn-ico oss-cb-roll" type="button" data-act="oss-cb-roll"${busy ? ' disabled' : ''}>${core.ico('dice')}<span class="btn-t">Lancer<small>${n} ${n > 1 ? 'dés' : 'dé'}</small></span></button>
    </div>`;
  }
  // issue pas encore annoncée (Farkle ou fin découverts par un lancer qui roule encore) : la barre d'un tour ordinaire,
  // gestes coupés, la même que pour un lancer qui marque, pour ne pas la trahir ; après l'annonce, Continuer / butin
  const hide = veiled(run, c);
  if (c.phase === 'busted' && !hide) {
    const sub = c.wager ? 'la partie est perdue' : 'au tour de l’ennemi';
    return `<div class="action-bar oss-cb-actions"><button class="btn btn-primary btn-lg" type="button" data-act="oss-cb-next">Continuer<small>${sub}</small></button></div>`;
  }
  if (ENDED.includes(c.phase) && !hide) {
    const label = c.wager ? 'Quitter la table' : c.phase === 'won' ? 'Prendre le butin' : 'Voir le bilan';
    return `<div class="action-bar oss-cb-actions"><button class="btn btn-primary btn-lg" type="button" data-act="oss-cb-next">${label}</button></div>`;
  }
  if (scoring) return waitBar(core, 'Vous encaissez…');
  if (c.phase === 'enemyTurn') return waitBar(core, `${name} joue…`);
  const free = calm && !busy && !hide;
  const valid = free && canCommit(run);
  const info = rerollInfo(c.dice);
  const cold = info.hot && c.activeCurses.includes('noHotDice');
  const any = free && c.dice.some((d) => d.state === 'table') && bestChanges(run, c);
  const rerollSub = cold ? 'dés froids' : info.hot ? 'dés brûlants' : `${info.count} ${info.count > 1 ? 'dés' : 'dé'}`;
  const bankSub = valid && cast ? (c.wager ? `${core.fmt(cast.damage)} sur ${core.fmt(c.wager.target)}` : `${core.fmt(cast.damage)} dégâts`) : c.dice.some((d) => d.state === 'held') ? 'dé sans points' : 'gardez un dé';
  // ordre de lecture : [Garder le meilleur] [Encaisser] [Relancer] ; Encaisser reste le seul principal
  return `<div class="action-bar oss-cb-actions">
    <button class="btn btn-ghost oss-cb-best" type="button" data-act="oss-cb-best"${any ? '' : ' disabled'}>${core.ico('check')}<span>Garder le meilleur</span></button>
    <button class="btn btn-primary oss-cb-bank" type="button" data-act="oss-cb-bank"${valid ? '' : ' disabled'}>Encaisser<small>${bankSub}</small></button>
    <button class="btn btn-secondary oss-cb-reroll${info.hot ? ' is-hot' : ''}" type="button" data-act="oss-cb-reroll"${valid && !cold ? '' : ' disabled'}>Relancer<small>${rerollSub}</small></button>
  </div>`;
}

/** Farkle avec une rune qui peut sauver le tour : le choix, sur un cartouche de parchemin. */
function overlayHtml(core, run, c) {
  if (c.phase !== 'busted' || revealed !== bustKey(run, c)) return '';
  const runes = run.runes
    .map((id, i) => ({ def: RUNES[id], i }))
    .filter(({ def }) => def?.usableIn.includes('busted'))
    .map(({ def, i }) => `<button class="btn btn-secondary oss-cb-save" type="button" data-act="oss-cb-rune-use" data-i="${i}">${core.esc(def.name)}<small>${core.esc(def.desc)}</small></button>`);
  if (!runes.length) return '';
  return `<div class="oss-cb-over" role="alertdialog" aria-labelledby="oss-cb-over-t" data-key="over">
    <div class="oss-cb-over-card">
      <h2 class="oss-cb-over-t" id="oss-cb-over-t">Rien ne marque</h2>
      <p>${c.wager ? 'La partie est perdue, sauf si une rune sauve le tour.' : 'Ce tour est perdu, sauf si une rune le sauve.'}</p>
      <div class="oss-cb-saves">${runes.join('')}</div>
    </div>
  </div>`;
}


/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

/** Tout ce que le rendu a besoin de savoir, lu une fois. */
function scene(run, c) {
  const gate = isGated(c);
  const selecting = c.phase === 'selecting' && !gate;
  const preview = selecting ? previewHeld(run) : null;
  const cast = preview?.valid && !disp && !flow ? forecast(run) : null;
  return { gate, selecting, preview, cast, calm: !busy && dice.landed(), shown: shownState(run, c) };
}

const hudHtml = (ctx, run) => `<div class="oss-cb-hud" data-key="hud">${hud({ ...ctx, s: { ...ctx.s, run } }, { compact: true })}</div>`;

export function render(ctx) {
  ctxRef = ctx;
  const { core, s } = ctx;
  const run = s.run;
  const c = run?.combat;
  if (!c) return '<main class="screen oss oss-combat" data-oss-screen="combat"><p class="oss-cb-none">Aucun combat en cours.</p></main>';
  if (fight !== c) {
    if (fight) {
      dice.reset();
      resetState();
    }
    fight = c;
  }
  const { gate, selecting, preview, cast, calm, shown } = scene(run, c);
  renderedCalm = calm;
  const interactive = selecting && calm;
  const biome = run.map?.biome;
  // tapis vide : le résumé de l'échange prend la place de la devise du biome
  const motto = recapHtml(core, run, c) || (MAT?.mattoHtml ? MAT.mattoHtml(biome) : '<p class="oss-cb-motto" aria-hidden="true">Tentez le sort</p>');
  const inner = `<div class="oss-cb-inner">
      ${dice.zoneHtml(core, run, c, { interactive, gated: gate, motto })}
      <div class="oss-cb-foot">
        <div class="oss-cb-row" data-key="row" aria-label="Dés hors de la table">${dice.rowHtml(core, run, c, { interactive, dead: preview?.deadSlots ?? [], gated: gate })}</div>
        ${tallyHtml(core, shown.run, shown.c, preview, cast, gate)}
      </div>
    </div>`;
  const table = MAT?.matHtml ? MAT.matHtml(biome, { cls: 'oss-cb-mat', inner }) : `<div class="oss-cb-mat is-plain">${inner}</div>`;
  return `<main class="screen oss oss-combat${c.wager ? ' is-wager' : ''}${gate ? ' is-gated' : ''}" data-oss-screen="combat" data-phase="${c.phase}">
    ${hudHtml(ctx, shown.run)}
    ${foeHtml(core, shown.run, shown.c, cast)}
    <section class="oss-cb-table" data-key="table" aria-label="Tapis de dés" data-toast-anchor>
      ${table}
      ${turnHtml(core, run, c)}
      ${overlayHtml(core, run, c)}
    </section>
    ${bandHtml(core, shown.run, shown.c, gate)}
    ${actionsHtml(core, run, c, cast, gate, calm)}
    <p class="sr-only" data-key="say" data-morph-keep data-cb-say aria-live="polite"></p>
  </main>`;
}

export function before() {
  dice.remember();
}

export function after(ctx) {
  ctxRef = ctx;
  const { core, s } = ctx;
  const run = s.run;
  const c = run?.combat;
  if (!c) return;
  installDebug();
  const root = document.querySelector('.oss-combat');
  if (root) {
    if (MAT?.mountMat) MAT.mountMat(root);
    else drawFrames(root);
  }
  const p = plan;
  plan = null;
  // relance que le moteur a tournée en encaissement (malédiction « pas de dés brûlants ») : la séquence complète
  if (p?.kind === 'reroll' && c.lastEvents.some((e) => e.kind === 'bank')) {
    p.kind = 'score';
    scoring = true;
    flow = null;
    hold(p.view);
  }
  const quick = p?.kind === 'reroll';
  const gate = isGated(c);
  // une relance part dans le même geste ; rune et encaissement retiennent leur lancer jusqu'à la fin de la séquence
  dice.settle(core, run, c, { gated: gate, hold: !!p && p.kind !== 'enemy' && !quick });
  dice.glide();
  if (quick) rerolled(p, epoch);
  // rendu « calme » juste avant qu'un lancer parte : on redessine gestes coupés, puis à l'atterrissage
  if (renderedCalm && dice.flying()) queueMicrotask(() => live(epoch) && ctxRef.core.render());
  watchLanding();
  if (p && !quick) {
    const my = epoch;
    Promise.resolve().then(() => play(p, my));
    return;
  }
  if (!busy) Promise.resolve().then(() => idle(epoch));
}

/** Un lancer roule : l'écran se redessine quand tous les cubes sont posés (gestes rendus, étapes suivantes). */
function watchLanding() {
  if (landWatch || !dice.flying()) return;
  landWatch = true;
  const my = epoch;
  dice.landing().then(() => {
    landWatch = false;
    if (!live(my)) return;
    endFlow(); // les gains d'avant ont fini d'arriver, qu'ils aient volé ou non
    if (!busy) ctxRef.core.render();
  });
}

/* ------------------------------------------------------------------ */
/* Montrer un temps                                                    */
/* ------------------------------------------------------------------ */

const $ = (sel) => document.querySelector(`.oss-combat ${sel}`);
const rectOf = (el) => (el?.getClientRects().length ? el.getBoundingClientRect() : null);

/** Une annonce de fx.js (Farkle, seconde phase, fin), attendue jusqu'au bout ou abrégée ; un filet la coupe. */
async function announce(my, name, arg) {
  if (!alive(my)) return;
  noteEffect(name);
  try {
    await Promise.race([Promise.resolve(FX[name](arg)), wait(5000)]);
  } catch {
    await pause(800);
  }
}

/** Remplace un morceau de l'écran par son HTML du moment, sans toucher au tapis de dés. */
function swap(sel, html) {
  const el = $(sel);
  if (!el) return;
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  const next = t.content.firstElementChild;
  if (next?.tagName === el.tagName && next.dataset.key === el.dataset.key) morph(el, next);
  else if (next) el.replaceWith(next);
}

/** Récrit tout ce qui porte un chiffre (HUD, ennemi, compteur, bande, en-tête) d'après la vue courante. */
function paint() {
  const run = st().run;
  const c = run?.combat;
  if (!c || !ctxRef || !$('')) return;
  const { core } = ctxRef;
  const { gate, preview, cast, shown } = scene(run, c);
  swap('.oss-cb-hud', hudHtml(ctxRef, shown.run));
  swap('.oss-cb-scene', foeHtml(core, shown.run, shown.c, cast));
  swap('[data-cb-tally]', tallyHtml(core, shown.run, shown.c, preview, cast, gate));
  swap('.oss-cb-band', bandHtml(core, shown.run, shown.c, gate));
  swap('.oss-cb-turn', turnHtml(core, run, c));
  if (testing()) track({ screen: readScreen() });
}

function setView(v) {
  disp = v;
  paint();
}

const TERM_OF = GL?.PASSIVE_TERM ?? {};
const mark = (k) => $(`[data-cb-marks] [data-k="${k}"]`);

/** Ce qui s'allume pour une source : éléments ou rects (dés déjà repartis : leur place d'avant). */
function sourcesOf(src, rects) {
  const die = (slot) => rectOf($(`.oss-cb-row [data-cb-die][data-slot="${slot}"]`)) ?? rects?.get(slot) ?? null;
  const run = st().run;
  switch (src.kind) {
    case 'combo': return (src.slots ?? []).map(die);
    case 'trait': return (src.ref ?? []).map((uid) => die(run.dice.findIndex((d) => d.uid === uid)));
    case 'relic': {
      const el = $(`.oss-cb-relic[data-uid="${src.ref?.[0]}"]`);
      const band = el?.closest('.oss-cb-band');
      // relique hors de la bande visible : la bande s'y rend, sinon la lumière s'allumerait hors de l'écran
      if (band && el) {
        const a = el.getBoundingClientRect();
        const b = band.getBoundingClientRect();
        if (a.right > b.right || a.left < b.left) band.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
      }
      return [rectOf(el)];
    }
    case 'rule': return [rectOf($('.oss-cb-turn'))];
    case 'curse': return [rectOf(mark(`curse-${src.curse}`)) ?? rectOf($('[data-cb-marks]'))];
    case 'rune': return [src.rect ?? null];
    case 'fiole': return [rectOf($('.oss-cb-tok.is-fiole'))];
    case 'grace': return [rectOf($('.oss-cb-tok.is-grace'))];
    case 'poison': return [rectOf(mark('poison')) ?? rectOf($('[data-cb-sigil]'))];
    case 'shield': return [rectOf(mark('bouclier')) ?? rectOf($('.oss-cb-foe-life'))];
    case 'intent': return [rectOf($('[data-cb-intent]'))];
    case 'passive': return [rectOf(mark(TERM_OF[src.passive])) ?? rectOf($('[data-cb-sigil]'))];
    case 'affix': return [rectOf($('[data-cb-marks] [data-k^="affix-"]')) ?? rectOf($('[data-cb-sigil]'))];
    default: return [];
  }
}

const TARGET = {
  points: '[data-cb-q="points"]',
  mult: '[data-cb-q="mult"]',
  damage: '[data-cb-q="damage"]',
  foe: '.oss-cb-foe-life',
  shield: '.oss-cb-foe-life',
  poison: '[data-cb-marks] [data-k="poison"]',
  force: '[data-cb-intent]',
  curse: '[data-cb-marks]',
  hp: '.oss-hud-hp',
  guard: '.oss-cb-tok.is-guard',
  gold: '.oss-hud-gold',
  grace: '.oss-cb-tok.is-grace',
};
/** Où va un gain ; un jeton qui n'existe pas encore (Garde, poison) naîtra au début de sa rangée. */
const targetOf = (q) => {
  const r = rectOf($(TARGET[q] ?? ''));
  if (r) return r;
  if (q === 'poison') return rectOf($('[data-cb-sigil]'));
  const band = q === 'guard' || q === 'grace' ? rectOf($('.oss-cb-band')) : null;
  return band && { left: band.left, top: band.top, width: 44, height: band.height };
};

/** L'étiquette se pose sous le compteur (tour du joueur) ou sous l'en-tête (tour ennemi) : rien d'utile dessous. */
function perch(parts, foe) {
  // elle reste au-dessus du plateau : téléphone couché, la barre d'action est juste à côté
  const mat = rectOf($('.oss-cb-table'));
  const edges = mat && { left: mat.left, right: mat.right };
  if (foe) {
    const r = rectOf($('.oss-cb-turn'));
    return r && { ...edges, x: r.left + r.width / 2, y: r.bottom + 24 };
  }
  const t = rectOf($('.oss-cb-count'));
  if (!t) return null;
  const aims = new Set(parts.filter((p) => p.q === 'points' || p.q === 'mult').map((p) => p.q));
  const one = aims.size === 1 ? targetOf([...aims][0]) : null;
  return { ...edges, x: one ? one.left + one.width / 2 : t.left + t.width / 2, y: t.bottom + 21 };
}

/** Un gain se montre : la source s'allume, l'étiquette vole, puis (à l'appelant) le chiffre change. */
function showGain(s, ms, { rects, foe = false } = {}) {
  track({ gain: s.name, note: s.note, parts: s.parts.map((p) => `${p.q} ${p.text}`) });
  const say = $('[data-cb-say]');
  if (say) say.textContent = `${s.name}${s.note ? `, ${s.note}` : ''}${s.parts.length ? ` : ${s.parts.map((p) => `${p.text}${SAY[p.q] ?? ''}`).join(', ')}` : ''}`;
  const lit = sourcesOf(s.src, rects).filter(Boolean);
  const main = s.parts[0]?.q ?? 'points';
  for (const r of lit) FX.fxLamp(r, main, ms);
  FX.fxGain({ name: s.name, note: s.note, parts: s.parts.map((p) => ({ ...p, to: targetOf(p.q) })), from: lit[Math.floor((lit.length - 1) / 2)], at: perch(s.parts, foe), ms });
}
const SAY = { points: ' points', mult: ' mult', guard: ' Garde', gold: ' or', poison: ' poison', shield: ' bouclier' };

/** Le chiffre qui vient de changer bat une fois. */
function pulse(parts) {
  if (reduced()) return;
  for (const q of new Set(parts.map((p) => p.q))) {
    const el = $(q === 'hp' ? '.oss-hud-hpn' : q === 'foe' || q === 'shield' ? '.oss-cb-foe-hp' : `${TARGET[q]}${['points', 'mult', 'damage'].includes(q) ? ' > b' : ''}`);
    el?.animate([{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }
}

function shake(sel) {
  if (reduced()) return;
  $(sel)?.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 260 });
}

/** Un temps entier : montrer, attendre que les pastilles entrent, changer le chiffre. */
async function beat(my, s, ms, opts = {}) {
  if (!alive(my)) return;
  if (!hurry) showGain(s, ms, opts);
  await pause(ms * FX.GAIN_LAND);
  if (!alive(my)) return;
  if (hurry) FX.fxStop();
  setView(s.after);
  pulse(s.parts);
  if (s.parts.some((p) => p.q === 'hp' && p.n < 0)) {
    shake('.oss-hud-hp');
    ctxRef.core.vibrate?.(40);
  }
  await pause(ms * (1 - FX.GAIN_LAND));
}

/** Les sources du tour, pour le détail (toucher DÉGÂTS). */
function record(run, c, steps) {
  const key = srcKey(run, c);
  if (journal.key !== key) journal = { key, steps: [], prev: journal.steps.length ? journal.steps : null };
  journal.steps.push(...steps.filter((s) => (s.type === 'gain' && !s.quiet) || s.type === 'join'));
}

/* ------------------------------------------------------------------ */
/* Relance : les gains arrivent pendant que les dés roulent            */
/* ------------------------------------------------------------------ */

/** Fin du récit de la relance : l'écran montre le moteur (moins ce que le lancer cache encore). */
function endFlow() {
  if (!flow) return;
  for (const t of flow.timers) clearTimeout(t);
  flow = null;
  paint();
}

/**
 * Relance : les dés sont déjà repartis ; chaque gain quitte ses dés (ou sa relique) pour son bloc, sans rien retenir.
 * Si les dés se posent avant la fin, le compteur saute au total. Ce qui dépend des nouveaux dés (Grâce, Farkle) attend
 * qu'ils soient posés ; les tutos levés ici attendent le prochain moment calme qui n'est pas une relance.
 */
function rerolled(p, my) {
  const run = st().run;
  const c = run.combat;
  const { steps } = scoreStory(p.view, run, c, p.combos);
  record(run, c, steps);
  lastHp = steps.at(-1)?.after.hp ?? p.view.hp; // un Farkle mortel se tait jusqu'à ce que les dés soient posés
  const beats = steps.filter((s) => !s.quiet);
  if (flow) for (const t of flow.timers) clearTimeout(t);
  const f = (flow = { view: p.view, timers: [] });
  paint();
  const D = Math.min(460, FLOW / Math.max(1, beats.length));
  beats.forEach((s, i) => {
    f.timers.push(setTimeout(() => flow === f && live(my) && showGain(s, D, p), i * D));
    f.timers.push(setTimeout(() => {
      if (flow !== f || !live(my)) return;
      f.view = s.after;
      paint();
      pulse(s.parts);
    }, (i + FX.GAIN_LAND) * D));
  });
  f.timers.push(setTimeout(() => flow === f && live(my) && endFlow(), beats.length * D));
  if (steps.some((s) => s.name === 'Dés brûlants')) tutoHold.push('hot');
  if (steps.some((s) => s.parts.some((x) => x.q === 'poison'))) tutoHold.push('poison');
  if (c.grace < p.grace) {
    // la Grâce a relancé une table qui ne marquait pas : dit une fois les dés posés, sans rien bloquer
    const key = dice.rollKey(run, c);
    dice.landing().then(() => {
      const c2 = live(my) ? st().run.combat : null;
      if (!c2 || dice.rollKey(st().run, c2) !== key || c2.phase !== 'selecting') return;
      noteEffect('grace');
      showGain(graceStep(), 900);
      graceSeen = srcKey(st().run, c2);
      paint();
    });
  }
}

const graceStep = () => ({ type: 'gain', name: 'Grâce', note: 'table relancée', src: { kind: 'grace' }, parts: [{ q: 'grace', n: -1, text: '−1' }], quiet: false });

/** Grâce dépensée, gestes coupés (début de tour, rune) : un temps, comme les autres. */
async function graceBeat(my) {
  noteEffect('grace');
  const run = st().run;
  const c = run.combat;
  const from = shownView(run, c);
  await beat(my, { ...graceStep(), after: { ...from, grace: c.grace } }, 900);
  graceSeen = srcKey(run, c);
}

async function phaseBanner(my, s) {
  await announce(my, 'fxBanner', { title: 'Seconde phase', sub: s.note, tone: 'phase' });
  if (!alive(my)) return;
  setView(s.after);
  queueTuto('phase2');
}

/** Attend que tous les cubes soient posés (filet : environ 10 s). */
async function untilLanded(my) {
  for (let i = 0; i < 40 && alive(my) && !dice.landed(); i++) await Promise.race([dice.landing(), wait(250)]);
}

/* ------------------------------------------------------------------ */
/* Tutos (moments calmes)                                              */
/* ------------------------------------------------------------------ */

function queueTuto(...keys) {
  for (const k of keys) if (k && !tutoQ.includes(k)) tutoQ.push(k);
}

/** Combat → moments déjà servis (« 2:avant ») : une leçon au plus par moment. */
const taught = new WeakMap();

/** Première leçon du combat pas encore vue parmi `keys`, une seule par moment (avant « Lancer », dés posés). */
function lesson(c, moment, ...keys) {
  if (!TUTO?.isSeen) return;
  const done = taught.get(c) ?? new Set();
  const k = `${c.turnNumber}:${moment}`;
  const next = done.has(k) ? null : keys.find((x) => !TUTO.isSeen(x));
  if (!next) return;
  done.add(k);
  taught.set(c, done);
  queueTuto(next);
}

const sheetOpen = () => !!document.querySelector('#sheet:not([hidden])');
const calmNow = () => !busy && dice.landed() && !FX?.fxBusy?.() && !sheetOpen();

/** Montre le premier tuto en attente qui n'a pas encore été vu ; vrai s'il s'est ouvert. */
function flushTuto() {
  if (!TUTO?.maybe || !ctxRef || !calmNow()) return false;
  while (tutoQ.length) {
    const k = tutoQ.shift();
    let shown = false;
    try {
      shown = !!TUTO.maybe(ctxRef.core, k);
    } catch {
      shown = false;
    }
    if (shown) {
      noteEffect(`tuto:${k}`);
      return true;
    }
  }
  return false;
}

async function sheetClosed(my) {
  while (alive(my) && sheetOpen()) await wait(250);
}

/* ------------------------------------------------------------------ */
/* Séquences                                                           */
/* ------------------------------------------------------------------ */

async function play(p, my) {
  if (!alive(my)) return;
  busy = true;
  try {
    if (p.kind === 'enemy') await playEnemy(p, my);
    else await playScore(p, my);
  } finally {
    if (my === epoch) {
      lastHp = disp?.hp ?? null;
      quiet();
      if (live(my)) ctxRef.core.render();
    }
  }
}

/** Fin d'une séquence : les gestes reviennent, l'écran montre le moteur. */
function quiet() {
  busy = false;
  hurry = false;
  disp = null;
  scoring = false;
  counting = false;
  side = null;
}

/**
 * Encaisser, rune, fiole : un temps par source, puis la réunion et le coup. Un lancer retenu (rune) part ensuite, et ce
 * qui dépend des nouveaux dés (Grâce) attend qu'ils soient posés. La relance n'y passe pas (rerolled), sauf quand le
 * moteur l'a tournée en encaissement.
 */
async function playScore(p, my) {
  const run = st().run;
  const c = run.combat;
  // rune, fiole : la vue d'après est celle de l'écran (ce que le lancer cache encore reste caché)
  disp = null;
  const steps =
    p.kind === 'fiole' ? diffStory(p.view, shownView(run, c), 'Fiole', { kind: 'fiole' })
    : p.kind === 'rune' ? diffStory(p.view, shownView(run, c), p.from.name, { kind: 'rune', rect: p.from.rect }, p.from.text())
    : scoreStory(p.view, run, c, p.combos).steps;
  record(run, c, steps);
  disp = p.view;
  side = 'you';
  counting = steps.some((s) => s.type === 'join');
  ctxRef.core.render();
  await pause(LEAD);
  const beats = steps.filter((s) => s.type === 'gain' && !s.quiet).length;
  const D = p.kind === 'score' ? beatMs(beats) : 760;
  for (const s of steps) {
    if (!alive(my)) return;
    if (s.type === 'gain') {
      if (s.quiet) continue;
      await beat(my, s, D, p);
      if (s.parts.some((x) => x.q === 'poison')) queueTuto('poison');
    } else if (s.type === 'join') await join(my, s, c);
    else if (s.type === 'strike') await strike(my, s);
    else if (s.type === 'phase') await phaseBanner(my, s);
  }
  if (!alive(my)) return;
  if (c.grace < p.grace) disp = { ...disp, grace: p.grace };
  // la relance d'une rune part maintenant ; ce qui dépend des nouveaux dés attend qu'ils soient posés
  dice.release();
  await untilLanded(my);
  if (alive(my) && c.grace < p.grace) await graceBeat(my);
}

/** POINTS et MULT se rejoignent : DÉGÂTS apparaît. */
async function join(my, s, c) {
  noteEffect('fxBank');
  if (!hurry) FX.fxJoin({ items: ['points', 'mult'].map((q) => ({ q, text: $(`[data-cb-${q}]`)?.textContent ?? '', rect: rectOf($(TARGET[q])) })), to: rectOf($(TARGET.damage)), ms: JOIN });
  await pause(JOIN * 0.72);
  if (!alive(my)) return;
  counting = false;
  track({ join: s.damage });
  setView(s.after);
  pulse([{ q: 'damage' }]);
  const say = $('[data-cb-say]');
  if (say) say.textContent = `${ctxRef.core.fmt(s.damage)} dégâts`;
  recap = { key: '', you: c.wager ? '' : `${ctxRef.core.fmt(s.damage)} dégâts`, foe: '' };
  await pause(JOIN * 0.28 + (c.wager ? 500 : 0));
}

/** Le nombre part frapper : le bouclier d'abord, puis les PV. */
async function strike(my, s) {
  const { fmt } = ctxRef.core;
  noteEffect('strike');
  let from = rectOf($(TARGET.damage));
  const throwIt = (q, n, ms) => {
    track({ strike: q, n });
    if (!hurry) FX.fxStrike({ q, text: `−${fmt(n)}${q === 'shield' ? '' : ' PV'}`, from, to: targetOf('foe'), ms });
  };
  if (s.absorbed > 0) {
    throwIt('shield', s.absorbed, HIT + SHIELD);
    await pause(HIT);
    if (!alive(my)) return;
    setView(s.afterShield);
    pulse([{ q: 'shield' }]);
    await pause(SHIELD);
    from = null; // le reste passe au travers : il se lit sur place
  }
  if (s.rest > 0 && alive(my)) {
    throwIt('foe', s.rest, HIT + REST);
    await pause(from ? HIT : 60);
    if (!alive(my)) return;
    setView(s.after);
    pulse([{ q: 'foe' }]);
    shake('.oss-cb-sigil');
    await pause(REST);
  }
  if (alive(my)) setView(s.after);
}

/** Tour ennemi, dans l'ordre du moteur, puis la main revient au joueur. */
async function playEnemy(p, my) {
  const run = st().run;
  const c = run.combat;
  const steps = enemyStory(p.view, run, c, { shifted: p.shifted });
  disp = p.view;
  side = 'foe';
  ctxRef.core.render();
  await pause(TURN);
  const n = steps.filter((s) => s.type === 'gain' && !s.quiet).length;
  const D = n > 4 ? 500 : FOE;
  for (const s of steps) {
    if (!alive(my)) return;
    if (s.type === 'phase') await phaseBanner(my, s);
    else if (s.type === 'turn') {
      side = 'you';
      setView(s.after);
      await pause(260);
    } else if (!s.quiet) {
      if (s.intent) {
        noteEffect('fxEnemy');
        lift();
      }
      await beat(my, s, s.intent ? D + 160 : D, { foe: side === 'foe' });
      if (s.src.kind === 'poison') queueTuto('poison');
      if (s.parts.some((x) => x.q === 'curse')) queueTuto('curse');
    }
  }
  if (recap && !ENDED.includes(c.phase)) recap = { ...recap, key: srcKey(run, c), foe: foeWords(steps).join(', ') };
}

/** L'intention avance d'un pas avant le coup. */
function lift() {
  if (reduced() || hurry) return;
  $('[data-cb-intent]')?.animate([{ transform: 'none' }, { transform: 'translateY(6px) scale(1.18)', offset: 0.45 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 0.6, 0.25, 1)' });
}

/** Étapes automatiques selon la phase (aussi au retour sur une sauvegarde). */
function idle(my) {
  if (!alive(my) || busy) return;
  const run = st().run;
  const c = run.combat;
  if (isGated(c)) {
    // moment calme avant « Lancer » : les tutos du combat passent ici
    const tier = safeEnemy(c)?.tier;
    queueTuto(...tutoHold.splice(0));
    queueTuto(tier === 'elite' ? 'elite' : tier === 'boss' ? 'boss' : '', run.runes.length ? 'rune' : '', c.activeCurses.length || c.pendingCurses.length ? 'curse' : '', c.enemy.poison > 0 ? 'poison' : '');
    // le premier tour se joue sans carte avant « Lancer » ; l'ennemi a frappé, son intention parle ensuite
    if (c.turnNumber > 1) lesson(c, 'avant', 'combat:5', 'combat:3');
    tutoSoon(my);
    return;
  }
  if (!dice.landed()) return; // l'atterrissage redessine l'écran (watchLanding)
  // dés posés d'un coup (mouvement réduit) sur un Farkle : le compteur est complet avant de se vider
  if (c.phase !== 'selecting') endFlow();
  // Grâce dépensée sur le lancer de début de tour : annoncée une fois les dés posés
  if (c.turn.graceUsed && graceSeen !== srcKey(run, c) && c.phase === 'selecting') {
    if (c.turn.rolls > 1) {
      graceSeen = srcKey(run, c); // relance (dite par rerolled) ou reprise : pas deux fois
      paint();
    } else {
      sequence(my, () => graceBeat(my));
      return;
    }
  }
  if (c.phase === 'enemyTurn' && !c.wager) {
    const k = `enemy:${c.turnNumber}`;
    if (armed.has(k)) return;
    armed.add(k);
    enemySoon(my, k);
    return;
  }
  if (c.phase === 'busted') {
    const k = bustKey(run, c);
    if (armed.has(k)) return;
    armed.add(k);
    farkle(my, k);
    return;
  }
  if (ENDED.includes(c.phase)) {
    const k = endKey(c);
    if (armed.has(k)) return;
    armed.add(k);
    ending(my);
    return;
  }
  // au milieu d'un enchaînement de relances, aucun tuto ne s'ouvre : il attend le prochain début de tour
  if (c.phase === 'selecting' && c.turn.rolls > 1) return;
  if (c.phase === 'selecting') lesson(c, 'dés', 'combat:1', 'combat:4');
  tutoSoon(my);
}

/** Tutos en attente : maintenant si c'est calme, sinon un peu plus tard (une annonce finit de s'effacer). */
function tutoSoon(my) {
  if (!tutoQ.length || !TUTO?.maybe) return;
  if (flushTuto() || sheetOpen()) return;
  if (!busy) later(450, () => !busy && alive(my) && tutoSoon(my));
}

/** Petite séquence hors action : gestes coupés le temps qu'elle dure. */
async function sequence(my, fn) {
  busy = true;
  try {
    await fn();
  } finally {
    if (my === epoch) {
      quiet();
      if (live(my)) ctxRef.core.render();
    }
  }
}

async function enemySoon(my, k) {
  busy = true;
  await pause(300); // l'en-tête a basculé : on le lit
  if (!alive(my)) return;
  busy = false;
  // premier encaissement : les dégâts sont tombés, l'ennemi attend que la carte soit lue
  if (st().run.combat.lastDamage > 0) queueTuto('combat:2');
  flushTuto();
  // une feuille ouverte (carte, fiche de l'ennemi) cacherait son tour : il attend qu'elle se ferme
  await sheetClosed(my);
  if (!alive(my)) return;
  const run = st().run;
  const c = run.combat;
  if (c.phase !== 'enemyTurn' || armed.has(`${k}:done`)) return;
  armed.add(`${k}:done`);
  // reprise au milieu de l'échange : ce que votre tour a donné se relit dans le moteur
  recap ??= { key: '', you: c.lastDamage === null ? 'rien ne marque, tour perdu' : `${ctxRef.core.fmt(c.lastDamage)} dégâts`, foe: '' };
  plan = snapshot('enemy', run, c);
  hold(plan.view);
  side = 'foe';
  session.act(ctxRef.core, runEnemyTurn);
}

/** Ce que le Farkle fait perdre tombe du compteur. */
async function fall(my) {
  const items = ['points', 'mult'].map((q) => ({ q, text: $(`[data-cb-${q}]`)?.textContent ?? '', rect: rectOf($(TARGET[q])) }));
  if (!hurry) FX.fxFall({ items, ms: FALL + 120 });
  track({ fall: items.map((i) => `${i.q} ${i.text}`) });
  fell = srcKey(st().run, st().run.combat);
  if (disp) disp = { ...disp, points: 0, mult: 0, xmult: 1 };
  record(st().run, st().run.combat, [lostStep(shownView(st().run, st().run.combat))]);
  paint();
  await pause(FALL);
}

/**
 * Le Farkle, une fois les dés posés : la perte (sauf si une rune peut encore sauver le tour), la bannière, puis ses
 * effets un par un (reliques, PV perdus). Rend vrai si une rune peut sauver.
 */
async function bust(my, k) {
  await untilLanded(my);
  await sheetClosed(my);
  if (!alive(my)) return false;
  const run = st().run;
  const c = run.combat;
  const from = shownView(run, c); // vue d'avant l'annonce : rien du Farkle dedans
  const lost = { points: Math.round(from.points), mult: Math.round(from.mult * from.xmult * 100) / 100 };
  const { bust: events } = splitBust(c.lastEvents, run, c);
  const saving = c.phase === 'busted' && run.runes.some((id) => RUNES[id]?.usableIn.includes('busted'));
  disp = from;
  side = 'you';
  told = k;
  recap = { key: '', you: lost.points > 0 ? `rien ne marque, ${ctxRef.core.fmt(lost.points)} points perdus` : 'rien ne marque, tour perdu', foe: '' };
  if (!saving) await fall(my);
  await announce(my, 'fxFarkle', { lost, saved: saving });
  const steps = bustStory(disp ?? from, run, c, events);
  record(run, c, steps);
  for (const s of steps) if (!s.quiet && alive(my)) await beat(my, s, FOE, { foe: true });
  return saving;
}

async function farkle(my, k) {
  busy = true;
  const saving = await bust(my, k);
  if (!alive(my)) return;
  quiet();
  queueTuto('farkle');
  if (saving) revealed = k;
  ctxRef.core.render();
  if (flushTuto()) await sheetClosed(my);
  if (!saving) ackBust(my, k);
}

/** Victoire, défaite, fin de partie : la bannière, puis l'écran suivant. */
async function ending(my) {
  busy = true;
  await untilLanded(my);
  if (!alive(my)) return;
  const run = st().run;
  const c = run.combat;
  const core = ctxRef.core;
  // mort sur un Farkle : le Farkle d'abord, avec ce qu'il coûte
  if (lostOnBust(run, c)) {
    await bust(my, endKey(c));
    if (!alive(my)) return;
  }
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  let title;
  let sub;
  let tone;
  if (c.wager) {
    const won = c.phase === 'won';
    tone = won ? 'victory' : 'defeat';
    title = won ? 'Partie gagnée' : 'Mise perdue';
    sub = won ? `Vous empochez ${core.fmt(c.wager.stake * 2)} or.` : `${c.lastDamage !== null ? `${core.fmt(c.lastDamage)} sur ${core.fmt(c.wager.target)} : ` : ''}la mise de ${core.fmt(c.wager.stake)} or reste au Tenancier.`;
  } else if (c.phase === 'won') {
    tone = 'victory';
    title = 'Victoire';
    sub = `${name} tombe. ${core.fmt(c.totalDamage)} dégâts en ${c.turnNumber} ${c.turnNumber > 1 ? 'tours' : 'tour'}.`;
  } else {
    tone = 'defeat';
    title = 'Vous tombez';
    const ash = run.cendres > 1 ? ` Les ${core.fmt(run.cendres)} cendres portées sont perdues.` : run.cendres === 1 ? ' La cendre portée est perdue.' : '';
    sub = `${name} a eu raison de vous.${ash}`;
  }
  await sheetClosed(my); // la bannière et l'écran suivant ne passent pas sous une feuille ouverte
  if (!alive(my)) return;
  told = endKey(c);
  ctxRef.core.render(); // la barre passe à « Prendre le butin » : elle abrège la bannière au lieu de montrer un tour éteint
  await announce(my, 'fxBanner', { title, sub, tone });
  if (!alive(my)) return;
  busy = false;
  finish(my);
}

function ackBust(my, k) {
  if (!alive(my)) return;
  const run = st().run;
  const c = run.combat;
  if (c.phase !== 'busted' || bustKey(run, c) !== k) return;
  revealed = null;
  session.act(ctxRef.core, acknowledgeBust);
}

/** « Continuer » après avoir renoncé à la rune : le tour tombe pour de bon, puis la suite. */
async function giveUp(my, k) {
  busy = true;
  revealed = null;
  ctxRef.core.render();
  await fall(my);
  if (!alive(my)) return;
  quiet();
  ackBust(my, k);
}

function finish(my) {
  if (!alive(my)) return;
  const s = st();
  const c = s.run.combat;
  if (!ENDED.includes(c.phase)) return;
  const core = ctxRef.core;
  dice.reset();
  resetState();
  session.act(core, finishCombat, s.meta);
}

/* ------------------------------------------------------------------ */
/* Gestes                                                              */
/* ------------------------------------------------------------------ */

// Un toucher pendant une séquence la finit tout de suite ; fx.js abrège lui-même l'annonce en cours.
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    () => {
      if (!busy || !live(epoch)) return;
      hurry = true;
      FX.fxStop();
      wake?.();
    },
    { capture: true, passive: true }
  );
}

function scoreAct(core, kind, fn, ...args) {
  const s = st();
  const c = s.run?.combat;
  if (!c || busy || isGated(c) || !dice.landed()) return;
  endFlow();
  plan = snapshot(kind, s.run, c, kind === 'rune' ? runeFrom(s.run, c, args[0]) : null);
  // rendu suivant : gestes coupés jusqu'à la fin de la séquence (play) ; une relance ne coupe rien, ses dés en vol
  // suffisent (les boutons reviennent à l'atterrissage)
  if (kind === 'reroll') flow = { view: plan.view, timers: [] };
  else hold(plan.view);
  scoring = kind === 'score';
  session.act(core, fn, ...args);
}

/** L'action va muter le moteur : l'écran garde ses chiffres jusqu'au récit (sinon le total passerait en un éclair). */
function hold(view) {
  busy = true;
  disp = view;
}

/** La rune qui part : son nom, sa place dans la bande, et le mot du moteur si aucun chiffre ne change. */
function runeFrom(run, c, i) {
  const name = RUNES[run.runes[i]]?.name ?? 'Rune';
  return { name, rect: rectOf($(`.oss-cb-tok.is-rune[data-i="${i}"]`)), text: () => (c.lastEvents.find((e) => e.kind === 'rune')?.text ?? '').replace(/^Rune [^:]+ : /, '').replace(/\.$/, '') };
}

const canTouch = (c) => !!c && c.phase === 'selecting' && !busy && !isGated(c) && dice.landed();

export const actions = {
  'oss-cb-roll': (_el, core) => {
    const c = st().run?.combat;
    if (!c || busy || !isGated(c)) return;
    launched.set(c, c.turnNumber);
    core.closeModal?.();
    core.render();
  },
  'oss-cb-hold': (el, core) => {
    const c = st().run?.combat;
    if (!canTouch(c)) return;
    const slot = Number(el.dataset.slot ?? el.closest('[data-slot]')?.dataset.slot);
    if (!Number.isInteger(slot)) return;
    endFlow(); // le joueur reprend la main : le compteur est à jour tout de suite
    session.act(core, toggleHold, slot);
  },
  'oss-cb-best': (_el, core) => {
    const c = st().run?.combat;
    if (!canTouch(c)) return;
    endFlow();
    session.act(core, holdBest);
  },
  'oss-cb-reroll': (_el, core) => {
    const run = st().run;
    if (!run?.combat || !canCommit(run)) return;
    scoreAct(core, 'reroll', rollAgain);
  },
  'oss-cb-bank': (_el, core) => {
    const run = st().run;
    if (!run?.combat || !canCommit(run)) return;
    scoreAct(core, 'score', bank);
  },
  'oss-cb-next': () => {
    const my = epoch;
    const run = st().run;
    const c = run?.combat;
    if (!c) return;
    if (busy) {
      hurry = true;
      wake?.();
      FX?.fxSkip?.();
      return;
    }
    if (!dice.landed()) return;
    if (c.phase === 'busted') {
      const k = bustKey(run, c);
      if (fell === srcKey(run, c)) ackBust(my, k);
      else giveUp(my, k);
      return;
    }
    if (ENDED.includes(c.phase)) finish(my);
  },
  'oss-cb-foe': (_el, core) => {
    const run = st().run;
    if (!run?.combat) return;
    const shown = shownState(run, run.combat);
    core.openModal(foeSheet(core, shown.run, shown.c), 'oss-cb-sheet');
  },
  'oss-cb-tally': (_el, core) => {
    const run = st().run;
    const c = run?.combat;
    if (!c) return;
    const now = journal.key === srcKey(run, c) ? journal.steps : [];
    const shown = shownState(run, c);
    // tapis vide : le tour qui vient de finir ; sinon celui qui se joue
    const before = !now.length && isGated(c) ? (journal.key === srcKey(run, c) ? journal.prev : journal.steps) : null;
    core.openModal(tallySheet(core, shown.run, shown.c, before?.length ? before : now, { past: !!before?.length }), 'oss-cb-sheet');
  },
  'oss-cb-rune': (el, core) => {
    const run = st().run;
    const c = run?.combat;
    if (c) core.openModal(runeSheet(core, run, c, Number(el.dataset.i), { locked: isGated(c) || busy }), 'oss-cb-sheet');
  },
  'oss-cb-rune-use': (el, core) => {
    const run = st().run;
    const c = run?.combat;
    const i = Number(el.dataset.i);
    const def = RUNES[run?.runes[i]];
    core.closeModal();
    if (!c || !def || !def.usableIn.includes(c.phase)) return;
    if (busy || !dice.landed()) return; // une fiole se boit encore : le choix reste à l'écran
    revealed = null;
    scoreAct(core, 'rune', useRune, i);
  },
  'oss-cb-fiole': (_el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(fioleSheet(core, shownState(run, run.combat).run), 'oss-cb-sheet');
  },
  'oss-cb-fiole-use': (_el, core) => {
    core.closeModal();
    const run = st().run;
    const c = run?.combat;
    if (!c || busy || ENDED.includes(c.phase)) return;
    if (run.fioles.charges <= 0 || run.hp >= run.maxHp || fiolesBlocked(run)) return;
    // la fiole ne touche pas aux dés : permise avant « Lancer », et sans attendre un lancer
    endFlow();
    plan = snapshot('fiole', run, c);
    hold(plan.view);
    session.act(core, useFiole);
  },
  'oss-cb-note': (el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(noteSheet(core, run, shownState(run, run.combat).c, el.dataset.k), 'oss-cb-sheet');
  },
};
