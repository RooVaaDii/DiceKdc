// L'Ossuaire, le Passeur (fin de biome, phase 'passeur') : déposer les cendres portées dans la banque de la Chapelle
// (gardées sur soi, elles sont perdues à la mort), puis choisir le biome suivant (deux liens, un seul avant le Puits).
// Le moteur remplit les fioles au départ (chooseNextBiome) ; le gardien a déjà rendu tous les PV (finishCombat).
// Barre du bas : « Descendre vers … » (principal). Partir sans avoir déposé demande confirmation.
// En tête : le portrait du Passeur, les cendres portées et « Déposer ». Puis les biomes proposés en bandes pleine
// largeur, l'une au-dessus de l'autre (DECISIONS-DECORS.md, variante B dans l'autre sens) : le décor peint (art.js
// biomeArt), et dans son centre libre, sur un halo, le palier, le nom et la règle ; la bande choisie s'entoure de
// rouille ; ⓘ ouvre la fiche du biome (description, règle en entier). Après le choix, l'entrée du biome (entry.js).
// Choix courant : state().ui.passeur { pick }. Actions : oss-pass-deposit, oss-pass-pick (data-id),
// oss-pass-go, oss-pass-go-yes (data-deposit : 1 = déposer d'abord).
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon, hud, infoAttrs } from './kit.js';
import * as ART from './art.js';
import { BIOMES } from '../../ossuaire/content/index.js';
import { chooseNextBiome, depositCendres } from '../../ossuaire/core/run.js';

/** « 1 cendre », « 3 cendres ». */
const ashes = (core, n) => `${core.fmt(n)} cendre${n > 1 ? 's' : ''}`;

const draw = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

function pickOf(s) {
  const next = BIOMES[s.run.map.biome]?.next ?? [];
  const ui = (s.ui.passeur ??= {});
  if (!next.includes(ui.pick)) ui.pick = next.length === 1 ? next[0] : null;
  return { next, ui };
}

/** En tête : le portrait du Passeur, son nom, les cendres portées et le dépôt (ou ce que garde la Chapelle). */
function top(core, s) {
  const run = s.run;
  const bank = s.meta.cendresBank;
  const just = s.ui.passeur?.deposited;
  const carry = run.cendres > 0
    ? `${cendreIcon()}<span><span class="num">${core.fmt(run.cendres)}</span> sur vous, perdues si vous mourez</span>`
    : `${cendreIcon()}<span>${just ? `${core.fmt(just)} déposée${just > 1 ? 's' : ''}. ` : ''}La Chapelle en garde <span class="num">${core.fmt(bank)}</span></span>`;
  return `<header class="oss-pass-top">
    <span class="oss-pass-who" aria-hidden="true">${draw(ART.npcPortrait, 'passeur', { size: 56 })}</span>
    <div class="oss-pass-id">
      <h1 class="oss-pass-title">Le Passeur</h1>
      <p class="oss-pass-carry">${carry}</p>
    </div>
    ${run.cendres > 0 ? `<button class="btn btn-secondary oss-pass-deposit" type="button" data-act="oss-pass-deposit" aria-label="Déposer ${ashes(core, run.cendres)} à la Chapelle">Déposer</button>` : ''}
  </header>`;
}

/** Un biome proposé : une bande pleine largeur, son décor ; dans son centre libre, le palier, le nom et la règle. */
function door(core, id, on) {
  const b = BIOMES[id];
  if (!b) return '';
  const rule = b.rule ? `Règle : ${b.rule.name}` : 'Pas de règle particulière';
  const dots = `<span class="oss-dc-dots" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i${i <= b.tier ? ' class="is-on"' : ''}></i>`).join('')}</span>`;
  return `<li data-key="nb-${core.esc(id)}">
    <button class="oss-pass-door oss-dc" type="button" data-act="oss-pass-pick" data-id="${core.esc(id)}" aria-pressed="${on}" data-oss-decor data-biome="${core.esc(id)}"
      aria-label="${core.esc(`${b.name}, palier ${b.tier} sur ${BIOME_COUNT}. ${rule}.`)}">
      <span class="oss-dc-bg" aria-hidden="true">${draw(ART.biomeArt, id, { size: 'lg' })}</span>
      <span class="oss-dc-ctr" aria-hidden="true">
        <span class="oss-dc-halo" data-oss-veil="halo"></span>
        <span class="oss-dc-k">Palier ${b.tier}${dots}</span>
        <span class="oss-dc-t">${core.esc(b.name)}</span>
        <span class="oss-pass-rule">${core.esc(rule)}</span>
      </span>
    </button>
    <button class="oss-pass-more" type="button" ${infoAttrs('biome', id)} aria-label="Détail de ${core.esc(b.name)}">${core.ico('info')}</button>
  </li>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const { next, ui } = pickOf(s);
  const target = ui.pick ? BIOMES[ui.pick] : null;
  const f = run.fioles;
  const last = next.length === 1 && BIOMES[next[0]]?.tier === BIOME_COUNT;
  const note = last
    ? 'Le dernier biome. Son gardien vaincu, la descente est gagnée.'
    : f.charges < f.max ? `Vos fioles seront remplies pour la traversée (${f.charges} → ${f.max}).` : '';
  return `<main class="screen oss oss-passeur" data-oss-screen="passeur" data-key="oss-passeur">
    ${hud(ctx, { compact: true })}
    ${top(core, s)}
    <ul class="oss-pass-doors" style="--n:${Math.max(1, next.length)}" aria-label="${next.length > 1 ? 'Choisissez la suite' : 'La suite'}">${next.map((id) => door(core, id, id === ui.pick)).join('')}</ul>
    <div class="action-bar oss-foot">
      ${note ? `<p class="oss-pass-note">${core.esc(note)}</p>` : ''}
      <button class="btn btn-primary btn-lg" type="button" data-act="oss-pass-go" ${target ? '' : 'disabled'}>${target ? `Descendre vers ${core.esc(target.name)}` : 'Choisissez un biome'}</button>
    </div>
  </main>`;
}

function leave(core, depositFirst) {
  const s = session.state();
  const { ui } = pickOf(s);
  if (!ui.pick) return;
  core.closeModal();
  const id = ui.pick;
  s.ui.passeur = {};
  session.act(core, (run, biome, dep) => {
    if (dep && run.cendres > 0) depositCendres(run, s.meta);
    chooseNextBiome(run, biome);
  }, id, depositFirst);
}

export const actions = {
  'oss-pass-deposit': (_el, core) => {
    const s = session.state();
    const n = s.run?.cendres ?? 0;
    if (n <= 0) return;
    (s.ui.passeur ??= {}).deposited = n;
    session.act(core, depositCendres, s.meta);
    core.toast(`${ashes(core, n)} ${n > 1 ? 'déposées' : 'déposée'}`, { tone: 'good', sub: `La Chapelle en garde ${core.fmt(s.meta.cendresBank)}.` });
  },
  'oss-pass-pick': (el, core) => {
    const s = session.state();
    const { next, ui } = pickOf(s);
    if (next.includes(el.dataset.id)) ui.pick = el.dataset.id;
    core.render();
  },
  'oss-pass-go': (_el, core) => {
    const s = session.state();
    const { ui } = pickOf(s);
    if (!ui.pick) return;
    if (s.run.cendres <= 0) return leave(core, false);
    core.openModal(
      `<h2 class="sheet-title">Partir sans déposer ?</h2>
      <p class="sheet-text">Vous portez ${ashes(core, s.run.cendres)}. Si vous mourez plus bas, ${s.run.cendres > 1 ? 'elles sont perdues' : 'elle est perdue'}.</p>
      <div class="sheet-actions">
        <button class="btn btn-primary btn-block" type="button" data-act="oss-pass-go-yes" data-deposit="1">Déposer et descendre</button>
        <button class="btn btn-secondary btn-block" type="button" data-act="oss-pass-go-yes" data-deposit="0">Les garder sur moi</button>
      </div>`,
      'oss-sheet confirm'
    );
  },
  'oss-pass-go-yes': (el, core) => leave(core, el.dataset.deposit === '1'),
};
