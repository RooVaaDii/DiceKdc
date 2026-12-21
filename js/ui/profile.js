// Page profil (panneau « profil », arg { id, from, local }) : la bannière, puis, sur un profil de l'appareil, deux onglets
// Statistiques (ouvert d'office) et Exploits (route des trophées, paliers), et Campagnes dans l'onglet Moi.
// Profil de l'appareil (isLocal) : le joueur de l'appareil, le profil d'essai, ou un joueur connu ici (habitués, joueurs
// de l'écran Jouer) ; sa bannière, son nom et sa tête se modifient. Le profil d'un joueur absent de l'appareil (ouvert
// depuis le Classement) montre sa bannière et ses statistiques, rien d'autre.
// La bannière se modifie dans la fenêtre « Ma bannière » (st.edit) : aperçu collé en haut, rubriques collées dessous.
// Elle est validée par le serveur (PATCH /api/profiles/:id { look }) d'après les paliers atteints.
import * as U from '../unlocks.js';
import { RULE } from '../unlocks.js';
import { PSEUDO_MAX } from '../elo.js';
import { HEADS, headHtml } from '../heads.js';
import { medalSvg, partSwatch, pruneShared } from './arms.js';
import { plateHtml, partPreview, frameThumb, liveShine } from './plate.js';
import { prestigeCard } from './prestige.js';
import { ensureFx, mountBanners, FX_BLEED } from './fx.js';
import { statsHtml, scrollRoot } from './ranking.js';
import { onlineRecord, recordText } from './online.js';
import { revealFor } from './reveal.js';
import { meName } from './me.js';
import * as S from '../store.js';
import * as CSTORE from '../campaign/store.js';
import { actions as setupActions } from './setup.js';

export const title = 'Profil';

/** Bilan des duels en ligne (« En ligne : 7 victoires, 5 défaites »), s'il y en a. */
const onlineLine = (d) => {
  const r = onlineRecord(d);
  return r ? `<p class="pf-online">${recordText(r)}</p>` : '';
};

const TABS = [
  ['stats', 'Statistiques'],
  ['exploits', 'Exploits'],
];
// Onglet « Moi » (panneau moi, js/ui/mine.js) : la même page pour le joueur de l'appareil, avec ses campagnes
const MINE_TABS = [...TABS, ['camps', 'Campagnes']];
const SHOWN = new Set(['profil', 'moi']);
const here = (core) => (core.paneName() === 'moi' ? 'moi' : 'profil');
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Rubriques de la fenêtre « Ma bannière ». */
const ED_TABS = [
  ['perso', 'Personnage'],
  ['cadre', 'Cadre'],
  ['fond', 'Fond'],
  ['couleurs', 'Couleurs'],
  ['meuble', 'Meuble'],
  ['prestige', 'Prestige'],
  ['effet', 'Effet'],
  ['medailles', 'Médailles'],
];
const KIND_LABEL = { head: 'Tête', field: 'Fond', tincture: 'Couleur', charge: 'Meuble', frame: 'Cadre', fx: 'Effet' };
// familles de cadres (les effets portent la leur : PARTS.fx[i].fam) : Fer puis Fer de braise, Or puis Royal
const FRAME_FAM = { braise: 'fer', royal: 'or' };

// Profil d'essai : tout est débloqué, rien ne part au serveur (bannière, nom et tête gardés sur l'appareil).
export const ESSAI = 'essai';

// état du panneau (un seul profil ouvert à la fois)
let st = fresh(null);
function fresh(id) {
  // swap : le contenu glisse à l'arrivée et au changement d'onglet, pas à chaque retouche ;
  // bar : barre Enregistrer déjà montrée (elle ne remonte qu'à son apparition) ;
  // edit : fenêtre « Ma bannière » ouverte, ed : sa rubrique ; draft / head : brouillon du look et de la tête
  return { id, from: null, local: false, load: 'idle', data: null, tab: 'stats', edit: id === ESSAI, ed: 'perso', draft: null, head: null, navX: 0, jump: false, top: false, saving: false, entered: false, swap: true, bar: false };
}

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
/** Paliers atteints (exploits, médailles, compteurs). */
const unlockedOf = (p) => new Set(p?.unlocks ?? []);
/** Droits sur les pièces et les têtes : paliers atteints et droits acquis figés (js/unlocks.js, rightsOf). */
const rightsOf = (p) => U.rightsOf(p);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fold = (n) => String(n ?? '').trim().toLowerCase();
/** Profil du joueur de l'appareil (« C'est toi »). */
const isMe = (core, p) => !!p && !!meName(core) && fold(meName(core)) === fold(p.name);
/**
 * Profil de l'appareil, donc modifiable (bannière, nom, tête) et avec ses exploits : l'onglet Moi, le profil d'essai,
 * le joueur de l'appareil, un habitué de l'appareil, un joueur de l'écran Jouer, ou un profil ouvert depuis l'écran
 * Jouer (« Profil et bannière »). Un joueur absent de l'appareil (Classement) : lecture seule.
 */
const isLocal = (core, p) => {
  if (!p) return false;
  if (p.essai || core.paneName() === 'moi' || st.local || isMe(core, p)) return true;
  const k = fold(p.name);
  if (S.loadRoster().some((n) => fold(n) === k)) return true;
  const s = core.getGame?.() ? null : core.getSetup?.();
  return !!s && (s.names ?? []).some((n, i) => !s.bots?.[i] && fold(n) === k);
};
/** Look envoyé au serveur : la forme v2 exacte (les clés de DEFAULT_LOOK, rien d'autre). */
const lookV2 = (l) => ({ ...Object.fromEntries(Object.keys(U.DEFAULT_LOOK).map((k) => [k, k === 'medals' ? [...(l.medals ?? [])] : l[k] ?? U.DEFAULT_LOOK[k]])), v: U.LOOK_VERSION });

/* ------------------------------------------------------------------ */
/* Vitrine                                                             */
/* ------------------------------------------------------------------ */

function showcase(core, p, look, own) {
  return `<header class="pro-show" style="--fxb:${FX_BLEED}">
    ${plateHtml({ ...p, head: headOfP(core, p) }, look, { h: 80, edit: own, cls: 'pro-plate' })}
    ${p.essai ? '<p class="pro-essai">Profil d’essai : tout est débloqué, rien n’est enregistré en ligne.</p>' : ''}
    ${own ? `<button class="btn btn-secondary btn-block pro-ed-open" type="button" data-act="pro-ed-open">${core.ico('edit')}Ma bannière</button>` : ''}
  </header>`;
}

/** Avancée des paliers (en tête des Exploits). */
function got(core, p) {
  const unlocked = unlockedOf(p);
  const peak = st.data?.peak ?? p.trophies ?? 0;
  return `<p class="pro-got"><span class="pro-got-bar" style="--at:${unlocked.size / U.RULES.length}"></span><small>${unlocked.size} / ${U.RULES.length} paliers${peak > (p.trophies ?? 0) ? ` · record ${core.fmt(peak)} trophées` : ''}</small></p>`;
}

/* ------------------------------------------------------------------ */
/* Fenêtre « Ma bannière »                                             */
/* ------------------------------------------------------------------ */

/** Cadres et effets : regroupés par famille (la famille la plus commune d'abord), puis par rareté. */
function byFamily(list, famOf) {
  const tier = (x) => U.tierOf(x.need);
  const fams = new Map();
  list.forEach((x, i) => {
    const f = famOf(x);
    if (!fams.has(f)) fams.set(f, { min: 9, first: i, items: [] });
    const g = fams.get(f);
    g.min = Math.min(g.min, tier(x));
    g.items.push([x, i]);
  });
  return [...fams.values()]
    .sort((a, b) => a.min - b.min || a.first - b.first)
    .flatMap((g) => g.items.sort((a, b) => tier(a[0]) - tier(b[0]) || a[1] - b[1]).map(([x]) => x));
}

const lockTag = (core, need) => `<i class="sw-lock">${core.ico('lock')}</i><small class="pro-ed-need">${core.esc(RULE[need]?.label ?? '')}</small>`;

/** Case d'une rubrique : verrouillée (désactivée, cadenas et palier) si `need` est donné. */
function edButton(core, k, v, inner, { on = false, need = null, label = '', cls = '' } = {}) {
  const open = !need || on;
  return `<button type="button" class="sw${cls ? ` ${cls}` : ''}${open ? '' : ' is-locked'}" data-act="pro-ed-set" data-k="${k}" data-v="${core.esc(v)}" aria-pressed="${on}"${open ? '' : ' disabled'} aria-label="${core.esc(label)}${open ? '' : ` : verrouillé, ${core.esc(RULE[need]?.label ?? '')}`}">${inner}${open ? '' : lockTag(core, need)}</button>`;
}

function edPanel(core, p, look, head) {
  const { esc } = core;
  const unlocked = unlockedOf(p);
  const rights = rightsOf(p);
  const part = (kind, x) => (U.owns(kind, x.id, rights) ? null : x.need ?? null);
  const tinctRow = (k, title) =>
    `<h4 class="pro-ed-sub">${title}</h4><div class="pro-grid pro-grid-tincture">${U.PARTS.tincture
      .map((t) => edButton(core, k, t.id, `${partSwatch('tincture', t.id, look)}<span>${esc(t.label)}</span>`, { on: look[k] === t.id, need: part('tincture', t), label: `${title} : ${t.label}` }))
      .join('')}</div>`;
  switch (st.ed) {
    case 'perso': {
      const cur = headOfP(core, p);
      return `<div class="pro-grid pro-ed-heads">${HEADS.map((h) =>
        edButton(core, 'head', h.id, `${headHtml(h.id)}<span>${esc(h.label)}</span>`, { on: head === h.id, need: h.id === cur || U.ownsHead(h.id, rights) ? null : U.headNeed(h.id), label: h.label })
      ).join('')}</div>`;
    }
    case 'cadre':
      return `<div class="pro-grid pro-grid-frame">${byFamily(U.PARTS.frame, (f) => f.fam ?? FRAME_FAM[f.id] ?? f.id)
        .map((f) => edButton(core, 'frame', f.id, `${frameThumb(f.id, look)}<span>${esc(f.label)}</span>`, { on: look.frame === f.id, need: part('frame', f), label: `Cadre ${f.label}` }))
        .join('')}</div>`;
    case 'fond':
      return `<div class="pro-grid pro-grid-field">${U.PARTS.field
        .map((f) => edButton(core, 'field', f.id, `${partSwatch('field', f.id, look)}<span>${esc(f.label)}</span>`, { on: look.field === f.id, need: part('field', f), label: `Fond ${f.label}` }))
        .join('')}</div>`;
    case 'couleurs':
      return `${tinctRow('t1', 'Couleur du fond')}${tinctRow('t2', 'Seconde couleur')}`;
    case 'meuble':
      return `<div class="pro-grid pro-grid-charge">${U.PARTS.charge
        .map((c) => edButton(core, 'charge', c.id, `${partSwatch('charge', c.id, look)}<span>${esc(c.label)}</span>`, { on: look.charge === c.id, need: part('charge', c), label: `Meuble ${c.label}` }))
        .join('')}</div>${tinctRow('ct', 'Couleur du meuble')}`;
    case 'prestige': {
      const L = U.levelOf(p).level;
      const worn = U.prestigeOf(look, L);
      const wid = typeof worn === 'string' ? worn : worn?.id ?? null;
      return `<p class="pro-ed-hint">Ton niveau : ${L}. Le médaillon porte toujours ton niveau ; tu choisis l’habit parmi les rangs atteints.</p>
        <div class="pro-ed-cards">${U.PRESTIGE.map((R) => {
          const open = L >= R.lvl;
          const n = R.lvl - L;
          const state = !open ? 'locked' : R.id === wid ? 'worn' : 'open';
          return `<button type="button" class="pro-ed-card" data-act="pro-ed-set" data-k="prestige" data-v="${R.id}" aria-pressed="${R.id === wid}"${open ? '' : ' disabled'} aria-label="Prestige ${esc(R.label)}, niveau ${R.lvl}${open ? '' : ', verrouillé'}">${prestigeCard(R.id, state, open ? '' : `${n} niveau${n > 1 ? 'x' : ''}`)}</button>`;
        }).join('')}</div>`;
    }
    case 'effet': {
      const none = edButton(core, 'fx', 'aucun', '<span class="pro-ed-fxname">Aucun effet</span>', { on: look.fx === 'aucun', label: 'Aucun effet' });
      const list = byFamily(U.PARTS.fx.filter((x) => x.id !== 'aucun'), (x) => x.fam ?? x.id);
      return `<p class="pro-ed-hint">L’effet se voit sur l’aperçu, en haut.</p><div class="pro-grid pro-ed-fxlist">${none}${list
        .map((x) => {
          const need = part('fx', x);
          return edButton(core, 'fx', x.id, `<span class="pro-ed-fxname">${esc(x.label)}</span>${!need && x.need ? `<small class="pro-ed-fxneed">${esc(RULE[x.need]?.label ?? '')}</small>` : ''}`, { on: look.fx === x.id, need, label: `Effet ${x.label}` });
        })
        .join('')}</div>`;
    }
    case 'medailles': {
      const mine = U.RULES.filter((r) => unlocked.has(r.id));
      return `<p class="pro-ed-hint">Jusqu’à ${U.MEDALS_MAX} sur ta bannière.</p>
        ${mine.length ? '' : '<p class="empty">Aucun palier atteint pour l’instant : vois l’onglet Exploits.</p>'}
        <div class="pro-grid pro-grid-medals">${mine.map((r) => {
          const at = look.medals.indexOf(r.id);
          return edButton(core, 'medal', r.id, `${medalSvg(r.id, 'sw-m')}<span>${esc(r.label)}</span>${at >= 0 ? `<b class="pro-ed-medn">${at + 1}</b>` : ''}`, { on: at >= 0, label: `Médaille ${r.label}` });
        }).join('')}</div>`;
    }
  }
  return '';
}

function editor(core, p) {
  const base = U.lookOf(p.name, p);
  const look = st.draft ?? base;
  const head = st.head ?? headOfP(core, p);
  const title = ED_TABS.find(([k]) => k === st.ed)?.[1] ?? '';
  const nav = `<div class="pro-ed-nav"><div class="seg pro-ed-seg" role="tablist" aria-label="Rubriques">${ED_TABS.map(
    ([k, t]) => `<button type="button" role="tab" data-act="pro-ed-tab" data-ed="${k}" aria-selected="${k === st.ed}">${t}</button>`
  ).join('')}</div></div>`;
  const dirty = !!(st.draft || st.head);
  const bar = dirty
    ? `<div class="pro-save${st.bar ? '' : ' is-new'}"><button class="btn btn-secondary" type="button" data-act="pro-cancel">Annuler</button><button class="btn btn-primary" type="button" data-act="pro-save"${st.saving ? ' disabled' : ''}>${st.saving ? 'Envoi…' : 'Enregistrer'}</button></div>`
    : '';
  st.bar = dirty;
  return `<div class="pro-ed" style="--fxb:${FX_BLEED}">
      <div class="pro-ed-prev"><div class="pro-ed-plate">${plateHtml({ ...p, head }, look, { h: 80, cls: 'pro-ed-preview' })}</div></div>
      ${nav}
      <section class="pro-ed-panel" role="tabpanel" aria-label="${core.esc(title)}"><h3 class="pro-ed-h">${core.esc(title)}</h3>${edPanel(core, p, look, head)}</section>
      ${bar}
    </div>`;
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
    .map((x) => `<li class="pro-reward" title="${core.esc(`${KIND_LABEL[x.kind] ?? ''} : ${x.label}`)}">${rewardPreview(x, look)}<small>${core.esc(x.label)}</small></li>`)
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
  return `${got(core, p)}${road(core, p, facts, look)}${wait}${groups}`;
}

/* ------------------------------------------------------------------ */
/* Vue                                                                 */
/* ------------------------------------------------------------------ */

function statsBody(core) {
  if (isEssai()) return '<p class="hint">Le profil d’essai n’a pas de statistiques.</p>';
  return st.load === 'ok'
    ? `${onlineLine(st.data)}${statsHtml(core, st.data)}`
    : `<p class="hint">${st.load === 'err' ? 'Statistiques indisponibles hors ligne.' : 'Chargement des statistiques…'}</p>`;
}

export function render(_game, core, arg) {
  const id = arg?.id ?? st.id;
  if (id !== st.id) st = fresh(id);
  if (arg?.from !== undefined) st.from = arg.from;
  if (arg?.local) st.local = true;
  if (arg?.tab) {
    st.tab = arg.tab;
    arg.tab = null;
  }
  const mine = core.paneName() === 'moi';
  if (!mine && st.tab === 'camps') st.tab = 'stats';
  const p = profileOf(core);
  const own = isLocal(core, p);
  if (p && !own) st.edit = false;
  if (st.edit && p) {
    return `<div class="pro pro-ed-view" data-view="edit">
      <div class="pro-top"><button class="btn btn-ghost pf-back" type="button" data-act="pro-ed-close">${core.ico('back')}Profil</button><h2 class="pro-ed-title">Ma bannière</h2></div>
      ${editor(core, p)}
    </div>`;
  }
  st.bar = false;
  const back = `<div class="pro-top">${st.from ? `<button class="btn btn-ghost pf-back" type="button" data-act="pro-back">${core.ico('back')}Retour</button>` : '<i></i>'}${
    isEssai()
      ? ''
      : mine
      ? `<span class="pro-top-r"><button class="btn btn-ghost pro-try" type="button" data-act="me-switch">${core.ico('people', 'pro-top-ico')}Changer de joueur</button></span>`
      : `<span class="pro-top-r">${
          p && !isMe(core, p)
            ? `<button class="btn btn-ghost pro-try" type="button" data-act="me-set" data-name="${core.esc(p.name)}">C’est moi</button>`
            : p
              ? '<span class="pro-me-tag">C’est toi</span>'
              : ''
        }<button class="btn btn-ghost pro-try" type="button" data-act="pro-essai">Tout essayer</button></span>`
  }</div>`;
  if (!p) {
    return `<div class="pro">${back}<p class="empty">${st.load === 'err' ? 'Profil introuvable (hors ligne ?).' : 'Chargement du profil…'}</p></div>`;
  }
  const look = U.lookOf(p.name, p);
  // quelqu'un d'autre : sa bannière et ses statistiques, sans onglets ni exploits
  if (!own) {
    return `<div class="pro${st.entered ? '' : ' pro-enter'}" data-tab="stats">${back}
    ${showcase(core, p, look, false)}
    <h3 class="pro-h">Statistiques</h3>
    <div class="pro-body${st.swap ? ' is-swap' : ''}">${statsBody(core)}</div></div>`;
  }
  let body;
  if (st.tab === 'exploits') body = exploits(core, p, look);
  else if (st.tab === 'camps') body = campaigns(core, p);
  else body = statsBody(core);
  return `<div class="pro${st.entered ? '' : ' pro-enter'}" data-tab="${st.tab}">${back}
    ${showcase(core, p, look, true)}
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
  const b = el.querySelector('.pro-plate .plate-troph [data-count]');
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
 * Fenêtre « Ma bannière » : la barre des rubriques se colle juste sous l'aperçu (lui-même collé en haut) ; sa hauteur
 * est suivie (--edprev). La barre défile de côté dans sa bande : sa position est gardée d'un rendu à l'autre et la
 * rubrique choisie y reste en vue. Au changement de rubrique, le haut de la rubrique revient juste sous la barre.
 */
let prevRo = null;
function editorAfter(el) {
  prevRo?.disconnect();
  prevRo = null;
  const ed = el.querySelector('.pro-ed');
  if (!ed) return;
  const prev = ed.querySelector('.pro-ed-prev');
  const set = () => ed.style.setProperty('--edprev', `${prev.getBoundingClientRect().height.toFixed(2)}px`);
  set();
  if ('ResizeObserver' in window) {
    prevRo = new ResizeObserver(set);
    prevRo.observe(prev);
  }
  const nav = ed.querySelector('.pro-ed-nav');
  if (nav) {
    nav.scrollLeft = st.navX;
    const b = nav.querySelector('[aria-selected="true"]');
    if (b) {
      const nr = nav.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const l = br.left - nr.left + nav.scrollLeft - 14;
      const r = br.right - nr.left + nav.scrollLeft + 14 - nav.clientWidth;
      if (nav.scrollLeft > l) nav.scrollLeft = l;
      else if (nav.scrollLeft < r) nav.scrollLeft = r;
    }
    st.navX = nav.scrollLeft;
    nav.addEventListener('scroll', () => (st.navX = nav.scrollLeft), { passive: true });
  }
  const box = scrollRoot(ed);
  if (st.jump && box && nav) {
    const panel = ed.querySelector('.pro-ed-panel');
    const gap = nav.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
    if (gap > 0) box.scrollTop -= gap;
  }
  st.jump = false;
}

export function after(el, core) {
  if (!st.id) return;
  st.swap = false;
  pruneShared();
  liveShine(true);
  ensureFx();
  // une seule bannière animée : la mienne (ou l'aperçu de l'éditeur) ; les vignettes restent figées
  mountBanners(el, { scroller: scrollRoot(el.querySelector('.pro')), max: 1 });
  if (st.top) {
    st.top = false;
    const box = scrollRoot(el.querySelector('.pro'));
    if (box) box.scrollTop = 0;
  }
  editorAfter(el);
  if ((st.load === 'idle' || st.stale) && !isEssai()) load(core);
  const p = profileOf(core);
  if (!st.entered && p && !st.edit) {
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
/* Feuilles : nom, palier                                              */
/* ------------------------------------------------------------------ */

function openRename(core, p, err = '') {
  core.openModal(
    `<h2 class="sheet-title">Renommer</h2>
    <form class="pro-rename-form" data-form="pro-rename" autocomplete="off">
      <input class="input" name="name" maxlength="${PSEUDO_MAX}" value="${core.esc(p.name)}" aria-label="Nouveau nom" enterkeyhint="done">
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
  const typed = String(form.elements.name.value ?? '').trim().replace(/\s+/g, ' ');
  if (typed === p.name) return core.closeModal();
  // 14 caractères au plus (les noms plus longs déjà pris sont gardés tant qu'on n'y touche pas)
  const name = typed.slice(0, PSEUDO_MAX).trim();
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
  const look = U.lookOf(p.name, p);
  const rewards = U.rewardsOf(r.id);
  core.openModal(
    `<div class="pro-rulesheet${own ? ' is-done' : ''}">
      ${medalSvg(r.id, 'pro-rs-medal')}
      <h2 class="sheet-title">${core.esc(r.label)}</h2>
      <p class="sheet-text">${core.esc(r.desc)}</p>
      ${own ? '<p class="pro-rs-ok">Atteint</p>' : pr ? `<span class="pro-bar pro-rs-bar" style="--at:${pr.cur / pr.goal}"><small class="num">${core.fmt(pr.cur)} / ${core.fmt(pr.goal)}</small></span>` : ''}
      ${rewards.length ? `<h3 class="pf-h">Débloque</h3><ul class="pro-rewards pro-rs-rewards">${rewards.map((x) => `<li class="pro-reward">${rewardPreview(x, look)}<small>${KIND_LABEL[x.kind] ?? ''} · ${core.esc(x.label)}</small></li>`).join('')}</ul>` : '<p class="hint">Une médaille à épingler sous sa bannière.</p>'}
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
  const base = U.lookOf(p.name, p);
  const next = structuredClone(st.draft ?? base);
  next.medals = [...(next.medals ?? [])];
  fn(next, p);
  st.draft = same(next, base) ? null : next;
  core.refreshPane(here(core));
}

function openEditor(core, ed = null) {
  st.edit = true;
  if (ed) st.ed = ed;
  st.top = true;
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
  // fenêtre « Ma bannière » : le bouton sous la bannière, ou la tête de la bannière (rubrique Personnage)
  'pro-ed-open': (_el, core) => openEditor(core),
  'pro-head': (_el, core) => openEditor(core, 'perso'),
  'pro-ed-close': (_el, core) => {
    // le brouillon est gardé : il revient à la prochaine ouverture (Annuler l'efface)
    st.edit = false;
    st.swap = true;
    st.top = true;
    core.refreshPane(here(core));
  },
  'pro-ed-tab': (el, core) => {
    if (st.ed === el.dataset.ed) return;
    st.ed = el.dataset.ed;
    st.jump = true;
    core.refreshPane(here(core));
  },
  'pro-ed-set': (el, core) => {
    if (el.disabled) return;
    const { k, v } = el.dataset;
    if (k === 'head') {
      const p = profileOf(core);
      if (!p) return;
      st.head = v === headOfP(core, p) ? null : v;
      return core.refreshPane(here(core));
    }
    edit(core, (l, p) => {
      if (k === 'medal') {
        if (l.medals.includes(v)) l.medals = l.medals.filter((m) => m !== v);
        else l.medals = [...l.medals, v].slice(-U.MEDALS_MAX);
      } else if (k === 'prestige') {
        // le plus haut rang atteint : « auto », pour suivre les prochains rangs
        const top = U.rankOfLevel(U.levelOf(p).level);
        l.prestige = v === (typeof top === 'string' ? top : top?.id) ? 'auto' : v;
      } else if (k in U.LOOK_KEYS) l[k] = v;
    });
  },
  'pro-rule': (el, core) => openRule(core, el.dataset.rule),
  'pro-cancel': (_el, core) => {
    st.draft = null;
    st.head = null;
    core.refreshPane(here(core));
  },
  'pro-save': async (_el, core) => {
    const p = profileOf(core);
    if (!p || !(st.draft || st.head) || st.saving) return;
    st.saving = true;
    core.refreshPane(here(core));
    let r = { ok: true };
    if (p.essai) {
      essaiStore.set({ ...(st.head ? { head: st.head } : {}), ...(st.draft ? { look: lookV2(st.draft) } : {}) });
      st.head = null;
    } else {
      // la tête d'abord (gardée sur l'appareil, puis envoyée), puis le look
      if (st.head) {
        await core.pickHead(p.name, st.head);
        st.head = null;
      }
      if (st.draft) r = await core.profiles.patch(p.id, { look: lookV2(st.draft) });
    }
    st.saving = false;
    if (r?.ok) {
      st.draft = null;
      core.toast('Bannière enregistrée', { now: true });
    } else {
      core.toast(r?.status === 0 ? 'Hors ligne' : r?.status === 403 ? 'Pièce pas encore débloquée' : 'Enregistrement refusé', {
        sub: r?.status === 0 ? 'La bannière s’enregistre une fois en ligne.' : '',
        now: true,
      });
    }
    core.refreshPane(here(core));
  },
  'pro-rename': (_el, core) => {
    const p = profileOf(core);
    if (p && isLocal(core, p)) openRename(core, p);
  },
};

/** Profils changés : la vitrine suit (sans rejouer l'entrée). */
export function sync(core) {
  // un résultat a pu être compté (partie, duel en ligne) : statistiques et bilan « En ligne : V-D » relus
  if (st.load === 'ok') st.stale = true;
  if (SHOWN.has(core.paneName())) core.refreshPane(here(core));
}
