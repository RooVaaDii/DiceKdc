// Équilibrage de la campagne : des compagnies de bots jouent la campagne entière.
// node scripts/simulate-campaign.mjs [campagnes=200] [joueurs=2]
import * as G from '../js/game.js';
import * as C from '../js/campaign/engine.js';
import * as D from '../js/campaign/data.js';
import * as BOT from '../js/bot.js';

const RUNS = Number(process.argv[2] ?? 200);
const N = Number(process.argv[3] ?? 2);
const CLASSES = ['chevalier', 'mage', 'pretre', 'voleur'];

const act = (g, fn, ...a) => C.advance(fn(g, ...a), g, Math.random);

/** Répartition d'un bot : relever un allié à terre si possible, un bouclier si le coup annoncé le vise. */
function allocFor(g) {
  const c = g.campaign;
  const i = g.current;
  const h = c.heroes[i];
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

function fight(g, st) {
  let guard = 0;
  const startRound = g.round;
  const hearts = (x) => x.campaign.heroes.reduce((a, h) => a + h.hearts, 0);
  const h0 = hearts(g);
  let downs = 0;
  let minH = h0;
  while (C.inFight(g) && guard++ < 4000) {
    const m = BOT.nextMove(g);
    if (!m) break;
    let next;
    if (m.fn === 'bank') next = act(g, C.campBank, allocFor(g));
    else next = act(g, G[m.fn], ...m.args);
    if (next === g) next = act(g, G.farkle);
    const d = (x) => x.campaign.heroes.filter((h) => h.down).length;
    if (next.campaign.fight && d(next) > d(g)) downs++;
    g = next;
    if (g.campaign.fight) minH = Math.min(minH, hearts(g));
  }
  st.lostH = (h0 - minH) / h0;
  st.downs = downs;
  st.rounds.push(g.round - startRound + 1);
  return g;
}

function camp(g, st) {
  const c = g.campaign;
  const sc = c.screen;
  switch (sc) {
    case 'map': {
      const opts = C.choicesOf(c);
      const hurt = c.heroes.some((h) => h.hearts < C.maxHearts(c, h) - 1 || h.scars);
      let k = opts.indexOf(hurt && c.gold >= 20 ? 'tavern' : 'treasure');
      if (k < 0) k = opts.indexOf('event');
      if (k < 0) k = 0;
      return C.choosePlace(g, k, Math.random);
    }
    case 'act': return C.toMap(g);
    case 'victory': st.won++; return C.proceed(g, Math.random);
    case 'defeat': st.lost++; return C.proceed(g, Math.random);
    case 'heir': return c.heroes[c.actor].cls ? C.proceed(g, Math.random) : C.heirClass(g, CLASSES[c.actor % 4]);
    case 'talent': return C.chooseTalent(g, c.pending.opts[0], Math.random);
    case 'dice': {
      const pd = c.pending;
      if (!pd.pick) return C.dicePick(g, pd.offers[0]);
      const w = C.placesFor(g, c.actor, pd.pick);
      if (w.needDrop) return C.diceSkip(g, Math.random);
      return C.dicePlace(g, w.dice[0], Math.random);
    }
    case 'relic': return C.chooseRelic(g, c.pending.offers[0], Math.random);
    case 'treasure': return C.chooseRelic(g, c.node.relics[0], Math.random);
    case 'tavern': {
      const n = c.node;
      if (!n.rested && c.gold >= D.PRICES.rest && c.heroes.some((h) => h.hearts < C.maxHearts(c, h))) return C.tavernRest(g);
      const s = c.heroes.findIndex((h) => h.scars);
      if (s >= 0 && c.gold >= D.PRICES.scar) return C.tavernScar(g, s);
      return C.leave(g);
    }
    case 'event': {
      if (c.node.result) return C.eventDone(g, Math.random);
      const k = D.EVENTS[c.node.event].choices.findIndex((ch) => !ch.need?.gold || c.gold >= ch.need.gold);
      return C.eventChoose(g, k, null, Math.random);
    }
    default: return g;
  }
}

const total = { won: 0, lost: 0, done: 0, acts: [0, 0, 0, 0, 0], deaths: 0, rounds: [], byEnemy: {} };
for (let r = 0; r < RUNS; r++) {
  let g = C.newCampaign({ names: Array.from({ length: N }, (_, i) => `J${i}`), rng: Math.random });
  for (let i = 0; i < N; i++) g = C.chooseClass(g, i, CLASSES[(r + i) % 4]);
  g = C.toMap(C.depart(g));
  g.players.forEach((p) => (p.bot = 'ruse'));
  const st = { won: 0, lost: 0, rounds: [] };
  let steps = 0;
  while (g.campaign.screen !== 'end' && steps++ < 3000 && st.lost < 25) {
    if (C.inFight(g)) {
      const e = g.campaign.fight.enemy;
      const before = st.won;
      g = fight(g, st);
      const be = (total.byEnemy[e] ??= { w: 0, l: 0, rounds: 0 });
      // l'écran suivant dit l'issue
      if (g.campaign.screen === 'victory') be.w++;
      else if (g.campaign.screen === 'defeat') be.l++;
      be.rounds += st.rounds.at(-1);
      be.lostH = (be.lostH ?? 0) + st.lostH;
      be.down = (be.down ?? 0) + (st.downs ? 1 : 0);
      void before;
    } else {
      const next = camp(g, st);
      if (next === g) { if (process.env.DEBUG) console.log("bloqué", g.campaign.screen, g.phase, JSON.stringify(g.campaign.pending ?? null), g.campaign.after, g.campaign.queue); break; }
      g = next;
    }
  }
  total.won += st.won;
  total.lost += st.lost;
  total.rounds.push(...st.rounds);
  total.acts[g.campaign.act]++;
  if (g.campaign.screen === 'end') total.done++;
  total.deaths += g.campaign.stats.deaths;
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log(`${RUNS} campagnes à ${N} : terminées ${((total.done / RUNS) * 100).toFixed(0)} %, combats gagnés ${total.won}, perdus ${total.lost} (${((total.lost / (total.won + total.lost)) * 100).toFixed(0)} %), morts ${(total.deaths / RUNS).toFixed(2)}/campagne, manches/combat ${avg(total.rounds)}`);
console.log('acte atteint :', total.acts.join(' / '));
for (const [e, v] of Object.entries(total.byEnemy)) console.log(`  ${e.padEnd(18)} perdu ${String(Math.round((v.l / (v.w + v.l)) * 100)).padStart(3)} %   manches ${(v.rounds / (v.w + v.l)).toFixed(1)}   cœurs perdus ${Math.round((v.lostH / (v.w + v.l)) * 100)} %   un héros à terre ${Math.round((v.down / (v.w + v.l)) * 100)} %   (${v.w + v.l})`);
