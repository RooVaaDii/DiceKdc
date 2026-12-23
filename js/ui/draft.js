// Tirage des pouvoirs : 5 cartes, en garder 3, relancer deux fois ; apparition des cartes par rareté.
// Rendu simple sur les composants de css/app.css ; la mise en page propre à l'écran va dans css/setup.css.
import * as G from '../game.js';
import { POWERS, COLOR_NAMES, KEEP, RARITIES, POWER_DIE, powerColor } from '../powers.js';
import { powerBadge } from './power-icons.js';
import { dieLook, dieWord, STYLE_WORD } from '../dice-styles.js';
import { lookClass } from './die.js';

const rarityOf = (id) => POWERS[id].rarity;

/** L'emblème de la carte, sur son dé : chaque pouvoir a toujours le même (obsidienne, marbre ou ambre). */
const cardArt = (g, id, c) => powerBadge(id, POWER_DIE[id] ?? (Number.isInteger(c) ? dieLook(g, c, g.draft?.player) : null), '44px', 'card-die');
const rarityTag = (id) => `<span class="pill pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</span>`;

// Apparition des cartes, l'une après l'autre : durée de l'animation, instant où la carte se retourne,
// et temps avant la suivante. Rythme régulier : une rare ou une légendaire ne bloque pas les suivantes.
export const REVEAL = {
  commun: { dur: 420, mid: 210, slot: 280 },
  peu: { dur: 480, mid: 240, slot: 320 },
  rare: { dur: 640, mid: 320, slot: 420 },
  legend: { dur: 820, mid: 420, slot: 520 },
};

const revealed = new Set(); // cartes déjà montrées (leur apparition ne se joue qu'une fois)
const revealPlan = new Map(); // clé de carte -> instant (absolu) où son animation commence
let revealTimers = [];
let revealEnd = 0;
let pending = null; // { fresh, plan, at } posé par render, joué par after

export const revealing = () => Date.now() < revealEnd;
/** Fin des apparitions en cours (les bots attendent). */
export const busyUntil = () => revealEnd;

export function stopReveal() {
  revealTimers.forEach(clearTimeout);
  revealTimers = [];
  revealEnd = 0;
  revealPlan.clear();
}

/** Toucher pendant l'apparition : tout s'affiche d'un coup. */
export function skip(core) {
  stopReveal();
  core.render();
}

function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* non pris en charge */
  }
}

export function render(state, core) {
  const g = G.tidy(state); // état reçu d'une table : sûr à écrire dans du HTML
  const d = g.draft;
  const p = g.players[d.player];
  const k = (d.player - g.starter + g.players.length) % g.players.length;
  const now = Date.now();
  const fast = core.testMode && window.__dk?.fast;
  const fresh = [];
  let t = 200;
  const plan = {};
  const cards = d.hand
    .map((id) => {
      const P = POWERS[id];
      const on = d.marks.includes(id);
      const c = d.colors[id];
      const key = `${g.id}|${d.player}|${id}`;
      const isNew = !revealed.has(key);
      const R = REVEAL[P.rarity];
      if (isNew) {
        revealed.add(key);
        if (!fast) {
          fresh.push(id);
          plan[id] = { at: t + R.mid };
          revealPlan.set(key, now + t);
          t += R.slot;
        }
      }
      // Carte en cours d'apparition (même après un redessin) : l'animation reprend où elle en est.
      const start = revealPlan.get(key);
      const anim = start !== undefined && now < start + R.mid + 3300;
      const flip = anim ? `style="--delay:${start - now}ms;--dur:${R.dur}ms;--mid:${R.mid}ms"` : '';
      const clash = !on && G.draftClash(g, id);
      const full = !on && (d.marks.length >= KEEP || clash);
      // Dés de l'app : la matière du dé pipé découle de la couleur, on ne la change pas ici.
      const state = on
        ? `<span class="cluster pw-state is-kept"><span class="pw-kept hint"><span class="swatch${lookClass(dieLook(g, c, d.player))}"></span> Gardé, dé ${dieWord(g, c, d.player)}</span>${
            g.virtual || c === powerColor(id) ? '' : `<button class="chip pw-color" type="button" data-act="draft-color" data-id="${id}" aria-label="Changer de dé (dé ${COLOR_NAMES[c]})">Changer de dé</button>`
          }</span>`
        : clash
          ? `<span class="pw-state hint">Dé ${STYLE_WORD[POWER_DIE[id]]} déjà pris : un pouvoir par dé</span>`
          : full
            ? `<span class="pw-state hint">Rends-en une pour prendre celle-ci</span>`
            : `<span class="pw-state hint pw-die-of">Dé ${STYLE_WORD[POWER_DIE[id]] ?? ''}</span>`;
      return `<div class="card row pw-card r-${P.rarity} ${on ? 'on' : ''} ${full ? 'full' : ''} ${anim ? 'flip' : ''}" ${flip} data-key="${id}" data-act="draft-mark" data-id="${id}" role="button" tabindex="0" aria-pressed="${on}"${full ? ' aria-disabled="true"' : ''}>
        <span class="pw-art">${cardArt(g, id, on ? c : null)}</span>
        <span class="row-main stack pw-body" style="--gap:4px">
          <span class="cluster pw-top"><span class="t-17 pw-name">${core.esc(P.name)}</span>${rarityTag(id)}</span>
          <span class="pw-desc muted">${core.esc(P.desc)}</span>
          ${state}
        </span>
      </div>`;
    })
    .join('');
  pending = fresh.length ? { fresh, plan, at: now, end: now + t } : null;
  const left = KEEP - d.marks.length;
  const canReroll = G.canDraftReroll(g);
  const rl = G.rerollsLeft(g);
  // un bot, ou (table partagée) un joueur tenu par un autre appareil : on regarde son tirage
  const away = !p.bot && !core.isLocalTurn();
  const bot = !!p.bot || away;
  const hint = bot
    ? `${core.esc(p.name)} choisit ses pouvoirs${away ? ' sur son appareil' : ''}.`
    : left
      ? `Encore ${core.plural(left, 'pouvoir')} à garder.${
          rl ? ` Avec 1 ou 2 gardés, Relancer change les autres (${rl > 1 ? `${rl} relances` : 'dernière relance'}).` : ''
        }`
      : 'Tes 3 dés pipés sont prêts.';
  const rerollSub = !rl ? 'plus de relance' : canReroll ? `${core.plural(5 - d.marks.length, 'carte')}, reste ${rl}` : `reste ${rl}`;
  return `
  <main class="screen draft ${bot ? 'bot-turn' : ''}">
    <header class="stack draft-head" style="--gap:4px">
      <p class="hint draft-step">Tirage des pouvoirs, joueur ${k + 1} sur ${g.players.length}</p>
      <h1 class="t-32 draft-who">${core.esc(p.name)}</h1>
      <p class="muted draft-hint">${hint}</p>
    </header>
    <section class="stack draft-cards pw-cards" aria-label="Pouvoirs tirés" style="margin-top:16px">${cards}</section>
    <div class="action-bar draft-actions">
      <button class="icon-btn draft-undo" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}</button>
      <button class="btn btn-secondary draft-reroll" type="button" data-act="draft-reroll" ${canReroll && !bot ? '' : 'disabled'}>Relancer<small>${rerollSub}</small></button>
      <button class="btn btn-primary draft-ok" type="button" data-act="draft-ok" ${left || bot ? 'disabled' : ''}>Valider<small>${left ? `encore ${left}` : 'mes 3 pouvoirs'}</small></button>
    </div>
  </main>`;
}

/** Chaque carte, en se retournant : une vibration pour les raretés hautes (le visuel est en CSS, .flip). */
export function after() {
  if (!pending) return;
  const { fresh, plan, at, end } = pending;
  pending = null;
  revealEnd = end;
  for (const id of fresh) {
    const r = rarityOf(id);
    if (r !== 'rare' && r !== 'legend') continue;
    revealTimers.push(setTimeout(() => vibrate(r === 'legend' ? [40, 30, 80] : 25), plan[id].at - (Date.now() - at)));
  }
}

export const actions = {
  'draft-mark': (el, core) => core.act(G.draftToggle, el.dataset.id, Math.random),
  'draft-color': (el, core) => core.act(G.draftColor, el.dataset.id),
  'draft-reroll': (_el, core) => core.act(G.draftReroll, Math.random),
  'draft-ok': (_el, core) => core.act(G.draftConfirm, Math.random),
};
