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
import { morph } from './morph.js';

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
      <div class="foe-bar" style="--hp:${pct}%;--hpk:${(pct / 100).toFixed(4)};--guard:${gpct}%"><i class="fb-cap"></i><i class="fb-cap is-r"></i><span class="foe-ghost"></span><span class="foe-fill"></span>${f.guard ? '<span class="foe-guard"></span>' : ''}<span class="foe-hp num">${core.fmt(f.hp)}${f.guard ? ` <small>+${core.fmt(f.guard)} garde</small>` : ''}</span></div>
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

/** Campagnes en cours gardées (sur cet appareil ou récupérées des profils). */
export const savedCount = () => CSTORE.list().filter((x) => !x.sum?.result).length;

export function setupHtml(core, setup) {
  const saved = CSTORE.list();
  const seals = core.campSeals(core.setupNamed()); // appareil + profils des joueurs choisis
  const row = (x) => {
    const s = x.sum;
    const won = s.result === 'won';
    return `<li class="row camp-save${won ? ' is-won' : ''}" data-key="cs${x.id}">
        ${won ? `<span class="camp-save-mark" aria-hidden="true">${core.ico('crown')}</span>` : ''}
        <span class="row-main"><b>${core.esc(s.name)}</b><small class="muted">${won ? `Terminée · ${s.acts} actes` : `Acte ${ROMAN[s.act - 1]} · ${core.esc(s.actName)}`} · ${s.names.map(core.esc).join(', ')} · niv. ${s.levels.join('/')}</small></span>
        <button class="btn ${won ? 'btn-secondary' : 'btn-primary'} btn-sm" type="button" data-act="camp-resume" data-id="${x.id}">${won ? 'Revoir' : 'Reprendre'}</button>
        <button class="icon-btn" type="button" data-act="camp-forget" data-id="${x.id}" aria-label="Oublier ${core.esc(s.name)}">${core.ico('trash')}</button>
      </li>`;
  };
  const list = saved.filter((x) => x.sum?.result !== 'won').map(row).join('');
  const legends = saved.filter((x) => x.sum?.result === 'won').map(row).join('');
  const sealRow = Object.entries(D.SEALS)
    .map(([id, S]) => `<li class="seal${seals.includes(id) ? ' on' : ''}" title="${core.esc(S.how)}">${sealIcon()}<span><b>${S.name}</b><small>${seals.includes(id) ? core.esc(S.unlock) : core.esc(S.how)}</small></span></li>`)
    .join('');
  return `${seals.includes('heroique') ? `<label class="row card camp-heroic"><span class="row-main"><b>Héroïque</b><small class="muted">Ennemis +40 % PV ; or et XP +50 %.</small></span><input type="checkbox" data-act="camp-heroic" ${setup.heroic ? 'checked' : ''}></label>` : ''}
    ${list ? `<h3 class="hint">Campagnes en cours</h3><ul class="list camp-saves">${list}</ul>` : ''}
    ${legends ? `<h3 class="hint">Campagnes terminées</h3><ul class="list camp-saves camp-legends">${legends}</ul>` : ''}
    <details class="seals-box"><summary class="hint">Sceaux (${seals.length}/${Object.keys(D.SEALS).length})</summary><ul class="seals">${sealRow}</ul></details>`;
}

/* ------------------------------------------------------------------ */
/* Animations du combat : une séquence lisible, coup après coup         */
/* ------------------------------------------------------------------ */
//
// Le moteur note chaque évènement du combat dans fight.fx (dégâts, coups, boucliers…). Après chaque rendu,
// afterFight rejoue les nouveaux en temps (« temps forts » joués l'un après l'autre, chacun attendu) :
//   1. le coup des joueurs : la carte du héros s'élance vers l'ennemi, entaille, recul, gros chiffre, PV qui fondent ;
//   2. le tour de l'ennemi (fin de manche) : « Tour de l'ennemi », l'intention s'exécute, l'ennemi fond sur ses
//      cibles, une à une : boucliers qui sautent d'abord, puis cœurs qui se brisent, « À terre » ;
//   3. la nouvelle intention arrive (glisse en place, brève surbrillance).
// La cause précède l'effet : l'écran garde l'état d'AVANT (cœurs, boucliers, PV, intention : la « vue ») et le
// fait descendre pas à pas. La vue est réappliquée après chaque rendu (morph remet l'état final), sur des nœuds
// recherchés à chaque fois. Un nouveau coup pendant la séquence : ce qui reste se joue en accéléré.
// Mouvement : transform et opacity seulement (Web Animations), rien de plein écran. Mouvement réduit : l'état
// final tout de suite, les annonces seules.

const animate = (el, k, o) => (el && !reduced() ? el.animate(k, o) : null);
// un combat perdu puis repris au même lieu compte pour un nouveau combat (retraites)
const fightKey = (g) => `${g.campaign.id}|${g.campaign.fight.enemy}|${g.campaign.path.length}|${g.campaign.stats?.retreats ?? 0}`;
const $hero = (i) => document.querySelector(`#app .fh[data-hero="${i}"]`);
const $art = () => document.querySelector('#app .foe-art');
const $bar = () => document.querySelector('#app .foe-bar');
const $intent = () => document.querySelector('#app .intent');
const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const IMPACT = 'cubic-bezier(.3,1.45,.5,1)'; // impact : petit dépassement, sans rebond
const OUT = 'cubic-bezier(.16,1,.3,1)';

/** Vecteur de longueur `d` qui va du centre de `a` vers celui de `b`. */
function towards(a, b, d) {
  if (!a || !b) return { x: 0, y: -d };
  const p = center(a.getBoundingClientRect());
  const q = center(b.getBoundingClientRect());
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return { x: Math.round(((q.x - p.x) / len) * d), y: Math.round(((q.y - p.y) / len) * d) };
}

/** Élément d'effet posé sur <body> (position fixe sur `rect`), retiré à la fin de son animation. */
function fxEl(cls, rect, html, frames, opts) {
  if (!rect || reduced()) return null;
  const el = document.createElement('span');
  el.className = `camp-fx ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  el.style.cssText = `left:${rect.left}px;top:${rect.top}px${rect.width != null ? `;width:${rect.width}px;height:${rect.height}px` : ''}`;
  document.body.appendChild(el);
  if (!frames) return el;
  const a = el.animate(frames, { fill: 'forwards', ...opts });
  const done = () => el.remove();
  a.finished.then(done, done);
  setTimeout(done, (opts.duration ?? 0) + (opts.delay ?? 0) + 400); // page cachée : l'horloge des animations peut s'arrêter
  return el;
}

/** Texte qui s'élève d'un élément (dégâts, soins, « esquive ! »…). */
function floatText(anchor, text, cls, { dy = 0, ms = 950 } = {}) {
  if (!anchor || reduced()) return;
  const r = anchor.getBoundingClientRect();
  const el = fxEl(`camp-float ${cls}`, { left: r.left + r.width / 2, top: r.top + r.height / 2 + dy }, '');
  if (!el) return;
  el.textContent = text;
  const a = el.animate(
    [
      { transform: 'translate(-50%, -30%) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%, -100%) scale(1.08)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%, -110%) scale(1)', opacity: 1, offset: 0.55 },
      { transform: 'translate(-50%, -190%)', opacity: 0 },
    ],
    { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
  );
  const done = () => el.remove();
  a.finished.then(done, done);
  setTimeout(done, ms + 400);
}

const STAR = '<svg viewBox="0 0 100 100"><path d="M50 4 59 34 90 20 70 46 96 58 64 62 70 96 50 72 30 96 36 62 4 58 30 46 10 20 41 34Z"/></svg>';
const SLASH = '<svg viewBox="0 0 100 100"><path d="M6 92Q48 50 96 6Q60 54 16 96Z"/></svg>';

/** Étoile d'impact sur un élément (ennemi frappé, héros touché). */
function burst(el, T, scale = 0.8) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const s = Math.min(r.width, r.height) * scale;
  const rect = { left: r.left + r.width / 2 - s / 2, top: r.top + r.height / 2 - s / 2, width: s, height: s };
  fxEl('camp-burst', rect, STAR, [
    { transform: 'scale(.3) rotate(-20deg)', opacity: 1 },
    { transform: 'scale(1.05) rotate(0deg)', opacity: 0.95, offset: 0.4 },
    { transform: 'scale(1.25) rotate(8deg)', opacity: 0 },
  ], { duration: T(300), easing: 'ease-out' });
}

/** Entaille en travers de l'ennemi (deux pour un gros coup). */
function slash(art, T, big) {
  if (!art) return;
  const r = art.getBoundingClientRect();
  const kf = [
    { transform: 'scale(.15)', opacity: 0 },
    { transform: 'scale(1)', opacity: 1, offset: 0.35 },
    { transform: 'scale(1.04)', opacity: 0 },
  ];
  fxEl('camp-slash', r, SLASH, kf, { duration: T(320), easing: 'cubic-bezier(.2,.9,.3,1)' });
  if (big) fxEl('camp-slash is-cross', r, SLASH, kf, { duration: T(320), delay: T(90), easing: 'cubic-bezier(.2,.9,.3,1)' });
}

/** Un cœur ou un bouclier qui saute de la carte d'un héros (la vraie icône, elle, se vide aussitôt). */
function shard(icon, T, kind) {
  if (!icon) return;
  const r = icon.getBoundingClientRect();
  const tilt = kind === 'sh' ? -24 : 22;
  fxEl(`camp-shard is-${kind}`, r, icon.innerHTML, [
    { transform: 'none', opacity: 1 },
    { transform: `translateY(-6px) scale(1.55) rotate(${tilt / 2}deg)`, opacity: 1, offset: 0.35 },
    { transform: `translateY(-16px) scale(1.2) rotate(${tilt}deg)`, opacity: 0 },
  ], { duration: T(380), easing: 'cubic-bezier(.2,.8,.3,1)' });
}

/** Cœurs et boucliers gagnés (pulseGains, fin de séquence) : ils apparaissent un à un. */
function grow(els, from) {
  els.slice(from).forEach((el, n) =>
    el.animate([{ scale: 0.2, opacity: 0 }, { scale: 1.35, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 420, delay: 120 + n * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
}

/** Cœurs et boucliers gagnés depuis le dernier rendu (talent, relique, soin, parade) : ils apparaissent un à un. */
const vit = new Map();
function pulseGains(g, quiet = false) {
  const c = g?.campaign;
  if (!c) return;
  c.heroes.forEach((h, i) => {
    const k = `${c.id}|${i}`;
    const was = vit.get(k);
    vit.set(k, { hearts: h.down ? 0 : h.hearts, shields: h.shields, cls: h.cls });
    if (quiet || !was || was.cls !== h.cls || reduced()) return;
    const box = document.querySelector(`#app .fh[data-hero="${i}"], #app .hero-line[data-key="hl${i}"]`)?.querySelector('.hearts');
    if (!box) return;
    if (h.hearts > was.hearts && !h.down) grow([...box.querySelectorAll('.ht.on')], was.hearts);
    if (h.shields > was.shields) grow([...box.querySelectorAll('.sh')], was.shields);
  });
}

/* ---------- État affiché ---------- */

/** Ce que l'écran de combat montre d'un état : PV, garde, intention, héros. */
function snapOf(g) {
  const f = g.campaign.fight;
  return {
    key: fightKey(g),
    seq: f.seq ?? 0,
    fight: { hp: f.hp, guard: f.guard, intent: f.intent, enrage: f.enrage, stance: f.stance },
    heroes: g.campaign.heroes.map((h) => ({ hearts: h.hearts, shields: h.shields, down: h.down })),
  };
}
const viewOf = (snap) => ({ fight: { ...snap.fight }, heroes: snap.heroes.map((h) => ({ ...h })), acting: false });

let last = null; // dernier état rendu (fin de tout ce qui a été reçu)
let run = null; // séquence en cours : { key, core, view, queue: [lots], held: [animations] }
let ownToast = 0; // fin du dernier toast de la séquence

/** Met l'écran à l'image de la vue (état intermédiaire) : barre de vie, intention, cartes des héros. */
function paint() {
  const r = run;
  const core = r?.core;
  const g = core?.getGame();
  const f = g?.campaign?.fight;
  if (!r?.view || !f || fightKey(g) !== r.key) return;
  const c = g.campaign;
  const v = r.view;
  const gv = { ...g, campaign: { ...c, fight: { ...f, ...v.fight }, heroes: c.heroes.map((h, i) => ({ ...h, ...v.heroes[i] })) } };
  const t = document.createElement('template');
  t.innerHTML = fightTop(gv, core);
  const main = document.querySelector('#app .foe-main');
  const tMain = t.content.querySelector('.foe-main');
  if (main && tMain) morph(main, tMain);
  g.players.forEach((_, i) => {
    const a = $hero(i);
    const b = t.content.querySelector(`.fh[data-hero="${i}"]`);
    if (a && b) morph(a, b);
  });
  const it = $intent();
  if (it && v.acting) {
    it.classList.add('is-acting');
    const when = it.querySelector('.int-when');
    if (when) when.textContent = 'maintenant';
  }
}

/** Fin de la séquence : écran rendu à l'état final. Abandon (clean) : effets en cours retirés aussi ; sinon les
 *  derniers (chiffres qui s'élèvent, liseré de l'intention) finissent seuls. */
function stop({ clean = true } = {}) {
  const r = run;
  run = null;
  if (!r) return;
  r.held.forEach((a) => a.cancel());
  r.cue?.remove();
  if (clean) document.querySelectorAll('.camp-fx').forEach((el) => el.remove());
  const g = r.core.getGame();
  if (!g?.campaign?.fight || fightKey(g) !== r.key) return;
  // le rendu final, tel que l'écran le ferait
  const t = document.createElement('template');
  t.innerHTML = fightTop(g, r.core);
  const main = document.querySelector('#app .foe-main');
  const tMain = t.content.querySelector('.foe-main');
  if (main && tMain) morph(main, tMain);
  g.players.forEach((_, i) => {
    const a = $hero(i);
    const b = t.content.querySelector(`.fh[data-hero="${i}"]`);
    if (a && b) morph(a, b);
  });
}

/* ---------- Annonces ---------- */

const foeName = (g) => D.ENEMIES[g.campaign.fight?.enemy]?.name ?? 'L’ennemi';
const pname = (g, i) => g.players[i]?.name ?? '';

/** Ce qu'un coup de l'ennemi a fait à un héros, en quelques mots. */
function unitLine(g, u) {
  const who = pname(g, u.to);
  if (u.dodge) return `${who} esquive`;
  if (u.saved && !u.hurt) return `${u.saved.why} : ${who} est épargné`;
  const h = u.hurt;
  if (!h) return who;
  const parts = [];
  if (h.blocked) parts.push(`${h.blocked} bouclier${h.blocked > 1 ? 's' : ''} brisé${h.blocked > 1 ? 's' : ''}`);
  if (h.n) parts.push(`−${h.n} ♥`);
  return `${who} : ${parts.join(', ') || 'rien'}`;
}

/** Lignes importantes d'un temps fort : [texte, options] ou null. */
function lineOf(g, b) {
  switch (b.t) {
    case 'counter':
      return [`${foeName(g)} contre-attaque`, { tone: 'bad', sub: unitLine(g, b.units[0]), ms: 1900 }];
    case 'missed':
      return ['L’ennemi l’a crié avant vous !', { tone: 'bad', sub: `${b.e.rule === 'tdb' ? 'Trou de bite' : 'Fion'} oublié${b.units[0] ? ` · ${unitLine(g, b.units[0])}` : ''}`, ms: 2400 }];
    case 'cry':
      return [b.e.rule === 'tdb' ? 'Trou de bite !' : 'Fion !', { tone: 'accent', sub: `${pname(g, b.e.by)} l’a crié${b.e.helper ? ' : +1 bouclier' : ''}. ${b.e.rule === 'tdb' ? 'Le lanceur rejoue.' : 'Brelan, main chaude !'}`, ms: 2400 }];
    case 'phase':
      return ['Fureur !', { tone: 'bad', sub: b.e.line, ms: 3000 }];
    case 'break':
      return ['Boucliers brisés !', { tone: 'bad', ms: 1800 }];
    case 'enrage':
      return [`${foeName(g)} enrage`, { tone: 'bad', sub: `Ses coups font +${b.e.n} ♥`, ms: 2000 }];
    case 'gold':
      return b.e.k === 'foiled' ? [`${b.e.name} déjoué`, { tone: 'good', sub: 'quelqu’un a encaissé 500', ms: 1800 }] : [`${-b.e.n} pièces volées`, { tone: 'bad', ms: 1800 }];
    default:
      return null;
  }
}
const downLine = (g, i) => [`${pname(g, i)} est à terre`, { tone: 'bad', sub: g.campaign.solo ? 'Encore un coup et le combat est perdu.' : 'Relevez-le en encaissant (relever).', ms: 2200 }];

/* ---------- Temps forts ---------- */

/**
 * Évènements -> temps forts, dans l'ordre du moteur. Le tour de l'ennemi commence au premier évènement de fin de
 * manche (poison, coup de l'intention, soin, bris, rage, vol) et s'encadre d'un signal ; la nouvelle intention clôt.
 */
function beatsOf(evs, g) {
  const out = [];
  const ended = evs.some((e) => e.k === 'intent');
  let enemy = false;
  let cue = false;
  let cueDone = false;
  const startEnemy = () => {
    if (!cue) out.push({ t: 'cue' });
    cue = true;
    enemy = true;
  };
  const endEnemy = () => {
    if (cue && !cueDone) out.push({ t: 'cueEnd' });
    cueDone = cue;
  };
  for (let k = 0; k < evs.length; ) {
    const e = evs[k];
    if (['hurt', 'dodge', 'saved', 'down'].includes(e.k)) {
      // un coup reçu : esquive, sursaut, boucliers et cœurs, riposte, à terre
      const u = { to: e.to };
      let j = k;
      if (evs[j].k === 'saved' && evs[j].why === 'Dernier souffle') u.saved = evs[j++];
      if (evs[j]?.k === 'dodge' && evs[j].to === u.to) u.dodge = evs[j++];
      else if (evs[j]?.k === 'saved' && evs[j].to === u.to && !u.saved) u.saved = evs[j++];
      else if (evs[j]?.k === 'hurt' && evs[j].to === u.to) {
        u.hurt = evs[j++];
        if (evs[j]?.k === 'dmg' && evs[j].why === 'riposte') {
          u.riposte = evs[j++];
          if (evs[j]?.k === 'phase') u.phase = evs[j++];
        }
      }
      if (evs[j]?.k === 'down' && evs[j].to === u.to) {
        u.down = true;
        j++;
      }
      if (j === k) j++; // garde-fou
      const prev = out.at(-1);
      let from = u.hurt?.from;
      if (!from) {
        if (u.saved && u.saved.why !== 'Dernier souffle') from = 'counter'; // Prière, Fer à cheval
        else if (enemy) from = 'intent';
        else if (prev?.t === 'missed' && !prev.units.length) from = 'missed';
        else if (k === 0 && g.last?.type === 'farkle') from = 'counter';
        else from = 'intent';
      }
      if (from === 'intent') {
        startEnemy();
        if (out.at(-1)?.t !== 'assault') out.push({ t: 'assault', units: [] });
        out.at(-1).units.push(u);
      } else if (from === 'missed' && prev?.t === 'missed') prev.units.push(u);
      else out.push({ t: 'counter', units: [u] });
      k = j;
      continue;
    }
    switch (e.k) {
      case 'shield': {
        const prev = out.at(-1);
        if (prev?.t === 'parade' && prev.by === e.by) prev.items.push(e);
        else out.push({ t: 'parade', by: e.by, items: [e] });
        break;
      }
      case 'revive':
      case 'cry':
      case 'phase':
      case 'potion':
        out.push({ t: e.k, e });
        break;
      case 'missed':
        out.push({ t: 'missed', e, units: [] });
        break;
      case 'dmg':
        if (e.why === 'poison') startEnemy();
        out.push({ t: 'strike', e });
        break;
      case 'heal':
      case 'break':
      case 'enrage':
      case 'gold':
      case 'foiled':
        startEnemy();
        out.push({ t: e.k === 'foiled' ? 'gold' : e.k, e });
        break;
      case 'guard':
      case 'intent': {
        if (ended && !cue) startEnemy(); // charge, armure… : l'intention se joue sans coup
        endEnemy();
        const prev = out.at(-1);
        const b = prev?.t === 'reveal' ? prev : (out.push({ t: 'reveal' }), out.at(-1));
        if (e.k === 'guard') b.guard = e;
        break;
      }
      default:
        break;
    }
    k++;
  }
  endEnemy();
  return out;
}

const ABORT = Symbol('abort');

/** Contexte d'un lot : durées (accélérées si un autre coup attend), attente, vue, annonces. Une attente qui finit
 *  sur une séquence abandonnée (annuler, autre combat, autre écran) lève ABORT : rien ne se joue après. */
function ctxOf(r, lot) {
  const T = (ms) => Math.round(ms * (lot.fast ? 0.3 : 1));
  return {
    r,
    core: r.core,
    lot,
    T,
    get view() {
      return r.view;
    },
    wait: (ms) =>
      new Promise((res) => setTimeout(res, T(ms))).then(() => {
        if (run !== r) throw ABORT;
        if (document.body.dataset.screen !== 'game') {
          stop();
          throw ABORT;
        }
      }),
    live: () => run === r && document.body.dataset.screen === 'game',
    say(line) {
      if (!line) return;
      const [text, opts] = line;
      // une ligne à la fois : la suivante de la séquence remplace la précédente si elle est encore affichée
      r.core.toast(text, { ...opts, now: Date.now() < ownToast });
      ownToast = Date.now() + (opts.ms ?? 1400);
    },
  };
}

/** Le héros `by` s'élance vers l'ennemi (frappe, parade). */
function lunge(card, target, T, d = 10) {
  const v = towards(card, target, d);
  animate(card, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) scale(1.04)`, offset: 0.4 }, { transform: 'none' }], { duration: T(360), easing: 'cubic-bezier(.3,0,.25,1)' });
}

/** L'ennemi est touché : entaille, étoile, recul, chiffre ; la barre fond (transition CSS). */
async function hitFoe(x, e, by) {
  const art = $art();
  const card = by != null ? $hero(by) : null;
  if (e.why === 'poison') {
    floatText(art, `−${x.core.fmt(e.n)}`, 'poison');
    animate(art, [{ transform: 'none' }, { transform: 'translateY(2px) scale(.97)' }, { transform: 'none' }], { duration: x.T(300), easing: 'ease-out' });
    x.view.fight.hp = Math.max(0, x.view.fight.hp - e.n);
    paint();
    return x.wait(420);
  }
  if (card && art) {
    lunge(card, art, x.T);
    await x.wait(150);
  }
  if (!x.live()) return;
  if (e.n > 0) {
    const big = e.n >= 800;
    slash(art, x.T, big);
    burst(art, x.T, big ? 1 : 0.8);
    const v = towards(card ?? $bar(), art, big ? 10 : 7);
    animate(art, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) rotate(${v.x >= 0 ? 4 : -4}deg) scale(.96)`, offset: 0.25 }, { transform: 'none' }], { duration: x.T(big ? 420 : 340), easing: IMPACT });
    floatText(art, `−${x.core.fmt(e.n)}`, big ? 'big' : 'dmg', { ms: big ? 1200 : 950 });
    if (e.absorbed) floatText($bar(), `garde −${x.core.fmt(e.absorbed)}`, 'muted', { dy: 14 });
  } else {
    // coup sans effet (sous le seuil) ou tout pris par les sbires : l'arme ricoche
    animate(art, [{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: x.T(260), easing: 'ease-out' });
    floatText(art, e.absorbed ? 'les sbires encaissent' : 'aucun effet', 'muted');
  }
  x.view.fight.hp = Math.max(0, x.view.fight.hp - (e.n || 0));
  x.view.fight.guard = Math.max(0, x.view.fight.guard - (e.absorbed || 0));
  paint();
  await x.wait(e.n > 0 ? 560 : 420);
}

/** Un coup de l'ennemi sur un héros : boucliers qui sautent, puis cœurs, un à un ; riposte ; à terre. */
async function hitHero(x, u, k = 1) {
  const g = x.core.getGame();
  const card = $hero(u.to);
  const hv = x.view.heroes[u.to];
  if (!card || !hv) return;
  const v = towards($art(), card, 7);
  if (u.dodge) {
    animate(card, [{ transform: 'none' }, { transform: `translateX(${v.x >= 0 ? 12 : -12}px)`, offset: 0.35 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    floatText(card, 'esquive !', 'shield');
    return x.wait(420 * k);
  }
  if (u.saved && !u.hurt) {
    animate(card, [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: x.T(360), easing: OUT });
    floatText(card, u.saved.why, 'gold');
    return x.wait(420 * k);
  }
  const h = u.hurt;
  if (!h) return;
  animate(card, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) rotate(${v.x >= 0 ? 2 : -2}deg)`, offset: 0.3 }, { transform: 'none' }], { duration: x.T(340), easing: IMPACT });
  burst(card, x.T, 0.55);
  if (h.n > 0) x.core.vibrate?.([30, 40, 80]);
  floatText(card, h.n ? `−${h.n} ♥` : `paré ×${h.blocked}`, h.n ? 'hurt' : 'shield');
  if (h.n && h.blocked) floatText(card, `paré ×${h.blocked}`, 'shield', { dy: 18 });
  await x.wait(110 * k);
  for (let s = 0; s < h.blocked && hv.shields > 0; s++) {
    if (!x.live()) return;
    shard($hero(u.to)?.querySelector(`.sh[data-k="${hv.shields - 1}"]`), x.T, 'sh');
    hv.shields--;
    paint();
    await x.wait(130 * k);
  }
  if (u.saved) floatText($hero(u.to), u.saved.why, 'gold', { dy: -22 });
  for (let s = 0; s < h.n && hv.hearts > 0; s++) {
    if (!x.live()) return;
    const idx = hv.hearts - 1;
    shard($hero(u.to)?.querySelector(`.ht[data-k="${idx}"]`), x.T, 'ht');
    hv.hearts--;
    paint();
    animate($hero(u.to)?.querySelector(`.ht[data-k="${idx}"]`), [{ transform: 'scale(.4)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: x.T(200), easing: OUT });
    await x.wait(170 * k);
  }
  if (u.riposte) {
    await hitFoe(x, { ...u.riposte }, u.to);
    if (u.phase) await BEATS.phase(x, { e: u.phase });
  }
  if (u.down && x.live()) {
    Object.assign(hv, { down: true, hearts: 0, shields: 0 });
    paint();
    const c2 = $hero(u.to);
    animate(c2, [{ transform: 'none' }, { transform: 'translateY(4px) rotate(-3deg)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(420), easing: OUT });
    animate(c2?.querySelector('.fh-down'), [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: x.T(260), easing: IMPACT });
    x.say(downLine(g, u.to));
    await x.wait(360 * k);
  }
  await x.wait(150 * k);
}

/** L'ennemi fond sur ses cibles (penché vers elles le temps des coups). */
function foeLunge(x, cards) {
  const art = $art();
  if (!art || !cards.length || reduced()) return () => {};
  const p = center(art.getBoundingClientRect());
  const q = cards.map((c) => center(c.getBoundingClientRect())).reduce((a, b) => ({ x: a.x + b.x / cards.length, y: a.y + b.y / cards.length }), { x: 0, y: 0 });
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const to = `translate(${Math.round(((q.x - p.x) / len) * 12)}px, ${Math.round(((q.y - p.y) / len) * 12)}px) scale(1.08)`;
  const a = art.animate([{ transform: 'none' }, { transform: to }], { duration: x.T(170), easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  x.r.held.push(a);
  return () => {
    const el = $art();
    animate(el, [{ transform: to }, { transform: 'none' }], { duration: x.T(260), easing: OUT });
    a.cancel();
    x.r.held = x.r.held.filter((h) => h !== a);
  };
}

const BEATS = {
  async strike(x, { e }) {
    return hitFoe(x, e, e.by);
  },
  async parade(x, { by, items }) {
    const from = $hero(by);
    for (const it of items) {
      const card = $hero(it.to);
      if (from && card && from !== card) lunge(from, card, x.T, 6);
      const hv = x.view.heroes[it.to];
      if (hv) {
        const s0 = hv.shields;
        const h0 = hv.hearts;
        hv.shields += it.n;
        hv.hearts += it.heal || 0;
        paint();
        const box = $hero(it.to)?.querySelector('.hearts');
        if (box && !reduced()) {
          grow([...box.querySelectorAll('.sh')], s0);
          if (it.heal) grow([...box.querySelectorAll('.ht.on')], h0);
        }
      }
      floatText(card, `+${it.n} ⛨${it.heal ? ` +${it.heal} ♥` : ''}`, 'shield');
      await x.wait(320);
    }
  },
  async revive(x, { e }) {
    const g = x.core.getGame();
    const hv = x.view.heroes[e.to];
    const t = g.campaign.heroes[e.to];
    const by = g.campaign.heroes[e.by];
    if (hv && t) Object.assign(hv, { down: false, shields: 0, hearts: Math.min(C.maxHearts(g.campaign, t), by?.talents.includes('miracle') ? 3 : D.REVIVE_HEARTS) });
    paint();
    const card = $hero(e.to);
    animate(card, [{ transform: 'scale(.92)' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    floatText(card, 'debout !', 'gold');
    await x.wait(420);
  },
  async potion(x, { e }) {
    const hv = x.view.heroes[e.to];
    const h0 = hv?.hearts ?? 0;
    if (hv) hv.hearts += e.n;
    paint();
    const box = $hero(e.to)?.querySelector('.hearts');
    if (box && !reduced()) grow([...box.querySelectorAll('.ht.on')], h0);
    floatText($hero(e.to), `+${e.n} ♥`, 'heal');
    await x.wait(360);
  },
  async cry(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const card = $hero(b.e.by);
    animate(card, [{ transform: 'none' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(320), easing: IMPACT });
    if (b.e.helper) {
      const hv = x.view.heroes[b.e.by];
      if (hv) {
        hv.shields++;
        paint();
        grow([...($hero(b.e.by)?.querySelectorAll('.hearts .sh') ?? [])], hv.shields - 1);
      }
      floatText(card, '+1 ⛨', 'shield');
    }
    await x.wait(260);
  },
  async phase(x, b) {
    const art = $art();
    x.say(lineOf(x.core.getGame(), { t: 'phase', e: b.e }));
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.16) rotate(-3deg)', offset: 0.35 }, { transform: 'scale(1.1) rotate(3deg)', offset: 0.6 }, { transform: 'none' }], { duration: x.T(620), easing: 'ease-in-out' });
    burst(art, x.T, 1.1);
    await x.wait(640);
  },
  async counter(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const cards = b.units.map((u) => $hero(u.to)).filter(Boolean);
    const back = foeLunge(x, cards);
    await x.wait(170);
    for (const u of b.units) await hitHero(x, u);
    back();
    await x.wait(120);
  },
  async missed(x, b) {
    return BEATS.counter(x, b);
  },
  async cue(x) {
    const art = $art();
    x.view.acting = true;
    paint();
    if (art) {
      const r = art.getBoundingClientRect();
      x.r.cue?.remove();
      const el = fxEl('camp-cue', { left: r.left + r.width / 2, top: r.bottom - 6 }, '<b>Tour de l’ennemi</b>');
      el?.animate([{ transform: 'translate(-50%, -20%) scale(.85)', opacity: 0 }, { transform: 'translate(-50%, -50%)', opacity: 1 }], { duration: x.T(200), easing: OUT, fill: 'forwards' });
      x.r.cue = el;
      animate(art, [{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.06)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    }
    animate($intent(), [{ transform: 'none' }, { transform: 'scale(1.035)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(320), easing: OUT });
    await x.wait(400);
  },
  async cueEnd(x) {
    const el = x.r.cue;
    x.r.cue = null;
    x.view.acting = false;
    paint();
    $intent()?.classList.remove('is-acting');
    if (el) {
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: x.T(160), easing: 'ease-in', fill: 'forwards' });
      const done = () => el.remove();
      a.finished.then(done, done);
      setTimeout(done, 600);
    }
    await x.wait(140);
  },
  async assault(x, b) {
    const cards = b.units.map((u) => $hero(u.to)).filter(Boolean);
    const back = foeLunge(x, cards);
    await x.wait(160);
    const k = b.units.length > 2 ? 0.7 : 1; // toute la compagnie : coups plus serrés
    for (const u of b.units) {
      if (!x.live()) break;
      await hitHero(x, u, k);
    }
    back();
    await x.wait(140);
  },
  async heal(x, { e }) {
    const art = $art();
    floatText(art, `+${x.core.fmt(e.n)}`, 'heal');
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(360), easing: OUT });
    x.view.fight.hp += e.n;
    paint();
    await x.wait(420);
  },
  async break(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const art = $art();
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(360), easing: IMPACT });
    let n = 0;
    x.view.heroes.forEach((hv, i) => {
      const card = $hero(i);
      card?.querySelectorAll('.hearts .sh').forEach((sh) => {
        setTimeout(() => shard(sh, x.T, 'sh'), x.T(40 * n++));
      });
      hv.shields = 0;
    });
    await x.wait(60 + 40 * n);
    paint();
    await x.wait(380);
  },
  async enrage(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const art = $art();
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.14) rotate(-2deg)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(440), easing: IMPACT });
    burst(art, x.T, 1);
    x.view.fight.enrage = b.e.n;
    paint();
    await x.wait(480);
  },
  async gold(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    if (b.e.k === 'gold') floatText($art(), `−${-b.e.n} or`, 'gold');
    await x.wait(420);
  },
  async reveal(x, b) {
    const post = x.lot.post.fight;
    if (b.guard) {
      x.view.fight.guard = b.guard.n;
      floatText($bar(), `garde ${x.core.fmt(b.guard.n)}`, 'muted', { dy: 14 });
    }
    x.view.fight.intent = post.intent;
    x.view.fight.stance = post.stance;
    x.view.fight.enrage = post.enrage;
    x.view.acting = false;
    paint();
    const it = $intent();
    animate(it, [{ transform: 'translateY(-10px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: x.T(320), easing: OUT });
    animate(it?.querySelector('.int-ico'), [{ transform: 'scale(1.7) rotate(-12deg)' }, { transform: 'none' }], { duration: x.T(380), delay: x.T(80), easing: IMPACT, fill: 'backwards' });
    if (it) {
      const r = it.getBoundingClientRect();
      fxEl('camp-int-flash', r, '', [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: x.T(900), delay: x.T(120), easing: 'ease-out' });
    }
    await x.wait(380);
  },
};

/** Joue les lots reçus, l'un après l'autre. */
async function pump(r) {
  try {
    while (run === r && r.queue.length) {
      const lot = r.queue[0];
      const x = ctxOf(r, lot);
      r.view = viewOf(lot.pre);
      paint();
      for (const b of lot.beats) {
        if (run !== r) return;
        if (!x.live()) return stop();
        await BEATS[b.t]?.(x, b);
      }
      if (run !== r) return;
      // fin du lot : l'état d'après, et ce qui a été gagné sans évènement (bouclier de mana, refrain…) apparaît
      const before = r.view;
      r.view = viewOf(lot.post);
      r.cue?.remove();
      r.cue = null;
      paint();
      $intent()?.classList.remove('is-acting');
      r.view.heroes.forEach((h, i) => {
        const box = $hero(i)?.querySelector('.hearts');
        const b0 = before.heroes[i];
        if (!box || reduced() || h.down) return;
        if (h.hearts > b0.hearts && !b0.down) grow([...box.querySelectorAll('.ht.on')], b0.hearts);
        if (h.shields > b0.shields) grow([...box.querySelectorAll('.sh')], b0.shields);
      });
      r.queue.shift();
    }
  } catch (err) {
    if (err === ABORT) return;
    console.warn('[combat]', err);
  }
  if (run === r) stop({ clean: false });
}

/** Nouveaux évènements : un lot de plus. Ceux qui attendent (et celui qui joue) passent en accéléré. */
function enqueue(core, g, pre, events) {
  const lot = { pre, post: snapOf(g), beats: beatsOf(events, g), fast: false };
  if (run && run.key === lot.post.key) {
    run.queue.forEach((l) => (l.fast = true));
    run.queue.push(lot);
    paint(); // le rendu vient de remettre l'état final : la vue en cours revient
    return;
  }
  stop();
  run = { key: lot.post.key, core, view: viewOf(pre), queue: [lot], held: [], cue: null };
  paint(); // avant toute image : l'état d'avant le coup
  pump(run);
}

/** Mouvement réduit : pas de séquence, l'état final tout de suite, les annonces à la file. */
function announceOnly(core, g, events) {
  const say = (line) => line && core.toast(line[0], line[1]);
  for (const b of beatsOf(events, g)) {
    say(lineOf(g, b));
    for (const u of b.units ?? []) if (u.down) say(downLine(g, u.to));
  }
}

/** Après chaque rendu de l'écran de combat : rejoue les nouveaux évènements (coups, dégâts, boucliers…). */
export function afterFight(g, core) {
  const f = g?.campaign?.fight;
  if (!f) {
    stop();
    last = null;
    pulseGains(g);
    return;
  }
  const snap = snapOf(g);
  if (!last || last.key !== snap.key) {
    // entrée en combat : l'ennemi surgit, son intention se pose
    stop();
    last = snap;
    pulseGains(g);
    const art = $art();
    animate(art, [{ transform: 'scale(.4) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    animate($intent(), [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 400, fill: 'backwards' });
    return;
  }
  if (snap.seq < last.seq) {
    // annulé : retour à l'état d'avant, sans rejouer
    stop();
    last = snap;
    pulseGains(g, true);
    return;
  }
  const fresh = f.fx.filter((e) => e.id > last.seq);
  const pre = last;
  last = snap;
  if (!fresh.length) {
    pulseGains(g, !!run);
    if (run) paint();
    return;
  }
  if (reduced()) {
    stop();
    pulseGains(g, true);
    announceOnly(core, g, fresh);
    return;
  }
  pulseGains(g, true);
  enqueue(core, g, pre, fresh);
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
    core.forgetCampaign(el.dataset.id);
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
