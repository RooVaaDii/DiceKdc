// Campagne, la route : ouverture d'acte (S2), carte (S3), taverne (S9), rencontre (S10), trésor (S11), chronique.
// Lot B de la refonte (plan, section 5.3). Composants du kit (kit.js), mouvement de motion.js ; styles :
// css/camp-route.css. Le moteur (js/campaign/engine.js) n'est pas touché : l'état de sélection reste dans l'interface.
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import { POWERS, POWER_DIE } from '../../powers.js';
import { STYLE_WORD } from '../../dice-styles.js';
import { dieHtml } from '../die.js';
import { icon } from '../icons.js';
import { powerBadge } from '../power-icons.js';
import { classArt, relicIcon, enemyCard } from '../camp-art.js';
import { mapHtml, placeBadge, placeName, chestSvg, actLandscape, MW } from '../camp-orn.js';
import { CONFIRM_TWICE, ckScreen, topBar, choiceList, choiceButton, unpick, sectionH, chronicle, price, rarityTag, actions as KIT } from './kit.js';
import { chosen, leave, enter, reduced } from './motion.js';
import { guarded, safe } from './safe.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const n1 = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/** « a, b et c » */
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs.at(-1)}`);

/** Article de chaque relique, pour le bouton « Prendre le Cor de guerre ». */
const RELIC_ART = { cor: 'le', fer: 'le', banniere: 'la', calice: 'le', bourse: 'la', dent: 'la', sablier: 'le', enclume: 'la', graal: 'le', couronne: 'la', lanterne: 'la' };
const takeRelic = (id) => `Prendre ${RELIC_ART[id] ?? 'la relique'} ${D.RELICS[id].name}`;

/** Bouton d'un lieu : ce qu'il fait. */
function goLabel(act, place) {
  if (place === 'boss' || place === 'elite') return `Affronter ${placeName(act, place)}`;
  return { fight: 'Aller au combat', tavern: 'Aller à la taverne', event: 'Aller à la rencontre', treasure: 'Aller au trésor' }[place] ?? 'Y aller';
}

/** Clés des listes de choix (état local du kit). */
const placeKey = (c) => `place-${c.id}-${c.act}-${c.step}`;
const treasureKey = (c) => `treasure-${c.id}-${c.act}-${c.step}`;

/* ------------------------------------------------------------------ */
/* Petits morceaux                                                    */
/* ------------------------------------------------------------------ */

/** La compagnie en une ligne (carte) : chaque héros, ses cœurs, les potions ; ouvre la feuille Compagnie. */
function partyLine(g, core) {
  const c = g.campaign;
  const label = `${c.heroes.map((h, i) => `${g.players[i].name}, ${h.hearts} cœurs sur ${C.maxHearts(c, h)}`).join(' ; ')} ; ${n1(c.potions, 'potion')}`;
  return `<button class="card row ck-party" type="button" data-act="camp-company" aria-haspopup="dialog" aria-label="La compagnie : ${core.esc(label)}">
    <span class="ck-pl-heroes">${c.heroes
      .map((h, i) => `<span class="ck-pl-hero${h.down ? ' is-down' : ''}" data-key="plh${i}"><span class="ck-pl-art">${h.cls ? classArt(h.cls) : ''}</span><span class="ck-pl-ht">${icon('heart')}<b class="num">${h.hearts}</b></span></span>`)
      .join('')}</span>
    <span class="ck-pl-pot">${icon('potion')}<b class="num">${c.potions}</b></span>
    ${icon('chevron', 'ck-pl-go')}
  </button>`;
}

/** Effets d'une rencontre en pilules : gains en vert, pertes en rouge ; le cœur en toutes lettres. */
function outPill(s, core) {
  const t = String(s)
    .replace(/^-(\d)/, '−$1')
    .replace(/(\d+) \u2665/g, (_, n) => `${n} ${Number(n) > 1 ? 'cœurs' : 'cœur'}`);
  const tone = /^\+/.test(t) ? ' is-gain' : /−/.test(t) ? ' is-loss' : '';
  return `<span class="pill ck-out${tone}">${core.esc(t)}</span>`;
}

/** Ligne de la taverne : icône, intitulé, ce que ça fait (ou pourquoi c'est impossible), bouton du prix. */
function tavRow({ ico, title, sub, reason, act, attrs = '', cost, ok, key }) {
  return `<div class="row ck-tav-row${ok ? '' : ' is-off'}" data-key="${key}">
    <span class="ck-tav-ico">${icon(ico)}</span>
    <span class="row-main"><span class="ck-choice-title">${title}</span><span class="row-sub">${ok ? sub : reason}</span></span>
    <span class="row-end"><button class="btn btn-secondary ck-buy" type="button" data-act="${act}" ${attrs} ${ok ? '' : 'disabled'} aria-label="${title} : ${cost ? `${cost} or` : 'offert'}">${cost ? `${icon('coin')}<span class="num">${cost} or</span>` : 'Offert'}</button></span>
  </div>`;
}

let ware = null; // dé du marchand ouvert (« Pour qui ? »), état local

/* ------------------------------------------------------------------ */
/* Écrans                                                             */
/* ------------------------------------------------------------------ */

export const screens = guarded({
  /** S2 : ouverture d'un acte. */
  act(g, core) {
    const c = g.campaign;
    const act = C.actOf(c);
    const boss = D.ENEMIES[act.boss];
    const R = D.SPOILS.boss;
    const solo = g.players.length === 1;
    const prize = [`${R.gold} or`, `${R.xp} XP`, solo ? 'un dé pipé' : 'un dé pipé chacun', 'une relique'];
    if ((D.SEAL_OF_BOSS[act.boss] ?? []).length) prize.push('un sceau à briser');
    return ckScreen(
      'act',
      `${topBar(g, core, { k: 'Acte', v: `${ROMAN[c.act] ?? c.act + 1}` })}
      <div class="ck-act-land">${actLandscape(act.id)}</div>
      <header class="over-head ck-act-head">
        <h1 class="ck-act-name">${core.esc(act.name)}</h1>
      </header>
      <p class="ck-act-intro">${core.esc(act.intro)}</p>
      <figure class="ck-act-boss">
        <span class="ck-act-boss-art">${enemyCard(act.boss)}</span>
        <figcaption><b class="ck-act-boss-name">${core.esc(boss.name)}</b><span class="ck-act-boss-title">${core.esc(boss.title)}, au bout de la route</span></figcaption>
      </figure>
      <p class="ck-act-prize">Le vaincre rapporte ${andList(prize)}.</p>
      <div class="action-bar"><button class="btn btn-primary btn-lg" type="button" data-act="camp-tomap">Voir la carte</button></div>`
    );
  },

  /** S3 : la carte ; le choix du lieu dans la barre du bas. */
  map(g, core) {
    const c = g.campaign;
    const act = C.actOf(c);
    const opts = C.choicesOf(c);
    const key = placeKey(c);
    const items = opts.map((place, k) => ({
      id: String(k),
      title: place === 'boss' || place === 'elite' ? `${D.PLACES[place].name} : ${placeName(act, place)}` : D.PLACES[place].name,
      sub: D.PLACES[place].hint,
      lead: placeBadge(place, 'is-small'),
      label: goLabel(act, place),
    }));
    const bar =
      opts.length === 1
        ? `<button class="btn btn-primary btn-lg ck-confirm" type="button" data-act="camp-place" data-id="0">${core.esc(goLabel(act, opts[0]))}</button>`
        : `<p class="ck-ask">Où aller ?</p>
          ${choiceList(key, items, core, { act: 'camp-place' })}
          ${choiceButton(key, items, core, { act: 'camp-place', idle: 'Choisissez un lieu' })}`;
    return ckScreen(
      'map',
      `${topBar(g, core, { k: `Acte ${ROMAN[c.act] ?? c.act + 1}, étape`, v: `${Math.min(c.step + 1, act.route.length)} sur ${act.route.length}` })}
      ${partyLine(g, core)}
      <section class="card ck-mapcard" aria-label="La route de l'acte : ${core.esc(act.name)}">${mapHtml(g, core, { nodeAct: CONFIRM_TWICE ? 'camp-place-node' : 'camp-place' })}</section>
      <div class="action-bar ck-map-bar">${bar}</div>`
    );
  },

  /** S9 : la taverne, en deux sections (se soigner, le marchand de dés). */
  tavern(g, core) {
    const c = g.campaign;
    const n = c.node;
    const P = D.PRICES;
    const scar = C.scarPrice(g);
    const short = (cost) => `Pas assez d’or : il en faut ${cost}`;
    const heal = [
      tavRow({ key: 'rest', ico: 'bed', title: 'Une nuit au chaud', sub: 'Tous les cœurs reviennent', reason: n.halt ? 'La retraite vous a déjà reposés' : n.rested ? 'Déjà reposés cette fois-ci' : short(P.rest), act: 'camp-rest', cost: P.rest, ok: !n.rested && c.gold >= P.rest }),
      tavRow({ key: 'potion', ico: 'potion', title: 'Une potion', sub: `+${D.POTION_HEAL} cœurs pendant un combat${c.potions ? `, vous en avez ${c.potions}` : ''}`, reason: short(P.potion), act: 'camp-potion-buy', cost: P.potion, ok: c.gold >= P.potion }),
      ...c.heroes.map((h, i) =>
        h.scars ? tavRow({ key: `scar${i}`, ico: 'scar', title: `Recoudre ${core.esc(g.players[i].name)}`, sub: `${n1(h.scars, 'cicatrice')} sur ${D.SCARS_TO_DIE}, et un cœur de plus`, reason: short(scar), act: 'camp-scar', attrs: `data-i="${i}"`, cost: scar, ok: c.gold >= scar }) : ''
      ),
    ].join('');
    const wares = n.shop.filter((id) => !n.bought.includes(id));
    if (ware && !wares.includes(ware)) ware = null;
    const shop = wares
      .map((id) => {
        const Pw = POWERS[id];
        const cost = C.dicePrice(id);
        const open = ware === id;
        const rich = c.gold >= cost;
        const who = open
          ? `<div class="ck-forwho" data-key="fw-${id}">
              <p class="ck-forwho-q">${rich ? 'Pour qui ?' : `${short(cost)}.`}</p>
              ${rich ? `<div class="cluster ck-forwho-list">${g.players.map((p, i) => {
                const has = p.powers.some((x) => x.id === id);
                return `<button class="chip" type="button" data-act="camp-buy" data-id="${id}" data-i="${i}" ${has ? 'disabled' : ''}>${core.esc(p.name)}${has ? ', l’a déjà' : ''}</button>`;
              }).join('')}</div>` : ''}
            </div>`
          : '';
        return `<div class="ck-ware-item" data-key="w-${id}">
          <button class="card row pw-card ck-ware${open ? ' on' : ''}" type="button" data-act="camp-ware" data-id="${id}" aria-expanded="${open}">
            <span class="pw-art">${powerBadge(id, POWER_DIE[id], '40px', 'card-die')}</span>
            <span class="row-main ck-ware-main">
              <span class="ck-ware-top"><span class="pw-name">${core.esc(Pw.name)}</span>${rarityTag(id)}</span>
              <span class="pw-desc">${core.esc(Pw.desc)}</span>
              <span class="row-sub">Dé ${STYLE_WORD[POWER_DIE[id]] ?? 'ordinaire'}</span>
            </span>
            <span class="row-end">${price(cost, { gold: c.gold })}</span>
          </button>
          ${who}
        </div>`;
      })
      .join('');
    return ckScreen(
      'tavern',
      `${topBar(g, core, { k: n.halt ? 'Halte' : 'Taverne' })}
      <h1 class="ck-title">L’Auberge du Dé fêlé</h1>
      ${n.halt ? `<p class="hint ck-sec-hint">${core.esc(D.ENEMIES[C.actOf(c).boss].name)} vous attend au bout de la route. Prenez des forces avant d’y retourner.</p>` : ''}
      <section class="ck-sec">${sectionH('Se soigner', core)}<div class="list ck-tav-list">${heal}</div></section>
      <section class="ck-sec">${sectionH('Le marchand de dés', core)}
        ${shop ? `<p class="hint ck-sec-hint">Touchez un dé pour choisir qui l’achète.</p><div class="ck-wares">${shop}</div>` : '<p class="hint">Plus rien à vendre.</p>'}
      </section>
      <p class="hint ck-tav-note">La boutique ferme à votre départ.</p>
      <div class="action-bar"><button class="btn btn-primary btn-lg" type="button" data-act="camp-leave">${n.halt ? 'Retourner à la carte' : 'Quitter la taverne'}</button></div>`
    );
  },

  /** S10 : une rencontre ; les choix, puis le résultat et « Continuer ». */
  event(g, core) {
    const c = g.campaign;
    const n = c.node;
    const ev = D.EVENTS[n.event];
    const r = n.result;
    const choices = ev.choices
      .map((ch, k) => {
        const need = ch.need?.gold ?? 0;
        const ok = c.gold >= need;
        const sub = !ok ? `pas assez d’or : il en faut ${need}` : ch.roll ? 'on lance un dé' : '';
        return `<button class="btn btn-secondary btn-block ck-ev-choice" type="button" data-act="camp-event" data-k="${k}" ${ok ? '' : 'disabled'}>${core.esc(ch.label)}${sub ? `<small>${sub}</small>` : ''}</button>`;
      })
      .join('');
    const res = r
      ? `<div class="ck-ev-result" data-key="evr">
          ${r.roll ? `<div class="ck-ev-die">${dieHtml(r.roll, { size: '56px', key: 'evd' })}<span class="ck-ev-roll">Le dé donne ${r.roll}</span></div>` : ''}
          <p class="ck-ev-after">${core.esc(r.text || ev.choices[r.k]?.after || '')}</p>
          ${r.out.length ? `<p class="cluster ck-ev-out">${r.out.map((s) => outPill(s, core)).join('')}</p>` : '<p class="hint">Rien ne change.</p>'}
        </div>`
      : '';
    return ckScreen(
      'event',
      `${topBar(g, core, { k: 'Rencontre' })}
      <h1 class="ck-title">${core.esc(ev.name)}</h1>
      <div class="card ck-ev-text"><p>${core.esc(ev.text)}</p>${r ? `<p class="ck-ev-chose">${core.esc(ev.choices[r.k]?.label ?? '')}</p>` : ''}</div>
      ${res}
      <div class="action-bar ck-ev-bar${r ? '' : ' is-choices'}">${r ? '<button class="btn btn-primary btn-lg" type="button" data-act="camp-event-done">Continuer</button>' : choices}</div>`
    );
  },

  /** S11 : un coffre ; une relique ou l'or. */
  treasure(g, core) {
    const c = g.campaign;
    const n = c.node;
    const key = treasureKey(c);
    const items = [
      ...n.relics.map((id) => ({ id, title: D.RELICS[id].name, sub: D.RELICS[id].desc, lead: relicIcon(id), label: takeRelic(id) })),
      { id: 'gold', title: `${n.gold} pièces d’or`, sub: 'Pour la taverne et le marchand', lead: icon('coin', 'ck-gold-ico'), label: `Prendre les ${n.gold} pièces` },
    ];
    return ckScreen(
      'treasure',
      `${topBar(g, core, { k: 'Trésor' })}
      <div class="ck-chest">${chestSvg()}</div>
      <h1 class="ck-title ck-center">Une seule chose tient dans vos sacs</h1>
      ${choiceList(key, items, core, { act: 'camp-treasure' })}
      ${CONFIRM_TWICE ? `<div class="action-bar">${choiceButton(key, items, core, { act: 'camp-treasure', idle: 'Choisissez' })}</div>` : ''}`
    );
  },
});

/* ------------------------------------------------------------------ */
/* Mouvement                                                          */
/* ------------------------------------------------------------------ */

const $screen = () => document.querySelector('#app .screen');

/** Fait défiler la carte pour que l'étape du jour soit au milieu de ce qui reste visible au-dessus de la barre. */
function centerNow(scr) {
  const node = scr?.querySelector('.map-node.is-now');
  if (!node) return;
  const bar = scr.querySelector('.action-bar');
  const view = scr.clientHeight - (bar?.offsetHeight ?? 0);
  const r = node.getBoundingClientRect();
  const top = r.top - scr.getBoundingClientRect().top + scr.scrollTop;
  scr.scrollTop = Math.max(0, top + r.height / 2 - view / 2);
}

/**
 * Arrivée sur un écran de la route (appelée par after() de la façade) : la carte se place sur l'étape du jour, le
 * dernier tronçon parcouru se trace et le fanion se pose ; les blocs montent. Mouvement réduit : la carte se place,
 * rien ne bouge.
 */
export function afterShown(g, _core, root) {
  const c = g.campaign;
  if (!screens[c.screen]) return;
  const scr = root?.closest?.('.screen') ?? root?.querySelector?.('.ck-screen') ?? $screen();
  if (!scr) return;
  if (c.screen === 'map') centerNow(scr);
  if (reduced()) return;
  enter(scr);
  if (c.screen === 'map') {
    const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease-out';
    const last = scr.querySelector('.map-taken.is-last');
    const len = last?.getTotalLength?.() || 0;
    // le chemin parcouru se trace (le seul mouvement hors transform et opacity : plan 5.4, « existant »)
    if (len) last.animate([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 700, delay: 150, easing: ease, fill: 'backwards' });
    scr.querySelector('.map-flag')?.animate([{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: len ? 700 : 150, easing: ease, fill: 'backwards' });
  }
}

/** Le fanion glisse le long du sentier vers le lieu k (420 ms). */
function flagTo(scr, k) {
  const flag = scr?.querySelector('.map-flag');
  const road = scr?.querySelector(`.map-road.is-next.to-${k}`);
  const map = scr?.querySelector('.adv-map');
  if (!flag || !road?.getTotalLength || !map || reduced()) return Promise.resolve();
  const sx = map.clientWidth / MW;
  const sy = map.clientHeight / Number(map.dataset.h);
  const x0 = Number(flag.dataset.x);
  const y0 = Number(flag.dataset.y);
  const len = road.getTotalLength();
  const frames = Array.from({ length: 13 }, (_, i) => {
    const p = road.getPointAtLength((len * i) / 12);
    return { transform: `translate(${((p.x - x0) * sx).toFixed(1)}px, ${((p.y - y0) * sy).toFixed(1)}px)` };
  });
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease-out';
  const a = flag.animate(frames, { duration: 420, easing: ease, fill: 'forwards' });
  return Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, 480))]);
}

let busy = false;
/**
 * Valide un choix : `pre` (mouvement propre : ligne choisie, fanion), l'écran sort, puis le geste part au moteur.
 * Les animations jouées ici sont annulées une fois le nouvel écran posé (le morph garde les mêmes nœuds).
 */
async function commit(core, pre, fn, ...args) {
  if (busy) return;
  busy = true;
  const app = document.querySelector('#app');
  try {
    await pre?.();
    await leave(app);
  } finally {
    const mine = document.getAnimations().filter((a) => app?.contains(a.effect?.target));
    busy = false;
    core.act(fn, ...args);
    mine.forEach((a) => a.cancel());
  }
}

/** Dé de la rencontre : il roule, puis le résultat monte (après le geste, l'écran ne change pas). */
function showResult() {
  const scr = $screen();
  if (!scr || reduced()) return;
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease-out';
  scr.querySelector('.ck-ev-die .die')?.animate([{ transform: 'rotate(-360deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: ease });
  const res = scr.querySelector('.ck-ev-result');
  res?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: scr.querySelector('.ck-ev-die') ? 450 : 0, easing: ease, fill: 'backwards' });
}

/* ------------------------------------------------------------------ */
/* Feuilles                                                           */
/* ------------------------------------------------------------------ */

function openJournal(core) {
  const c = safe(core.getGame()).campaign;
  core.openModal(
    `<h2 class="sheet-title">Chronique</h2>
    <p class="sheet-text">${core.esc(c.name)}</p>
    ${c.chronicle.length ? chronicle(c, core) : '<p class="hint">Rien encore : l’histoire commence.</p>'}`,
    'ck-sheet ck-journal-sheet'
  );
}

function openEventFace(core, k) {
  core.openModal(
    `<h2 class="sheet-title">Lancez un dé</h2>
    <p class="sheet-text">Un de vos vrais dés : quelle face ?</p>
    <div class="fion-faces">${[1, 2, 3, 4, 5, 6].map((v) => `<button class="fion-face" type="button" data-act="camp-event-face" data-k="${k}" data-v="${v}" aria-label="Face ${v}">${dieHtml(v, { size: '44px' })}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button></div>`,
    'confirm tdb ck-sheet'
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

export const actions = {
  'camp-tomap': (_el, core) => commit(core, null, C.toMap),
  // lieu de la carte touché : même effet que sa ligne dans la barre du bas
  'camp-place-node': (el, core) => {
    const c = core.getGame().campaign;
    const row = document.querySelector(`.ck-choice[data-ck="${CSS.escape(placeKey(c))}"][data-id="${CSS.escape(el.dataset.k)}"]`);
    if (row && !row.disabled) KIT['camp-pick'](row, core);
  },
  'camp-place': (el, core) => {
    const c = core.getGame().campaign;
    const k = Number(el.dataset.id ?? el.dataset.k);
    if (!Number.isInteger(k)) return;
    const row = document.querySelector(`.ck-choice[data-ck="${CSS.escape(placeKey(c))}"][data-id="${k}"]`);
    unpick(placeKey(c));
    commit(core, () => Promise.all([row ? chosen(row) : null, flagTo($screen(), k)]), C.choosePlace, k, Math.random);
  },
  'camp-place-info': (el, core) => {
    const g = core.getGame();
    const place = el.dataset.place;
    if (!D.PLACES[place]) return;
    const name = placeName(C.actOf(g.campaign), place);
    core.toast(name, { sub: name === D.PLACES[place].name ? D.PLACES[place].hint : `${D.PLACES[place].name}, plus loin sur la route`, ms: 2200, now: true });
  },
  'camp-treasure': (el, core) => {
    const c = core.getGame().campaign;
    const id = el.dataset.id;
    if (!id) return;
    const row = document.querySelector(`.ck-choice[data-ck="${CSS.escape(treasureKey(c))}"][data-id="${CSS.escape(id)}"]`);
    unpick(treasureKey(c));
    if (id === 'gold') commit(core, () => chosen(row), C.treasureGold);
    else commit(core, () => chosen(row), C.chooseRelic, id, Math.random);
  },
  'camp-rest': (_el, core) => core.act(C.tavernRest),
  'camp-potion-buy': (_el, core) => core.act(C.tavernPotion),
  'camp-scar': (el, core) => core.act(C.tavernScar, Number(el.dataset.i)),
  // dé du marchand touché : « Pour qui ? » s'ouvre dessous (un seul à la fois)
  'camp-ware': (el, core) => {
    ware = ware === el.dataset.id ? null : el.dataset.id;
    core.render();
  },
  'camp-buy': (el, core) => {
    ware = null;
    core.act(C.tavernBuy, el.dataset.id, Number(el.dataset.i));
  },
  'camp-leave': (_el, core) => {
    ware = null;
    commit(core, null, C.leave);
  },
  'camp-event': (el, core) => {
    const g = core.getGame();
    const k = Number(el.dataset.k);
    const ch = D.EVENTS[g.campaign.node.event].choices[k];
    if (ch.roll && !g.virtual) return openEventFace(core, k);
    if (core.act(C.eventChoose, k, null, Math.random)) showResult();
  },
  'camp-event-face': (el, core) => {
    core.closeModal();
    if (core.act(C.eventChoose, Number(el.dataset.k), Number(el.dataset.v), Math.random)) showResult();
  },
  'camp-event-done': (_el, core) => commit(core, null, C.eventDone, Math.random),
  'camp-journal': (_el, core) => openJournal(core),
};
