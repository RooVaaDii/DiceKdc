// Écran de préparation (Jouer, pas de partie) : joueurs, habitués et profils partagés, réglages.
// Rendu simple sur les composants de css/app.css ; la mise en page propre à l'écran va dans css/setup.css.
import * as CUI from './campaign.js';
import { minPlayers } from '../core.js';
import * as G from '../game.js';
import { lys } from './art.js';
import { HEADS, headHtml } from '../heads.js';
import * as S from '../store.js';
import * as BOT from '../bot.js';

/** Trophées d'un nom saisi (profil partagé du même nom), ou null. */
function trophiesOf(core, name) {
  const n = String(name ?? '').trim();
  if (!n) return null;
  const p = core.profiles.byName(n);
  return p && Number.isFinite(p.trophies) ? p : null;
}

const trophyHtml = (core, p) => (p ? `${core.ico('trophy', 'troph-ico')}<b>${core.fmt(p.trophies)}</b>` : '');

const crownIcon = (core, cls = '') => core.ico('star', `crown-ico ${cls}`);

function row(core, setup, i, value, name) {
  const n = setup.names.length;
  const bot = setup.bots[i];
  const prof = bot ? null : trophiesOf(core, value);
  return `
    <li class="row p-row ${setup.starter === i ? 'is-starter' : ''} ${bot ? 'is-bot' : ''}" data-key="p${i}">
      <button class="p-head" type="button" data-act="setup-head" data-i="${i}" ${bot ? 'disabled' : ''}
        aria-label="Tête de ${core.esc(value.trim() || name)} (toucher pour changer)">${headHtml(core.headOf(value.trim() || name))}</button>
      <button class="icon-btn p-crown" type="button" data-act="setup-starter" data-i="${i}" aria-pressed="${setup.starter === i}"
        aria-label="${core.esc(name)} commence">${crownIcon(core)}</button>
      <input class="input name" data-i="${i}" value="${core.esc(value)}" placeholder="${core.esc(name)}" maxlength="18" enterkeyhint="done"
        autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur ${i + 1}">
      <span class="p-troph num" aria-label="${prof ? `${core.fmt(prof.trophies)} trophées` : ''}">${trophyHtml(core, prof)}</span>
      ${
        bot
          ? `<button class="chip p-bot" type="button" data-act="setup-bot-level" data-i="${i}" aria-label="Tempérament du bot : ${BOT.BOT_LEVELS[bot].label} (toucher pour changer)">${core.ico('bot')}<span>${BOT.BOT_LEVELS[bot].label}</span></button>`
          : ''
      }
      <button class="icon-btn p-remove" type="button" data-act="setup-remove" data-i="${i}" ${n <= minPlayers(setup.mode) ? 'disabled' : ''}
        aria-label="Retirer ${core.esc(name)}">${core.ico('close')}</button>
    </li>`;
}

/** Joueurs connus (habitués de l'appareil et profils partagés), les plus joués d'abord ; 6 en vue, « Tous » pour le reste. */
let showAllKnown = false;
const KNOWN_SHOWN = 6;
function chips(core, setup) {
  if (setup.names.length >= G.MAX_PLAYERS) return '';
  const used = new Set(core.placeholders(setup.names).map((n) => n.trim().toLowerCase()));
  const roster = S.loadRoster().filter((n) => !used.has(n.toLowerCase()));
  const seen = new Set(roster.map((n) => n.toLowerCase()));
  const shared = core.profiles
    .list()
    .filter((p) => p?.name && !used.has(p.name.toLowerCase()) && !seen.has(p.name.toLowerCase()))
    .map((p) => p.name);
  const games = (n) => core.profiles.byName(n)?.games ?? 0;
  const rank = new Map(roster.map((n, k) => [n, k]));
  const all = [...roster, ...shared].sort((a, b) => games(b) - games(a) || (rank.get(a) ?? 99) - (rank.get(b) ?? 99));
  if (!all.length) return '';
  const list = showAllKnown ? all : all.slice(0, KNOWN_SHOWN);
  const more = all.length - KNOWN_SHOWN;
  return `<div class="stack setup-known" style="--gap:6px">
    <h3 class="hint">Habitués</h3>
    <div class="cluster setup-chips" aria-label="Joueurs connus">
    ${list
      .map((n) => {
        const p = trophiesOf(core, n);
        return `<button class="chip known-chip" type="button" data-act="setup-roster" data-name="${core.esc(n)}">${headHtml(core.headOf(n), 'chip-head')}<span>${core.esc(n)}</span>${
          p ? `<span class="chip-troph muted num">${trophyHtml(core, p)}</span>` : ''
        }</button>`;
      })
      .join('')}
    ${more > 0 ? `<button class="chip chip-more" type="button" data-act="setup-known-more">${showAllKnown ? 'Moins' : `Tous (${all.length})`}</button>` : ''}
    </div>
  </div>`;
}

/* Choix (radios) : contrôle segmenté (.seg). */
function seg(core, setup, key, values, label, names = null) {
  const hasBots = setup.bots.some(Boolean);
  return `
    <div class="seg seg-${key}" role="radiogroup" aria-label="${label}">
      ${values
        .map((v, k) => {
          const forced = key === 'roll' && hasBots && setup.mode !== 'adventure'; // les bots lancent les dés de l'app
          const on = (forced ? 'app' : setup[key]) === v;
          return `<button type="button" role="radio" data-act="setup-opt" data-key="${key}" data-v="${v}" aria-checked="${on}" ${forced && !on ? 'disabled' : ''}>${
            names ? names[k] : key === 'target' ? core.fmt(v) : v
          }</button>`;
        })
        .join('')}
    </div>`;
}

/** Bandeau « Table ABCDE, en attente » (table ouverte, pas encore de partie). */
export function bannerHtml(core) {
  const { live } = core;
  if (!live.active || core.getGame()) return '<div class="table-banner" hidden></div>';
  return `<div class="row card table-banner">
    <p class="row-main"><b>Table ${live.code}</b> <span class="row-sub">${live.status === 'online' ? 'En attente du lancement' : core.liveLabel()}</span></p>
    <button class="btn btn-secondary tb-leave" type="button" data-act="table-leave">Quitter</button>
  </div>`;
}

const head = (id, text) => `<h2 id="${id}" class="t-17 setup-h">${text}</h2>`;

export function render(_game, core) {
  const setup = core.getSetup();
  const n = setup.names.length;
  const ph = core.placeholders(setup.names, setup.bots);
  const hasBots = setup.bots.some(Boolean);
  const rows = setup.names.map((value, i) => row(core, setup, i, value, ph[i])).join('');
  return `
  <main class="screen setup">
    <header class="app-head"><span class="ah-rule" aria-hidden="true"></span>${lys('ah-lys')}<h1 class="ah-title">Farkle</h1>${lys('ah-lys')}<span class="ah-rule" aria-hidden="true"></span></header>
    <div class="stack" style="--gap:24px">
      <section class="stack sec-players" aria-labelledby="h-players">
        ${head('h-players', 'Joueurs')}
        <ol class="list p-list">${rows}${
          n < G.MAX_PLAYERS
            ? `<li class="p-add">
          <button class="btn btn-ghost" type="button" data-act="setup-add">${core.ico('plus')}Un joueur</button>
          <button class="btn btn-ghost" type="button" data-act="setup-add-bot">${core.ico('bot')}Un bot</button>
        </li>`
            : ''
        }</ol>
        <p class="hint">Touchez le fanion du joueur qui commence.</p>
        ${chips(core, setup)}
        ${bannerHtml(core)}
        ${core.live.active ? '' : `<button class="btn btn-ghost setup-join" type="button" data-act="setup-join">${core.ico('table')}Rejoindre une table</button>`}
      </section>
      <section class="stack sec-game" aria-labelledby="h-game">
        ${head('h-game', 'Partie')}
        <div class="stack opt" style="--gap:6px"><h3 class="hint">Mode</h3>${seg(core, setup, 'mode', [...G.MODES, 'adventure'], 'Mode de jeu', ['Classique', 'Pouvoirs', 'Campagne'])}</div>
        ${
          setup.mode === 'powers'
            ? `<div class="row card setup-note note-powers"><p class="row-main muted">Chacun tire 5 pouvoirs et en garde 3, attachés à des dés de couleur.</p><button class="btn btn-ghost" type="button" data-act="setup-powers-rules">Les pouvoirs</button></div>`
            : ''
        }
        ${
          setup.mode === 'adventure'
            ? `<div class="stack opt" style="--gap:6px"><h3 class="hint">Dés</h3>${seg(core, setup, 'roll', ['real', 'app'], 'Qui lance les dés', ['Mes vrais dés', "Dans l'app"])}</div>
        ${CUI.setupHtml(core, setup)}`
            : `<div class="stack opt" style="--gap:6px"><h3 class="hint">Dés</h3>${seg(core, setup, 'roll', ['real', 'app'], 'Qui lance les dés', ['Mes vrais dés', "Dans l'app"])}</div>
        ${hasBots ? `<p class="hint setup-note">Les bots jouent avec les dés de l'app : toute la table aussi.</p>` : ''}
        <div class="stack opt" style="--gap:6px"><h3 class="hint">Objectif</h3>${seg(core, setup, 'target', G.TARGETS, 'Objectif de points')}</div>
        <div class="stack opt" style="--gap:6px"><h3 class="hint">Nombre de dés</h3>${seg(core, setup, 'diceCount', G.DICE_COUNTS, 'Nombre de dés')}</div>`
        }
      </section>
    </div>
    <div class="action-bar setup-foot">
      <button class="btn btn-primary btn-lg setup-start" type="button" data-act="setup-start">${core.ico('dice')}Jouer</button>
    </div>
  </main>`;
}

function save(core, mutate) {
  const s = core.getSetup();
  mutate(s);
  core.setSetup(s);
  core.render();
}

function addFromRoster(core, name) {
  const s = core.getSetup();
  const empty = s.names.findIndex((n, i) => !n.trim() && !s.bots[i]);
  if (empty >= 0) s.names[empty] = name;
  else if (s.names.length < G.MAX_PLAYERS) {
    s.names.push(name);
    s.bots.push(null);
  } else return core.toast('10 joueurs au plus', { now: true });
  core.setSetup(s);
  core.render();
}

/** Nom d'une ligne : saisi, sinon celui proposé. */
const rowName = (core, i) => {
  const s = core.getSetup();
  return String(s.names[i] ?? '').trim() || core.placeholders(s.names, s.bots)[i];
};

function openHeads(core, i) {
  const name = rowName(core, i);
  const cur = core.headOf(name);
  core.openModal(
    `<h2 class="sheet-title">La tête de ${core.esc(name)}</h2>
    <p class="sheet-text">Elle suit ce nom à chaque partie, sur tous les appareils.</p>
    <div class="head-grid">${HEADS.map(
      (h) => `<button class="head-pick" type="button" data-act="setup-head-pick" data-i="${i}" data-h="${h.id}" aria-pressed="${h.id === cur}" aria-label="${h.label}">${headHtml(h.id)}<span>${h.label}</span></button>`
    ).join('')}</div>`,
    'heads'
  );
}

export const actions = {
  'setup-head': (el, core) => openHeads(core, Number(el.dataset.i)),
  'setup-head-pick': (el, core) => {
    core.closeModal();
    core.pickHead(rowName(core, Number(el.dataset.i)), el.dataset.h);
  },
  'setup-starter': (el, core) => save(core, (s) => (s.starter = Number(el.dataset.i))),
  'setup-remove': (el, core) => {
    const i = Number(el.dataset.i);
    if (core.getSetup().names.length <= minPlayers(core.getSetup().mode)) return;
    save(core, (s) => {
      s.names.splice(i, 1);
      s.bots.splice(i, 1);
      if (s.starter >= i && s.starter > 0) s.starter--;
    });
  },
  'setup-add': (_el, core) => {
    if (core.getSetup().names.length >= G.MAX_PLAYERS) return;
    save(core, (s) => {
      s.names.push('');
      s.bots.push(null);
    });
    const inputs = document.querySelectorAll('#app input.name');
    const last = inputs[inputs.length - 1];
    last?.focus();
    last?.select();
  },
  'setup-add-bot': (_el, core) => {
    if (core.getSetup().names.length >= G.MAX_PLAYERS) return;
    save(core, (s) => {
      s.names.push('');
      s.bots.push('ruse');
    });
  },
  'setup-bot-level': (el, core) => {
    const i = Number(el.dataset.i);
    const ids = BOT.BOT_LEVEL_IDS;
    save(core, (s) => (s.bots[i] = ids[(ids.indexOf(s.bots[i]) + 1) % ids.length]));
  },
  'setup-opt': (el, core) => {
    const key = el.dataset.key;
    save(core, (s) => (s[key] = ['mode', 'roll'].includes(key) ? el.dataset.v : Number(el.dataset.v)));
  },
  'setup-roster': (el, core) => addFromRoster(core, el.dataset.name),
  'setup-start': (_el, core) => core.startGame(),
  'camp-heroic': (el, core) => save(core, (s) => (s.heroic = !s.heroic)),
  'setup-join': (_el, core) => core.openPane('table'),
  'setup-known-more': (_el, core) => {
    showAllKnown = !showAllKnown;
    core.render();
  },
  'setup-history': (_el, core) => core.openPane('classement'),
  'setup-rules': (_el, core) => core.openPane('regles'),
  'setup-powers-rules': (_el, core) => core.openPane('regles', { powers: true }),
};

/* Saisie des noms : enregistrée à la volée, sans redessiner (le clavier reste ouvert). */

export function onInput(e, core) {
  if (!e.target.matches('#app input.name')) return;
  const i = Number(e.target.dataset.i);
  const s = core.getSetup();
  s.names[i] = e.target.value;
  core.setSetup(s);
  const li = e.target.closest('.p-row');
  li?.querySelector('.p-crown')?.setAttribute('aria-label', `${e.target.value || e.target.placeholder} commence`);
  const t = li?.querySelector('.p-troph');
  if (t && !s.bots[i]) {
    const p = trophiesOf(core, e.target.value);
    t.innerHTML = trophyHtml(core, p);
    t.setAttribute('aria-label', p ? `${core.fmt(p.trophies)} trophées` : '');
  }
}

export function onFocusOut(e, core) {
  if (!e.target.matches('#app input.name')) return;
  const i = Number(e.target.dataset.i);
  const clean = e.target.value.trim() ? G.cleanName(e.target.value, i) : '';
  if (clean !== e.target.value) {
    e.target.value = clean;
    const s = core.getSetup();
    s.names[i] = clean;
    core.setSetup(s);
  }
  // iOS laisse parfois la page décalée après la fermeture du clavier.
  setTimeout(() => window.scrollTo(0, 0), 50);
}
