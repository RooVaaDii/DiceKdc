// Écrans de la campagne (js/ui/camp) : rien de ce qu'un état de partie contient ne devient du HTML. Une campagne est
// jouée par des bots ; à chaque écran, une valeur à la fois est remplacée par une charge, puis tout est rendu.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
setGlobal('location', { search: '', pathname: '/' });
setGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });

const G = await import('../js/game.js');
const C = await import('../js/campaign/engine.js');
const D = await import('../js/campaign/data.js');
const BOT = await import('../js/bot.js');
const { isPlayable } = await import('../js/valid.js');
const START = await import('../js/ui/camp/start.js');
const ROUTE = await import('../js/ui/camp/route.js');
const REWARDS = await import('../js/ui/camp/rewards.js');
const FIGHT = await import('../js/ui/camp/fight.js');
const KIT = await import('../js/ui/camp/kit.js');
const { safe } = await import('../js/ui/camp/safe.js');

const SCREENS = { ...START.screens, ...ROUTE.screens, ...REWARDS.screens };
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

let seed = 7;
const rng = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

/** Le core de l'app, réduit à ce que lisent les écrans ; sheets : les feuilles ouvertes. */
function fakeCore(g) {
  const sheets = [];
  return {
    sheets,
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]),
    fmt: (n) => String(n),
    ico: (n) => `<i data-i="${n}"></i>`,
    headOf: () => 'capybara',
    mySeat: () => null,
    isLocalTurn: () => true,
    canUndo: () => false,
    getGame: () => g,
    openModal: (html) => sheets.push(html),
    closeModal() {},
    toast() {},
    act() {},
    campSeals: () => [],
  };
}

/** Tout ce que la campagne sait afficher pour cet état. */
function renderAll(g) {
  const core = fakeCore(g);
  const out = [];
  if (C.inFight(g)) {
    out.push(FIGHT.fightTop(g, core));
    FIGHT.actions['camp-foe'](null, core);
    FIGHT.actions['camp-potion-pick'](null, core);
    FIGHT.openBank(core);
    FIGHT.openCry(core, 'tdb');
  } else out.push((SCREENS[g.campaign.screen] ?? SCREENS.map)(g, core));
  KIT.openCompany(core);
  ROUTE.actions['camp-journal'](null, core);
  g.campaign.heroes.forEach((_, i) => FIGHT.actions['camp-hero']({ dataset: { i: String(i) } }, core));
  return [...out, ...core.sheets].join('\n');
}

/** Joue une campagne ; garde un état de chaque sorte (écran, et quelques combats). */
function states(n) {
  const kept = new Map();
  let g = C.newCampaign({ names: Array.from({ length: n }, (_, i) => `J${i}`), rng });
  const keep = () => {
    const c = g.campaign;
    const k = C.inFight(g) ? `combat ${c.fight.tier} ${c.fight.intent?.k}` : `${c.screen}${c.node?.halt ? ' halte' : ''}${c.pending?.heir ? ' héritier' : ''}${c.node?.result ? ' résultat' : ''}`;
    if (!kept.has(k)) kept.set(k, g);
    assert.ok(isPlayable(g), `état refusé : ${k}`);
  };
  keep();
  for (let i = 0; i < n; i++) g = C.chooseClass(g, i, ['pretre', 'voleur', 'mage', 'chevalier'][i]);
  g = C.depart(g);
  g.players.forEach((p) => (p.bot = 'prudent'));
  for (let k = 0; k < 9000 && g.campaign.screen !== 'end'; k++) {
    keep();
    const c = g.campaign;
    if (C.inFight(g)) {
      // héros fragiles devant un boss : défaites, halte et héritiers passent aussi
      if (c.fight.tier === 'boss' && c.stats.retreats < 3) {
        g = structuredClone(g);
        g.campaign.heroes.forEach((h) => (h.hearts = Math.min(h.hearts, 1)));
        if (n === 1) g.campaign.fight.lastBreath = true;
      }
      const m = BOT.nextMove(g);
      const next = m.fn === 'bank' ? C.advance(C.campBank(g, {}), g, rng) : C.advance(G[m.fn](g, ...m.args), g, rng);
      g = next === g ? C.advance(G.farkle(g), g, rng) : next;
      continue;
    }
    switch (c.screen) {
      case 'act': g = C.toMap(g); break;
      case 'map': g = C.choosePlace(g, Math.floor(rng() * C.choicesOf(c).length), rng); break;
      case 'victory':
      case 'defeat': g = C.proceed(g, rng); break;
      case 'heir': g = c.heroes[c.actor].cls ? C.proceed(g, rng) : C.heirClass(g, 'mage'); break;
      case 'talent': g = C.chooseTalent(g, c.pending.opts[0], rng); break;
      case 'dice': g = C.diceSkip(g, rng); break;
      case 'relic': g = C.chooseRelic(g, c.pending.offers[0], rng); break;
      case 'treasure': g = C.treasureGold(g); break;
      case 'tavern': g = C.leave(g); break;
      case 'event': g = c.node.result ? C.eventDone(g, rng) : C.eventChoose(g, D.EVENTS[c.node.event].choices.findIndex((h) => !h.need?.gold || c.gold >= h.need.gold), null, rng); break;
      default: throw new Error(c.screen);
    }
  }
  keep();
  return kept;
}

const MARK = 'zqx';
/** Une charge pour tout : guillemets qui ferment un attribut, puis une balise. */
const PAYLOAD = `"' ${MARK}='1'><img src=${MARK} onerror=1>`;
/** La charge est ressortie active : la balise, ou un guillemet brut. */
const leaked = (html) => html.includes(`<img src=${MARK}`) || html.includes(`"' ${MARK}`) || html.includes(`' ${MARK}='`);

/** Chemins de toutes les feuilles de l'état (tableaux longs : les trois premières cases). */
function leaves(x, path = [], out = []) {
  if (x && typeof x === 'object') for (const k of Object.keys(x).slice(0, Array.isArray(x) ? 3 : undefined)) leaves(x[k], [...path, k], out);
  else out.push(path);
  return out;
}

const kept = new Map([...states(3), ...states(1)]); // seul, à défaut à trois

test('la partie jouée passe par tous les écrans, halte et héritier compris', () => {
  for (const s of ['heroes', 'act', 'map', 'victory', 'defeat', 'talent', 'talent héritier', 'dice', 'relic', 'heir', 'event', 'event résultat', 'treasure', 'tavern', 'tavern halte', 'end'])
    assert.ok(kept.has(s), `écran jamais vu : ${s}`);
  assert.ok([...kept.keys()].some((k) => k.startsWith('combat boss')));
});

test('safe ne change rien à l’affichage d’une vraie partie', () => {
  for (const [k, g] of kept) {
    const html = renderAll(g);
    assert.ok(html.length > 200, k);
    assert.doesNotMatch(html.replace(/<[^>]*>/g, ' '), /undefined|NaN|\[object/, k);
    assert.deepEqual(safe(g), g, k);
  }
});

test('aucune valeur d’un état de campagne ne ressort en HTML', () => {
  let tried = 0;
  let shown = 0;
  for (const [k, g] of kept) {
    for (const path of leaves({ campaign: g.campaign, players: g.players, round: g.round, current: g.current, diceCount: g.diceCount, starter: g.starter })) {
      const bad = structuredClone(g);
      let o = bad;
      for (const key of path.slice(0, -1)) o = o[key];
      o[path.at(-1)] = PAYLOAD;
      tried++;
      let html;
      try {
        html = renderAll(bad);
      } catch {
        continue; // identifiant inconnu : l'écran ne s'affiche pas (js/valid.js refuse l'état avant)
      }
      shown++;
      assert.ok(!leaked(html), `${k} : ${path.join('.')}`);
    }
  }
  assert.ok(shown > tried / 2, `${shown} rendus sur ${tried}`);
});
