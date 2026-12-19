// L'Ossuaire, l'Autel (phase 'event') : un texte, deux ou trois choix avec leur conséquence en clair
// (resolveEvent), puis le résultat et « Continuer » (leaveNode). Le dernier choix du registre
// (« Passer son chemin ») est toujours disponible : l'écran a donc toujours une sortie.
//
// Tableau dans la salle (DECISIONS-DECORS.md, variante A) : le décor du biome couvre l'écran ; la vignette peinte de
// l'évènement (kit scenePlate, cadre 'panel' de l'hôte dessiné dans after) y est accrochée au centre ; le texte et les
// choix, puis le résultat et « Continuer », sont dans une feuille du bas (css/ossuaire-decor.css, .oss-ev-*).
//
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-ev-choose (data-i), oss-ev-leave
import * as session from './session.js';
import { hud, scenePlate, screenHead } from './kit.js';
import { drawFrames } from '../art.js';
import { art } from './reward.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

/**
 * Racine de l'Autel (DECISIONS-DECORS.md, variante A) : le décor du biome couvre l'écran (voilé), la scène de
 * l'évènement y est accrochée dans un cadre, au centre ; le texte et les choix montent dans une feuille du bas, qui
 * défile seule si elle est longue. `bar` : la barre du bas (résultat : « Continuer »), dans la feuille.
 */
function hall(ctx, eventId, body, bar = '') {
  const { core, s } = ctx;
  const biome = s.run.map.biome;
  const wall = art('biomeArt', biome, { size: 'lg' });
  const scene = eventId ? scenePlate(`event-${eventId}`) : '';
  return `<main class="screen oss oss-route oss-event oss-ev-hall" data-oss-screen="event">
    <div class="oss-ev-wall oss-dc" data-biome="${core.esc(biome)}" aria-hidden="true"><span class="oss-dc-bg">${wall}</span></div>
    ${hud(ctx, { compact: true })}
    <div class="oss-ev-stage">${scene}</div>
    <section class="oss-ev-sheet${bar ? ' has-bar' : ''}" data-key="ev-sheet">
      ${body}
      ${bar ? `<div class="action-bar oss-foot oss-rt-bar">${bar}</div>` : ''}
    </section>
  </main>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const state = run.event;
  const def = state ? C.EVENTS[state.eventId] : null;
  const leave = '<button type="button" class="btn btn-primary btn-lg" data-act="oss-ev-leave">Continuer</button>';
  if (!state || !def) return hall(ctx, null, screenHead('Un autel', ''), leave);

  const text = `<p class="oss-rt-lede">${kwText(def.text ?? '')}</p>`;
  if (state.result !== null) {
    const body = `${screenHead(def.title, '')}${text}
      <p class="card oss-rt-result" role="status">${kwText(state.result)}</p>`;
    return hall(ctx, state.eventId, body, leave);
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
  const body = `${screenHead(def.title, '')}${text}
    <section class="oss-rt-sec" aria-label="Choix"><ul class="oss-rt-choices">${choices}</ul></section>`;
  return hall(ctx, state.eventId, body);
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
