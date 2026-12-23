// Équilibrage de la campagne : des compagnies de bots jouent la campagne entière.
//
//   node scripts/simulate-campaign.mjs [clé=valeur…]
//     runs=200        campagnes
//     n=2             joueurs (1 = solo)
//     bot=ruse        joueur : ruse, prudent… (js/bot.js), ou debutant (prudent qui encaisse dès 300 points)
//     route=soin      soin (taverne si blessé, sinon trésor) | combat | esquive | hasard
//     alloc=oui       non : jamais de bouclier ni de relève
//     halte=oui       non : la halte d'après boss est quittée sans rien y prendre
//     graine=1        même graine, mêmes campagnes
//     max=40          défaites au-delà desquelles la campagne est comptée comme bloquée
//     depart=N        campagnes déjà enlisées : héros de niveau 1 devant le boss de l'acte N (3 = Pic du Dragon)
//     detail=1        une ligne par ennemi
import * as G from '../js/game.js';
import * as C from '../js/campaign/engine.js';
import * as D from '../js/campaign/data.js';
import * as BOT from '../js/bot.js';

const o = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const RUNS = Number(o.runs ?? 200);
const N = Number(o.n ?? 2);
const MAX = Number(o.max ?? 40);
const kind = o.bot ?? 'ruse';
const route = o.route ?? 'soin';
const CLASSES = ['chevalier', 'mage', 'pretre', 'voleur'];

let seed = Number(o.graine ?? 1);
const rng = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = rng; // les dés du moteur et des bots suivent la graine

const act = (g, fn, ...a) => C.advance(fn(g, ...a), g, rng);

/** Répartition d'un bot : relever un allié à terre si possible, un bouclier si le coup annoncé le vise. */
function allocFor(g) {
  if (o.alloc === 'non') return {};
  const c = g.campaign;
  const h = c.heroes[g.current];
  const pts = G.pendingPoints(g);
  const down = c.heroes.findIndex((t) => t.down);
  if (down >= 0 && pts >= C.reviveCost(c, h)) return { revive: down };
  const it = c.fight.intent;
  const targets = it?.to === 'all' ? c.heroes.map((_, k) => k) : it?.targets ?? [];
  const n = it?.k === 'hit' || it?.k === 'drain' ? it.n : 0;
  const t = targets.find((k) => !c.heroes[k].down && c.heroes[k].hearts <= n + 1 && c.heroes[k].shields < C.maxShield(c.heroes[k]));
  if (t != null && pts >= C.shieldCost(c, h) + 100) return { shields: [{ to: t, n: 1 }] };
  return {};
}

const move = (g) => (kind === 'debutant' && G.canBank(g) && G.pendingPoints(g) >= 300 ? { fn: 'bank' } : BOT.nextMove(g));

function fight(g) {
  for (let guard = 0; C.inFight(g) && guard < 4000; guard++) {
    const m = move(g);
    if (!m) break;
    let next = m.fn === 'bank' ? act(g, C.campBank, allocFor(g)) : act(g, G[m.fn], ...m.args);
    if (next === g) next = act(g, G.farkle);
    g = next;
  }
  return g;
}

function place(g) {
  const c = g.campaign;
  const opts = C.choicesOf(c);
  const first = (order) => opts.indexOf(order.find((x) => opts.includes(x)) ?? opts[0]);
  if (route === 'hasard') return Math.floor(rng() * opts.length);
  if (route === 'combat') return first(['fight', 'elite', 'treasure', 'event', 'tavern']);
  if (route === 'esquive') return first(['treasure', 'event', 'tavern', 'fight', 'elite']);
  const hurt = c.heroes.some((h) => h.hearts < C.maxHearts(c, h) - 1 || h.scars);
  return first([hurt && c.gold >= D.PRICES.rest ? 'tavern' : 'treasure', 'event']);
}

/** Un geste hors combat. */
function camp(g) {
  const c = g.campaign;
  switch (c.screen) {
    case 'map': return C.choosePlace(g, place(g), rng);
    case 'act': return C.toMap(g);
    case 'victory':
    case 'defeat': return C.proceed(g, rng);
    case 'heir': return c.heroes[c.actor].cls ? C.proceed(g, rng) : C.heirClass(g, CLASSES[c.actor % 4]);
    case 'talent': return C.chooseTalent(g, c.pending.opts[0], rng);
    case 'dice': {
      if (!c.pending.pick) return C.dicePick(g, c.pending.offers[0]);
      const w = C.placesFor(g, c.actor, c.pending.pick);
      if (w.needDrop) return C.diceSkip(g, rng);
      const free = w.dice.find((x) => !g.players[c.actor].powers.some((p) => p.c === x));
      return C.dicePlace(g, free ?? w.dice[0], rng);
    }
    case 'relic': return C.chooseRelic(g, c.pending.offers[0], rng);
    case 'treasure': {
      const next = C.chooseRelic(g, c.node.relics[0], rng);
      return next === g ? C.treasureGold(g) : next;
    }
    case 'tavern': {
      if (c.node.halt && o.halte === 'non') return C.leave(g);
      const worst = c.heroes.reduce((b, h, i) => (h.scars > c.heroes[b].scars ? i : b), 0);
      if (c.node.halt && c.heroes[worst].scars && C.scarPrice(g) === 0) return C.tavernScar(g, worst);
      if (!c.node.rested && c.gold >= D.PRICES.rest && c.heroes.some((h) => h.hearts < C.maxHearts(c, h))) return C.tavernRest(g);
      if (c.heroes[worst].scars && c.gold >= D.PRICES.scar) return C.tavernScar(g, worst);
      return C.leave(g);
    }
    case 'event': {
      if (c.node.result) return C.eventDone(g, rng);
      const k = D.EVENTS[c.node.event].choices.findIndex((ch) => !ch.need?.gold || c.gold >= ch.need.gold);
      return C.eventChoose(g, k, null, rng);
    }
    default: return g;
  }
}

const T = { done: 0, stuck: 0, frozen: 0, fights: 0, lost: 0, deaths: 0, defeats: [], levels: [], rounds: 0, by: {} };
for (let r = 0; r < RUNS; r++) {
  let g = C.newCampaign({ names: Array.from({ length: N }, (_, i) => `J${i}`), rng, seals: o.depart > 3 ? ['crypte'] : [] });
  for (let i = 0; i < N; i++) g = C.chooseClass(g, i, CLASSES[(r + i) % 4]);
  g = C.toMap(C.depart(g));
  g.players.forEach((p) => (p.bot = kind === 'debutant' ? 'prudent' : kind));
  if (o.depart) {
    g.campaign.act = Number(o.depart) - 1;
    g.campaign.step = C.actOf(g.campaign).route.length - 1;
  }
  let lost = 0;
  for (let steps = 0; g.campaign.screen !== 'end' && steps < 6000 && lost < MAX; steps++) {
    if (!C.inFight(g)) {
      const next = camp(g);
      if (next === g) {
        T.frozen++;
        console.log(`figée sur ${g.campaign.screen}`, JSON.stringify(g.campaign.pending ?? null));
        break;
      }
      g = next;
      continue;
    }
    const e = g.campaign.fight.enemy;
    g = fight(g);
    const b = (T.by[e] ??= { n: 0, lost: 0, rounds: 0 });
    b.n++;
    T.fights++;
    b.rounds += g.campaign.spoils.rounds;
    T.rounds += g.campaign.spoils.rounds;
    if (g.campaign.screen === 'defeat') {
      lost++;
      b.lost++;
      T.lost++;
    }
  }
  if (g.campaign.screen === 'end') T.done++;
  if (lost >= MAX) T.stuck++;
  T.defeats.push(lost);
  T.deaths += g.campaign.stats.deaths;
  T.levels.push(...g.campaign.heroes.map((h) => h.level));
}

const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
const at = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const pct = (k, n) => {
  const p = k / n;
  return `${(100 * p).toFixed(1)} ± ${(196 * Math.sqrt((p * (1 - p)) / n)).toFixed(1)} %`;
};
console.log(`${RUNS} campagnes, ${N} joueur${N > 1 ? 's' : ''}, ${kind}, route ${route}${o.depart ? `, départ au boss de l'acte ${o.depart}` : ''}`);
console.log(`  finies ${pct(T.done, RUNS)}   bloquées (${MAX} défaites) ${T.stuck}   figées ${T.frozen}`);
console.log(`  défaites par campagne : moyenne ${avg(T.defeats)}, médiane ${at(T.defeats, 0.5)}, 90 % sous ${at(T.defeats, 0.9)}, maximum ${at(T.defeats, 1)}`);
console.log(`  combats perdus ${pct(T.lost, T.fights)}   morts par campagne ${(T.deaths / RUNS).toFixed(2)}   niveau final ${avg(T.levels)}   manches par combat ${(T.rounds / T.fights).toFixed(1)}`);
if (o.detail) for (const [e, b] of Object.entries(T.by)) console.log(`    ${e.padEnd(18)} perdu ${String(Math.round((100 * b.lost) / b.n)).padStart(3)} %   manches ${(b.rounds / b.n).toFixed(1)}   (${b.n})`);
