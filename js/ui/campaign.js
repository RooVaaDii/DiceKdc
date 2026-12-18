// Campagne legacy : écrans hors combat (héros, actes, carte, taverne, rencontres, trésors, récompenses,
// talents, héritiers, fin), le haut de l'écran de combat (ennemi, intention, héros) et ses animations.
// La logique est dans js/campaign/engine.js ; les données dans js/campaign/data.js.
import * as G from '../game.js';
import * as C from '../campaign/engine.js';
import * as D from '../campaign/data.js';
import * as CSTORE from '../campaign/store.js';
import { POWERS, RARITIES, POWER_DIE } from '../powers.js';
import { STYLE_WORD, dieLook } from '../dice-styles.js';
import { powerBadge } from './power-icons.js';
import { dieHtml } from './die.js';
import { enemyArt, enemyCard, classArt, classIcon, placeIcon, relicIcon, heartIcon, shieldIcon, sealIcon } from './camp-art.js';
import { ribbon, rays, sparkles, medal, mapHtml, scrollTop, scrollBottom, chestSvg, signSvg, actLandscape, actRoute } from './camp-orn.js';
import { lys } from './art.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rarityTag = (id) => `<span class="pill pw-rarity r-${POWERS[id].rarity}">${RARITIES[POWERS[id].rarity].label}</span>`;

/* ------------------------------------------------------------------ */
/* Petits morceaux                                                     */
/* ------------------------------------------------------------------ */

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

function partyStrip(g, core) {
  const c = g.campaign;
  return `<section class="party afr" aria-label="La compagnie">
    <ul class="hero-lines">${g.players.map((_, i) => heroLine(g, i, core)).join('')}</ul>
    <div class="purse">
      <span class="gold" title="Or">${coin()}<b class="num">${c.gold}</b></span>
      <span class="potions" title="Potions">${potion()}<b class="num">${c.potions}</b></span>
      ${c.relics.map((id) => `<button class="relic-chip" type="button" data-act="camp-relic-info" data-id="${id}" aria-label="${core.esc(D.RELICS[id].name)}">${relicIcon(id)}</button>`).join('')}
      <button class="chip camp-journal" type="button" data-act="camp-journal">Chronique</button>
    </div>
  </section>`;
}

const coin = () => `<svg class="ico coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#d9a93c" stroke="#7a5510" stroke-width="1.6"/><path d="M8.5 12h7M12 8.5v7" stroke="#7a5510" stroke-width="1.6"/></svg>`;
const bedIco = () => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V8M3 14h18v4M21 18v-4a3 3 0 0 0-3-3h-7v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="7" cy="11.5" r="1.8" fill="currentColor"/><path d="M15 5h3l-3 3h3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
const potion = () => `<svg class="ico potion" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4v4.5l4.2 6.4A5 5 0 0 1 14 21h-4a5 5 0 0 1-4.2-7.1L10 7.5z" fill="#b8392e" stroke="#e8d9b8" stroke-width="1.3"/><path d="M9 3h6" stroke="#e8d9b8" stroke-width="1.6"/></svg>`;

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

/** Les dés d'un héros ; en pose d'un dé pipé, ceux qui peuvent le recevoir deviennent des boutons. */
function diceRow(g, i, core, { pick = null, drop = null } = {}) {
  const p = g.players[i];
  const n = g.diceCount;
  const where = pick ? C.placesFor(g, i, pick) : null;
  return `<div class="rw-dice${pick ? ' is-picking' : ''}">${Array.from({ length: n }, (_, c) => {
    const id = (p.powers ?? []).find((x) => x.c === c)?.id ?? null;
    const die = dieHtml(id ? 6 : 1 + (c % 6), { color: dieLook(g, c, i), mark: id, size: '42px', key: `rw${c}` });
    const label = `<small>${id ? core.esc(POWERS[id].short) : 'ordinaire'}</small>`;
    if (where?.needDrop && id) {
      return `<button class="rw-die is-drop${drop === c ? ' on' : ''}" type="button" data-act="camp-dice-drop" data-c="${c}" aria-pressed="${drop === c}" aria-label="Abandonner ${core.esc(POWERS[id].name)}">${die}${label}</button>`;
    }
    if (where && where.dice.includes(c) && (!where.needDrop || drop != null)) {
      return `<button class="rw-die is-slot" type="button" data-act="camp-dice-place" data-c="${c}" aria-label="Poser ici">${die}${label}</button>`;
    }
    return `<span class="rw-die${pick ? ' is-off' : ''}">${die}${label}</span>`;
  }).join('')}</div>`;
}

function screen(cls, inner) {
  return `<main class="screen camp camp-${cls}" data-scroll>${inner}</main>`;
}

const actorName = (g) => (g.campaign.actor != null ? g.players[g.campaign.actor]?.name ?? '' : '');

/* ------------------------------------------------------------------ */
/* Écrans                                                              */
/* ------------------------------------------------------------------ */

export function render(g, core) {
  const c = g.campaign;
  const f = SCREENS[c.screen] ?? SCREENS.map;
  return f(g, core);
}

const SCREENS = {
  heroes(g, core) {
    const c = g.campaign;
    const me = core.mySeat();
    const classes = C.classesFor(c.seals);
    const rows = g.players
      .map((p, i) => {
        const h = c.heroes[i];
        const mine = me == null || me === i;
        return `<section class="pick-hero" data-key="ph${i}" style="--i:${i}">
          <h3 class="ph-name"><span class="ph-dot">${i + 1}</span>${core.esc(p.name)}${h.cls ? ` <span class="ph-chosen">${D.CLASSES[h.cls].name}</span>` : ''}</h3>
          <div class="class-cards">${classes
            .map((id) => {
              const K = D.CLASSES[id];
              const on = h.cls === id;
              return `<button class="class-card afr-gold${on ? ' on' : ''}" type="button" data-act="camp-class" data-i="${i}" data-cls="${id}" aria-pressed="${on}" ${mine ? '' : 'disabled'}>
                ${on ? rays('cc-rays') : ''}<span class="cc-ico adv-arch">${classArt(id)}</span>
                <span class="cc-name">${K.name}</span>
                <span class="cc-hearts">${heartIcon()}<b>${K.hearts + (c.solo ? D.SOLO_HEARTS : 0)}</b>${K.slots > 1 ? ` · ${K.slots} dés pipés` : ''}</span>
                <span class="cc-motto">${core.esc(K.passive)}</span>
              </button>`;
            })
            .join('')}</div>
        </section>`;
      })
      .join('');
    const ready = c.heroes.every((h) => h.cls);
    return screen(
      'heroes',
      `<header class="camp-head center adv-head">
        <p class="camp-kicker">Nouvelle campagne${c.heroic ? ' · héroïque' : ''}</p>
        ${ribbon(c.name, { tone: 'red', cls: 'adv-title-rb' })}
        <p class="muted">${c.solo ? `Choisissez votre héros. Seul, il a ${D.SOLO_HEARTS} ♥ de plus et un dernier souffle par combat.` : 'Chacun choisit son héros.'} Les classes ne changeront plus : seul un héritier pourra en prendre une autre.</p>
      </header>
      ${rows}
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="camp-depart" ${ready ? '' : 'disabled'}>Partir à l’aventure</button></div>`
    );
  },

  act(g, core) {
    const c = g.campaign;
    const act = C.actOf(c);
    const n = act.route.length;
    const done = Math.min(c.step, n);
    const seal = (D.SEAL_OF_BOSS[act.boss] ?? []).length;
    const R = D.SPOILS.boss;
    const tiles = [
      [`<svg class="rw-banner" viewBox="0 0 40 50" aria-hidden="true"><path d="M4 2h32v46L20 38 4 48Z"/></svg>${lys('rw-lys')}`, seal ? 'Un sceau brisé' : `${R.xp} XP`],
      [`<svg viewBox="0 0 48 40" aria-hidden="true"><g class="rw-coins"><ellipse cx="17" cy="30" rx="12" ry="5"/><path d="M5 22v8h24v-8"/><ellipse cx="17" cy="22" rx="12" ry="5" class="rw-top"/><ellipse cx="33" cy="26" rx="11" ry="4.6"/><path d="M22 18v8h22v-8"/><ellipse cx="33" cy="18" rx="11" ry="4.6" class="rw-top"/><path d="M14 10v8h22v-8"/><ellipse cx="25" cy="10" rx="11" ry="4.6" class="rw-top"/></g></svg>`, `${R.gold} pièces`],
      [`<svg viewBox="0 0 48 40" aria-hidden="true"><path class="rw-chest" d="M6 18h36v18H6Z"/><path class="rw-chest" d="M6 18c0-9 6-14 18-14s18 5 18 14Z"/><path class="rw-band" d="M4 17h40v3H4Z"/><rect class="rw-lock" x="20" y="15" width="8" height="9" rx="1.5"/></svg>`, 'Une relique'],
    ]
      .map(([ico, cap]) => `<li class="act-rw-t"><span class="act-rw-ico">${ico}</span><small>${cap}</small></li>`)
      .join('');
    return screen(
      'act',
      `<article class="act-sheet afr">
        ${actLandscape(act.id)}
        <div class="act-body">
          <p class="act-k">Acte ${c.act + 1}</p>
          <h1 class="act-name">${core.esc(act.name)}</h1>
          <p class="act-rule" aria-hidden="true"><i></i><b></b><i></i></p>
          <p class="act-intro">${core.esc(act.intro)}</p>
        </div>
        ${actRoute(c)}
        <div class="act-prog"><span>Progression</span><b class="num">${done} / ${n}</b></div>
        <ol class="act-seg" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<li class="${k < done ? 'on' : ''}"></li>`).join('')}</ol>
        <h2 class="act-rw-h">Récompenses d’acte</h2>
        <p class="act-rw-sub">${core.esc(D.ENEMIES[act.boss].name)}, ${core.esc(D.ENEMIES[act.boss].title)}, garde la fin de la route.</p>
        <ul class="act-rw">${tiles}</ul>
      </article>
      <div class="action-bar camp-actions"><button class="btn btn-primary act-go" type="button" data-act="camp-tomap">Continuer <span aria-hidden="true">→</span></button></div>`
    );
  },

  map(g, core) {
    const c = g.campaign;
    const act = C.actOf(c);
    return screen(
      'map',
      `<header class="camp-head row-head">
        <div><p class="camp-kicker">Acte ${ROMAN[c.act]} · étape ${Math.min(c.step + 1, act.route.length)}/${act.route.length}</p>
        <h1 class="camp-title small">${core.esc(act.name)}</h1></div>
        <button class="icon-btn" type="button" data-act="menu-open" aria-label="Menu">${core.ico('menu')}</button>
      </header>
      ${partyStrip(g, core)}
      <section class="adv-map-wrap afr" aria-label="La route">${mapHtml(g, core)}</section>
      <p class="hint map-hint">Choisissez votre chemin. Tout le monde peut toucher.</p>`
    );
  },

  victory(g, core) {
    const c = g.campaign;
    const sp = c.spoils;
    const e = D.ENEMIES[sp.enemy];
    const rows = g.players
      .map((p, i) => {
        const h = c.heroes[i];
        const b = sp.before[i];
        const up = h.level > b.level;
        const dead = sp.deaths?.includes(i);
        return `<li class="vic-hero" data-key="vh${i}" style="--i:${i}" data-before-lvl="${b.level}" data-before-xp="${b.xp}">
          <span class="hl-cls adv-port">${h.cls ? classArt(h.cls) : '✝'}</span>
          <span class="hl-main"><span class="hl-top"><b>${core.esc(p.name)}</b>${dead ? '<span class="vic-dead">mort au combat</span>' : `<span class="hl-lvl">niv. <b class="lvl num">${h.level}</b></span>${up ? '<span class="lvl-up">Niveau supérieur !</span>' : ''}`}</span>
          ${dead ? '' : xpBar(h)}
          <small class="muted">${core.fmt(sp.dealtBy?.[i] ?? 0)} dégâts</small></span>
        </li>`;
      })
      .join('');
    const seals = (sp.seals ?? []).map((id) => `<li class="seal-break" style="--i:${id}">${sealIcon()}<span><b>${D.SEALS[id].name}</b><small>${D.SEALS[id].unlock}</small></span></li>`).join('');
    return screen(
      'victory',
      `<div class="vic-banner tier-${sp.tier}">
        <div class="vic-stage">${rays(`vic-rays${sp.tier === 'boss' ? ' is-boss' : ''}`)}${sparkles(sp.tier === 'boss' ? 10 : 6)}<div class="vic-art slain afr-iron">${enemyCard(sp.enemy)}</div><span class="vic-skull" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M32 4C17 4 7 14 7 28c0 9 4 15 10 19v9c0 2 2 4 4 4h22c2 0 4-2 4-4v-9c6-4 10-10 10-19C57 14 47 4 32 4Z" fill="#3b1a12"/><circle cx="22" cy="29" r="7.5" fill="#f6ecdc"/><circle cx="42" cy="29" r="7.5" fill="#f6ecdc"/><path d="M32 38l-4 7h8Z" fill="#f6ecdc"/><path d="M24 50v8M32 50v8M40 50v8" stroke="#f6ecdc" stroke-width="2.4"/></svg></span></div>
        ${ribbon(sp.tier === 'boss' ? 'Boss vaincu !' : sp.tier === 'elite' ? 'Élite vaincue !' : 'Victoire !', { tone: 'gold', size: 1.1, cls: 'vic-rb' })}
        <h1 class="camp-title small">${core.esc(e.name)}</h1>
        <p class="muted">en ${sp.rounds} manche${sp.rounds > 1 ? 's' : ''}</p>
      </div>
      <div class="spoils"><span class="spoil s-gold"><i class="sp-medal">${coin()}</i><b class="num count" data-to="${sp.gold}">+${sp.gold}</b><small>or</small></span><span class="spoil s-xp"><i class="sp-medal">✦</i><b class="num count" data-to="${sp.xp}">+${sp.xp}</b><small>XP</small></span></div>
      <ul class="vic-heroes afr">${rows}</ul>
      ${seals ? `<ul class="seals">${seals}</ul>` : ''}
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="camp-proceed">Continuer</button></div>`
    );
  },

  defeat(g, core) {
    const c = g.campaign;
    const sp = c.spoils;
    return screen(
      'defeat',
      `<div class="vic-banner defeat">
        <div class="vic-stage"><div class="vic-art afr-iron">${enemyCard(sp.enemy)}</div></div>
        ${ribbon('Retraite', { tone: 'ink', size: 1.1, cls: 'vic-rb' })}
        <h1 class="camp-title small">La compagnie bat en retraite</h1>
        <p class="muted">${core.esc(D.ENEMIES[sp.enemy].name)} vous a vaincus. Vous perdez ${sp.lost} pièces d’or et chacun garde une cicatrice (−1 ♥ maximum). Au bout de ${D.SCARS_TO_DIE} cicatrices, un héros meurt.</p>
      </div>
      <ul class="hero-lines party afr">${g.players.map((_, i) => heroLine(g, i, core)).join('')}</ul>
      <p class="hint">Le même lieu vous attend sur la carte. Soignez vos cicatrices à la taverne.</p>
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="camp-proceed">Reprendre la route</button></div>`
    );
  },

  talent(g, core) {
    const c = g.campaign;
    const i = c.actor;
    const h = c.heroes[i];
    const away = !core.isLocalTurn();
    return screen(
      'talent',
      `<header class="camp-head center">
        <div class="lvl-stage">${rays('lvl-rays')}<div class="lvl-burst"><small>niv.</small><span class="num">${c.pending.level}</span></div></div>
        ${ribbon('Niveau supérieur !', { tone: 'gold', cls: 'vic-rb' })}
        <p class="camp-kicker">+1 ♥${D.SLOT_LEVELS.includes(c.pending.level) ? ' · +1 dé pipé' : ''}</p>
        <h1 class="camp-title small">${core.esc(g.players[i].name)}</h1>
        <p class="muted">${away ? `${core.esc(g.players[i].name)} choisit un talent sur son appareil.` : `Choisissez un talent de ${D.CLASSES[h.cls].name.toLowerCase()}.`}</p>
      </header>
      <div class="talents">${c.pending.opts
        .map((id, k) => `<button class="talent-card afr-gold" type="button" data-act="camp-talent" data-id="${id}" style="--i:${k}" ${away ? 'disabled' : ''}><i class="tc-medal">${classIcon(h.cls)}</i><b>${D.TALENTS[id].name}</b><span>${core.esc(D.TALENTS[id].desc)}</span></button>`)
        .join('')}</div>`
    );
  },

  dice(g, core) {
    const c = g.campaign;
    const i = c.actor;
    const pd = c.pending;
    const away = !core.isLocalTurn();
    const buying = pd.k === 'buy';
    const where = pd.pick ? C.placesFor(g, i, pd.pick) : null;
    const slots = C.slotsOf(g, c.heroes[i]);
    const hint = away
      ? `${core.esc(g.players[i].name)} choisit sur son appareil.`
      : !pd.pick
        ? `Choisissez un dé pipé (${(g.players[i].powers ?? []).length}/${slots} emplacements).`
        : where.needDrop && pd.drop == null
          ? 'Emplacements pleins : touchez le dé pipé à abandonner.'
          : C.slotFor(g, pd.pick) != null
            ? `${core.esc(POWERS[pd.pick].name)} va sur votre dé ${STYLE_WORD[POWER_DIE[pd.pick]]} : touchez-le.`
            : `Touchez le dé qui recevra ${core.esc(POWERS[pd.pick].name)}.`;
    return screen(
      'dice',
      `<header class="camp-head">
        <p class="camp-kicker">${buying ? 'Le marchand' : 'Butin'} · dé pipé</p>
        <h1 class="camp-title small">${core.esc(g.players[i].name)}</h1>
        <p class="muted">${hint}</p>
      </header>
      <section class="stack pw-cards">${cardsOfPowers(buying ? [pd.pick] : pd.offers, core, { act: away || buying ? null : 'camp-dice-pick', picked: pd.pick, price: buying ? pd.price : null })}</section>
      <div class="rw-tray afr">${diceRow(g, i, core, away ? {} : { pick: pd.pick, drop: pd.drop })}</div>
      <div class="action-bar camp-actions"><button class="btn btn-secondary" type="button" data-act="camp-dice-skip" ${away ? 'disabled' : ''}>${buying ? 'Annuler l’achat' : 'Garder mes dés'}</button></div>`
    );
  },

  relic(g, core) {
    const c = g.campaign;
    return screen(
      'relic',
      `<header class="camp-head center adv-head"><div class="tr-stage">${rays('tr-rays')}${chestSvg()}</div>${ribbon('Trésor du boss', { tone: 'gold', cls: 'vic-rb' })}<p class="muted">Une relique pour toute la compagnie, jusqu’à la fin de la campagne.</p></header>
      <div class="relics">${c.pending.offers.map((id, k) => relicCard(id, k, core)).join('')}</div>`
    );
  },

  heir(g, core) {
    const c = g.campaign;
    const i = c.actor;
    const h = c.heroes[i];
    const away = !core.isLocalTurn();
    const classes = C.classesFor(c.seals);
    return screen(
      'heir',
      `<header class="camp-head center">
        <div class="grave"><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M8 68V26Q8 4 30 4Q52 4 52 26V68Z" fill="#cfc6b8" stroke="#3b1a12" stroke-width="2.4"/><path d="M30 16V44M20 26H40" stroke="#3b1a12" stroke-width="4" stroke-linecap="round"/><path d="M2 68H58" stroke="#3b1a12" stroke-width="3"/><path d="M14 60Q22 54 30 60T46 60" fill="none" stroke="#5f7a3a" stroke-width="2.4"/></svg></div>
        ${ribbon(`Génération ${h.gen}`, { tone: 'ink', cls: 'vic-rb' })}
        <h1 class="camp-title small">L’héritier de ${core.esc(g.players[i].name)}</h1>
        <p class="muted">Le ${core.esc(h.heirOf ?? 'héros').toLowerCase()} est mort. Son héritier reprend ses dés pipés et repart du niveau 1.</p>
      </header>
      <div class="class-cards wide">${classes
        .map((id) => `<button class="class-card afr-gold${h.cls === id ? ' on' : ''}" type="button" data-act="camp-heir" data-cls="${id}" ${away ? 'disabled' : ''}>${h.cls === id ? rays('cc-rays') : ''}<span class="cc-ico adv-arch">${classArt(id)}</span><span class="cc-name">${D.CLASSES[id].name}</span><span class="cc-hearts">${heartIcon()}<b>${D.CLASSES[id].hearts + (c.solo ? D.SOLO_HEARTS : 0)}</b></span><span class="cc-motto">${core.esc(D.CLASSES[id].passive)}</span></button>`)
        .join('')}</div>
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="camp-proceed" ${h.cls && !away ? '' : 'disabled'}>Continuer</button></div>`
    );
  },

  tavern(g, core) {
    const c = g.campaign;
    const n = c.node;
    const heroes = g.players
      .map((p, i) => {
        const h = c.heroes[i];
        return `<li class="tav-hero" data-key="th${i}">${heroLine(g, i, core, { xp: false })}${
          h.scars ? `<button class="chip" type="button" data-act="camp-scar" data-i="${i}" ${c.gold >= D.PRICES.scar ? '' : 'disabled'}>Recoudre une cicatrice · ${D.PRICES.scar}</button>` : ''
        }</li>`;
      })
      .join('');
    const shop = n.shop
      .filter((id) => !n.bought.includes(id))
      .map((id, k) => {
        const price = C.dicePrice(id);
        return `<div class="shop-item afr" style="--i:${k}">${cardsOfPowers([id], core, { price })}<div class="cluster shop-buy">${g.players
          .map((p, i) => `<button class="chip" type="button" data-act="camp-buy" data-id="${id}" data-i="${i}" ${c.gold >= price && !p.powers.some((x) => x.id === id) ? '' : 'disabled'}>Pour ${core.esc(p.name)}</button>`)
          .join('')}</div></div>`;
      })
      .join('');
    return screen(
      'tavern',
      `<header class="tav-head"><p class="camp-kicker">Taverne</p>${signSvg('L’Auberge du Dé fêlé')}<span class="gold big tav-purse afr">${coin()}<b class="num">${c.gold}</b></span></header>
      <p class="muted tav-flavor">Ça sent la bière et le feu de bois. Le tavernier essuie un gobelet en vous regardant.</p>
      <ul class="hero-lines tav-heroes afr">${heroes}</ul>
      <div class="tav-buys">
        <button class="tav-buy afr" type="button" data-act="camp-rest" ${c.gold >= D.PRICES.rest && !n.rested ? '' : 'disabled'}><i class="tb-ico">${bedIco()}</i><b>Une nuit au chaud</b><small>${n.rested ? 'déjà reposés' : 'tout le monde soigné'}</small>${n.rested ? '' : `<span class="tb-price">${coin()}${D.PRICES.rest}</span>`}</button>
        <button class="tav-buy afr" type="button" data-act="camp-potion-buy" ${c.gold >= D.PRICES.potion ? '' : 'disabled'}><i class="tb-ico">${potion()}</i><b>Une potion</b><small>+${D.POTION_HEAL} ♥ en combat</small><span class="tb-price">${coin()}${D.PRICES.potion}</span></button>
      </div>
      ${ribbon('Le marchand de dés', { tone: 'cream', size: 0.95, cls: 'sub-rb' })}
      <section class="stack shop">${shop || '<p class="hint">Plus rien à vendre.</p>'}</section>
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="camp-leave">Reprendre la route</button></div>`
    );
  },

  event(g, core) {
    const c = g.campaign;
    const n = c.node;
    const ev = D.EVENTS[n.event];
    const r = n.result;
    const choices = ev.choices
      .map((ch, k) => {
        const ok = !ch.need?.gold || c.gold >= ch.need.gold;
        return `<button class="btn ${ch.roll ? 'btn-primary' : 'btn-secondary'} ev-choice" type="button" data-act="camp-event" data-k="${k}" ${ok ? '' : 'disabled'} style="--i:${k}">${core.esc(ch.label)}${ch.roll ? '<small>on lance un dé</small>' : ''}</button>`;
      })
      .join('');
    const res = r
      ? `<div class="ev-result">${r.roll ? `<div class="ev-die">${dieHtml(r.roll, { size: '64px', key: 'evd' })}</div>` : ''}<p>${core.esc(r.text)}</p>${r.out.length ? `<p class="ev-out">${r.out.map(core.esc).join(' · ')}</p>` : ''}</div>`
      : '';
    return screen(
      'event',
      `<div class="adv-scroll">
        ${scrollTop()}
        <div class="scroll-card">
          ${medal('event', 'ev-medal')}
          <h1 class="camp-title">${core.esc(ev.name)}</h1>
          <p class="ev-text">${core.esc(ev.text)}</p>
          ${res}
        </div>
        ${scrollBottom()}
      </div>
      ${partyStrip(g, core)}
      <div class="action-bar camp-actions ${r ? '' : 'stack'}">${r ? '<button class="btn btn-primary" type="button" data-act="camp-event-done">Continuer</button>' : choices}</div>`
    );
  },

  treasure(g, core) {
    const c = g.campaign;
    const n = c.node;
    return screen(
      'treasure',
      `<header class="camp-head center adv-head"><div class="tr-stage">${rays('tr-rays')}${sparkles(6)}${chestSvg()}</div>${ribbon('Un coffre bardé de fer', { tone: 'gold', cls: 'vic-rb' })}<p class="muted">Une seule chose tient dans vos sacs.</p></header>
      <div class="relics">${n.relics.map((id, k) => relicCard(id, k, core)).join('')}
        <button class="relic-card gold-card afr-gold" type="button" data-act="camp-gold" style="--i:${n.relics.length}"><i class="rc-medal">${coin()}</i><b>${n.gold} pièces d’or</b><span>Pour la taverne et le marchand.</span></button>
      </div>`
    );
  },

  end(g, core) {
    const c = g.campaign;
    return screen(
      'end',
      `<div class="vic-banner legend">
        <div class="vic-stage">${rays('vic-rays is-boss')}${sparkles(10)}<div class="legend-crest">${sealIcon()}</div></div>
        ${ribbon('Légende', { tone: 'gold', size: 1.2, cls: 'vic-rb' })}
        <h1 class="camp-title small">${core.esc(c.name)} entre dans la légende</h1>
        <p class="muted">${c.stats.fights} combats, ${c.stats.bosses} boss, ${core.fmt(c.stats.dealt)} dégâts, ${c.stats.falls} chutes, ${c.stats.deaths} morts.</p>
      </div>
      <ul class="hero-lines party afr">${g.players.map((_, i) => heroLine(g, i, core)).join('')}</ul>
      <ol class="chronicle afr">${c.chronicle.slice(-14).map((e) => `<li>${core.esc(e.text)}</li>`).join('')}</ol>
      <div class="action-bar camp-actions"><button class="btn btn-primary" type="button" data-act="over-new">Retour au menu</button></div>`
    );
  },
};

function relicCard(id, k, core) {
  return `<button class="relic-card afr-gold" type="button" data-act="camp-relic" data-id="${id}" style="--i:${k}"><i class="rc-medal">${relicIcon(id)}</i><b>${core.esc(D.RELICS[id].name)}</b><span>${core.esc(D.RELICS[id].desc)}</span></button>`;
}

/* ------------------------------------------------------------------ */
/* Combat : ennemi, intention, héros                                   */
/* ------------------------------------------------------------------ */

/** Texte d'une intention, cibles comprises. */
export function intentText(g, it) {
  if (!it) return '';
  const names = (it.targets ?? []).map((t) => g.players[t]?.name).filter(Boolean);
  const to = it.to === 'all' ? 'à toute la compagnie' : names.length ? `à ${names.join(', ')}` : '';
  // dégâts réels : coup de base, rage et bonus de l'acte (le moteur frappe it.n + extra, voir endRound)
  const extra = (g.campaign.fight?.enrage ?? 0) + (C.actOf(g.campaign)?.dmg ?? 0);
  const n = (x) => `${x + extra} ♥`;
  switch (it.k) {
    case 'hit':
      return `${n(it.n)} ${to}`;
    case 'drain':
      return `${n(it.n)} ${to}, se soigne de ${it.heal}`;
    case 'charge':
      return `La manche prochaine : ${it.then.name}${it.then.n ? ` (${n(it.then.n)}${it.then.to === 'all' ? ' à tous' : ''})` : ''}`;
    case 'armor':
      return `Armure +${it.n} cette manche`;
    case 'min':
      return `Un encaissement sous ${it.n} ne blesse pas cette manche`;
    case 'guard':
      return 'Des sbires le protègent';
    case 'heal':
      return `Se soigne de ${it.n}`;
    case 'break':
      return 'Brisera tous vos boucliers';
    case 'enrage':
      return 'Ses coups feront +1 ♥';
    case 'gold':
      return `Vole ${it.n} or si personne n’encaisse 500`;
    default:
      return '';
  }
}

const INTENT_ICON = { hit: '⚔', drain: '🩸', charge: '⏳', armor: '⛨', min: '⛨', guard: '⚑', heal: '✚', break: '✸', enrage: '☠', gold: '⛀' };

/** Haut de l'écran de combat : l'ennemi, son intention, la compagnie. */
export function fightTop(g, core) {
  const c = g.campaign;
  const f = c.fight;
  if (!f) return '';
  const e = D.ENEMIES[f.enemy];
  const pct = Math.max(0, (f.hp / f.maxHp) * 100);
  const gpct = Math.min(100, (f.guard / f.maxHp) * 100);
  const passives = [
    ...e.rules.map((r) => (r.type === 'armor' ? `Armure ${r.n}` : r.type === 'min' ? `Seuil ${r.n}` : r.type === 'regen' ? `Régén. ${r.n}` : '')),
    f.stance.armor ? `Armure +${f.stance.armor}` : '',
    f.stance.min ? `Seuil ${f.stance.min}` : '',
    f.enrage ? `Rage +${f.enrage}` : '',
    f.poison ? `Poison ${f.poison}` : '',
  ].filter(Boolean);
  const it = f.intent;
  const heroes = g.players
    .map((p, i) => {
      const h = c.heroes[i];
      const on = i === g.current;
      return `<button class="fh${on ? ' is-current' : ''}${h.down ? ' is-down' : ''}" type="button" data-key="fh${i}" data-hero="${i}" data-act="camp-hero" data-i="${i}" aria-label="${core.esc(p.name)}">
        <span class="fh-top"><span class="fh-cls">${classArt(h.cls)}</span><span class="fh-name">${core.esc(p.name)}</span>${i === core.mySeat() ? '<span class="score-me">vous</span>' : ''}${f.inspire?.to === i ? '<span class="fh-insp" title="Inspiré">♪</span>' : ''}</span>
        ${h.down ? '<span class="fh-down">À terre</span>' : heartsHtml(c, h, { small: true })}
      </button>`;
    })
    .join('');
  return `<header class="game-top camp-top">
    <button id="game-burger" class="icon-btn" type="button" data-act="menu-open" aria-haspopup="dialog" aria-label="Menu de la partie">${core.ico('menu')}</button>
    <p class="goal"><span class="goal-k">Manche</span> <span class="goal-v num">${g.round}</span>${f.phase === 2 ? '<span class="goal-k phase2">· fureur</span>' : ''}</p>
    <button class="icon-btn sel-open" type="button" data-act="game-bareme" aria-haspopup="dialog" aria-label="Barème des points">${core.ico('book')}</button>
    <button id="btn-undo" class="icon-btn" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}</button>
  </header>
  <section class="foe ${f.tier === 'boss' ? 'afr-iron' : f.tier === 'elite' ? 'afr-gold' : 'afr'}${f.phase === 2 ? ' is-phase2' : ''} tier-${f.tier}" data-key="foe" aria-label="${core.esc(e.name)}, ${core.fmt(f.hp)} PV sur ${core.fmt(f.maxHp)}">
    <button class="foe-art" type="button" data-act="camp-foe" aria-label="${core.esc(e.name)} : détails">${enemyArt(f.enemy)}</button>
    <div class="foe-main">
      <div class="foe-name"><b>${core.esc(e.name)}</b>${passives.length ? `<span class="foe-tags">${passives.map((x) => `<span>${x}</span>`).join('')}</span>` : ''}</div>
      <div class="foe-bar" style="--hp:${pct}%;--guard:${gpct}%"><i class="fb-cap"></i><i class="fb-cap is-r"></i><span class="foe-ghost"></span><span class="foe-fill"></span>${f.guard ? '<span class="foe-guard"></span>' : ''}<span class="foe-hp num">${core.fmt(f.hp)}${f.guard ? ` <small>+${core.fmt(f.guard)} garde</small>` : ''}</span></div>
      <div class="intent k-${it?.k ?? ''}${it?.charged ? ' charged' : ''}" data-key="intent"><span class="int-ico">${INTENT_ICON[it?.k] ?? ''}</span><span class="int-txt"><b>${core.esc(it?.name ?? '')}</b> ${core.esc(intentText(g, it))}</span><span class="int-when">fin de manche</span></div>
    </div>
  </section>
  <div class="fheroes" aria-label="La compagnie">${heroes}</div>`;
}

/* ------------------------------------------------------------------ */
/* Feuilles : encaisser, cri, héros, ennemi, chronique                 */
/* ------------------------------------------------------------------ */

let alloc = { shields: {}, revive: null };

/** Cœurs que l'intention ôtera au héros j en fin de manche (avant boucliers) ; 0 s'il n'est pas visé. */
function incoming(g, j) {
  const f = g.campaign.fight;
  const it = f?.intent;
  if (!it || !['hit', 'drain'].includes(it.k)) return 0;
  const aimed = it.to === 'all' || (it.targets ?? []).includes(j);
  return aimed ? it.n + (f.enrage ?? 0) + (C.actOf(g.campaign)?.dmg ?? 0) : 0;
}

/** Encaisser en campagne : répartir entre Frapper, Parer (boucliers) et Relever. */
export function openBank(core) {
  const g = core.getGame();
  if (!g || !C.inFight(g) || !G.canBank(g)) return;
  alloc = { shields: {}, revive: null };
  const c = g.campaign;
  const h = c.heroes[g.current];
  const pts = G.pendingPoints(g);
  const canShield = pts >= C.shieldCost(c, h) && c.heroes.some((t) => !t.down && t.shields < C.maxShield(t));
  const canRevive = pts >= C.reviveCost(c, h) && c.heroes.some((t) => t.down);
  if (!canShield && !canRevive) return core.act(C.campBank, allocOf());
  drawBank(core);
}

function allocOf() {
  return { shields: Object.entries(alloc.shields).map(([to, n]) => ({ to: Number(to), n })).filter((x) => x.n > 0), revive: alloc.revive };
}

function drawBank(core) {
  const g = core.getGame();
  if (!g || !C.inFight(g)) return core.closeModal();
  const c = g.campaign;
  const i = g.current;
  const h = c.heroes[i];
  const pts = G.pendingPoints(g);
  const pv = C.bankPreview(g, i, pts, allocOf());
  const cost = C.shieldCost(c, h);
  const left = pts - pv.cost;
  const rows = g.players
    .map((p, j) => {
      const t = c.heroes[j];
      if (t.down) {
        const rc = C.reviveCost(c, h);
        const on = alloc.revive === j;
        const back = on ? heartsHtml(c, { ...t, down: false, hearts: Math.min(C.maxHearts(c, t), h.talents.includes('miracle') ? 3 : D.REVIVE_HEARTS) }, { small: true, plusHt: 9 }) : '';
        return `<li class="al-row"><span class="al-name">${core.esc(p.name)} ${back || '<small>à terre</small>'}</span><button class="chip${on ? ' on' : ''}" type="button" data-act="camp-al-revive" data-i="${j}" aria-pressed="${on}" ${on || left >= rc ? '' : 'disabled'}>Relever · ${rc}</button></li>`;
      }
      const n = alloc.shields[j] ?? 0;
      const room = C.maxShield(t) - t.shields;
      // aperçu : boucliers ajoutés (et cœurs rendus si la classe soigne en parant), en surbrillance
      const heal = D.CLASSES[h.cls].fx.shieldHeals ? Math.min(n, C.maxHearts(c, t) - t.hearts) : 0;
      const after = { ...t, shields: t.shields + n, hearts: t.hearts + heal };
      const hit = incoming(g, j);
      const pass = Math.max(0, hit - after.shields);
      const warn = hit ? `<small class="al-hit${pass ? ' is-bad' : ''}">Coup de fin de manche : ${hit} ♥${pass ? ` · ${pass} ♥ passe${pass > 1 ? 'nt' : ''}` : ' · tout est paré'}</small>` : '';
      return `<li class="al-row"><span class="al-name">${core.esc(p.name)}${j === i ? ' <small>(vous)</small>' : ''} ${heartsHtml(c, after, { small: true, plusSh: n, plusHt: heal })}${warn}</span>
        <span class="stepper"><button class="icon-btn" type="button" data-act="camp-al" data-i="${j}" data-d="-1" ${n > 0 ? '' : 'disabled'} aria-label="Un bouclier de moins">−</button><b class="num">${n}</b><button class="icon-btn" type="button" data-act="camp-al" data-i="${j}" data-d="1" ${n < room && left >= cost ? '' : 'disabled'} aria-label="Un bouclier de plus">+</button></span></li>`;
    })
    .join('');
  core.openModal(
    `<h2 class="sheet-title">Encaisser ${core.fmt(pts)}</h2>
    <p class="sheet-text">Parez (un bouclier coûte ${cost} et bloque 1 ♥)${c.solo ? '' : ' ou relevez un allié'} ; le reste frappe.</p>
    <ul class="al-list">${rows}</ul>
    <div class="al-sum"><span>Frappe</span><b class="num">${core.fmt(pv.dmg)}</b>${pv.notes.length ? `<small>${pv.notes.map(core.esc).join(' · ')}</small>` : ''}</div>
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="camp-bank-go">${pv.dmg ? `Frapper : ${core.fmt(pv.dmg)} dégâts` : 'Valider'}</button>
      <button class="btn btn-ghost btn-block" type="button" data-act="close">Continuer le tour</button>
    </div>`,
    'confirm camp-bank camp-sheet'
  );
}

/** Cri de guerre : qui l'a dit en premier ? Tout le monde y gagne ; personne n'est puni. */
export function openCry(core, rule) {
  const g = core.getGame();
  if (!g || !C.inFight(g)) return;
  if (!rule) {
    return core.openModal(
      `<h2 class="sheet-title">Cri de guerre</h2>
      <p class="sheet-text">Quelle règle orale a été criée ?</p>
      <div class="sheet-actions">
        <button class="btn btn-primary btn-block" type="button" data-act="camp-cry-rule" data-r="tdb">Trou de bite<small>2, 2, 4, 4, 6, 6 au premier lancer</small></button>
        <button class="btn btn-primary btn-block" type="button" data-act="camp-cry-rule" data-r="fion">Fion<small>une paire sur les 3 derniers dés</small></button>
        <button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button>
      </div>`,
      'confirm tdb camp-sheet'
    );
  }
  const me = core.mySeat();
  const roller = g.current;
  if (me != null && g.virtual) return core.act(C.cry, rule, me);
  if (rule === 'fion' && !g.virtual) return openCryFace(core, null);
  const name = rule === 'tdb' ? 'Trou de bite !' : 'Fion !';
  core.openModal(
    `<h2 class="sheet-title">${name}</h2>
    <p class="sheet-text">Cri de guerre : ${rule === 'tdb' ? `${core.esc(g.players[roller].name)} rejoue` : 'brelan et main chaude'}, et l’ennemi prend 250. Un équipier qui le crie en premier gagne un bouclier. Qui l’a dit ?</p>
    <div class="sheet-actions">${g.players
      .filter((_, i) => !g.campaign.heroes[i].down || i === roller)
      .map((p) => {
        const i = g.players.indexOf(p);
        return `<button class="btn ${i === roller ? 'btn-primary' : 'btn-secondary'} btn-block" type="button" data-act="camp-cry" data-rule="${rule}" data-i="${i}">${core.esc(p.name)}<small>${i === roller ? 'le lanceur' : '+1 bouclier'}</small></button>`;
      })
      .join('')}<button class="btn btn-ghost btn-block" type="button" data-act="close">Personne</button></div>`,
    'confirm tdb camp-sheet'
  );
}

function openCryFace(core, by) {
  const g = core.getGame();
  core.openModal(
    `<h2 class="sheet-title">Fion !</h2>
    <p class="sheet-text">${by == null ? 'Qui l’a crié, et quelle est la paire ?' : 'Quelle est la paire ?'}</p>
    ${by == null ? `<div class="cluster cry-who">${g.players.map((p, i) => `<button class="chip${i === g.current ? ' on' : ''}" type="button" data-act="camp-cry-by" data-i="${i}">${core.esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="fion-faces">${[1, 2, 3, 4, 5, 6].map((v) => `<button class="fion-face" type="button" data-act="camp-cry-face" data-v="${v}" aria-label="Paire de ${v}">${dieHtml(v, { size: '44px' })}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button></div>`,
    'confirm tdb camp-sheet'
  );
  cryBy = by ?? g.current;
}
let cryBy = null;

function openHero(core, i) {
  const g = core.getGame();
  const c = g.campaign;
  const h = c.heroes[i];
  const K = D.CLASSES[h.cls];
  const canPotion = c.potions > 0 && !h.down && h.hearts < C.maxHearts(c, h);
  core.openModal(
    `<div class="hero-sheet"><span class="hs-ico">${classArt(h.cls)}</span><div><h2 class="sheet-title">${core.esc(g.players[i].name)}</h2><p class="sheet-text">${K.name} · niveau ${h.level}${h.gen > 1 ? ` · génération ${h.gen}` : ''}</p></div></div>
    ${heartsHtml(c, h)}
    ${xpBar(h)}
    <p class="hint">${core.esc(K.passive)}</p>
    ${h.talents.length ? `<ul class="hs-talents">${h.talents.map((t) => `<li><b>${D.TALENTS[t].name}</b> ${core.esc(D.TALENTS[t].desc)}</li>`).join('')}</ul>` : ''}
    ${h.scars ? `<p class="hint">Cicatrices : ${h.scars} (−${h.scars} ♥ max). À ${D.SCARS_TO_DIE}, le héros meurt.</p>` : ''}
    <div class="sheet-actions">
      ${C.inFight(g) ? `<button class="btn btn-primary btn-block" type="button" data-act="camp-potion" data-i="${i}" ${canPotion ? '' : 'disabled'}>Boire une potion<small>${c.potions} en réserve · +${D.POTION_HEAL} ♥</small></button>` : ''}
      <button class="btn btn-ghost btn-block" type="button" data-act="close">Fermer</button>
    </div>`,
    'camp-hero-sheet camp-sheet'
  );
}

function openFoe(core) {
  const g = core.getGame();
  const f = g.campaign.fight;
  const e = D.ENEMIES[f.enemy];
  const deck = (list) => list.map((it) => `<li><b>${core.esc(it.name)}</b> ${core.esc(intentText({ ...g, campaign: { ...g.campaign, fight: { ...f, enrage: 0 } } }, { ...it, targets: [] }))}</li>`).join('');
  core.openModal(
    `<div class="foe-sheet">${enemyArt(f.enemy)}<div><h2 class="sheet-title">${core.esc(e.name)}</h2><p class="sheet-text">${core.esc(e.title)}</p></div></div>
    ${e.rules.length ? `<p class="hint">${e.rules.map((r) => (r.type === 'armor' ? `Armure ${r.n} : chaque encaissement lui fait ${r.n} de moins.` : r.type === 'min' ? `Seuil ${r.n} : un encaissement plus petit ne le blesse pas.` : `Régénération : +${r.n} PV par manche.`)).join(' ')}</p>` : ''}
    <h3 class="camp-sub">Ses coups</h3><ul class="foe-deck">${deck(e.intents)}</ul>
    ${e.phase2 ? `<h3 class="camp-sub">Sous la moitié de ses PV</h3><ul class="foe-deck">${deck(e.phase2.intents)}</ul>` : ''}
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Fermer</button></div>`,
    'camp-foe-sheet camp-sheet'
  );
}

function openJournal(core) {
  const g = core.getGame();
  const c = g.campaign;
  const acts = [];
  for (const e of c.chronicle) {
    if (!acts.length || acts.at(-1).a !== e.a) acts.push({ a: e.a, items: [] });
    acts.at(-1).items.push(e);
  }
  core.openModal(
    `<h2 class="sheet-title">Chronique</h2>
    <p class="sheet-text">${core.esc(c.name)}</p>
    <div class="chronicle-book">${acts.map((x) => `<h3 class="camp-sub">Acte ${ROMAN[x.a]}</h3><ol class="chronicle">${x.items.map((e) => `<li>${core.esc(e.text)}</li>`).join('')}</ol>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Fermer</button></div>`,
    'camp-journal-sheet camp-sheet'
  );
}

/* ------------------------------------------------------------------ */
/* Explication de la campagne (une fois par campagne et par appareil)  */
/* ------------------------------------------------------------------ */

export function introHtml() {
  return `<h2 class="sheet-title">La Compagnie des Dés</h2>
  <div class="advi">
    <p class="advi-lead">Une campagne <b>en coopération</b>, sur plusieurs soirées : vos héros, leur or, leurs cicatrices et vos victoires sont gardés.</p>
    <h3>Le combat</h3>
    <ul>
      <li>On joue au Farkle comme d’habitude. <b>Chaque point encaissé blesse l’ennemi.</b></li>
      <li>En encaissant, vous pouvez <b>parer</b> : un bouclier (300 points) bloque un cœur, pour vous ou un allié. Ou <b>relever</b> un allié à terre (500).</li>
      <li>L’ennemi <b>annonce son coup</b> (en haut) et frappe à la fin de la manche. Préparez-vous ! Plus la compagnie est nombreuse, plus il frappe de héros, et ses coups durcissent d’acte en acte.</li>
      <li>« Rien ne marque » : il contre-attaque, <b>−1 ♥</b>.</li>
      <li>À 0 ♥, un héros est à terre et passe ses tours. Tous à terre : retraite, une cicatrice chacun.</li>
      <li><b>Seul</b> : chaque tour est une manche. Votre héros a ${D.SOLO_HEARTS} ♥ de plus et, une fois par combat, il tient debout à 1 ♥ (<b>dernier souffle</b>).</li>
    </ul>
    <h3>Les cris de guerre</h3>
    <ul>
      <li>Trou de bite et Fion profitent toujours au lanceur, et l’ennemi prend 250.</li>
      <li>Un équipier qui crie le premier gagne un bouclier.</li>
      <li>Dés de l’app : si personne ne crie avant de toucher aux dés, l’ennemi le crie et frappe le lanceur.</li>
    </ul>
    <h3>Progresser</h3>
    <ul>
      <li>Chaque victoire rapporte de l’<b>expérience</b> et de l’<b>or</b>. Chaque niveau : +1 ♥ et un talent ; niveaux 3 et 5 : un dé pipé de plus.</li>
      <li>Élites et boss donnent des <b>dés pipés</b>, les boss des <b>reliques</b> pour toute l’équipe.</li>
      <li>Sur la carte, choisissez votre route : combats, taverne, rencontres, trésors.</li>
    </ul>
    <h3>Legacy</h3>
    <ul>
      <li><b>Cicatrices</b> : tomber au combat laisse une cicatrice (−1 ♥ max). À ${D.SCARS_TO_DIE}, le héros meurt ; son héritier garde ses dés pipés.</li>
      <li><b>Sceaux</b> : battre certains boss débloque des classes, des reliques, un mode héroïque, un acte secret, pour toutes vos campagnes.</li>
      <li>La <b>chronique</b> raconte votre histoire.</li>
    </ul>
  </div>
  <div class="sheet-actions"><button class="btn btn-primary btn-block" type="button" data-act="close">En route !</button></div>`;
}

const SEEN = 'dk-camp-intro';
export function maybeIntro(g, core) {
  if (!g?.campaign || core.windowOpen()) return;
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(SEEN) || '[]');
  } catch {
    /* rien */
  }
  if (list.includes(g.campaign.id)) return;
  try {
    localStorage.setItem(SEEN, JSON.stringify([g.campaign.id, ...list].slice(0, 20)));
  } catch {
    /* rien */
  }
  core.openModal(introHtml(), 'adv-intro camp-sheet');
}

/* ------------------------------------------------------------------ */
/* Écran de préparation : campagnes gardées                            */
/* ------------------------------------------------------------------ */

/** Campagnes gardées sur cet appareil (en cours ou finies). */
export const savedCount = () => CSTORE.list().filter((x) => !x.sum?.result).length;

export function setupHtml(core, setup) {
  const saved = CSTORE.list();
  const seals = CSTORE.seals();
  const list = saved
    .map((x) => {
      const s = x.sum;
      return `<li class="row camp-save" data-key="cs${x.id}">
        <span class="row-main"><b>${core.esc(s.name)}</b><small class="muted">${s.result === 'won' ? 'Légende' : `Acte ${ROMAN[s.act - 1]} · ${core.esc(s.actName)}`} · ${s.names.map(core.esc).join(', ')} · niv. ${s.levels.join('/')}</small></span>
        <button class="btn btn-primary btn-sm" type="button" data-act="camp-resume" data-id="${x.id}">${s.result === 'won' ? 'Voir' : 'Reprendre'}</button>
        <button class="icon-btn" type="button" data-act="camp-forget" data-id="${x.id}" aria-label="Oublier ${core.esc(s.name)}">${core.ico('trash')}</button>
      </li>`;
    })
    .join('');
  const sealRow = Object.entries(D.SEALS)
    .map(([id, S]) => `<li class="seal${seals.includes(id) ? ' on' : ''}" title="${core.esc(S.how)}">${sealIcon()}<span><b>${S.name}</b><small>${seals.includes(id) ? core.esc(S.unlock) : core.esc(S.how)}</small></span></li>`)
    .join('');
  return `${seals.includes('heroique') ? `<label class="row card camp-heroic"><span class="row-main"><b>Héroïque</b><small class="muted">Ennemis +40 % PV ; or et XP +50 %.</small></span><input type="checkbox" data-act="camp-heroic" ${setup.heroic ? 'checked' : ''}></label>` : ''}
    ${list ? `<h3 class="hint">Campagnes en cours</h3><ul class="list camp-saves">${list}</ul>` : ''}
    <details class="seals-box"><summary class="hint">Sceaux (${seals.length}/${Object.keys(D.SEALS).length})</summary><ul class="seals">${sealRow}</ul></details>`;
}

/* ------------------------------------------------------------------ */
/* Animations                                                          */
/* ------------------------------------------------------------------ */

let seenFx = { id: null, seq: 0 };
const animate = (el, k, o) => (el && !reduced() ? el.animate(k, o) : null);

function floatText(anchor, text, cls) {
  if (!anchor || reduced()) return;
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = `camp-float ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(el);
  el.animate(
    [
      { transform: 'translate(-50%, -50%)', opacity: 0 },
      { transform: 'translate(-50%, -100%)', opacity: 1, offset: 0.2 },
      { transform: 'translate(-50%, -180%)', opacity: 0 },
    ],
    { duration: 1000, easing: 'cubic-bezier(.16,1,.3,1)' }
  ).finished.then(() => el.remove(), () => el.remove());
}

function shake(el, power = 8) {
  animate(
    el,
    [{ transform: 'none' }, { transform: `translateX(${-power / 2}px)` }, { transform: `translateX(${power / 2}px)` }, { transform: 'none' }],
    { duration: 240, easing: 'ease-out' }
  );
}

function flash(el, color) {
  animate(el, [{ boxShadow: `0 0 0 0 ${color}`, filter: 'brightness(1.6)' }, { boxShadow: `0 0 24px 6px ${color}`, filter: 'brightness(1)', offset: 0.3 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 650 });
}

/** Barre de vie : la part perdue reste un instant (traînée claire), puis rejoint. */
function drainBar(foe, fromPct) {
  const ghost = foe?.querySelector('.foe-ghost');
  if (!ghost) return;
  animate(ghost, [{ width: `${fromPct}%` }, { width: `${fromPct}%`, offset: 0.35 }, { width: 'var(--hp)' }], { duration: 900, easing: 'ease-in' });
}

let prevHp = null;
/** Après chaque rendu de l'écran de combat : rejoue les nouveaux évènements (dégâts, coups, boucliers…). */
/** Cœurs et boucliers gagnés depuis le dernier rendu (talent, relique, soin, parade) : ils apparaissent un à un. */
const vit = new Map();
function pulseGains(g) {
  const c = g?.campaign;
  if (!c) return;
  c.heroes.forEach((h, i) => {
    const k = `${c.id}|${i}`;
    const was = vit.get(k);
    vit.set(k, { hearts: h.down ? 0 : h.hearts, shields: h.shields, cls: h.cls });
    if (!was || was.cls !== h.cls || reduced()) return;
    const box = document.querySelector(`#app .fh[data-hero="${i}"], #app .hero-line[data-key="hl${i}"]`)?.querySelector('.hearts');
    if (!box) return;
    const grow = (els, from) => els.slice(from).forEach((el, n) =>
      el.animate([{ scale: 0.2, opacity: 0, color: 'var(--accent)' }, { scale: 1.35, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 420, delay: 120 + n * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
    if (h.hearts > was.hearts && !h.down) grow([...box.querySelectorAll('.ht.on')], was.hearts);
    if (h.shields > was.shields) grow([...box.querySelectorAll('.sh')], was.shields);
  });
}

export function afterFight(g, core) {
  pulseGains(g);
  const f = g?.campaign?.fight;
  if (!f) {
    prevHp = null;
    return;
  }
  const key = `${g.campaign.id}|${f.enemy}|${g.campaign.path.length}`;
  if (seenFx.id !== key) {
    seenFx = { id: key, seq: f.seq };
    prevHp = f.hp;
    // entrée en combat : l'ennemi surgit
    const art = document.querySelector('#app .foe-art');
    animate(art, [{ transform: 'scale(.4) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    animate(document.querySelector('#app .intent'), [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 400, fill: 'backwards' });
    return;
  }
  const fresh = f.fx.filter((e) => e.id > seenFx.seq);
  if (!fresh.length) {
    prevHp = f.hp;
    return;
  }
  seenFx.seq = f.seq;
  const foe = document.querySelector('#app .foe');
  const art = foe?.querySelector('.foe-art');
  const startPct = prevHp != null ? (prevHp / f.maxHp) * 100 : null;
  let t = 0;
  const hero = (i) => document.querySelector(`#app .fh[data-hero="${i}"]`);
  const say = (text, opts) => core.toast(text, opts);
  for (const e of fresh) {
    const at = t;
    const run = (fn) => setTimeout(fn, at);
    switch (e.k) {
      case 'dmg':
        run(() => {
          if (e.n > 0) {
            floatText(art, `−${core.fmt(e.n)}`, e.why === 'poison' ? 'poison' : e.n >= 800 ? 'big' : 'dmg');
            shake(art, Math.min(14, 4 + e.n / 120));
            flash(art, 'rgba(255,80,40,.7)');
            if (startPct != null) drainBar(foe, startPct);
          } else if (e.absorbed) floatText(art, 'les sbires encaissent', 'muted');
          else if (e.blocked) floatText(art, 'aucun effet', 'muted');
          if (e.absorbed && e.n > 0) floatText(foe?.querySelector('.foe-bar'), `garde −${e.absorbed}`, 'muted');
        });
        t += 220;
        break;
      case 'hurt':
        run(() => {
          const el = hero(e.to);
          if (e.n > 0) {
            shake(el, 6);
            flash(el, 'rgba(220,40,40,.8)');
            floatText(el, `−${e.n} ♥`, 'hurt');
            document.documentElement.animate?.([{ filter: 'none' }, { filter: 'sepia(.6) hue-rotate(-30deg) saturate(2)' }, { filter: 'none' }], { duration: 420 });
            core.vibrate?.([30, 40, 80]);
          }
          if (e.blocked) floatText(el, `bloqué ×${e.blocked}`, 'shield');
        });
        t += 420;
        break;
      case 'shield':
        run(() => {
          const el = hero(e.to);
          flash(el, 'rgba(120,170,255,.8)');
          floatText(el, `+${e.n} ⛨${e.heal ? ` +${e.heal} ♥` : ''}`, 'shield');
        });
        t += 200;
        break;
      case 'revive':
        run(() => {
          const el = hero(e.to);
          flash(el, 'rgba(255,220,120,.9)');
          floatText(el, 'debout !', 'gold');
        });
        t += 300;
        break;
      case 'heal':
        run(() => floatText(art, `+${core.fmt(e.n)}`, 'heal'));
        t += 200;
        break;
      case 'guard':
        run(() => floatText(foe?.querySelector('.foe-bar'), `garde ${core.fmt(e.n)}`, 'muted'));
        break;
      case 'break':
        run(() => {
          document.querySelectorAll('#app .fh').forEach((el) => flash(el, 'rgba(160,200,255,.8)'));
          say('Boucliers brisés !', { tone: 'bad' });
        });
        t += 300;
        break;
      case 'enrage':
        run(() => {
          flash(art, 'rgba(255,0,0,.9)');
          say(`${D.ENEMIES[f.enemy].name} enrage`, { tone: 'bad', sub: `Ses coups font +${e.n} ♥` });
        });
        t += 300;
        break;
      case 'gold':
        run(() => say(`${-e.n} pièces volées`, { tone: 'bad' }));
        break;
      case 'foiled':
        run(() => say(`${e.name} déjoué`, { tone: 'good', sub: 'quelqu’un a encaissé 500' }));
        break;
      case 'down':
        run(() => {
          const el = hero(e.to);
          animate(el, [{ transform: 'none' }, { transform: 'rotate(-4deg) translateY(4px)', filter: 'grayscale(1)' }], { duration: 500, fill: 'none' });
          say(`${g.players[e.to].name} est à terre`, { tone: 'bad', sub: 'Relevez-le en encaissant (relever).' });
        });
        t += 400;
        break;
      case 'dodge':
        run(() => floatText(hero(e.to), 'esquive !', 'shield'));
        break;
      case 'saved':
        run(() => floatText(hero(e.to), e.why, 'gold'));
        break;
      case 'potion':
        run(() => floatText(hero(e.to), `+${e.n} ♥`, 'heal'));
        break;
      case 'phase':
        run(() => {
          animate(art, [{ filter: 'none', transform: 'none' }, { filter: 'brightness(2) saturate(2) hue-rotate(-20deg)', transform: 'scale(1.18)' }, { filter: 'none', transform: 'none' }], { duration: 1100 });
          shake(foe, 10);
          say('Fureur !', { tone: 'bad', sub: e.line, ms: 3200, now: true });
        });
        t += 600;
        break;
      case 'intent':
        run(() => animate(document.querySelector('#app .intent'), [{ transform: 'scale(1.06)', filter: 'brightness(1.6)' }, { transform: 'none', filter: 'none' }], { duration: 600 }));
        break;
      case 'cry':
        run(() => {
          floatText(art, '−250', 'big');
          shake(art, 10);
          say(e.rule === 'tdb' ? 'Trou de bite !' : 'Fion !', { tone: 'accent', sub: `${g.players[e.by].name} l’a crié${e.helper ? ' : +1 bouclier' : ''}. ${e.rule === 'tdb' ? 'Le lanceur rejoue.' : 'Brelan, main chaude !'}`, ms: 2400, now: true });
        });
        t += 300;
        break;
      case 'missed':
        run(() => say('L’ennemi l’a crié avant vous !', { tone: 'bad', sub: `${e.rule === 'tdb' ? 'Trou de bite' : 'Fion'} oublié : ${g.players[e.to].name} −1 ♥`, ms: 2600, now: true }));
        break;
      default:
        break;
    }
  }
  prevHp = f.hp;
}

/** Écrans hors combat : entrées en cascade, barres d'XP qui se remplissent, compteurs, sceaux. */
let campShown = '';
export function after(g, core) {
  const c = g?.campaign;
  if (!c) return;
  pulseGains(g);
  const key = `${c.id}|${c.screen}|${c.act}|${c.step}|${c.actor}|${c.queue.length}`;
  if (key === campShown) return;
  campShown = key;
  maybeIntro(g, core);
  if (reduced()) return;
  const root = document.querySelector('#app .camp');
  if (!root) return;
  const stagger = (sel, base = 0, step = 70) =>
    root.querySelectorAll(sel).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: base + Math.min(i, 5) * step, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  stagger('.camp-head, .act-card > *, .scroll-card > *', 0, 30);
  stagger('.class-card, .relic-card, .talent-card, .camp-card, .shop-item, .tav-buy, .ev-choice, .hero-line, .vic-hero, .sp-medal', 60, 40);
  if (c.screen === 'map') {
    const ease = 'cubic-bezier(.16,1,.3,1)';
    root.querySelectorAll('.map-node').forEach((el, i) => el.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(i, 12) * 25, easing: ease, fill: 'backwards' }));
    // chemin parcouru : il se trace jusqu'à l'étape du jour, puis le fanion s'y plante
    root.querySelectorAll('.map-taken').forEach((p) => {
      const len = p.getTotalLength?.() || 0;
      if (len) p.animate([{ strokeDasharray: `${len}`, strokeDashoffset: `${len}` }, { strokeDasharray: `${len}`, strokeDashoffset: '0' }], { duration: 700, delay: 150, easing: ease, fill: 'backwards' });
    });
    root.querySelector('.map-flag')?.animate([{ opacity: 0, transform: 'translateY(-18px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 700, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
    root.querySelector('.map-node.is-now')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  if (c.screen === 'victory') {
    root.querySelector('.vic-art')?.animate([{ filter: 'none', transform: 'none' }, { filter: 'grayscale(1) brightness(.6)', transform: 'rotate(-3deg)' }], { duration: 600, delay: 200, fill: 'forwards', easing: 'cubic-bezier(.16,1,.3,1)' });
    root.querySelectorAll('.count').forEach((el) => countUp(el, Number(el.dataset.to), 900, 400));
    root.querySelectorAll('.vic-hero').forEach((row, i) => {
      const fill = row.querySelector('.xp-fill');
      if (!fill) return;
      const h = c.heroes[i];
      const bl = Number(row.dataset.beforeLvl);
      const bx = Number(row.dataset.beforeXp);
      const from = bl >= D.MAX_LEVEL ? 100 : Math.round(((bx - D.LEVELS[bl]) / (D.LEVELS[bl + 1] - D.LEVELS[bl])) * 100);
      const levelled = h.level > bl;
      const frames = levelled ? [{ width: `${from}%` }, { width: '100%', offset: 0.5 }, { width: '0%', offset: 0.51 }, { width: 'var(--xp)' }] : [{ width: `${from}%` }, { width: 'var(--xp)' }];
      fill.animate(frames, { duration: levelled ? 1600 : 1000, delay: 500 + i * 250, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'backwards' });
      if (levelled) row.querySelector('.lvl-up')?.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 1300 + i * 250, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
    root.querySelectorAll('.seal-break').forEach((el, i) => el.animate([{ transform: 'scale(1.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 1400 + i * 120, fill: 'backwards', easing: 'cubic-bezier(.16,1,.3,1)' }));
  }
  if (c.screen === 'talent') root.querySelector('.lvl-burst')?.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  if (c.screen === 'act') root.querySelector('.act-boss svg')?.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'none' }], { duration: 600, delay: 100, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
  if (c.screen === 'event' && c.node?.result?.roll) {
    const d = root.querySelector('.ev-die .die');
    d?.animate([{ transform: 'rotate(-360deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

function countUp(el, to, ms, delay) {
  const t0 = performance.now() + delay;
  const tick = (now) => {
    const k = Math.min(1, Math.max(0, (now - t0) / ms));
    el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`;
    if (k < 1) requestAnimationFrame(tick);
  };
  el.textContent = '+0';
  requestAnimationFrame(tick);
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/** Actions réservées au héros qui choisit (table partagée). */
export const SEATED = ['camp-talent', 'camp-dice-pick', 'camp-dice-drop', 'camp-dice-place', 'camp-dice-skip', 'camp-heir'];

export const actions = {
  'camp-class': (el, core) => {
    const i = Number(el.dataset.i);
    const me = core.mySeat();
    if (me != null && me !== i) return;
    core.act(C.chooseClass, i, el.dataset.cls);
  },
  'camp-cry-rule': (el, core) => openCry(core, el.dataset.r),
  'camp-depart': (_el, core) => core.act(C.depart),
  'camp-tomap': (_el, core) => core.act(C.toMap),
  'camp-place': (el, core) => core.act(C.choosePlace, Number(el.dataset.k), Math.random),
  'camp-proceed': (_el, core) => core.act(C.proceed, Math.random),
  'camp-talent': (el, core) => core.act(C.chooseTalent, el.dataset.id, Math.random),
  'camp-dice-pick': (el, core) => core.act(C.dicePick, el.dataset.id),
  'camp-dice-drop': (el, core) => core.act(C.diceDrop, Number(el.dataset.c)),
  'camp-dice-place': (el, core) => core.act(C.dicePlace, Number(el.dataset.c), Math.random),
  'camp-dice-skip': (_el, core) => core.act(C.diceSkip, Math.random),
  'camp-relic': (el, core) => core.act(C.chooseRelic, el.dataset.id, Math.random),
  'camp-gold': (_el, core) => core.act(C.treasureGold),
  'camp-heir': (el, core) => core.act(C.heirClass, el.dataset.cls),
  'camp-rest': (_el, core) => core.act(C.tavernRest),
  'camp-potion-buy': (_el, core) => core.act(C.tavernPotion),
  'camp-scar': (el, core) => core.act(C.tavernScar, Number(el.dataset.i)),
  'camp-buy': (el, core) => core.act(C.tavernBuy, el.dataset.id, Number(el.dataset.i)),
  'camp-leave': (_el, core) => core.act(C.leave),
  'camp-event': (el, core) => {
    const g = core.getGame();
    const k = Number(el.dataset.k);
    const ch = D.EVENTS[g.campaign.node.event].choices[k];
    if (ch.roll && !g.virtual) return openEventFace(core, k);
    core.act(C.eventChoose, k, null, Math.random);
  },
  'camp-event-face': (el, core) => {
    core.closeModal();
    core.act(C.eventChoose, Number(el.dataset.k), Number(el.dataset.v), Math.random);
  },
  'camp-event-done': (_el, core) => core.act(C.eventDone, Math.random),
  'camp-journal': (_el, core) => openJournal(core),
  'camp-relic-info': (el, core) => core.toast(D.RELICS[el.dataset.id].name, { sub: D.RELICS[el.dataset.id].desc, ms: 2600, now: true }),
  'camp-hero': (el, core) => openHero(core, Number(el.dataset.i)),
  'camp-foe': (_el, core) => openFoe(core),
  'camp-potion': (el, core) => {
    core.closeModal();
    core.act(C.usePotion, Number(el.dataset.i));
  },
  'camp-al': (el, core) => {
    const i = Number(el.dataset.i);
    alloc.shields[i] = Math.max(0, (alloc.shields[i] ?? 0) + Number(el.dataset.d));
    drawBank(core);
  },
  'camp-al-revive': (el, core) => {
    const i = Number(el.dataset.i);
    alloc.revive = alloc.revive === i ? null : i;
    drawBank(core);
  },
  'camp-bank-go': (_el, core) => {
    core.closeModal();
    core.act(C.campBank, allocOf());
  },
  'camp-cry': (el, core) => {
    core.closeModal();
    core.act(C.cry, el.dataset.rule, Number(el.dataset.i));
  },
  'camp-cry-by': (el, core) => {
    cryBy = Number(el.dataset.i);
    document.querySelectorAll('#sheet .cry-who .chip').forEach((b) => b.classList.toggle('on', b === el));
  },
  'camp-cry-face': (el, core) => {
    core.closeModal();
    core.act(C.cry, 'fion', cryBy ?? core.getGame().current, Number(el.dataset.v));
  },
  'camp-resume': (el, core) => core.resumeCampaign(el.dataset.id),
  'camp-forget': (el, core) => {
    if (el.dataset.sure !== '1') {
      el.dataset.sure = '1';
      el.classList.add('is-armed');
      core.toast('Toucher encore pour oublier cette campagne', { ms: 2000, now: true });
      return;
    }
    CSTORE.remove(el.dataset.id);
    core.render();
  },
};

function openEventFace(core, k) {
  core.openModal(
    `<h2 class="sheet-title">Lancez un dé</h2>
    <p class="sheet-text">Un de vos vrais dés : quelle face ?</p>
    <div class="fion-faces">${[1, 2, 3, 4, 5, 6].map((v) => `<button class="fion-face" type="button" data-act="camp-event-face" data-k="${k}" data-v="${v}" aria-label="Face ${v}">${dieHtml(v, { size: '44px' })}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button></div>`,
    'confirm tdb camp-sheet'
  );
}
