// L'Ossuaire, la Chapelle : la banque de cendres, les déblocages permanents (groupés par nature, prérequis lisibles,
// achat en un toucher) et le Codex (reliques, dés, ennemis déjà rencontrés ; les autres restent des silhouettes).
// Vue et onglet du Codex : state().ui.chapel { tab: 'unlocks' | 'codex', codex: 'relics' | 'dice' | 'enemies' }.
// Toucher une entrée connue du Codex ouvre sa feuille d'info (kit). Achat : actMeta(core, buyUnlock, id).
// Actions : oss-chap-back, oss-chap-tab (data-v), oss-chap-codex (data-v), oss-chap-buy (data-id).
// En tête, sous le titre : la vignette peinte de la Chapelle (kit scenePlate, en bandeau), la banque de cendres
// posée dessous comme son cartel. after() dessine le cadre.
import * as session from './session.js';
import { cendreIcon, infoAttrs, ossDie, scenePlate, screenHead } from './kit.js';
import { drawFrames } from '../art.js';
import * as ART from './art.js';
import { kwText } from './glossary.js';
import { BIOMES, DICE, ENEMIES, RELICS, UNLOCKS } from '../../ossuaire/content/index.js';
import { buyUnlock, canBuyUnlock, isUnlocked } from '../../ossuaire/core/meta.js';

const draw = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

const GROUPS = [
  { id: 'heritage', title: 'Héritages', hint: 'Un autre départ : six dés, un kit et un style.' },
  { id: 'biome', title: 'Entrées', hint: 'Un autre premier biome, choisi avant de descendre.' },
  { id: 'startBonus', title: 'Bonus de départ', hint: 'Dès la prochaine descente, quel que soit l’héritage.' },
  { id: 'die', title: 'Dés', hint: 'Ajoutés aux butins et au marchand.' },
  { id: 'relic', title: 'Reliques', hint: 'Ajoutées aux butins, aux coffres et au marchand.' },
  { id: 'rune', title: 'Runes', hint: 'Ajoutées aux butins et au marchand.' },
];

const RANK = { buyable: 0, poor: 1, locked: 2, owned: 3 };
const RARITY_ORDER = { common: 0, uncommon: 1, rare: 2 };

function statusOf(meta, u) {
  if (isUnlocked(meta, u.id)) return 'owned';
  if (canBuyUnlock(meta, u.id)) return 'buyable';
  return (u.requires ?? []).some((r) => !isUnlocked(meta, r)) ? 'locked' : 'poor';
}

function ui(s) {
  const u = (s.ui.chapel ??= {});
  if (u.tab !== 'codex') u.tab = 'unlocks';
  if (!['relics', 'dice', 'enemies'].includes(u.codex)) u.codex = 'relics';
  return u;
}

function unlockRow(core, meta, u) {
  const st = statusOf(meta, u);
  const missing = (u.requires ?? []).filter((r) => !isUnlocked(meta, r)).map((r) => UNLOCKS[r]?.name ?? r);
  const side =
    st === 'owned'
      ? `<span class="oss-unlock-own">${core.ico('check')}Acquis</span>`
      : `<button class="oss-unlock-buy" type="button" data-act="oss-chap-buy" data-id="${core.esc(u.id)}" ${st === 'buyable' ? '' : 'disabled'}
          aria-label="${core.esc(st === 'buyable' ? `Acheter ${u.name}, ${u.cost} cendres` : st === 'poor' ? `${u.name} : il manque ${u.cost - meta.cendresBank} cendres` : `${u.name} : verrouillé`)}">${cendreIcon()}<span class="num">${core.fmt(u.cost)}</span></button>`;
  const note =
    st === 'locked' ? `<span class="oss-unlock-note">${core.ico('lock')}Après « ${core.esc(missing.join(' », « '))} »</span>`
    : st === 'poor' ? `<span class="oss-unlock-note">Il manque <span class="num">${core.fmt(u.cost - meta.cendresBank)}</span> cendres</span>`
    : '';
  return `<li class="oss-unlock is-${st}" data-key="u-${core.esc(u.id)}">
    <span class="oss-unlock-txt"><b>${core.esc(u.name)}</b><span>${kwText(u.desc)}</span>${note}</span>
    ${side}
  </li>`;
}

function unlocks(core, meta) {
  const all = Object.values(UNLOCKS);
  return GROUPS.map((g) => {
    const items = all
      .filter((u) => u.grants.kind === g.id)
      .sort((a, b) => RANK[statusOf(meta, a)] - RANK[statusOf(meta, b)] || a.cost - b.cost);
    if (!items.length) return '';
    const owned = items.filter((u) => isUnlocked(meta, u.id)).length;
    return `<section class="oss-chap-group" aria-labelledby="oss-g-${g.id}" data-key="g-${g.id}">
      <h2 id="oss-g-${g.id}" class="oss-sec-title">${g.title}<span class="oss-count num">${owned} sur ${items.length}</span></h2>
      <p class="oss-sec-hint">${g.hint}</p>
      <ul class="oss-unlock-list">${items.map((u) => unlockRow(core, meta, u)).join('')}</ul>
    </section>`;
  }).join('');
}

/** Portrait d'un ennemi du codex sur son médaillon de rang ; repli : le sceau. */
const foePic = (e, unknown = false) =>
  draw(ART.enemyPortrait, e.id, { size: 52, rank: e.tier, unknown }) ||
  (unknown ? '?' : draw(ART.enemySigil, e.id, { size: 36, boss: e.tier === 'boss', elite: e.tier === 'elite' }));
/** Ennemi pas encore rencontré : sa silhouette (rang compris), un « ? », aucun nom. */
const unknownFoe = (e) => `<li class="oss-codex-entry is-unknown is-foe t-${e.tier}" data-key="ce-${e.id}"><span class="oss-codex-vis" aria-hidden="true">${foePic(e, true)}</span><span class="oss-codex-name">Pas encore rencontré</span></li>`;
const unknown = (key) => `<li class="oss-codex-entry is-unknown" data-key="${key}"><span class="oss-codex-vis" aria-hidden="true">?</span><span class="oss-codex-name">Pas encore rencontré</span></li>`;

function codex(core, meta, tab) {
  const seen = {
    relics: new Set(meta.seen?.relics ?? []),
    dice: new Set(meta.seen?.dice ?? []),
    enemies: new Set(meta.seen?.enemies ?? []),
  };
  const relics = Object.values(RELICS).sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity]);
  const dice = Object.values(DICE).sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity]);
  const count = (list, set) => list.filter((x) => set.has(x.id)).length;
  // ennemis rangés par biome, dans l'ordre des paliers ; ceux d'aucun biome (le Tenancier) à la fin
  const placed = new Set();
  const groups = [];
  for (const b of Object.values(BIOMES).sort((a, z) => a.tier - z.tier)) {
    const ids = [...b.enemies.normal, ...b.enemies.elite, b.enemies.boss].filter((id) => ENEMIES[id] && !placed.has(id));
    ids.forEach((id) => placed.add(id));
    if (ids.length) groups.push({ title: b.name, list: ids.map((id) => ENEMIES[id]) });
  }
  const rest = Object.values(ENEMIES).filter((e) => !placed.has(e.id));
  if (rest.length) groups.push({ title: 'Ailleurs', list: rest });
  const enemies = Object.values(ENEMIES);

  const seg = [
    ['relics', 'Reliques', count(relics, seen.relics), relics.length],
    ['dice', 'Dés', count(dice, seen.dice), dice.length],
    ['enemies', 'Ennemis', count(enemies, seen.enemies), enemies.length],
  ];
  const tabs = `<div class="seg oss-seg" role="tablist" aria-label="Partie du codex">${seg.map(([id, label, n, t]) => `<button type="button" role="tab" aria-selected="${tab === id}" data-act="oss-chap-codex" data-v="${id}">${label}<span class="num">${n} sur ${t}</span></button>`).join('')}</div>`;

  let body = '';
  if (tab === 'relics') {
    body = `<ul class="oss-codex">${relics.map((r) => (seen.relics.has(r.id)
      ? `<li class="oss-codex-entry r-${r.rarity}" data-key="cr-${r.id}"><button type="button" ${infoAttrs('relic', r.id)}><span class="oss-codex-vis" aria-hidden="true">${draw(ART.relicIcon, r.id, { size: 32 })}</span><span class="oss-codex-name">${core.esc(r.name)}</span></button></li>`
      : unknown(`cr-${r.id}`))).join('')}</ul>`;
  } else if (tab === 'dice') {
    body = `<ul class="oss-codex">${dice.map((d) => (seen.dice.has(d.id)
      ? `<li class="oss-codex-entry r-${d.rarity}" data-key="cd-${d.id}"><button type="button" ${infoAttrs('die', d.id)}><span class="oss-codex-vis" aria-hidden="true">${ossDie({ defId: d.id }, { size: 'sm' })}</span><span class="oss-codex-name">${core.esc(d.name)}</span></button></li>`
      : unknown(`cd-${d.id}`))).join('')}</ul>`;
  } else {
    body = groups.map((g, k) => `<section class="oss-codex-biome" data-key="cb-${k}">
      <h3 class="oss-codex-h">${core.esc(g.title)}<span class="oss-count num">${count(g.list, seen.enemies)} sur ${g.list.length}</span></h3>
      <ul class="oss-codex is-foes">${g.list.map((e) => (seen.enemies.has(e.id)
        ? `<li class="oss-codex-entry t-${e.tier}" data-key="ce-${e.id}"><button type="button" ${infoAttrs('enemy', e.id)}><span class="oss-codex-vis" aria-hidden="true">${foePic(e)}</span><span class="oss-codex-name">${ART.rankBanner?.(core.esc(e.name), e.tier) ?? core.esc(e.name)}</span></button></li>`
        : unknownFoe(e))).join('')}</ul>
    </section>`).join('');
  }
  return `${tabs}<p class="oss-sec-hint">Tout ce que vous avez croisé en descente. Le reste apparaîtra ici quand vous l’aurez rencontré.</p>${body}`;
}

export function render({ core, s }) {
  const meta = s.meta;
  const u = ui(s);
  const all = Object.keys(UNLOCKS).length;
  const owned = meta.unlocked.filter((id) => UNLOCKS[id]).length;
  const buyable = Object.values(UNLOCKS).filter((x) => canBuyUnlock(meta, x.id)).length;
  return `<main class="screen oss oss-chapel" data-oss-screen="chapel" data-key="oss-chapel">
    ${screenHead('La Chapelle', 'Les cendres déposées chez le Passeur achètent ici ce qui reste d’une descente à l’autre.', { back: 'oss-chap-back', backLabel: 'Retour à l’accueil' })}
    ${scenePlate('chapelle', { band: true, cls: 'oss-chap-scene', pos: '50% 62%' })}
    <div class="oss-bank">
      <span class="oss-bank-ico" aria-hidden="true">${cendreIcon()}</span>
      <span class="oss-bank-n num">${core.fmt(meta.cendresBank)}</span>
      <span class="oss-bank-txt">cendres en banque<span>${owned} déblocage${owned > 1 ? 's' : ''} sur ${all}${buyable ? `, ${buyable} à portée` : ''}</span></span>
    </div>
    <div class="seg oss-seg" role="tablist" aria-label="Vue">
      <button type="button" role="tab" aria-selected="${u.tab === 'unlocks'}" data-act="oss-chap-tab" data-v="unlocks">Déblocages</button>
      <button type="button" role="tab" aria-selected="${u.tab === 'codex'}" data-act="oss-chap-tab" data-v="codex">Codex</button>
    </div>
    <div class="oss-chap-body" data-key="chap-${u.tab}">${u.tab === 'unlocks' ? unlocks(core, meta) : codex(core, meta, u.codex)}</div>
  </main>`;
}

/** Dessine le cadre de la vignette à sa taille. */
export function after() {
  const root = document.querySelector('#app .oss-chapel');
  if (root) drawFrames(root);
}

export const actions = {
  'oss-chap-back': (_el, core) => session.go(core, 'home'),
  'oss-chap-tab': (el, core) => {
    ui(session.state()).tab = el.dataset.v === 'codex' ? 'codex' : 'unlocks';
    core.render();
  },
  'oss-chap-codex': (el, core) => {
    ui(session.state()).codex = el.dataset.v;
    core.render();
  },
  'oss-chap-buy': (el, core) => {
    const id = el.dataset.id;
    const u = UNLOCKS[id];
    if (!u) return;
    if (session.actMeta(core, buyUnlock, id)) core.toast(`${u.name} : débloqué`, { tone: 'good', sub: `−${core.fmt(u.cost)} cendres` });
  },
};
