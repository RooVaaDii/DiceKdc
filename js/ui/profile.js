// Page profil (panneau « profil », arg { id, from }) : vitrine (bannière, effet, médailles, tête, nom, trophées),
// puis trois onglets : Armoiries (éditeur), Exploits (route des trophées, paliers) et Statistiques.
// Les armoiries sont validées par le serveur (PATCH /api/profiles/:id { look }) d'après les paliers atteints.
import * as U from '../unlocks.js';
import { RULE, headNeed } from '../unlocks.js';
import { headHtml, headGridHtml, canPickHead } from '../heads.js';
import { medalSvg, pruneShared } from './arms.js';
import { plateHtml, partPreview, liveShine } from './plate.js';
import { mountFx } from './fx.js';
import { statsHtml, scrollRoot } from './ranking.js';
import { onlineRecord, recordText } from './online.js';
import { revealFor } from './reveal.js';
import { meName } from './me.js';
import * as CSTORE from '../campaign/store.js';
import { actions as setupActions } from './setup.js';

export const title = 'Profil';

/** Bilan des duels en ligne (« En ligne : 7 victoires, 5 défaites »), s'il y en a. */
const onlineLine = (d) => {
  const r = onlineRecord(d);
  return r ? `<p class="pf-online">${recordText(r)}</p>` : '';
};

const TABS = [
  ['exploits', 'Exploits'],
  ['stats', 'Statistiques'],
  ['armes', 'Armoiries'],
];
// Onglet « Moi » (panneau moi, js/ui/mine.js) : la même page pour le joueur de l'appareil, avec ses campagnes
const MINE_TABS = [TABS[0], ['camps', 'Campagnes'], ...TABS.slice(1)];
const SHOWN = new Set(['profil', 'moi']);
const here = (core) => (core.paneName() === 'moi' ? 'moi' : 'profil');
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const KINDS = [
  ['frame', 'Cadre'],
  ['field', 'Fond'],
  ['tincture', 'Couleurs'],
  ['shape', 'Écu'],
  ['charge', 'Meuble'],
  ['crown', 'Ornement'],
  ['decor', 'Décor'],
  ['fx', 'Effet'],
  ['medals', 'Médailles'],
];
const TARGETS = [
  ['t1', 'Couleur 1'],
  ['t2', 'Couleur 2'],
  ['ct', 'Meuble'],
];
const KIND_LABEL = { head: 'Tête', shape: 'Écu', field: 'Fond', tincture: 'Couleur', charge: 'Meuble', frame: 'Cadre', decor: 'Décor', crown: 'Ornement', fx: 'Effet' };

// état du panneau (un seul profil ouvert à la fois)
let st = fresh(null);
function fresh(id) {
  // swap : le contenu glisse à l'arrivée et au changement d'onglet, pas à chaque retouche (vignette, enregistrement) ;
  // bar : barre Enregistrer déjà montrée (elle ne remonte qu'à son apparition)
  return { id, from: null, load: 'idle', data: null, tab: id === 'essai' ? 'armes' : 'exploits', kind: 'field', target: 't1', draft: null, saving: false, entered: false, swap: true, bar: false };
}

// Profil d'essai : tout est débloqué, rien ne part au serveur (armoiries, nom et tête gardés sur l'appareil).
export const ESSAI = 'essai';
const ESSAI_KEY = 'des-de-taverne.essai.v1';
const essaiStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(ESSAI_KEY) ?? '{}') ?? {};
    } catch {
      return {};
    }
  },
  set(patch) {
    try {
      localStorage.setItem(ESSAI_KEY, JSON.stringify({ ...this.get(), ...patch }));
    } catch {}
  },
};
function essai() {
  const s = essaiStore.get();
  const name = s.name || 'Essai';
  return { id: ESSAI, name, head: s.head ?? 'chevalier', look: s.look ?? null, unlocks: U.RULES.map((r) => r.id), trophies: 2400, games: 143, wins: 71, essai: true };
}
const isEssai = () => st.id === ESSAI;
const profileOf = (core) => (isEssai() ? essai() : core.profiles.get(st.id) ?? st.data?.profile ?? null);
const headOfP = (core, p) => (p.essai ? p.head : core.headOf(p.name));
const unlockedOf = (p) => new Set(p?.unlocks ?? []);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Pièce affichée dans l'éditeur pour une sorte (Couleurs : la cible t1 / t2 / ct). */
const fieldKey = (kind) => (kind === 'tincture' ? st.target : kind);

/* ------------------------------------------------------------------ */
/* Vitrine                                                             */
/* ------------------------------------------------------------------ */

function showcase(core, p, look) {
  const unlocked = unlockedOf(p);
  const peak = st.data?.peak ?? p.trophies ?? 0;
  return `<header class="pro-show">
    ${plateHtml({ ...p, head: headOfP(core, p) }, look, { edit: true, cls: 'pro-plate' })}
    ${p.essai ? '<p class="pro-essai">Profil d’essai : tout est débloqué, rien n’est enregistré en ligne.</p>' : ''}
    <p class="pro-got"><span class="pro-got-bar" style="--at:${unlocked.size / U.RULES.length}"></span><small>${unlocked.size} / ${U.RULES.length} paliers${peak > (p.trophies ?? 0) ? ` · record ${core.fmt(peak)} trophées` : ''}</small></p>
  </header>`;
}

/* ------------------------------------------------------------------ */
/* Armoiries                                                           */
/* ------------------------------------------------------------------ */

function editor(core, p, look) {
  const { esc, ico } = core;
  const unlocked = unlockedOf(p);
  const kinds = `<div class="pro-kinds" role="tablist">${KINDS.map(
    ([k, label]) => `<button type="button" role="tab" class="chip pro-kind" data-act="pro-kind" data-kind="${k}" aria-selected="${k === st.kind}">${label}</button>`
  ).join('')}</div>`;
  let body;
  if (st.kind === 'medals') {
    const got = U.RULES.filter((r) => unlocked.has(r.id));
    body = `<p class="hint">Épinglez jusqu’à ${U.MEDALS_MAX} médailles sous votre bannière.</p>
      ${got.length ? '' : '<p class="empty">Aucun palier atteint pour l’instant : voyez l’onglet Exploits.</p>'}
      <div class="pro-grid pro-grid-medals">${U.RULES.map((r) => {
        const own = unlocked.has(r.id);
        const on = look.medals.includes(r.id);
        return `<button type="button" class="sw sw-medal${own ? '' : ' is-locked'}" data-act="${own ? 'pro-medal' : 'pro-locked'}" data-rule="${r.id}" aria-pressed="${on}">
          ${medalSvg(r.id, 'sw-m')}<span>${esc(r.label)}</span>${own ? '' : `<i class="sw-lock">${ico('lock')}</i>`}</button>`;
      }).join('')}</div>`;
  } else {
    const kind = st.kind;
    const key = fieldKey(kind);
    const targets =
      kind === 'tincture'
        ? `<div class="seg pro-targets" role="tablist">${TARGETS.map(([t, label]) => `<button type="button" role="tab" data-act="pro-target" data-t="${t}" aria-selected="${t === st.target}"><i class="pro-dot t-${look[t]}"></i>${label}</button>`).join('')}</div>`
        : '';
    body = `${targets}<div class="pro-grid pro-grid-${kind}">${U.PARTS[kind]
      .map((part) => {
        const own = U.owns(kind, part.id, unlocked);
        const on = look[key] === part.id;
        return `<button type="button" class="sw${own ? '' : ' is-locked'}" data-act="${own ? 'pro-part' : 'pro-locked'}" data-kind="${kind}" data-id="${part.id}"${part.need ? ` data-rule="${part.need}"` : ''} aria-pressed="${on}">
          ${partPreview(kind, part.id, look)}<span>${esc(part.label)}</span>${own ? '' : `<i class="sw-lock">${ico('lock')}</i>`}</button>`;
      })
      .join('')}</div>`;
  }
  const dirty = st.draft && !same(st.draft, U.lookOf(p.name, p));
  const bar = dirty
    ? `<div class="pro-save${st.bar ? '' : ' is-new'}"><button class="btn btn-secondary" type="button" data-act="pro-cancel">Annuler</button><button class="btn btn-primary" type="button" data-act="pro-save"${st.saving ? ' disabled' : ''}>${st.saving ? 'Envoi…' : 'Enregistrer'}</button></div>`
    : '';
  st.bar = !!dirty;
  return `${kinds}<div class="pro-edit" data-kind="${st.kind}">${body}</div>${bar}`;
}

/* ------------------------------------------------------------------ */
/* Exploits                                                            */
/* ------------------------------------------------------------------ */

/** Vignette d'une récompense : une tête (capybara) ou une pièce de la bannière. */
const rewardPreview = (x, look) => (x.kind === 'head' ? headHtml(x.id, 'pro-reward-head') : partPreview(x.kind, x.id, look));

function rewardChips(core, ruleId, look) {
  const r = U.rewardsOf(ruleId);
  if (!r.length) return '';
  return `<ul class="pro-rewards">${r
    .map((x) => `<li class="pro-reward" title="${core.esc(`${KIND_LABEL[x.kind]} : ${x.label}`)}">${rewardPreview(x, look)}<small>${core.esc(x.label)}</small></li>`)
    .join('')}</ul>`;
}

function road(core, p, facts, look) {
  const peak = facts?.peak ?? st.data?.peak ?? p.trophies ?? 0;
  const steps = U.RULES.filter((r) => r.group === 'trophees');
  const marks = [300, ...steps.map((r) => r.goal)];
  // position : interpolée entre deux paliers, chaque intervalle a la même largeur
  let at = 0;
  for (let i = 0; i < marks.length - 1; i++) {
    if (peak >= marks[i + 1]) at = i + 1;
    else {
      at = i + Math.max(0, (peak - marks[i]) / (marks[i + 1] - marks[i]));
      break;
    }
  }
  const pos = at / (marks.length - 1);
  return `<section class="pro-road" aria-label="Route des trophées">
    <div class="pro-track" style="--n:${steps.length};--at:${pos}">
      <i class="pro-rail"></i><i class="pro-fill"></i>
      <span class="pro-me" style="--at:${pos}">${headHtml(core.headOf(p.name), 'pro-me-head')}<b class="num">${core.fmt(peak)}</b></span>
      ${steps
        .map((r, i) => {
          const done = peak >= r.goal;
          return `<button type="button" class="pro-node${done ? ' is-done' : ''}" style="--k:${(i + 1) / steps.length};--i:${i}" data-act="pro-rule" data-rule="${r.id}">
          ${medalSvg(r.id, 'pro-node-medal')}<small class="num">${core.fmt(r.goal)}</small>${rewardChips(core, r.id, look)}</button>`;
        })
        .join('')}
    </div></section>`;
}

function exploits(core, p, look) {
  const facts = st.data?.facts ?? null;
  const unlocked = unlockedOf(p);
  const groups = U.GROUPS.filter(([g]) => g !== 'trophees')
    .map(([g, label]) => {
      const rules = U.RULES.filter((r) => r.group === g);
      const n = rules.filter((r) => unlocked.has(r.id)).length;
      return `<section class="pf-sec pro-group" style="--rows:${rules.length}"><h3 class="pf-h">${label}<small class="pro-n">${n} / ${rules.length}</small></h3><ul class="list pro-rules">${rules
        .map((r) => {
          const own = unlocked.has(r.id);
          const pr = facts ? U.progressOf(r, facts) : { cur: own ? r.goal : 0, goal: r.goal, done: own };
          const bar = r.goal > 1 ? `<span class="pro-bar" style="--at:${own ? 1 : pr.cur / pr.goal}"><small class="num">${own ? r.goal : pr.cur} / ${r.goal}</small></span>` : '';
          return `<li class="row pro-rule${own ? ' is-done' : ''}"><button type="button" class="pro-rule-btn" data-act="pro-rule" data-rule="${r.id}">
            ${medalSvg(r.id, 'pro-rule-medal')}<span class="row-main"><b>${core.esc(r.label)}</b><small>${core.esc(r.desc)}</small>${bar}</span>${rewardChips(core, r.id, look)}</button></li>`;
        })
        .join('')}</ul></section>`;
    })
    .join('');
  const wait = st.load === 'loading' && !facts ? '<p class="hint">Calcul des avancées…</p>' : '';
  return `${road(core, p, facts, look)}${wait}${groups}`;
}

/* ------------------------------------------------------------------ */
/* Vue                                                                 */
/* ------------------------------------------------------------------ */

export function render(_game, core, arg) {
  const id = arg?.id ?? st.id;
  if (id !== st.id) st = fresh(id);
  if (arg?.from !== undefined) st.from = arg.from;
  if (arg?.tab) {
    st.tab = arg.tab;
    arg.tab = null;
  }
  const mine = core.paneName() === 'moi';
  if (!mine && st.tab === 'camps') st.tab = 'exploits';
  const p = profileOf(core);
  const back = `<div class="pro-top">${st.from ? `<button class="btn btn-ghost pf-back" type="button" data-act="pro-back">${core.ico('back')}Retour</button>` : '<i></i>'}${
    isEssai()
      ? ''
      : mine
      ? `<span class="pro-top-r"><button class="btn btn-ghost pro-try" type="button" data-act="me-switch">${core.ico('people', 'pro-top-ico')}Changer de joueur</button></span>`
      : `<span class="pro-top-r">${
          p && meName(core).toLowerCase() !== p.name.toLowerCase()
            ? `<button class="btn btn-ghost pro-try" type="button" data-act="me-set" data-name="${core.esc(p.name)}">C’est moi</button>`
            : p
              ? '<span class="pro-me-tag">C’est toi</span>'
              : ''
        }<button class="btn btn-ghost pro-try" type="button" data-act="pro-essai">Tout essayer</button></span>`
  }</div>`;
  if (!p) {
    return `<div class="pro">${back}<p class="empty">${st.load === 'err' ? 'Profil introuvable (hors ligne ?).' : 'Chargement du profil…'}</p></div>`;
  }
  const look = st.draft ?? U.lookOf(p.name, p);
  let body;
  if (st.tab !== 'armes') st.bar = false;
  if (st.tab === 'armes') body = editor(core, p, look);
  else if (st.tab === 'exploits') body = exploits(core, p, look);
  else if (st.tab === 'camps') body = campaigns(core, p);
  else if (isEssai()) body = '<p class="hint">Le profil d’essai n’a pas de statistiques.</p>';
  else
    body =
      st.load === 'ok'
        ? `${onlineLine(st.data)}${statsHtml(core, st.data)}`
        : `<p class="hint">${st.load === 'err' ? 'Statistiques indisponibles hors ligne.' : 'Chargement des statistiques…'}</p>`;
  return `<div class="pro${st.entered ? '' : ' pro-enter'}" data-tab="${st.tab}">${back}
    ${showcase(core, p, look)}
    <div class="seg pro-tabs" role="tablist">${(mine ? MINE_TABS : TABS).map(([k, label]) => `<button type="button" role="tab" data-act="pro-tab" data-tab="${k}" aria-selected="${k === st.tab}">${label}</button>`).join('')}</div>
    <div class="pro-body${st.swap ? ' is-swap' : ''}">${body}</div></div>`;
}

/** Campagnes du joueur gardées sur l'appareil (les siennes arrivent des autres appareils : js/campaign/cloud.js). */
function campaigns(core, p) {
  const key = (n) => String(n ?? '').trim().toLowerCase();
  const his = CSTORE.list().filter((x) => (x.game?.players ?? []).some((q) => q && !q.bot && !q.guest && ((q.pid && q.pid === p.id) || key(q.name) === key(p.name))));
  const row = (x) => {
    const s = x.sum ?? {};
    const won = s.result === 'won';
    const others = (s.names ?? []).filter((n) => key(n) !== key(p.name));
    return `<li class="row pro-camp${won ? ' is-won' : ''}" data-key="pc${x.id}">
      <span class="row-main"><b>${core.esc(s.name ?? 'Campagne')}</b><small class="muted">${won ? `Terminée en ${s.acts} actes` : `Acte ${ROMAN[(s.act ?? 1) - 1] ?? s.act} · ${core.esc(s.actName ?? '')}`}${others.length ? ` · avec ${others.map(core.esc).join(', ')}` : ''} · niv. ${(s.levels ?? []).join('/')}</small></span>
      <button class="btn ${won ? 'btn-secondary' : 'btn-primary'} btn-sm" type="button" data-act="moi-resume" data-id="${core.esc(x.id)}">${won ? 'Revoir' : 'Reprendre'}</button>
    </li>`;
  };
  const going = his.filter((x) => x.sum?.result !== 'won');
  const done = his.filter((x) => x.sum?.result === 'won');
  return `<div class="pro-camps">
    ${going.length ? `<h3 class="hint">En cours</h3><ul class="list pro-camp-list">${going.map(row).join('')}</ul>` : `<div class="pro-camp-none"><p class="hint">Aucune campagne en cours.</p><button class="btn btn-primary" type="button" data-act="moi-camp-new">Lancer une campagne</button></div>`}
    ${done.length ? `<h3 class="hint">Terminées</h3><ul class="list pro-camp-list">${done.map(row).join('')}</ul>` : ''}
    <p class="hint pro-camp-note">Tes campagnes te suivent sur tous tes appareils.</p>
  </div>`;
}

async function load(core) {
  const id = st.id;
  st.stale = false;
  // relecture (profils changés) : les statistiques déjà affichées restent en place jusqu'à la réponse
  if (!st.data) st.load = 'loading';
  const r = await core.profiles.stats(id);
  if (st.id !== id) return;
  if (r?.ok) {
    st.load = 'ok';
    st.data = r.data;
  } else if (!st.data) st.load = 'err';
  if (SHOWN.has(core.paneName())) core.refreshPane(here(core));
}

/** Compteur de trophées qui défile jusqu'à sa valeur. */
function countUp(el) {
  const b = el.querySelector('.plate-troph [data-count]');
  if (!b || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = Number(b.dataset.count) || 0;
  const t0 = performance.now();
  const D = 900;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / D);
    const e = 1 - (1 - k) ** 3;
    b.textContent = Math.round(to * e).toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
    if (k < 1 && b.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Vignettes de récompense (bannières miniatures, ~20 par page) : hors de l'écran, leurs animations sont retirées
 * (css/profile.css : .is-idle), elles reprennent à l'approche. La racine est le conteneur qui défile (#pane) : avec
 * la fenêtre pour racine, la marge ne servait à rien (le panneau rogne ce qui dépasse). Sur la route des trophées,
 * qui défile de côté, ce qui sort de la route est rogné par elle et compte comme hors de l'écran.
 */
let idleIo = null;
function idleOffscreen(el) {
  idleIo?.disconnect();
  idleIo = null;
  if (typeof IntersectionObserver === 'undefined') return;
  const minis = el.querySelectorAll('.pro-body .plate-mini');
  if (!minis.length) return;
  idleIo = new IntersectionObserver((list) => {
    for (const e of list) e.target.classList.toggle('is-idle', !e.isIntersecting);
  }, { root: scrollRoot(el.querySelector('.pro-body')), rootMargin: '120px 0px' });
  for (const m of minis) {
    m.classList.add('is-idle');
    idleIo.observe(m);
  }
}

export function after(el, core) {
  if (!st.id) return;
  st.swap = false;
  pruneShared();
  liveShine(true);
  mountFx(el);
  idleOffscreen(el);
  if ((st.load === 'idle' || st.stale) && !isEssai()) load(core);
  const p = profileOf(core);
  if (!st.entered && p) {
    st.entered = true;
    countUp(el);
    // nouveautés de ce profil, une fois la bannière arrivée
    if (!p.essai) setTimeout(() => revealFor(core, p), 650);
  }
  // le nœud courant de la route des trophées est amené au centre
  const road = el.querySelector('.pro-road');
  const track = road?.querySelector('.pro-track');
  if (track) {
    const at = parseFloat(track.style.getPropertyValue('--at')) || 0;
    road.scrollLeft = Math.max(0, 20 + (track.offsetWidth - 40) * at - road.clientWidth / 2);
  }
}

/* ------------------------------------------------------------------ */
/* Feuilles : tête, nom, palier verrouillé                             */
/* ------------------------------------------------------------------ */

function openHeads(core, p) {
  const cur = headOfP(core, p);
  core.openModal(
    `<h2 class="sheet-title">La tête de ${core.esc(p.name)}</h2>
    <p class="sheet-text pro-head-say" role="status">Elle suit ce profil à chaque partie, sur tous les appareils.</p>
    <div class="head-grid">${headGridHtml({ cur, unlocked: unlockedOf(p), act: 'pro-head-pick' }).replace(/\sdisabled>/g, ' aria-disabled="true">')}</div>`,
    'heads'
  );
}

function openRename(core, p, err = '') {
  core.openModal(
    `<h2 class="sheet-title">Renommer</h2>
    <form class="pro-rename-form" data-form="pro-rename" autocomplete="off">
      <input class="input" name="name" maxlength="24" value="${core.esc(p.name)}" aria-label="Nouveau nom" enterkeyhint="done">
      <p class="join-err" role="alert">${core.esc(err)}</p>
      <div class="sheet-actions"><button class="btn btn-secondary" type="button" data-act="close">Annuler</button><button class="btn btn-primary" type="submit">Renommer</button></div>
    </form>`,
    'rename'
  );
  const input = document.querySelector('.pro-rename-form input');
  input?.focus();
  input?.select();
}

/** Formulaire de renommage (app.js : submit). */
export async function submit(form, core) {
  const p = profileOf(core);
  if (!p) return;
  const name = String(form.elements.name.value ?? '').trim().replace(/\s+/g, ' ');
  const err = form.querySelector('.join-err');
  if (!name) return void (err.textContent = 'Un nom, s’il vous plaît.');
  if (name === p.name) return core.closeModal();
  if (p.essai) {
    essaiStore.set({ name });
    core.closeModal();
    core.refreshPane(here(core));
    return;
  }
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  const r = await core.profiles.patch(p.id, { name });
  btn.disabled = false;
  if (r?.ok) {
    core.closeModal();
    core.toast(`Désormais ${name}`, { now: true });
    core.refreshPane(here(core));
    return;
  }
  err.textContent =
    r?.error === 'name_taken' ? 'Ce nom est déjà pris par un autre profil.' : r?.status === 0 ? 'Hors ligne : réessayez plus tard.' : 'Nom refusé.';
}

function openRule(core, ruleId) {
  const r = U.RULE[ruleId];
  if (!r) return;
  const p = profileOf(core);
  const own = unlockedOf(p).has(r.id);
  const facts = st.data?.facts;
  const pr = facts ? U.progressOf(r, facts) : null;
  const look = st.draft ?? U.lookOf(p.name, p);
  const rewards = U.rewardsOf(r.id);
  core.openModal(
    `<div class="pro-rulesheet${own ? ' is-done' : ''}">
      ${medalSvg(r.id, 'pro-rs-medal')}
      <h2 class="sheet-title">${core.esc(r.label)}</h2>
      <p class="sheet-text">${core.esc(r.desc)}</p>
      ${own ? '<p class="pro-rs-ok">Atteint</p>' : pr ? `<span class="pro-bar pro-rs-bar" style="--at:${pr.cur / pr.goal}"><small class="num">${core.fmt(pr.cur)} / ${core.fmt(pr.goal)}</small></span>` : ''}
      ${rewards.length ? `<h3 class="pf-h">Débloque</h3><ul class="pro-rewards pro-rs-rewards">${rewards.map((x) => `<li class="pro-reward">${rewardPreview(x, look)}<small>${KIND_LABEL[x.kind]} · ${core.esc(x.label)}</small></li>`).join('')}</ul>` : '<p class="hint">Une médaille à épingler sous sa bannière.</p>'}
    </div>`,
    'rule'
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function edit(core, fn) {
  const p = profileOf(core);
  if (!p) return;
  const next = structuredClone(st.draft ?? U.lookOf(p.name, p));
  next.medals = [...(next.medals ?? [])];
  fn(next);
  st.draft = same(next, U.lookOf(p.name, p)) ? null : next;
  core.refreshPane(here(core));
}

export const actions = {
  // Retour : le Classement reprend sa position et le focus revient sur la rangée touchée (js/ui/ranking.js)
  'pro-back': (_el, core) => (st.from ? core.openPane(st.from, st.from === 'profil' ? { id: st.back } : st.from === 'classement' ? { back: true } : undefined) : core.closePane()),
  'pro-essai': (_el, core) => {
    const back = st.id;
    core.openPane('profil', { id: ESSAI, from: here(core) });
    st.back = back;
  },
  'pro-tab': (el, core) => {
    st.swap = st.tab !== el.dataset.tab;
    st.tab = el.dataset.tab;
    core.refreshPane(here(core));
    if (st.tab === 'camps') core.syncCampaigns?.();
  },
  'moi-resume': (el, core) => {
    core.closePane();
    core.resumeCampaign(el.dataset.id);
  },
  'moi-camp-new': (_el, core) => {
    core.closePane();
    // comme la bannière « Campagne » de l'écran Jouer : la page du mode, prête à partir
    setupActions['setup-opt']({ dataset: { key: 'mode', v: 'adventure', tab: 'new' } }, core);
  },
  'pro-kind': (el, core) => {
    st.kind = el.dataset.kind;
    core.refreshPane(here(core));
  },
  'pro-target': (el, core) => {
    st.target = el.dataset.t;
    core.refreshPane(here(core));
  },
  'pro-part': (el, core) => edit(core, (l) => (l[fieldKey(el.dataset.kind)] = el.dataset.id)),
  'pro-medal': (el, core) =>
    edit(core, (l) => {
      const id = el.dataset.rule;
      if (l.medals.includes(id)) l.medals = l.medals.filter((m) => m !== id);
      else if (l.medals.length < U.MEDALS_MAX) l.medals.push(id);
      else {
        l.medals.shift();
        l.medals.push(id);
      }
    }),
  'pro-locked': (el, core) => openRule(core, el.dataset.rule),
  'pro-rule': (el, core) => openRule(core, el.dataset.rule),
  'pro-cancel': (_el, core) => {
    st.draft = null;
    core.refreshPane(here(core));
  },
  'pro-save': async (_el, core) => {
    const p = profileOf(core);
    if (!p || !st.draft || st.saving) return;
    st.saving = true;
    core.refreshPane(here(core));
    const r = p.essai ? (essaiStore.set({ look: st.draft }), { ok: true }) : await core.profiles.patch(p.id, { look: st.draft });
    st.saving = false;
    if (r?.ok) {
      st.draft = null;
      core.toast('Armoiries enregistrées', { now: true });
    } else {
      core.toast(r?.status === 0 ? 'Hors ligne' : r?.status === 403 ? 'Pièce pas encore débloquée' : 'Enregistrement refusé', {
        sub: r?.status === 0 ? 'Les armoiries s’enregistrent une fois en ligne.' : '',
        now: true,
      });
    }
    core.refreshPane(here(core));
  },
  'pro-head': (_el, core) => {
    const p = profileOf(core);
    if (p) openHeads(core, p);
  },
  'pro-head-pick': (el, core) => {
    const p = profileOf(core);
    if (!p) return;
    if (!canPickHead(el.dataset.h, unlockedOf(p), headOfP(core, p))) {
      // tête verrouillée (touchable, aria-disabled) : la feuille dit ce qui la débloque (un toast passerait dessous)
      const r = RULE[headNeed(el.dataset.h)];
      const name = (el.getAttribute('aria-label') ?? '').split(' : ')[0] || 'Cette tête';
      const say = document.querySelector('.pro-head-say');
      if (say) say.textContent = `${name} est verrouillée${r ? ` : à débloquer avec le palier « ${r.label} »` : ''}.`;
      return;
    }
    core.closeModal();
    if (p?.essai) essaiStore.set({ head: el.dataset.h });
    else if (p) core.pickHead(p.name, el.dataset.h).then(() => core.refreshPane(here(core)));
    core.refreshPane(here(core));
  },
  'pro-rename': (_el, core) => {
    const p = profileOf(core);
    if (p) openRename(core, p);
  },
};

/** Profils changés : la vitrine suit (sans rejouer l'entrée). */
export function sync(core) {
  // un résultat a pu être compté (partie, duel en ligne) : statistiques et bilan « En ligne : V-D » relus
  if (st.load === 'ok') st.stale = true;
  if (SHOWN.has(core.paneName())) core.refreshPane(here(core));
}
