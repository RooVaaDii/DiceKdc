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
//   plateau du biome (mat.js : cadre et cuir de l'hôte) avec la zone 3D, la rangée des dés de côté et la ligne
//   « Points du tour × Mult du tour = Dégâts » · bande Garde / Grâce / runes / fiole / reliques · barre d'action.
//   Téléphone couché : la scène à gauche (sous le HUD, sur la bande et la barre), le tapis à droite.
//
// Le tour en trois temps :
//   1. « Lancer » : le moteur a déjà tiré le lancer de début de tour (startCombat, runEnemyTurn, acknowledgeBust).
//      Tant que le joueur n'a pas touché « Lancer » (`launched`), le tapis est vide, devise du biome seule, aucune
//      valeur dans le DOM ; un seul bouton, « Lancer ». Après un rechargement, on revient là.
//   2. Les dés roulent ; RIEN ne s'annonce avant que tous les cubes soient posés (dice.landing()).
//   3. Le joueur garde, puis [Garder le meilleur] [Encaisser] [Relancer]. Une relance part TOUT DE SUITE : les dés
//      gardés glissent dans la rangée, la ligne du tour prend ses nouveaux points et son mult (petits « +N » qui
//      montent, sans rien bloquer), les dés repartent dans le même geste et les boutons reviennent dès qu'ils sont
//      posés ; les dés brûlants et la Grâce n'y sont qu'une marque discrète. Un encaissement raconte chaque étape, puis
//      « Points × Mult = Dégâts », puis les dégâts sur l'ennemi, puis le tour ennemi (poison qui ronge, régénération,
//      intention qui frappe, malédictions), puis le tapis revient vide avec « Lancer ».
// Les annonces viennent de fx.js (EXT.fx), une à la fois, à son rythme (FX_PACE) ; un toucher pendant une séquence
// abrège l'annonce en cours et raccourcit les pauses suivantes. Les tutos du combat (tuto.js) passent aux moments
// calmes : aucun dé en vol, aucune annonce, aucune feuille ouverte.
//
// Contrôles (?test=1) : window.__oss.combat.debug() → { throwAt, landedAt, firstEffectAt, early, … } (horodatages
// Date.now ; `early` liste les effets montrés pendant qu'un lancer roulait : doit rester vide).
import * as session from './session.js';
import { hud, relicChip } from './kit.js';
import { biomeArt, biomeTint, enemyPortrait, rankBanner, runeIcon } from './art.js';
import { drawFrames } from '../art.js';
import * as dice from './combat-dice.js';
import {
  acknowledgeBust,
  bank,
  canCommit,
  currentIntent,
  holdBest,
  intentLabel,
  previewHeld,
  rollAgain,
  runEnemyTurn,
  toggleHold,
  useRune,
} from '../../ossuaire/core/combat.js';
import { finishCombat, fioleHeal, fiolesBlocked, useFiole } from '../../ossuaire/core/run.js';
import { AFFIXES, CURSES, RUNES } from '../../ossuaire/content/index.js';
import { comboLabel } from '../../ossuaire/core/scoring.js';
import {
  EXT,
  applyEvent,
  bankEstimate,
  eventLine,
  fioleSheet,
  foeSheet,
  hasTerm,
  intentGlyph,
  noteSheet,
  passiveInfo,
  phaseMark,
  poisonLoss,
  product,
  rerollInfo,
  runeSheet,
  safeEnemy,
  tallySheet,
} from './combat-info.js';

const { mat: MAT, fx: FX, gl: GL, tuto: TUTO } = EXT;

/* ------------------------------------------------------------------ */
/* Rythme                                                              */
/* ------------------------------------------------------------------ */

// Repli quand fx.js manque ou ne donne pas la durée (ms) ; sinon FX_PACE fait foi.
const PACE = { lead: 240, gap: 180, combo: 1000, step: 800, bank: 1500, damage: 1000, farkle: 1700, enemy: 1200, status: 1000, banner: 1700 };
const pace = (k) => {
  const v = FX?.FX_PACE?.[k];
  return typeof v === 'number' ? v : PACE[k];
};
const ENEMY_DELAY_MS = 700; // l'ennemi prend la main
const STRIKE_MS = 280; // l'intention se lève avant le coup
const FAST_MS = 90; // pause quand le joueur a touché pour accélérer

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* État local (non sauvegardé)                                         */
/* ------------------------------------------------------------------ */

let ctxRef = null;
let epoch = 0; // change à chaque sortie : les séquences en cours s'arrêtent
let busy = false; // une séquence se joue : gestes coupés
let hurry = false; // le joueur a touché pendant la séquence
let plan = null; // valeurs avant l'action (snapshot)
let disp = null; // { points, mult, xmult, foeHp, foeShield, caption } pendant une séquence
let revealed = null; // Farkle avec rune salvatrice : surimpression de choix
let armed = new Set(); // étapes automatiques déjà programmées (clés)
let sources = { key: '', list: [] };
let graceSeen = ''; // tour dont la Grâce a déjà été annoncée
// issue (Farkle, fin de combat) déjà annoncée : avant, rien ne la trahit (ligne perdue, légende, bouton Continuer),
// ni avant « Lancer », ni pendant le vol, ni pendant les annonces de la mise de côté
let told = '';
let timers = [];
let tutoQ = [];
let tutoHold = []; // tutos levés par une relance : ils attendent le prochain moment calme qui n'en est pas une
let renderedCalm = false;
let landWatch = false;
/** Combat → numéro du tour dont le joueur a touché « Lancer » (verrou d'interface, non sauvegardé). */
const launched = new WeakMap();
const effects = []; // { kind, t, early } : contrôles

const st = () => session.state();
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const wait = (ms) => new Promise((r) => later(ms, r));
const pause = (ms) => wait(hurry ? Math.min(ms, FAST_MS) : ms);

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

const tallyOf = (c) => ({ points: c.turn.points, mult: c.turn.mult, xmult: c.turn.xmult });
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

function snapshot(kind, run, c) {
  return {
    kind,
    from: tallyOf(c),
    foe: { hp: c.enemy.hp, shield: c.enemy.shield, poison: c.enemy.poison ?? 0 },
    intent: c.wager ? null : currentIntent(c, run),
    hp: run.hp,
    guard: c.playerGuard,
    grace: c.grace,
    phase: c.phase,
    logLast: c.log[c.log.length - 1] ?? null,
  };
}

function resetState() {
  epoch++;
  FX?.fxClear?.(); // une annonce en cours ou en file ne déborde pas sur l'écran suivant
  for (const t of timers) clearTimeout(t);
  timers = [];
  busy = false;
  hurry = false;
  plan = null;
  disp = null;
  revealed = null;
  armed = new Set();
  sources = { key: '', list: [] };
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

function foeHtml(core, run, c, preview) {
  const e = c.enemy;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const hp = disp?.foeHp ?? e.hp;
  const shield = disp?.foeShield ?? e.shield;
  const rank = def?.tier === 'boss' ? 'boss' : def?.tier === 'elite' ? 'elite' : 'normal';
  if (c.wager) {
    const done = product(disp ?? tallyOf(c));
    const ghost = preview?.valid ? bankEstimate(run, c, preview) : null;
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
            <span class="oss-cb-bar is-gauge${done >= t ? ' is-reached' : ''}" aria-hidden="true">${ghost !== null ? `<i class="oss-cb-ghost" style="inline-size:${pct(ghost, t)}"></i>` : ''}<i class="oss-cb-fill" data-cb-gauge style="inline-size:${pct(done, t)}"></i></span>
            <span class="oss-cb-foe-hp" data-cb-gaugetext><b class="num">${core.fmt(done)}</b><span class="num"> / ${core.fmt(t)}</span></span>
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
    <button class="oss-cb-intent" type="button" data-act="oss-cb-foe" data-kind="${intent.kind}" data-cb-intent aria-label="${core.esc(`Intention : ${intentLabel(intent)}. Toucher pour le détail.`)}"><small class="oss-cb-intent-k">Intention</small>${core.ico(g.icon)}${g.big ? `<b class="num">${core.esc(g.big)}</b>` : ''}<small>${core.esc(g.small)}</small></button>
    <div class="oss-cb-plate">
      <button class="oss-cb-foe-hit" type="button" data-act="oss-cb-foe" aria-label="${core.esc(`${name}, ${Math.round(hp)} PV sur ${e.maxHp}. Intention : ${intentLabel(intent)}. Toucher pour le détail.`)}">
        <span class="oss-cb-foe-name"><span class="oss-cb-nm">${rankBanner(core.esc(name), rank)}</span>${tier ? `<small>${tier}</small>` : ''}</span>
        <span class="oss-cb-foe-life">
          <span class="oss-cb-bar" aria-hidden="true"><i class="oss-cb-fill" data-cb-hpfill style="inline-size:${pct(hp, e.maxHp)}"></i><i class="oss-cb-shieldbar" data-cb-shieldfill style="inline-size:${pct(shield, e.maxHp)}"></i>${mark !== null ? `<i class="oss-cb-notch" style="inset-inline-start:${(mark * 100).toFixed(1)}%"></i>` : ''}</span>
          <span class="oss-cb-foe-hp" data-cb-hptext>${hpText(core, c, hp, shield)}</span>
        </span>
      </button>
    </div>
  </div>`;
}

function captionOf(core, run, c, preview, gate) {
  if (disp?.caption) return disp.caption;
  if (gate) {
    const n = c.dice.filter((d) => d.state !== 'sealed').length;
    return `Touchez « Lancer » : ${n} ${n > 1 ? 'dés' : 'dé'} sur le tapis.`;
  }
  if (c.phase === 'selecting' && !dice.landed()) return 'Les dés roulent…';
  if (veiled(run, c)) return dice.landed() ? '' : 'Les dés roulent…';
  if (c.phase === 'selecting' && preview && c.dice.some((d) => d.state === 'held')) {
    if (preview.valid) {
      const names = preview.combos.map((cb) => comboLabel(cb)).join(', ');
      return `${names} : +${core.fmt(preview.points)} points${preview.mult ? `, +${num(core, preview.mult)} mult` : ''}`;
    }
    const n = preview.deadSlots.length;
    return n > 0 ? `${n} ${n > 1 ? 'dés ne marquent pas' : 'dé ne marque pas'} : touchez-le pour le rendre` : 'Sélection impossible';
  }
  if (c.phase === 'busted') return 'Rien ne marque : les points et le mult du tour sont perdus';
  if (c.phase === 'enemyTurn') return `${safeEnemy(c)?.name ?? 'L’ennemi'} va jouer`;
  if (c.phase !== 'selecting') return '';
  if (c.turn.hotDice > 0) return 'Dés brûlants : touchez les dés qui marquent';
  return c.turn.rolls > 1 ? `Lancer ${c.turn.rolls} : touchez les dés qui marquent` : 'Touchez les dés qui marquent (1, 5, brelans, suites…)';
}

/** Bouton d'une colonne de la ligne de calcul : la feuille du terme si le glossaire l'a, sinon le détail du tour. */
function termAttrs(id) {
  return hasTerm(id) ? `data-act="oss-kw" data-k="${id}"` : 'data-act="oss-cb-tally"';
}

function tallyHtml(core, run, c, preview, gate) {
  const v = disp ?? tallyOf(c);
  const showX = Math.abs(v.xmult - 1) > 1e-9;
  const lost = (c.phase === 'busted' || c.phase === 'wagerLost') && !veiled(run, c);
  const list = sources.key === srcKey(run, c) ? sources.list : [];
  const fromCombos = list.length ? [] : c.turn.combos.map((cb) => ({ source: comboLabel(cb), text: '' }));
  const ribbon = [...list, ...fromCombos].slice(-4).reverse();
  const held = c.phase === 'selecting' && c.dice.some((d) => d.state === 'held');
  const cap = disp?.caption || held || gate || !ribbon.length ? captionOf(core, run, c, preview, gate) : '';
  const invalid = held && preview && !preview.valid && !disp;
  const pts = core.fmt(Math.round(v.points));
  const mult = num(core, v.mult);
  const total = core.fmt(product(v));
  const pTerm = hasTerm('tour') ? 'tour' : 'points';
  return `<div class="oss-cb-tally${lost ? ' is-lost' : ''}" data-key="tally" data-cb-tally>
    <span class="oss-cb-bumps" data-key="bumps" data-morph-keep aria-hidden="true"></span>
    <div class="oss-cb-line num">
      <button class="oss-cb-term is-pts" type="button" ${termAttrs(pTerm)} aria-label="${core.esc(`Points du tour : ${pts}. Toucher pour l’explication.`)}"><b data-cb-points>${pts}</b><small>Points du tour</small></button>
      <span class="oss-cb-op" aria-hidden="true">×</span>
      <button class="oss-cb-term is-mult" type="button" ${termAttrs('mult')} aria-label="${core.esc(`Mult du tour : ${mult}${showX ? `, fois ${num(core, v.xmult)}` : ''}. Il repart à zéro au tour suivant. Toucher pour l’explication.`)}"><b><span data-cb-mult>${mult}</span><span class="oss-cb-x" data-cb-xmult${showX ? '' : ' hidden'}>×${num(core, v.xmult)}</span></b><small>Mult du tour</small></button>
      <span class="oss-cb-op" aria-hidden="true">=</span>
      <button class="oss-cb-term is-total" type="button" data-act="oss-cb-tally" aria-label="${core.esc(`${total} dégâts si vous encaissez. Toucher pour le détail du tour.`)}"><b data-cb-total>${total}</b><small>Dégâts</small></button>
    </div>
    ${cap
      ? `<p class="oss-cb-cap${invalid ? ' is-bad' : ''}" data-cb-cap aria-live="polite">${core.esc(cap)}</p>`
      : `<p class="oss-cb-srcs" data-cb-cap>${ribbon.map((ev) => `<span class="oss-cb-src">${core.esc(ev.source)}${ev.text ? ` <i>${core.esc(ev.text)}</i>` : ''}</span>`).join('')}</p>`}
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

function actionsHtml(core, run, c, preview, gate, calm) {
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
  if (c.phase === 'enemyTurn') return waitBar(core, `${name} joue…`);
  const free = calm && !busy && !hide;
  const valid = free && canCommit(run);
  const info = rerollInfo(c.dice);
  const cold = info.hot && c.activeCurses.includes('noHotDice');
  const est = preview ? bankEstimate(run, c, preview) : 0;
  const any = free && c.dice.some((d) => d.state === 'table') && bestChanges(run, c);
  const rerollSub = cold ? 'dés froids' : info.hot ? 'dés brûlants' : `${info.count} ${info.count > 1 ? 'dés' : 'dé'}`;
  const bankSub = c.wager ? `sur ${core.fmt(c.wager.target)}` : valid ? 'dégâts estimés' : c.dice.some((d) => d.state === 'held') ? 'dé sans points' : 'gardez un dé';
  const bankT = `Encaisser · ${core.fmt(est)}`;
  // ordre de lecture : [Garder le meilleur] [Encaisser] [Relancer] ; Encaisser reste le seul principal
  return `<div class="action-bar oss-cb-actions">
    <button class="btn btn-ghost oss-cb-best" type="button" data-act="oss-cb-best"${any ? '' : ' disabled'}>${core.ico('check')}<span>Garder le meilleur</span></button>
    <button class="btn btn-primary oss-cb-bank" type="button" data-act="oss-cb-bank" style="--n:${bankT.length}"${valid ? '' : ' disabled'}>${bankT}<small>${bankSub}</small></button>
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
      <p>${c.wager ? 'La partie est perdue, sauf si une rune sauve le tour.' : 'Les points et le mult du tour sont perdus, sauf si une rune sauve le tour.'}</p>
      <div class="oss-cb-saves">${runes.join('')}</div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

export function render(ctx) {
  ctxRef = ctx;
  const { core, s } = ctx;
  const run = s.run;
  const c = run?.combat;
  if (!c) return '<main class="screen oss oss-combat" data-oss-screen="combat"><p class="oss-cb-none">Aucun combat en cours.</p></main>';
  if (sources.key !== srcKey(run, c)) sources = { key: srcKey(run, c), list: [] };
  const gate = isGated(c);
  const selecting = c.phase === 'selecting';
  const preview = selecting && !gate ? previewHeld(run) : null;
  const calm = !busy && dice.landed();
  renderedCalm = calm;
  const interactive = selecting && !gate && calm;
  const biome = run.map?.biome;
  const motto = MAT?.mattoHtml ? MAT.mattoHtml(biome) : '<p class="oss-cb-motto" aria-hidden="true">Tentez le sort</p>';
  const inner = `<div class="oss-cb-inner">
      ${dice.zoneHtml(core, run, c, { interactive, gated: gate, motto })}
      <div class="oss-cb-foot">
        <div class="oss-cb-row" data-key="row" aria-label="Dés hors de la table">${dice.rowHtml(core, run, c, { interactive, dead: preview?.deadSlots ?? [], gated: gate })}</div>
        ${tallyHtml(core, run, c, preview, gate)}
      </div>
    </div>`;
  const table = MAT?.matHtml ? MAT.matHtml(biome, { cls: 'oss-cb-mat', inner }) : `<div class="oss-cb-mat is-plain">${inner}</div>`;
  return `<main class="screen oss oss-combat${c.wager ? ' is-wager' : ''}${gate ? ' is-gated' : ''}" data-oss-screen="combat" data-phase="${c.phase}">
    <div class="oss-cb-hud" data-key="hud">${hud(ctx, { compact: true })}</div>
    ${foeHtml(core, run, c, preview)}
    <section class="oss-cb-table" data-key="table" aria-label="Tapis de dés" data-toast-anchor>
      ${table}
      ${overlayHtml(core, run, c)}
    </section>
    ${bandHtml(core, run, c, gate)}
    ${actionsHtml(core, run, c, preview, gate, calm)}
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
  if (p?.kind === 'reroll' && c.lastEvents.some((e) => e.kind === 'bank')) p.kind = 'score';
  const quick = p?.kind === 'reroll';
  const gate = isGated(c);
  // une relance part dans le même geste ; rune et encaissement retiennent leur lancer jusqu'à la fin des annonces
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
    if (live(my) && !busy) ctxRef.core.render();
  });
}

/* ------------------------------------------------------------------ */
/* Annonces (fx.js) et petits gestes d'écran                           */
/* ------------------------------------------------------------------ */

const $ = (sel) => document.querySelector(`.oss-combat ${sel}`);

/**
 * Une annonce de fx.js, attendue jusqu'au bout (ou abrégée par un toucher). Sans fx.js : la ligne de calcul porte
 * le texte, et on laisse le même temps de lecture. Un filet coupe une annonce qui ne se résoudrait pas.
 */
async function fx(my, name, arg, paceKey) {
  if (!alive(my)) return;
  noteEffect(name);
  const f = FX?.[name];
  if (typeof f === 'function') {
    try {
      await Promise.race([Promise.resolve(f(arg)), wait(Math.max(5000, pace(paceKey) * 4))]);
    } catch {
      await pause(pace(paceKey));
    }
  } else {
    await pause(pace(paceKey));
  }
  if (alive(my)) await pause(pace('gap'));
}

/** Réécrit la ligne de calcul et la barre de l'ennemi à partir de `disp` (sans re-rendu). */
function paint(bumped = []) {
  const core = ctxRef?.core;
  const c = st().run?.combat;
  if (!core || !c || !disp) return;
  const set = (sel, text) => {
    const el = $(sel);
    if (el && el.textContent !== text) el.textContent = text;
    return el;
  };
  set('[data-cb-points]', core.fmt(Math.round(disp.points)));
  set('[data-cb-mult]', num(core, disp.mult));
  const x = set('[data-cb-xmult]', `×${num(core, disp.xmult)}`);
  if (x) x.hidden = Math.abs(disp.xmult - 1) < 1e-9;
  set('[data-cb-total]', core.fmt(product(disp)));
  if (disp.caption) set('[data-cb-cap]', disp.caption);
  const fill = $('[data-cb-hpfill]');
  if (fill) fill.style.inlineSize = pct(disp.foeHp, c.enemy.maxHp);
  const sh = $('[data-cb-shieldfill]');
  if (sh) sh.style.inlineSize = pct(disp.foeShield, c.enemy.maxHp);
  const ht = $('[data-cb-hptext]');
  if (ht) ht.innerHTML = hpText(core, c, disp.foeHp, disp.foeShield);
  const gauge = $('[data-cb-gauge]');
  if (gauge && c.wager) gauge.style.inlineSize = pct(product(disp), c.wager.target);
  if (!reduced()) for (const sel of bumped) $(sel)?.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
}

/** Pastilles d'état redessinées tout de suite (poison posé ou rongé) sans attendre la fin de la séquence. */
function refreshMarks() {
  const run = st().run;
  const c = run?.combat;
  const el = $('[data-cb-marks]');
  if (el && c && ctxRef) el.innerHTML = marksHtml(ctxRef.core, run, c);
}

function flashRef(ref) {
  if (!ref || reduced()) return;
  const run = st().run;
  const pulse = [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.18)', filter: 'brightness(1.25)', offset: 0.4 }, { transform: 'scale(1)', filter: 'brightness(1)' }];
  for (const el of document.querySelectorAll('.oss-combat .oss-cb-relic')) if (el.dataset.uid === ref) el.animate(pulse, { duration: 420 });
  const slot = run?.dice.findIndex((d) => d.uid === ref);
  if (slot >= 0) $(`.oss-cb-cell[data-slot="${slot}"]`)?.animate(pulse, { duration: 420 });
}

function shake(sel) {
  if (reduced()) return;
  $(sel)?.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 260 });
}

/** L'intention arrache son badge avant le coup. */
function lift(sel) {
  if (reduced()) return;
  $(sel)?.animate([{ transform: 'none' }, { transform: 'translateY(6px) scale(1.25)', offset: 0.45 }, { transform: 'none' }], { duration: STRIKE_MS, easing: 'cubic-bezier(0.3, 0.6, 0.25, 1)' });
}

/** Intention pour fxEnemy : l'objet du moteur (kind, value, hits, curse), plus son libellé (aussi en texte). */
function intentArg(intent) {
  if (!intent) return null;
  const label = intentLabel(intent);
  return Object.assign({ ...intent }, { label, toString: () => label });
}

/** Genre d'une étape de calcul pour fxStep. */
function stepKind(ev) {
  if (ev.kind === 'relic' || ev.kind === 'rune') return 'relic';
  if (ev.xmult !== undefined && ev.xmult !== 1) return 'xmult';
  if (ev.mult) return 'mult';
  if (ev.points) return 'points';
  return ev.kind === 'trait' ? 'trait' : 'relic';
}

/** Pulsation discrète d'un chiffre de la ligne du tour. */
function pulse(sels) {
  if (reduced()) return;
  for (const sel of sels) $(sel)?.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
}

/**
 * Petits gains qui montent au-dessus de la ligne du tour (« +150 », « +1 mult », « Dés brûlants »), sans rien bloquer :
 * posés dans un calque que le re-rendu garde (data-morph-keep), retirés à la fin de leur course. Mouvement réduit :
 * un fondu sur place.
 */
function bump(chips) {
  const layer = $('[data-key="bumps"]');
  const tally = $('[data-cb-tally]');
  if (!layer || !tally || !chips.length) return;
  const box = tally.getBoundingClientRect();
  const still = reduced();
  chips.forEach(([cls, text, sel], i) => {
    const at = (sel && $(sel)?.getBoundingClientRect()) || null;
    const el = document.createElement('span');
    el.className = `oss-cb-bump ${cls}`;
    el.textContent = text;
    el.style.insetInlineStart = `${at ? at.left + at.width / 2 - box.left : box.width / 2}px`;
    layer.append(el);
    const rise = still ? ['none', 'none'] : ['translate(-50%, 6px)', 'translate(-50%, -16px)'];
    const a = el.animate(
      [
        { opacity: 0, transform: still ? 'translateX(-50%)' : rise[0] },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.7 },
        { opacity: 0, transform: still ? 'translateX(-50%)' : rise[1] },
      ],
      { duration: still ? 700 : 900, delay: i * 60, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }
    );
    a.finished.catch(() => {}).then(() => el.remove());
  });
}

/**
 * Relance : la mise de côté se lit sans attendre (ruban « Ce tour », chiffres qui pulsent, « +N »), les dés sont déjà
 * repartis. Ce qui dépend des nouveaux dés (Grâce) attend qu'ils soient posés ; les tutos levés ici attendent le
 * prochain moment calme qui n'est pas une relance (début de tour).
 */
function rerolled(p, my) {
  const run = st().run;
  const c = run.combat;
  const core = ctxRef.core;
  const events = c.lastEvents.slice();
  addSources(run, c, events);
  const now = tallyOf(c);
  const dp = Math.round(now.points - p.from.points);
  const dm = Math.round((now.mult - p.from.mult) * 100) / 100;
  const dx = Math.abs(now.xmult - p.from.xmult) > 1e-9;
  const hot = events.some((e) => e.kind === 'rule' && e.source === 'Dés brûlants');
  const chips = [];
  if (dp) chips.push(['is-pts', `${dp > 0 ? '+' : '−'}${core.fmt(Math.abs(dp))}`, '[data-cb-points]']);
  if (dm) chips.push(['is-mult', `${dm > 0 ? '+' : '−'}${num(core, Math.abs(dm))} mult`, '[data-cb-mult]']);
  if (hot) chips.push(['is-hot', 'Dés brûlants', '[data-cb-total]']);
  pulse([dp ? '[data-cb-points]' : '', dm ? '[data-cb-mult]' : '', dx ? '[data-cb-xmult]' : ''].filter(Boolean));
  bump(chips);
  for (const ev of events) flashRef(ev.ref);
  if (hot) tutoHold.push('hot');
  if (events.some((e) => /poison/i.test(e.text ?? ''))) tutoHold.push('poison');
  if (c.grace < p.grace) {
    // la Grâce a relancé une table qui ne marquait pas : dit une fois les dés posés, sans bannière
    graceSeen = srcKey(run, c);
    const key = dice.rollKey(run, c);
    dice.landing().then(() => {
      const c2 = live(my) ? st().run.combat : null;
      if (!c2 || c2.phase !== 'selecting' || dice.rollKey(st().run, c2) !== key) return;
      noteEffect('grace');
      if (sources.key === srcKey(st().run, c2)) sources.list.push({ source: 'Grâce', kind: 'rule', text: 'table relancée' });
      bump([['is-grace', 'Grâce : table relancée', '[data-cb-total]']]);
    });
  }
}

const graceBanner = (my) => fx(my, 'fxStatus', { kind: 'grace', text: 'Rien ne marquait : les dés de la table sont relancés.', anchor: $('[data-cb-tally]') }, 'status');

async function phaseBanner(my, text) {
  await fx(my, 'fxBanner', { title: 'Seconde phase', sub: text, tone: 'phase' }, 'banner');
  queueTuto('phase2');
}

/** Évènements comptés dans le « Ce tour ». */
function addSources(run, c, events) {
  if (sources.key !== srcKey(run, c)) sources = { key: srcKey(run, c), list: [] };
  for (const ev of events) {
    if (ev.kind === 'bank') continue;
    if (ev.kind === 'curse' && /PV$/.test(ev.text)) continue;
    sources.list.push(ev);
  }
}

/** Lignes du journal ajoutées par la dernière action. */
function newLog(c, last) {
  const i = last ? c.log.lastIndexOf(last) : -1;
  return i >= 0 ? c.log.slice(i + 1) : c.log.slice(-3);
}

const firstInt = (text) => {
  const m = String(text).match(/(\d[\d\s\u202f\u00a0]*)/);
  return m ? Number(m[1].replace(/\D/g, '')) : 0;
};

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
      busy = false;
      hurry = false;
      disp = null;
      if (live(my)) ctxRef.core.render();
    }
  }
}

/**
 * Encaisser, rune, fiole : chaque évènement s'annonce à son tour sur la ligne de calcul et par fx.js ; un lancer
 * retenu (rune) part ensuite, et ce qui dépend des nouveaux dés (Grâce) attend qu'ils soient posés. La relance n'y
 * passe pas (rerolled), sauf quand le moteur l'a tournée en encaissement.
 */
async function playScore(p, my) {
  const run = st().run;
  const c = run.combat;
  const core = ctxRef.core;
  // la fiole ne touche pas lastEvents : ceux qui y traînent appartiennent à l'action précédente
  const events = p.kind === 'fiole' ? [] : c.lastEvents.slice();
  addSources(run, c, events);
  disp = { ...p.from, foeHp: p.foe.hp, foeShield: p.foe.shield, caption: '' };
  core.render();
  if (events.length) await pause(pace('lead'));
  let cur = { ...p.from };
  const tally = () => $('[data-cb-tally]');
  const sigil = () => $('[data-cb-sigil]');
  for (const ev of events) {
    if (!alive(my)) return;
    const next = applyEvent(cur, ev);
    const bumped = [];
    if (next.points !== cur.points) bumped.push('[data-cb-points]');
    if (next.mult !== cur.mult) bumped.push('[data-cb-mult]');
    if (next.xmult !== cur.xmult) bumped.push('[data-cb-xmult]');
    cur = next;
    if (ev.kind === 'bank') {
      // Points × Mult = Dégâts, puis les dégâts sur l'ennemi
      Object.assign(disp, cur, { caption: `${core.fmt(Math.round(cur.points))} × ${num(core, cur.mult * cur.xmult)} = ${core.fmt(c.lastDamage ?? 0)} dégâts` });
      paint(['[data-cb-total]']);
      await fx(my, 'fxBank', { points: Math.round(cur.points), mult: Math.round(cur.mult * cur.xmult * 100) / 100, total: c.lastDamage ?? 0 }, 'bank');
      if (!alive(my)) return;
      if (!c.wager) {
        disp.foeHp = c.enemy.hp;
        disp.foeShield = c.enemy.shield;
        const absorbed = Math.max(0, p.foe.shield - c.enemy.shield);
        disp.caption = `${core.fmt(c.lastDamage ?? 0)} dégâts${absorbed > 0 ? `, dont ${core.fmt(absorbed)} sur son bouclier` : ''}`;
        paint();
        if ((c.lastDamage ?? 0) > 0) shake('.oss-cb-sigil');
        await fx(my, 'fxDamage', { amount: c.lastDamage ?? 0, absorbed, anchor: sigil() }, 'damage');
      } else {
        paint();
      }
      continue;
    }
    Object.assign(disp, cur, { caption: eventLine(ev) });
    paint(bumped);
    flashRef(ev.ref);
    if (ev.kind === 'combo') {
      await fx(my, 'fxCombo', { name: ev.source, points: ev.points ?? 0, mult: ev.mult ?? 0, anchor: tally() }, 'combo');
    } else if (ev.kind === 'curse' && /PV$/.test(ev.text)) {
      // épines : chaque encaissement contre un ennemi debout coûte des PV
      shake('.oss-cb-hud');
      await fx(my, 'fxStatus', { kind: 'thorns', amount: firstInt(ev.text), anchor: $('.oss-cb-hud') }, 'status');
    } else {
      await fx(my, 'fxStep', { label: ev.source, value: ev.text, kind: stepKind(ev), anchor: tally() }, 'step');
      if (/poison/i.test(ev.text)) {
        // venin : le poison se voit dès qu'il est posé
        refreshMarks();
        queueTuto('poison');
      }
    }
  }
  if (!alive(my)) return;
  Object.assign(disp, tallyOf(c));
  if (p.kind === 'rune') {
    disp.foeHp = c.enemy.hp;
    disp.foeShield = c.enemy.shield;
    paint();
    refreshMarks();
  } else if (p.kind === 'fiole') {
    await fx(my, 'fxStatus', { kind: 'heal', label: 'Fiole', amount: run.hp - p.hp, anchor: $('.oss-cb-hud') }, 'status');
  }
  // la relance part maintenant ; ce qui dépend des nouveaux dés attend qu'ils soient posés
  dice.release();
  await untilLanded(my);
  if (!alive(my)) return;
  if (c.grace < p.grace) {
    graceSeen = srcKey(run, c);
    await graceBanner(my);
  }
  if (c.phaseShift && p.foe.hp !== c.enemy.hp) await phaseBanner(my, c.phaseShift);
}

/** Tour ennemi, dans l'ordre du moteur : poison qui ronge, régénération, intention qui frappe, malédictions. */
async function playEnemy(p, my) {
  const run = st().run;
  const c = run.combat;
  const core = ctxRef.core;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const events = c.lastEvents.slice();
  const lines = newLog(c, p.logLast);
  const maxHp = c.enemy.maxHp;
  let hp = p.foe.hp;
  disp = { ...tallyOf(c), foeHp: hp, foeShield: p.foe.shield, caption: `Au tour de ${name}` };
  core.render();
  await pause(pace('lead'));
  if (!alive(my)) return;

  // 1. poison : en début de son tour, 1,5 % de ses PV max par charge, puis une charge s'en va
  if (events.some((e) => e.source === 'Poison')) {
    const loss = poisonLoss(maxHp, p.foe.poison, hp);
    hp -= loss;
    disp.foeHp = hp;
    disp.caption = `Le poison ronge ${name} : −${core.fmt(loss)} PV`;
    paint();
    refreshMarks();
    await fx(my, 'fxStatus', { kind: 'poison', amount: loss, anchor: $('[data-cb-sigil]') }, 'status');
    queueTuto('poison');
    if (!alive(my) || c.phase === 'won') return;
  }
  // 2. régénération
  const regen = lines.find((l) => /se régénère/.test(l.text));
  if (regen) {
    const n = firstInt(regen.text.split(':').pop());
    hp = Math.min(maxHp, hp + n);
    disp.foeHp = hp;
    disp.caption = `${name} se régénère : +${core.fmt(n)} PV`;
    paint();
    await fx(my, 'fxStatus', { kind: 'regen', amount: n, anchor: $('[data-cb-sigil]') }, 'status');
    if (!alive(my)) return;
  }
  // 3. l'intention frappe
  const intent = p.intent;
  if (intent) {
    const lost = Math.max(0, p.hp - run.hp);
    const hit = intent.kind === 'attack' || intent.kind === 'multiAttack';
    const line = lines.find((l) => l.tone === 'enemy' && !/régénère|repaît|maudit|force$/.test(l.text) && l !== regen) ?? lines.find((l) => l.tone === 'enemy');
    disp.caption = hit && lost === 0 && c.lastEnemyHit === 0 ? 'Votre Garde absorbe le coup.' : line?.text ?? intentLabel(intent);
    paint();
    lift('[data-cb-intent]');
    await pause(STRIKE_MS);
    if (!alive(my)) return;
    if (lost > 0) {
      shake('.oss-cb-hud');
      core.vibrate?.(40);
    }
    await fx(my, 'fxEnemy', { intent: intentArg(intent), amount: hit ? c.lastEnemyHit ?? lost : intent.value, name }, 'enemy');
    if (!alive(my)) return;
  }
  // 4. vampirisme, puis l'état final de l'ennemi (soin, bouclier)
  const vamp = lines.find((l) => /se repaît/.test(l.text));
  disp.foeHp = c.enemy.hp;
  disp.foeShield = c.enemy.shield;
  paint();
  if (vamp) {
    disp.caption = vamp.text;
    paint();
    await fx(my, 'fxStatus', { kind: 'vampiric', amount: firstInt(vamp.text.split(':').pop()), anchor: $('[data-cb-sigil]') }, 'status');
  }
  // 5. malédictions posées en plus de l'intention (envoûteur, affixe maudit)
  for (const ev of events.filter((e) => e.kind === 'curse')) {
    if (!alive(my)) return;
    disp.caption = `${ev.source} : ${ev.text}`;
    paint();
    refreshMarks();
    await fx(my, 'fxStatus', { kind: 'hexer', label: ev.source, text: ev.text, anchor: $('[data-cb-marks]') }, 'status');
    queueTuto('curse');
  }
  if (!alive(my) || ENDED.includes(c.phase)) return;
  if (c.phaseShift) await phaseBanner(my, c.phaseShift);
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
  // Grâce dépensée sur le lancer de début de tour : annoncée une fois les dés posés
  if (c.turn.graceUsed && graceSeen !== srcKey(run, c) && c.phase === 'selecting') {
    graceSeen = srcKey(run, c);
    sequence(my, async () => graceBanner(my));
    return;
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
      busy = false;
      hurry = false;
      if (live(my)) ctxRef.core.render();
    }
  }
}

async function enemySoon(my, k) {
  busy = true;
  await pause(ENEMY_DELAY_MS);
  if (!alive(my)) return;
  busy = false;
  // premier encaissement : les dégâts sont tombés, l'ennemi attend que la carte soit lue
  if (st().run.combat.lastDamage > 0) queueTuto('combat:2');
  if (flushTuto()) {
    await sheetClosed(my);
    if (!alive(my)) return;
  }
  const run = st().run;
  const c = run.combat;
  if (c.phase !== 'enemyTurn' || armed.has(`${k}:done`)) return;
  armed.add(`${k}:done`);
  plan = snapshot('enemy', run, c);
  busy = true;
  session.act(ctxRef.core, runEnemyTurn);
}

/** Farkle : les dés posés, l'annonce, les PV éventuellement perdus, puis la rune salvatrice ou le tour ennemi. */
async function farkle(my, k) {
  busy = true;
  await untilLanded(my);
  if (!alive(my)) return;
  const run = st().run;
  const c = run.combat;
  const core = ctxRef.core;
  told = k;
  disp = { ...tallyOf(c), foeHp: c.enemy.hp, foeShield: c.enemy.shield, caption: 'Rien ne marque : les points et le mult du tour sont perdus' };
  paint();
  $('[data-cb-tally]')?.classList.add('is-lost');
  await fx(my, 'fxFarkle', { lost: { points: Math.round(c.turn.points), mult: Math.round(c.turn.mult * c.turn.xmult * 100) / 100 } }, 'farkle');
  for (const ev of c.lastEvents.filter((e) => e.kind === 'curse' && /PV$/.test(e.text))) {
    if (!alive(my)) return;
    disp.caption = eventLine(ev);
    paint();
    shake('.oss-cb-hud');
    await fx(my, 'fxStep', { label: ev.source, value: ev.text, kind: 'relic', anchor: $('.oss-cb-hud') }, 'step');
  }
  if (!alive(my)) return;
  busy = false;
  hurry = false;
  disp = null;
  queueTuto('farkle');
  const saving = run.runes.some((id) => RUNES[id]?.usableIn.includes('busted'));
  if (saving) revealed = k;
  core.render();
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
  told = endKey(c);
  if (c.phase === 'wagerLost') $('[data-cb-tally]')?.classList.add('is-lost');
  await fx(my, 'fxBanner', { title, sub, tone }, 'banner');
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

// Un toucher pendant une séquence raccourcit les pauses qui suivent ; fx.js abrège lui-même l'annonce en cours.
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    () => {
      if (!busy || !live(epoch)) return;
      hurry = true;
    },
    { capture: true, passive: true }
  );
}

function scoreAct(core, kind, fn, ...args) {
  const s = st();
  const c = s.run?.combat;
  if (!c || busy || isGated(c) || !dice.landed()) return;
  plan = snapshot(kind, s.run, c);
  // rendu suivant : gestes coupés jusqu'à la fin de la séquence (play) ; une relance ne coupe rien, ses dés en vol
  // suffisent (les boutons reviennent à l'atterrissage)
  if (kind !== 'reroll') busy = true;
  session.act(core, fn, ...args);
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
    session.act(core, toggleHold, slot);
  },
  'oss-cb-best': (_el, core) => {
    const c = st().run?.combat;
    if (!canTouch(c)) return;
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
      FX?.fxSkip?.();
      return;
    }
    if (!dice.landed()) return;
    if (c.phase === 'busted') return ackBust(my, bustKey(run, c));
    if (ENDED.includes(c.phase)) finish(my);
  },
  'oss-cb-foe': (_el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(foeSheet(core, run, run.combat), 'oss-cb-sheet');
  },
  'oss-cb-tally': (_el, core) => {
    const run = st().run;
    const c = run?.combat;
    if (!c) return;
    const list = sources.key === srcKey(run, c) && sources.list.length ? sources.list : c.turn.combos.map((cb) => ({ source: comboLabel(cb), kind: 'combo', text: `+${cb.points} points${cb.mult ? `, +${cb.mult} mult` : ''}` }));
    core.openModal(tallySheet(core, run, c, list), 'oss-cb-sheet');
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
    revealed = null;
    scoreAct(core, 'rune', useRune, i);
  },
  'oss-cb-fiole': (_el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(fioleSheet(core, run), 'oss-cb-sheet');
  },
  'oss-cb-fiole-use': (_el, core) => {
    core.closeModal();
    const run = st().run;
    const c = run?.combat;
    if (!c || busy) return;
    if (run.fioles.charges <= 0 || run.hp >= run.maxHp || fiolesBlocked(run)) return;
    // la fiole ne touche pas aux dés : permise avant « Lancer », et sans attendre un lancer
    plan = snapshot('fiole', run, c);
    busy = true;
    session.act(core, useFiole);
  },
  'oss-cb-note': (el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(noteSheet(core, run, run.combat, el.dataset.k), 'oss-cb-sheet');
  },
};
