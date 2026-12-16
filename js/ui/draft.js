// Tirage des pouvoirs : 5 cartes, en garder 3, relancer deux fois ; apparition des cartes par rareté.
import * as G from '../game.js';
import * as A from '../art.js';
import { POWERS, COLOR_NAMES, KEEP, RARITIES } from '../powers.js';
import { drawFx, burstAt, clearBursts, clearFx } from '../fx.js';
import { dieHtml } from '../dice2d.js';
import { stylesFor } from '../dice-styles.js';

const rarityOf = (id) => POWERS[id].rarity;
// Carte gardée : le dé pipé dans sa matière (vrais dés : anneau de la couleur physique), glyphe du pouvoir.
const loadedDie = (g, c, styles, id) =>
  `<span class="card-loaded">${dieHtml(0, styles[c] ?? 'bone', 'card-die', g.virtual ? {} : { tint: c })}${A.powerIcon(id, 'card-die-ico')}</span>`;
const rarityTag = (id) => `<em class="pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</em>`;

// Apparition des cartes, l'une après l'autre : durée de l'animation, instant où la carte se retourne,
// et temps avant la suivante (le légendaire laisse passer sa bannière).
export const REVEAL = {
  commun: { dur: 420, mid: 210, slot: 430 },
  peu: { dur: 520, mid: 260, slot: 580 },
  rare: { dur: 820, mid: 400, slot: 950 },
  legend: { dur: 1300, mid: 760, slot: 2900 },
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
  clearBursts();
}

/** Toucher pendant l'apparition : tout s'affiche d'un coup. */
export function skip(core) {
  stopReveal();
  clearFx();
  core.render();
}

function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* non pris en charge */
  }
}

export function render(g, core) {
  const d = g.draft;
  const p = g.players[d.player];
  const k = (d.player - g.starter + g.players.length) % g.players.length;
  const now = Date.now();
  const fast = core.testMode && window.__dk?.fast;
  const fresh = [];
  let t = 200;
  const plan = {};
  const styles = stylesFor(g, d.player); // matière des dés pipés du tireur (cartes gardées)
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
      // Dés de l'app : le style du dé pipé découle de la couleur, on ne la change pas ici.
      const colorCtl = on
        ? g.virtual
          ? `<span class="pw-die-name">dé ${COLOR_NAMES[c]}</span>`
          : `<button class="pw-color" data-act="draft-color" data-id="${id}" aria-label="Changer de dé (dé ${COLOR_NAMES[c]})">dé ${COLOR_NAMES[c]} <small>changer</small></button>`
        : `<span class="pw-take">garder</span>`;
      return `<div class="parch-card pw-card r-${P.rarity} ${on ? 'on' : ''} ${anim ? 'flip' : ''}" ${flip} data-act="draft-mark" data-id="${id}" role="button" tabindex="0" aria-pressed="${on}">
        <span class="pw-art">${on ? loadedDie(g, c, styles, id) : A.powerIcon(id, 'card-ico')}</span>
        <span class="pw-text">
          <span class="pw-name">${core.esc(P.name)}</span>${rarityTag(id)}
          <span class="pw-desc">${core.esc(P.desc)}</span>
        </span>
        ${anim ? `<span class="pw-back" aria-hidden="true">${A.powerIcon('fortune', 'back-ico')}</span>` : ''}
        ${colorCtl}
      </div>`;
    })
    .join('');
  pending = fresh.length ? { fresh, plan, at: now, end: now + t } : null;
  const left = KEEP - d.marks.length;
  const canReroll = G.canDraftReroll(g);
  const rl = G.rerollsLeft(g);
  const bot = !!p.bot;
  return `
  <main class="screen draft ${bot ? 'bot-turn' : ''}">
    <header class="draft-head">
      <p class="draft-step">Tirage des pouvoirs · joueur ${k + 1} sur ${g.players.length}</p>
      <h1 class="draft-who">${core.esc(p.name)}</h1>
      <p class="draft-hint">${left ? `Gardez encore ${core.plural(left, 'pouvoir')}.` : 'Vos 3 dés pipés sont prêts.'} ${
        rl ? `Verrouillez-en 1 ou 2 pour relancer les autres (${rl > 1 ? `${rl} relances` : 'dernière relance'}).` : 'Plus de relance.'
      }</p>
    </header>
    <section class="draft-cards pw-cards">${cards}</section>
    <div class="draft-actions">
      <button class="plate brown draft-undo" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}<span class="ink">Reprendre</span></button>
      <button class="plate brown long draft-reroll" data-act="draft-reroll" ${canReroll && !bot ? '' : 'disabled'}>
        <span class="ink">Relancer le tirage</span><small>${!rl ? 'plus de relance' : canReroll ? `${core.plural(5 - d.marks.length, 'pouvoir')} · reste ${rl}` : `verrouillez 1 ou 2 · reste ${rl}`}</small>
      </button>
      <button class="plate blue long draft-ok" data-act="draft-ok" ${left || bot ? 'disabled' : ''}>
        <span class="ink">Valider</span><small>${left ? `encore ${left}` : 'mes 3 pouvoirs'}</small>
      </button>
      ${core.hasShell() ? '' : `<button class="link-btn draft-menu" data-act="menu-open">${core.ico('menu')}<span>Menu</span></button>`}
    </div>
  </main>`;
}

/** Chaque carte, en se retournant, joue l'effet de sa rareté. */
export function after() {
  if (!pending) return;
  const { fresh, plan, at, end } = pending;
  pending = null;
  revealEnd = end;
  const app = document.getElementById('app');
  for (const id of fresh) {
    const r = rarityOf(id);
    revealTimers.push(
      setTimeout(() => {
        const el = app.querySelector(`.pw-card[data-id="${id}"]`);
        if (el) burstAt(el, r);
        if (r === 'rare') vibrate(25);
        if (r === 'legend') {
          vibrate([40, 30, 80]);
          drawFx({ name: POWERS[id].name, rarity: r, label: RARITIES[r].label, icon: A.powerIcon(id, 'fx-pw') });
        }
      }, plan[id].at - (Date.now() - at))
    );
  }
}

export const actions = {
  'draft-mark': (el, core) => core.act(G.draftToggle, el.dataset.id, Math.random),
  'draft-color': (el, core) => core.act(G.draftColor, el.dataset.id),
  'draft-reroll': (_el, core) => core.act(G.draftReroll, Math.random),
  'draft-ok': (_el, core) => core.act(G.draftConfirm, Math.random),
};
