// Validation d'un état de partie venu d'ailleurs (table, serveur, sauvegarde) : module pur, utilisé par l'app et par
// le Worker (copié en worker/valid.js, avec ./powers.js et ./campaign/data.js).
//  - isPlayable(game)     : l'état peut être affiché et joué sans planter (Classique, Pouvoirs, Campagne) ;
//  - isCampSummary(sum)   : résumé d'une campagne gardée (js/campaign/engine.js : summary).
//
// Deux règles : les champs que le moteur et les écrans lisent ont leur vrai type et des bornes larges ; aucune chaîne
// ne contient « < », « > » ou « " », sauf les noms saisis par les joueurs (et leurs reprises dans la chronique), que
// l'affichage échappe. Les champs inconnus passent (versions suivantes) s'ils respectent la règle des chaînes. Les
// champs apparus au fil des versions (mode, id, log, scored, used…) peuvent manquer.
import { POWERS } from './powers.js';
import { CLASSES, TALENTS, RELICS, ENEMIES, EVENTS, SEALS, ACTS, PLACES, MAX_LEVEL } from './campaign/data.js';

const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const nil = (x) => x === undefined || x === null;
const num = (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e13;
const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const opt = (x, test) => nil(x) || test(x);
const list = (a, max, test) => Array.isArray(a) && a.length <= max && a.every(test);
const str = (s, max) => typeof s === 'string' && s.length <= max;

/* ---------- Règle des chaînes ---------- */

const UNSAFE = /[<>"]/;
const MAX_NODES = 60_000; // valeurs d'un état (256 Ko au plus à une table)
const MAX_DEPTH = 12;
const MAX_STR = 2000;

/** Les caractères interdits de ce texte viennent-ils tous de noms de joueurs qui y sont cités ? */
function onlyFromNames(text, names) {
  const ok = new Uint8Array(text.length);
  for (const n of names) for (let i = text.indexOf(n); i >= 0; i = text.indexOf(n, i + 1)) ok.fill(1, i, i + n.length);
  for (let i = 0; i < text.length; i++) if (!ok[i] && UNSAFE.test(text[i])) return false;
  return true;
}

/**
 * Parcourt tout l'état : nombres finis, profondeur et taille bornées, chaînes et clés sans HTML. `skip` : objets dont
 * le champ `name` est un nom saisi ; `cites` : objets dont les textes peuvent citer des noms de joueurs.
 */
function clean(root, skip, cites, names) {
  let left = MAX_NODES;
  const walk = (x, depth, cited) => {
    if (--left < 0 || depth > MAX_DEPTH) return false;
    if (typeof x === 'string') return x.length <= MAX_STR && (!UNSAFE.test(x) || (cited && onlyFromNames(x, names)));
    if (typeof x === 'number') return Number.isFinite(x);
    if (x === undefined || x === null || typeof x === 'boolean') return true;
    if (typeof x !== 'object') return false;
    const c = cited || cites.has(x);
    if (Array.isArray(x)) return x.every((v) => walk(v, depth + 1, c));
    for (const [k, v] of Object.entries(x)) {
      if (k.length > 64 || UNSAFE.test(k)) return false;
      if (k === 'name' && skip.has(x)) continue;
      if (!walk(v, depth + 1, c)) return false;
    }
    return true;
  };
  return walk(root, 0, false);
}

/* ---------- Partie ---------- */

const PHASES = ['draft', 'playing', 'over', 'camp'];
const face = (v) => int(v, 1, 6);

function okPlayer(p) {
  return (
    isObj(p) &&
    str(p.name, 40) &&
    ['score', 'turns', 'farkles', 'bestTurn'].every((k) => num(p[k])) &&
    opt(p.bot, (b) => typeof b === 'string' && /^[\p{L}-]{1,16}$/u.test(b)) &&
    opt(p.pid, (x) => str(x, 64)) &&
    opt(p.head, (h) => typeof h === 'string' && /^[a-z]{2,16}$/.test(h)) &&
    opt(p.guest, (x) => typeof x === 'boolean') &&
    opt(p.powers, (l) => list(l, 6, (x) => isObj(x) && has(POWERS, x.id) && int(x.c, 0, 5)))
  );
}

/** Dés suivis un par un ({ c, v }) en Pouvoirs, en campagne et avec les dés de l'app ; valeurs seules sinon. */
function okTurn(t, g) {
  if (!isObj(t)) return false;
  const die = (d) => isObj(d) && int(d.c, 0, g.diceCount - 1) && face(d.v);
  const tracked = g.mode === 'powers' || !!g.virtual;
  return (
    num(t.points) &&
    int(t.diceLeft, 1, g.diceCount) &&
    list(t.selection, 6, tracked ? die : face) &&
    int(t.rolls, 0, 1e6) &&
    int(t.hotDice, 0, 1e6) &&
    // (les toutes premières parties n'avaient pas `aside` : le moteur ne sait plus les jouer)
    list(t.aside, 6, (a) => isObj(a) && list(a.dice, 6, face) && num(a.pts) && opt(a.colors, (l) => list(l, 6, (c) => int(c, 0, 5)))) &&
    opt(t.scored, (l) => list(l, 6, (c) => int(c, 0, 5))) &&
    opt(t.used, (l) => list(l, 40, (id) => has(POWERS, id))) &&
    opt(t.roll, (l) => list(l, 6, die))
  );
}

function okDraft(d, n) {
  return (
    isObj(d) &&
    int(d.player, 0, n - 1) &&
    list(d.hand, 10, (id) => has(POWERS, id)) &&
    list(d.marks, 10, (id) => d.hand.includes(id)) &&
    isObj(d.colors) &&
    Object.values(d.colors).every((c) => int(c, 0, 5)) &&
    opt(d.rerolls, (r) => int(r, 0, 100))
  );
}

/** Dernier évènement (annonces) : ce que lisent les bandeaux et les animations. */
function okLast(l, n) {
  return (
    isObj(l) &&
    str(l.type, 40) &&
    ['player', 'by', 'from'].every((k) => opt(l[k], (x) => int(x, -1, 100))) &&
    opt(l.player, (x) => int(x, 0, n - 1)) &&
    ['points', 'bonus', 'penalty'].every((k) => opt(l[k], num)) &&
    opt(l.dice, (a) => list(a, 12, num)) &&
    opt(l.colors, (a) => list(a, 12, num)) &&
    opt(l.combos, (a) => list(a, 24, (c) => isObj(c) && str(c.label, 80) && num(c.points) && list(c.dice, 24, num))) &&
    opt(l.tags, (a) => list(a, 24, (t) => str(t, 80))) &&
    opt(l.all, (a) => list(a, 24, (x) => isObj(x) && int(x.p, 0, n - 1) && num(x.pts)))
  );
}

const LOG_NUMS = ['r', 'pts', 'total', 'k', 'left', 'hot', 'face'];
const okLog = (n) => (e) =>
  isObj(e) && str(e.t, 24) && int(e.p, 0, n - 1) && LOG_NUMS.every((k) => opt(e[k], num)) && ['by', 'from', 'fion'].every((k) => opt(e[k], (x) => int(x, 0, n - 1)));

/** L'état peut-il être affiché et joué sans planter ? null (pas de partie) : non. */
export function isPlayable(game) {
  try {
    return playable(game);
  } catch {
    return false;
  }
}

function playable(g) {
  if (!isObj(g) || g.v !== 1 || !PHASES.includes(g.phase)) return false;
  const camp = !nil(g.campaign);
  if (!opt(g.mode, (m) => m === 'classic' || m === 'powers')) return false;
  if (!opt(g.id, (x) => str(x, 100)) || !opt(g.startedAt, num) || !opt(g.host, (x) => str(x, 40))) return false;
  if (!num(g.target) || g.target <= 0 || !int(g.diceCount, 5, 6) || !opt(g.seed, num)) return false;
  if (!list(g.players, 10, okPlayer) || g.players.length < (camp ? 1 : 2)) return false;
  const n = g.players.length;
  const seat = (i) => int(i, 0, n - 1);
  if (!seat(g.starter) || !seat(g.current) || !int(g.round, 1, 1e6)) return false;
  if (!opt(g.finalRound, (f) => isObj(f) && seat(f.by))) return false;
  if (!opt(g.winners, (w) => list(w, n, seat)) || (g.phase === 'over' && !g.winners?.length)) return false;
  if (!okTurn(g.turn, g) || !opt(g.last, (l) => okLast(l, n)) || !opt(g.log, (l) => list(l, 20_000, okLog(n)))) return false;
  if (g.phase === 'draft' ? g.mode !== 'powers' || camp || !okDraft(g.draft, n) : !nil(g.draft)) return false;
  if (!opt(g.online, (o) => isObj(o) && str(o.match, 64) && opt(o.seat, seat))) return false;
  if (camp ? !okCampaign(g, n) : g.phase === 'camp') return false;
  const cites = new Set();
  if (camp) {
    // textes composés par le moteur, qui citent les joueurs : chronique et résultat d'une rencontre
    for (const e of g.campaign.chronicle) cites.add(e);
    if (g.campaign.node?.result) cites.add(g.campaign.node.result);
  }
  return clean(g, new Set(g.players), cites, g.players.map((p) => p.name).filter((x) => x && UNSAFE.test(x)));
}

/* ---------- Campagne ---------- */

const TIERS = ['fight', 'elite', 'boss'];
const SCREENS = ['heroes', 'act', 'map', 'fight', 'victory', 'defeat', 'talent', 'dice', 'relic', 'heir', 'event', 'treasure', 'tavern', 'end'];
const ids = (table, max = 40) => (l) => list(l, max, (id) => has(table, id));

function okHero(h) {
  return (
    isObj(h) &&
    opt(h.cls, (c) => has(CLASSES, c)) &&
    int(h.level, 1, MAX_LEVEL) &&
    ['xp', 'hearts', 'shields', 'scars'].every((k) => num(h[k])) &&
    ids(TALENTS)(h.talents) &&
    opt(h.gen, num) &&
    opt(h.heirOf, (x) => str(x, 40))
  );
}

function okFight(f, seat, n) {
  const intent = (it) => isObj(it) && str(it.k, 24) && opt(it.name, (x) => str(x, 80)) && opt(it.n, num) && opt(it.heal, num) && opt(it.to, (x) => str(x, 24)) && opt(it.targets, (l) => list(l, n, seat));
  return (
    isObj(f) &&
    has(ENEMIES, f.enemy) &&
    TIERS.includes(f.tier) &&
    ['hp', 'maxHp', 'guard', 'enrage', 'poison', 'round', 'seq'].every((k) => num(f[k])) &&
    int(f.phase, 1, 2) &&
    int(f.idx, 0, 1e6) &&
    opt(f.intent, intent) &&
    opt(f.intent?.then, intent) &&
    opt(f.charged, intent) &&
    isObj(f.stance) &&
    num(f.stance.armor) &&
    num(f.stance.min) &&
    opt(f.inspire, (x) => isObj(x) && seat(x.to) && num(x.n)) &&
    isObj(f.used) &&
    list(f.used.prayer, n, seat) &&
    list(f.used.dodge, n, seat) &&
    opt(f.pendingAlloc, (a) => isObj(a) && list(a.shields, n, (x) => isObj(x) && seat(x.to) && num(x.n)) && opt(a.revive, seat)) &&
    list(f.dealtBy, n, (x) => opt(x, num)) &&
    opt(f.falls, (l) => list(l, n, (x) => isObj(x) && seat(x.to))) &&
    list(f.fx, 200, (e) => isObj(e) && str(e.k, 24) && num(e.id) && ['to', 'by'].every((k) => opt(e[k], seat)))
  );
}

/** Lieu en cours : ce que lit l'écran de la rencontre, du trésor ou de la taverne. */
function okNode(d, screen) {
  if (nil(d)) return !['event', 'treasure', 'tavern'].includes(screen);
  if (!isObj(d) || !opt(d.gold, num)) return false;
  if (screen === 'event')
    return has(EVENTS, d.event) && opt(d.result, (r) => isObj(r) && int(r.k, 0, EVENTS[d.event].choices.length - 1) && list(r.out, 20, (t) => str(t, 200)) && opt(r.text, (t) => str(t, 400)));
  if (screen === 'treasure') return ids(RELICS)(d.relics) && num(d.gold);
  // la taverne ouvre aussi l'écran des dés (achat) : `node` y reste celui de la taverne
  if (screen === 'tavern') return ids(POWERS)(d.shop) && ids(POWERS)(d.bought);
  return opt(d.shop, ids(POWERS)) && opt(d.bought, ids(POWERS)) && opt(d.relics, ids(RELICS));
}

function okPending(p, c) {
  if (nil(p)) return !['talent', 'dice', 'relic'].includes(c.screen);
  if (!isObj(p) || !str(p.k, 24)) return false;
  const die = opt(p.pick, (id) => has(POWERS, id)) && opt(p.drop, (x) => int(x, 0, 5));
  if (p.k === 'talent') return ids(TALENTS)(p.opts) && opt(p.level, num);
  if (p.k === 'dice') return ids(POWERS)(p.offers) && die;
  if (p.k === 'buy') return has(POWERS, p.pick) && num(p.price) && die && ids(POWERS)(c.node?.bought);
  if (p.k === 'relic') return ids(RELICS)(p.offers);
  return p.k === 'heir' && !['talent', 'dice', 'relic'].includes(c.screen);
}

function okSpoils(s, n, seat) {
  return (
    isObj(s) &&
    has(ENEMIES, s.enemy) &&
    TIERS.includes(s.tier) &&
    ['xp', 'gold', 'lost', 'rounds'].every((k) => opt(s[k], num)) &&
    opt(s.before, (l) => list(l, n, (b) => isObj(b) && num(b.level) && num(b.xp) && num(b.hearts))) &&
    opt(s.seals, ids(SEALS)) &&
    opt(s.dealtBy, (l) => list(l, n, (x) => opt(x, num))) &&
    opt(s.deaths, (l) => list(l, n, seat)) &&
    opt(s.blow, (b) => isObj(b) && opt(b.by, seat) && opt(b.n, num)) &&
    opt(s.fall, (l) => list(l, n, (f) => isObj(f) && seat(f.to) && opt(f.intent, (x) => str(x, 80))))
  );
}

function okCampaign(g, n) {
  const c = g.campaign;
  const seat = (i) => int(i, 0, n - 1);
  if (!isObj(c) || g.mode !== 'powers' || n > 4 || !['camp', 'playing'].includes(g.phase)) return false;
  if (!str(c.id, 64) || !c.id || !str(c.name, 80) || !SCREENS.includes(c.screen)) return false;
  if (!ids(SEALS)(c.seals) || !ids(SEALS)(c.broken) || !ids(RELICS)(c.relics)) return false;
  const acts = ACTS.filter((a) => !a.seal || c.seals.includes(a.seal));
  if (!int(c.act, 0, acts.length - 1) || !int(c.step, 0, acts[c.act].route.length)) return false;
  if (c.screen === 'map' && !acts[c.act].route[c.step]) return false;
  if (!num(c.gold) || !num(c.potions) || !isObj(c.stats) || !Object.values(c.stats).every(num)) return false;
  if (!Array.isArray(c.heroes) || c.heroes.length !== n || !c.heroes.every(okHero)) return false;
  if (!Array.isArray(g.log) || !g.players.every((p) => Array.isArray(p.powers))) return false;
  if (!list(c.path, 1000, (p) => isObj(p) && num(p.act) && num(p.step) && has(PLACES, p.place) && opt(p.event, (e) => has(EVENTS, e)))) return false;
  if (!list(c.chronicle, 1000, (e) => isObj(e) && str(e.text, 600) && opt(e.a, num) && opt(e.s, num))) return false;
  if (!opt(c.actor, seat) || !opt(c.after, (x) => str(x, 24)) || !opt(c.result, (x) => str(x, 24))) return false;
  if (!list(c.queue, 100, (q) => isObj(q) && str(q.k, 24) && opt(q.hero, seat) && opt(q.opts, ids(TALENTS)) && opt(q.offers, ids(RELICS)))) return false;
  // en combat : l'ennemi est là et chaque héros a sa classe ; ailleurs : pas de combat
  if (g.phase === 'playing') {
    if (c.screen !== 'fight' || !okFight(c.fight, seat, n) || !c.heroes.every((h) => h.cls)) return false;
  } else if (!nil(c.fight) || c.screen === 'fight') return false;
  if (['talent', 'dice', 'heir'].includes(c.screen) && !seat(c.actor)) return false;
  if (['talent', 'dice', 'relic', 'tavern', 'event', 'treasure', 'map', 'end'].includes(c.screen) && !c.heroes.every((h) => h.cls)) return false;
  if (['victory', 'defeat'].includes(c.screen) && nil(c.spoils)) return false;
  return okNode(c.node, c.screen) && okPending(c.pending, c) && opt(c.spoils, (s) => okSpoils(s, n, seat));
}

/** Résumé d'une campagne (liste des campagnes gardées) affichable. */
export function isCampSummary(sum) {
  return (
    isObj(sum) &&
    str(sum.id, 64) &&
    !!sum.id &&
    str(sum.name, 80) &&
    list(sum.names, 4, (n) => str(n, 40)) &&
    sum.names.length >= 1 &&
    int(sum.act, 1, 20) &&
    int(sum.acts, 1, 20) &&
    str(sum.actName, 80) &&
    int(sum.step, 0, 100) &&
    list(sum.levels, 4, (l) => int(l, 1, 100)) &&
    opt(sum.result, (r) => str(r, 24)) &&
    num(sum.gold) &&
    clean({ ...sum, names: [] }, new Set(), new Set(), [])
  );
}
