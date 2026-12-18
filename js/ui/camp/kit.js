// Campagne : kit commun des écrans (plan §5). Rien que les composants et les jetons de l'app ; styles dans
// css/camp-kit.css (classes ck-*). Deux parties :
//   1. Kit de la refonte (ci-dessous) : barre commune, bandeau du joueur, liste de choix, ligne de héros, cœurs et
//      boucliers, prix, feuille Compagnie, chronique. Ses gestionnaires (camp-pick, camp-company) sont dans
//      `actions`, agrégé par js/ui/campaign.js.
//   2. Héritage : morceaux de l'ancienne interface partagés par plusieurs écrans (en fin de fichier) ; ils
//      partiront quand plus aucun écran ne s'en servira.
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import { POWERS, RARITIES, POWER_DIE } from '../../powers.js';
import { STYLE_WORD } from '../../dice-styles.js';
import { powerBadge } from '../power-icons.js';
import { classArt, relicIcon, heartIcon, shieldIcon } from '../camp-art.js';
import { icon } from '../icons.js';
import { headHtml } from '../../heads.js';

/* ================================================================== */
/* 1. Kit de la refonte                                                */
/* ================================================================== */

/** Choisir en deux touchers (toucher teinte la ligne, le bouton principal valide) ; false : un toucher valide. */
export const CONFIRM_TWICE = true;

/** Icône (icons.js) de chaque sorte d'intention de l'ennemi (D.ENEMIES[…].deck[].k). */
export const INTENT_ICON = { hit: 'sword', drain: 'drop', charge: 'hourglass', armor: 'shield', min: 'shield', guard: 'guard', heal: 'heal', break: 'shatter', enrage: 'skull', gold: 'steal' };

const n1 = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
const ROMAN_K = ['I', 'II', 'III', 'IV', 'V'];

/** Icône en tracé d'une intention (k : hit, drain…), classe icon ck-int-ico. */
export const intentIcon = (k) => icon(INTENT_ICON[k] ?? 'sword', 'ck-int-ico');

/**
 * Écran de campagne du kit : `<main class="screen ck-screen ck-<cls>">`. Il ne porte pas la classe .camp : les
 * surcharges héritées de css/camp-kit.css (plaques aplaties, boutons, puces) ne s'y appliquent pas, les composants
 * de l'app y gardent leur dessin. Le kit, posé dans un ancien écran .camp, en hérite.
 */
export const ckScreen = (cls, inner) => `<main class="screen ck-screen ck-${cls}" data-scroll>${inner}</main>`;

/**
 * Barre commune (grille de .game-top : 44 · 44 · 1fr · 44 · 44) : menu ; `lead` en colonne 2 (bouton facultatif) ;
 * au centre `k` en petites capitales et `v` en fraktur ; à droite la compagnie et l'or (company: false pour l'ôter).
 */
export function topBar(g, core, { k = '', v = '', lead = '', company = true } = {}) {
  const c = g.campaign;
  return `<header class="game-top ck-top">
    <button class="icon-btn" type="button" data-act="menu-open" aria-haspopup="dialog" aria-label="Menu">${icon('menu')}</button>
    ${lead ? `<span class="ck-top-lead">${lead}</span>` : ''}
    <p class="goal ck-goal">${k ? `<span class="goal-k">${core.esc(k)}</span>` : ''}${v !== '' ? ` <span class="goal-v num">${core.esc(String(v))}</span>` : ''}</p>
    ${company ? `<button class="ck-company" type="button" data-act="camp-company" aria-haspopup="dialog" aria-label="La compagnie : ${c.gold} or">${icon('people')}<span class="num">${c.gold}</span></button>` : ''}
  </header>`;
}

/** Bandeau du joueur concerné (écran personnel) : tête de 48 px, nom en fraktur, `sub` dessous, `end` à droite. */
export function playerBand(g, i, core, { sub = '', end = '' } = {}) {
  const p = g.players[i];
  return `<div class="card ck-band" data-key="band${i}">
    ${headHtml(p.head ?? core.headOf(p.name), 'ck-band-head')}
    <span class="ck-band-main"><b class="ck-band-name">${core.esc(p.name)}</b>${sub ? `<span class="ck-band-sub">${sub}</span>` : ''}</span>
    ${end ? `<span class="ck-band-end">${end}</span>` : ''}
  </div>`;
}

const PICKED = new Map(); // clé de liste -> id choisi (état local à l'interface, jamais dans le moteur)

/** Choix en cours d'une liste (`key`), ou null. */
export const picked = (key) => PICKED.get(key) ?? null;

/** Oublie le choix d'une liste (après validation, ou en quittant l'écran). */
export const unpick = (key) => PICKED.delete(key);

/**
 * Liste de choix : une plaque par ligne ; toucher teinte la ligne (camp-pick) et le bouton principal (choiceButton)
 * prend son libellé. `key` : identifie la liste (ex. `talent-0-3`) ; `act` : action de validation ; items :
 * { id, title, sub?, lead? (HTML à gauche), end? (HTML à droite), label (texte du bouton, « Prendre Riposte »),
 * disabled?, reason? (dit pourquoi, à la place de sub) }. Avec CONFIRM_TWICE à false, toucher valide aussitôt.
 */
export function choiceList(key, items, core, { act } = {}) {
  const cur = picked(key);
  return `<div class="ck-choices" role="group" data-ck="${key}">${items
    .map((it) => {
      const on = cur === it.id && !it.disabled;
      const sub = it.disabled && it.reason ? it.reason : it.sub;
      return `<button class="card row ck-choice${on ? ' on' : ''}" type="button" data-act="${CONFIRM_TWICE ? 'camp-pick' : act}" data-ck="${key}" data-id="${core.esc(String(it.id))}" data-label="${core.esc(it.label ?? it.title)}" aria-pressed="${on}" ${it.disabled ? 'disabled' : ''}>
        ${it.lead ? `<span class="ck-choice-lead">${it.lead}</span>` : ''}
        <span class="row-main"><span class="ck-choice-title">${core.esc(it.title)}</span>${sub ? `<span class="row-sub">${core.esc(sub)}</span>` : ''}</span>
        ${it.end ? `<span class="row-end">${it.end}</span>` : ''}
      </button>`;
    })
    .join('')}</div>`;
}

/** Bouton principal d'une liste de choix : nomme le choix (son label), inactif tant que rien n'est choisi (`idle`). */
export function choiceButton(key, items, core, { act, idle = 'Choisissez', extra = '' } = {}) {
  if (!CONFIRM_TWICE) return '';
  const it = items.find((x) => x.id === picked(key) && !x.disabled);
  return `<button class="btn btn-primary btn-lg ck-confirm" type="button" data-act="${act}" data-ck-confirm="${key}" data-id="${it ? core.esc(String(it.id)) : ''}" ${extra} ${it ? '' : 'disabled'}>${core.esc(it ? (it.label ?? it.title) : idle)}</button>`;
}

/** Cœurs (pleins, vides) et boucliers d'un héros, en tracés ; même structure que l'ancien (.ht[data-k], .sh) pour la séquence du combat. */
export function hearts(c, h, { plusHt = 0, plusSh = 0 } = {}) {
  const max = C.maxHearts(c, h);
  const ht = Array.from({ length: max }, (_, k) => `<span class="ht${k < h.hearts ? ' on' : ''}${k >= h.hearts - plusHt && k < h.hearts ? ' is-new' : ''}" data-k="${k}">${icon('heart')}</span>`).join('');
  const sh = Array.from({ length: h.shields }, (_, k) => `<span class="sh${k >= h.shields - plusSh ? ' is-new' : ''}" data-k="${k}">${icon('shield')}</span>`).join('');
  return `<span class="hearts ck-hearts" role="img" aria-label="${h.hearts} cœurs sur ${max}${h.shields ? `, ${n1(h.shields, 'bouclier')}` : ''}">${ht}${sh ? `<span class="shields">${sh}</span>` : ''}</span>`;
}

/** Cicatrices d'un héros en toutes lettres (« 1 cicatrice sur 3 »), '' sans cicatrice. */
export const scarsText = (h) => (h.scars ? `${n1(h.scars, 'cicatrice')} sur ${D.SCARS_TO_DIE}` : '');

/**
 * Ligne de héros : capybara de la classe, nom, « Chevalier, niveau 3 », cœurs et boucliers, cicatrices.
 * `act` (camp-hero par défaut : sa fiche) ; null : ligne inerte. `end` : HTML à droite.
 */
export function heroRow(g, i, core, { act = 'camp-hero', end = '' } = {}) {
  const c = g.campaign;
  const h = c.heroes[i];
  const tag = act ? 'button' : 'div';
  const cls = h.cls ? `${D.CLASSES[h.cls].name}, niveau ${h.level}` : 'Sans classe';
  const scars = scarsText(h);
  return `<${tag} class="row ck-hero${h.down ? ' is-down' : ''}"${act ? ` type="button" data-act="${act}" data-i="${i}"` : ''} data-key="ckh${i}">
    <span class="ck-hero-art">${h.cls ? classArt(h.cls) : headHtml(g.players[i].head ?? core.headOf(g.players[i].name))}</span>
    <span class="row-main"><span class="ck-hero-top"><b class="ck-hero-name">${core.esc(g.players[i].name)}</b><span class="row-sub">${cls}${h.down ? ', à terre' : ''}</span></span>
      ${h.cls ? `<span class="ck-hero-state">${hearts(c, h)}${scars ? `<span class="ck-scars">${icon('scar')}${scars}</span>` : ''}</span>` : ''}
    </span>
    ${end ? `<span class="row-end">${end}</span>` : ''}
  </${tag}>`;
}

/** Prix en pilule (pièce et montant) ; `gold` : or de la compagnie, la pilule pâlit s'il ne suffit pas. */
export function price(n, { gold = Infinity } = {}) {
  return `<span class="pill ck-price num${gold < n ? ' is-short' : ''}">${icon('coin')}${n} or</span>`;
}

/** Intertitre de section (lys, titre, filet), à la manière de .setup-h, en plus petit. */
export const sectionH = (text, core) => `<h3 class="setup-h ck-h">${core.esc(text)}</h3>`;

/** Chronique : les faits de la compagnie, acte par acte (intertitre « Acte II »), le plus ancien en haut. */
export function chronicle(c, core) {
  const acts = [];
  for (const e of c.chronicle) {
    if (!acts.length || acts.at(-1).a !== e.a) acts.push({ a: e.a, items: [] });
    acts.at(-1).items.push(e);
  }
  return `<div class="ck-chron">${acts.map((x) => `${sectionH(`Acte ${ROMAN_K[x.a] ?? x.a + 1}`, core)}<ol class="ck-chron-list">${x.items.map((e) => `<li>${core.esc(e.text)}</li>`).join('')}</ol>`).join('')}</div>`;
}

/** Feuille Compagnie (HTML) : nom, or et potions, héros (vers leur fiche), reliques décrites, accès à la chronique. */
export function companySheet(g, core) {
  const c = g.campaign;
  const relics = c.relics ?? [];
  return `<button class="icon-btn sheet-x" type="button" data-act="close" aria-label="Fermer">${icon('close')}</button>
    <h2 class="sheet-title">${core.esc(c.name)}</h2>
    <p class="sheet-text ck-purse"><span>${icon('coin')}<b class="num">${c.gold}</b> or</span><span>${icon('potion')}<b class="num">${c.potions}</b> ${c.potions > 1 ? 'potions' : 'potion'}</span></p>
    ${sectionH('Héros', core)}
    <div class="list ck-heroes">${c.heroes.map((_, i) => heroRow(g, i, core)).join('')}</div>
    ${relics.length ? `${sectionH('Reliques', core)}<div class="list ck-relics">${relics.map((id) => `<div class="row ck-relic">${relicIcon(id)}<span class="row-main"><span class="ck-choice-title">${core.esc(D.RELICS[id].name)}</span><span class="row-sub">${core.esc(D.RELICS[id].desc)}</span></span></div>`).join('')}</div>` : ''}
    <div class="list ck-more"><button class="row ck-link" type="button" data-act="camp-journal"><span class="row-main">Chronique</span><span class="row-end">${icon('chevron')}</span></button></div>`;
}

/** Ouvre la feuille Compagnie (classe ck-sheet, pas camp-sheet : les surcharges héritées ne s'y appliquent pas). */
export const openCompany = (core) => core.openModal(companySheet(core.getGame(), core), 'ck-sheet ck-company-sheet');

/** Gestionnaires du kit (agrégés par js/ui/campaign.js). */
export const actions = {
  // toucher une ligne : elle se teinte, le bouton principal prend son libellé ; rien ne part au moteur
  'camp-pick': (el) => {
    const key = el.dataset.ck;
    PICKED.set(key, el.dataset.id);
    const list = el.closest('.ck-choices');
    list?.querySelectorAll('.ck-choice').forEach((r) => {
      const on = r === el;
      r.classList.toggle('on', on);
      r.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll(`[data-ck-confirm="${CSS.escape(key)}"]`).forEach((b) => {
      b.dataset.id = el.dataset.id;
      b.textContent = el.dataset.label;
      b.disabled = false;
    });
  },
  'camp-company': (_el, core) => openCompany(core),
};

/* ================================================================== */
/* 2. Héritage (ancienne interface, partagé par plusieurs écrans)       */
/* ================================================================== */

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

const rarityTag = (id) => `<span class="pill pw-rarity r-${POWERS[id].rarity}">${RARITIES[POWERS[id].rarity].label}</span>`;

/** Cœurs d'un héros (pleins, vides) et ses boucliers. */
export function heartsHtml(c, h, { small = false, plusHt = 0, plusSh = 0 } = {}) {
  const max = C.maxHearts(c, h);
  const hearts = Array.from({ length: max }, (_, k) => `<span class="ht${k < h.hearts ? ' on' : ''}${k >= h.hearts - plusHt && k < h.hearts ? ' is-new' : ''}" data-k="${k}">${heartIcon()}</span>`).join('');
  const shields = Array.from({ length: h.shields }, (_, k) => `<span class="sh${k >= h.shields - plusSh ? ' is-new' : ''}" data-k="${k}">${shieldIcon()}</span>`).join('');
  return `<span class="hearts${small ? ' small' : ''}" aria-label="${h.hearts} cœurs sur ${max}${h.shields ? `, ${h.shields} bouclier${h.shields > 1 ? 's' : ''}` : ''}">${hearts}${shields ? `<span class="shields">${shields}</span>` : ''}</span>`;
}

function xpBar(h) {
  const p = C.xpProgress(h);
  const pct = p.need ? Math.round((p.into / p.need) * 100) : 100;
  return `<span class="xp" style="--xp:${pct}%"><span class="xp-fill"></span></span>`;
}

function heroLine(g, i, core, { xp = true } = {}) {
  const c = g.campaign;
  const h = c.heroes[i];
  return `<li class="hero-line${h.down ? ' is-down' : ''}" data-key="hl${i}">
    <span class="hl-cls adv-port">${h.cls ? classArt(h.cls) : ''}</span>
    <span class="hl-main"><span class="hl-top"><b>${core.esc(g.players[i].name)}</b><span class="hl-lvl">${h.cls ? `${D.CLASSES[h.cls].name} · niv. ${h.level}` : '—'}</span>${h.scars ? `<span class="hl-scar" title="Cicatrices">${'✕'.repeat(h.scars)}</span>` : ''}</span>
    ${h.cls ? heartsHtml(c, h, { small: true }) : ''}${xp && h.cls ? xpBar(h) : ''}</span>
  </li>`;
}

const coin = () => `<svg class="ico coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#d9a93c" stroke="#7a5510" stroke-width="1.6"/><path d="M8.5 12h7M12 8.5v7" stroke="#7a5510" stroke-width="1.6"/></svg>`;

function cardsOfPowers(ids, core, { act, picked = null, price = null } = {}) {
  return ids
    .map((id, k) => {
      const P = POWERS[id];
      const on = picked === id;
      return `<div class="card row pw-card camp-card r-${P.rarity}${on ? ' on' : ''}" style="--i:${k}" data-key="${id}" ${act ? `data-act="${act}" data-id="${id}" role="button" tabindex="0" aria-pressed="${on}"` : ''}>
        <span class="pw-art">${powerBadge(id, POWER_DIE[id], '44px', 'card-die')}</span>
        <span class="row-main stack pw-body" style="--gap:4px">
          <span class="cluster pw-top"><span class="t-17 pw-name">${core.esc(P.name)}</span>${rarityTag(id)}</span>
          <span class="pw-desc muted">${core.esc(P.desc)}</span>
          <span class="pw-state hint pw-die-of">Dé ${STYLE_WORD[POWER_DIE[id]] ?? ''}${price != null ? ` · <b class="price">${coin()}${price}</b>` : ''}</span>
        </span>
      </div>`;
    })
    .join('');
}

function screen(cls, inner) {
  return `<main class="screen camp camp-${cls}" data-scroll>${inner}</main>`;
}

const actorName = (g) => (g.campaign.actor != null ? g.players[g.campaign.actor]?.name ?? '' : '');

function relicCard(id, k, core) {
  return `<button class="relic-card afr-gold" type="button" data-act="camp-relic" data-id="${id}" style="--i:${k}"><i class="rc-medal">${relicIcon(id)}</i><b>${core.esc(D.RELICS[id].name)}</b><span>${core.esc(D.RELICS[id].desc)}</span></button>`;
}

export { ROMAN, rarityTag, xpBar, heroLine, coin, cardsOfPowers, screen, actorName, relicCard };
