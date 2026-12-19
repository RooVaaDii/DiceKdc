// L'Ossuaire, le Tripot (phase 'gamble') : la règle en une phrase, la cible, les mises (gamble.stakes,
// calculées à l'entrée par gambleStakes ; cible gambleTarget). Toucher une mise la choisit ; « Miser »
// (startGamble) lance la partie contre le Tenancier : l'écran de combat la joue (run.combat.wager) puis le
// moteur revient ici (phase 'gamble', gamble.result). Au retour : gagné ou perdu, puis « Quitter le
// tripot ». Une seule partie par tripot (le moteur refuse la deuxième).
//
//   render(ctx)   ctx = { core, s }
//   actions       oss-gam-stake (data-i), oss-gam-play, oss-gam-leave
// État d'interface : s.ui.gamble = { key, sel } (routeUi).
import * as session from './session.js';
import { screenHead } from './kit.js';
import { routeScreen, routeUi } from './reward.js';
import { kwText } from './glossary.js';
import { run as R } from '../../ossuaire/index.js';

const st = () => session.state();

function result(ctx, state) {
  const { core, s } = ctx;
  const won = state.result === 'won';
  const stake = state.lastStake;
  const line = won
    ? `Mise de ${core.fmt(stake)} or doublée : +${core.fmt(stake)} or net.`
    : `Mise perdue : −${core.fmt(stake)} or.`;
  return `<section class="card oss-rt-gamble-result" data-result="${won ? 'won' : 'lost'}" role="status">
    <h2 class="oss-rt-gamble-verdict">${won ? 'Le Tenancier paie' : 'Le Tenancier ramasse'}</h2>
    <p class="oss-rt-gamble-line num">${core.esc(line)}</p>
    <p class="oss-rt-sec-hint">${core.esc(`Vous avez ${core.fmt(s.run.gold)} or. Le Tenancier ne joue qu’une partie par visite.`)}</p>
  </section>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const state = run.gamble;
  const ui = routeUi(s, 'gamble');
  const head = screenHead('Le tripot', 'Une table de chêne, une chandelle, le Tenancier qui fait rouler ses dés entre ses doigts.');
  const leave = (cls) => `<button type="button" class="btn ${cls} btn-lg" data-act="oss-gam-leave">${cls.includes('primary') ? 'Quitter le tripot' : cls.includes('side') ? 'Partir' : 'Partir sans jouer'}</button>`;
  if (!state) return routeScreen(ctx, 'gamble', head, leave('btn-primary'));
  if (state.result !== null) return routeScreen(ctx, 'gamble', `${head}${result(ctx, state)}`, leave('btn-primary'));

  const stakes = state.stakes?.length ? state.stakes : R.gambleStakes(run.gold);
  const target = state.target ?? R.gambleTarget(run);
  if (ui.sel != null && !(stakes[ui.sel] > 0 && run.gold >= stakes[ui.sel])) ui.sel = null;
  const affordable = stakes.some((v) => v > 0 && run.gold >= v);
  const list = stakes
    .map((v, i) => {
      const poor = run.gold < v || v <= 0;
      const on = ui.sel === i;
      return `<li><button type="button" class="card oss-rt-stake" data-act="oss-gam-stake" data-i="${i}" aria-pressed="${on ? 'true' : 'false'}" data-key="stake-${i}"${poor ? ' disabled' : ''}
        aria-label="${core.esc(`Miser ${v} or : gagné, vous récupérez ${v * 2} or`)}">
        <span class="oss-rt-stake-n num">${core.fmt(v)}</span>
        <span class="oss-rt-stake-l">or</span>
        <span class="oss-rt-stake-win">${core.esc(poor ? `Il manque ${v - run.gold} or` : `${v * 2} or rendus`)}</span>
      </button></li>`;
    })
    .join('');
  const body = `${head}
    <section class="card oss-rt-target" aria-label="Cible">
      <span class="oss-rt-target-n num">${core.fmt(target)}</span>
      <span class="oss-rt-target-l">points × mult, en un seul encaissement</span>
    </section>
    <p class="oss-rt-lede">${kwText('Un seul tour de dés. Encaissez au moins la cible et le Tenancier vous rend le double de la mise. Un Farkle ou un encaissement trop faible, et la mise est perdue. Vous ne subissez aucun dégât.')}</p>
    <section class="oss-rt-sec" aria-labelledby="oss-gam-stakes">
      <h2 class="oss-rt-sec-title" id="oss-gam-stakes">Votre mise</h2>
      ${affordable ? '' : '<p class="oss-rt-sec-hint">Vous n’avez pas assez d’or pour miser.</p>'}
      <ul class="oss-rt-stakes">${list}</ul>
    </section>`;
  const bar = ui.sel != null
    ? `${leave('btn-ghost oss-bar-side')}
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-gam-play">Miser ${core.fmt(stakes[ui.sel])} or<small>contre le Tenancier</small></button>`
    : leave('btn-secondary');
  return routeScreen(ctx, 'gamble', body, bar);
}

export const actions = {
  'oss-gam-stake': (el, core) => {
    const ui = routeUi(st(), 'gamble');
    const i = Number(el.dataset.i);
    ui.sel = ui.sel === i ? null : i;
    core.render();
  },
  'oss-gam-play': (_el, core) => {
    const ui = routeUi(st(), 'gamble');
    if (ui.sel == null) return;
    const i = ui.sel;
    ui.sel = null;
    const ok = session.act(core, R.startGamble, i);
    if (ok === false) core.toast('Le Tenancier refuse cette mise.', { tone: 'bad' });
  },
  'oss-gam-leave': (_el, core) => session.act(core, R.leaveNode),
};
