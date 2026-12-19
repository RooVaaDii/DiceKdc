// L'Ossuaire, le Coffre maudit (phase 'cursed') : une relique (rare favorisée) contre une malédiction de
// run active pendant N combats gagnés. Les deux sont montrées en clair, l'une sous l'autre. « Prendre les
// deux » (resolveCursed true) ou « Partir sans rien prendre » (resolveCursed false + leaveNode). Après la
// décision : le résultat, puis « Continuer ». Reliques pleines : défausser sur place (deux touchers).
//
//   render(ctx)   ctx = { core, s }
//   actions       oss-cur-take, oss-cur-refuse, oss-cur-discard (data-uid), oss-cur-leave
// État d'interface : s.ui.cursed = { key, arm } (routeUi).
import * as session from './session.js';
import { screenHead, offerCard } from './kit.js';
import { routeScreen, routeUi, offerBlocker, relicRows, curseList } from './reward.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

const st = () => session.state();

function refuse(run) {
  R.resolveCursed(run, false);
  R.leaveNode(run);
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const state = run.cursed;
  const ui = routeUi(s, 'cursed');
  const leave = '<button type="button" class="btn btn-primary btn-lg" data-act="oss-cur-leave">Continuer</button>';
  if (!state) return routeScreen(ctx, 'cursed', screenHead('Un coffre maudit', ''), leave);

  const o = state.offer;
  const info = R.offerInfo(o);
  const curse = C.RUN_CURSES[state.curseId];
  const decided = state.taken !== null;
  const blocker = decided ? null : offerBlocker(run, o);
  const isRelic = o.kind === 'relic';

  const curseCard = curse
    ? `<section class="card oss-rt-curse-card" aria-labelledby="oss-cur-name">
        <span class="oss-rt-curse-kind">Malédiction de descente</span>
        <h2 class="oss-rt-curse-name" id="oss-cur-name">${core.esc(curse.name)}</h2>
        <p class="oss-rt-curse-desc">${kwText(curse.desc)}</p>
      </section>`
    : '';
  const stage = `<div class="oss-rt-cursed-stage" data-decided="${decided ? String(state.taken) : 'pending'}">
    <div class="oss-rt-feature">${offerCard(o, { note: blocker, key: 'cursed' })}</div>
    ${curseCard ? `<span class="oss-rt-against" aria-hidden="true">contre</span>${curseCard}` : ''}
  </div>`;

  let extra = '';
  if (state.taken === true) {
    const length = curse ? ` ${curse.name} pèse sur vous pendant ${core.plural(Math.max(1, curse.combats), 'combat')} gagné${curse.combats > 1 ? 's' : ''}.` : '';
    extra = `<p class="card oss-rt-result" role="status">${core.esc(`${info.name} rejoint vos ${isRelic ? 'reliques' : 'affaires'}.${length}`)}</p>`;
  } else if (state.taken === false) {
    extra = '<p class="card oss-rt-result" role="status">Vous refermez le coffre sans y toucher.</p>';
  } else if (blocker && isRelic) {
    extra = `<section class="oss-rt-sec" aria-labelledby="oss-cur-room">
      <h2 class="oss-rt-sec-title" id="oss-cur-room">Faire de la place</h2>
      <p class="oss-rt-sec-hint">${core.esc(`Vos ${run.relicSlots} emplacements de relique sont pleins. Défaussez-en une pour prendre celle-ci, ou partez.`)}</p>
      ${relicRows(ctx, { act: 'oss-cur-discard', label: () => 'Défausser', armed: ui.arm, confirm: 'Défausser pour de bon' })}
    </section>`;
  }
  const active = curseList(ctx);
  const already = active && !decided ? `<section class="oss-rt-sec"><h2 class="oss-rt-sec-title">Déjà sur vous</h2>${active}</section>` : '';
  const head = screenHead('Un coffre maudit', 'Des chaînes noires ferment le couvercle. Ce qu’il contient se paie, mais pas en or.');
  // Deux issues de même poids avant la décision : pas de bouton principal.
  const bar = decided
    ? leave
    : `<button type="button" class="btn btn-ghost btn-lg oss-rt-bar-side" data-act="oss-cur-refuse">Partir</button>
      <button type="button" class="btn btn-secondary btn-lg" data-act="oss-cur-take"${blocker ? ' disabled' : ''}>Prendre les deux${blocker ? `<small>${core.esc(blocker)}</small>` : ''}</button>`;
  return routeScreen(ctx, 'cursed', `${head}${stage}${extra}${already}`, bar);
}

export const actions = {
  'oss-cur-take': (_el, core) => {
    const ok = session.act(core, R.resolveCursed, true);
    if (ok === false) core.toast('Impossible de prendre ce coffre.', { tone: 'bad' });
  },
  'oss-cur-refuse': (_el, core) => session.act(core, refuse),
  'oss-cur-discard': (el, core) => {
    const ui = routeUi(st(), 'cursed');
    const uid = el.dataset.uid;
    if (ui.arm !== uid) {
      ui.arm = uid;
      core.render();
      return;
    }
    ui.arm = null;
    session.act(core, R.discardRelic, uid);
  },
  'oss-cur-leave': (_el, core) => session.act(core, R.leaveNode),
};
