// L'Ossuaire, écran du butin (phase 'reward') + petits morceaux partagés par les écrans de route.
//
//   render(ctx)  ctx = { core, s } (s = session.state() : { meta, run, view, ui })
//   actions      oss-rew-pick, oss-rew-replace, oss-rew-cancel, oss-rew-skip, oss-rew-scroll,
//                oss-rew-discard, oss-rew-leave
//
// Butin après un combat gagné : or et intérêts, cendres, dés vitrail brisés ; choix 1 parmi 3
// (pickReward ; un dé demande le dé qu'il remplace : chooseDieReplacement) ; parchemin d'élite ou de
// gardien (pickScroll) ; « Continuer » (leaveReward, vers la carte ou le Passeur après un gardien). Partir sans
// avoir choisi la récompense ou le parchemin demande confirmation (oss-rew-leave data-sure="1" pour confirmer).
// Reliques pleines : on défausse sur place (deux touchers : armer puis confirmer).
//
// Morceaux partagés (exportés, utilisés par shop, forge, treasure, cursed, sanctuary, gamble, event) :
//   routeScreen(ctx, name, body, bar)   racine <main class="screen oss oss-route oss-<name>"> + HUD + barre
//   routeUi(s, name)                    état d'interface de l'écran, remis à zéro quand on change de salle
//   offerBlocker(run, offer)            raison pour laquelle l'offre ne peut pas être prise (ou null)
//   dieFaces(die)                       le dé et ses 6 faces réelles (ossDie faces:true, faces forgées comprises)
//   dieName(die), traitName(id)
//   diePicker(ctx, { title, hint, act })   liste des 6 dés du joueur, chaque ligne = bouton data-act + data-slot
//   relicRows(ctx, { act, label, armed })  reliques du joueur avec un bouton d'action (vendre, défausser)
//   curseList(ctx)                      malédictions de run actives (pastilles → feuille d'info)
//   art(name, ...args), tintOf(biomeId) dessins de ./art.js protégés (un dessin manquant donne '')
// Tout texte passe par core.esc ; data-key stables pour morph.
import * as session from './session.js';
import { hud, screenHead, offerCard, relicChip, ossDie, infoAttrs } from './kit.js';
import * as ART from './art.js';
import { kwText } from './glossary.js';
import { run as R, content as C } from '../../ossuaire/index.js';

// ───────────────────────────── Morceaux partagés ─────────────────────────────

/**
 * Dessin de ./art.js lu par son nom et protégé (comme le kit) : un dessin manquant ou en erreur donne '',
 * jamais un écran cassé. art('nodeIcon', 'shop', { size: 26 }).
 */
export function art(name, ...args) {
  try {
    const fn = ART[name];
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
}

/** Couleur du biome : art.biomeTint, sinon la teinte du registre, sinon l'encre atténuée. */
export const tintOf = (biomeId) => art('biomeTint', biomeId) || C.BIOMES[biomeId]?.tint || 'var(--muted)';

/** Racine d'un écran de route : HUD en haut, contenu, barre d'action collée en bas. */
export function routeScreen(ctx, name, body, bar = '') {
  return `<main class="screen oss oss-route oss-${name}" data-oss-screen="${name}">
    ${hud(ctx, { compact: false })}
    <div class="oss-route-body">${body}</div>
    ${bar ? `<div class="action-bar oss-foot oss-rt-bar">${bar}</div>` : ''}
  </main>`;
}

/**
 * État d'interface de l'écran `name` (s.ui[name]) : remis à zéro quand la salle change
 * (biome, nœud courant ou phase), pour qu'une sélection ne survive pas d'une boutique à l'autre.
 */
export function routeUi(s, name) {
  const run = s.run;
  const key = `${run?.map?.biome ?? ''}:${run?.currentNodeId ?? ''}:${run?.phase ?? ''}`;
  const ui = (s.ui[name] ??= {});
  if (ui.key !== key) {
    for (const k of Object.keys(ui)) delete ui[k];
    ui.key = key;
  }
  return ui;
}

/** Raison pour laquelle l'offre ne peut pas être prise maintenant (null si rien ne bloque). */
export function offerBlocker(run, offer) {
  if (offer.kind === 'relic' && run.relics.length >= run.relicSlots) return 'Reliques pleines';
  if (offer.kind === 'rune' && run.runes.length >= run.runeSlots) return 'Runes pleines';
  if (offer.kind === 'fiole' && run.fioles.charges >= run.fioles.max) return 'Fioles pleines';
  return null;
}

export const dieName = (die) => C.DICE[die?.defId]?.name ?? 'Dé';
export const traitName = (id) => C.TRAITS[id]?.name ?? id;

/** Le dé et ses 6 faces réelles (instance : faces forgées et trait incrusté compris), sans geste propre. */
export function dieFaces(die) {
  return `<span class="oss-rt-diefaces" aria-hidden="true">${ossDie({ defId: die.defId, trait: die.trait ?? null, faces: die.faces }, { size: 'sm', faces: true })}</span>`;
}

/** « 1, 1, 2, 3, Joker, 6 » : faces lisibles (aria-label). */
export const facesText = (faces) => (faces ?? []).map((f) => (f === 0 ? 'Joker' : String(f))).join(', ');

/** Liste des dés du joueur ; chaque ligne est un bouton (data-act = opts.act, data-slot). */
export function diePicker(ctx, { title, hint = '', act }) {
  const { core, s } = ctx;
  const rows = s.run.dice.map((die, slot) => {
    const trait = die.trait ? `<span class="oss-rt-die-trait">${core.esc(traitName(die.trait))}</span>` : '';
    return `<li><button type="button" class="card oss-rt-pick-die" data-act="${act}" data-slot="${slot}" data-key="pick-${core.esc(die.uid)}"
      aria-label="${core.esc(`Remplacer ${dieName(die)}${die.trait ? `, ${traitName(die.trait)}` : ''} (faces ${facesText(die.faces)})`)}">
      <span class="oss-rt-pick-die-name">${core.esc(dieName(die))}${trait}</span>
      ${dieFaces(die)}
    </button></li>`;
  });
  return `<section class="oss-rt-sec oss-rt-picker" aria-label="${core.esc(title)}">
    <h2 class="oss-rt-sec-title">${core.esc(title)}</h2>
    ${hint ? `<p class="oss-rt-sec-hint">${core.esc(hint)}</p>` : ''}
    <ul class="oss-rt-pick-list">${rows.join('')}</ul>
  </section>`;
}

/**
 * Reliques du joueur, chacune avec un bouton d'action (data-act = opts.act, data-uid).
 * `armed` : uid dont l'action attend sa confirmation (second toucher).
 */
export function relicRows(ctx, { act, label, armed = null, confirm = 'Confirmer' }) {
  const { core, s } = ctx;
  const run = s.run;
  if (run.relics.length === 0) return '<p class="oss-rt-sec-hint">Aucune relique.</p>';
  return `<ul class="oss-rt-relic-rows">${run.relics
    .map((r) => {
      const on = armed === r.uid;
      return `<li class="oss-rt-relic-row" data-key="rr-${core.esc(r.uid)}">
        <span class="oss-rt-relic-chip">${relicChip(r, { key: `rc-${r.uid}`, name: true })}</span>
        <button type="button" class="btn ${on ? 'btn-danger' : 'btn-secondary'} oss-rt-relic-act" data-act="${act}" data-uid="${core.esc(r.uid)}">${on ? core.esc(confirm) : label(r)}</button>
      </li>`;
    })
    .join('')}</ul>`;
}

/** Malédictions de run actives (pastilles) ; vide s'il n'y en a pas. */
export function curseList(ctx) {
  const { core, s } = ctx;
  const curses = (s.run.runCurses ?? []).filter((c) => c.combatsLeft > 0);
  if (curses.length === 0) return '';
  return `<ul class="oss-rt-curses">${curses
    .map((c) => {
      const def = C.RUN_CURSES[c.defId];
      return `<li><button type="button" class="chip oss-rt-curse-chip" ${infoAttrs('runcurse', c.defId)} data-key="rc-${core.esc(c.defId)}">${core.esc(def?.name ?? c.defId)} <span class="muted">encore ${core.esc(core.plural(c.combatsLeft, 'combat'))}</span></button></li>`;
    })
    .join('')}</ul>`;
}

// ───────────────────────────── Butin ─────────────────────────────

const st = () => session.state();

/** Sous-titre selon le nœud qui vient d'être vaincu. */
function victoryLine(run) {
  const node = R.currentNode(run);
  const foe = C.ENEMIES[node?.enemyId]?.name ?? '';
  if (node?.kind === 'boss') return foe ? `${foe}, gardien du biome, est vaincu.` : 'Le gardien du biome est vaincu.';
  if (node?.kind === 'elite') return foe ? `${foe} est vaincu. Une élite laisse aussi un parchemin.` : 'Élite vaincue.';
  return foe ? `${foe} est vaincu.` : 'Combat gagné.';
}

function loot(ctx, rw) {
  const { core, s } = ctx;
  const run = s.run;
  const items = [
    `<li class="oss-rt-loot-item"><span class="oss-rt-loot-n num">+${core.fmt(rw.gold)}</span><span class="oss-rt-loot-l">or</span></li>`,
  ];
  if (rw.interest > 0) {
    items.push(`<li class="oss-rt-loot-item"><span class="oss-rt-loot-n num">+${core.fmt(rw.interest)}</span><span class="oss-rt-loot-l">intérêts</span></li>`);
  }
  if (rw.cendres > 0) {
    items.push(`<li class="oss-rt-loot-item"><span class="oss-rt-loot-n num">+${core.fmt(rw.cendres)}</span><span class="oss-rt-loot-l">cendres</span></li>`);
  }
  const notes = [];
  if (rw.interest > 0) notes.push(`Intérêts : 1 or par tranche de 5 détenus, ${core.fmt(run.mods?.interestCap ?? R.INTEREST_MAX)} au plus.`);
  if (rw.cendres > 0) notes.push(run.cendres > 1
    ? `Vous portez ${core.fmt(run.cendres)} cendres : déposez-les chez le Passeur, la mort les emporte.`
    : 'Vous portez 1 cendre : déposez-la chez le Passeur, la mort l’emporte.');
  for (const name of rw.broken ?? []) notes.push(`${name} s’est brisé. Un Dé d’os prend sa place.`);
  return `<ul class="oss-rt-loot">${items.join('')}</ul>
    ${notes.map((n) => `<p class="oss-rt-note">${kwText(n)}</p>`).join('')}`;
}

function choices(ctx, rw, ui) {
  const { core, s } = ctx;
  const run = s.run;
  if (rw.choices.length === 0) return '';
  if (rw.pendingDie) {
    const name = R.offerInfo(rw.pendingDie).name;
    return diePicker(ctx, {
      title: `Quel dé remplacer par ${name} ?`,
      hint: 'Le dé remplacé est perdu.',
      act: 'oss-rew-replace',
    });
  }
  if (rw.choiceDone) {
    const taken = rw.choices.find((o) => o.sold);
    const line = taken ? `${R.offerInfo(taken).name} : c’est pris.` : 'Vous n’avez rien pris.';
    return `<p class="oss-rt-done">${core.esc(line)}</p>`;
  }
  const cards = rw.choices
    .map((o, i) => {
      const blocker = offerBlocker(run, o);
      return `<li class="oss-rt-slot">${offerCard(o, {
        act: 'oss-rew-pick',
        attrs: `data-i="${i}"`,
        disabled: !!blocker,
        note: blocker,
        key: `rew-${i}-${o.kind}-${o.refId}`,
      })}</li>`;
    })
    .join('');
  const full = run.relics.length >= run.relicSlots && rw.choices.some((o) => o.kind === 'relic');
  const discard = full
    ? `<div class="oss-rt-subsec">
        <p class="oss-rt-sec-hint">${core.esc(`Vos ${run.relicSlots} emplacements de relique sont pleins. Défaussez-en une pour faire de la place, ou prenez autre chose.`)}</p>
        ${relicRows(ctx, { act: 'oss-rew-discard', label: () => 'Défausser', armed: ui.arm, confirm: 'Défausser pour de bon' })}
      </div>`
    : '';
  return `<section class="oss-rt-sec" aria-labelledby="oss-rew-choose">
    <h2 class="oss-rt-sec-title" id="oss-rew-choose">Prenez une récompense</h2>
    <ul class="oss-rt-offers">${cards}</ul>
    ${discard}
    <button type="button" class="btn btn-ghost oss-rt-skip" data-act="oss-rew-skip">Ne rien prendre</button>
  </section>`;
}

function scrolls(ctx, rw) {
  const { core, s } = ctx;
  if (!rw.scrollChoices?.length) return '';
  if (rw.scrollDone) return '<p class="oss-rt-done">Parchemin lu.</p>';
  const items = rw.scrollChoices
    .map((kind) => {
      const info = R.SCROLL_INFO[kind] ?? { name: kind, desc: '' };
      const read = s.run.scrolls?.[kind] ?? 0;
      return `<li><button type="button" class="card oss-rt-choice" data-act="oss-rew-scroll" data-kind="${core.esc(kind)}" data-key="scroll-${core.esc(kind)}">
        <span class="oss-rt-choice-name">${core.esc(info.name)}</span>
        <span class="oss-rt-choice-desc">${kwText(info.desc, { inert: true })}</span>
        ${read > 0 ? `<span class="oss-rt-choice-meta">${core.esc(`Déjà lu ${read} fois`)}</span>` : ''}
      </button></li>`;
    })
    .join('');
  return `<section class="oss-rt-sec" aria-labelledby="oss-rew-scrolls">
    <h2 class="oss-rt-sec-title" id="oss-rew-scrolls">Lisez un parchemin</h2>
    <ul class="oss-rt-choices">${items}</ul>
  </section>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const rw = run.reward;
  const ui = routeUi(s, 'reward');
  if (!rw) {
    return routeScreen(ctx, 'reward', screenHead('Butin', ''), '<button type="button" class="btn btn-primary btn-lg" data-act="oss-rew-leave">Continuer</button>');
  }
  const toPasseur = R.currentNode(run)?.kind === 'boss' && !R.isFinalBiome(run);
  const lost = [];
  if (!rw.choiceDone && rw.choices.length > 0) lost.push('la récompense');
  if (!rw.scrollDone && rw.scrollChoices.length > 0) lost.push('le parchemin');
  const body = `${screenHead('Butin', victoryLine(run))}
    ${loot(ctx, rw)}
    ${choices(ctx, rw, ui)}
    ${rw.pendingDie ? '' : scrolls(ctx, rw)}`;
  const bar = rw.pendingDie
    ? '<button type="button" class="btn btn-secondary btn-lg" data-act="oss-rew-cancel">Revenir aux récompenses</button>'
    : `${lost.length ? `<p class="oss-rt-bar-note">${core.esc(`Si vous partez, ${lost.join(' et ')} ${lost.length > 1 ? 'sont perdus' : 'est perdu'}.`)}</p>` : ''}
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-rew-leave">${toPasseur ? 'Rejoindre le Passeur' : 'Continuer la descente'}</button>`;
  return routeScreen(ctx, 'reward', body, bar);
}

export const actions = {
  'oss-rew-pick': (el, core) => {
    const ok = session.act(core, R.pickReward, Number(el.dataset.i));
    if (ok === false) core.toast('Impossible de prendre cette récompense.', { tone: 'bad' });
  },
  'oss-rew-replace': (el, core) => {
    const slot = Number(el.dataset.slot);
    const run = st().run;
    const incoming = run.reward?.pendingDie ? R.offerInfo(run.reward.pendingDie).name : '';
    const old = dieName(run.dice[slot]);
    session.act(core, R.chooseDieReplacement, slot);
    if (incoming) core.toast(`${incoming} remplace ${old}.`);
  },
  'oss-rew-cancel': (_el, core) => session.act(core, R.chooseDieReplacement, null),
  'oss-rew-skip': (_el, core) => session.act(core, R.skipReward),
  'oss-rew-scroll': (el, core) => session.act(core, R.pickScroll, el.dataset.kind),
  'oss-rew-discard': (el, core) => {
    const ui = routeUi(st(), 'reward');
    const uid = el.dataset.uid;
    if (ui.arm !== uid) {
      ui.arm = uid;
      core.render();
      return;
    }
    ui.arm = null;
    session.act(core, R.discardRelic, uid);
  },
  'oss-rew-leave': (el, core) => {
    const run = st().run;
    const rw = run?.reward;
    const lost = [];
    if (rw && !rw.choiceDone && !rw.pendingDie && rw.choices.length > 0) lost.push('la récompense');
    if (rw && !rw.scrollDone && rw.scrollChoices?.length > 0) lost.push('le parchemin');
    // partir sans avoir choisi : on demande (un toucher de trop ne doit pas coûter le butin)
    if (lost.length && !el.dataset.sure) {
      core.openModal(
        `<h2 class="sheet-title">Partir sans rien prendre ?</h2>
        <p class="sheet-text">${core.esc(`${lost.join(' et ')[0].toUpperCase()}${lost.join(' et ').slice(1)} ${lost.length > 1 ? 'seront perdus' : 'sera perdu'}.`)}</p>
        <div class="sheet-actions row-2">
          <button class="btn btn-secondary" type="button" data-act="close">Revenir au butin</button>
          <button class="btn btn-primary" type="button" data-act="oss-rew-leave" data-sure="1">Partir</button>
        </div>`,
        'oss-sheet confirm'
      );
      return;
    }
    core.closeModal();
    session.act(core, R.leaveReward);
  },
};
