// L'Ossuaire : kit partagé par tous les écrans du mode (contrat §5, API figée). Rien d'autre que du HTML en chaîne
// et les feuilles communes (#sheet via core.openModal). Classes .oss-* (css/ossuaire-kit.css).
//
//   ossDie(die, opts)            HTML d'un dé. die = { defId, trait?, value?, faces? } ; value 0 = Joker (★) ;
//                                value null/absent = dé montré par son type (★ s'il a une face Joker, sinon 6).
//                                opts = { size: 'sm'|'md'|'lg', tag: 'span'|'button', act, attrs, key,
//                                         state: 'table'|'held'|'set'|'sealed', faces: bool }
//                                faces: true → bande des 6 faces sous le dé ; l'enveloppe porte alors act/attrs/key.
//                                Corps et points : dieHtml (js/ui/die.js) ; ajoute ★, marque du trait (traitMark),
//                                liseré de rareté (dés spéciaux) et cadenas (scellé).
//   hud(ctx, opts)               barre du haut de la run : menu (≡), biome et étape, Sac ; PV (barre), or, fioles,
//                                cendres. opts = { compact } (combat : une seule ligne, sans biome ni cendres)
//   screenHead(title, sub, opts) en-tête d'écran (Taverne Fraktur), opts = { back: action, backLabel }
//   offerCard(offer, opts)       carte d'offre ; opts = { act, attrs, price, disabled, badge, key, note }
//   relicChip(inst, opts)        pastille de relique (icône + compteur) → feuille d'info ; opts = { key, attrs, name }
//   runeChip(inst, index, opts)  pastille de rune (inst = id de rune) ; opts = { act, disabled, key, attrs, name }
//                                avec opts.act : bouton d'usage (data-act=act data-index=index), sinon → feuille d'info
//   infoAttrs(kind, id)          'data-act="oss-info" data-kind=… data-id=…'
//                                kinds : die (uid ou defId), relic (uid ou defId), rune, trait, enemy, node, heritage,
//                                cercle, combo, biome, curse, runcurse, scroll, fiole, cendres
//   rarityLabel(r)               'Commune' | 'Peu commune' | 'Rare'
//   actions                      oss-info, oss-bag (Sac), oss-menu (Menu), oss-rules, oss-fiole, oss-quit, oss-abandon,
//                                oss-kw / oss-kw-back (lexique, ./glossary.js), oss-tutos (liste des tutos, chaque ligne
//                                appelle oss-tuto-show de ./tuto.js), oss-tuto-toggle, oss-tuto-reset (./tuto.js à la demande)
//
// Feuilles d'info : même carte partout (pièces de ./glossary.js) : nom, durée en étiquette, une phrase, « Ici » avec les
// vrais chiffres, et « Détails » replié. Trait, combinaison, malédiction, parchemin et cendres ouvrent la feuille de leur
// terme. Dans un bouton, kwText({ inert }).
//
// En plus (aides partagées) : NODE_INFO (libellé et phrase par type de nœud), BIOME_COUNT, passiveInfo(p),
// heritageLock(meta, id), cercleBonus(level), whereText(run), cendreIcon(cls), hpBar(hp, max, cls),
// scenePlate(sceneId, opts) : la vignette peinte d'un lieu (art.js sceneArt) dans le cadre 'panel' de l'hôte ;
// l'écran qui la montre appelle drawFrames (js/ui/art.js) dans son after. opts = { band, cls, pos, after }.
//
// Les dessins viennent de ./art.js (agent art), lus par espace de noms et protégés : un dessin manquant
// donne une chaîne vide, jamais une erreur de rendu.
import { dieHtml } from '../die.js';
import { frameHtml } from '../art.js';
import { esc, fmt, ico } from '../../core.js';
import * as ART from './art.js';
import * as session from './session.js';
import {
  AFFIXES, BIOMES, CERCLES, COMBOS, CURSES, DICE, ENEMIES, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS, UNLOCKS, MAX_CERCLE,
} from '../../ossuaire/content/index.js';
import { currentNode, fioleHeal, fiolesBlocked, offerInfo, reachableNodes, useFiole, SCROLL_INFO } from '../../ossuaire/core/run.js';
import { BRUTALITE_MULT, TACTIQUE_POINTS, currentRules } from '../../ossuaire/core/combat.js';
import { DEFAULT_RULES, scoringPossible } from '../../ossuaire/core/scoring.js';
import { availableHeritages, isUnlocked } from '../../ossuaire/core/meta.js';
import { runCurseValue } from '../../ossuaire/core/mods.js';
import {
  actions as kwActions, affixIsPassive, bindState, comboGain, comboPoints, figures, hereHtml, infoHead, intentName, keepSheet, kwText,
  lineHtml, moreHtml, passiveText, phase2Text, relicDetails, relicLive, relicText, richText, runCurseText, scopeOf, shownRun, tagHtml,
  termFor, termSheet, TERMS,
} from './glossary.js';

/** La session vue par les feuilles : hors de l'écran de la descente (Chapelle, préparation), aucun chiffre « Ici ». */
const scene = () => {
  const s = session.state();
  return { ...s, run: s.view ? null : s.run };
};
bindState(scene);

/**
 * Vignette d'un lieu (autel, chapelle, sanctuaire, fin) encadrée comme les cartes de l'hôte : passe-partout crème,
 * cerne d'encre, filet rouille. opts.band : bandeau plus bas (2 : 1) ; opts.after : HTML posé après l'image
 * (un médaillon, par exemple), dans la figure. Repli : '' si le dessin manque.
 */
export function scenePlate(sceneId, opts = {}) {
  const pic = draw(ART.sceneArt, sceneId, { pos: opts.pos });
  if (!pic) return '';
  const cls = String(opts.cls ?? '').replace(/[^\w\s-]/g, '').trim();
  return `<figure class="oss-scene${opts.band ? ' is-band' : ''}${cls ? ` ${cls}` : ''}" data-key="scene-${esc(sceneId)}">${frameHtml('panel', 'oss-scene-frame')}${pic}${opts.after ?? ''}</figure>`;
}

/** Biomes d'une descente (tiers 1 à 4). */
export const BIOME_COUNT = 4;
const BIOME_NUM = ['', 'Un', 'Deux', 'Trois', 'Quatre'];
const S_RUN = 'Toute la descente';

const draw = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

const ROMAN = ['', 'I', 'II', 'III', 'IV'];
export const roman = (n) => ROMAN[n] ?? String(n);

/* ------------------------------------------------------------------ */
/* Libellés                                                            */
/* ------------------------------------------------------------------ */

const RARITY = { common: 'Commune', uncommon: 'Peu commune', rare: 'Rare' };
const RARITY_M = { common: 'commun', uncommon: 'peu commun', rare: 'rare' };
export const rarityLabel = (r) => RARITY[r] ?? RARITY.common;

/** Type de nœud : libellé et ce qu'on y gagne (une phrase, 60 caractères au plus). */
export const NODE_INFO = {
  combat: { label: 'Combat', hint: 'Gagnez de l’or et un butin à choisir.' },
  elite: { label: 'Élite', hint: 'Plus dur : or, cendres, butin et un parchemin.' },
  boss: { label: 'Gardien', hint: 'Une relique, un parchemin, des cendres et tous vos PV.' },
  shop: { label: 'Marchand', hint: 'Achetez reliques, dés, runes et pages.' },
  forge: { label: 'Forge', hint: 'Changez une face d’un dé, ou gravez-y un trait.' },
  event: { label: 'Autel', hint: 'Un choix, avec ses conséquences écrites.' },
  treasure: { label: 'Coffre', hint: 'Une relique, gratuite.' },
  cursed: { label: 'Coffre maudit', hint: 'Une relique rare contre une malédiction. À prendre ou non.' },
  sanctuary: { label: 'Sanctuaire', hint: 'Un soin, une purification ou une fiole de plus.' },
  gamble: { label: 'Tripot', hint: 'Misez de l’or sur un seul tour de dés.' },
};

/** Nom et effet exact d'un passif d'ennemi (glossary.js passiveText). */
export const passiveInfo = passiveText;

/** Déblocage de la Chapelle qui accorde cet héritage, et ce qu'il manque pour l'avoir. */
export function heritageLock(meta, id) {
  const u = Object.values(UNLOCKS).find((x) => x.grants.kind === 'heritage' && x.grants.id === id);
  if (!u) return 'Verrouillé.';
  const missing = (u.requires ?? []).filter((r) => !isUnlocked(meta, r)).map((r) => UNLOCKS[r]?.name ?? r);
  return missing.length
    ? `À la Chapelle, ${fmt(u.cost)} cendres, après « ${missing.join(' », « ')} ».`
    : `À la Chapelle, ${fmt(u.cost)} cendres.`;
}

/** Multiplicateur de cendres cumulé des cercles 1..level. */
export function cercleBonus(level) {
  let m = 1;
  for (let i = 1; i <= level; i++) m *= CERCLES[i]?.mods?.cendresMult ?? 1;
  return m;
}

/** Position dans la descente : { biome, step }. */
export function whereText(run) {
  const biome = BIOMES[run.map?.biome]?.name ?? '';
  const node = currentNode(run);
  const step =
    run.phase === 'passeur' ? 'chez le Passeur'
    : node ? `salle ${node.row + 1} sur ${run.map.rows}`
    : 'à l’entrée';
  return { biome, step: `Biome ${run.biomeIndex + 1} sur ${BIOME_COUNT}, ${step}` };
}

const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n > 1 ? many : one}`;

/* ------------------------------------------------------------------ */
/* Petites pièces                                                      */
/* ------------------------------------------------------------------ */

/** Braise sur la ligne du foyer : les cendres. */
export const cendreIcon = (cls = '') =>
  `<svg class="icon oss-ico-cendre${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.5c1.6 3 4.6 4.7 4.6 8.5a4.6 4.6 0 0 1-9.2 0c0-2 1-3.4 2.3-4.7.2 1.6.9 2.7 2 3.2-.6-2.4-.3-4.6.3-7z"/><path d="M4.5 20.5h15"/></svg>`;

const STAR = '<svg class="oss-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.7 6.3 6.8.6-5.2 4.5 1.6 6.7L12 17.1l-5.9 3.6 1.6-6.7-5.2-4.5 6.8-.6z" fill="currentColor"/></svg>';

/** Barre de PV (largeur par --v, 0 à 1). */
export function hpBar(hp, max, cls = '') {
  const v = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
  return `<span class="oss-hpbar${v <= 0.3 ? ' is-low' : ''}${cls ? ` ${cls}` : ''}" style="--v:${v.toFixed(3)}" aria-hidden="true"><i></i></span>`;
}

export function infoAttrs(kind, id) {
  return `data-act="oss-info" data-kind="${esc(kind)}" data-id="${esc(id ?? '')}"`;
}

const faceName = (v) => (v === 0 ? 'Joker' : String(v));

/* ------------------------------------------------------------------ */
/* Dé                                                                  */
/* ------------------------------------------------------------------ */

const DIE_STATES = ['table', 'held', 'set', 'sealed'];

function dieBody(value, { trait = null, rarity = null, size = 'md', state = '', cls = '', tag = 'span', attrs = '', key = null } = {}) {
  const classes = ['oss-die', `is-${size}`];
  if (DIE_STATES.includes(state)) classes.push(`is-${state}`);
  if (value === 0) classes.push('is-joker');
  if (rarity) classes.push(`r-${rarity}`);
  if (trait) classes.push('has-trait');
  if (cls) classes.push(cls);
  const extra =
    (value === 0 ? STAR : '') +
    (trait ? `<span class="oss-die-mark" data-trait="${esc(trait)}" aria-hidden="true">${draw(ART.traitMark, trait, { size: 14 })}</span>` : '') +
    (state === 'sealed' ? `<span class="oss-die-lock" aria-hidden="true">${ico('lock')}</span>` : '');
  const html = dieHtml(value, { cls: classes.join(' '), attrs, tag, key });
  return extra ? html.replace(/<\/(span|button)>$/, `${extra}</$1>`) : html;
}

export function ossDie(die, opts = {}) {
  const def = DICE[die?.defId] ?? null;
  const trait = die?.trait ?? def?.trait ?? null;
  const faces = Array.isArray(die?.faces) ? die.faces : def?.faces ?? [1, 2, 3, 4, 5, 6];
  const value = die?.value ?? (faces.includes(0) ? 0 : 6);
  const size = ['sm', 'md', 'lg'].includes(opts.size) ? opts.size : 'md';
  const rarity = def && def.id !== 'os' ? def.rarity : null;
  const name = def?.name ?? 'Dé';
  const traitName = trait ? TRAITS[trait]?.name ?? trait : '';
  const label = `${name}${traitName ? `, ${traitName.toLowerCase()}` : ''}${die?.value != null ? `, face ${faceName(value)}` : ''}${opts.state === 'sealed' ? ', scellé' : ''}${opts.state === 'held' ? ', gardé' : ''}`;
  const tag = opts.tag === 'button' || (opts.tag !== 'span' && opts.act) ? 'button' : 'span';
  const act = opts.act ? `data-act="${esc(opts.act)}" ` : '';
  const own = `${act}${opts.attrs ?? ''}`.trim();
  if (!opts.faces) {
    const role = tag === 'span' ? 'role="img" ' : '';
    return dieBody(value, { trait, rarity, size, state: opts.state, tag, key: opts.key ?? null, attrs: `${role}aria-label="${esc(label)}" data-die="${esc(die?.defId ?? '')}" ${own}`.trim() });
  }
  const strip = faces.map((f) => dieBody(f, { size: 'xs', cls: 'oss-face' })).join('');
  const key = opts.key != null ? ` data-key="${esc(opts.key)}"` : '';
  const type = tag === 'button' ? ' type="button"' : '';
  return `<${tag}${type} class="oss-die-set is-${size}"${key} aria-label="${esc(`${label}. Faces : ${faces.map(faceName).join(', ')}`)}" ${own}>
    ${dieBody(value, { trait, rarity, size, state: opts.state, attrs: 'aria-hidden="true"' })}
    <span class="oss-faces" aria-hidden="true">${strip}</span>
  </${tag}>`;
}

/* ------------------------------------------------------------------ */
/* Pastilles : reliques, runes                                         */
/* ------------------------------------------------------------------ */

const relicDesc = (def, counter = 0) => String(def?.desc ?? '').replaceAll('{counter}', fmt(counter ?? 0));

export function relicChip(inst, opts = {}) {
  const def = RELICS[inst?.defId];
  if (!def) return '';
  const counter = inst.counter ?? 0;
  const key = opts.key != null ? ` data-key="${esc(opts.key)}"` : ` data-key="r-${esc(inst.uid || inst.defId)}"`;
  const badge = counter > 0 && def.desc.includes('{counter}') ? `<span class="oss-chip-n num">${fmt(counter)}</span>` : '';
  const name = opts.name ? `<span class="oss-chip-name">${esc(def.name)}</span>` : '';
  return `<button type="button" class="oss-chip oss-relic r-${def.rarity}${opts.name ? ' has-name' : ''}"${key} data-relic-uid="${esc(inst.uid ?? '')}" ${infoAttrs('relic', inst.uid || inst.defId)} aria-label="${esc(`${def.name} : ${relicDesc(def, counter)}`)}" ${opts.attrs ?? ''}>
    <span class="oss-chip-ico" aria-hidden="true">${draw(ART.relicIcon, def.id, { size: 24 })}</span>${name}${badge}
  </button>`;
}

export function runeChip(inst, index, opts = {}) {
  const id = typeof inst === 'string' ? inst : inst?.defId ?? inst?.id;
  const def = RUNES[id];
  if (!def) return '';
  const key = opts.key != null ? ` data-key="${esc(opts.key)}"` : ` data-key="u${index}-${esc(id)}"`;
  const act = opts.act ? `data-act="${esc(opts.act)}" data-index="${index}" data-id="${esc(id)}"` : infoAttrs('rune', id);
  const name = opts.name ? `<span class="oss-chip-name">${esc(def.name)}</span>` : '';
  const label = opts.act ? `Utiliser ${def.name} : ${def.desc}` : `${def.name} : ${def.desc}`;
  return `<button type="button" class="oss-chip oss-rune r-${def.rarity}${opts.name ? ' has-name' : ''}"${key} ${act} ${opts.disabled ? 'disabled' : ''} aria-label="${esc(label)}" ${opts.attrs ?? ''}>
    <span class="oss-chip-ico" aria-hidden="true">${draw(ART.runeIcon, id, { size: 24 })}</span>${name}
  </button>`;
}

/* ------------------------------------------------------------------ */
/* En-tête d'écran, barre du haut                                      */
/* ------------------------------------------------------------------ */

export function screenHead(title, sub = '', opts = {}) {
  const back = opts.back
    ? `<button class="icon-btn oss-back" type="button" data-act="${esc(opts.back)}" aria-label="${esc(opts.backLabel ?? 'Retour')}">${ico('back')}</button>`
    : '';
  return `<header class="oss-head${back ? ' has-back' : ''}">
    ${back}
    <h1 class="oss-title">${esc(title)}</h1>
    ${sub ? `<p class="oss-sub">${esc(sub)}</p>` : ''}
  </header>`;
}

export function hud(ctx, opts = {}) {
  const run = ctx?.s?.run;
  if (!run) return '';
  const tint = draw(ART.biomeTint, run.map.biome) || BIOMES[run.map.biome]?.tint || 'var(--muted)';
  const { biome, step } = whereText(run);
  const f = run.fioles;
  const blocked = fiolesBlocked(run);
  const fiole = `<button class="oss-stat oss-hud-fiole${blocked ? ' is-blocked' : ''}" type="button" ${infoAttrs('fiole', 'fiole')} aria-label="Fioles : ${f.charges} sur ${f.max}${blocked ? ', inutilisables' : ''}">${ico('potion')}<span class="num">${f.charges}/${f.max}</span></button>`;
  const gold = `<span class="oss-stat oss-hud-gold" aria-label="${fmt(run.gold)} or">${ico('coin')}<span class="num">${fmt(run.gold)}</span></span>`;
  const hp = `<span class="oss-hud-hp" role="img" aria-label="${run.hp} PV sur ${run.maxHp}">${hpBar(run.hp, run.maxHp)}<span class="num oss-hud-hpn"><b>${run.hp}</b>/${run.maxHp}</span></span>`;
  const menu = `<button class="icon-btn oss-hud-menu" type="button" data-act="oss-menu" aria-label="Menu">${ico('menu')}</button>`;
  const bag = `<button class="icon-btn oss-hud-bag" type="button" data-act="oss-bag" aria-label="Ouvrir le sac">${ico('purse')}</button>`;
  if (opts.compact) {
    return `<header class="oss-hud is-compact" data-key="oss-hud" style="--oss-tint:${esc(tint)}">${menu}${hp}${gold}${fiole}${bag}</header>`;
  }
  const curses = (run.runCurses ?? []).filter((c) => c.combatsLeft > 0).length;
  return `<header class="oss-hud" data-key="oss-hud" style="--oss-tint:${esc(tint)}">
    <div class="oss-hud-top">
      ${menu}
      <button class="oss-hud-where" type="button" ${infoAttrs('biome', run.map.biome)}>
        <span class="oss-hud-emb" aria-hidden="true">${draw(ART.biomeEmblem, run.map.biome, { size: 26 })}</span>
        <span class="oss-hud-txt"><b class="oss-hud-biome">${esc(biome)}</b><span class="oss-hud-step">${esc(step)}</span></span>
      </button>
      ${bag}
    </div>
    <div class="oss-hud-stats">
      ${hp}${gold}${fiole}
      <button class="oss-stat oss-hud-cendres" type="button" ${infoAttrs('cendres', 'cendres')} aria-label="${plural(run.cendres, 'cendre')} portée${run.cendres > 1 ? 's' : ''}">${cendreIcon()}<span class="num">${fmt(run.cendres)}</span></button>
      ${curses ? `<button class="oss-stat oss-hud-curse" type="button" data-act="oss-bag" aria-label="${plural(curses, 'malédiction')} de descente">${ico('skull')}<span class="num">${curses}</span></button>` : ''}
    </div>
  </header>`;
}

/* ------------------------------------------------------------------ */
/* Carte d'offre                                                       */
/* ------------------------------------------------------------------ */

const OFFER_KIND = { relic: 'Relique', die: 'Dé', rune: 'Rune', grimoire: 'Page de grimoire', fiole: 'Fiole', scroll: 'Parchemin' };

function offerMeta(offer, rarity) {
  if (offer.kind === 'die') return `Dé ${RARITY_M[rarity] ?? ''}`.trim();
  if (offer.kind === 'relic' || offer.kind === 'rune') return `${OFFER_KIND[offer.kind]} ${(RARITY[rarity] ?? '').toLowerCase()}`.trim();
  return OFFER_KIND[offer.kind] ?? '';
}

function offerVisual(offer, run) {
  switch (offer.kind) {
    case 'die':
      return ossDie({ defId: offer.refId }, { size: 'md', faces: true });
    case 'relic':
      return `<span class="oss-offer-ico">${draw(ART.relicIcon, offer.refId, { size: 40 })}</span>`;
    case 'rune':
      return `<span class="oss-offer-ico">${draw(ART.runeIcon, offer.refId, { size: 40 })}</span>`;
    case 'grimoire': {
      const lv = run?.comboLevels?.[offer.refId] ?? 1;
      return `<span class="oss-offer-lv"><span class="num">${lv}</span>${ico('chevron')}<b class="num">${lv + 1}</b></span>`;
    }
    case 'fiole':
      return `<span class="oss-offer-ico">${ico('potion')}</span>`;
    case 'scroll':
      return `<span class="oss-offer-ico">${ico('book')}</span>`;
    default:
      return '';
  }
}

/** Une phrase par offre : celle de l'objet lui-même (la relique sans son compteur), le gain exact d'une page. */
function offerText(offer, info, run) {
  if (offer.kind === 'relic') return relicText(RELICS[offer.refId]);
  if (offer.kind === 'grimoire' && COMBOS[offer.refId]) return `Elle rapporte ${comboGain(offer.refId, (run?.comboLevels?.[offer.refId] ?? 1) + 1)}${OF_A_KIND.has(offer.refId) ? ' avec des 4' : ''}.`;
  if (offer.kind === 'fiole') return 'Une fiole de nouveau pleine.';
  if (offer.kind === 'scroll') return TERMS[`scroll-${offer.refId}`]?.short ?? info.desc;
  return info.desc ?? '';
}
const OF_A_KIND = new Set(['triple', 'quad', 'quint', 'sext']);

export function offerCard(offer, opts = {}) {
  if (!offer) return '';
  let info;
  try {
    info = offerInfo(offer);
  } catch {
    info = { name: offer.refId, desc: '', rarity: 'common' };
  }
  const run = session.state().run;
  const desc = offerText(offer, info, run);
  const trait = offer.kind === 'die' ? DICE[offer.refId]?.trait : null;
  // une carte-bouton ne peut pas contenir de bouton : mots-clés marqués mais inertes (la feuille d'info les ouvre)
  const inert = !!opts.act;
  const traitLine = trait && TRAITS[trait] ? `<span class="oss-offer-trait">${draw(ART.traitMark, trait, { size: 14 })}<b>${esc(TRAITS[trait].name)}</b> <span>${richText(TRAITS[trait].desc, { inert })}</span></span>` : '';
  const price = opts.price ?? (offer.price > 0 ? offer.price : null);
  const foot =
    offer.sold ? '<span class="oss-offer-price is-sold">Vendu</span>'
    : opts.badge ? `<span class="oss-offer-badge">${esc(opts.badge)}</span>`
    : price != null ? `<span class="oss-offer-price num">${ico('coin')}${fmt(price)}</span>`
    : '';
  const tag = opts.act ? 'button' : 'div';
  const disabled = opts.disabled || offer.sold;
  const attrs = [
    opts.act ? `type="button" data-act="${esc(opts.act)}"` : '',
    opts.key != null ? `data-key="${esc(opts.key)}"` : '',
    `data-kind="${esc(offer.kind)}"`,
    disabled && tag === 'button' ? 'disabled' : '',
    disabled && tag !== 'button' ? 'aria-disabled="true"' : '',
    opts.attrs ?? '',
  ].filter(Boolean).join(' ');
  return `<${tag} class="oss-offer r-${esc(info.rarity ?? 'common')}${offer.sold ? ' is-sold' : ''}${disabled ? ' is-off' : ''}" ${attrs}>
    <span class="oss-offer-vis">${offerVisual(offer, run)}</span>
    <span class="oss-offer-body">
      <span class="oss-offer-meta">${esc(offerMeta(offer, info.rarity))}</span>
      <b class="oss-offer-name">${esc(info.name)}</b>
      <span class="oss-offer-desc">${richText(desc, { inert })}</span>
      ${traitLine}
      ${opts.note ? `<span class="oss-offer-note">${esc(opts.note)}</span>` : ''}
    </span>
    ${foot ? `<span class="oss-offer-foot">${foot}</span>` : ''}
  </${tag}>`;
}

/* ------------------------------------------------------------------ */
/* Feuilles d'info                                                     */
/* ------------------------------------------------------------------ */

/** Nom d'un terme, touchable : ouvre sa feuille. */
const kwName = (id, label) =>
  TERMS[id] ? `<button class="oss-kw oss-kw-name" type="button" data-act="oss-kw" data-k="${esc(id)}">${esc(label ?? TERMS[id].name)}</button>` : `<b>${esc(label ?? id)}</b>`;
/** Liste clé / valeur. Clés et valeurs sont du HTML (textes fixes, kwName) : ce qui vient d'ailleurs est échappé par l'appelant. */
const facts = (rows) => {
  const list = rows.filter((r) => r && r[1] !== '' && r[1] != null);
  return list.length ? `<dl class="oss-facts">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : '';
};
/** Un point d'une liste : le nom touchable, puis sa phrase. */
const pin = (id, label, desc) => `<li>${kwName(id, label)}<span class="oss-info-li">${richText(desc, { skip: id })}</span></li>`;
const pins = (list) => (list.some(Boolean) ? `<ul class="oss-info-list">${list.join('')}</ul>` : '');
const flavor = (t) => (t ? `<p class="oss-info-flavor">${esc(t)}</p>` : '');
const facesRow = (faces) => `<div class="oss-info-faces" role="img" aria-label="Faces : ${faces.map(faceName).join(', ')}">${faces.map((f) => dieBody(f, { size: 'sm', cls: 'oss-face' })).join('')}</div>`;

function traitBlock(trait) {
  const t = TRAITS[trait];
  if (!t) return '';
  return `<button class="oss-info-trait" type="button" ${infoAttrs('trait', trait)}>
    <span class="oss-info-trait-mark" aria-hidden="true">${draw(ART.traitMark, trait, { size: 20 })}</span>
    <span><b>Trait ${esc(t.name.toLowerCase())}</b><span>${richText(t.desc, { inert: true })}</span></span>
  </button>`;
}

/** Combien de fois sur 6 ce dé marque tout seul (moteur : scoringPossible, règles du moment). */
export const soloOdds = (faces, rules = DEFAULT_RULES) => faces.filter((v) => scoringPossible([v], rules)).length;

function dieInfo(s, id) {
  const inst = s.run?.dice?.find((d) => d.uid === id) ?? null;
  const def = DICE[inst?.defId ?? id];
  if (!def) return null;
  const faces = inst?.faces ?? def.faces;
  const trait = inst ? inst.trait : def.trait;
  const forged = inst && faces.join() !== def.faces.join();
  const n = soloOdds(faces, s.run ? currentRules(s.run) : DEFAULT_RULES);
  // un dé retaillé n'a plus les faces que sa phrase annonce
  return `${infoHead({ title: def.name, meta: `Dé ${RARITY_M[def.rarity] ?? ''}`, art: ossDie({ defId: def.id, trait, faces }, { size: 'lg' }) })}
    ${facesRow(faces)}
    ${lineHtml(forged ? 'Ses faces ont été retaillées à la forge.' : def.desc)}
    ${trait ? traitBlock(trait) : ''}
    ${hereHtml(n ? `marque <b class="num">${n}</b> fois sur <b class="num">6</b>.` : 'ne marque jamais.', 'Lancé seul')}`;
}

function relicInfo(s, id) {
  const inst = s.run?.relics?.find((r) => r.uid === id) ?? null;
  const def = RELICS[inst?.defId ?? id];
  if (!def) return null;
  return `${infoHead({ title: def.name, meta: `Relique ${rarityLabel(def.rarity).toLowerCase()}`, art: draw(ART.relicIcon, def.id, { size: 56 }), tag: scopeOf(def) })}
    ${lineHtml(relicText(def))}
    ${inst ? hereHtml(relicLive(inst, s.run)) : ''}
    ${moreHtml(relicDetails(def))}`;
}

function runeInfo(_s, id) {
  const def = RUNES[id];
  if (!def) return null;
  return `${infoHead({ title: def.name, meta: `Rune ${rarityLabel(def.rarity).toLowerCase()}`, art: draw(ART.runeIcon, def.id, { size: 56 }), tag: scopeOf(def) })}
    ${lineHtml(def.desc)}`;
}

const TIER = { normal: 'Ennemi', elite: 'Élite', boss: 'Gardien' };

/** Cet ennemi derrière une porte de la carte : la salle choisie d'abord, sinon la première à portée qui l'abrite. */
function foeNode(s, id) {
  if (s.run?.phase !== 'map') return null;
  const at = reachableNodes(s.run).filter((n) => n.enemyId === id);
  return at.find((n) => n.id === s.ui?.map?.sel) ?? at[0] ?? null;
}

/** L'ennemi tel qu'il entrera en combat : PV du cercle et de l'affixe, pouvoir, force (moteur : makeEnemyState). */
function foeAhead(run, def, node) {
  const affix = AFFIXES[node.affix] ?? null;
  const hp = Math.max(1, Math.round(def.hp * (run.mods?.enemyHpMult || 1) * (affix?.hpMult ?? 1)));
  return { hp, maxHp: hp, phase: 1, affix: affix?.id ?? null, passive: affix?.passive ?? def.passive ?? null, strength: Math.max(0, runCurseValue(run, 'enemyStrength')) };
}

function enemyInfo(s, id) {
  const def = ENEMIES[id];
  if (!def) return null;
  const c = s.run?.combat?.enemy?.defId === id ? s.run.combat : null;
  const node = c ? null : foeNode(s, id);
  const e = c?.enemy ?? (node ? foeAhead(s.run, def, node) : null);
  const extra = e ? (e.strength ?? 0) + (s.run.mods?.enemyAttackBonus ?? 0) : 0;
  const real = (it) => (extra && (it.kind === 'attack' || it.kind === 'multiAttack') ? { ...it, value: it.value + extra } : it);
  const passive = e ? e.passive : def.passive;
  const affix = e?.affix ? AFFIXES[e.affix] : null;
  const pattern = e?.phase === 2 && def.phase2 ? def.phase2.pattern : def.pattern;
  const rank = def.tier === 'boss' ? 'boss' : def.tier === 'elite' ? 'elite' : 'normal';
  // grand portrait en tête, sur son médaillon de rang (élite : ruban de l'affixe ; boss : couronne, nom en banderole)
  const pic = draw(ART.enemyPortrait, id, { size: 112, rank, ribbon: affix?.name ?? (rank === 'elite' ? 'Élite' : false) })
    || draw(ART.enemySigil, id, { size: 64, boss: rank === 'boss', elite: rank === 'elite' });
  const pi = passive ? passiveText(passive, c?.banks ?? 0, e?.turnsPlayed) : null;
  const title = typeof ART.rankBanner === 'function' ? ART.rankBanner(esc(def.name), rank) : esc(def.name);
  const hp = c ? `${fmt(e.hp)} PV sur ${fmt(e.maxHp)}` : `${fmt(e?.hp ?? def.hp)} PV`;
  return `<div class="oss-info-head is-portrait is-${rank}">
      <span class="oss-info-art" aria-hidden="true">${pic}</span>
      <div class="oss-info-titles">
        <h2 class="sheet-title oss-info-title">${title}</h2>
        ${tagHtml(`${TIER[def.tier] ?? 'Ennemi'}, ${hp}`, { plain: true })}
      </div>
    </div>
    ${s.run ? '' : flavor(def.desc)}
    ${pins([
      pi && !affixIsPassive(affix, passive) ? pin(termFor('passive', passive.kind) ?? '', pi.name, pi.desc) : '',
      affix ? pin(termFor('affix', affix.id) ?? 'affixe', affix.name, affix.desc) : '',
      def.phase2 ? pin('phase2', 'Seconde phase', phase2Text(def, e)) : '',
    ])}
    <h3 class="oss-info-h">${kwName('intention', 'Ses tours')}, en boucle</h3>
    <ol class="oss-intents">${pattern.map((it, i) => `<li${c && i === e.intentIndex % pattern.length ? ' class="is-now" aria-current="step"' : ''}>${esc(intentName(real(it)))}</li>`).join('')}</ol>`;
}

function nodeInfo(s, id) {
  const run = s.run;
  const node = run?.map?.nodes?.find((n) => n.id === id);
  if (!node) return null;
  const info = NODE_INFO[node.kind] ?? { label: node.kind, hint: '' };
  const enemy = node.enemyId ? ENEMIES[node.enemyId] : null;
  const affix = node.affix ? AFFIXES[node.affix] : null;
  const reach = run.phase === 'map' && reachableNodes(run).some((n) => n.id === id);
  const state = node.id === run.currentNodeId ? 'Vous y êtes' : node.visited ? 'Déjà visitée' : reach ? 'À portée' : 'Hors de portée pour l’instant';
  return `${infoHead({ title: info.label, art: draw(ART.nodeIcon, node.kind, { size: 48 }), tag: `Salle ${node.row + 1} sur ${run.map.rows}. ${state}`, plain: true })}
    ${lineHtml(info.hint)}
    ${affix ? pins([pin(termFor('affix', affix.id) ?? 'affixe', affix.name, affix.desc)]) : ''}
    ${enemy ? `<button class="btn btn-secondary btn-block oss-info-link" type="button" ${infoAttrs('enemy', enemy.id)}>${draw(ART.enemyPortrait, enemy.id, { size: 36, rank: node.kind === 'boss' ? 'boss' : node.kind === 'elite' ? 'elite' : 'normal', ribbon: false }) || draw(ART.enemySigil, enemy.id, { size: 28, boss: enemy.tier === 'boss', elite: enemy.tier === 'elite' })}${esc(enemy.name)}</button>` : ''}`;
}

function heritageInfo(s, id) {
  const def = HERITAGES[id];
  if (!def) return null;
  const meta = s.meta;
  const open = meta ? availableHeritages(meta).some((h) => h.id === id) : def.unlockedByDefault;
  const wins = meta?.heritageWins?.[id] ?? 0;
  const pic = draw(ART.heritagePortrait, id, { size: 88, unknown: !open }) || draw(ART.heritageCrest, id, { size: 56 });
  return `${infoHead({ title: def.name, art: pic, tag: open ? (wins ? plural(wins, 'victoire') : 'Aucune victoire') : 'Verrouillé', plain: true })}
    ${lineHtml(def.desc)}
    <div class="oss-info-dice">${def.dice.map((d, i) => ossDie({ defId: d }, { size: 'sm', key: `h${i}` })).join('')}</div>
    ${open ? '' : hereHtml(figures(heritageLock(meta ?? { unlocked: [] }, id)), 'Pour l’ouvrir')}
    ${moreHtml(heritageKit(def))}`;
}

/** Ce que font les pièces du départ, que la phrase ne fait que nommer : dés spéciaux, reliques, runes. */
const heritageKit = (def) => [
  ...[...new Set(def.dice)].filter((d) => d !== 'os').map((d) => DICE[d]).map((d) => `${d.name} : ${lower(d.trait ? TRAITS[d.trait].desc : d.desc)}`),
  ...def.relics.map((id) => `${RELICS[id].name} : ${lower(relicText(RELICS[id]))}`),
  ...def.runes.map((id) => `${RUNES[id].name} : ${lower(RUNES[id].desc)}`),
];
const lower = (t) => (t ? t[0].toLowerCase() + t.slice(1) : '');

function cercleInfo(_s, id) {
  const level = Math.max(0, Math.min(MAX_CERCLE, Number(id) || 0));
  const c = CERCLES[level];
  if (!c) return null;
  const rows = CERCLES.slice(1, level + 1).map((x) => `<li${x.level === level ? ' class="is-now"' : ''}><span class="num">${x.level}</span> <span>${richText(x.desc)}</span></li>`).join('');
  const bonus = cercleBonus(level);
  return `${infoHead({ title: level ? `Cercle ${level}` : 'Sans cercle', meta: level ? c.name : '', tag: S_RUN })}
    ${level ? `<ol class="oss-cercle-list">${rows}</ol>` : lineHtml(c.desc)}
    ${bonus > 1 ? hereHtml(`<b class="num">+${fmt(Math.round((bonus - 1) * 100))} %</b>`, 'Cendres gagnées') : ''}`;
}

function biomeInfo(_s, id) {
  const b = BIOMES[id];
  if (!b) return null;
  const rule = b.rule;
  return `${infoHead({ title: b.name, meta: `Biome ${b.tier} sur ${BIOME_COUNT}`, art: draw(ART.biomeEmblem, id, { size: 56 }), tag: rule ? 'Dans tous ses combats' : '' })}
    ${rule ? `<h3 class="oss-info-h is-rule">${kwName('regle-biome', rule.name)}</h3>${lineHtml(rule.desc)}` : lineHtml('Aucune règle particulière.')}
    ${flavor(b.desc)}`;
}

/** Pourquoi une fiole ne peut pas se boire maintenant (null : elle peut). */
function fioleBlock(run) {
  if (!run) return 'Pas de descente en cours.';
  if (fiolesBlocked(run)) return 'Une malédiction de descente vous empêche de boire.';
  if (run.fioles.charges <= 0) return 'Plus de fiole : le Passeur les remplit.';
  if (run.hp >= run.maxHp) return 'Vos PV sont au maximum.';
  if (run.phase === 'victory' || run.phase === 'defeat') return 'La descente est finie.';
  if (run.phase === 'combat' && run.combat && run.combat.phase !== 'selecting') return 'Attendez votre tour.';
  return null;
}

/** Corps de la feuille Fiole : la phrase, puis PV avant → après. */
function fioleBody(run) {
  const heal = fioleHeal(run);
  const after = Math.min(run.maxHp, run.hp + heal);
  return `${infoHead({ title: 'Fiole', art: ico('potion'), tag: `${run.fioles.charges} sur ${run.fioles.max}`, plain: true })}
    ${lineHtml(TERMS.fiole.short, { skip: 'fiole' })}
    ${run.hp < run.maxHp ? hereHtml(`<b class="num">+${fmt(after - run.hp)} PV</b> : vous passez de <b class="num">${fmt(run.hp)}</b> à <b class="num">${fmt(after)}</b>.`) : ''}`;
}

function fioleInfo(s) {
  const run = s.run;
  if (!run) return null;
  const why = fioleBlock(run);
  return `${fioleBody(run)}
    ${why ? `<p class="oss-info-note">${esc(why)}</p>` : ''}
    ${moreHtml(TERMS.fiole.details, { skip: 'fiole' })}
    <div class="sheet-actions"><button class="btn btn-primary btn-block" type="button" data-act="oss-fiole" ${why ? 'disabled' : ''}>Boire une fiole</button></div>`;
}

/** Tout ce qui est un terme du lexique ouvre la même feuille que son mot-clé : une chose, une carte. */
const asTerm = (kind) => (s, id) => {
  const k = kind === 'cendres' ? 'cendres' : termFor(kind, id);
  return k ? termSheet(k, { run: s.run, meta: s.meta }) : null;
};

const INFO = {
  die: dieInfo, relic: relicInfo, rune: runeInfo, trait: asTerm('trait'), enemy: enemyInfo, node: nodeInfo, heritage: heritageInfo,
  cercle: cercleInfo, combo: asTerm('combo'), biome: biomeInfo, curse: asTerm('curse'), runcurse: asTerm('runcurse'), scroll: asTerm('scroll'),
  fiole: fioleInfo, cendres: asTerm('cendres'),
};

function openInfo(core, kind, id, from = '', within = false) {
  const s = scene();
  if (s.run) s.run = shownRun(s.run);
  let body = null;
  try {
    body = INFO[kind]?.(s, id) ?? null;
  } catch (e) {
    console.warn('[ossuaire] info', kind, id, e);
  }
  if (!body) return;
  // ouverte depuis une autre feuille (sac, dé, salle) : elle se rouvrira telle quelle, au même endroit
  const back = within && keepSheet() ? `<div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="oss-kw-back">${ico('back')}${from === 'bag' ? 'Retour au sac' : 'Retour'}</button></div>` : '';
  core.openModal(`<div class="oss-info" data-from="${esc(from)}">${body}${back}</div>`, `oss-sheet oss-info-sheet is-${kind}`);
}

/* ------------------------------------------------------------------ */
/* Sac                                                                 */
/* ------------------------------------------------------------------ */

const COMBO_ORDER = ['one', 'five', 'triple', 'quad', 'quint', 'sext', 'threePairs', 'twoTriples', 'lowStraight', 'highStraight', 'fullStraight'];

function bagHtml(s) {
  const run = s.run;
  const from = 'data-from="bag"';
  const dice = run.dice.map((d, i) => ossDie(d, { faces: true, size: 'md', tag: 'button', key: `b${i}`, attrs: `${infoAttrs('die', d.uid)} ${from}` })).join('');
  const relicRows = run.relics.map((r) => {
    const def = RELICS[r.defId];
    if (!def) return '';
    return `<li><button class="oss-bag-row" type="button" ${infoAttrs('relic', r.uid)} ${from}>
      <span class="oss-bag-ico r-${def.rarity}" aria-hidden="true">${draw(ART.relicIcon, def.id, { size: 26 })}</span>
      <span class="oss-bag-txt"><b>${esc(def.name)}</b><span>${esc(relicText(def))}</span></span>
    </button></li>`;
  });
  for (let i = run.relics.length; i < run.relicSlots; i++) relicRows.push('<li class="oss-bag-empty">Emplacement libre</li>');
  const runeRows = run.runes.map((id) => {
    const def = RUNES[id];
    if (!def) return '';
    return `<li><button class="oss-bag-row" type="button" ${infoAttrs('rune', id)} ${from}>
      <span class="oss-bag-ico r-${def.rarity}" aria-hidden="true">${draw(ART.runeIcon, id, { size: 26 })}</span>
      <span class="oss-bag-txt"><b>${esc(def.name)}</b><span>${esc(def.desc)}</span></span>
    </button></li>`;
  });
  for (let i = run.runes.length; i < run.runeSlots; i++) runeRows.push('<li class="oss-bag-empty">Emplacement libre</li>');
  const combos = COMBO_ORDER.filter((k) => COMBOS[k]).map((k) => {
    const lv = run.comboLevels?.[k] ?? 1;
    return `<button class="oss-bag-combo${lv > 1 ? ' is-up' : ''}" type="button" ${infoAttrs('combo', k)} ${from}><span>${esc(COMBOS[k].name)}</span><b class="num">${lv}</b></button>`;
  }).join('');
  const scrolls = Object.entries(run.scrolls ?? {}).filter(([, n]) => n > 0);
  const curses = (run.runCurses ?? []).filter((c) => c.combatsLeft > 0 && RUN_CURSES[c.defId]);
  const her = HERITAGES[run.heritage];
  const head = (t, n = '') => `<h3 class="oss-bag-h">${esc(t)}${n ? `<span class="num">${n}</span>` : ''}</h3>`;
  return `<h2 class="sheet-title">Le sac</h2>
    <p class="oss-bag-who">${esc(her?.name ?? 'Sans héritage')}, ${run.cercle > 0 ? `cercle ${run.cercle}` : 'sans cercle'}</p>
    ${curses.length ? `<section class="oss-bag-sec">${head('Malédictions de descente')}<ul class="oss-bag-list">${curses.map((c) => `<li><button class="oss-bag-row is-curse" type="button" ${infoAttrs('runcurse', c.defId)} ${from}><span class="oss-bag-ico" aria-hidden="true">${ico('skull')}</span><span class="oss-bag-txt"><b>${esc(RUN_CURSES[c.defId].name)}</b><span>${esc(runCurseText(RUN_CURSES[c.defId]))} Encore ${plural(c.combatsLeft, 'combat gagné', 'combats gagnés')}.</span></span></button></li>`).join('')}</ul></section>` : ''}
    <section class="oss-bag-sec">${head('Dés', `${run.dice.length}`)}<div class="oss-bag-dice">${dice}</div></section>
    <section class="oss-bag-sec">${head('Reliques', `${run.relics.length} sur ${run.relicSlots}`)}<ul class="oss-bag-list">${relicRows.join('')}</ul></section>
    <section class="oss-bag-sec">${head('Runes', `${run.runes.length} sur ${run.runeSlots}`)}<ul class="oss-bag-list">${runeRows.join('')}</ul></section>
    <section class="oss-bag-sec">${head('Combinaisons, par niveau')}<div class="oss-bag-combos">${combos}</div></section>
    ${scrolls.length ? `<section class="oss-bag-sec">${head('Parchemins')}<div class="oss-bag-combos">${scrolls.map(([k, n]) => `<button class="oss-bag-combo is-up" type="button" ${infoAttrs('scroll', k)} ${from}><span>${esc(SCROLL_INFO[k]?.name.replace('Parchemin de ', '') ?? k)}</span><b class="num">${n}</b></button>`).join('')}</div></section>` : ''}`;
}

function openBag(core) {
  const s = session.state();
  if (!s.run) return;
  core.openModal(bagHtml(s), 'oss-sheet oss-bag-sheet');
}

/* ------------------------------------------------------------------ */
/* Menu, règles, abandon                                               */
/* ------------------------------------------------------------------ */

/* Tutos (./tuto.js, rôle tuto) : chargés à la demande, pour que le menu tienne même si le module manque. */
let tutoP = null;
const loadTuto = () => (tutoP ??= import('./tuto.js').catch(() => null));

/** KEYS de tuto.js, sous la forme [{ key, title }] (tableau de clés, de { key, title } ou objet clé → titre). */
function tutoKeys(mod) {
  const K = mod?.KEYS;
  if (!K) return [];
  const one = (key, v) => ({ key, title: typeof v === 'string' ? v : v?.title ?? v?.name ?? key, group: v?.group ?? '' });
  if (Array.isArray(K)) return K.map((x) => (typeof x === 'string' ? { key: x, title: x } : one(x?.key ?? x?.id, x))).filter((x) => x.key);
  return Object.entries(K).map(([key, v]) => one(key, v));
}

function menuHtml(tuto) {
  const run = session.state().run;
  const live = run && run.phase !== 'victory' && run.phase !== 'defeat';
  const off = tuto?.isOff?.() ?? false;
  const tutos = tuto
    ? `<button class="btn btn-secondary btn-block" type="button" data-act="oss-tutos">Revoir les tutos<small>Les cartes d’explication, une par une.</small></button>
      <button class="btn btn-secondary btn-block oss-menu-toggle" type="button" data-act="oss-tuto-toggle" aria-pressed="${off ? 'false' : 'true'}">Tutos : ${off ? 'coupés' : 'activés'}<small>${off ? 'Touchez pour les remettre à chaque découverte.' : 'Ils s’ouvrent à chaque nouvelle découverte.'}</small></button>`
    : '';
  return `<h2 class="sheet-title">Menu</h2>
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="close">Continuer la descente</button>
      <button class="btn btn-secondary btn-block" type="button" data-act="oss-rules">${ico('book')}Règles de l’Ossuaire</button>
      ${tutos}
      <button class="btn btn-secondary btn-block" type="button" data-act="oss-quit">Reprendre plus tard<small>La descente est gardée, retrouvez-la depuis Jouer.</small></button>
      ${live ? '<button class="btn btn-danger btn-block" type="button" data-act="oss-abandon">Abandonner la descente</button>' : ''}
    </div>`;
}

async function openMenu(core, update = false) {
  const tuto = await loadTuto();
  core.openModal(menuHtml(tuto), 'oss-sheet oss-menu-sheet', { update });
}

async function openTutos(core) {
  const tuto = await loadTuto();
  const keys = tutoKeys(tuto);
  if (!tuto || !keys.length) return;
  const groups = [];
  for (const k of keys) {
    const last = groups[groups.length - 1];
    if (last && last[0] === k.group) last[1].push(k);
    else groups.push([k.group, [k]]);
  }
  core.openModal(
    `<h2 class="sheet-title">Revoir les tutos</h2>
    <p class="sheet-text">Touchez une carte pour la relire.</p>
    ${groups.map(([g, list]) => `<section class="oss-menu-tutos">${g ? `<h3 class="oss-bag-h">${esc(g)}</h3>` : ''}<ul class="oss-menu-tuto-list">${list.map((k) => `<li><button class="oss-menu-tuto" type="button" data-act="oss-tuto-show" data-k="${esc(k.key)}"><span>${esc(k.title)}</span>${ico('chevron')}</button></li>`).join('')}</ul></section>`).join('')}
    <div class="sheet-actions">
      <button class="btn btn-secondary btn-block" type="button" data-act="oss-tuto-reset">Tout revoir pendant la descente<small>Chaque carte se rouvrira à sa prochaine découverte.</small></button>
      <button class="btn btn-ghost btn-block" type="button" data-act="oss-menu">${ico('back')}Retour au menu</button>
    </div>`,
    'oss-sheet oss-tutos-sheet'
  );
}

/* ---------- Règles ---------- */

const li = (t, skip = []) => `<li>${richText(t, { skip })}</li>`;

/** Mult de départ de chaque tour pour cette descente (moteur : freshTurn). */
function startMult(run) {
  return 1 + BRUTALITE_MULT * (run?.scrolls?.brutalite ?? 0) + (run?.mods?.baseMult ?? 0);
}

/** Règles : quatre volets, le premier ouvert. Une règle par ligne, 100 caractères au plus (tests/ossuaire-textes.test.js). */
export function rulesHtml() {
  const run = session.state().run;
  const m0 = startMult(run);
  const p0 = TACTIQUE_POINTS * (run?.scrolls?.tactique ?? 0);
  const rows = COMBO_ORDER.filter((k) => COMBOS[k]).map((k) => {
    const c = COMBOS[k];
    const lv = run?.comboLevels?.[k] ?? 1;
    const up = lv - 1;
    const plusP = up > 0 && c.perLevelPoints ? ` <small class="oss-rt-up">+${fmt(c.perLevelPoints * up)}</small>` : '';
    const plusM = up > 0 && c.perLevelMult ? ` <small class="oss-rt-up">+${fmt(c.perLevelMult * up)}</small>` : '';
    return `<tr${up > 0 ? ' class="is-up"' : ''}><th scope="row">${kwName(termFor('combo', k), c.name)}</th><td>${esc(comboPoints(k))}${plusP}</td><td class="num">${c.baseMult ? `+${fmt(c.baseMult)}` : '–'}${plusM}</td>${run ? `<td class="num oss-rt-lv">${lv}</td>` : ''}</tr>`;
  }).join('');
  const part = (title, body, open = false) => `<details class="oss-rsec"${open ? ' open' : ''}><summary class="oss-rules-h">${esc(title)}</summary><div class="oss-rsec-body">${body}</div></details>`;
  const step = (name, text, skip) => `<li><b>${esc(name)}</b> ${kwText(text, { skip })}</li>`;
  const rung = (cls, title, lines) => `<li class="oss-rung is-${cls}"><h4 class="oss-rung-h">${esc(title)}</h4><ul class="oss-rung-list">${lines.join('')}</ul></li>`;
  return `<h2 class="sheet-title">Règles de l’Ossuaire</h2>
    <p class="sheet-text oss-rules-lead">Touchez un mot souligné pour voir sa carte.</p>

    ${part('Votre tour', `<ol class="oss-steps">
        ${step('Lancez', 'vos six dés.', ['lancer'])}
        ${step('Gardez', 'au moins un dé qui marque : il ajoute ses points et son mult.', ['garder'])}
        ${step('Relancez', 'les dés restants pour gagner plus, ou encaissez pour frapper.', ['relancer'])}
        ${step('Farkle', 'si aucun dé ne marque : le tour est perdu.', ['tour'])}
        ${step('L’ennemi joue', 'l’intention qu’il a annoncée.', ['tour'])}
      </ol>
      <div class="oss-ledger" role="group" aria-label="Exemple : un brelan de 4 puis un as donnent 500 points, mult 2, soit 1 000 dégâts">
        <p class="oss-ledger-how">Un brelan de 4 (400 points, +1 mult), puis un as (100 points) :</p>
        <p class="oss-ledger-sum" aria-hidden="true"><span><b class="num">500</b><i>points</i></span><span class="oss-ledger-op">×</span><span><b class="num">2</b><i>mult</i></span><span class="oss-ledger-op">=</span><span class="is-total"><b class="num">1 000</b><i>dégâts</i></span></p>
      </div>
      <ul class="oss-rules">
        ${li('Vos six dés ont marqué ? Dés brûlants : ils reviennent tous.')}
        ${li('Un bonus « × » multiplie votre mult au lieu de s’y ajouter.', ['mult'])}
        ${li('Le bouclier de l’ennemi absorbe vos dégâts, votre Garde absorbe les siens.')}
      </ul>`, true)}

    ${part('Combien de temps ça dure', `<ol class="oss-ladder">
        ${rung('turn', 'Un tour', [
          li(`Vos points et votre mult. Ils repartent de ${fmt(p0)} et de ${fmt(m0)}.`),
          li('Votre Garde.'),
          li('Une malédiction posée par l’ennemi.'),
        ])}
        ${rung('combat', 'Un combat', [
          li('Le poison : une charge de moins à chaque tour de l’ennemi.'),
          li('La force de l’ennemi et son affixe.'),
          li('Vos Grâces : une par tour au plus.'),
        ])}
        ${rung('run', 'Toute la descente', [
          li('Reliques, runes gardées, traits de vos dés.'),
          li('Niveaux de combinaison et parchemins.'),
          li('PV, or, fioles et malédictions de descente.'),
        ])}
      </ol>`)}

    ${part('Les combinaisons', `<table class="oss-rules-table">
        <thead><tr><th scope="col">Combinaison</th><th scope="col">Points</th><th scope="col">Mult</th>${run ? '<th scope="col">Niveau</th>' : ''}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <ul class="oss-rules">
        ${li('La valeur est celle du dé. Pour les as, un brelan vaut 1 000.')}
        ${li('Une page de grimoire monte une combinaison d’un niveau.')}
        ${li('Un Joker ★ prend la valeur qui rapporte le plus.')}
      </ul>`)}

    ${part('La descente', `<ul class="oss-rules">
        ${li(`${BIOME_NUM[BIOME_COUNT]} biomes, un gardien au bout de chacun. Tous sauf les Catacombes ont leur règle.`)}
        ${li('Élites et gardiens donnent un parchemin et des cendres.')}
        ${li('Le Passeur met vos cendres à l’abri. Si vous tombez avant, elles sont perdues.')}
        ${li('Vos cendres paient les déblocages de la Chapelle.')}
        ${li(TERMS.fiole.short.replace(/^Rend/, 'Une fiole rend'))}
      </ul>`)}`;
}

function askAbandon(core) {
  const run = session.state().run;
  if (!run) return;
  const lost = run.cendres > 1 ? ` Les ${plural(run.cendres, 'cendre')} que vous portez sont perdues.` : run.cendres === 1 ? ' La cendre que vous portez est perdue.' : '';
  core.openModal(
    `<h2 class="sheet-title">Abandonner la descente ?</h2>
    <p class="sheet-text">Elle compte comme une défaite.${esc(lost)}</p>
    <div class="sheet-actions row-2">
      <button class="btn btn-secondary" type="button" data-act="close">Continuer</button>
      <button class="btn btn-danger" type="button" data-act="oss-abandon" data-sure="1">Abandonner</button>
    </div>`,
    'oss-sheet confirm'
  );
}

export const actions = {
  'oss-info': (el, core) => openInfo(core, el.dataset.kind, el.dataset.id, el.dataset.from ?? '', !!el.closest?.('#sheet')),
  'oss-bag': (_el, core) => openBag(core),
  'oss-menu': (_el, core) => openMenu(core),
  'oss-rules': (_el, core) => core.openModal(rulesHtml(), 'oss-sheet oss-rules-sheet'),
  ...kwActions,
  'oss-tutos': (_el, core) => openTutos(core),
  'oss-tuto-toggle': async (_el, core) => {
    const tuto = await loadTuto();
    if (!tuto?.setOff) return;
    tuto.setOff(!tuto.isOff());
    openMenu(core, true);
  },
  'oss-tuto-reset': async (_el, core) => {
    const tuto = await loadTuto();
    if (!tuto?.reset) return;
    tuto.reset();
    tuto.setOff?.(false);
    core.closeModal();
    core.toast?.('Les tutos reviendront', { sub: 'À chaque découverte, pendant la descente.' });
  },
  'oss-fiole': (_el, core) => {
    const s = session.state();
    if (!s.run || fioleBlock(s.run)) return;
    const before = s.run.hp;
    core.closeModal();
    if (session.act(core, useFiole)) core.toast('Fiole bue', { tone: 'good', sub: `+${s.run.hp - before} PV` });
  },
  'oss-quit': (_el, core) => session.close(core),
  'oss-abandon': (el, core) => (el.dataset.sure ? session.abandon(core) : askAbandon(core)),
};
