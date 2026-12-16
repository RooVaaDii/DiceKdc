// Écran de préparation (Jouer, pas de partie) : joueurs, habitués et profils partagés, réglages.
import * as G from '../game.js';
import * as S from '../store.js';
import * as A from '../art.js';
import * as BOT from '../bot.js';
import * as SP from '../sprites.js';

/** Trophées d'un nom saisi (profil partagé du même nom), ou null. */
function trophiesOf(core, name) {
  const n = String(name ?? '').trim();
  if (!n) return null;
  const p = core.profiles.byName(n);
  return p && Number.isFinite(p.trophies) ? p : null;
}

const trophyHtml = (core, p) => (p ? `${core.ico('trophy', 'troph-ico')}<b>${core.fmt(p.trophies)}</b>` : '');

function crownIcon(core, cls = '') {
  return core.hasShell() ? core.ico('star', `crown-ico ${cls}`) : A.crown(cls);
}

// Icône d'un pouvoir : sprite d'agent C (img/v2/pw-<id>.webp) quand il est livré, sinon le dessin SVG.
function pwIcon(id, cls = '') {
  if (typeof SP.powerIcon === 'function') return `<img class="pw-ico ${cls}" src="${SP.powerIcon(id)}" alt="" draggable="false">`;
  return A.powerIcon(id, cls);
}

function row(core, setup, i, value, name) {
  const n = setup.names.length;
  const bot = setup.bots[i];
  const prof = bot ? null : trophiesOf(core, value);
  return `
    <li class="p-row ${setup.starter === i ? 'is-starter' : ''} ${bot ? 'is-bot' : ''}">
      <button class="p-crown" data-act="setup-starter" data-i="${i}" aria-pressed="${setup.starter === i}"
        aria-label="${core.esc(name)} commence">${crownIcon(core)}</button>
      <input class="name" data-i="${i}" value="${core.esc(value)}" placeholder="${core.esc(name)}" maxlength="18" enterkeyhint="done"
        autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur ${i + 1}">
      <span class="p-troph" aria-label="${prof ? `${core.fmt(prof.trophies)} trophées` : ''}">${trophyHtml(core, prof)}</span>
      <button class="p-remove" data-act="setup-remove" data-i="${i}" ${n <= G.MIN_PLAYERS ? 'disabled' : ''}
        aria-label="Retirer ${core.esc(name)}">${core.ico(core.hasShell() ? 'close' : 'trash')}</button>
      ${
        bot
          ? `<button class="p-bot iron" data-act="setup-bot-level" data-i="${i}" aria-label="Tempérament du bot : ${BOT.BOT_LEVELS[bot].label} (toucher pour changer)">${A.botIcon()}<span>${BOT.BOT_LEVELS[bot].label}</span></button>`
          : ''
      }
    </li>`;
}

/** Habitués de l'appareil d'abord, puis les autres profils partagés ; chacun avec ses trophées. */
function chips(core, setup) {
  if (setup.names.length >= G.MAX_PLAYERS) return '';
  const used = new Set(core.placeholders(setup.names).map((n) => n.trim().toLowerCase()));
  const roster = S.loadRoster().filter((n) => !used.has(n.toLowerCase()));
  const seen = new Set(roster.map((n) => n.toLowerCase()));
  const shared = core.profiles
    .list()
    .filter((p) => p?.name && !used.has(p.name.toLowerCase()) && !seen.has(p.name.toLowerCase()))
    .map((p) => p.name);
  const list = [...roster.slice(0, 8), ...shared].slice(0, 14);
  if (!list.length) return '';
  return `<div class="setup-chips" aria-label="Joueurs connus">
    ${list
      .map((n, k) => {
        const p = trophiesOf(core, n);
        return `<button class="chip iron ${k < Math.min(roster.length, 8) ? 'is-regular' : 'is-shared'}" data-act="setup-roster" data-name="${core.esc(n)}">${core.ico('plus')}<span>${core.esc(n)}</span>${
          p ? `<span class="chip-troph">${trophyHtml(core, p)}</span>` : ''
        }</button>`;
      })
      .join('')}
  </div>`;
}

/* Choix (radios) : une rangée de plaques séparées. Celle qu'on a choisie est la plaque de bois doré,
   marquée d'une étoile ; les autres restent en fer terne. */
function seg(core, setup, key, values, label, names = null) {
  const hasBots = setup.bots.some(Boolean);
  return `
    <div class="seg toggles toggles-${values.length}" role="radiogroup" aria-label="${label}">
      ${values
        .map((v, k) => {
          const forced = key === 'roll' && hasBots; // les bots lancent les dés de l'app
          const on = (forced ? 'app' : setup[key]) === v;
          return `<button role="radio" data-act="setup-opt" data-key="${key}" data-v="${v}" aria-checked="${on}" ${forced && !on ? 'disabled' : ''}><span class="tg-label">${
            names ? names[k] : key === 'target' ? core.fmt(v) : v
          }</span></button>`;
        })
        .join('')}
    </div>`;
}

/** Bandeau « Table ABCDE, en attente » (table ouverte, pas encore de partie). */
export function bannerHtml(core) {
  const { live } = core;
  if (!live.active || core.getGame()) return '<div class="table-banner" hidden></div>';
  return `<div class="table-banner">
    <p><b>Table ${live.code}</b> <span>${live.status === 'online' ? 'en attente du lancement' : core.liveLabel()}</span></p>
    <button class="plate gray tb-leave" data-act="table-leave"><span class="ink">Quitter</span></button>
  </div>`;
}

const head = (id, text) => `<h2 id="${id}" class="setup-ribbon"><span>${text}</span></h2>`;

export function render(_game, core) {
  const setup = core.getSetup();
  const n = setup.names.length;
  const ph = core.placeholders(setup.names, setup.bots);
  const hasBots = setup.bots.some(Boolean);
  const rows = setup.names.map((value, i) => row(core, setup, i, value, ph[i])).join('');
  const shell = core.hasShell();
  return `
  <main class="screen setup">
    <div class="setup-scroll">
      <div class="setup-grid">
        <section class="setup-sec sec-players" aria-labelledby="h-players">
          ${head('h-players', 'Les joueurs')}
          <p class="setup-hint">${crownIcon(core, 'inline')} Touchez ${shell ? "l'étoile" : 'la couronne'} du joueur qui commence.</p>
          <ol class="p-list">${rows}</ol>
          ${
            n < G.MAX_PLAYERS
              ? `<div class="setup-add">
            <button class="plate brown" data-act="setup-add">${core.ico('plus')}<span class="ink">Un joueur</span></button>
            <button class="plate brown" data-act="setup-add-bot">${A.botIcon()}<span class="ink">Un bot</span></button>
          </div>`
              : ''
          }
          ${chips(core, setup)}
          ${bannerHtml(core)}
          ${
            core.live.active
              ? ''
              : `<button class="plate gray setup-join" data-act="setup-join">${core.ico('people')}<span class="ink">Rejoindre une table</span></button>`
          }
        </section>
        <section class="setup-sec sec-game" aria-labelledby="h-game">
          ${head('h-game', 'La partie')}
          <div class="opt opt-mode"><h3>Jeu</h3>${seg(core, setup, 'mode', G.MODES, 'Mode de jeu', ['Classique', `${pwIcon('fou', 'seg-ico')}Pouvoirs`])}</div>
          ${
            setup.mode === 'powers'
              ? `<div class="setup-note note-powers"><p>Chacun tire 5 pouvoirs et en garde 3, attachés à des dés de couleur.</p><button class="plate gray small" data-act="setup-powers-rules">${core.ico('book')}<span class="ink">Les pouvoirs</span></button></div>`
              : ''
          }
          <div class="opt opt-roll"><h3>Les dés</h3>${seg(core, setup, 'roll', ['real', 'app'], 'Qui lance les dés', ['Mes vrais dés', "Dans l'app"])}</div>
          ${hasBots ? `<p class="setup-note">Les bots jouent avec les dés de l'app : toute la table aussi.</p>` : ''}
          <div class="opt opt-target"><h3>Objectif</h3>${seg(core, setup, 'target', G.TARGETS, 'Objectif de points')}</div>
          <div class="opt opt-dice"><h3>Nombre de dés</h3>${seg(core, setup, 'diceCount', G.DICE_COUNTS, 'Nombre de dés')}</div>
        </section>
      </div>
    </div>
    <div class="setup-foot">
      <button class="plate blue long setup-start" data-act="setup-start"><span class="ink">À vos dés !</span></button>
      ${
        shell
          ? ''
          : `<p class="setup-links"><button class="link-btn" data-act="setup-history">${core.ico('scroll')}<span>Classement</span></button><button class="link-btn" data-act="setup-rules">${core.ico('book')}<span>Règles</span></button></p>`
      }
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
  } else return core.toast(`<p class="t-main">6 joueurs au plus</p>`, 'info', 1400);
  core.setSetup(s);
  core.render();
}

export const actions = {
  'setup-starter': (el, core) => save(core, (s) => (s.starter = Number(el.dataset.i))),
  'setup-remove': (el, core) => {
    const i = Number(el.dataset.i);
    if (core.getSetup().names.length <= G.MIN_PLAYERS) return;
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
  'setup-join': (_el, core) => core.openPane('table'),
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
