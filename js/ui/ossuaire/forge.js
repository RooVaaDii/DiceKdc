// L'Ossuaire, la Forge (phase 'forge'), deux ateliers :
//   - Regraver : toucher une face d'un dé, puis la valeur à graver (1 à 6), puis « Graver » (forgeSetFace).
//   - Incruster : choisir l'un des traits proposés (forge.traitOffers), puis le dé qui le reçoit, puis
//     « Incruster » (forgeApplyTrait ; un trait déjà présent est remplacé).
// Deux gravures par visite, face ou trait (forgeUsesLeft) ; la seconde coûte plus cher (forgePrice, forgeTraitPrice). Rien ne se paie d'un seul
// toucher : la barre du bas porte l'action prête, ou « Quitter la forge ».
//
//   render(ctx)   ctx = { core, s }
//   actions       oss-forge-tab, oss-forge-face, oss-forge-value, oss-forge-trait, oss-forge-tdie,
//                 oss-forge-do, oss-forge-leave
// État d'interface : s.ui.forge = { key, tab: 'face'|'trait', slot, face, value, trait, tslot } (routeUi).
import * as session from './session.js';
import { screenHead, infoAttrs, ossDie } from './kit.js';
import { routeScreen, routeUi, dieFaces, dieName, traitName, art } from './reward.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

const st = () => session.state();
const VALUES = [1, 2, 3, 4, 5, 6];
const faceWord = (v) => (v === 0 ? 'Joker' : `un ${v}`);
/** Une face nue (dé d'os du kit : Joker dessiné par le kit), sans trait ni liseré : le bouton porte le libellé. */
const plainFace = (v) => ossDie({ defId: 'os', value: v }, { size: 'sm' });

/** Gravures qu'il reste ici, dites avant les ateliers. */
function leftLine(core, left) {
  return `<p class="oss-rt-forge-left" data-key="left" role="status">${core.esc(left > 0 ? `Encore ${left} gravure${left > 1 ? 's' : ''} dans cette forge, face ou trait.` : 'Plus de gravure ici. La prochaine forge vous en rendra.')}</p>`;
}

function tabs(ctx, ui) {
  const { core, s } = ctx;
  const run = s.run;
  const n = run.forge?.traitOffers?.length ?? 0;
  const tab = (id, label, sub) => `<button type="button" role="tab" data-act="oss-forge-tab" data-tab="${id}" aria-selected="${ui.tab === id ? 'true' : 'false'}">${label}<small>${core.esc(sub)}</small></button>`;
  return `<div class="seg oss-rt-forge-tabs" role="tablist" aria-label="Atelier">
    ${tab('face', 'Regraver', `${R.forgePrice(run)} or la face`)}
    ${tab('trait', 'Incruster', n > 0 ? `${n} trait${n > 1 ? 's' : ''} proposé${n > 1 ? 's' : ''}` : 'aucun trait')}
  </div>`;
}

/** Atelier de regravure : chaque dé, ses 6 faces en boutons ; l'enclume sous le dé choisi. */
function faceShop(ctx, ui) {
  const { core, s } = ctx;
  const run = s.run;
  const price = R.forgePrice(run);
  const dice = run.dice
    .map((die, slot) => {
      const faces = die.faces
        .map((f, i) => {
          const on = ui.slot === slot && ui.face === i;
          return `<button type="button" class="oss-rt-fface" data-act="oss-forge-face" data-slot="${slot}" data-face="${i}" aria-pressed="${on ? 'true' : 'false'}"
            aria-label="${core.esc(`${dieName(die)}, face ${i + 1} : ${f === 0 ? 'Joker' : f}`)}">${plainFace(f)}</button>`;
        })
        .join('');
      const anvil = ui.slot === slot && ui.face != null ? anvilHtml(ctx, ui, die) : '';
      return `<li class="card oss-rt-fdie${ui.slot === slot ? ' is-sel' : ''}" data-key="fd-${core.esc(die.uid)}">
        <div class="oss-rt-fdie-head">
          <button type="button" class="oss-rt-fdie-name" ${infoAttrs('die', die.uid)}>${core.esc(dieName(die))}</button>
          ${die.trait ? `<button type="button" class="chip oss-rt-trait-pill" ${infoAttrs('trait', die.trait)}>${art('traitMark', die.trait, { size: 14 })}${core.esc(traitName(die.trait))}</button>` : ''}
        </div>
        <div class="oss-rt-face-row" role="group" aria-label="${core.esc(`Faces de ${dieName(die)}`)}">${faces}</div>
        ${anvil}
      </li>`;
    })
    .join('');
  return `<p class="oss-rt-sec-hint">${core.esc(`Touchez une face, puis la valeur à graver, pour ${price} or.`)}</p>
    <ul class="oss-rt-fdice">${dice}</ul>`;
}

function anvilHtml(ctx, ui, die) {
  const { core } = ctx;
  const cur = die.faces[ui.face];
  const values = VALUES.map((v) => {
    const on = ui.value === v;
    return `<button type="button" class="oss-rt-fface oss-rt-value" data-act="oss-forge-value" data-v="${v}" aria-pressed="${on ? 'true' : 'false'}"${v === cur ? ' disabled' : ''}
      aria-label="${core.esc(v === cur ? `${v}, valeur actuelle` : `Graver un ${v}`)}">${plainFace(v)}</button>`;
  }).join('');
  const line = cur === 0
    ? `Face ${ui.face + 1} : un Joker. Le regraver le fait disparaître.`
    : `Face ${ui.face + 1} : ${faceWord(cur)}. Gravez à la place :`;
  return `<div class="oss-rt-anvil" data-key="anvil">
    <p class="oss-rt-anvil-line">${core.esc(line)}</p>
    <div class="oss-rt-face-row" role="group" aria-label="Nouvelle valeur">${values}</div>
  </div>`;
}

/** Atelier d'incrustation : les traits proposés, puis le dé qui reçoit. */
function traitShop(ctx, ui) {
  const { core, s } = ctx;
  const run = s.run;
  const offers = run.forge?.traitOffers ?? [];
  if (offers.length === 0) return '<p class="oss-rt-done">Le forgeron n’a aucun trait à incruster aujourd’hui.</p>';
  const cards = offers
    .map((t) => {
      const def = C.TRAITS[t];
      const on = ui.trait === t;
      return `<li><button type="button" class="card oss-rt-choice oss-rt-trait-offer" data-act="oss-forge-trait" data-trait="${core.esc(t)}" aria-pressed="${on ? 'true' : 'false'}" data-key="to-${core.esc(t)}">
        <span class="oss-rt-choice-name"><span class="oss-rt-trait-mark" aria-hidden="true">${art('traitMark', t, { size: 20 })}</span>${core.esc(def?.name ?? t)}</span>
        <span class="oss-rt-choice-desc">${kwText(def?.desc ?? '', { inert: true })}</span>
        <span class="oss-rt-choice-meta num">${core.esc(`${R.forgeTraitPrice(run, t)} or`)}</span>
      </button></li>`;
    })
    .join('');
  let targets = '';
  if (ui.trait) {
    const tn = traitName(ui.trait);
    targets = `<section class="oss-rt-sec" aria-labelledby="oss-forge-target">
      <h2 class="oss-rt-sec-title" id="oss-forge-target">${core.esc(`Quel dé reçoit ${tn} ?`)}</h2>
      <p class="oss-rt-sec-hint">Un trait déjà présent sur le dé est remplacé.</p>
      <ul class="oss-rt-pick-list">${run.dice
        .map((die, slot) => {
          const same = die.trait === ui.trait;
          const on = ui.tslot === slot;
          const note = same ? 'Le porte déjà' : die.trait ? `Remplace ${traitName(die.trait)}` : '';
          return `<li><button type="button" class="card oss-rt-pick-die" data-act="oss-forge-tdie" data-slot="${slot}" aria-pressed="${on ? 'true' : 'false'}"${same ? ' disabled' : ''} data-key="td-${core.esc(die.uid)}">
            <span class="oss-rt-pick-die-name">${core.esc(dieName(die))}${note ? `<span class="oss-rt-die-trait">${core.esc(note)}</span>` : ''}</span>
            ${dieFaces(die)}
          </button></li>`;
        })
        .join('')}</ul>
    </section>`;
  }
  return `<ul class="oss-rt-choices">${cards}</ul>${targets}`;
}

/** Plus de gravure : les six dés tels qu'ils repartent. */
function diceList(ctx) {
  const { core, s } = ctx;
  return `<ul class="oss-rt-fdice">${s.run.dice
    .map((die) => `<li class="card oss-rt-fdie" data-key="fd-${core.esc(die.uid)}">
        <div class="oss-rt-fdie-head">
          <button type="button" class="oss-rt-fdie-name" ${infoAttrs('die', die.uid)}>${core.esc(dieName(die))}</button>
          ${die.trait ? `<button type="button" class="chip oss-rt-trait-pill" ${infoAttrs('trait', die.trait)}>${art('traitMark', die.trait, { size: 14 })}${core.esc(traitName(die.trait))}</button>` : ''}
        </div>
        <div class="oss-rt-pick-die">${dieFaces(die)}</div>
      </li>`)
    .join('')}</ul>`;
}

/** Action prête dans la barre du bas, ou null. */
function ready(run, ui) {
  if (ui.tab === 'trait') {
    if (!ui.trait || ui.tslot == null) return null;
    const die = run.dice[ui.tslot];
    if (!die || die.trait === ui.trait) return null;
    return { label: `Incruster ${traitName(ui.trait)}`, sub: `sur ${dieName(die)}`, price: R.forgeTraitPrice(run, ui.trait) };
  }
  if (ui.slot == null || ui.face == null || ui.value == null) return null;
  const die = run.dice[ui.slot];
  if (!die || die.faces[ui.face] === ui.value) return null;
  return { label: `Graver un ${ui.value}`, sub: `${dieName(die)}, face ${ui.face + 1}`, price: R.forgePrice(run) };
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const ui = routeUi(s, 'forge');
  ui.tab ??= 'face';
  if (ui.trait && !(run.forge?.traitOffers ?? []).includes(ui.trait)) ui.trait = null;
  const leave = (cls, label = 'Quitter la forge') => `<button type="button" class="btn ${cls} btn-lg" data-act="oss-forge-leave">${label}</button>`;
  const head = screenHead('La Forge', `Le forgeron regrave une face ou incruste un trait dans l’os : ${R.FORGE_USES} gravures par visite, la seconde plus chère.`);
  if (!run.forge) return routeScreen(ctx, 'forge', head, leave('btn-primary'));
  const left = R.forgeUsesLeft(run);
  const shop = left <= 0 ? diceList(ctx) : `${tabs(ctx, ui)}<div class="oss-rt-forge-body">${ui.tab === 'trait' ? traitShop(ctx, ui) : faceShop(ctx, ui)}</div>`;
  const body = `${head}${leftLine(core, left)}${shop}`;
  const job = left > 0 ? ready(run, ui) : null;
  let bar = leave('btn-primary');
  if (job) {
    const poor = run.gold < job.price;
    bar = `${leave('btn-ghost oss-bar-side', 'Quitter')}
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-forge-do"${poor ? ' disabled' : ''}>
        ${core.esc(job.label)}<small class="num">${core.esc(poor ? `Il manque ${job.price - run.gold} or` : `${job.sub}, ${job.price} or`)}</small>
      </button>`;
  }
  return routeScreen(ctx, 'forge', body, bar);
}

export const actions = {
  'oss-forge-tab': (el, core) => {
    const ui = routeUi(st(), 'forge');
    ui.tab = el.dataset.tab === 'trait' ? 'trait' : 'face';
    core.render();
  },
  'oss-forge-face': (el, core) => {
    const ui = routeUi(st(), 'forge');
    const slot = Number(el.dataset.slot);
    const face = Number(el.dataset.face);
    const same = ui.slot === slot && ui.face === face;
    ui.slot = same ? null : slot;
    ui.face = same ? null : face;
    ui.value = null;
    core.render();
  },
  'oss-forge-value': (el, core) => {
    const ui = routeUi(st(), 'forge');
    const v = Number(el.dataset.v);
    ui.value = ui.value === v ? null : v;
    core.render();
  },
  'oss-forge-trait': (el, core) => {
    const ui = routeUi(st(), 'forge');
    const t = el.dataset.trait;
    ui.trait = ui.trait === t ? null : t;
    ui.tslot = null;
    core.render();
  },
  'oss-forge-tdie': (el, core) => {
    const ui = routeUi(st(), 'forge');
    const slot = Number(el.dataset.slot);
    ui.tslot = ui.tslot === slot ? null : slot;
    core.render();
  },
  'oss-forge-do': (_el, core) => {
    const s = st();
    const run = s.run;
    const ui = routeUi(s, 'forge');
    if (ui.tab === 'trait') {
      const die = run.dice[ui.tslot];
      if (!die || !ui.trait) return;
      const name = dieName(die);
      const old = die.trait ? traitName(die.trait) : null;
      const tn = traitName(ui.trait);
      const ok = session.act(core, R.forgeApplyTrait, ui.tslot, ui.trait);
      if (ok) {
        ui.trait = null;
        ui.tslot = null;
        core.render();
        core.toast(old ? `${name} perd ${old} et porte désormais ${tn}.` : `${name} porte désormais ${tn}.`, { tone: 'good' });
      } else core.toast('Incrustation impossible.', { tone: 'bad' });
      return;
    }
    const die = run.dice[ui.slot];
    if (!die) return;
    const name = dieName(die);
    const { face, value } = ui;
    const ok = session.act(core, R.forgeSetFace, ui.slot, face, value);
    if (ok) {
      ui.slot = null;
      ui.face = null;
      ui.value = null;
      core.render();
      core.toast(`${name} : la face ${face + 1} montre désormais un ${value}.`, { tone: 'good' });
    } else core.toast('Gravure impossible.', { tone: 'bad' });
  },
  'oss-forge-leave': (_el, core) => session.act(core, R.leaveNode),
};
