// Mesure de l'équilibrage de l'Ossuaire avec les bots de scripts/ossuaire-bots.mjs (docs/ossuaire/BALANCE.md).
//
//   node scripts/balance-ossuaire.mjs                       les quatre mesures de référence, cercle 0, 400 descentes
//   node scripts/balance-ossuaire.mjs moyen n=1000 graine=770000 cercles=0-8 heritage=forgeron
//   node scripts/balance-ossuaire.mjs malin n=600 parchemin=brutalite
//   node scripts/balance-ossuaire.mjs carriere bot=moyen n=20 max=40
//
// Joueurs : naif, malin, moyen, forges (le moyen qui vise les forges et n’y grave que des 1).
// Habitudes : parchemin=, forge=, chemin=, biome=, boutique=non (voir STRAT). detail=1 : combats, lieux de mort, tueurs.
// Mêmes graines d'un appel à l'autre ; marges à 95 %. Compter 15 à 20 s pour 1000 descentes sur un processus.
import { installFakeStorage, playRun, simMeta, STRAT, TEL } from './ossuaire-bots.mjs';

installFakeStorage();

const args = process.argv.slice(2);
const o = Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => a.split('=')));
const who = args.filter((a) => !a.includes('='));
const PLAYERS = {
  naif: { bot: 'naif' },
  malin: { bot: 'malin' },
  moyen: { bot: 'malin', combat: 'humain' },
  forges: { bot: 'malin', combat: 'humain', path: 'vise-forge', forge: 'as' },
};
const n = +(o.n ?? 400);
const seed0 = +(o.graine ?? 770000);

function setUp(name) {
  const { bot, ...strat } = PLAYERS[name];
  for (const k of Object.keys(STRAT)) delete STRAT[k];
  Object.assign(STRAT, { biome: (o.biome ?? '').split(',').filter(Boolean) }, strat);
  for (const [arg, key] of [['parchemin', 'scroll'], ['forge', 'forge'], ['chemin', 'path'], ['boutique', 'shop'], ['coffre', 'cursed']]) if (o[arg]) STRAT[key] = o[arg];
  TEL.forges = TEL.faces = 0;
  return bot;
}

const pct = (a, b) => ((100 * a) / Math.max(1, b)).toFixed(1);

function measure(name, cercle) {
  const bot = setUp(name);
  const heritage = o.heritage || undefined;
  let wins = 0;
  let bad = 0;
  let cendres = 0;
  const reach = [0, 0, 0];
  const fights = {};
  const places = {};
  const killers = {};
  for (let i = 0; i < n; i++) {
    const r = playRun(bot, { seed: seed0 + i, cercle, heritage, varie: bot === 'naif', meta: simMeta(cercle, heritage) });
    if (r.outcome === 'victory') wins++;
    if (r.outcome === 'crash' || r.outcome === 'blocked') {
      bad++;
      console.log('  !', r.seed, r.error);
    }
    for (let k = 0; k < 3; k++) if (r.biomeIndex > k) reach[k]++;
    for (const b of r.path) (places[b] ??= [0, 0])[0]++;
    if (r.outcome === 'defeat') places[r.biome][1]++;
    if (r.killer) killers[r.killer] = (killers[r.killer] ?? 0) + 1;
    cendres += r.cendresBanked;
    for (const f of r.combats) {
      const e = (fights[`${f.tier} ${f.kind}`] ??= [0, 0, 0, 0]);
      e[0]++;
      e[1] += f.turns;
      e[2] += f.hpLost;
      if (!f.won) e[3]++;
    }
  }
  const p = wins / n;
  console.log(
    `${name.padEnd(9)} cercle ${cercle}${heritage ? ` ${heritage}` : ''}  n=${n}  victoires ${pct(wins, n)} ± ${(196 * Math.sqrt((p * (1 - p)) / n)).toFixed(1)} %` +
      `  biome 2 / 3 / Puits ${reach.map((x) => pct(x, n)).join(' / ')}  cendres ${(cendres / n).toFixed(0)}  forges ${(TEL.forges / n).toFixed(1)}  faces gravées ${(TEL.faces / n).toFixed(1)}${bad ? `  INCIDENTS ${bad}` : ''}`,
  );
  if (!o.detail) return;
  for (const k of Object.keys(fights).sort()) {
    const e = fights[k];
    console.log(`    ${k.padEnd(9)} ${String(e[0]).padStart(5)} combats  ${(e[1] / e[0]).toFixed(1)} tours  ${(e[2] / e[0]).toFixed(1)} PV perdus  ${pct(e[3], e[0])} % de morts`);
  }
  console.log('   ', Object.entries(places).map(([b, [a, d]]) => `${b} ${pct(d, a)} % de ${a}`).join(' ; '));
  console.log('   ', Object.entries(killers).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join(' ')).join(' ; '));
}

/** Carrières depuis une sauvegarde vierge : déblocages achetés du moins cher au plus cher, héritages alternés. */
async function career() {
  const M = await import('../js/ossuaire/core/meta.js');
  const { UNLOCKS } = await import('../js/ossuaire/content/index.js');
  const name = o.bot ?? 'moyen';
  const bot = setUp(name);
  const max = +(o.max ?? 40);
  const firstBuy = [];
  const firstWin = [];
  const half = [];
  const total = Object.keys(UNLOCKS).length;
  for (let k = 0; k < n; k++) {
    const meta = M.defaultMeta();
    let b = 0;
    let w = 0;
    let h = 0;
    for (let i = 1; i <= max; i++) {
      const her = M.availableHeritages(meta).map((x) => x.id);
      const starts = M.availableStartBiomes(meta);
      playRun(bot, { seed: seed0 + k * 1000 + i, meta, heritage: her[(i - 1) % her.length], cercle: o.cercle ? +o.cercle : 0, startBiome: starts[(i - 1) % starts.length] });
      for (;;) {
        const u = Object.values(UNLOCKS).filter((x) => M.canBuyUnlock(meta, x.id)).sort((x, y) => x.cost - y.cost)[0];
        if (!u || !M.buyUnlock(meta, u.id)) break;
      }
      if (!b && meta.unlocked.length) b = i;
      if (!w && meta.wins) w = i;
      if (!h && meta.unlocked.length >= total / 2) h = i;
    }
    firstBuy.push(b || Infinity);
    firstWin.push(w || Infinity);
    half.push(h || Infinity);
  }
  const med = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.round(q * (a.length - 1))];
  const line = (t, a) => `${t} : médiane ${med(a)}, 9 sur 10 avant ${med(a, 0.9)}`;
  console.log(`${n} carrières de ${max} descentes, joueur ${name} (en descentes jouées)\n  ${line('premier déblocage', firstBuy)}\n  ${line('première victoire', firstWin)}\n  ${line('la moitié de la Chapelle', half)}`);
}

if (who[0] === 'carriere') await career();
else {
  const [c0, c1] = String(o.cercles ?? '0').split('-').map(Number);
  for (const name of who.length ? who : ['malin', 'moyen', 'forges', 'naif']) {
    if (!PLAYERS[name]) throw new Error(`Joueur inconnu : ${name} (${Object.keys(PLAYERS).join(', ')}, carriere)`);
    for (let c = c0; c <= (c1 ?? c0); c++) measure(name, c);
  }
}
