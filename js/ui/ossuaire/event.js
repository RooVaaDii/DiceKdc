// L'Ossuaire, l'Autel (phase 'event') : un texte, deux ou trois choix avec leur conséquence en clair
// (resolveEvent), puis le résultat et « Continuer » (leaveNode). Le dernier choix du registre
// (« Passer son chemin ») est toujours disponible : l'écran a donc toujours une sortie.
//
// En tête : la vignette peinte de l'évènement (kit scenePlate, cadre 'panel' de l'hôte dessiné dans after).
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-ev-choose (data-i), oss-ev-leave
import * as session from './session.js';
import { scenePlate, screenHead } from './kit.js';
import { drawFrames } from '../art.js';
import { routeScreen } from './reward.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const state = run.event;
  const def = state ? C.EVENTS[state.eventId] : null;
  const leave = '<button type="button" class="btn btn-primary btn-lg" data-act="oss-ev-leave">Continuer</button>';
  if (!state || !def) return routeScreen(ctx, 'event', screenHead('Un autel', ''), leave);

  const text = `<p class="oss-rt-lede">${kwText(def.text ?? '')}</p>`;
  const scene = scenePlate(`event-${state.eventId}`);
  if (state.result !== null) {
    const body = `${scene}${screenHead(def.title, '')}${text}
      <p class="card oss-rt-result" role="status">${kwText(state.result)}</p>`;
    return routeScreen(ctx, 'event', body, leave);
  }
  const choices = def.choices
    .map((c, i) => {
      let ok = true;
      try {
        ok = c.available ? !!c.available(run) : true;
      } catch {
        ok = false;
      }
      return `<li><button type="button" class="card oss-rt-choice" data-act="oss-ev-choose" data-i="${i}" data-key="ev-${i}"${ok ? '' : ' disabled'}>
        <span class="oss-rt-choice-name">${core.esc(c.label)}</span>
        <span class="oss-rt-choice-desc">${kwText(c.hint ?? '', { inert: true })}</span>
        ${ok ? '' : '<span class="oss-rt-choice-meta">Impossible pour l’instant.</span>'}
      </button></li>`;
    })
    .join('');
  const body = `${scene}${screenHead(def.title, '')}${text}
    <section class="oss-rt-sec" aria-label="Choix"><ul class="oss-rt-choices">${choices}</ul></section>`;
  return routeScreen(ctx, 'event', body);
}

/** Dessine le cadre de la vignette à sa taille (drawFrames le suit quand elle change). */
export function after() {
  const root = document.querySelector('#app .oss-event');
  if (root) drawFrames(root);
}

export const actions = {
  'oss-ev-choose': (el, core) => session.act(core, R.resolveEvent, Number(el.dataset.i)),
  'oss-ev-leave': (_el, core) => session.act(core, R.leaveNode),
};
