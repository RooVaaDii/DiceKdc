// L'Ossuaire, préparation de la descente : héritage (les six, verrouillés visibles avec leur condition), cercle
// (0 à cercleMax, contraintes cumulées), biome d'entrée s'il y en a plusieurs, puis « Descendre » en barre du bas.
// Le choix vit dans state().ui.prerun { heritage, cercle, startBiome } : revenir ici retrouve la dernière sélection
// (par défaut : l'héritage par défaut, le cercle le plus haut ouvert, le premier biome).
// Une descente en cours : « Descendre » demande confirmation (elle sera comptée comme une défaite).
// Actions : oss-pre-back, oss-pre-her, oss-pre-cercle (data-v : -1 | +1), oss-pre-biome, oss-pre-go, oss-pre-go-yes.
// Les biomes d'entrée sont les mêmes cartes qu'au Passeur : décor peint (art.js biomeArt, -sm), emblème à cheval.
import * as session from './session.js';
import { cercleBonus, heritageLock, infoAttrs, ossDie, relicChip, runeChip, screenHead } from './kit.js';
import * as ART from './art.js';
import { kwText } from './glossary.js';
import { BIOMES, CERCLES, CURSES, DEFAULT_HERITAGE, HERITAGES, MAX_CERCLE } from '../../ossuaire/content/index.js';
import { availableHeritages, availableStartBiomes } from '../../ossuaire/core/meta.js';
import { START_FIOLES, START_GOLD, START_HP } from '../../ossuaire/core/run.js';

const draw = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

/** Choix courant, corrigé si la méta a changé (héritage plus jouable, cercle fermé…). */
function choice(s) {
  const meta = s.meta;
  const playable = availableHeritages(meta).map((h) => h.id);
  const biomes = availableStartBiomes(meta);
  const cmax = Math.min(MAX_CERCLE, meta.cercleMax ?? 0, CERCLES.length - 1);
  const ui = (s.ui.prerun ??= {});
  if (!playable.includes(ui.heritage)) ui.heritage = playable.includes(DEFAULT_HERITAGE) ? DEFAULT_HERITAGE : playable[0] ?? DEFAULT_HERITAGE;
  if (!Number.isInteger(ui.cercle) || ui.cercle > cmax || ui.cercle < 0) ui.cercle = cmax;
  if (!biomes.includes(ui.startBiome)) ui.startBiome = biomes[0];
  return { ui, playable, biomes, cmax };
}

const signed = (core, n, unit) => `${n > 0 ? '+' : '−'}${core.fmt(Math.abs(n))} ${unit}`;

function heritageDetail(core, def) {
  const deltas = [];
  if (def.hpDelta) deltas.push(signed(core, def.hpDelta, 'PV max'));
  if (def.goldDelta) deltas.push(signed(core, def.goldDelta, 'or'));
  if (def.fiolesDelta) deltas.push(signed(core, def.fiolesDelta, Math.abs(def.fiolesDelta) > 1 ? 'fioles' : 'fiole'));
  const start = `${START_HP + (def.hpDelta ?? 0)} PV, ${START_GOLD + (def.goldDelta ?? 0)} or, ${START_FIOLES + (def.fiolesDelta ?? 0)} fioles`;
  const kit = [
    ...def.relics.map((id, i) => relicChip({ uid: '', defId: id, counter: 0 }, { name: true, key: `hr${i}` })),
    ...def.runes.map((id, i) => runeChip(id, i, { name: true, key: `hu${i}` })),
  ].join('');
  return `<div class="oss-her-detail">
    <p class="oss-her-desc">${kwText(def.desc)}</p>
    <div class="oss-her-dice" aria-label="Les six dés de départ">${def.dice.map((d, i) => ossDie({ defId: d }, { size: 'sm', tag: 'button', key: `hd${i}`, attrs: infoAttrs('die', d) })).join('')}</div>
    ${kit ? `<div class="oss-her-kit">${kit}</div>` : ''}
    <p class="oss-her-start">Au départ : ${core.esc(start)}${deltas.length ? ` (${core.esc(deltas.join(', '))})` : ''}.</p>
  </div>`;
}

function heritages(core, s, ui, playable) {
  const all = Object.values(HERITAGES);
  const list = [...all.filter((h) => playable.includes(h.id)), ...all.filter((h) => !playable.includes(h.id))];
  return `<section class="oss-pre-sec" aria-labelledby="oss-pre-her">
    <h2 id="oss-pre-her" class="oss-sec-title">Héritage</h2>
    <p class="oss-sec-hint">Vos six dés de départ, votre kit et votre style.</p>
    <ul class="oss-her-list">
      ${list.map((h) => {
        const open = playable.includes(h.id);
        const on = open && h.id === ui.heritage;
        const wins = s.meta.heritageWins?.[h.id] ?? 0;
        const sub = open ? h.flavor : heritageLock(s.meta, h.id);
        const attrs = open ? `data-act="oss-pre-her" data-id="${core.esc(h.id)}" aria-pressed="${on}"` : `${infoAttrs('heritage', h.id)} aria-label="${core.esc(`${h.name}, verrouillé. ${sub}`)}"`;
        return `<li class="oss-her${on ? ' is-on' : ''}${open ? '' : ' is-locked'}" data-key="her-${core.esc(h.id)}">
          <button class="oss-her-btn" type="button" ${attrs}>
            <span class="oss-her-crest" aria-hidden="true">${draw(ART.heritagePortrait, h.id, { size: 52, unknown: !open }) || draw(ART.heritageCrest, h.id, { size: 40 })}</span>
            <span class="oss-her-txt"><b>${core.esc(h.name)}</b><span>${core.esc(sub)}</span></span>
            ${open ? (wins ? `<span class="oss-her-wins num" aria-label="${wins} victoire${wins > 1 ? 's' : ''}">${core.ico('crown')}${wins}</span>` : '') : core.ico('lock', 'oss-her-lock')}
          </button>
          ${on ? heritageDetail(core, h) : ''}
        </li>`;
      }).join('')}
    </ul>
  </section>`;
}

function cercles(core, ui, cmax) {
  if (cmax <= 0) {
    return `<section class="oss-pre-sec" aria-labelledby="oss-pre-cer">
      <h2 id="oss-pre-cer" class="oss-sec-title">Cercle</h2>
      <p class="oss-sec-hint">Aucun cercle ouvert. Gagnez une descente pour ouvrir le premier : chaque cercle ajoute une contrainte et rapporte plus de cendres.</p>
    </section>`;
  }
  const c = ui.cercle;
  const bonus = cercleBonus(c);
  const rules = CERCLES.slice(1, c + 1).map((x) => `<li${x.level === c ? ' class="is-now"' : ''}><span class="num">${x.level}</span><span>${kwText(x.desc)}</span></li>`).join('');
  const next = cmax < MAX_CERCLE ? `Gagnez au cercle ${cmax} pour ouvrir le cercle ${cmax + 1}.` : 'Tous les cercles sont ouverts.';
  return `<section class="oss-pre-sec" aria-labelledby="oss-pre-cer">
    <h2 id="oss-pre-cer" class="oss-sec-title">Cercle</h2>
    <div class="oss-cercle-step" role="group" aria-label="Cercle de difficulté">
      <button class="icon-btn" type="button" data-act="oss-pre-cercle" data-v="-1" ${c <= 0 ? 'disabled' : ''} aria-label="Cercle plus bas">${core.ico('minus')}</button>
      <button class="oss-cercle-now" type="button" ${infoAttrs('cercle', c)}>
        <b>${c ? `Cercle ${c}` : 'Sans cercle'}</b><span>${core.esc(c ? CERCLES[c].name : 'La descente, sans contrainte')}</span>
      </button>
      <button class="icon-btn" type="button" data-act="oss-pre-cercle" data-v="1" ${c >= cmax ? 'disabled' : ''} aria-label="Cercle plus haut">${core.ico('plus')}</button>
    </div>
    ${rules ? `<ol class="oss-cercle-list">${rules}</ol>` : ''}
    <p class="oss-sec-hint">${bonus > 1 ? `Cendres gagnées : +${core.fmt(Math.round((bonus - 1) * 100))} %. ` : ''}${core.esc(next)}</p>
  </section>`;
}

function startBiomes(core, ui, biomes) {
  if (biomes.length < 2) return '';
  return `<section class="oss-pre-sec" aria-labelledby="oss-pre-bio">
    <h2 id="oss-pre-bio" class="oss-sec-title">Entrée</h2>
    <div class="oss-biome-list">
      ${biomes.map((id) => {
        const b = BIOMES[id];
        const rule = b.rule;
        const tint = draw(ART.biomeTint, id) || b.tint;
        return `<button class="oss-biome${id === ui.startBiome ? ' is-on' : ''}" type="button" data-act="oss-pre-biome" data-id="${core.esc(id)}" aria-pressed="${id === ui.startBiome}" data-key="sb-${core.esc(id)}" style="--oss-tint:${core.esc(tint)}">
          <span class="oss-biome-pic" aria-hidden="true">${draw(ART.biomeArt, id, { size: 'sm' })}</span>
          <span class="oss-biome-emb" aria-hidden="true">${draw(ART.biomeEmblem, id, { size: 40 })}</span>
          <span class="oss-biome-txt"><b>${core.esc(b.name)}</b><span>${kwText(b.desc, { inert: true })}</span>
            <span class="oss-biome-rule">${rule ? `<b>${core.esc(rule.name)}.</b> ${kwText(rule.desc, { inert: true })}${rule.curse ? ` ${kwText(`Malédiction permanente : ${CURSES[rule.curse]?.name ?? rule.curse}.`, { inert: true })}` : ''}` : 'Pas de règle particulière.'}</span>
          </span>
        </button>`;
      }).join('')}
    </div>
  </section>`;
}

export function render({ core, s }) {
  const { ui, playable, biomes, cmax } = choice(s);
  const her = HERITAGES[ui.heritage]?.name ?? 'Sans héritage';
  const sum = `${her}, ${ui.cercle > 0 ? `cercle ${ui.cercle}` : 'sans cercle'}${biomes.length > 1 ? `, par ${BIOMES[ui.startBiome]?.name ?? ''}` : ''}`;
  return `<main class="screen oss oss-prerun" data-oss-screen="prerun" data-key="oss-prerun">
    ${screenHead('Préparer la descente', 'Choisissez qui descend, et à quel cercle.', { back: 'oss-pre-back', backLabel: 'Retour à l’accueil' })}
    ${heritages(core, s, ui, playable)}
    ${cercles(core, ui, cmax)}
    ${startBiomes(core, ui, biomes)}
    <div class="action-bar oss-foot">
      <button class="btn btn-primary btn-lg" type="button" data-act="oss-pre-go">Descendre<small>${core.esc(sum)}</small></button>
    </div>
  </main>`;
}

function start(core) {
  const s = session.state();
  const { ui, biomes } = choice(s);
  session.startRun(core, {
    heritage: ui.heritage,
    cercle: ui.cercle,
    startBiome: biomes.length > 1 ? ui.startBiome : undefined,
  });
}

export const actions = {
  'oss-pre-back': (_el, core) => session.go(core, 'home'),
  'oss-pre-her': (el, core) => {
    const s = session.state();
    if (!availableHeritages(s.meta).some((h) => h.id === el.dataset.id)) return;
    choice(s).ui.heritage = el.dataset.id;
    core.render();
  },
  'oss-pre-cercle': (el, core) => {
    const s = session.state();
    const { ui, cmax } = choice(s);
    ui.cercle = Math.max(0, Math.min(cmax, ui.cercle + (Number(el.dataset.v) || 0)));
    core.render();
  },
  'oss-pre-biome': (el, core) => {
    const s = session.state();
    const { ui, biomes } = choice(s);
    if (biomes.includes(el.dataset.id)) ui.startBiome = el.dataset.id;
    core.render();
  },
  'oss-pre-go': (_el, core) => {
    const run = session.state().run;
    if (!run || session.ended(run)) return start(core);
    const lost = run.cendres > 1 ? ` Les ${core.fmt(run.cendres)} cendres que vous portez sont perdues.` : run.cendres === 1 ? ' La cendre que vous portez est perdue.' : '';
    core.openModal(
      `<h2 class="sheet-title">Une descente est en cours</h2>
      <p class="sheet-text">En commencer une nouvelle l’abandonne : elle compte comme une défaite.${core.esc(lost)}</p>
      <div class="sheet-actions row-2">
        <button class="btn btn-secondary" type="button" data-act="close">Garder</button>
        <button class="btn btn-danger" type="button" data-act="oss-pre-go-yes">Abandonner et descendre</button>
      </div>`,
      'oss-sheet confirm'
    );
  },
  'oss-pre-go-yes': (_el, core) => start(core),
};
