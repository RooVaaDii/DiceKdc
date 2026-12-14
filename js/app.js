// Interface de l'application : écrans, évènements, sauvegarde, annulation.
import * as G from './game.js';
import { SCORE_TABLE } from './rules.js';
import * as A from './art.js';
import * as S from './store.js';

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
const $modal = document.getElementById('modal');

const DEFAULT_NAMES = ['Aldric', 'Bertille', 'Gauvain', 'Mahaut', 'Perceval', 'Ysolde'];

let game = null; // état de la partie (null = écran de préparation)
let history = []; // états précédents, pour « Annuler »
let setup = normaliseSetup(S.loadSetup());

const fmt = (n) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Noms proposés (texte indicatif) pour les lignes laissées vides. */
function placeholders(names) {
  // Chaque ligne garde « son » nom (Aldric, Bertille…) sauf s'il est déjà pris.
  const taken = new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean));
  return names.map((n, i) => {
    if (n.trim()) return n.trim();
    const pick = [DEFAULT_NAMES[i], ...DEFAULT_NAMES].find((d) => d && !taken.has(d.toLowerCase())) ?? `Joueur ${i + 1}`;
    taken.add(pick.toLowerCase());
    return pick;
  });
}

function normaliseSetup(s) {
  const base = { names: ['', ''], starter: 0, target: 2000, diceCount: 6 };
  if (!s || !Array.isArray(s.names)) return base;
  const names = s.names.slice(0, G.MAX_PLAYERS).map(String);
  while (names.length < G.MIN_PLAYERS) names.push('');
  return {
    names,
    starter: Math.min(Math.max(0, s.starter | 0), names.length - 1),
    target: G.TARGETS.includes(s.target) ? s.target : base.target,
    diceCount: G.DICE_COUNTS.includes(s.diceCount) ? s.diceCount : base.diceCount,
  };
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function act(fn, ...args) {
  const next = fn(game, ...args);
  if (next === game) return false;
  history.push(game);
  game = next;
  S.saveGame(game, history);
  render();
  announce(game.last);
  return true;
}

function undo() {
  if (!history.length) return;
  game = history.pop();
  S.saveGame(game, history);
  hideToast();
  render();
  toast(`<p class="t-main">Action annulée</p>`, 'info', 1100);
}

function startGame() {
  const names = placeholders(setup.names).map((n, i) => G.cleanName(n, i));
  S.saveSetup(setup);
  game = G.newGame({ names, starter: setup.starter, target: setup.target, diceCount: setup.diceCount });
  history = [];
  S.saveGame(game, history);
  render();
}

function quitToSetup() {
  if (game) {
    setup = normaliseSetup({ ...setup, names: game.players.map((p) => p.name), target: game.target, diceCount: game.diceCount, starter: game.starter });
    S.saveSetup(setup);
  }
  game = null;
  history = [];
  S.saveGame(null, []);
  closeModal();
  render();
}

function rematch() {
  history = [];
  game = G.rematch(game);
  S.saveGame(game, history);
  render();
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

function render() {
  if (!game) renderSetup();
  else if (game.phase === 'over') renderOver();
  else renderGame();
  keepAwake(!!game && game.phase === 'playing');
}

/* ---------- Préparation ---------- */

function renderSetup() {
  const n = setup.names.length;
  const ph = placeholders(setup.names);
  const rows = setup.names
    .map(
      (value, i) => [value, ph[i]]
    )
    .map(
      ([value, name], i) => `
      <li class="p-row ${setup.starter === i ? 'is-starter' : ''}">
        <button class="crown-btn" data-act="starter" data-i="${i}" aria-pressed="${setup.starter === i}"
          aria-label="${esc(name)} commence">${A.crown()}</button>
        <input class="name" data-i="${i}" value="${esc(value)}" placeholder="${esc(name)}" maxlength="18" enterkeyhint="done"
          autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur ${i + 1}">
        <button class="icon-btn danger" data-act="remove" data-i="${i}" ${n <= G.MIN_PLAYERS ? 'disabled' : ''}
          aria-label="Retirer ${esc(name)}">${A.icons.trash}</button>
      </li>`
    )
    .join('');

  const seg = (key, values, label) => `
    <div class="seg" role="radiogroup" aria-label="${label}">
      ${values
        .map((v) => `<button role="radio" data-act="opt" data-key="${key}" data-v="${v}" aria-checked="${setup[key] === v}">${key === 'target' ? fmt(v) : v}</button>`)
        .join('')}
    </div>`;

  $app.innerHTML = `
  <main class="screen setup">
    <header class="hero">
      ${A.candle('hero-candle left')}
      ${A.sign()}
      ${A.candle('hero-candle right')}
    </header>
    <section class="card parchment players" aria-labelledby="h-players">
      <h2 id="h-players">Les joueurs</h2>
      <p class="hint">${A.crown('inline')} touchez la couronne : ce joueur commence.</p>
      <ol class="p-list">${rows}</ol>
      ${n < G.MAX_PLAYERS ? `<button class="btn ghost add" data-act="add">${A.icons.plus}<span>Ajouter un joueur</span></button>` : ''}
    </section>
    <section class="card parchment options" aria-label="Réglages">
      <h2>Objectif</h2>
      ${seg('target', G.TARGETS, 'Objectif de points')}
      <h2>Nombre de dés</h2>
      ${seg('diceCount', G.DICE_COUNTS, 'Nombre de dés')}
      <button class="btn gold start" data-act="start">À vos dés !</button>
      <button class="link-btn" data-act="rules">${A.icons.book}<span>Règles et barème</span></button>
    </section>
  </main>`;
}

/* ---------- Partie ---------- */

function renderGame() {
  const g = game;
  const t = g.turn;
  const cur = g.players[g.current];
  const info = G.selectionInfo(g);
  const sel = t.selection;
  const pending = G.pendingPoints(g);
  const after = G.diceAfterKeep(g);
  const full = !G.canAddDie(g);
  const valid = info.valid;
  const allScored = valid && sel.length === t.diceLeft;
  const queue = G.lastTurnQueue(g);
  const n = g.players.length;

  const board = g.players
    .map((p, i) => {
      const isCur = i === g.current;
      const pct = Math.min(100, (p.score / g.target) * 100);
      const reached = p.score >= g.target;
      const badge =
        g.finalRound && g.finalRound.by === i
          ? `<span class="badge gold">objectif</span>`
          : queue.includes(i) && !isCur
            ? `<span class="badge">dernier tour</span>`
            : '';
      return `
      <li class="pl ${isCur ? 'current' : ''} ${reached ? 'reached' : ''}" ${isCur ? 'aria-current="true"' : ''}>
        <span class="pl-mark">${isCur ? A.flames('mini') : i === g.starter ? A.crown('mini') : ''}</span>
        <span class="pl-name">${esc(p.name)}${badge}</span>
        <span class="pl-score">${fmt(p.score)}</span>
        <span class="pl-bar"><i style="width:${pct}%"></i></span>
      </li>`;
    })
    .join('');

  const status = g.finalRound
    ? `<span class="status final">Dernier tour !</span>`
    : `<span class="status">Manche ${g.round}</span>`;

  const miniDice = Array.from({ length: g.diceCount }, (_, i) => A.miniDie(i < t.diceLeft, i)).join('');

  let tray;
  if (!sel.length) {
    const what =
      t.rolls === 0
        ? `Lancez vos ${plural(t.diceLeft, 'dé')}`
        : t.diceLeft === g.diceCount
          ? `Main chaude ! Relancez les ${t.diceLeft} dés`
          : `Relancez ${t.diceLeft === 1 ? 'le dernier dé' : `les ${t.diceLeft} dés`}`;
    tray = `<div class="tray-empty">
        <p class="tray-what">${what}</p>
        <p class="tray-how">puis touchez ci-dessous les dés que vous gardez.</p>
      </div>`;
  } else {
    const dead = info.dead.slice();
    const diceHtml = sel
      .map((v, i) => {
        const k = dead.indexOf(v);
        const isDead = !valid && k >= 0;
        if (isDead) dead.splice(k, 1);
        return `<button class="kept ${isDead ? 'dead' : ''}" data-act="unkeep" data-i="${i}" aria-label="Retirer le ${v}">${A.die(v)}</button>`;
      })
      .join('');
    const detail = valid
      ? `<p class="sel-pts">+${fmt(info.points)}</p><p class="sel-combos">${info.combos.map((c) => esc(c.label)).join(' · ')}</p>`
      : `<p class="sel-pts bad">${info.points ? '+' + fmt(info.points) : '0'}</p>
         <p class="sel-combos bad">${deadMessage(info.dead)}</p>`;
    tray = `<div class="tray-dice">${diceHtml}</div><div class="tray-detail">${detail}</div>
      <button class="icon-btn clear" data-act="clear" aria-label="Vider la sélection">${A.icons.close}</button>`;
  }

  const pad = [1, 2, 3, 4, 5, 6]
    .map((v) => `<button class="pad-die" data-act="keep" data-v="${v}" ${full ? 'disabled' : ''} aria-label="Garder un ${v}">${A.die(v)}</button>`)
    .join('');

  const rerollLabel = allScored
    ? `<span class="b-main">Tout relancer</span><span class="b-sub">${after} dés</span>`
    : `<span class="b-main">Relancer</span><span class="b-sub">${valid ? plural(after, 'dé') : '—'}</span>`;

  $app.innerHTML = `
  <main class="screen game players-${n}">
    <header class="topbar">
      <button class="icon-btn undo" data-act="undo" ${history.length ? '' : 'disabled'} aria-label="Annuler la dernière action">${A.icons.undo}<span>Annuler</span></button>
      <p class="topinfo">${status}<span class="target">Objectif ${fmt(g.target)}</span></p>
      <button class="icon-btn" data-act="rules" aria-label="Règles">${A.icons.book}</button>
      <button class="icon-btn" data-act="menu" aria-label="Menu">${A.icons.menu}</button>
    </header>

    <section class="board parchment" aria-label="Scores">
      <ol class="pl-list">${board}</ol>
    </section>

    <section class="turn" aria-label="Tour de ${esc(cur.name)}">
      <div class="turn-head">
        <div class="who">
          <span class="who-label">Au tour de</span>
          <h1 class="who-name">${esc(cur.name)}</h1>
        </div>
        <div class="turn-pts" aria-label="Points du tour">
          <span class="tp-label">Ce tour</span>
          <span class="tp-val">${fmt(t.points)}</span>
        </div>
        <div class="dice-left" aria-label="${plural(t.diceLeft, 'dé')} à lancer">
          <span class="dl-icons">${miniDice}</span>
          <span class="dl-label">${plural(t.diceLeft, 'dé')} en main</span>
        </div>
      </div>

      <div class="tray ${sel.length ? (valid ? 'ok' : 'bad') : 'empty'}">${tray}</div>

      <div class="pad" role="group" aria-label="Dés à garder">${pad}</div>

      <div class="actions">
        <button class="btn red farkle" data-act="farkle">
          <span class="b-main">Rien ne marque</span><span class="b-sub">${t.points ? `perd ${fmt(t.points)}` : 'tour perdu'}</span>
        </button>
        <button class="btn green reroll ${allScored ? 'hot' : ''}" data-act="reroll" ${valid ? '' : 'disabled'}>${rerollLabel}</button>
        <button class="btn gold bank" data-act="bank" ${valid ? '' : 'disabled'}>
          <span class="b-main">Encaisser</span><span class="b-sub">${valid ? `+${fmt(pending)}` : 'gardez un dé'}</span>
        </button>
      </div>
    </section>
  </main>`;
}

function deadMessage(dead) {
  if (!dead.length) return '';
  const vals = [...new Set(dead)];
  if (dead.length === 1) return `Le ${vals[0]} ne marque pas`;
  return `Ces dés ne marquent pas : ${dead.join(', ')}`;
}

/* ---------- Fin de partie ---------- */

function renderOver() {
  const g = game;
  const ranks = G.ranking(g.players);
  const winners = g.winners.map((i) => esc(g.players[i].name));
  const tie = winners.length > 1;
  const list = ranks
    .map(
      (p) => `<li class="rk ${p.rank === 1 ? 'first' : ''}">
        <span class="rk-pos">${p.rank === 1 ? A.crown('mini') : p.rank + '<sup>e</sup>'}</span>
        <span class="rk-name">${esc(p.name)}</span>
        <span class="rk-score">${fmt(p.score)}</span>
        <span class="rk-stats">meilleur tour ${fmt(p.bestTurn)} · ${plural(p.farkles, 'tour')} à vide</span>
      </li>`
    )
    .join('');

  $app.innerHTML = `
  <main class="screen over players-${g.players.length}">
    <section class="trophy">
      ${A.goblet()}
      <h1 class="over-title">${tie ? 'Égalité !' : 'Victoire !'}</h1>
      <p class="over-who">${tie ? winners.join(' &amp; ') : winners[0]}</p>
      <p class="over-sub">${tie ? 'se partagent la coupe' : 'remporte la coupe'} · objectif ${fmt(g.target)}</p>
      <button class="link-btn light" data-act="undo" ${history.length ? '' : 'disabled'}>${A.icons.undo}<span>Annuler le dernier coup</span></button>
    </section>
    <section class="card parchment ranking">
      <h2>Classement</h2>
      <ol class="rk-list">${list}</ol>
      <div class="over-actions">
        <button class="btn gold" data-act="rematch"><span class="b-main">Revanche</span><span class="b-sub">mêmes joueurs</span></button>
        <button class="btn green" data-act="newgame"><span class="b-main">Nouvelle partie</span><span class="b-sub">changer les réglages</span></button>
      </div>
    </section>
  </main>`;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

let toastTimer = 0;

function toast(html, kind = 'info', ms = 2200) {
  clearTimeout(toastTimer);
  $toast.className = `show ${kind}`;
  $toast.innerHTML = `<div class="toast-box">${html}</div>`;
  toastTimer = setTimeout(hideToast, ms);
}

function hideToast() {
  clearTimeout(toastTimer);
  $toast.className = '';
}

function announce(ev) {
  if (!ev || !game) return;
  const name = esc(game.players[ev.player].name);
  if (ev.type === 'farkle') {
    vibrate([60, 40, 120]);
    toast(
      `${A.spilled()}<p class="t-main">Rien ne marque !</p><p class="t-sub">${ev.points ? `${name} perd ${fmt(ev.points)} points.` : `${name} passe son tour.`}</p>`,
      'farkle',
      2400
    );
  } else if (ev.type === 'hot') {
    vibrate(40);
    toast(`${A.flames()}<p class="t-main">Main chaude !</p><p class="t-sub">Tous les dés ont marqué : relancez-les tous.</p>`, 'hot', 2000);
  } else if (ev.type === 'bank') {
    const p = game.players[ev.player];
    if (ev.reached && game.phase === 'playing') {
      const others = G.lastTurnQueue(game).map((i) => esc(game.players[i].name));
      toast(
        `${A.goblet()}<p class="t-main">${name} atteint ${fmt(game.target)} !</p><p class="t-sub">Dernier tour pour ${others.join(', ')}.</p>`,
        'reached',
        3400
      );
    } else if (game.phase === 'playing') {
      toast(`${A.tankard()}<p class="t-main">${name} encaisse ${fmt(ev.points)}</p><p class="t-sub">Total : ${fmt(p.score)}</p>`, 'bank', 1700);
    }
  }
}

function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* non pris en charge */
  }
}

/* ------------------------------------------------------------------ */
/* Fenêtres                                                            */
/* ------------------------------------------------------------------ */

function openModal(html, cls = '') {
  $modal.innerHTML = `<div class="modal-back" data-act="close"></div>
    <div class="modal-box parchment ${cls}" role="dialog" aria-modal="true">
      <button class="icon-btn modal-x" data-act="close" aria-label="Fermer">${A.icons.close}</button>
      ${html}
    </div>`;
  $modal.hidden = false;
  $modal.querySelector('.modal-x').focus({ preventScroll: true });
}

function closeModal() {
  $modal.hidden = true;
  $modal.innerHTML = '';
}

function openRules() {
  const rows = SCORE_TABLE.map((r) => `<tr><td>${r.what}</td><td>${r.points}</td></tr>`).join('');
  openModal(
    `<h2>Règles de la taverne</h2>
    <div class="rules-cols">
      <div>
        <h3>Le tour</h3>
        <ul>
          <li>Lancez les dés, puis mettez de côté au moins un dé qui marque.</li>
          <li>Relancez le reste… ou encaissez vos points.</li>
          <li>Rien ne marque : les points du tour sont perdus.</li>
          <li>Tous les dés ont marqué : relancez-les tous !</li>
          <li>Les combinaisons comptent dans un même lancer.</li>
        </ul>
        <h3>La fin</h3>
        <ul>
          <li>Dès qu'un joueur atteint l'objectif, ceux qui n'ont pas joué dans la manche ont un dernier tour.</li>
          <li>Le meilleur score gagne ; l'égalité est possible.</li>
        </ul>
      </div>
      <div>
        <h3>Le barème</h3>
        <table class="score-table"><tbody>${rows}</tbody></table>
        <p class="ex">Ex. : quatre 2 = 400, cinq 2 = 800, six 2 = 1 600.</p>
      </div>
    </div>`,
    'rules'
  );
}

function openMenu() {
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  openModal(
    `<h2>La taverne</h2>
    <div class="menu-list">
      <button class="btn green" data-act="close"><span class="b-main">Reprendre la partie</span></button>
      <button class="btn ghost" data-act="rules">${A.icons.book}<span class="b-main">Règles et barème</span></button>
      ${canFull ? `<button class="btn ghost" data-act="fullscreen">${A.icons.full}<span class="b-main">Plein écran</span></button>` : ''}
      <button class="btn red" data-act="ask-quit"><span class="b-main">Abandonner la partie</span></button>
    </div>`,
    'menu'
  );
}

function askQuit() {
  openModal(
    `<h2>Abandonner la partie ?</h2>
    <p class="modal-text">Les scores seront effacés. Les noms et réglages sont gardés pour la prochaine partie.</p>
    <div class="menu-list row">
      <button class="btn ghost" data-act="close"><span class="b-main">Non, continuer</span></button>
      <button class="btn red" data-act="quit"><span class="b-main">Oui, abandonner</span></button>
    </div>`,
    'confirm'
  );
}

/* ------------------------------------------------------------------ */
/* Évènements                                                          */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  const i = Number(el.dataset.i);
  switch (a) {
    case 'keep': act(G.addDie, Number(el.dataset.v)); break;
    case 'unkeep': act(G.removeDie, i); break;
    case 'clear': act(G.clearSelection); break;
    case 'reroll': act(G.keepAndReroll); break;
    case 'bank': act(G.bank); break;
    case 'farkle': act(G.farkle); break;
    case 'undo': undo(); break;
    case 'rules': openRules(); break;
    case 'menu': openMenu(); break;
    case 'close': closeModal(); break;
    case 'ask-quit': askQuit(); break;
    case 'quit': quitToSetup(); break;
    case 'rematch': rematch(); break;
    case 'newgame': quitToSetup(); break;
    case 'fullscreen':
      closeModal();
      document.documentElement.requestFullscreen?.().catch(() => {});
      break;
    case 'starter':
      setup.starter = i;
      saveAndRenderSetup();
      break;
    case 'remove':
      if (setup.names.length > G.MIN_PLAYERS) {
        setup.names.splice(i, 1);
        if (setup.starter >= i && setup.starter > 0) setup.starter--;
        saveAndRenderSetup();
      }
      break;
    case 'add':
      if (setup.names.length < G.MAX_PLAYERS) {
        setup.names.push('');
        saveAndRenderSetup();
        const inputs = $app.querySelectorAll('input.name');
        const last = inputs[inputs.length - 1];
        last?.focus();
        last?.select();
      }
      break;
    case 'opt':
      setup[el.dataset.key] = Number(el.dataset.v);
      saveAndRenderSetup();
      break;
    case 'start':
      startGame();
      break;
  }
});

function saveAndRenderSetup() {
  S.saveSetup(setup);
  renderSetup();
}

// Saisie des noms : enregistrée à la volée, sans redessiner (le clavier reste ouvert).
document.addEventListener('input', (e) => {
  if (!e.target.matches('input.name')) return;
  setup.names[Number(e.target.dataset.i)] = e.target.value;
  S.saveSetup(setup);
  const btn = e.target.parentElement.querySelector('.crown-btn');
  btn?.setAttribute('aria-label', `${e.target.value || e.target.placeholder} commence`);
});

// Le clavier se ferme avec « Entrée / OK », ou en touchant n'importe où ailleurs.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('input.name')) {
    e.preventDefault();
    e.target.blur();
  }
  if (e.key === 'Escape' && !$modal.hidden) closeModal();
});

document.addEventListener('pointerdown', (e) => {
  const active = document.activeElement;
  if (active && active.matches('input') && !e.target.closest('input')) active.blur();
});

document.addEventListener('focusin', (e) => {
  // Un nom déjà saisi est sélectionné : on le remplace en tapant.
  if (e.target.matches('input.name') && e.target.value) e.target.select();
});

document.addEventListener('focusout', (e) => {
  if (!e.target.matches('input.name')) return;
  const i = Number(e.target.dataset.i);
  const clean = e.target.value.trim() ? G.cleanName(e.target.value, i) : '';
  if (clean !== e.target.value) {
    e.target.value = clean;
    setup.names[i] = clean;
    S.saveSetup(setup);
  }
  // iOS laisse parfois la page décalée après la fermeture du clavier.
  setTimeout(() => window.scrollTo(0, 0), 50);
});

$toast.addEventListener('click', hideToast);

/* ------------------------------------------------------------------ */
/* Écran allumé pendant la partie                                      */
/* ------------------------------------------------------------------ */

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') keepAwake(!!game && game.phase === 'playing');
});

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

const saved = S.loadGame();
if (saved) {
  game = saved.game;
  history = saved.history;
}
render();
document.fonts?.ready.then(() => document.body.classList.add('fonts-ok'));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
