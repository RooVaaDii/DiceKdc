// L'Ossuaire, le Sanctuaire (phase 'sanctuary') : un seul choix parmi trois (sanctuaryChoose) — soin,
// purification des malédictions de run, fiole de plus — chacun chiffré pour l'état actuel. Après : le
// résultat, puis « Continuer ». Avant : « Partir sans prier » (leaveNode).
//
// En tête : la vignette peinte du sanctuaire (kit scenePlate, cadre dessiné dans after).
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-san-choose (data-choice), oss-san-leave
import * as session from './session.js';
import { scenePlate, screenHead } from './kit.js';
import { drawFrames } from '../art.js';
import { routeScreen, curseList } from './reward.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

function options(core, run) {
  const ratio = R.SANCTUARY_HEAL_RATIO;
  const heal = Math.ceil(run.maxHp * ratio);
  const missing = run.maxHp - run.hp;
  const gained = Math.min(heal, missing);
  const curses = (run.runCurses ?? []).filter((c) => c.combatsLeft > 0);
  const { charges, max } = run.fioles;
  const pct = Math.round(ratio * 100);
  return [
    {
      id: 'heal',
      name: 'Prier pour guérir',
      effect: missing <= 0
        ? `Soigne ${pct} % de vos PV max. Vos PV sont déjà au maximum.`
        : `Soigne ${pct} % de vos PV max : +${gained} PV (${run.hp} → ${run.hp + gained} sur ${run.maxHp}).`,
      blocked: null,
    },
    {
      id: 'purge',
      name: 'Prier pour être lavé',
      effect: curses.length === 0
        ? 'Lève toutes vos malédictions de descente.'
        : `Lève ${curses.length === 1 ? 'votre malédiction' : `vos ${curses.length} malédictions`} de descente : ${curses
          .map((c) => C.RUN_CURSES[c.defId]?.name ?? c.defId)
          .join(', ')}.`,
      blocked: curses.length === 0 ? 'Aucune malédiction ne pèse sur vous.' : null,
    },
    {
      id: 'fiole',
      name: 'Remplir une fiole',
      effect: `Une fiole de plus, et pleine : ${charges} sur ${max} → ${charges + 1} sur ${max + 1}.`,
      blocked: null,
    },
  ];
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const state = run.sanctuary;
  const head = `${scenePlate('sanctuaire')}${screenHead('Un sanctuaire', 'Une niche taillée dans la craie, une flamme qui ne vacille pas. On n’y prie qu’une fois.')}`;
  if (!state) return routeScreen(ctx, 'sanctuary', head, '<button type="button" class="btn btn-primary btn-lg" data-act="oss-san-leave">Continuer</button>');
  const used = state.used;
  const items = options(core, run)
    .map((o) => {
      const chosen = used === o.id;
      const disabled = used !== null || o.blocked !== null;
      const meta = chosen ? 'Choisi' : used === null && o.blocked ? o.blocked : '';
      return `<li><button type="button" class="card oss-rt-choice" data-act="oss-san-choose" data-choice="${o.id}" data-key="san-${o.id}"
        data-state="${chosen ? 'chosen' : used !== null ? 'forgone' : o.blocked ? 'blocked' : 'open'}"${disabled ? ' disabled' : ''}>
        <span class="oss-rt-choice-name">${core.esc(o.name)}</span>
        <span class="oss-rt-choice-desc">${kwText(o.effect, { inert: true })}</span>
        ${meta ? `<span class="oss-rt-choice-meta">${core.esc(meta)}</span>` : ''}
      </button></li>`;
    })
    .join('');
  const curses = used === null ? curseList(ctx) : '';
  const body = `${head}
    ${curses ? `<div class="oss-rt-subsec">${curses}</div>` : ''}
    <section class="oss-rt-sec" aria-label="Un seul choix"><ul class="oss-rt-choices">${items}</ul></section>
    ${state.result ? `<p class="card oss-rt-result" role="status">${kwText(state.result)}</p>` : ''}`;
  const bar = used !== null
    ? '<button type="button" class="btn btn-primary btn-lg" data-act="oss-san-leave">Continuer</button>'
    : '<button type="button" class="btn btn-secondary btn-lg" data-act="oss-san-leave">Partir sans prier</button>';
  return routeScreen(ctx, 'sanctuary', body, bar);
}

/** Dessine le cadre de la vignette à sa taille. */
export function after() {
  const root = document.querySelector('#app .oss-sanctuary');
  if (root) drawFrames(root);
}

export const actions = {
  'oss-san-choose': (el, core) => {
    const ok = session.act(core, R.sanctuaryChoose, el.dataset.choice);
    if (ok === false) core.toast('Ce vœu ne peut pas être exaucé.', { tone: 'bad' });
  },
  'oss-san-leave': (_el, core) => session.act(core, R.leaveNode),
};
