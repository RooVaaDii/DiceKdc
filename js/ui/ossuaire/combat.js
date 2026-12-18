// L'Ossuaire : écran de combat (combat normal et partie de taverne du tripot).
//
// Contrat (docs/ossuaire/CONTRAT.md §3, §8) : render(ctx) → HTML, before(ctx), after(ctx), actions { 'oss-cb-*' }.
// ctx = { core, s } ; s = session.state() → { meta, run, view, ui }. Aucune règle de jeu ici : on appelle
// js/ossuaire/core/combat.js et run.js par session.act (seul chemin qui mute la run), puis on anime.
//
// De haut en bas (téléphone, une main, 375 × 667 sans défilement) :
//   HUD compact (kit) · ennemi (sceau, nom, PV avec cran de phase 2, intention, pastilles) · tapis de dés 3D
//   (js/ossuaire combat-dice.js) avec la rangée des dés de côté et la ligne « points × mult = dégâts » ·
//   bande Garde / Grâce / runes / fiole / reliques · barre d'action (« Garder le meilleur », « Relancer »,
//   « Encaisser · N », un seul bouton principal).
//
// Animation : une action qui compte (relancer, encaisser, rune, tour ennemi) mémorise un « plan » (valeurs avant
// l'action) puis appelle session.act ; le rendu qui suit le consomme dans after() et égrène combat.lastEvents sur
// la ligne de calcul. Pendant ce temps `disp` porte les valeurs affichées : un rendu intermédiaire (dés posés)
// les réimprime telles quelles. Les gestes sont ignorés tant qu'une séquence se joue (`busy`).
//
// Enchaînement (sans bouton là où il n'y a rien à choisir) : Farkle → surimpression (Continuer, ou seule après
// un temps s'il n'y a aucune rune à jouer) → tour ennemi lisible (l'intention frappe, PV perdus) → nouveau lancer.
// Bascule de phase d'un boss : surimpression. Victoire, défaite, fin de partie au tripot : surimpression courte
// puis session.act(core, finishCombat, meta) ; l'écran suivant vient de la phase de la run.
import * as session from './session.js';
import { hud, relicChip } from './kit.js';
import { enemySigil, runeIcon } from './art.js';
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
  applyEvent,
  bankEstimate,
  eventLine,
  fioleSheet,
  foeSheet,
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

/* ------------------------------------------------------------------ */
/* Rythme                                                              */
/* ------------------------------------------------------------------ */

const LEAD_MS = 160; // avant le premier évènement (les dés partent)
const STEP_MS = 190; // entre deux évènements sur la ligne de calcul
const DAMAGE_MS = 650; // dégâts infligés à l'écran
const ENEMY_DELAY_MS = 650; // pause avant que l'ennemi joue
const STRIKE_MS = 280; // l'intention frappe
const HIT_MS = 900; // coup reçu lisible avant le nouveau lancer
const PHASE_MS = 2300; // bascule de phase du boss
const BUST_AUTO_MS = 1900; // Farkle sans rune à jouer : on enchaîne seul
const END_MS = 1700; // victoire, défaite, fin de partie

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* État local (non sauvegardé)                                         */
/* ------------------------------------------------------------------ */

let ctxRef = null;
let epoch = 0; // change à chaque sortie : les séquences en cours s'arrêtent
let busy = false;
let plan = null; // { kind, from, foe, hp, guard, grace, logLast }
let disp = null; // { points, mult, xmult, foeHp, foeShield, caption } pendant une séquence
let stamp = null; // { id, title, sub, tone } bandeau sur le tapis
let announce = null; // { text, skip } bascule de phase
let revealed = null; // clé de la surimpression montrée (Farkle, fin)
let armed = new Set(); // étapes automatiques déjà programmées (clés)
let sources = { key: '', list: [] };
let graceSeen = ''; // tour dont la Grâce a déjà été montrée
let timers = [];

const st = () => session.state();
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const wait = (ms) => new Promise((r) => later(ms, r));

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
const bustKey = (c) => `bust:${c.turnNumber}:${c.turn.rolls}`;
const endKey = (c) => `end:${c.phase}:${c.turnNumber}`;

function snapshot(kind, run, c) {
  return {
    kind,
    from: tallyOf(c),
    foe: { hp: c.enemy.hp, shield: c.enemy.shield },
    hp: run.hp,
    guard: c.playerGuard,
    grace: c.grace,
    phase: c.phase,
    logLast: c.log[c.log.length - 1] ?? null,
  };
}

function resetState() {
  epoch++;
  for (const t of timers) clearTimeout(t);
  timers = [];
  busy = false;
  plan = null;
  disp = null;
  stamp = null;
  announce = null;
  revealed = null;
  armed = new Set();
  sources = { key: '', list: [] };
  graceSeen = '';
}

/* ------------------------------------------------------------------ */
/* Morceaux                                                            */
/* ------------------------------------------------------------------ */

const num = (core, n) => core.fmt(Math.round(n * 100) / 100);
const pct = (n, max) => `${(Math.max(0, Math.min(1, max > 0 ? n / max : 0)) * 100).toFixed(1)}%`;

function hpText(core, c, hp, shield) {
  return `<b class="num">${core.fmt(Math.round(hp))}</b><span class="num"> / ${core.fmt(c.enemy.maxHp)}</span>${shield > 0 ? ` <span class="oss-cb-shield">${core.ico('shield')}<span class="num">${core.fmt(Math.round(shield))}</span></span>` : ''}`;
}

function foeMarks(core, run, c) {
  const e = c.enemy;
  const out = [];
  const m = (cls, text, icon = '') => out.push(`<span class="oss-cb-mark ${cls}">${icon ? core.ico(icon) : ''}${core.esc(text)}</span>`);
  if (e.affix) m('is-affix', AFFIXES[e.affix]?.name ?? e.affix);
  if (e.passive) {
    const p = passiveInfo(e.passive, c.banks ?? 0);
    m(`is-passive${e.passive.kind === 'evasive' && c.banks > 0 ? ' is-spent' : ''}`, `${p.name} ${e.passive.value}${['regen', 'armored', 'vampiric', 'evasive'].includes(e.passive.kind) ? ' %' : ''}`);
  }
  if (e.poison > 0) m('is-poison', `${e.poison} · −${core.fmt(poisonLoss(e.maxHp, e.poison, e.hp))}`, 'drop');
  if (e.strength > 0) m('is-force', `+${e.strength} force`);
  for (const id of c.activeCurses) m('is-curse', CURSES[id]?.name ?? id, 'skull');
  for (const id of c.pendingCurses) m('is-pending', `Ensuite : ${CURSES[id]?.name ?? id}`);
  return out.join('');
}

function foeHtml(core, run, c, preview) {
  const e = c.enemy;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const hp = disp?.foeHp ?? e.hp;
  const shield = disp?.foeShield ?? e.shield;
  const sigil = enemySigil(e.defId, { size: 56, boss: def?.tier === 'boss', elite: def?.tier === 'elite' });
  if (c.wager) {
    const done = product(disp ?? tallyOf(c));
    const ghost = preview?.valid ? bankEstimate(run, c, preview) : null;
    const t = c.wager.target;
    const gap = Math.max(0, Math.ceil(t - done));
    return `<button class="oss-cb-foe is-tavern" type="button" data-act="oss-cb-foe" data-key="foe" aria-label="${core.esc(`${name} : mise ${c.wager.stake} or, cible ${t}`)}">
      <span class="oss-cb-sigil" aria-hidden="true">${sigil}</span>
      <span class="oss-cb-foe-main">
        <span class="oss-cb-foe-name"><span class="oss-cb-nm">${core.esc(name)}</span><small>partie de taverne</small></span>
        <span class="oss-cb-bar is-gauge${done >= t ? ' is-reached' : ''}" aria-hidden="true">${ghost !== null ? `<i class="oss-cb-ghost" style="inline-size:${pct(ghost, t)}"></i>` : ''}<i class="oss-cb-fill" data-cb-gauge style="inline-size:${pct(done, t)}"></i></span>
        <span class="oss-cb-foe-hp" data-cb-gaugetext><b class="num">${core.fmt(done)}</b><span class="num"> sur ${core.fmt(t)}</span> · ${gap ? `il manque ${core.fmt(gap)}` : 'cible atteinte'}</span>
      </span>
      <span class="oss-cb-intent is-wager"><b class="num">${core.fmt(c.wager.stake * 2)}</b><small>or à gagner</small></span>
      <span class="oss-cb-marks"><span class="oss-cb-mark">Mise ${core.fmt(c.wager.stake)} or</span><span class="oss-cb-mark">Un seul tour</span><span class="oss-cb-mark">Aucun PV en jeu</span></span>
    </button>`;
  }
  const intent = currentIntent(c, run);
  const g = intentGlyph(intent);
  const mark = phaseMark(def, e.phase ?? 1);
  const tier = def?.tier === 'boss' ? (e.phase === 2 ? 'seconde phase' : 'gardien') : def?.tier === 'elite' ? 'élite' : '';
  return `<button class="oss-cb-foe" type="button" data-act="oss-cb-foe" data-key="foe" data-tier="${def?.tier ?? 'normal'}" data-phase="${e.phase ?? 1}" aria-label="${core.esc(`${name}, ${Math.round(hp)} PV sur ${e.maxHp}. Intention : ${intentLabel(intent)}. Toucher pour le détail.`)}">
    <span class="oss-cb-sigil" aria-hidden="true">${sigil}<span class="oss-cb-dmg num" data-cb-dmg></span></span>
    <span class="oss-cb-foe-main">
      <span class="oss-cb-foe-name"><span class="oss-cb-nm">${core.esc(name)}</span>${tier ? `<small>${tier}</small>` : ''}</span>
      <span class="oss-cb-bar" aria-hidden="true"><i class="oss-cb-fill" data-cb-hpfill style="inline-size:${pct(hp, e.maxHp)}"></i><i class="oss-cb-shieldbar" data-cb-shieldfill style="inline-size:${pct(shield, e.maxHp)}"></i>${mark !== null ? `<i class="oss-cb-notch" style="inset-inline-start:${(mark * 100).toFixed(1)}%"></i>` : ''}</span>
      <span class="oss-cb-foe-hp" data-cb-hptext>${hpText(core, c, hp, shield)}</span>
    </span>
    <span class="oss-cb-intent" data-kind="${intent.kind}" data-cb-intent>${core.ico(g.icon)}${g.big ? `<b class="num">${core.esc(g.big)}</b>` : ''}<small>${core.esc(g.small)}</small></span>
    <span class="oss-cb-marks">${foeMarks(core, run, c)}</span>
  </button>`;
}

function captionOf(core, run, c, preview) {
  if (disp?.caption) return disp.caption;
  if (c.phase === 'selecting' && preview && c.dice.some((d) => d.state === 'held')) {
    if (preview.valid) {
      const names = preview.combos.map((cb) => comboLabel(cb)).join(', ');
      return `${names} : +${core.fmt(preview.points)} pts${preview.mult ? `, +${num(core, preview.mult)} mult` : ''}`;
    }
    const n = preview.deadSlots.length;
    return n > 0 ? `${n} ${n > 1 ? 'dés ne marquent pas' : 'dé ne marque pas'} : touchez-le pour le rendre` : 'Sélection impossible';
  }
  if (c.phase === 'busted') return 'Farkle : le tour est perdu';
  if (c.phase === 'enemyTurn') return `${safeEnemy(c)?.name ?? 'L’ennemi'} va jouer`;
  if (c.phase !== 'selecting') return '';
  const parts = [`Lancer ${c.turn.rolls}`];
  if (c.turn.hotDice > 0) parts.push('dés brûlants');
  parts.push('touchez les dés qui marquent');
  return parts.join(' · ');
}

function tallyHtml(core, run, c, preview) {
  const v = disp ?? tallyOf(c);
  const showX = Math.abs(v.xmult - 1) > 1e-9;
  const lost = c.phase === 'busted' || c.phase === 'wagerLost';
  const list = sources.key === srcKey(run, c) ? sources.list : [];
  const fromCombos = list.length ? [] : c.turn.combos.map((cb) => ({ source: comboLabel(cb), text: '' }));
  const ribbon = [...list, ...fromCombos].slice(-4).reverse();
  const held = c.phase === 'selecting' && c.dice.some((d) => d.state === 'held');
  const cap = disp?.caption || held || !ribbon.length ? captionOf(core, run, c, preview) : '';
  const invalid = held && preview && !preview.valid && !disp;
  return `<button class="oss-cb-tally${lost ? ' is-lost' : ''}" type="button" data-act="oss-cb-tally" data-key="tally" aria-label="${core.esc(`Ce tour : ${Math.round(v.points)} points fois ${Math.round(v.mult * v.xmult * 100) / 100} de mult, ${product(v)} dégâts. Toucher pour le détail.`)}">
    <span class="oss-cb-line num" aria-hidden="true">
      <span class="oss-cb-pts" data-cb-points>${core.fmt(Math.round(v.points))}</span>
      <span class="oss-cb-op">×</span>
      <span class="oss-cb-mult" data-cb-mult>${num(core, v.mult)}</span>
      <span class="oss-cb-x" data-cb-xmult${showX ? '' : ' hidden'}>×${num(core, v.xmult)}</span>
      <span class="oss-cb-op">=</span>
      <span class="oss-cb-total" data-cb-total>${core.fmt(product(v))}</span>
    </span>
    ${cap
      ? `<span class="oss-cb-cap${invalid ? ' is-bad' : ''}" data-cb-cap aria-live="polite">${core.esc(cap)}</span>`
      : `<span class="oss-cb-srcs" data-cb-cap>${ribbon.map((ev) => `<span class="oss-cb-src">${core.esc(ev.source)}${ev.text ? ` <i>${core.esc(ev.text)}</i>` : ''}</span>`).join('')}</span>`}
  </button>`;
}

function runeShort(name) {
  const s = String(name).replace(/^Rune (de |du |d’|d')/i, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function bandHtml(core, run, c) {
  const out = [];
  if (c.playerGuard > 0) out.push(`<button class="oss-cb-tok is-guard" type="button" data-act="oss-cb-note" data-k="garde" data-key="garde" aria-label="Garde ${c.playerGuard}">${core.ico('shield')}<span class="num">${c.playerGuard}</span></button>`);
  if (c.grace > 0) out.push(`<button class="oss-cb-tok is-grace" type="button" data-act="oss-cb-note" data-k="grace" data-key="grace" aria-label="${c.grace} Grâce${c.grace > 1 ? 's' : ''}">${core.ico('star')}<span class="num">${c.grace}</span></button>`);
  run.runes.forEach((id, i) => {
    const def = RUNES[id];
    const ok = !!def?.usableIn.includes(c.phase);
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
  const dice = c.dice.map((d) => ({ ...d }));
  holdBest({ ...run, combat: { ...c, dice } });
  return dice.some((d, i) => d.state !== c.dice[i].state);
}

function actionsHtml(core, run, c, preview) {
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  if (c.phase === 'busted') {
    return `<div class="action-bar oss-cb-actions"><button class="btn btn-primary btn-lg" type="button" data-act="oss-cb-next">Continuer<small>${c.wager ? 'la partie est perdue' : 'au tour de l’ennemi'}</small></button></div>`;
  }
  if (c.phase === 'won' || c.phase === 'lost' || c.phase === 'wagerLost') {
    const label = c.wager ? 'Quitter la table' : c.phase === 'won' ? 'Prendre le butin' : 'Voir le bilan';
    return `<div class="action-bar oss-cb-actions"><button class="btn btn-primary btn-lg" type="button" data-act="oss-cb-next">${label}</button></div>`;
  }
  if (c.phase === 'enemyTurn') {
    return `<div class="action-bar oss-cb-actions is-wait"><p class="oss-cb-wait" aria-live="polite">${core.esc(name)} joue…</p></div>`;
  }
  const free = !busy && !announce;
  const valid = free && canCommit(run);
  const info = rerollInfo(c.dice);
  const cold = info.hot && c.activeCurses.includes('noHotDice');
  const est = preview ? bankEstimate(run, c, preview) : 0;
  const any = c.dice.some((d) => d.state === 'table') && bestChanges(run, c);
  const rerollSub = cold ? 'dés froids' : info.hot ? `les ${info.count}, dés brûlants` : `${info.count} ${info.count > 1 ? 'dés' : 'dé'}`;
  const bankLabel = `Encaisser · ${core.fmt(est)}`;
  const bankSub = c.wager ? `sur ${core.fmt(c.wager.target)}` : valid ? 'dégâts estimés' : 'gardez un dé qui marque';
  return `<div class="action-bar oss-cb-actions">
    <button class="btn btn-ghost oss-cb-best" type="button" data-act="oss-cb-best"${free && any ? '' : ' disabled'}>${core.ico('check')}<span>Garder le meilleur</span></button>
    <button class="btn btn-secondary oss-cb-reroll${info.hot ? ' is-hot' : ''}" type="button" data-act="oss-cb-reroll"${valid && !cold ? '' : ' disabled'}>Relancer<small>${rerollSub}</small></button>
    <button class="btn btn-primary oss-cb-bank" type="button" data-act="oss-cb-bank"${valid ? '' : ' disabled'}>${bankLabel}<small>${bankSub}</small></button>
  </div>`;
}

function overlayHtml(core, run, c) {
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  let kind = '';
  let title = '';
  let body = '';
  let tap = false;
  if (announce) {
    kind = 'is-phase';
    title = 'Seconde phase';
    body = `<p>${core.esc(announce.text)}</p>`;
    tap = true;
  } else if (c.phase === 'busted' && revealed === bustKey(c)) {
    kind = 'is-bust';
    title = 'Farkle';
    const lines = c.lastEvents.filter((e) => e.kind === 'curse' && /PV$/.test(e.text)).map((e) => `<p class="is-bad">${core.esc(eventLine(e))}</p>`);
    const runes = run.runes
      .map((id, i) => ({ def: RUNES[id], i }))
      .filter(({ def }) => def?.usableIn.includes('busted'))
      .map(({ def, i }) => `<button class="btn btn-secondary oss-cb-save" type="button" data-act="oss-cb-rune-use" data-i="${i}">${core.esc(def.name)}<small>${core.esc(def.desc)}</small></button>`);
    body = `<p>${c.wager ? 'Aucune combinaison : la partie est perdue, sauf si une rune sauve le tour.' : 'Aucune combinaison sur la table : les points du tour sont perdus.'}</p>${lines.join('')}${runes.length ? `<div class="oss-cb-saves">${runes.join('')}</div>` : ''}`;
  } else if ((c.phase === 'won' || c.phase === 'lost' || c.phase === 'wagerLost') && revealed === endKey(c)) {
    tap = true;
    if (c.wager) {
      const won = c.phase === 'won';
      kind = won ? 'is-won' : 'is-lost';
      title = won ? 'Partie gagnée' : 'Mise perdue';
      body = won
        ? `<p>Vous empochez ${core.fmt(c.wager.stake * 2)} or.</p>`
        : `<p>${c.lastDamage !== null ? `${core.fmt(c.lastDamage)} sur ${core.fmt(c.wager.target)} : ` : ''}la mise de ${core.fmt(c.wager.stake)} or reste au Tenancier.</p>`;
    } else if (c.phase === 'won') {
      kind = 'is-won';
      title = 'Victoire';
      body = `<p>${core.esc(name)} tombe. ${core.fmt(c.totalDamage)} dégâts en ${c.turnNumber} ${c.turnNumber > 1 ? 'tours' : 'tour'}.</p>`;
    } else {
      kind = 'is-lost';
      title = 'Vous tombez';
      const ash = run.cendres > 1 ? ` Les ${core.fmt(run.cendres)} cendres portées sont perdues.` : run.cendres === 1 ? ' La cendre portée est perdue.' : '';
      body = `<p>${core.esc(name)} a eu raison de vous.${ash}</p>`;
    }
  }
  if (!kind) return '';
  return `<div class="oss-cb-over ${kind}" role="alertdialog" aria-labelledby="oss-cb-over-t" data-key="over"${tap ? ' data-act="oss-cb-next"' : ''}>
    <h2 class="oss-cb-over-t" id="oss-cb-over-t">${title}</h2>${body}
  </div>`;
}

function stampHtml(core) {
  if (!stamp) return '';
  return `<div class="oss-cb-stamp is-${stamp.tone}" data-key="stamp-${stamp.id}" role="status"><b>${core.esc(stamp.title)}</b>${stamp.sub ? `<span>${core.esc(stamp.sub)}</span>` : ''}</div>`;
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
  const selecting = c.phase === 'selecting';
  const preview = selecting ? previewHeld(run) : null;
  const interactive = selecting && !busy && !announce;
  return `<main class="screen oss oss-combat${c.wager ? ' is-wager' : ''}" data-oss-screen="combat" data-phase="${c.phase}">
    <div class="oss-cb-hud" data-key="hud">${hud(ctx, { compact: true })}</div>
    ${foeHtml(core, run, c, preview)}
    <section class="oss-cb-mat" data-key="mat" aria-label="Tapis de dés" data-toast-anchor>
      ${stampHtml(core)}
      ${dice.zoneHtml(core, run, c, { interactive })}
      <div class="oss-cb-row" data-key="row" aria-label="Dés hors de la table">${dice.rowHtml(core, run, c, { interactive, dead: preview?.deadSlots ?? [] })}</div>
      ${tallyHtml(core, run, c, preview)}
      ${overlayHtml(core, run, c)}
    </section>
    ${bandHtml(core, run, c)}
    ${actionsHtml(core, run, c, preview)}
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
  const p = plan;
  plan = null;
  dice.settle(core, run, c, { delay: p?.kind === 'enemy' ? HIT_MS : 0 });
  dice.glide();
  if (p) {
    const my = epoch;
    Promise.resolve().then(() => play(p, my));
    return;
  }
  if (!busy) Promise.resolve().then(() => idle(epoch));
}

/* ------------------------------------------------------------------ */
/* Séquences                                                           */
/* ------------------------------------------------------------------ */

const $ = (sel) => document.querySelector(`.oss-combat ${sel}`);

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
  if (!reduced()) for (const sel of bumped) $(sel)?.animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
}

function flashRef(ref) {
  if (!ref || reduced()) return;
  const run = st().run;
  const pulse = [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.18)', filter: 'brightness(1.25)', offset: 0.4 }, { transform: 'scale(1)', filter: 'brightness(1)' }];
  for (const el of document.querySelectorAll('.oss-combat .oss-cb-relic')) if (el.dataset.uid === ref) el.animate(pulse, { duration: 360 });
  const slot = run?.dice.findIndex((d) => d.uid === ref);
  if (slot >= 0) $(`.oss-cb-cell[data-slot="${slot}"]`)?.animate(pulse, { duration: 360 });
}

function floatDamage(text, cls = '') {
  const el = $('[data-cb-dmg]');
  if (!el) return;
  el.textContent = text;
  el.className = `oss-cb-dmg num ${cls}`;
  if (reduced()) {
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 900 });
    return;
  }
  el.animate(
    [{ opacity: 0, transform: 'translate(-50%, 6px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, -6px) scale(1.08)', offset: 0.2 }, { opacity: 1, transform: 'translate(-50%, -14px)', offset: 0.75 }, { opacity: 0, transform: 'translate(-50%, -22px)' }],
    { duration: 1000, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
  );
}

function shake(sel) {
  if (reduced()) return;
  $(sel)?.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 260 });
}

let stampSeq = 0;
function showStamp(title, sub, tone = 'info', ms = 1300) {
  const id = ++stampSeq;
  stamp = { id, title, sub, tone };
  ctxRef?.core.render();
  later(ms, () => {
    if (stamp?.id !== id) return;
    stamp = null;
    if (live(epoch)) ctxRef.core.render();
  });
}

function showGrace(run, c) {
  graceSeen = srcKey(run, c);
  showStamp('Grâce', 'Rien ne marquait : les dés sont relancés.', 'good', 1800);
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

function announcePhase(my, text) {
  return new Promise((resolve) => {
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      announce = null;
      if (live(my)) ctxRef.core.render();
      resolve();
    };
    announce = { text, skip: end };
    ctxRef.core.render();
    later(PHASE_MS, end);
  });
}

async function play(p, my) {
  if (!alive(my)) return;
  busy = true;
  try {
    if (p.kind === 'enemy') await playEnemy(p, my);
    else await playScore(p, my);
  } finally {
    if (my === epoch) {
      busy = false;
      disp = null;
      if (live(my)) ctxRef.core.render();
    }
  }
}

/** Relancer, encaisser, rune : les évènements de score défilent sur la ligne de calcul. */
async function playScore(p, my) {
  const run = st().run;
  const c = run.combat;
  const events = c.lastEvents.slice();
  addSources(run, c, events);
  const rm = reduced();
  disp = { ...p.from, foeHp: p.foe.hp, foeShield: p.foe.shield, caption: '' };
  if (!rm && events.length) {
    ctxRef.core.render();
    await wait(LEAD_MS);
    let cur = { ...p.from };
    for (const ev of events) {
      if (!alive(my)) return;
      const next = applyEvent(cur, ev);
      const bumped = [];
      if (next.points !== cur.points) bumped.push('[data-cb-points]');
      if (next.mult !== cur.mult) bumped.push('[data-cb-mult]');
      if (next.xmult !== cur.xmult) bumped.push('[data-cb-xmult]');
      if (ev.kind === 'bank') bumped.push('[data-cb-total]');
      cur = next;
      Object.assign(disp, cur, { caption: eventLine(ev) });
      paint(bumped);
      flashRef(ev.ref);
      await wait(STEP_MS);
    }
  }
  if (!alive(my)) return;
  Object.assign(disp, tallyOf(c));
  const banked = events.some((e) => e.kind === 'bank');
  if (banked && !c.wager) {
    disp.foeHp = c.enemy.hp;
    disp.foeShield = c.enemy.shield;
    disp.caption = `${cr().fmt(c.lastDamage ?? 0)} dégâts`;
    paint(['[data-cb-total]']);
    floatDamage(`−${cr().fmt(c.lastDamage ?? 0)}`);
    if ((c.lastDamage ?? 0) > 0) shake('.oss-cb-sigil');
    const thorn = events.find((e) => e.kind === 'curse' && /épines/.test(e.source));
    if (thorn) showStamp('Épines', thorn.text, 'bad', 1100);
    await wait(DAMAGE_MS);
  } else if (p.kind === 'rune') {
    const ev = events.find((e) => e.kind === 'rune');
    disp.foeHp = c.enemy.hp;
    disp.foeShield = c.enemy.shield;
    if (ev) showStamp(ev.source, ev.text.replace(/^[^:]+ : /, ''), 'good', 1600);
  } else if (p.kind === 'fiole') {
    showStamp('Fiole', `+${cr().fmt(run.hp - p.hp)} PV`, 'good', 1200);
  }
  if (!alive(my)) return;
  if (c.grace < p.grace) showGrace(run, c);
  else if (events.some((e) => e.source === 'Dés brûlants')) showStamp('Dés brûlants', 'Les six dés reviennent.', 'hot', 1300);
  if (c.phaseShift && p.foe.hp !== c.enemy.hp) await announcePhase(my, c.phaseShift);
}

const cr = () => ctxRef.core;

/** Tour ennemi : poison, l'intention frappe, PV perdus ou garde, malédiction posée. */
async function playEnemy(p, my) {
  const run = st().run;
  const c = run.combat;
  const name = safeEnemy(c)?.name ?? 'L’ennemi';
  const lines = newLog(c, p.logLast).filter((l) => l.tone === 'enemy' || l.tone === 'bad');
  const lost = p.hp - run.hp;
  disp = { ...tallyOf(c), foeHp: p.foe.hp, foeShield: p.foe.shield, caption: lines.map((l) => l.text).slice(-2).join(' · ') };
  ctxRef.core.render();
  await wait(reduced() ? 0 : 120);
  if (!alive(my)) return;
  disp.foeHp = c.enemy.hp;
  disp.foeShield = c.enemy.shield;
  paint();
  const poison = p.foe.hp - c.enemy.hp;
  if (poison > 0) floatDamage(`−${cr().fmt(poison)}`, 'is-poison');
  else if (poison < 0) floatDamage(`+${cr().fmt(-poison)}`, 'is-heal');
  if (lost > 0) {
    showStamp(`−${cr().fmt(lost)} PV`, `${name} frappe.`, 'bad', HIT_MS + 300);
    shake('.oss-cb-hud');
    cr().vibrate?.(40);
  } else if (c.lastEnemyHit === 0) {
    showStamp('Paré', 'Votre Garde absorbe le coup.', 'good', HIT_MS);
  } else if (lines.length) {
    const t = lines[lines.length - 1].text;
    showStamp(name, t.startsWith(name) ? t.slice(name.length).replace(/^\s*:?\s*/, '') : t, 'enemy', HIT_MS + 300);
  }
  await wait(HIT_MS);
  if (!alive(my)) return;
  if (c.phaseShift) await announcePhase(my, c.phaseShift);
  if (c.grace < p.grace) showGrace(run, c);
}

/** Étapes automatiques selon la phase (aussi au retour sur une sauvegarde). */
function idle(my) {
  if (!alive(my) || busy || announce) return;
  const run = st().run;
  const c = run.combat;
  // Grâce dépensée sans geste du joueur (premier lancer du combat, reprise) : montrée une fois, dés posés
  if (c.turn.graceUsed && graceSeen !== srcKey(run, c)) {
    graceSeen = srcKey(run, c);
    whenLanded(my, () => showGrace(run, c));
  }
  if (c.phase === 'enemyTurn' && !c.wager) {
    const k = `enemy:${c.turnNumber}`;
    if (armed.has(k)) return;
    armed.add(k);
    busy = true;
    enemySoon(my, k);
    return;
  }
  if (c.phase === 'busted') {
    const k = bustKey(c);
    if (armed.has(k)) return;
    armed.add(k);
    whenLanded(my, () => {
      revealed = k;
      ctxRef.core.render();
      const saving = run.runes.some((id) => RUNES[id]?.usableIn.includes('busted'));
      if (!saving) later(reduced() ? BUST_AUTO_MS + 600 : BUST_AUTO_MS, () => ackBust(my, k));
    });
    return;
  }
  if (c.phase === 'won' || c.phase === 'lost' || c.phase === 'wagerLost') {
    const k = endKey(c);
    if (armed.has(k)) return;
    armed.add(k);
    whenLanded(my, () => {
      revealed = k;
      ctxRef.core.render();
      later(END_MS, () => finish(my));
    });
  }
}

async function enemySoon(my, k) {
  await wait(ENEMY_DELAY_MS);
  if (!alive(my)) return;
  const el = $('[data-cb-intent]');
  if (el && !reduced()) el.animate([{ transform: 'none' }, { transform: 'translateY(6px) scale(1.25)', offset: 0.45 }, { transform: 'none' }], { duration: STRIKE_MS, easing: 'cubic-bezier(0.3, 0.6, 0.25, 1)' });
  await wait(STRIKE_MS);
  if (!alive(my)) return;
  busy = false;
  const run = st().run;
  const c = run.combat;
  if (c.phase !== 'enemyTurn' || armed.has(`${k}:done`)) return;
  armed.add(`${k}:done`);
  plan = snapshot('enemy', run, c);
  session.act(ctxRef.core, runEnemyTurn);
}

function whenLanded(my, fn, tries = 0) {
  if (!alive(my)) return;
  if (dice.landed() || tries > 60) fn();
  else later(120, () => whenLanded(my, fn, tries + 1));
}

function ackBust(my, k) {
  if (!alive(my)) return;
  const c = st().run.combat;
  if (c.phase !== 'busted' || bustKey(c) !== k) return;
  revealed = null;
  session.act(ctxRef.core, acknowledgeBust);
}

function finish(my) {
  if (!alive(my)) return;
  const s = st();
  const c = s.run.combat;
  if (!['won', 'lost', 'wagerLost'].includes(c.phase)) return;
  const core = ctxRef.core;
  dice.reset();
  resetState();
  session.act(core, finishCombat, s.meta);
}

/* ------------------------------------------------------------------ */
/* Gestes                                                              */
/* ------------------------------------------------------------------ */

function scoreAct(core, kind, fn, ...args) {
  const s = st();
  const c = s.run?.combat;
  if (!c || busy || announce) return;
  plan = snapshot(kind, s.run, c);
  busy = true; // rendu suivant : gestes coupés jusqu'à la fin de la séquence (play)
  session.act(core, fn, ...args);
}

export const actions = {
  'oss-cb-hold': (el, core) => {
    const c = st().run?.combat;
    if (!c || c.phase !== 'selecting' || busy || announce) return;
    const slot = Number(el.dataset.slot ?? el.closest('[data-slot]')?.dataset.slot);
    if (!Number.isInteger(slot)) return;
    session.act(core, toggleHold, slot);
  },
  'oss-cb-best': (_el, core) => {
    const c = st().run?.combat;
    if (!c || c.phase !== 'selecting' || busy || announce) return;
    session.act(core, holdBest);
  },
  'oss-cb-reroll': (_el, core) => {
    const run = st().run;
    if (!run?.combat || !canCommit(run)) return;
    scoreAct(core, 'score', rollAgain);
  },
  'oss-cb-bank': (_el, core) => {
    const run = st().run;
    if (!run?.combat || !canCommit(run)) return;
    scoreAct(core, 'score', bank);
  },
  'oss-cb-next': () => {
    const my = epoch;
    if (announce) return announce.skip();
    const c = st().run?.combat;
    if (!c) return;
    if (c.phase === 'busted') return ackBust(my, bustKey(c));
    if (['won', 'lost', 'wagerLost'].includes(c.phase)) {
      if (!dice.landed()) return;
      finish(my);
    }
  },
  'oss-cb-foe': (_el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(foeSheet(core, run, run.combat), 'oss-cb-sheet');
  },
  'oss-cb-tally': (_el, core) => {
    const run = st().run;
    const c = run?.combat;
    if (!c) return;
    const list = sources.key === srcKey(run, c) && sources.list.length ? sources.list : c.turn.combos.map((cb) => ({ source: comboLabel(cb), kind: 'combo', text: `+${cb.points} pts${cb.mult ? `, +${cb.mult} mult` : ''}` }));
    core.openModal(tallySheet(core, run, c, list), 'oss-cb-sheet');
  },
  'oss-cb-rune': (el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(runeSheet(core, run, run.combat, Number(el.dataset.i)), 'oss-cb-sheet');
  },
  'oss-cb-rune-use': (el, core) => {
    const run = st().run;
    const c = run?.combat;
    const i = Number(el.dataset.i);
    const def = RUNES[run?.runes[i]];
    core.closeModal();
    if (!c || !def || !def.usableIn.includes(c.phase) || busy || announce) return;
    scoreAct(core, 'rune', useRune, i);
  },
  'oss-cb-fiole': (_el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(fioleSheet(core, run), 'oss-cb-sheet');
  },
  'oss-cb-fiole-use': (_el, core) => {
    core.closeModal();
    const run = st().run;
    if (!run?.combat || busy || announce) return;
    if (run.fioles.charges <= 0 || run.hp >= run.maxHp || fiolesBlocked(run)) return;
    scoreAct(core, 'fiole', useFiole);
  },
  'oss-cb-note': (el, core) => {
    const run = st().run;
    if (run?.combat) core.openModal(noteSheet(core, run, run.combat, el.dataset.k), 'oss-cb-sheet');
  },
};
