// Campagne, après le combat : bilan de victoire (S5) et de retraite (S6), talent (S7), dé pipé en butin et à
// l'achat (S8), relique du boss (S8b), légende (S13) ; compteur « Suite n sur m » des choix d'après combat.
// Lot D de la refonte (plan, sections 5.3 et 5.6). Composants du kit (kit.js), mouvement de motion.js ; styles :
// css/camp-rewards.css. Le moteur n'est pas touché : il fournit spoils.blow (le coup qui abat l'ennemi) et
// spoils.fall (le dernier coup reçu par chaque héros tombé), lus ici pour le premier temps des bilans.
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import { POWERS, POWER_DIE } from '../../powers.js';
import { STYLE_WORD, dieLook } from '../../dice-styles.js';
import { dieHtml } from '../die.js';
import { icon } from '../icons.js';
import { headHtml } from '../../heads.js';
import { powerBadge } from '../power-icons.js';
import { enemyCard, classArt, classIcon, relicIcon, sealIcon } from '../camp-art.js';
import { chestSvg } from '../camp-orn.js';
import { CONFIRM_TWICE, ckScreen, topBar, playerBand, choiceList, choiceButton, unpick, heroRow, sectionH, chronicle, price, rarityTag } from './kit.js';
import { chosen, leave, enter, reduced } from './motion.js';
import { guarded } from './safe.js';

/* ------------------------------------------------------------------ */
/* Mots                                                               */
/* ------------------------------------------------------------------ */

const n1 = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/** « a, b et c » */
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs.at(-1)}`);
/** Le cœur des textes de jeu (« +1 ♥ maximum ») écrit en toutes lettres. */
const words = (s) =>
  String(s ?? '')
    .replace(/(\d+)\s*♥/g, (_, n) => `${n} ${Number(n) > 1 ? 'cœurs' : 'cœur'}`)
    .replace(/♥/g, 'cœur');

/** Article de chaque relique, pour « Prendre le Cor de guerre ». */
const RELIC_ART = { cor: 'le', fer: 'le', banniere: 'la', calice: 'le', bourse: 'la', dent: 'la', sablier: 'le', enclume: 'la', graal: 'le', couronne: 'la', lanterne: 'la' };
const takeRelic = (id) => `Prendre ${RELIC_ART[id] ?? 'la relique'} ${D.RELICS[id].name}`;


/* ------------------------------------------------------------------ */
/* Suite n sur m : les choix d'après combat (héritiers, talents, dés    */
/* pipés, relique), un écran chacun                                     */
/* ------------------------------------------------------------------ */

const SUITE = new Map(); // fin de combat -> nombre d'écrans de la suite (relevé sur le bilan, file encore entière)
const fightKey = (c) => `${c.id}|${c.stats.fights}|${c.stats.retreats}`;

/** Nombre d'écrans de la suite, déduit du butin (si le bilan n'a pas été vu ici : rechargement en cours de suite). */
function suiteGuess(g) {
  const c = g.campaign;
  const sp = c.spoils;
  const dead = sp.deaths ?? [];
  const heirs = dead.reduce((t, i) => t + c.heroes[i].level, 0); // l'héritier, puis un talent par niveau au-delà du premier
  if (!sp.before) return heirs;
  const R = sp.lost == null ? D.SPOILS[sp.tier] ?? {} : {}; // retraite : ni dé pipé ni relique
  const alive = c.heroes.map((_, i) => i).filter((i) => !dead.includes(i));
  const talents = alive.reduce((t, i) => {
    const h = c.heroes[i];
    const pool = D.CLASSES[h.cls]?.talents.length ?? 0;
    return t + (sp.before[i].level - 1 < pool ? Math.max(0, h.level - sp.before[i].level) : 0);
  }, 0);
  return heirs + talents + (R.dice ? alive.length : 0) + (R.relic ? 1 : 0);
}

/**
 * Place de l'écran en cours dans la suite d'après combat : { n, m } (« Suite 2 sur 5 »), ou null hors de la suite.
 * Sert aux écrans talent, dé pipé (butin), relique, et à l'héritier (lot A).
 */
export function suiteOf(g) {
  const c = g?.campaign;
  if (!c?.spoils || !['talent', 'dice', 'relic', 'heir'].includes(c.screen) || c.pending?.k === 'buy') return null;
  const m0 = SUITE.get(fightKey(c)) ?? suiteGuess(g);
  const n = Math.max(1, m0 - c.queue.length);
  return { n, m: Math.max(m0, n) };
}

const suiteBar = (g, core) => {
  const s = suiteOf(g);
  return topBar(g, core, { k: 'Suite', v: s ? `${s.n} sur ${s.m}` : '' });
};

/** « Ensuite : un talent pour Léa, un dé pipé chacun et une relique. » (file de la suite, vue du bilan) */
function nextText(g, core) {
  const c = g.campaign;
  const q = c.queue;
  if (!q.length) return '';
  const name = (i) => core.esc(g.players[i]?.name ?? '');
  const parts = q.filter((x) => x.k === 'heir').map((x) => `l’héritier de ${name(x.hero)}`);
  const tal = new Map();
  q.filter((x) => x.k === 'talent').forEach((x) => tal.set(x.hero, (tal.get(x.hero) ?? 0) + 1));
  for (const [i, n] of tal) parts.push(n > 1 ? `${n} talents pour ${name(i)}` : `un talent pour ${name(i)}`);
  const dice = q.filter((x) => x.k === 'dice').map((x) => x.hero);
  if (dice.length === 1) parts.push(g.players.length === 1 ? 'un dé pipé' : `un dé pipé pour ${name(dice[0])}`);
  else if (dice.length === g.players.length) parts.push('un dé pipé chacun');
  else if (dice.length) parts.push(`un dé pipé pour ${andList(dice.map(name))}`);
  if (q.some((x) => x.k === 'relic')) parts.push('une relique pour la compagnie');
  return `Ensuite : ${andList(parts)}.`;
}

/* ------------------------------------------------------------------ */
/* Petits morceaux                                                    */
/* ------------------------------------------------------------------ */

/** Portrait d'un héros : capybara de sa classe ; la tête du joueur s'il n'en a plus (mort, héritier à venir). */
const heroArt = (g, i, core) => (g.campaign.heroes[i].cls ? classArt(g.campaign.heroes[i].cls) : headHtml(g.players[i].head ?? core.headOf(g.players[i].name)));

/** Part de la barre d'XP remplie (0 à 1) pour un niveau et une XP donnés. */
function xpPart(level, xp) {
  if (level >= D.MAX_LEVEL) return 1;
  const lo = D.LEVELS[level];
  const hi = D.LEVELS[level + 1];
  return Math.max(0, Math.min(1, (xp - lo) / (hi - lo)));
}

/** Illustration de l'ennemi : la peinture, sa copie grisée par-dessus (vaincu), l'entaille et le chiffre du coup. */
function slainArt(enemy, blow, core) {
  return `<div class="ck-rw-stage" data-key="stage">
    <span class="ck-rw-art">${enemyCard(enemy)}</span>
    <span class="ck-rw-art ck-rw-grey" aria-hidden="true">${enemyCard(enemy)}</span>
    ${blow ? `<span class="ck-rw-slash" aria-hidden="true"></span><b class="ck-rw-hit num" aria-hidden="true">${core.fmt(blow.n)}</b>` : ''}
  </div>`;
}

/** Le coup de grâce en une phrase. */
function blowText(g, blow, core) {
  if (!blow) return '';
  const who = blow.by != null ? core.esc(g.players[blow.by]?.name ?? '') : '';
  const n = `${core.fmt(blow.n)} dégâts`;
  if (blow.why === 'cry') return `Cri de guerre de ${who} : ${n}`;
  if (blow.why === 'riposte') return `Une riposte l’achève : ${n}`;
  if (blow.why === 'poison') return `Le poison l’achève : ${n}`;
  return who ? `Coup de grâce de ${who} : ${n}` : `Coup de grâce : ${n}`;
}

/** Comment un héros est tombé (spoils.fall) : « sous Coup de masse ». */
function fallHow(f) {
  if (f.from === 'intent') return f.intent ? `sous ${f.intent}` : 'sous le coup de l’ennemi';
  if (f.from === 'counter') return 'sous la contre-attaque';
  if (f.from === 'missed') return 'après un cri de guerre oublié';
  return 'sous les coups';
}

/** Ligne avant › après (comme les trophées de fin de partie). */
const evo = (from, to, core, { ico = '', label = '' } = {}) =>
  `<span class="row-end tr-path num ck-rw-evo"${label ? ` aria-label="${label}"` : ''}>${ico ? icon(ico, 'ck-rw-evo-ico') : ''}<span class="tr-from">${core.fmt(from)}</span><span class="tr-arrow" aria-hidden="true">›</span><b class="tr-to ck-count" data-from="${from}" data-to="${to}">${core.fmt(to)}</b></span>`;

/** Héros au bilan de victoire : niveau avant › après, barre d'XP, soin, cicatrice, ou mort. */
function victoryRow(g, i, core) {
  const c = g.campaign;
  const sp = c.spoils;
  const h = c.heroes[i];
  const b = sp.before[i];
  const name = core.esc(g.players[i].name);
  const dealt = sp.dealtBy?.[i] ?? 0;
  if (sp.deaths?.includes(i)) {
    return `<li class="row ck-vh is-dead" data-key="vh${i}">
      <span class="ck-hero-art">${heroArt(g, i, core)}</span>
      <span class="row-main"><b class="ck-hero-name">${name}</b>
        <span class="row-sub">${core.esc(h.heirOf ?? 'Le héros')} de niveau ${b.level}, mort de ses blessures. Son héritier prend la suite.</span></span>
    </li>`;
  }
  const up = h.level > b.level;
  const healed = h.hearts - b.hearts;
  const fell = (sp.fall ?? []).some((f) => f.to === i);
  const notes = [
    healed > 0 ? `<span class="pill ck-rw-gain">${icon('heart')}+${n1(healed, 'cœur')}</span>` : '',
    fell ? `<span class="pill ck-rw-loss">${icon('scar')}${h.scars} ${h.scars > 1 ? 'cicatrices' : 'cicatrice'} sur ${D.SCARS_TO_DIE}</span>` : '',
    dealt ? `<span class="ck-rw-dealt">${core.fmt(dealt)} dégâts</span>` : '',
  ].join('');
  const from = xpPart(b.level, b.xp);
  const to = xpPart(h.level, h.xp);
  const p = C.xpProgress(h);
  return `<li class="row ck-vh" data-key="vh${i}" data-from="${from.toFixed(3)}" data-to="${to.toFixed(3)}" data-up="${h.level - b.level}">
    <span class="ck-hero-art">${heroArt(g, i, core)}</span>
    <span class="row-main">
      <span class="ck-vh-top"><b class="ck-hero-name">${name}</b>
        <span class="ck-vh-lvl">niveau ${up ? `<span class="tr-from">${b.level}</span><span class="tr-arrow" aria-hidden="true">›</span><b class="ck-vh-to">${h.level}</b>` : `<b>${h.level}</b>`}</span></span>
      <span class="ck-xp" role="img" aria-label="${p.need ? `${p.into} XP sur ${p.need} vers le niveau ${h.level + 1}` : 'niveau maximum'}"><span class="ck-xp-fill" style="--xp:${to.toFixed(3)}"></span></span>
      ${notes ? `<span class="ck-vh-notes">${notes}</span>` : ''}
    </span>
  </li>`;
}

/** Les dés d'un héros, en grille : chaque dé, et le nom court de son pouvoir. */
function diceGrid(g, i, core, state) {
  const p = g.players[i];
  const n = g.diceCount;
  const { mode = null, can = [], target = null, drop = null } = state;
  return `<div class="ck-rw-dice${mode ? ' is-active' : ''}" role="group" aria-label="Les dés de ${core.esc(p.name)}">${Array.from({ length: n }, (_, k) => {
    const id = (p.powers ?? []).find((x) => x.c === k)?.id ?? null;
    const die = dieHtml(id ? 6 : 1 + (k % 6), { color: dieLook(g, k, i), mark: id, size: '40px', key: `rwd${k}` });
    const what = id ? core.esc(POWERS[id].short) : '';
    const label = `<span class="ck-rw-die-name">${what}</span>`;
    const aria = id ? `Dé ${k + 1} : ${core.esc(POWERS[id].name)}` : `Dé ${k + 1}, ordinaire`;
    if (mode === 'drop' && id) {
      const on = drop === k;
      return `<button class="card ck-rw-die${on ? ' on is-drop' : ''}" type="button" data-act="camp-dice-drop" data-c="${k}" aria-pressed="${on}" aria-label="${aria}${on ? ', abandonné' : ', l’abandonner'}">${die}${label}</button>`;
    }
    if (mode === 'place' && can.includes(k)) {
      const on = target === k;
      return `<button class="card ck-rw-die${on ? ' on' : ''}" type="button" data-act="camp-dice-slot" data-c="${k}" aria-pressed="${on}" aria-label="${aria}${on ? ', le reçoit' : ''}">${die}${label}</button>`;
    }
    const on = target === k || drop === k;
    return `<span class="${on ? 'card ' : ''}ck-rw-die${on ? ' on is-fixed' : ''}${mode && !on ? ' is-off' : ''}" aria-label="${aria}${target === k ? ', le reçoit' : ''}">${die}${label}</span>`;
  }).join('')}</div>`;
}

let slot = null; // dé touché pour recevoir le dé pipé (état local) : { key, c }
const slotKey = (c) => `${c.id}|${c.actor}|${c.queue.length}|${c.pending?.k}|${c.pending?.pick}`;

/**
 * Où va le dé pipé choisi : { mode, can, target, drop } pour la grille et le bouton.
 *   mode 'drop'  : emplacements pleins, il faut d'abord abandonner un dé pipé ;
 *   mode 'place' : plusieurs dés peuvent le recevoir, à toucher ;
 *   target       : le dé qui le recevra (seul possible, ou touché), null tant qu'il manque un choix.
 */
function placing(g) {
  const c = g.campaign;
  const pd = c.pending;
  if (!pd?.pick) return { mode: null, can: [], target: null, drop: null };
  const where = C.placesFor(g, c.actor, pd.pick);
  if (where.needDrop && pd.drop == null) return { mode: 'drop', can: [], target: null, drop: null };
  const can = where.dice;
  if (can.length === 1) return { mode: where.needDrop ? 'drop' : null, can, target: can[0], drop: pd.drop };
  const mine = slot?.key === slotKey(c) && can.includes(slot.c) ? slot.c : null;
  return { mode: 'place', can, target: mine, drop: pd.drop };
}

/** Un dé pipé en ligne de choix : son dé, son nom, sa rareté, ce qu'il fait ; à droite son prix (achat). */
function powerChoice(id, core, { on = false, act = null, end = '', disabled = false } = {}) {
  const P = POWERS[id];
  const tag = act ? 'button' : 'div';
  const attrs = act ? ` type="button" data-act="${act}" data-id="${id}" aria-pressed="${on}"${disabled ? ' disabled' : ''}` : '';
  return `<${tag} class="card row pw-card ck-choice ck-rw-power${on ? ' on' : ''}" data-ck="dice" data-id="${id}"${attrs} data-key="pw-${id}">
    <span class="pw-art">${powerBadge(id, POWER_DIE[id], '40px', 'card-die')}</span>
    <span class="row-main ck-rw-power-main">
      <span class="ck-rw-power-top"><span class="pw-name">${core.esc(P.name)}</span>${rarityTag(id)}</span>
      <span class="pw-desc">${core.esc(words(P.desc))}</span>
      <span class="row-sub">Dé ${STYLE_WORD[POWER_DIE[id]] ?? 'ordinaire'}</span>
    </span>
    ${end ? `<span class="row-end">${end}</span>` : ''}
  </${tag}>`;
}

/* ------------------------------------------------------------------ */
/* Écrans                                                             */
/* ------------------------------------------------------------------ */

const talentKey = (c) => `talent-${c.id}-${c.actor}-${c.pending?.level}-${c.queue.length}`;
const relicKey = (c) => `relic-${c.id}-${c.stats.fights}`;

export const screens = guarded({
  /** S5 : bilan de victoire. */
  victory(g, core) {
    const c = g.campaign;
    const sp = c.spoils;
    const e = D.ENEMIES[sp.enemy];
    SUITE.set(fightKey(c), c.queue.length);
    const done = `${sp.tier === 'boss' ? 'Boss vaincu' : sp.tier === 'elite' ? 'Élite vaincue' : D.agree(e, 'Vaincu')} en ${n1(sp.rounds, 'manche')}`;
    const blow = blowText(g, sp.blow, core);
    const seals = sp.seals ?? [];
    const next = nextText(g, core);
    const last = !c.queue.length && c.after === 'step';
    return ckScreen(
      'victory ck-rw',
      `${topBar(g, core, { k: 'Victoire' })}
      ${slainArt(sp.enemy, sp.blow, core)}
      <header class="over-head ck-rw-head">
        <h1 class="ck-rw-title">${core.esc(e.name)}</h1>
        <p class="ck-rw-sub">${done}</p>
        ${blow ? `<p class="ck-rw-blow">${blow}</p>` : ''}
      </header>
      <p class="ck-rw-spoils">
        <span class="ck-rw-spoil">${icon('coin')}<b class="num ck-count" data-from="0" data-to="${sp.gold}" data-sign="+">+${sp.gold}</b> or</span>
        <span class="ck-rw-spoil">${icon('xp')}<b class="num ck-count" data-from="0" data-to="${sp.xp}" data-sign="+">+${sp.xp}</b> XP</span>
      </p>
      <section class="ck-rw-sec">${sectionH('La compagnie', core)}<ul class="list ck-rw-list">${g.players.map((_, i) => victoryRow(g, i, core)).join('')}</ul></section>
      ${seals.length ? `<section class="ck-rw-sec">${sectionH(seals.length > 1 ? 'Sceaux brisés' : 'Sceau brisé', core)}<ul class="list ck-rw-list">${seals.map((id) => `<li class="row ck-rw-seal" data-key="seal-${id}">${sealIcon()}<span class="row-main"><span class="ck-choice-title">${core.esc(D.SEALS[id].name)}</span><span class="row-sub">${core.esc(D.SEALS[id].unlock)}</span></span></li>`).join('')}</ul></section>` : ''}
      ${next ? `<p class="hint ck-rw-next">${next}</p>` : ''}
      <div class="action-bar"><button class="btn btn-primary btn-lg" type="button" data-act="camp-proceed">${last ? 'Retourner à la carte' : 'Continuer'}</button></div>`
    );
  },

  /** S6 : bilan de retraite (contre un boss : une halte suit). */
  defeat(g, core) {
    const c = g.campaign;
    const sp = c.spoils;
    const e = D.ENEMIES[sp.enemy];
    SUITE.set(fightKey(c), c.queue.length);
    const falls = sp.fall ?? [];
    const last = falls.at(-1);
    const before = falls.slice(0, -1).map((f) => core.esc(g.players[f.to]?.name ?? ''));
    const fatal = last
      ? `<div class="card ck-rw-fatal" data-key="fatal">
          <span class="ck-rw-fatal-art">${heroArt(g, last.to, core)}<span class="ck-rw-slash" aria-hidden="true"></span></span>
          <span class="ck-rw-fatal-main">
            <b class="ck-rw-fatal-line">${core.esc(g.players[last.to]?.name ?? '')} tombe ${core.esc(fallHow(last))}</b>
            <span class="row-sub">${last.n ? `${n1(last.n, 'cœur')} ${last.n > 1 ? 'perdus' : 'perdu'}` : 'Plus un cœur'}${last.blocked ? `, ${n1(last.blocked, 'bouclier')} n’${last.blocked > 1 ? 'ont' : 'a'} pas suffi` : ''}.${before.length ? ` ${andList(before)} ${before.length > 1 ? 'étaient' : 'était'} déjà à terre.` : ''}</span>
          </span>
        </div>`
      : '';
    const heroes = g.players
      .map((p, i) => {
        if (!sp.deaths?.includes(i)) return heroRow(g, i, core, { act: null, end: `<span class="pill ck-rw-loss" role="img" aria-label="une cicatrice de plus">+1 ${icon('scar')}</span>` });
        return `<div class="row ck-hero ck-vh is-dead" data-key="dh${i}"><span class="ck-hero-art">${heroArt(g, i, core)}</span>
          <span class="row-main"><b class="ck-hero-name">${core.esc(p.name)}</b><span class="row-sub">${core.esc(c.heroes[i].heirOf ?? 'Le héros')}, ${D.SCARS_TO_DIE} cicatrices : mort de ses blessures. Son héritier prend la suite.</span></span></div>`;
      })
      .join('');
    const goldBefore = c.gold + sp.lost;
    const halt = c.after === 'halt';
    const sewable = c.heroes.some((h, i) => h.scars && !(sp.deaths ?? []).includes(i));
    return ckScreen(
      'defeat ck-rw',
      `${topBar(g, core, { k: 'Retraite' })}
      <div class="ck-rw-stage is-defeat" data-key="stage"><span class="ck-rw-art">${enemyCard(sp.enemy)}</span></div>
      <header class="over-head ck-rw-head">
        <h1 class="ck-rw-title">La compagnie bat en retraite</h1>
        <p class="ck-rw-sub">${core.esc(e.name)} ${D.verb(e, 'l’emporte')} en ${n1(sp.rounds, 'manche')}</p>
      </header>
      ${fatal}
      <section class="ck-rw-sec">${sectionH('Ce que ça coûte', core)}
        <div class="list ck-rw-list">
          <div class="row tr-evo down ck-rw-gold" data-key="gold"><span class="row-main"><span class="ck-choice-title">Or</span><span class="row-sub">La moitié de la bourse</span></span>${evo(goldBefore, c.gold, core, { ico: 'coin', label: `${goldBefore} or, il en reste ${c.gold}` })}</div>
          ${heroes}
        </div>
      </section>
      <p class="hint ck-rw-note">À ${D.SCARS_TO_DIE} cicatrices, un héros meurt. ${halt ? `La leçon vaut ${sp.xp} XP à chacun. Une halte s’ouvre avant d’y retourner${sewable ? ' : le barbier y recoud une cicatrice pour rien' : ''}.` : 'La taverne peut en recoudre. Le même combat vous attend sur la carte.'}</p>
      <div class="action-bar"><button class="btn btn-primary btn-lg" type="button" data-act="camp-proceed">${c.queue.length ? 'Continuer' : halt ? 'Faire halte' : 'Retourner à la carte'}</button></div>`
    );
  },

  /** S7 : un talent au niveau supérieur. */
  talent(g, core) {
    const c = g.campaign;
    const i = c.actor;
    const h = c.heroes[i];
    const pd = c.pending;
    const away = !core.isLocalTurn();
    const name = core.esc(g.players[i].name);
    const slotUp = D.SLOT_LEVELS.includes(pd.level);
    const key = talentKey(c);
    const items = pd.opts.map((id) => ({ id, title: D.TALENTS[id].name, sub: words(D.TALENTS[id].desc), lead: classIcon(h.cls), label: `Prendre ${D.TALENTS[id].name}`, disabled: away }));
    return ckScreen(
      'talent ck-rw',
      `${suiteBar(g, core)}
      ${playerBand(g, i, core, { sub: pd.heir ? 'Ce que son héritier sait déjà' : `+1 cœur maximum${slotUp ? ', une place de plus pour un dé pipé' : ''}`, end: `niveau ${pd.level}` })}
      <h1 class="ck-rw-ask">${away ? `${name} choisit son talent sur son appareil.` : `Choisissez un talent de ${core.esc(D.CLASSES[h.cls].name.toLowerCase())}`}</h1>
      ${choiceList(key, items, core, { act: 'camp-talent' })}
      <div class="action-bar">${away ? `<button class="btn btn-primary btn-lg" type="button" disabled>En attente de ${name}</button>` : choiceButton(key, items, core, { act: 'camp-talent', idle: 'Choisissez un talent' })}</div>`
    );
  },

  /** S8 : un dé pipé, en butin (suite) ou acheté à la taverne. */
  dice(g, core) {
    const c = g.campaign;
    const i = c.actor;
    const pd = c.pending;
    const away = !core.isLocalTurn();
    const buying = pd.k === 'buy';
    const name = core.esc(g.players[i].name);
    const owned = (g.players[i].powers ?? []).length;
    const slots = C.slotsOf(g, c.heroes[i]);
    const pl = away ? { mode: null, can: [], target: null, drop: null } : placing(g);
    const P = pd.pick ? POWERS[pd.pick] : null;
    const ask = away
      ? `${name} choisit sur son appareil.`
      : pl.mode === 'drop' && pd.drop == null
        ? 'Quel dé pipé abandonner ?'
        : pl.mode === 'place'
          ? `Quel dé reçoit ${core.esc(P.name)} ?`
          : buying
            ? `${core.esc(P.name)} pour ${name}`
            : 'Un dé pipé en butin';
    const help = away
      ? ''
      : pl.mode === 'drop' && pd.drop == null
        ? `Vos ${slots} places sont prises : touchez le dé pipé qui laisse la sienne.`
        : pl.mode === 'place'
          ? `Touchez un de vos dés${owned >= slots ? ' pipés : il sera remplacé' : ''}.`
          : !pd.pick
            ? 'Touchez un dé pipé, ou n’en prenez aucun.'
            : pl.target != null
              ? `Il ira sur votre dé ${pl.target + 1}${C.slotFor(g, pd.pick) != null ? `, le ${STYLE_WORD[POWER_DIE[pd.pick]]}` : ''}.`
              : '';
    const list = buying
      ? `<div class="ck-choices">${powerChoice(pd.pick, core, { on: true, end: price(pd.price, { gold: c.gold }) })}</div>`
      : `<div class="ck-choices" role="group">${pd.offers.map((id) => powerChoice(id, core, { on: pd.pick === id, act: 'camp-dice-pick', disabled: away })).join('')}</div>`;
    const ready = !away && pd.pick && pl.target != null;
    const idle = away ? `En attente de ${name}` : !pd.pick ? 'Choisissez un dé pipé' : pl.mode === 'drop' && pd.drop == null ? 'Choisissez le dé à abandonner' : 'Choisissez un dé';
    const label = buying ? `Acheter pour ${pd.price} or` : P ? `Prendre ${P.name}` : '';
    const primary = `<button class="btn btn-primary btn-lg ck-confirm" type="button" data-act="camp-dice-place" data-c="${ready ? pl.target : ''}" ${ready ? '' : 'disabled'}>${core.esc(ready ? label : idle)}</button>`;
    return ckScreen(
      'dice ck-rw',
      `${buying ? topBar(g, core, { k: 'Le marchand' }) : suiteBar(g, core)}
      ${buying ? `<div class="sm-top"><button class="btn btn-ghost sm-back" type="button" data-act="camp-dice-skip" ${away ? 'disabled' : ''}>${icon('back')}La taverne</button></div>` : ''}
      ${playerBand(g, i, core, { end: `dés pipés ${owned} sur ${slots}` })}
      <h1 class="ck-rw-ask">${ask}</h1>
      ${help ? `<p class="hint ck-rw-help">${help}</p>` : ''}
      ${list}
      <section class="ck-rw-sec">${sectionH(away ? `Les dés de ${name}` : 'Vos dés', core)}${diceGrid(g, i, core, pl)}</section>
      <div class="action-bar ck-rw-bar">${primary}${buying ? '' : `<button class="btn btn-secondary btn-lg" type="button" data-act="camp-dice-skip" ${away ? 'disabled' : ''}>Ne rien prendre</button>`}</div>`
    );
  },

  /** S8b : la relique du boss. */
  relic(g, core) {
    const c = g.campaign;
    const key = relicKey(c);
    const items = c.pending.offers.map((id) => ({ id, title: D.RELICS[id].name, sub: words(D.RELICS[id].desc), lead: relicIcon(id), label: takeRelic(id) }));
    return ckScreen(
      'relic ck-rw',
      `${suiteBar(g, core)}
      <div class="ck-rw-chest">${chestSvg()}</div>
      <header class="ck-rw-relic-head">
        <h1 class="ck-rw-title">Le trésor du boss</h1>
        <p class="ck-rw-sub">Une relique pour toute la compagnie, jusqu’à la fin de la campagne.</p>
      </header>
      ${choiceList(key, items, core, { act: 'camp-relic' })}
      ${CONFIRM_TWICE ? `<div class="action-bar">${choiceButton(key, items, core, { act: 'camp-relic', idle: 'Choisissez une relique' })}</div>` : ''}`
    );
  },

  /** S13 : la légende (fin de la campagne). */
  end(g, core) {
    const c = g.campaign;
    const st = c.stats;
    const stats = [
      [st.fights, st.fights > 1 ? 'combats' : 'combat'],
      [st.bosses, 'boss'],
      [st.dealt, 'dégâts'],
      [st.falls, 'fois à terre'],
      [st.retreats ?? 0, st.retreats > 1 ? 'retraites' : 'retraite'],
      [st.deaths, st.deaths > 1 ? 'morts' : 'mort'],
    ];
    return ckScreen(
      'end ck-rw',
      `${topBar(g, core, { k: 'Légende' })}
      <div class="ck-rw-crest">${sealIcon()}</div>
      <header class="over-head ck-rw-head">
        <h1 class="ck-rw-title">${core.esc(c.name)} entre dans la légende</h1>
      </header>
      <section class="ck-rw-sec">${sectionH('En chiffres', core)}
        <dl class="card ck-rw-stats">${stats.map(([n, l]) => `<div><dt>${l}</dt><dd class="num">${core.fmt(n)}</dd></div>`).join('')}</dl>
      </section>
      <section class="ck-rw-sec">${sectionH('Les héros', core)}<div class="list ck-rw-list">${c.heroes.map((_, i) => heroRow(g, i, core, { act: null })).join('')}</div></section>
      <section class="ck-rw-sec">${sectionH('La chronique', core)}${chronicle(c, core)}</section>
      <div class="action-bar"><button class="btn btn-primary btn-lg" type="button" data-act="over-new">Fermer</button></div>`
    );
  },
});

/* ------------------------------------------------------------------ */
/* Mouvement                                                          */
/* ------------------------------------------------------------------ */

const EASE = () => getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Temps d'un bilan, l'un après l'autre (2 s au plus) ; un toucher pendant qu'ils se jouent passe à la fin (sans
 * déclencher le bouton touché). Tout est déjà à l'état final dans le HTML : les animations partent de l'état
 * d'avant (fill: backwards), les compteurs reçoivent leur valeur finale à la fin quoi qu'il arrive.
 */
function sequence(scr, steps) {
  const anims = [];
  const timers = [];
  const ease = EASE();
  const at = (el, frames, delay, duration = 260, extra = {}) => {
    if (!el) return;
    anims.push(el.animate(frames, { duration, delay, easing: ease, fill: 'backwards', ...extra }));
  };
  const rise = (el, delay) => at(el, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], delay, 240);
  const counters = [];
  let over = false; // passé à la fin : les compteurs s'arrêtent sur leur valeur finale
  const count = (el, delay, ms = 600) => {
    if (!el) return;
    const from = Number(el.dataset.from);
    const to = Number(el.dataset.to);
    const sign = el.dataset.sign ?? '';
    const show = (v) => (el.textContent = `${sign}${Math.round(v).toLocaleString('fr-FR').replace(/\s/g, ' ')}`);
    const final = () => show(to);
    counters.push(final);
    show(from);
    const t0 = performance.now() + delay;
    const tick = (now) => {
      if (over || !el.isConnected) return;
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      show(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    timers.push(setTimeout(final, delay + ms + 40)); // page cachée : rAF arrêté, la valeur finale arrive quand même
  };
  const end = steps({ at, rise, count });
  const finish = () => {
    over = true;
    anims.forEach((a) => {
      try {
        a.finish();
      } catch {
        a.cancel();
      }
    });
    counters.forEach((f) => f());
    timers.forEach(clearTimeout);
    scr.removeEventListener('click', skip, true);
  };
  function skip(e) {
    e.stopPropagation();
    e.preventDefault();
    finish();
  }
  scr.addEventListener('click', skip, true);
  timers.push(setTimeout(() => scr.removeEventListener('click', skip, true), end));
}

/** S5 : le coup de grâce sur l'illustration, le titre, l'or et l'XP qui comptent, chaque héros, les sceaux. */
function playVictory(scr) {
  sequence(scr, ({ at, rise, count }) => {
    const stage = scr.querySelector('.ck-rw-stage');
    rise(scr.querySelector('.ck-top'), 0);
    at(stage?.querySelector('.ck-rw-art'), [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], 0, 240);
    at(stage?.querySelector('.ck-rw-slash'), [{ transform: 'rotate(-32deg) scaleX(0)' }, { transform: 'rotate(-32deg) scaleX(1)' }], 260, 180);
    at(stage?.querySelector('.ck-rw-hit'), [{ opacity: 0, transform: 'translateY(10px) scale(0.8)' }, { opacity: 1, transform: 'none' }], 300, 260);
    at(stage?.querySelector('.ck-rw-grey'), [{ opacity: 0 }, { opacity: 1 }], 440, 320);
    rise(scr.querySelector('.ck-rw-head'), 560);
    rise(scr.querySelector('.ck-rw-spoils'), 680);
    scr.querySelectorAll('.ck-rw-spoils .ck-count').forEach((el) => count(el, 700, 600));
    const rows = [...scr.querySelectorAll('.ck-vh')];
    let t = 860;
    rise(scr.querySelector('.ck-rw-sec'), t);
    rows.forEach((row, k) => {
      const d = t + 80 + k * 180;
      rise(row, d);
      const fill = row.querySelector('.ck-xp-fill');
      const from = Number(row.dataset.from);
      const to = Number(row.dataset.to);
      const up = Number(row.dataset.up) > 0;
      if (fill && Number.isFinite(from) && Number.isFinite(to)) {
        const frames = up
          ? [{ transform: `scaleX(${from})` }, { transform: 'scaleX(1)', offset: 0.5 }, { transform: 'scaleX(0)', offset: 0.501 }, { transform: `scaleX(${to})` }]
          : [{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }];
        at(fill, frames, d + 120, up ? 560 : 420);
      }
      at(row.querySelector('.ck-vh-to'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], d + 420, 220);
      row.querySelectorAll('.ck-vh-notes .pill').forEach((p, j) => at(p, [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], d + 480 + j * 60, 200));
    });
    t += rows.length * 180 + 420;
    scr.querySelectorAll('.ck-rw-sec').forEach((sec, k) => k > 0 && rise(sec, Math.min(t, 1600)));
    rise(scr.querySelector('.ck-rw-next'), Math.min(t + 80, 1700));
    rise(scr.querySelector('.action-bar'), Math.min(t + 120, 1760));
    return 2000;
  });
}

/** S6 : le coup fatal (qui tombe, sous quel coup), le titre, l'or qui fond, chaque héros. */
function playDefeat(scr) {
  sequence(scr, ({ at, rise, count }) => {
    rise(scr.querySelector('.ck-top'), 0);
    rise(scr.querySelector('.ck-rw-stage'), 0);
    const fatal = scr.querySelector('.ck-rw-fatal');
    rise(fatal, 160);
    at(fatal?.querySelector('.ck-rw-slash'), [{ transform: 'rotate(-32deg) scaleX(0)' }, { transform: 'rotate(-32deg) scaleX(1)' }], 380, 180);
    rise(scr.querySelector('.ck-rw-head'), 620);
    const sec = scr.querySelector('.ck-rw-sec');
    rise(sec, 820);
    count(scr.querySelector('.ck-rw-gold .ck-count'), 900, 600);
    [...(sec?.querySelectorAll('.ck-hero, .ck-vh') ?? [])].forEach((row, k) => rise(row, 960 + k * 140));
    rise(scr.querySelector('.ck-rw-note'), 1500);
    rise(scr.querySelector('.action-bar'), 1560);
    return 1900;
  });
}

let lastActor = null; // joueur du dernier écran personnel de la suite (annonce du changement de joueur)

/** Changement de joueur sur un appareil partagé : « À Tom », passez-lui l'appareil (comme le tirage des pouvoirs). */
function announceActor(g, core) {
  const c = g.campaign;
  const personal = (c.screen === 'talent' || c.screen === 'dice' || c.screen === 'heir') && c.pending?.k !== 'buy';
  if (!personal) {
    if (c.screen !== 'heir') lastActor = null;
    return;
  }
  const changed = c.actor !== lastActor;
  lastActor = c.actor;
  if (!changed || g.players.length < 2) return;
  const seated = core.mySeat?.() != null || (core.live?.takenByOthers?.().size ?? 0) > 0;
  if (seated) return; // chaque joueur a son appareil : l'écran le dit déjà
  const what = c.screen === 'heir' ? 'un héritier à choisir' : c.screen === 'talent' ? 'un talent à choisir' : 'un dé pipé à prendre';
  core.toast(`À ${g.players[c.actor].name}`, { sub: `Passez-lui l’appareil : ${what}.`, ms: 2400, now: true });
}

/**
 * Arrivée sur un écran d'après combat (appelée par after() de la façade, mouvement réduit compris) : annonce du
 * joueur, puis les temps du bilan ou la montée des blocs. Mouvement réduit : l'état final tout de suite, le toast
 * seul.
 */
export function afterShown(g, core, root) {
  const c = g?.campaign;
  if (!c) return;
  announceActor(g, core);
  if (!screens[c.screen]) return;
  const scr = root?.closest?.('.screen') ?? root?.querySelector?.('.ck-screen') ?? document.querySelector('#app .screen');
  if (!scr || reduced()) return;
  if (c.screen === 'victory') return playVictory(scr);
  if (c.screen === 'defeat') return playDefeat(scr);
  enter(scr);
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

let busy = false;
/**
 * Valide un choix : `pre` (la ligne choisie reste, les autres s'effacent), l'écran sort, puis le geste part au
 * moteur. Les animations jouées ici sont annulées une fois le nouvel écran posé.
 */
async function commit(core, pre, fn, ...args) {
  if (busy) return;
  busy = true;
  const app = document.querySelector('#app');
  try {
    await pre?.();
    await leave(app);
  } finally {
    const mine = document.getAnimations().filter((a) => app?.contains(a.effect?.target));
    busy = false;
    core.act(fn, ...args);
    mine.forEach((a) => a.cancel());
  }
}

const rowOf = (key, id) => document.querySelector(`.ck-choice[data-ck="${CSS.escape(key)}"][data-id="${CSS.escape(String(id))}"]`);

/** Pose le dé pipé sur le dé k (la ligne du dé pipé choisi reste, les autres s'effacent). */
function placeOn(core, k) {
  const c = core.getGame().campaign;
  const row = c.pending?.pick ? rowOf('dice', c.pending.pick) : null;
  slot = null;
  commit(core, () => chosen(row), C.dicePlace, k, Math.random);
}

/** Un toucher valide (CONFIRM_TWICE à false) : dès que le dé qui reçoit est connu, le dé pipé est posé. */
function placeIfSure(core) {
  if (CONFIRM_TWICE) return;
  const t = placing(core.getGame()).target;
  if (t != null) placeOn(core, t);
}

export const actions = {
  'camp-proceed': (_el, core) => commit(core, null, C.proceed, Math.random),
  'camp-talent': (el, core) => {
    const c = core.getGame().campaign;
    const id = el.dataset.id;
    if (!id) return;
    const key = talentKey(c);
    const row = rowOf(key, id);
    unpick(key);
    commit(core, () => chosen(row), C.chooseTalent, id, Math.random);
  },
  // dé pipé touché : il se teinte (choix gardé par le moteur, réversible), la grille des dés s'ouvre si besoin
  'camp-dice-pick': (el, core) => {
    slot = null;
    if (core.act(C.dicePick, el.dataset.id)) placeIfSure(core);
  },
  // emplacements pleins : le dé pipé qui laisse sa place (toucher encore pour revenir)
  'camp-dice-drop': (el, core) => {
    if (core.act(C.diceDrop, Number(el.dataset.c))) placeIfSure(core);
  },
  // plusieurs dés peuvent le recevoir : celui touché se teinte, le bouton principal pose
  'camp-dice-slot': (el, core) => {
    const k = Number(el.dataset.c);
    if (!Number.isInteger(k)) return;
    if (!CONFIRM_TWICE) return placeOn(core, k);
    slot = { key: slotKey(core.getGame().campaign), c: k };
    core.render();
  },
  'camp-dice-place': (el, core) => {
    const k = Number(el.dataset.c);
    if (el.dataset.c === '' || !Number.isInteger(k)) return;
    placeOn(core, k);
  },
  'camp-dice-skip': (_el, core) => {
    slot = null;
    commit(core, null, C.diceSkip, Math.random);
  },
  // relique du boss (et de tout écran qui en propose : le moteur vérifie l'offre)
  'camp-relic': (el, core) => {
    const c = core.getGame().campaign;
    const id = el.dataset.id;
    if (!id) return;
    const key = relicKey(c);
    const row = rowOf(key, id);
    unpick(key);
    commit(core, () => chosen(row), C.chooseRelic, id, Math.random);
  },
};
