// Campagne legacy « La Compagnie des Dés » : moteur (module pur, sans DOM).
//
// La partie est un état du moteur de Farkle (js/game.js, mode Pouvoirs, objectif hors d'atteinte) avec un
// champ `campaign`. Hors combat, phase 'camp' (écrans : héros, carte, taverne, rencontre, trésor, récompenses…).
// En combat, phase 'playing' : les tours se jouent normalement, et advance() (appelé par core.act après chaque
// coup) applique ce que le coup a fait à l'ennemi et aux héros : dégâts, contre-attaque, fin de manche.
//
// Les actions de l'interface sont des fonctions pures (état -> nouvel état) : « Annuler » reste juste.
import * as G from '../game.js';
import { POWERS, POWER_IDS, drawPowers, powerColor } from '../powers.js';
import * as D from './data.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const CHRONICLE_MAX = 120;
const FX_MAX = 24;

export const isCampaign = (g) => !!g?.campaign;
export const inFight = (g) => !!g?.campaign?.fight && g.phase === 'playing';

/* ------------------------------------------------------------------ */
/* Héros : valeurs dérivées                                            */
/* ------------------------------------------------------------------ */

const talentFx = (h, key) => h.talents.reduce((t, id) => t + (Number(D.TALENTS[id]?.fx?.[key]) || 0), 0);
const hasTalent = (h, id) => h.talents.includes(id);
const hasRelic = (c, id) => c.relics.includes(id);

/** Cœurs maximum d'un héros (niveau, talents, Calice, cicatrices). */
export function maxHearts(c, h) {
  const base = D.CLASSES[h.cls].hearts + (h.level - 1) + (c.solo ? D.SOLO_HEARTS : 0) + talentFx(h, 'hearts') + (hasRelic(c, 'calice') ? 1 : 0) - h.scars;
  return Math.max(1, base);
}

/** Emplacements de dés pipés (niveaux 3 et 5, Mage +1). 3 au plus avec les vrais dés (noir, gris, jaune). */
export function slotsOf(state, h) {
  const n = D.CLASSES[h.cls].slots + D.SLOT_LEVELS.filter((l) => h.level >= l).length;
  return Math.min(n, state.virtual ? state.diceCount : 3);
}

export const shieldCost = (c, h) => Math.max(100, (D.CLASSES[h.cls].fx.shieldCost ?? D.SHIELD_COST) - (hasRelic(c, 'enclume') ? 50 : 0));
export const reviveCost = (c, h) => (hasRelic(c, 'graal') ? 200 : D.CLASSES[h.cls].fx.reviveCost ?? D.REVIVE_COST);
export const maxShield = (h) => (hasTalent(h, 'serment') ? 4 : D.MAX_SHIELD);
export const levelOf = (xp) => {
  let l = 1;
  while (l < D.MAX_LEVEL && xp >= D.LEVELS[l + 1]) l++;
  return l;
};
/** Progression vers le niveau suivant : { level, into, need } (need 0 au niveau max). */
export function xpProgress(h) {
  if (h.level >= D.MAX_LEVEL) return { level: h.level, into: 0, need: 0 };
  const lo = D.LEVELS[h.level];
  const hi = D.LEVELS[h.level + 1];
  return { level: h.level, into: h.xp - lo, need: hi - lo };
}

/** Classes jouables (le Barde demande son sceau). */
export const classesFor = (seals = []) => D.CLASS_IDS.filter((id) => !D.CLASSES[id].seal || seals.includes(D.CLASSES[id].seal));
const relicPool = (c) => D.RELIC_IDS.filter((id) => !c.relics.includes(id) && (!D.RELICS[id].seal || c.seals.includes(D.RELICS[id].seal)));
const actsFor = (c) => D.ACTS.filter((a) => !a.seal || c.seals.includes(a.seal));

function chron(c, text) {
  c.chronicle.push({ a: c.act, s: c.step, text, at: Date.now() });
  if (c.chronicle.length > CHRONICLE_MAX) c.chronicle.splice(0, c.chronicle.length - CHRONICLE_MAX);
}

function fx(c, e) {
  const f = c.fight;
  if (!f) return;
  f.seq = (f.seq ?? 0) + 1;
  f.fx.push({ id: f.seq, ...e });
  if (f.fx.length > FX_MAX) f.fx.splice(0, f.fx.length - FX_MAX);
}

/* ------------------------------------------------------------------ */
/* Nouvelle campagne                                                   */
/* ------------------------------------------------------------------ */

export const COMPANY_NAMES = ['La Compagnie du Dé d’or', 'Les Lames de Brumevieille', 'La Main chaude', 'Les Gueux du Fion', 'L’Ordre du Brelan', 'Les Joueurs de la Lune'];

/**
 * Nouvelle campagne pour 1 à 4 joueurs humains (seul : un héros, les tours s'enchaînent). seals : sceaux brisés sur cet appareil (legacy).
 * @returns {object} état du moteur, phase 'camp', écran 'heroes' (choix des classes)
 */
export function newCampaign({ names, pids = [], guests = [], virtual = true, seals = [], heroic = false, name = null, rng = Math.random }) {
  if (names.length < 1 || names.length > 4) throw new RangeError('La campagne se joue de 1 à 4.');
  // seul : la partie se crée à deux puis garde le seul joueur (chaque tour est une manche)
  const solo = names.length === 1;
  const base = G.newGame({ names: solo ? [names[0], ''] : names, mode: 'classic', virtual, pids, guests, rng });
  if (solo) base.players = base.players.slice(0, 1);
  base.mode = 'powers';
  base.target = 1e9;
  base.phase = 'camp';
  base.players.forEach((p) => (p.powers = []));
  base.campaign = {
    v: 2,
    id: base.id,
    name: name || pick(COMPANY_NAMES, rng),
    createdAt: Date.now(),
    heroic: !!heroic && seals.includes('heroique'),
    solo,
    seals: [...seals],
    broken: [], // sceaux brisés pendant cette campagne
    screen: 'heroes',
    act: 0,
    step: 0,
    path: [], // lieux choisis : { act, step, place }
    node: null,
    heroes: names.map(() => ({ cls: null, level: 1, xp: 0, hearts: 0, shields: 0, down: false, scars: 0, talents: [], gen: 1, fell: false })),
    gold: 20,
    potions: 1,
    relics: [],
    fight: null,
    actor: null,
    queue: [],
    pending: null, // choix en cours (récompense, talent, achat)
    result: null, // 'won' quand le dernier acte est fini
    chronicle: [],
    stats: { fights: 0, bosses: 0, falls: 0, deaths: 0, retreats: 0, dealt: 0 },
  };
  chron(base.campaign, `${base.campaign.name} se forme : ${base.players.map((p) => p.name).join(', ')}.`);
  return base;
}

/** Choix de la classe d'un héros (écran des héros, ou héritier d'un héros mort). */
export function chooseClass(state, i, cls) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !c || !classesFor(c.seals).includes(cls) || !c.heroes[i]) return state;
  if (c.screen !== 'heroes' && !(c.screen === 'heir' && c.actor === i)) return state;
  const s = clone(state);
  const h = s.campaign.heroes[i];
  h.cls = cls;
  h.hearts = maxHearts(s.campaign, h);
  s.last = { type: 'class', player: i, cls };
  return s;
}

/** Tous les héros ont leur classe : la compagnie part (intro du premier acte). */
export function depart(state) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'heroes' || c.heroes.some((h) => !h.cls)) return state;
  const s = clone(state);
  const k = s.campaign;
  k.heroes.forEach((h) => (h.hearts = maxHearts(k, h)));
  k.screen = 'act';
  chron(k, `Les héros : ${s.players.map((p, i) => `${p.name} (${D.CLASSES[k.heroes[i].cls].name})`).join(', ')}.`);
  s.last = { type: 'depart' };
  return s;
}

/** Fin de l'écran d'acte : en route (carte). */
export function toMap(state) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !['act', 'heir'].includes(c?.screen)) return state;
  if (c.screen === 'heir' && c.heroes.some((h) => !h.cls)) return state;
  const s = clone(state);
  s.campaign.screen = 'map';
  s.campaign.actor = null;
  s.last = { type: 'map' };
  return s;
}

/* ------------------------------------------------------------------ */
/* Carte                                                               */
/* ------------------------------------------------------------------ */

export const actOf = (c) => actsFor(c)[c.act] ?? null;
export const actCount = (c) => actsFor(c).length;
/** Lieux proposés à l'étape en cours. */
export const choicesOf = (c) => actOf(c)?.route[c.step] ?? [];

/** Choix d'un lieu sur la carte : combat, élite, boss, taverne, rencontre ou trésor. */
export function choosePlace(state, k, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'map') return state;
  const place = choicesOf(c)[k];
  if (!place) return state;
  const s = clone(state);
  const kc = s.campaign;
  const act = actOf(kc);
  kc.path.push({ act: kc.act, step: kc.step, place });
  s.last = { type: 'place', place };
  if (place === 'fight' || place === 'elite' || place === 'boss') {
    const enemy = place === 'boss' ? act.boss : place === 'elite' ? act.elite : act.fights[(kc.path.filter((p) => p.act === kc.act && p.place === 'fight').length - 1) % act.fights.length];
    return startFight(s, enemy, place, rng);
  }
  if (place === 'event') {
    const seen = kc.path.filter((p) => p.event).map((p) => p.event);
    const pool = D.EVENT_IDS.filter((id) => !seen.includes(id));
    const ev = pick(pool.length ? pool : D.EVENT_IDS, rng);
    kc.path[kc.path.length - 1].event = ev;
    kc.node = { place, event: ev, result: null };
    kc.screen = 'event';
  } else if (place === 'treasure') {
    const pool = relicPool(kc);
    const offers = [];
    while (offers.length < 2 && pool.length) offers.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    kc.node = { place, relics: offers, gold: 25 };
    kc.screen = 'treasure';
  } else if (place === 'tavern') openTavern(s, rng);
  return s;
}

function openTavern(s, rng) {
  const c = s.campaign;
  const owned = s.players.flatMap((p) => (p.powers ?? []).map((x) => x.id));
  c.node = { place: 'tavern', shop: drawPowers(3, [...POWER_IDS.filter((id) => POWERS[id].kind === 'steal'), ...owned], rng), bought: [] };
  c.screen = 'tavern';
}

/** Halte après une défaite contre un boss : une taverne hors de la route, où le barbier offre une cicatrice. */
function openHalt(s, rng) {
  openTavern(s, rng);
  Object.assign(s.campaign.node, { halt: true, rested: true }); // la retraite a déjà rendu tous les cœurs
  s.last = { type: 'halt' };
  return s;
}

/** Étape suivante de la route (après un lieu). */
function nextStep(s) {
  const c = s.campaign;
  c.node = null;
  c.actor = null;
  c.pending = null;
  c.step++;
  c.screen = 'map';
}

/* ------------------------------------------------------------------ */
/* Combat                                                              */
/* ------------------------------------------------------------------ */

/** PV d'un ennemi : nombre de joueurs, acte, mode héroïque. */
export function enemyHp(c, id, players) {
  const e = D.ENEMIES[id];
  const act = actOf(c);
  const hp = e.hp * (players / 2) ** 1.15 * (act?.mult ?? 1) * (c.heroic ? 1.4 : 1);
  return Math.round(hp / 50) * 50;
}

const alive = (c) => c.heroes.map((h, i) => (h.down ? -1 : i)).filter((i) => i >= 0);
const ruleN = (e, type) => e.rules.filter((r) => r.type === type).reduce((t, r) => t + r.n, 0);
export const enemyOf = (f) => D.ENEMIES[f.enemy];

/** Cibles d'une intention, choisies dès qu'elle est annoncée (les joueurs voient qui va prendre le coup). */
function targetsFor(s, intent, rng) {
  const c = s.campaign;
  const up = alive(c);
  if (!up.length || !['hit', 'drain'].includes(intent.k)) return [];
  if (intent.to === 'all') return up;
  if (intent.to === 'strong') return [up.reduce((a, b) => (c.heroes[b].hearts > c.heroes[a].hearts ? b : a))];
  if (intent.to === 'weak') return [up.reduce((a, b) => (c.heroes[b].hearts < c.heroes[a].hearts ? b : a))];
  if (intent.to === 'last') {
    const n = s.players.length;
    for (let k = 1; k <= n; k++) {
      const i = (s.starter - k + n) % n;
      if (up.includes(i)) return [i];
    }
  }
  // au hasard : 2 joueurs, une cible ; 3 joueurs, deux ; 4 joueurs, trois (toutes différentes)
  const pool = up.slice();
  const out = [];
  for (let k = Math.max(1, s.players.length - 1); k > 0 && pool.length; k--) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

/** Annonce la prochaine intention (et ses postures : armure, seuil, sbires). */
function reveal(s, rng) {
  const f = s.campaign.fight;
  const e = enemyOf(f);
  let intent;
  if (f.charged) {
    intent = { ...f.charged, charged: true };
    f.charged = null;
  } else {
    const deck = f.phase === 2 && e.phase2 ? e.phase2.intents : e.intents;
    intent = { ...deck[f.idx % deck.length] };
    f.idx++;
  }
  intent.targets = targetsFor(s, intent, rng);
  f.intent = intent;
  f.stance = { armor: intent.k === 'armor' ? intent.n : 0, min: intent.k === 'min' ? intent.n : 0 };
  if (intent.k === 'guard') {
    f.guard += Math.round(intent.n * (s.players.length / 2));
    fx(s.campaign, { k: 'guard', n: f.guard });
  }
  fx(s.campaign, { k: 'intent', name: intent.name });
}

/** Entrée en combat : PV de l'ennemi, boucliers de départ, première intention. */
function startFight(s, enemy, tier, rng) {
  const c = s.campaign;
  const hp = enemyHp(c, enemy, s.players.length);
  c.fight = {
    enemy,
    tier,
    hp,
    maxHp: hp,
    guard: 0,
    phase: 1,
    idx: 0,
    intent: null,
    stance: { armor: 0, min: 0 },
    charged: null,
    enrage: 0,
    poison: 0,
    round: 1,
    firstBank: true,
    banked500: false,
    inspire: null,
    used: { prayer: [], dodge: [], fer: false },
    pendingAlloc: null,
    dealtBy: s.players.map(() => 0),
    seq: 0,
    fx: [],
  };
  c.screen = 'fight';
  c.node = { place: tier, enemy };
  c.actor = null;
  // héros : tours remis à zéro, boucliers de départ, pouvoirs de nouveau disponibles
  const bless = c.heroes.some((h) => hasTalent(h, 'benediction'));
  c.heroes.forEach((h, i) => {
    h.shields = Math.min(maxShield(h), (hasTalent(h, 'rempart') ? 1 : 0) + (hasRelic(c, 'banniere') ? 1 : 0));
    h.fell = false;
    if (bless && !h.down) h.hearts = Math.min(maxHearts(c, h), h.hearts + 1);
    s.players[i].score = 0;
    s.players[i].powers = (s.players[i].powers ?? []).map((p) => ({ ...p, used: false }));
  });
  s.phase = 'playing';
  s.round = 1;
  s.current = s.starter;
  s.finalRound = null;
  s.winners = null;
  s.log = [];
  s.turn = { points: 0, diceLeft: s.diceCount, selection: [], rolls: 0, hotDice: 0, aside: [], scored: [], used: [] };
  reveal(s, rng);
  s.last = { type: 'fight', enemy, tier };
  chron(c, `${tier === 'boss' ? 'Face au boss' : tier === 'elite' ? 'Une élite' : 'Combat'} : ${D.ENEMIES[enemy].name}.`);
  return skipDown(s, rng);
}

/** Un coup porté à un héros : esquive, boucliers, puis cœurs. Riposte du Chevalier. */
function hurt(s, i, n, from) {
  const c = s.campaign;
  const f = c.fight;
  const h = c.heroes[i];
  if (!h || h.down || n <= 0) return 0;
  if (f && hasTalent(h, 'esquive') && !f.used.dodge.includes(i)) {
    f.used.dodge.push(i);
    fx(c, { k: 'dodge', to: i });
    return 0;
  }
  const blocked = Math.min(h.shields, n);
  h.shields -= blocked;
  let lost = Math.min(h.hearts, n - blocked);
  // seul : une fois par combat, le héros tient debout à 1 ♥ (Dernier souffle)
  if (f && c.solo && lost && lost >= h.hearts && !f.used.breath) {
    f.used.breath = true;
    lost = h.hearts - 1;
    fx(c, { k: 'saved', to: i, why: 'Dernier souffle' });
    chron(c, `${s.players[i].name} refuse de tomber : dernier souffle.`);
  }
  h.hearts -= lost;
  fx(c, { k: 'hurt', to: i, n: lost, blocked, from });
  if (lost && f && hasTalent(h, 'riposte')) damage(s, 150 * lost, { flat: true, why: 'riposte' });
  if (h.hearts <= 0) {
    h.down = true;
    h.fell = true;
    h.shields = 0;
    c.stats.falls++;
    // dernier coup reçu par ce héros (un seul par héros, le plus récent à la fin) : pour le récit de fin de combat
    if (f) {
      f.falls = (f.falls ?? []).filter((x) => x.to !== i);
      f.falls.push({ to: i, n: lost, blocked, from, intent: from === 'intent' ? (f.intent?.name ?? null) : null, round: f.round });
    }
    fx(c, { k: 'down', to: i });
    chron(c, `${s.players[i].name} tombe sous les coups ${f ? D.ofName(D.ENEMIES[f.enemy].name) : 'de l’ennemi'}.`);
  }
  return lost;
}

/** Dégâts à l'ennemi : sbires d'abord. flat : sans armure ni seuil (cris, riposte, poison). */
function damage(s, n, { flat = false, why = 'bank', by = null } = {}) {
  const c = s.campaign;
  const f = c.fight;
  if (!f || f.hp <= 0 || n <= 0) return 0;
  let d = n;
  let absorbed = 0;
  if (f.guard > 0 && !hasRelic(c, 'lanterne')) {
    absorbed = Math.min(f.guard, d);
    f.guard -= absorbed;
    d -= absorbed;
  }
  d = Math.min(f.hp, d);
  f.hp -= d;
  c.stats.dealt += d;
  if (by != null) f.dealtBy[by] = (f.dealtBy[by] ?? 0) + d;
  // le coup qui abat l'ennemi : pour le récit de la victoire
  if (f.hp <= 0) f.blow = { by, n: d, absorbed, why, flat, round: f.round };
  fx(c, { k: 'dmg', n: d, absorbed, why, by, flat });
  const e = enemyOf(f);
  if (f.phase === 1 && e.phase2 && f.hp > 0 && f.hp <= f.maxHp / 2) {
    f.phase = 2;
    fx(c, { k: 'phase', line: e.phase2.line });
    chron(c, e.phase2.line);
  }
  return d;
}

/**
 * Aperçu d'un encaissement : { cost, raw, dmg, notes } — dégâts que fera `pts` points du héros i avec ces
 * boucliers et ce relèvement. Le même calcul sert à l'écran de répartition et au moteur.
 */
export function bankPreview(state, i, pts, alloc = {}) {
  const c = state.campaign;
  const f = c.fight;
  const h = c.heroes[i];
  const shields = (alloc.shields ?? []).reduce((t, x) => t + (x.n || 0), 0);
  const cost = shields * shieldCost(c, h) + (alloc.revive != null ? reviveCost(c, h) : 0);
  const raw = pts - cost;
  const notes = [];
  if (!f || raw <= 0) return { cost, raw: Math.max(0, raw), dmg: 0, notes };
  const e = enemyOf(f);
  const min = Math.max(ruleN(e, 'min'), f.stance.min);
  if (raw < min) {
    notes.push(`sous ${min} : ne blesse pas`);
    return { cost, raw, dmg: 0, notes };
  }
  let d = raw;
  if (f.inspire?.to === i) {
    d += f.inspire.n;
    notes.push(`inspiré +${f.inspire.n}`);
  }
  if (f.firstBank && hasRelic(c, 'cor')) {
    d += 100;
    notes.push('cor +100');
  }
  if (pts >= 1000 && hasTalent(h, 'lumiere')) {
    d += 150;
    notes.push('lumière +150');
  }
  let mult = 1 + talentFx(h, 'dmg') + (hasRelic(c, 'dent') ? 0.1 : 0) + (hasRelic(c, 'couronne') && f.tier === 'boss' ? 0.2 : 0);
  if (pts >= 1000) mult += D.CLASSES[h.cls].fx.bigHit ?? 0;
  if (mult !== 1) notes.push(`×${mult.toFixed(2).replace(/\.?0+$/, '')}`);
  d = Math.round(d * mult);
  if (hasTalent(h, 'assassin') && f.hp <= f.maxHp / 4) {
    d *= 2;
    notes.push('assassin ×2');
  }
  const pierce = (D.CLASSES[h.cls].fx.pierce ?? 0) + talentFx(h, 'pierce');
  const armor = Math.max(0, ruleN(e, 'armor') + f.stance.armor - pierce);
  if (armor) {
    d = Math.max(0, d - armor);
    notes.push(`armure −${armor}`);
  }
  return { cost, raw, dmg: d, notes };
}

/** Répartition valide ? boucliers et relèvement payables, cibles valides. */
function allocOk(state, i, pts, alloc) {
  const c = state.campaign;
  for (const x of alloc.shields ?? []) {
    const t = c.heroes[x.to];
    if (!t || t.down || !(x.n >= 0) || t.shields + x.n > maxShield(t)) return false;
  }
  if (alloc.revive != null && !c.heroes[alloc.revive]?.down) return false;
  return bankPreview(state, i, pts, alloc).cost <= pts;
}

/**
 * Encaisser en campagne : alloc = { shields: [{ to, n }], revive: index|null }. Le reste des points frappe.
 * Le moteur encaisse (G.bank) ; advance() applique la répartition notée ici.
 */
export function campBank(state, alloc = {}) {
  if (!inFight(state) || !G.canBank(state)) return state;
  const pts = G.pendingPoints(state);
  if (!allocOk(state, state.current, pts, alloc)) return state;
  const s = clone(state);
  s.campaign.fight.pendingAlloc = { shields: (alloc.shields ?? []).filter((x) => x.n > 0), revive: alloc.revive ?? null };
  return G.bank(s);
}

/** Applique un encaissement (entrée du journal) : boucliers, relèvement, dégâts, effets des classes. */
function applyBank(s, e) {
  const c = s.campaign;
  const f = c.fight;
  const i = e.p;
  const h = c.heroes[i];
  const alloc = f.pendingAlloc ?? { shields: [], revive: null };
  f.pendingAlloc = null;
  const pv = bankPreview(s, i, e.pts, alloc);
  const healer = !!D.CLASSES[h.cls].fx.shieldHeals;
  for (const x of alloc.shields) {
    const t = c.heroes[x.to];
    t.shields = Math.min(maxShield(t), t.shields + x.n);
    if (healer) t.hearts = Math.min(maxHearts(c, t), t.hearts + x.n);
    fx(c, { k: 'shield', to: x.to, n: x.n, heal: healer ? x.n : 0, by: i });
  }
  if (alloc.revive != null) {
    const t = c.heroes[alloc.revive];
    t.down = false;
    t.hearts = Math.min(maxHearts(c, t), hasTalent(h, 'miracle') ? 3 : D.REVIVE_HEARTS);
    fx(c, { k: 'revive', to: alloc.revive, by: i });
    chron(c, `${s.players[i].name} relève ${s.players[alloc.revive].name}.`);
  }
  if (f.inspire?.to === i) f.inspire = null;
  if (pv.dmg > 0) damage(s, pv.dmg, { by: i });
  else if (pv.raw > 0) fx(c, { k: 'dmg', n: 0, blocked: true, by: i, why: 'bank' });
  f.firstBank = false;
  if (e.pts >= 500) f.banked500 = true;
  // effets après coup
  const poison = talentFx(h, 'poison');
  if (poison && pv.raw > 0) f.poison += poison;
  const inspire = (D.CLASSES[h.cls].fx.inspire ?? 0) + talentFx(h, 'inspire');
  if (inspire) {
    const n = s.players.length;
    for (let k = 1; k < n; k++) {
      const j = (i + k) % n;
      if (!c.heroes[j].down) {
        f.inspire = { to: j, n: inspire };
        break;
      }
    }
  }
  if (e.pts >= 1000 && hasTalent(h, 'refrain')) c.heroes.forEach((t) => !t.down && (t.shields = Math.min(maxShield(t), t.shields + 1)));
}

/** « Rien ne marque » : l'ennemi contre-attaque (1 cœur), sauf Prière ou Fer à cheval. */
function applyFarkle(s, e) {
  const c = s.campaign;
  const f = c.fight;
  const h = c.heroes[e.p];
  if (!h || h.down) return;
  if (hasTalent(h, 'priere') && !f.used.prayer.includes(e.p)) {
    f.used.prayer.push(e.p);
    fx(c, { k: 'saved', to: e.p, why: 'Prière' });
    return;
  }
  if (hasRelic(c, 'fer') && !f.used.fer) {
    f.used.fer = true;
    fx(c, { k: 'saved', to: e.p, why: 'Fer à cheval' });
    return;
  }
  hurt(s, e.p, 1, 'counter');
}

/** Fin de manche : poison, l'intention tombe, régénération, bouclier de mana, nouvelle intention. */
function endRound(s, rng) {
  const c = s.campaign;
  const f = c.fight;
  const e = enemyOf(f);
  if (f.poison) damage(s, f.poison, { flat: true, why: 'poison' });
  const it = f.intent;
  if (f.hp > 0 && it) {
    const extra = f.enrage + (actOf(c)?.dmg ?? 0);
    const targets = (it.targets ?? []).map((t) => (c.heroes[t]?.down ? null : t));
    // une cible tombée entre-temps : le coup va sur un autre héros debout
    const live = alive(c);
    const fixed = it.to === 'all' ? live : targets.map((t) => (t == null ? (live.length ? pick(live, rng) : null) : t)).filter((t) => t != null);
    if (it.k === 'hit') fixed.forEach((t) => hurt(s, t, it.n + extra, 'intent'));
    else if (it.k === 'drain') {
      fixed.forEach((t) => hurt(s, t, it.n + extra, 'intent'));
      heal(s, it.heal);
    } else if (it.k === 'heal') heal(s, it.n);
    else if (it.k === 'break') {
      c.heroes.forEach((h) => (h.shields = 0));
      fx(c, { k: 'break' });
    } else if (it.k === 'enrage') {
      f.enrage++;
      fx(c, { k: 'enrage', n: f.enrage });
    } else if (it.k === 'gold') {
      if (!f.banked500) {
        const n = Math.min(c.gold, it.n);
        c.gold -= n;
        fx(c, { k: 'gold', n: -n });
      } else fx(c, { k: 'foiled', name: it.name });
    } else if (it.k === 'charge') f.charged = it.then;
  }
  const regen = ruleN(e, 'regen');
  if (regen && f.hp > 0) heal(s, regen);
  f.round = s.round;
  f.firstBank = true;
  f.banked500 = false;
  c.heroes.forEach((h) => {
    if (!h.down && hasTalent(h, 'mana') && f.round % 2 === 1) h.shields = Math.min(maxShield(h), h.shields + 1);
  });
  if (f.hp > 0 && alive(c).length) reveal(s, rng);
}

function heal(s, n) {
  const f = s.campaign.fight;
  const h = Math.min(n, f.maxHp - f.hp);
  if (h > 0) {
    f.hp += h;
    fx(s.campaign, { k: 'heal', n: h });
  }
}

/** Héros à terre : leur tour passe tout seul (la manche peut finir, et l'ennemi frapper). */
function skipDown(s, rng) {
  for (let guard = 0; guard < 12 && s.phase === 'playing' && s.campaign.fight; guard++) {
    if (s.round > s.campaign.fight.round) {
      endRound(s, rng);
      if (checkEnd(s, rng)) return s;
      continue;
    }
    if (s.campaign.heroes[s.current]?.down) {
      Object.assign(s, G.passTurn(s));
      continue;
    }
    break;
  }
  return s;
}

/** Victoire (PV à 0) ou défaite (tous à terre) : on sort du combat. */
function checkEnd(s, rng) {
  const c = s.campaign;
  const f = c.fight;
  if (!f) return false;
  if (f.hp <= 0) {
    winFight(s, rng);
    return true;
  }
  if (!alive(c).length) {
    loseFight(s, rng);
    return true;
  }
  return false;
}

/**
 * Après chaque coup (core.act) : journal du tour (encaissements, « rien ne marque »), cri oublié, fin de manche,
 * héros à terre, fin du combat. prev : l'état d'avant le coup.
 */
export function advance(state, prev = null, rng = Math.random) {
  if (!inFight(state)) return state;
  const s = clone(state);
  const c = s.campaign;
  const before = prev?.campaign?.fight && prev.campaign.fight.enemy === c.fight.enemy ? prev.log?.length ?? 0 : 0;
  for (const e of s.log.slice(before)) {
    if (e.t === 'bank') applyBank(s, e);
    else if (e.t === 'farkle') applyFarkle(s, e);
    if (checkEnd(s, rng)) return s;
  }
  // Cri de guerre oublié (dés de l'app) : le lanceur a touché aux dés sans crier, l'ennemi le crie à sa place
  if (prev && prev.phase === 'playing' && prev.virtual && prev.campaign?.fight && (G.canTdb(prev) || G.canFion(prev))) {
    const t = s.last?.type;
    const touched = (g) => JSON.stringify([g.current, g.turn.rolls, g.turn.selection, g.turn.roll, g.turn.points]);
    // une seule fois par lancer : prendre puis reposer un dé ne coûte pas un cœur de plus
    const once = `${prev.round}:${prev.current}:${prev.turn.rolls}:${prev.turn.hotDice ?? 0}`;
    if (t !== 'tdb' && t !== 'fion' && !s.last?.cry && touched(prev) !== touched(state) && c.fight.missed !== once) {
      c.fight.missed = once;
      fx(c, { k: 'missed', to: prev.current, rule: G.canTdb(prev) ? 'tdb' : 'fion' });
      hurt(s, prev.current, 1, 'missed');
      if (checkEnd(s, rng)) return s;
    }
  }
  if (c.fight && s.phase === 'playing') skipDown(s, rng);
  return s;
}

/**
 * Cri de guerre (Trou de bite, Fion) : celui qui le dit en premier, `by`. Le lanceur en profite toujours
 * (rejouer, ou brelan et main chaude) et l'ennemi prend 250 ; un équipier qui crie gagne 1 bouclier.
 */
export function cry(state, rule, by, face) {
  if (!inFight(state) || !Number.isInteger(by) || !state.players[by]) return state;
  const roller = state.current;
  let s;
  if (rule === 'tdb' && G.canTdb(state)) s = G.tdb(state, roller);
  else if (rule === 'fion' && G.canFion(state)) s = G.fion(state, roller, face);
  else return state;
  if (s === state) return state;
  const c = s.campaign;
  const helper = by !== roller && !c.heroes[by].down;
  if (helper) c.heroes[by].shields = Math.min(maxShield(c.heroes[by]), c.heroes[by].shields + 1);
  fx(c, { k: 'cry', rule, by, roller, helper });
  damage(s, 250, { flat: true, why: 'cry', by });
  s.last = { ...s.last, type: s.last?.type ?? rule, cry: true, by };
  if (checkEnd(s, Math.random)) return s;
  return s;
}

/** Potion : +2 ♥ à un héros debout (à tout moment). */
export function usePotion(state, i) {
  const c = state.campaign;
  const h = c?.heroes[i];
  if (!c || c.potions <= 0 || !h || h.down || h.hearts >= maxHearts(c, h)) return state;
  const s = clone(state);
  const k = s.campaign;
  k.potions--;
  const t = k.heroes[i];
  const n = Math.min(D.POTION_HEAL, maxHearts(k, t) - t.hearts);
  t.hearts += n;
  fx(k, { k: 'potion', to: i, n });
  s.last = { type: 'potion', player: i };
  return s;
}

/* ------------------------------------------------------------------ */
/* Fin de combat                                                       */
/* ------------------------------------------------------------------ */

const goldMult = (c) => 1 + c.heroes.reduce((t, h) => t + talentFx(h, 'gold'), 0) + (hasRelic(c, 'bourse') ? 0.25 : 0) + (c.heroic ? 0.5 : 0);
const xpMult = (c) => 1 + c.heroes.reduce((t, h) => t + talentFx(h, 'xp'), 0) + (c.heroic ? 0.5 : 0);

function winFight(s, rng) {
  const c = s.campaign;
  const f = c.fight;
  const tier = f.tier;
  const sp = D.SPOILS[tier];
  const xp = Math.round(sp.xp * xpMult(c));
  const gold = Math.round(sp.gold * goldMult(c));
  c.gold += gold;
  c.stats.fights++;
  if (tier === 'boss') c.stats.bosses++;
  const before = c.heroes.map((h) => ({ level: h.level, xp: h.xp, hearts: h.hearts }));
  // soins d'après combat, cicatrices de ceux qui sont tombés
  const rest = 1 + (hasRelic(c, 'sablier') ? 1 : 0);
  c.heroes.forEach((h) => {
    if (h.fell) h.scars++;
    if (h.down) {
      h.down = false;
      h.hearts = 1;
    } else h.hearts = Math.min(maxHearts(c, h), h.hearts + rest);
    h.shields = 0;
    h.xp += xp;
  });
  const deaths = bury(s);
  const queue = levelUps(s, deaths, rng);
  if (sp.dice) c.heroes.forEach((_, i) => !deaths.includes(i) && queue.push({ k: 'dice', hero: i }));
  if (sp.relic) {
    const pool = relicPool(c);
    const offers = [];
    while (offers.length < 3 && pool.length) offers.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    if (offers.length) queue.push({ k: 'relic', offers });
  }
  queue.unshift(...heirs(s, deaths));
  const e = D.ENEMIES[f.enemy];
  const broken = tier === 'boss' ? (D.SEAL_OF_BOSS[f.enemy] ?? []).filter((x) => !c.broken.includes(x)) : [];
  c.broken.push(...broken);
  // blow : le coup qui l'a abattu ({ by, n, absorbed, why, flat, round }) ; fall : le dernier coup reçu par chaque
  // héros tombé pendant le combat ({ to, n, blocked, from, intent, round }), dans l'ordre où ils sont tombés
  c.spoils = { enemy: f.enemy, tier, xp, gold, before, seals: broken, rounds: s.round, dealtBy: f.dealtBy, deaths, blow: f.blow ?? null, fall: f.falls ?? [] };
  chron(c, `${e.name} ${D.verb(e, 'est')} ${D.agree(e, 'vaincu')} en ${s.round} manche${s.round > 1 ? 's' : ''}. +${xp} XP, +${gold} or.`);
  broken.forEach((id) => chron(c, `Un sceau se brise : ${D.SEALS[id].name}.`));
  c.fight = null;
  c.queue = queue;
  c.after = tier === 'boss' ? 'act' : 'step';
  c.screen = 'victory';
  c.actor = null;
  s.phase = 'camp';
  s.turn = { points: 0, diceLeft: s.diceCount, selection: [], rolls: 0, hotDice: 0, aside: [], scored: [], used: [] };
  s.last = { type: 'victory', enemy: f.enemy, tier };
}

/** Niveaux gagnés (sauf les morts du combat) : un choix de talent par niveau, tiré au moment de l'écran. */
function levelUps(s, deaths, rng) {
  const c = s.campaign;
  const queue = [];
  c.heroes.forEach((h, i) => {
    if (deaths.includes(i)) return;
    let left = D.CLASSES[h.cls].talents.length - h.talents.length;
    while (levelOf(h.xp) > h.level) {
      h.level++;
      h.hearts = Math.min(maxHearts(c, h), h.hearts + 1);
      if (left-- > 0) queue.push({ k: 'talent', hero: i, opts: talentOffers(h, rng), level: h.level }); // opts : lu tel quel par les anciennes versions à la même table
    }
  });
  return queue;
}

/** Héritiers à choisir (tous d'abord : un héros sans classe n'a pas d'autre écran), puis les talents de leurs niveaux. */
const heirs = (s, deaths) => [
  ...deaths.map((i) => ({ k: 'heir', hero: i })),
  ...deaths.flatMap((i) => Array.from({ length: s.campaign.heroes[i].level - 1 }, (_, l) => ({ k: 'talent', hero: i, level: l + 2, heir: true }))),
];

/** Deux talents au hasard parmi ceux que le héros n'a pas. */
function talentOffers(h, rng) {
  const opts = D.CLASSES[h.cls].talents.filter((t) => !h.talents.includes(t));
  const two = [];
  while (two.length < 2 && opts.length) two.push(opts.splice(Math.floor(rng() * opts.length), 1)[0]);
  return two;
}

/** Héros à 3 cicatrices : ils meurent ; un héritier, un niveau plus bas, reprendra leurs dés pipés. */
function bury(s) {
  const c = s.campaign;
  const out = [];
  c.heroes.forEach((h, i) => {
    if (h.scars < D.SCARS_TO_DIE) return;
    out.push(i);
    c.stats.deaths++;
    chron(c, `${s.players[i].name}, ${D.CLASSES[h.cls].name.toLowerCase()} de niveau ${h.level}, meurt de ses blessures. Ses dés pipés passent à son héritier.`);
    const level = Math.max(1, h.level - 1);
    c.heroes[i] = { cls: null, level, xp: D.LEVELS[level], hearts: 0, shields: 0, down: false, scars: 0, talents: [], gen: (h.gen ?? 1) + 1, fell: false, heirOf: D.CLASSES[h.cls].name };
  });
  return out;
}

function loseFight(s, rng) {
  const c = s.campaign;
  const f = c.fight;
  c.stats.retreats++;
  const lost = Math.floor(c.gold / 2);
  c.gold -= lost;
  c.heroes.forEach((h) => {
    h.scars++;
    h.down = false;
    h.shields = 0;
  });
  chron(c, `Défaite face ${D.toName(D.ENEMIES[f.enemy].name)}. La compagnie bat en retraite (−${lost} or, une cicatrice chacun).`);
  // battus par un boss : ce qu'on en a appris, puis une halte avant d'y retourner
  const halt = f.tier === 'boss';
  const before = c.heroes.map((h) => ({ level: h.level, xp: h.xp, hearts: h.hearts }));
  if (halt) c.heroes.forEach((h) => (h.xp += D.HALT.xp));
  const deaths = bury(s);
  const ups = levelUps(s, deaths, rng);
  c.heroes.forEach((h) => h.cls && (h.hearts = maxHearts(c, h)));
  // retour sur la carte : le même lieu est à refaire
  c.path.pop();
  // fall : le dernier coup reçu par chaque héros, dans l'ordre où ils sont tombés (le dernier a fini le combat)
  c.spoils = { enemy: f.enemy, tier: f.tier, lost, xp: halt ? D.HALT.xp : 0, before, deaths, rounds: s.round, fall: f.falls ?? [] };
  c.fight = null;
  c.queue = [...heirs(s, deaths), ...ups];
  c.after = halt ? 'halt' : 'map';
  c.screen = 'defeat';
  c.actor = null;
  s.phase = 'camp';
  s.turn = { points: 0, diceLeft: s.diceCount, selection: [], rolls: 0, hotDice: 0, aside: [], scored: [], used: [] };
  s.last = { type: 'defeat', enemy: f.enemy };
}

/** Écran suivant après la victoire, la défaite ou un choix : talents, dés pipés, relique, héritiers, carte. */
export function proceed(state, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !['victory', 'defeat', 'heir'].includes(c?.screen)) return state;
  if (c.screen === 'heir' && c.heroes[c.actor] && !c.heroes[c.actor].cls) return state;
  const s = clone(state);
  return nextQueued(s, rng);
}

function nextQueued(s, rng) {
  const c = s.campaign;
  const q = c.queue.shift();
  c.pending = null;
  if (!q) {
    c.actor = null;
    const after = c.after ?? 'step';
    c.after = null;
    if (after === 'act') return endAct(s);
    if (after === 'halt') return openHalt(s, rng);
    if (after === 'map') {
      c.node = null;
      c.screen = 'map';
      return s;
    }
    nextStep(s);
    return s;
  }
  c.actor = q.hero ?? null;
  if (q.k === 'talent') {
    // tirés à la victoire ; retirés si l'un d'eux a été appris depuis (deux niveaux d'un coup), ou pour un héritier
    const h = c.heroes[q.hero];
    const opts = q.opts?.length && !q.opts.some((t) => h.talents.includes(t)) ? q.opts : talentOffers(h, rng);
    if (!opts.length) return nextQueued(s, rng);
    c.pending = { k: 'talent', opts, level: q.level, ...(q.heir ? { heir: true } : {}) };
    c.screen = 'talent';
  } else if (q.k === 'dice') {
    const owned = s.players[q.hero].powers.map((p) => p.id);
    c.pending = { k: 'dice', offers: drawPowers(3, [...POWER_IDS.filter((id) => POWERS[id].kind === 'steal'), ...owned], rng), pick: null, drop: null };
    c.screen = 'dice';
  } else if (q.k === 'relic') {
    c.pending = { k: 'relic', offers: q.offers };
    c.screen = 'relic';
  } else if (q.k === 'heir') {
    c.pending = { k: 'heir' };
    c.screen = 'heir';
  }
  s.last = { type: 'queue', k: q.k, player: q.hero ?? null };
  return s;
}

/** Fin d'acte : acte suivant, ou fin de la campagne. */
function endAct(s) {
  const c = s.campaign;
  const name = actOf(c).name;
  chron(c, `${name} est libérée.`);
  // les sceaux brisés ouvrent tout de suite ce qu'ils débloquent (classe, reliques, acte secret)
  c.seals = [...new Set([...c.seals, ...c.broken])];
  if (c.act + 1 >= actCount(c)) {
    c.result = 'won';
    c.screen = 'end';
    chron(c, `${c.name} entre dans la légende.`);
    s.last = { type: 'campaign-won' };
    return s;
  }
  c.act++;
  c.step = 0;
  c.node = null;
  c.screen = 'act';
  // entre deux actes : toute l'équipe est soignée
  c.heroes.forEach((h) => (h.hearts = maxHearts(c, h)));
  s.last = { type: 'act', act: c.act };
  return s;
}

/* ------------------------------------------------------------------ */
/* Choix : talent, dé pipé, relique, héritier                          */
/* ------------------------------------------------------------------ */

export function chooseTalent(state, id, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'talent' || !c.pending?.opts.includes(id)) return state;
  const s = clone(state);
  const h = s.campaign.heroes[s.campaign.actor];
  h.talents.push(id);
  if (D.TALENTS[id].fx.hearts) h.hearts = Math.min(maxHearts(s.campaign, h), h.hearts + D.TALENTS[id].fx.hearts);
  const who = s.players[s.campaign.actor].name;
  chron(s.campaign, c.pending.heir ? `L’héritier de ${who} a appris ${D.TALENTS[id].name}.` : `${who} atteint le niveau ${c.pending.level ?? h.level} : ${D.TALENTS[id].name}.`);
  return nextQueued(s, rng);
}

/** Dé imposé : avec les vrais dés, un pouvoir va sur le dé de sa matière (noir, gris, jaune). */
export const slotFor = (state, id) => (state.virtual ? null : powerColor(id) ?? null);

/**
 * Où un dé pipé peut aller pour le héros i : { dice: [c…] }. Emplacements pleins : seulement à la place d'un
 * dé pipé (vrais dés : sur sa couleur, et si elle est libre, il faut en abandonner un autre).
 */
export function placesFor(state, i, id) {
  const p = state.players[i];
  const h = state.campaign.heroes[i];
  const owned = new Set((p.powers ?? []).map((x) => x.c));
  const full = owned.size >= slotsOf(state, h);
  const forced = slotFor(state, id);
  if (forced != null) return { dice: [forced], needDrop: full && !owned.has(forced) };
  const all = Array.from({ length: state.diceCount }, (_, c) => c);
  return { dice: full ? all.filter((c) => owned.has(c)) : all, needDrop: false };
}

/** Pose d'un dé pipé sur le dé c du héros (drop : dé pipé abandonné si les emplacements sont pleins). */
function place(s, i, id, c, drop = null) {
  const p = s.players[i];
  const where = placesFor(s, i, id);
  if (!where.dice.includes(c)) return false;
  if (where.needDrop && !(p.powers ?? []).some((x) => x.c === drop)) return false;
  const old = p.powers.find((x) => x.c === c)?.id ?? null;
  p.powers = [...p.powers.filter((x) => x.c !== c && x.c !== (where.needDrop ? drop : -1)), { id, c, used: false }].sort((a, b) => a.c - b.c);
  chron(s.campaign, `${p.name} prend ${POWERS[id].name}${old ? ` (à la place de ${POWERS[old].name})` : ''}.`);
  s.last = { type: 'dice', player: i, id, c, replaced: old };
  return true;
}

export function dicePick(state, id) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !c?.pending || !['dice', 'buy'].includes(c.pending.k)) return state;
  if (c.pending.k === 'dice' && !c.pending.offers.includes(id)) return state;
  const s = clone(state);
  s.campaign.pending.pick = s.campaign.pending.pick === id ? null : id;
  s.campaign.pending.drop = null;
  s.last = null;
  return s;
}

export function diceDrop(state, c) {
  const k = state.campaign;
  if (state.phase !== 'camp' || !k?.pending?.pick) return state;
  const s = clone(state);
  s.campaign.pending.drop = s.campaign.pending.drop === c ? null : c;
  s.last = null;
  return s;
}

export function dicePlace(state, c, rng = Math.random) {
  const k = state.campaign;
  if (state.phase !== 'camp' || !k?.pending?.pick || !Number.isInteger(c)) return state;
  const s = clone(state);
  const kc = s.campaign;
  if (!place(s, kc.actor, kc.pending.pick, c, kc.pending.drop)) return state;
  if (kc.pending.k === 'buy') {
    kc.gold -= kc.pending.price;
    kc.node.bought.push(kc.pending.pick);
    kc.pending = null;
    kc.actor = null;
    kc.screen = 'tavern';
    return s;
  }
  return nextQueued(s, rng);
}

export function diceSkip(state, rng = Math.random) {
  const k = state.campaign;
  if (state.phase !== 'camp' || !k?.pending || !['dice', 'buy'].includes(k.pending.k)) return state;
  const s = clone(state);
  const kc = s.campaign;
  if (kc.pending.k === 'buy') {
    kc.pending = null;
    kc.actor = null;
    kc.screen = 'tavern';
    s.last = null;
    return s;
  }
  s.last = { type: 'dice', player: kc.actor, id: null };
  return nextQueued(s, rng);
}

export function chooseRelic(state, id, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !c || (c.screen === 'relic' && !c.pending)) return state;
  const offers = c.screen === 'relic' ? c.pending.offers : c.screen === 'treasure' ? c.node.relics : [];
  if (!offers.includes(id)) return state;
  const s = clone(state);
  const kc = s.campaign;
  kc.relics.push(id);
  if (id === 'calice') kc.heroes.forEach((h) => !h.down && (h.hearts += 1));
  chron(kc, `La compagnie trouve une relique : ${D.RELICS[id].name}.`);
  s.last = { type: 'relic', id };
  if (kc.screen === 'treasure') {
    nextStep(s);
    return s;
  }
  return nextQueued(s, rng);
}

/* ------------------------------------------------------------------ */
/* Trésor, taverne, rencontres                                         */
/* ------------------------------------------------------------------ */

export function treasureGold(state) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'treasure') return state;
  const s = clone(state);
  s.campaign.gold += s.campaign.node.gold;
  chron(s.campaign, `La compagnie empoche ${s.campaign.node.gold} pièces d’or.`);
  s.last = { type: 'gold', n: s.campaign.node.gold };
  nextStep(s);
  return s;
}

export const isTavern = (state) => state.phase === 'camp' && state.campaign?.screen === 'tavern';
export const dicePrice = (id) => D.PRICES.dice[POWERS[id].rarity];

/** Taverne : repos (toute l'équipe soignée). */
export function tavernRest(state) {
  const c = state.campaign;
  if (!isTavern(state) || c.gold < D.PRICES.rest || c.node.rested) return state;
  const s = clone(state);
  const k = s.campaign;
  k.gold -= D.PRICES.rest;
  k.node.rested = true;
  k.heroes.forEach((h) => (h.hearts = maxHearts(k, h)));
  s.last = { type: 'rest' };
  return s;
}

export function tavernPotion(state) {
  const c = state.campaign;
  if (!isTavern(state) || c.gold < D.PRICES.potion) return state;
  const s = clone(state);
  s.campaign.gold -= D.PRICES.potion;
  s.campaign.potions++;
  s.last = { type: 'buy-potion' };
  return s;
}

/** Prix du barbier : la première cicatrice d'une halte est offerte. */
export const scarPrice = (state) => (D.HALT.scar && state.campaign.node?.halt && !state.campaign.node.sewn ? 0 : D.PRICES.scar);

/** Taverne : un barbier-chirurgien efface une cicatrice. */
export function tavernScar(state, i) {
  const c = state.campaign;
  if (!isTavern(state) || c.gold < scarPrice(state) || !(c.heroes[i]?.scars > 0)) return state;
  const s = clone(state);
  const h = s.campaign.heroes[i];
  s.campaign.gold -= scarPrice(state);
  if (s.campaign.node.halt) s.campaign.node.sewn = true;
  h.scars--;
  h.hearts = Math.min(maxHearts(s.campaign, h), h.hearts + 1);
  chron(s.campaign, `Le barbier recoud ${s.players[i].name} : une cicatrice de moins.`);
  s.last = { type: 'scar', player: i };
  return s;
}

/** Taverne : acheter un dé pipé pour le héros i (puis choisir son dé). */
export function tavernBuy(state, id, i) {
  const c = state.campaign;
  if (!isTavern(state) || !c.node.shop.includes(id) || c.node.bought.includes(id) || c.gold < dicePrice(id) || !c.heroes[i]) return state;
  if (state.players[i].powers.some((p) => p.id === id)) return state;
  const s = clone(state);
  const k = s.campaign;
  k.actor = i;
  k.pending = { k: 'buy', pick: id, price: dicePrice(id), drop: null };
  k.screen = 'dice';
  s.last = null;
  return s;
}

export function leave(state) {
  const c = state.campaign;
  if (state.phase !== 'camp' || !['tavern', 'event'].includes(c?.screen)) return state;
  if (c.screen === 'event' && !c.node.result) return state;
  const s = clone(state);
  // la halte n'est pas une étape : on retourne devant le même boss
  if (s.campaign.node?.halt) {
    s.campaign.node = null;
    s.campaign.screen = 'map';
  } else nextStep(s);
  s.last = { type: 'leave' };
  return s;
}

/** Applique les effets d'une rencontre. */
function applyFx(s, f, rng) {
  const c = s.campaign;
  const out = [];
  if (f.gold) {
    c.gold = Math.max(0, c.gold + f.gold);
    out.push(f.gold > 0 ? `+${f.gold} or` : `${f.gold} or`);
  }
  if (f.heal) {
    c.heroes.forEach((h) => (h.hearts = Math.min(maxHearts(c, h), h.hearts + f.heal)));
    out.push(`+${f.heal} ♥ chacun`);
  }
  if (f.hurt) {
    const up = c.heroes.map((h, i) => i);
    const i = up.reduce((a, b) => (c.heroes[b].hearts > c.heroes[a].hearts ? b : a));
    const h = c.heroes[i];
    h.hearts = Math.max(1, h.hearts - f.hurt);
    out.push(`${s.players[i].name} −${f.hurt} ♥`);
  }
  if (f.xp) {
    const queue = [];
    c.heroes.forEach((h, i) => {
      h.xp += f.xp;
      while (levelOf(h.xp) > h.level) {
        h.level++;
        h.hearts = Math.min(maxHearts(c, h), h.hearts + 1);
        const opts = D.CLASSES[h.cls].talents.filter((t) => !h.talents.includes(t));
        const two = [];
        while (two.length < 2 && opts.length) two.push(opts.splice(Math.floor(rng() * opts.length), 1)[0]);
        if (two.length) queue.push({ k: 'talent', hero: i, opts: two, level: h.level });
      }
    });
    c.queue.push(...queue);
    out.push(`+${f.xp} XP`);
  }
  if (f.potion) {
    c.potions += f.potion;
    out.push(`+${f.potion} potion`);
  }
  if (f.relic) {
    const pool = relicPool(c);
    if (pool.length) {
      const id = pick(pool, rng);
      c.relics.push(id);
      if (id === 'calice') c.heroes.forEach((h) => !h.down && (h.hearts += 1));
      out.push(`relique : ${D.RELICS[id].name}`);
    } else {
      c.gold += 25;
      out.push('+25 or');
    }
  }
  if (f.dice) {
    // un dé pipé : pour le héros qui en a le moins
    const i = s.players.reduce((a, p, j) => ((p.powers?.length ?? 0) < (s.players[a].powers?.length ?? 0) ? j : a), 0);
    c.queue.push({ k: 'dice', hero: i });
    out.push(`un dé pipé pour ${s.players[i].name}`);
  }
  return out;
}

/**
 * Rencontre : choix k. face : le dé lancé (vrais dés) pour un choix au hasard ; dés de l'app : tiré ici.
 */
export function eventChoose(state, k, face = null, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'event' || c.node.result) return state;
  const ev = D.EVENTS[c.node.event];
  const ch = ev.choices[k];
  if (!ch || (ch.need?.gold && c.gold < ch.need.gold)) return state;
  const s = clone(state);
  const kc = s.campaign;
  let f = ch.fx ?? {};
  let roll = null;
  if (ch.roll) {
    roll = Number.isInteger(face) && face >= 1 && face <= 6 ? face : 1 + Math.floor(rng() * 6);
    f = roll <= 2 ? ch.roll.lo : roll <= 4 ? ch.roll.mid : ch.roll.hi;
  }
  const out = applyFx(s, f, rng);
  kc.node.result = { k, roll, out, text: ch.after || (roll ? (roll <= 2 ? 'Le sort vous est contraire.' : roll <= 4 ? 'Ni chaud ni froid.' : 'La chance sourit aux audacieux !') : '') };
  chron(kc, `${ev.name} : ${ch.label.toLowerCase()}${roll ? ` (dé : ${roll})` : ''}${out.length ? `, ${out.join(', ')}` : ''}.`);
  s.last = { type: 'event', roll };
  return s;
}

/** Fin de rencontre : talents ou dé pipé gagnés d'abord, puis la route. */
export function eventDone(state, rng = Math.random) {
  const c = state.campaign;
  if (state.phase !== 'camp' || c?.screen !== 'event' || !c.node.result) return state;
  const s = clone(state);
  if (s.campaign.queue.length) {
    s.campaign.after = 'step';
    return nextQueued(s, rng);
  }
  nextStep(s);
  return s;
}

/** Héritier d'un héros mort : sa classe (puis on continue). */
export const heirClass = (state, cls) => chooseClass(state, state.campaign?.actor, cls);

/** Résumé pour la liste des campagnes sauvegardées. */
export function summary(state) {
  const c = state.campaign;
  const act = actOf(c);
  return {
    id: c.id,
    name: c.name,
    names: state.players.map((p) => p.name),
    act: c.act + 1,
    acts: actCount(c),
    actName: act?.name ?? '',
    step: c.step,
    levels: c.heroes.map((h) => h.level),
    result: c.result,
    gold: c.gold,
  };
}
