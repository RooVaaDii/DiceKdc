// L'Ossuaire, le Passeur (fin de biome, phase 'passeur') : déposer les cendres portées dans la banque de la Chapelle
// (gardées sur soi, elles sont perdues à la mort), puis choisir le biome suivant (deux liens, un seul avant le Puits).
// Le moteur remplit les fioles au départ (chooseNextBiome) ; le gardien a déjà rendu tous les PV (finishCombat).
// Barre du bas : « Descendre vers … » (principal). Partir sans avoir déposé demande confirmation.
// Chaque biome proposé montre son décor peint (art.js biomeArt, -sm) en bandeau, son emblème à cheval dessus.
// Choix courant : state().ui.passeur { pick }. Actions : oss-pass-deposit, oss-pass-pick (data-id),
// oss-pass-go, oss-pass-go-yes (data-deposit : 1 = déposer d'abord).
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon, hud, infoAttrs, roman, screenHead } from './kit.js';
import * as ART from './art.js';
import { kwText } from './glossary.js';
import { BIOMES, CURSES } from '../../ossuaire/content/index.js';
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

function deposit(core, s) {
  const run = s.run;
  const bank = s.meta.cendresBank;
  if (run.cendres <= 0) {
    const just = s.ui.passeur?.deposited;
    return `<section class="oss-pass-dep is-empty" aria-labelledby="oss-pass-dep">
      <h2 id="oss-pass-dep" class="oss-sec-title">Vos cendres</h2>
      <p>${just ? `<span class="num">${core.fmt(just)}</span> ${just > 1 ? 'cendres déposées' : 'cendre déposée'}. ` : 'Vous ne portez aucune cendre. '}La Chapelle en garde <span class="num">${core.fmt(bank)}</span>.</p>
    </section>`;
  }
  return `<section class="oss-pass-dep" aria-labelledby="oss-pass-dep">
    <h2 id="oss-pass-dep" class="oss-sec-title">Vos cendres</h2>
    <p class="oss-pass-carry">${cendreIcon()}<span class="num">${core.fmt(run.cendres)}</span><span>sur vous</span></p>
    <p class="oss-sec-hint">Déposées ici, elles rejoignent la banque de la Chapelle pour de bon. Gardées sur vous, elles sont perdues si vous mourez.</p>
    <button class="btn btn-secondary btn-block" type="button" data-act="oss-pass-deposit">Déposer ${ashes(core, run.cendres)}</button>
  </section>`;
}

function biomeCard(core, run, id, on) {
  const b = BIOMES[id];
  if (!b) return '';
  const rule = b.rule;
  const tint = draw(ART.biomeTint, id) || b.tint;
  return `<li data-key="nb-${core.esc(id)}">
    <button class="oss-biome${on ? ' is-on' : ''}" type="button" data-act="oss-pass-pick" data-id="${core.esc(id)}" aria-pressed="${on}" style="--oss-tint:${core.esc(tint)}">
      <span class="oss-biome-pic" aria-hidden="true">${draw(ART.biomeArt, id, { size: 'sm' })}</span>
      <span class="oss-biome-emb" aria-hidden="true">${draw(ART.biomeEmblem, id, { size: 40 })}</span>
      <span class="oss-biome-txt">
        <span class="oss-biome-k">${roman(b.tier)}, biome ${run.biomeIndex + 2} sur ${BIOME_COUNT}</span>
        <b>${core.esc(b.name)}</b><span>${kwText(b.desc, { inert: true })}</span>
        <span class="oss-biome-rule">${rule ? `<b>${core.esc(rule.name)}.</b> ${kwText(rule.desc, { inert: true })}${rule.curse ? ` ${kwText(`Malédiction permanente : ${CURSES[rule.curse]?.name ?? rule.curse}.`, { inert: true })}` : ''}` : 'Pas de règle particulière.'}</span>
      </span>
    </button>
    <button class="oss-biome-more" type="button" ${infoAttrs('biome', id)} aria-label="Détail de ${core.esc(b.name)}">${core.ico('info')}</button>
  </li>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const here = BIOMES[run.map.biome];
  const { next, ui } = pickOf(s);
  const target = ui.pick ? BIOMES[ui.pick] : null;
  const f = run.fioles;
  return `<main class="screen oss oss-passeur" data-oss-screen="passeur" data-key="oss-passeur">
    ${hud(ctx)}
    <div class="oss-pass-top">
      <span class="oss-pass-who" aria-hidden="true">${draw(ART.npcPortrait, 'passeur', { size: 92 })}</span>
      ${screenHead('Le Passeur', `${here?.name ?? ''} : le gardien est tombé. Une barque attend sur l’eau noire ; le Passeur garde ce qu’on lui confie et mène plus bas.`)}
    </div>
    ${deposit(core, s)}
    <section class="oss-pre-sec" aria-labelledby="oss-pass-next">
      <h2 id="oss-pass-next" class="oss-sec-title">${next.length > 1 ? 'Choisissez la suite' : 'La suite'}</h2>
      ${next.length === 1 && BIOMES[next[0]]?.tier === BIOME_COUNT ? '<p class="oss-sec-hint">Le dernier biome. Son gardien vaincu, la descente est gagnée.</p>' : ''}
      <ul class="oss-biome-list">${next.map((id) => biomeCard(core, run, id, id === ui.pick)).join('')}</ul>
      <p class="oss-sec-hint">${f.charges < f.max ? `Vos fioles seront remplies pour la traversée (${f.charges} → ${f.max}).` : 'Vos fioles sont pleines.'}</p>
    </section>
    <div class="action-bar oss-foot">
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
