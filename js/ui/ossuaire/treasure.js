// L'Ossuaire, le Coffre (phase 'treasure') : une relique révélée (ou une page de grimoire si plus aucune
// relique n'est tirable). « Prendre » (takeTreasure) ou « Laisser » (leaveNode). Emplacements pleins : on
// défausse une relique sur place (deux touchers), ou on laisse le coffre.
//
//   render(ctx)   ctx = { core, s }
//   actions       oss-tr-take, oss-tr-discard (data-uid), oss-tr-leave
// État d'interface : s.ui.treasure = { key, arm } (routeUi).
import * as session from './session.js';
import { screenHead, offerCard } from './kit.js';
import { routeScreen, routeUi, offerBlocker, relicRows } from './reward.js';
import { run as R } from '../../ossuaire/index.js';

const st = () => session.state();

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const o = run.treasure;
  const ui = routeUi(s, 'treasure');
  const leave = (cls, label) => `<button type="button" class="btn ${cls} btn-lg" data-act="oss-tr-leave">${label}</button>`;
  if (!o) return routeScreen(ctx, 'treasure', screenHead('Un coffre', ''), leave('btn-primary', 'Continuer'));

  const info = R.offerInfo(o);
  const isRelic = o.kind === 'relic';
  const blocker = o.sold ? null : offerBlocker(run, o);
  const card = `<div class="oss-rt-feature">${offerCard(o, { note: blocker, key: 'treasure' })}</div>`;
  let extra = '';
  if (o.sold) {
    extra = `<p class="card oss-rt-result" role="status">${core.esc(isRelic ? `${info.name} rejoint vos reliques.` : `${info.name} : c’est noté dans votre grimoire.`)}</p>`;
  } else if (blocker && isRelic) {
    extra = `<section class="oss-rt-sec" aria-labelledby="oss-tr-room">
      <h2 class="oss-rt-sec-title" id="oss-tr-room">Faire de la place</h2>
      <p class="oss-rt-sec-hint">${core.esc(`Vos ${run.relicSlots} emplacements de relique sont pleins. Défaussez-en une pour prendre celle-ci, ou laissez le coffre.`)}</p>
      ${relicRows(ctx, { act: 'oss-tr-discard', label: () => 'Défausser', armed: ui.arm, confirm: 'Défausser pour de bon' })}
    </section>`;
  }
  const head = screenHead(
    'Un coffre',
    isRelic ? 'Le couvercle cède. Une relique repose dans la poussière.' : 'Le couvercle cède. Pas de relique, mais une page de grimoire intacte.',
  );
  const bar = o.sold
    ? leave('btn-primary', 'Continuer')
    : `${leave('btn-ghost oss-bar-side', 'Laisser')}
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-tr-take"${blocker ? ' disabled' : ''}>Prendre${blocker ? `<small>${core.esc(blocker)}</small>` : ''}</button>`;
  return routeScreen(ctx, 'treasure', `${head}${card}${extra}`, bar);
}

export const actions = {
  'oss-tr-take': (_el, core) => {
    const ok = session.act(core, R.takeTreasure);
    if (ok === false) core.toast('Impossible de prendre ce trésor.', { tone: 'bad' });
  },
  'oss-tr-discard': (el, core) => {
    const ui = routeUi(st(), 'treasure');
    const uid = el.dataset.uid;
    if (ui.arm !== uid) {
      ui.arm = uid;
      core.render();
      return;
    }
    ui.arm = null;
    session.act(core, R.discardRelic, uid);
  },
  'oss-tr-leave': (_el, core) => session.act(core, R.leaveNode),
};
