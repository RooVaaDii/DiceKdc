// Interface de l'application : écrans, évènements, sauvegarde, annulation.
import * as G from './game.js';
import { SCORE_TABLE } from './rules.js';
import * as A from './art.js';
import * as S from './store.js';
import { Live, newCode, normaliseCode, CODE_RE, inviteUrl } from './live.js';
import qrcode from './vendor/qrcode.mjs';
import { comboFx, bankFx, farkleFx, clearFx, drawFx, burstAt, clearBursts } from './fx.js';
import * as UI from './anim.js';
import * as D3 from './dice3d.js';
import * as BOT from './bot.js';
import { POWERS, COLOR_NAMES, KEEP, RARITIES, RARITY_ORDER, STEAL } from './powers.js';

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
const $modal = document.getElementById('modal');

const DEFAULT_NAMES = ['Aldric', 'Bertille', 'Gauvain', 'Mahaut', 'Perceval', 'Ysolde'];

let game = null; // état de la partie (null = écran de préparation)
let history = []; // états précédents, pour « Annuler »
let setup = normaliseSetup(S.loadSetup());
let quietUntil = 0; // garde l'avertissement « partie mise à jour » à l'écran
let joinToast = false; // annoncer l'arrivée à une table rejointe
let picking = null; // mode pouvoirs : couleur du dé dont on choisit la face
const revealed = new Set(); // cartes de tirage déjà montrées (pour ne jouer leur apparition qu'une fois)
const rarityOf = (id) => POWERS[id].rarity;
// Apparition des cartes, l'une après l'autre : durée de l'animation, instant où la carte se retourne,
// et temps avant la suivante (le légendaire laisse passer sa bannière).
const REVEAL = {
  commun: { dur: 420, mid: 210, slot: 430 },
  peu: { dur: 520, mid: 260, slot: 580 },
  rare: { dur: 820, mid: 400, slot: 950 },
  legend: { dur: 1300, mid: 760, slot: 2900 },
};
let revealTimers = [];
let revealEnd = 0;
const revealPlan = new Map(); // clé de carte -> instant (absolu) où son animation commence
const revealing = () => Date.now() < revealEnd;
function stopReveal() {
  revealTimers.forEach(clearTimeout);
  revealTimers = [];
  revealEnd = 0;
  revealPlan.clear();
  clearBursts();
}
const rarityTag = (id) => `<em class="pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</em>`;
const live = new Live({ onState: onTableState, onChange: onLiveChange });

const fmt = (n) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Noms proposés (texte indicatif) pour les lignes laissées vides. */
function placeholders(names, bots = []) {
  // Chaque ligne garde « son » nom (Aldric, Bertille…) sauf s'il est déjà pris ; les bots ont des noms de taverne.
  const taken = new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean));
  return names.map((n, i) => {
    if (n.trim()) return n.trim();
    const pool = bots[i] ? BOT.BOT_NAMES : [DEFAULT_NAMES[i], ...DEFAULT_NAMES];
    const pick = pool.find((d) => d && !taken.has(d.toLowerCase())) ?? `Joueur ${i + 1}`;
    taken.add(pick.toLowerCase());
    return pick;
  });
}

function normaliseSetup(s) {
  const base = { names: ['', ''], bots: [null, null], starter: 0, target: 2000, diceCount: 6, mode: 'classic', roll: 'real' };
  if (!s || !Array.isArray(s.names)) return base;
  const names = s.names.slice(0, G.MAX_PLAYERS).map(String);
  while (names.length < G.MIN_PLAYERS) names.push('');
  const bots = names.map((_, i) => (BOT.BOT_LEVELS[s.bots?.[i]] ? s.bots[i] : null));
  return {
    names,
    bots,
    starter: Math.min(Math.max(0, s.starter | 0), names.length - 1),
    target: G.TARGETS.includes(s.target) ? s.target : base.target,
    diceCount: G.DICE_COUNTS.includes(s.diceCount) ? s.diceCount : base.diceCount,
    mode: G.MODES.includes(s.mode) ? s.mode : base.mode,
    roll: s.roll === 'app' ? 'app' : 'real',
  };
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/** Enregistre l'état (appareil, parties passées) puis redessine. */
function commit() {
  S.saveGame(game, history);
  if (game?.phase === 'over') {
    S.upsertPast(game);
    S.rememberPlayers(game.players.filter((p) => !p.bot).map((p) => p.name));
  } else if (game?.id) {
    S.removePast(game.id);
  }
  render();
}

function act(fn, ...args) {
  const next = fn(game, ...args);
  if (next === game) return false;
  picking = null;
  history.push(game);
  game = next;
  live.send({ type: 'act', game });
  commit();
  announce(game.last);
  return true;
}

function canUndo() {
  return history.length > 0 || (live.active && live.status === 'online' && live.canUndo);
}

function undo() {
  if (!canUndo()) return;
  // On remonte jusqu'au dernier geste d'un humain (sinon le bot rejouerait aussitôt).
  do {
    if (history.length) game = history.pop();
    live.send({ type: 'undo' });
  } while (history.length && BOT.botToPlay(game));
  hideToast();
  clearFx();
  settleDice();
  commit();
  toast(`<p class="t-main">Action annulée</p>`, 'info', 1100);
}

/** Remplace la partie pour toute la table (nouvelle partie, revanche, abandon). */
function resetGame(next) {
  if (next?.players.some((p) => p.bot)) next = { ...next, host: live.clientId };
  game = next;
  history = [];
  if (game && !live.active) live.join(newCode());
  live.send({ type: 'reset', game });
  commit();
}

function startGame() {
  const names = placeholders(setup.names, setup.bots).map((n, i) => G.cleanName(n, i));
  S.saveSetup(setup);
  S.rememberPlayers(names.filter((_, i) => !setup.bots[i]));
  resetGame(
    G.newGame({ names, bots: setup.bots, starter: setup.starter, target: setup.target, diceCount: setup.diceCount, mode: setup.mode, virtual: setup.roll === 'app' })
  );
}

/** Reprend les joueurs et réglages d'une partie pour préparer la suivante. */
function keepSetupFrom(g) {
  setup = normaliseSetup({ ...setup, names: g.players.map((p) => p.name), bots: g.players.map((p) => p.bot ?? null), target: g.target, diceCount: g.diceCount, starter: g.starter, mode: g.mode ?? 'classic', roll: g.virtual ? 'app' : 'real' });
  S.saveSetup(setup);
}

function quitToSetup() {
  if (game) keepSetupFrom(game);
  closeModal();
  resetGame(null);
}

function rematch() {
  resetGame(G.rematch(game));
}

/* ------------------------------------------------------------------ */
/* Table en direct                                                     */
/* ------------------------------------------------------------------ */

function onTableState(msg, { mine, dropped }) {
  const changed = JSON.stringify(game) !== JSON.stringify(msg.game ?? null);
  if (!changed) {
    if (joinToast) announceJoin();
    return;
  }
  const prev = game;
  game = msg.game ?? null;
  if (!mine) history = [];
  if (game?.current !== prev?.current || game?.phase !== prev?.phase) picking = null;
  if (!game && prev) keepSetupFrom(prev);
  if (msg.op === 'undo') settleDice();
  commit();
  if (joinToast) return announceJoin();
  if (dropped) {
    quietUntil = Date.now() + 2600;
    toast(`<p class="t-main">Partie mise à jour</p><p class="t-sub">Un autre appareil a joué pendant la coupure.</p>`, 'info', 2800);
  } else if (!mine && Date.now() > quietUntil) {
    if (msg.op === 'undo') toast(`<p class="t-main">Action annulée</p>`, 'info', 1100);
    else if (msg.op === 'act' && game?.last) announce(game.last);
    else if (msg.op === 'reset') toast(`<p class="t-main">${game ? 'Nouvelle partie !' : 'Partie abandonnée'}</p>`, 'info', 1800);
  }
}

function announceJoin() {
  joinToast = false;
  toast(
    `<p class="t-main">Table ${live.code}</p><p class="t-sub">${game ? 'Vous suivez la partie en direct.' : 'En attente du lancement de la partie.'}</p>`,
    'info',
    2200
  );
}

function onLiveChange() {
  if (game) {
    render();
  } else {
    const el = $app.querySelector('.table-banner');
    const html = tableBanner();
    if (el) el.outerHTML = html || '<div class="table-banner" hidden></div>';
  }
  const st = $modal.querySelector('#invite-status');
  if (st) st.outerHTML = inviteStatus();
}

function liveLabel() {
  if (!live.active) return '';
  if (live.status === 'online') return plural(Math.max(1, live.peers), 'appareil') + ' connecté' + (live.peers > 1 ? 's' : '');
  if (live.status === 'connecting') return 'Connexion…';
  return 'Hors ligne — la partie continue ici';
}

function inviteStatus() {
  return `<p id="invite-status" class="live-status s-${live.status}"><i></i>${liveLabel()}</p>`;
}

function tableBanner() {
  if (!live.active || game) return '';
  return `<div class="table-banner">
    <p><b>Table ${live.code}</b> · ${live.status === 'online' ? 'en attente du lancement' : liveLabel()}</p>
    <button class="link-btn" data-act="leave">Quitter</button>
  </div>`;
}

function joinTable(raw) {
  const code = normaliseCode(raw);
  if (!CODE_RE.test(code)) {
    const err = $modal.querySelector('.join-err');
    if (err) err.textContent = 'Le code fait 5 caractères (lettres et chiffres).';
    return;
  }
  closeModal();
  if (live.code === code) return;
  joinToast = true;
  live.join(code);
  render();
}

function leaveTable() {
  const code = live.code;
  live.leave();
  closeModal();
  render();
  toast(`<p class="t-main">Table ${code} quittée</p><p class="t-sub">La partie continue sur cet appareil seulement.</p>`, 'info', 2400);
}

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code du lien d'invitation"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fffaf0"/><path d="${d}" fill="#2b1a0e"/></svg>`;
}

function openInvite() {
  if (!live.active) {
    live.join(newCode());
    if (game) live.send({ type: 'reset', game });
  }
  const url = inviteUrl(live.code);
  openModal(
    `<h2>Inviter à la table</h2>
    <div class="invite">
      ${qrSvg(url)}
      <div class="invite-info">
        <p class="invite-help">Les autres scannent ce code ou ouvrent le lien : tout le monde voit la partie en direct et peut jouer.</p>
        <p class="invite-code" aria-label="Code de la table">${live.code}</p>
        ${inviteStatus()}
        <div class="menu-list row">
          ${navigator.share ? `<button class="btn green" data-act="share"><span class="b-main">Partager</span></button>` : ''}
          <button class="btn ghost" data-act="copy"><span class="b-main">Copier le lien</span></button>
        </div>
        <button class="link-btn" data-act="leave">Quitter la table (jouer seul ici)</button>
      </div>
    </div>`,
    'invite-box'
  );
}

function openJoin() {
  openModal(
    `<h2>Rejoindre une table</h2>
    <p class="modal-text">Entrez le code affiché sur l'appareil qui a lancé la partie (ou scannez son QR code).</p>
    <form class="join-form" data-form="join">
      <input class="code-input" name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"
        enterkeyhint="go" placeholder="ABCDE" aria-label="Code de la table">
      <button class="btn gold" type="submit"><span class="b-main">Rejoindre</span></button>
    </form>
    <p class="join-err" role="alert"></p>`,
    'join-box'
  );
}

/* ------------------------------------------------------------------ */
/* Historique                                                          */
/* ------------------------------------------------------------------ */

function openHistory(tab) {
  tab ??= game?.log?.length ? 'game' : 'past';
  const tabs = [
    ['game', 'Cette partie'],
    ['past', 'Parties'],
    ['players', 'Joueurs'],
  ];
  let body = '';
  if (tab === 'game') {
    const log = game?.log ?? [];
    if (!log.length) body = `<p class="empty">Aucun tour joué pour l'instant.</p>`;
    else {
      let round = null;
      body = `<ul class="avg-list">${game.players
        .map((p) => `<li><span>${esc(p.name)}</span><b>${fmt(G.average(p))}</b><small>par tour · ${plural(p.turns, 'tour')}</small></li>`)
        .join('')}</ul><ol class="log">`;
      for (const e of log.slice().reverse()) {
        if (e.r !== round) {
          round = e.r;
          body += `<li class="log-round">Manche ${round}</li>`;
        }
        const name = esc(game.players[e.p]?.name ?? '?');
        if (e.t === 'steal') {
          body += `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">vole ${esc(game.players[e.from]?.name ?? '?')}</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`;
          continue;
        }
        body +=
          e.t === 'bank'
            ? `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">${e.save ? `sauvé (${esc(POWERS[e.save]?.short ?? '')})` : 'encaisse'}</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`
            : `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">rien ne marque</span><span class="lg-pts down">${e.pts ? '−' + fmt(e.pts) : '0'}</span><span class="lg-total">${fmt(e.total)}</span></li>`;
      }
      body += '</ol>';
    }
  } else if (tab === 'past') {
    const past = S.loadPast();
    if (!past.length) body = `<p class="empty">Les parties terminées s'afficheront ici.</p>`;
    else {
      body =
        '<ol class="past">' +
        past
          .map((g) => {
            const date = new Date(g.endedAt || g.at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
            const ranked = g.players.map((p, i) => ({ ...p, win: g.winners?.includes(i) })).sort((a, b) => b.score - a.score);
            return `<li class="past-game">
              <p class="pg-head"><span>${date}</span><span>${g.mode === 'powers' ? 'pouvoirs · ' : ''}objectif ${fmt(g.target)} · ${g.diceCount} dés</span></p>
              <p class="pg-players">${ranked
                .map((p) => `<span class="${p.win ? 'win' : ''}">${p.win ? A.crown('mini') : ''}${esc(p.name)} <b>${fmt(p.score)}</b></span>`)
                .join('')}</p>
            </li>`;
          })
          .join('') +
        '</ol><button class="link-btn" data-act="clear-past">Effacer l\'historique des parties</button>';
    }
  } else {
    const past = S.loadPast();
    const roster = S.loadRoster();
    if (!roster.length) body = `<p class="empty">Les joueurs de vos parties seront retenus ici.</p>`;
    else {
      body =
        '<ol class="roster-list">' +
        roster
          .map((name) => {
            let played = 0;
            let wins = 0;
            let best = 0;
            let total = 0;
            let pts = 0;
            let turns = 0;
            for (const g of past) {
              const i = g.players.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
              if (i < 0) continue;
              const pl = g.players[i];
              played++;
              if (g.winners?.includes(i)) wins++;
              best = Math.max(best, pl.bestTurn || 0);
              total += pl.score;
              if (pl.turns) {
                pts += pl.score;
                turns += pl.turns;
              }
            }
            const avg = [];
            if (played) avg.push(`score moyen ${fmt(Math.round(total / played))}`);
            if (turns) avg.push(`${fmt(Math.round(pts / turns))} par tour`);
            return `<li class="rs-row">
              <span class="rs-name">${esc(name)}</span>
              <span class="rs-stats">${plural(played, 'partie')} · ${plural(wins, 'victoire')}${best ? ` · meilleur tour ${fmt(best)}` : ''}${avg.length ? `<br>moyenne : ${avg.join(' · ')}` : ''}</span>
              <button class="icon-btn danger" data-act="forget" data-name="${esc(name)}" aria-label="Oublier ${esc(name)}">${A.icons.trash}</button>
            </li>`;
          })
          .join('') +
        '</ol>';
    }
  }
  openModal(
    `<h2>Historique</h2>
    <div class="tabs" role="tablist">${tabs
      .map(([k, label]) => `<button role="tab" data-act="hist-tab" data-tab="${k}" aria-selected="${k === tab}">${label}</button>`)
      .join('')}</div>
    <div class="hist-body">${body}</div>`,
    'history'
  );
}

function addFromRoster(name) {
  const empty = setup.names.findIndex((n, i) => !n.trim() && !setup.bots[i]);
  if (empty >= 0) setup.names[empty] = name;
  else if (setup.names.length < G.MAX_PLAYERS) {
    setup.names.push(name);
    setup.bots.push(null);
  }
  else return toast(`<p class="t-main">6 joueurs au plus</p>`, 'info', 1400);
  saveAndRenderSetup();
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

function render() {
  if (!game) renderSetup();
  else if (game.phase === 'over') renderOver();
  else if (game.phase === 'draft') renderDraft();
  else renderGame();
  keepAwake(!!game && game.phase !== 'over');
  scheduleBot();
}

/* ---------- Bots ---------- */

let botTimer = 0;
let botFor = null;

/** Temps avant le prochain geste d'un bot : laisser voir les dés rouler et les animations finir. */
function botDelay(g) {
  const now = Date.now();
  const air = Math.max(0, ...flying.values()) - now;
  if (g.phase === 'draft') return Math.max(1100, revealEnd - now + 900);
  const type = g.last?.type;
  const base =
    type === 'bank' || type === 'farkle' || type === 'steal' || type === 'draft-done' ? 2700
    : type === 'keep' || type === 'hot' ? (g.last.combos?.some((c) => c.dice.length >= 3) ? 2200 : 900)
    : type === 'roll' || type === 'power' || type === 'rescue' ? 700
    : 650;
  return Math.max(base, air + 650);
}

/** Si c'est à un bot de jouer, il joue son prochain geste après un temps. */
function scheduleBot() {
  if (botTimer && botFor === game) return;
  clearTimeout(botTimer);
  botTimer = 0;
  botFor = null;
  if (!game || !BOT.botToPlay(game)) return;
  // Un seul appareil fait jouer les bots (celui qui a lancé la partie) ; les autres prennent le relais s'il se tait.
  const host = !game.host || game.host === live.clientId || !live.active;
  botFor = game;
  botTimer = setTimeout(() => {
    botTimer = 0;
    if (game !== botFor) return scheduleBot();
    botFor = null;
    // une fenêtre ouverte (règles, menu…) : le bot attend qu'on la ferme
    if (!$modal.hidden) {
      botTimer = setTimeout(scheduleBot, 800);
      return;
    }
    const m = BOT.nextMove(game);
    if (!m) return;
    const args = m.fn.startsWith('draft') ? [...m.args, Math.random] : m.args;
    if (!act(G[m.fn], ...args)) act(G.farkle);
  }, botDelay(game) + (host ? 0 : 8000));
}

// Zones qui défilent : on garde leur position d'un rendu à l'autre du même écran (sinon un clic ramène en haut).
const SCROLLERS = ['.setup', '.p-list', '.pw-cards', '.rk-list', '.hist-body'];
function setApp(html) {
  const screenOf = (el) => el?.className.split(' ')[1];
  const before = screenOf($app.firstElementChild);
  const kept = SCROLLERS.map((sel) => $app.querySelector(sel)?.scrollTop ?? 0);
  $app.innerHTML = html;
  if (screenOf($app.firstElementChild) !== before) {
    $app.firstElementChild?.classList.add('screen-in');
    return;
  }
  SCROLLERS.forEach((sel, i) => {
    const el = kept[i] && $app.querySelector(sel);
    if (el) el.scrollTop = kept[i];
  });
}

/* ---------- Préparation ---------- */

function renderSetup() {
  D3.stopDice();
  const n = setup.names.length;
  const ph = placeholders(setup.names, setup.bots);
  const hasBots = setup.bots.some(Boolean);
  const rows = setup.names
    .map(
      (value, i) => [value, ph[i]]
    )
    .map(
      ([value, name], i) => `
      <li class="p-row ${setup.starter === i ? 'is-starter' : ''} ${setup.bots[i] ? 'is-bot' : ''}">
        <button class="crown-btn" data-act="starter" data-i="${i}" aria-pressed="${setup.starter === i}"
          aria-label="${esc(name)} commence">${A.crown()}</button>
        <input class="name" data-i="${i}" value="${esc(value)}" placeholder="${esc(name)}" maxlength="18" enterkeyhint="done"
          autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur ${i + 1}">
        ${setup.bots[i] ? `<button class="bot-lvl" data-act="bot-level" data-i="${i}" aria-label="Tempérament du bot : ${BOT.BOT_LEVELS[setup.bots[i]].label} (toucher pour changer)">${A.botIcon()}<span>${BOT.BOT_LEVELS[setup.bots[i]].label}</span></button>` : ''}
        <button class="icon-btn danger" data-act="remove" data-i="${i}" ${n <= G.MIN_PLAYERS ? 'disabled' : ''}
          aria-label="Retirer ${esc(name)}">${A.icons.trash}</button>
      </li>`
    )
    .join('');

  const seg = (key, values, label, names = null) => `
    <div class="seg" role="radiogroup" aria-label="${label}">
      ${values
        .map((v, k) => {
          const forced = key === 'roll' && hasBots; // les bots lancent les dés de l'app
          const on = (forced ? 'app' : setup[key]) === v;
          return `<button role="radio" data-act="opt" data-key="${key}" data-v="${v}" aria-checked="${on}" ${forced && !on ? 'disabled' : ''}>${names ? names[k] : key === 'target' ? fmt(v) : v}</button>`;
        })
        .join('')}
    </div>`;

  setApp(`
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
      ${
        n < G.MAX_PLAYERS
          ? `<div class="add-row">
        <button class="btn ghost add" data-act="add">${A.icons.plus}<span>Un joueur</span></button>
        <button class="btn ghost add add-bot" data-act="add-bot">${A.botIcon()}<span>Un bot</span></button>
      </div>`
          : ''
      }
      ${rosterChips()}
    </section>
    <section class="card parchment options" aria-label="Réglages">
      ${tableBanner() || '<div class="table-banner" hidden></div>'}
      <div class="opt mode-opt">
        <h2>Jeu</h2>${seg('mode', G.MODES, 'Mode de jeu', ['Classique', `${A.powerIcon('fou', 'seg-ico')}Pouvoirs`])}
        <div class="roll-opt"><h3>Les dés</h3>${seg('roll', ['real', 'app'], 'Qui lance les dés', [`Mes vrais dés`, `${A.die(5, 'seg-die')}Dans l'app`])}</div>
        ${hasBots ? `<p class="hint mode-hint">Les bots jouent avec les dés de l'app : toute la table aussi.</p>` : ''}
        ${setup.mode === 'powers' ? `<p class="hint mode-hint">Chacun tire 5 pouvoirs et en garde 3, attachés à des dés de couleur. <button class="link-btn" data-act="powers-rules">Les pouvoirs</button></p>` : ''}
      </div>
      <div class="opt-row">
        <div class="opt"><h2>Objectif</h2>${seg('target', G.TARGETS, 'Objectif de points')}</div>
        <div class="opt"><h2>Dés</h2>${seg('diceCount', G.DICE_COUNTS, 'Nombre de dés')}</div>
      </div>
      <button class="btn gold start" data-act="start">À vos dés !</button>
      <div class="setup-links">
        ${live.active ? '' : `<button class="link-btn" data-act="join">${A.icons.people}<span>Rejoindre une table</span></button>`}
        <button class="link-btn" data-act="history">${A.icons.scroll}<span>Historique</span></button>
        <button class="link-btn" data-act="rules">${A.icons.book}<span>Règles</span></button>
      </div>
    </section>
  </main>`);
}

function rosterChips() {
  if (setup.names.length >= G.MAX_PLAYERS) return '';
  const used = new Set(placeholders(setup.names).map((n) => n.trim().toLowerCase()));
  const free = S.loadRoster().filter((n) => !used.has(n.toLowerCase())).slice(0, 8);
  if (!free.length) return '';
  return `<div class="roster" aria-label="Joueurs habitués">
    <span class="roster-label">Habitués :</span>
    ${free.map((n) => `<button class="chip" data-act="roster" data-name="${esc(n)}">${A.icons.plus}${esc(n)}</button>`).join('')}
  </div>`;
}

/* ---------- Partie ---------- */

/** Garde un dé : s'il rejoint la sélection, il vole du pavé jusqu'au plateau. */
function flyKeep(el, doIt) {
  const svg = el.querySelector('.die');
  const from = svg?.getBoundingClientRect();
  const html = svg?.outerHTML;
  const before = game?.turn.selection.length ?? 0;
  if (!doIt() || !game || game.turn.selection.length <= before) return;
  const kept = $app.querySelectorAll('.tray .kept');
  UI.flyDie(html, from, kept[kept.length - 1]);
}

// Ce qui a changé depuis le dernier rendu de la partie (pour animer seulement la nouveauté).
let seen = null;
function animateChanges(g) {
  const prev = seen && seen.id === g.id ? seen : null;
  const main = $app.querySelector('.game');
  if (!main) return;
  const turnKey = `${g.current}:${g.round}`;
  if (!prev || prev.turnKey !== turnKey) main.classList.add('turn-new');
  if (prev) {
    g.players.forEach((p, i) => {
      if (p.score !== prev.scores[i]) {
        const row = main.querySelectorAll('.pl')[i];
        row?.classList.add(p.score > prev.scores[i] ? 'score-up' : 'score-down');
        UI.countUp(row?.querySelector('.pl-score'), prev.scores[i], p.score, 900);
      }
    });
    if (g.turn.points > prev.points && prev.turnKey === turnKey) {
      main.querySelector('.turn-pts')?.classList.add('pts-up');
      UI.countUp(main.querySelector('.tp-val'), prev.points, g.turn.points, 600);
    }
    const aside = g.turn.aside?.length ?? 0;
    if (aside > prev.aside && prev.turnKey === turnKey) {
      const full = [...main.querySelectorAll('.slot.full')];
      const added = (g.turn.aside?.at(-1)?.dice.length ?? 0);
      full.slice(-added).forEach((el, k) => {
        el.classList.add('slot-new');
        el.style.animationDelay = `${k * 70}ms`;
      });
    }
  }
  seen = { id: g.id, turnKey, scores: g.players.map((p) => p.score), points: g.turn.points, aside: g.turn.aside?.length ?? 0 };
}

/** Barème affiché sur le parchemin de droite (grand écran) : dés d'exemple, nom, points. */
const BAREME = [
  [[1], 'Un', '100'],
  [[5], 'Cinq', '50'],
  [[1, 1, 1], 'Trois 1', '1 000'],
  [[4, 4, 4], 'Brelan', 'N × 100'],
  [[4, 4, 4, 4], 'Carré', '× 2'],
  [[4, 4, 4, 4, 4], 'Cinq dés', '× 4'],
  [[4, 4, 4, 4, 4, 4], 'Six dés', '× 8'],
  [[1, 2, 3, 4, 5], 'Suite', '500'],
  [[2, 3, 4, 5, 6], 'Suite', '750'],
  [[1, 2, 3, 4, 5, 6], 'Suite', '1 500'],
];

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
  const powered = G.isPowers(g);
  A.setBone(!powered);
  if (picking !== null && !G.colorFree(g, picking)) picking = null;
  const dieOf = (d) => (typeof d === 'number' ? A.die(d) : A.die(d.v, G.powerOf(g, g.current, d.c) ? 'powered' : '', A.DIE_STYLES[d.c]));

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
        <span class="pl-mark">${A.playerShield(i, p.name, 'pl-shield')}${i === g.starter ? A.crown('mini pl-crown') : ''}${isCur ? A.flames('mini pl-flame') : ''}</span>
        <span class="pl-name">${p.bot ? A.botIcon('pl-bot') : ''}${esc(p.name)}${badge}</span>
        <span class="pl-score">${fmt(p.score)}</span>
        <span class="pl-bar">${A.rowGauge(pct, isCur ? (g.turn.points / g.target) * 100 : 0)}</span>
      </li>`;
    })
    .join('');

  const status = g.finalRound
    ? `<span class="status final">Dernier tour !</span>`
    : `<span class="status">Manche ${g.round}</span>`;


  const virtual = !!g.virtual;
  const roll = virtual ? t.roll : null;
  const dead = virtual && roll && !G.rollScores(g);
  let tray;
  if (virtual) {
    tray = virtualTray(g, roll, dead, info, sel, valid, powered);
  } else if (!sel.length) {
    const what =
      t.rolls === 0
        ? `Lancez vos ${plural(t.diceLeft, 'dé')}`
        : t.diceLeft === g.diceCount
          ? `Main chaude ! Relancez les ${t.diceLeft} dés`
          : `Relancez ${t.diceLeft === 1 ? 'le dernier dé' : `les ${t.diceLeft} dés`}`;
    tray = `<div class="tray-empty">
        <p class="tray-what">${what}</p>
        <p class="tray-how">${powered ? 'puis touchez chaque dé gardé (sa couleur), et sa face.' : 'puis touchez ci-dessous les dés que vous gardez.'}</p>
      </div>`;
  } else {
    const dead = info.dead.slice();
    const diceHtml = sel
      .map((v, i) => {
        const k = dead.indexOf(typeof v === 'number' ? v : v.v);
        const isDead = !valid && k >= 0;
        if (isDead) dead.splice(k, 1);
        const val = typeof v === 'number' ? v : v.v;
        const colorName = typeof v === 'number' ? '' : ` ${COLOR_NAMES[v.c]}`;
        return `<button class="kept ${isDead ? 'dead' : ''}" data-act="unkeep" data-i="${i}" aria-label="Retirer le ${val}${colorName}">${dieOf(v)}</button>`;
      })
      .join('');
    const detail = valid
      ? `<p class="sel-pts">+${fmt(info.points)}</p><p class="sel-combos">${info.combos.map((c) => esc(c.label)).join(' · ')}</p>${
          info.tags?.length ? `<p class="sel-tags">✦ ${info.tags.map(esc).join(' · ')}</p>` : ''
        }`
      : `<p class="sel-pts bad">${info.points ? '+' + fmt(info.points) : '0'}</p>
         <p class="sel-combos bad">${deadMessage(info.dead)}</p>`;
    tray = `<div class="tray-dice">${diceHtml}</div><div class="tray-detail">${detail}</div>
      <button class="icon-btn clear" data-act="clear" aria-label="Vider la sélection">${A.icons.close}</button>`;
  }

  // dés mis de côté ce tour : rangés dans les cases sous le tapis (une case par dé)
  const aside = t.aside ?? [];
  let keptDice = aside.flatMap((grp) => grp.dice.map((v, k) => ({ v, c: grp.colors ? grp.colors[k] : null })));
  if (keptDice.length > g.diceCount) keptDice = keptDice.slice(keptDice.length - (keptDice.length % g.diceCount || g.diceCount));
  const slots = Array.from({ length: g.diceCount }, (_, i) => {
    const d = keptDice[i];
    return d
      ? `<span class="slot full">${d.c == null ? A.die(d.v) : A.die(d.v, '', A.DIE_STYLES[d.c])}</span>`
      : `<span class="slot"></span>`;
  }).join('');
  if (picking !== null) {
    const pw = G.powerOf(g, g.current, picking);
    const keptHtml = sel.length ? `<div class="tray-dice">${sel.map((d) => `<span class="kept">${dieOf(d)}</span>`).join('')}</div>` : '';
    tray = `${keptHtml}<div class="tray-pick">
        <p class="tray-what">Dé ${COLOR_NAMES[picking]} : quelle face ?</p>
        ${pw ? `<p class="tray-how pw-how">${A.powerIcon(pw.id, 'inline')}<b>${esc(POWERS[pw.id].name)}</b> — ${esc(POWERS[pw.id].desc)}</p>` : ''}
      </div>
      <button class="icon-btn clear" data-act="pick-cancel" aria-label="Choisir un autre dé">${A.icons.close}</button>`;
  }
  tray = virtual ? tray : `<div class="tray-main">${tray}</div>`;

  let pad = '';
  if (virtual) {
    D3.prepareDice();
  } else if (!powered) {
    pad = [1, 2, 3, 4, 5, 6]
      .map((v) => `<button class="pad-die" data-act="keep" data-v="${v}" ${full ? 'disabled' : ''} aria-label="Garder un ${v}">${A.die(v)}</button>`)
      .join('');
  } else if (picking !== null) {
    pad = [1, 2, 3, 4, 5, 6]
      .map((v) => `<button class="pad-die" data-act="keep" data-v="${v}" data-c="${picking}" aria-label="Face ${v}">${A.die(v, '', A.DIE_STYLES[picking])}</button>`)
      .join('');
  } else {
    pad = Array.from({ length: g.diceCount }, (_, c) => {
      const pw = G.powerOf(g, g.current, c);
      const free = G.colorFree(g, c);
      const spent = pw && G.powerSpent(g, g.current, pw.id);
      return `<button class="pad-die pick ${pw ? 'has-pw' : ''} ${spent ? 'spent' : ''}" data-act="pick" data-c="${c}" ${free ? '' : 'disabled'}
        aria-label="Dé ${COLOR_NAMES[c]}${pw ? ` (${POWERS[pw.id].short})` : ''}">${A.blankDie(c, '', pw ? A.powerGlyph(pw.id) : '')}${
          pw ? `<span class="pad-pw r-${rarityOf(pw.id)}">${POWERS[pw.id].short}</span>` : ''
        }</button>`;
    }).join('');
  }

  const rerollLabel = allScored
    ? `<span class="b-main">Tout relancer</span><span class="b-sub">${after} dés</span>`
    : `<span class="b-main">Relancer</span><span class="b-sub">${valid ? plural(after, 'dé') : '—'}</span>`;

  // Grand écran couché : le joueur enluminé à gauche, le barème sur parchemin à droite.
  const sides = `
    <aside class="side side-l" aria-hidden="true">
      <div class="side-top rinc"></div>
      <div class="side-mini">${A.playerShield(g.current, cur.name, 'side-shield')}</div>
      <p class="side-name"><span>${esc(cur.name)}</span></p>
      <p class="side-coin"><i class="coin-ico"></i><span>${t.points ? '+' + fmt(t.points) : '0'}</span></p>
      <div class="side-rinc rinc"></div>
    </aside>
    <aside class="side side-r" aria-label="Barème">
      <div class="side-top rinc"></div>
      <div class="side-parch">
        <h2 class="side-h"><span class="lettrine">S</span>cores</h2>
        <ul class="bareme">${BAREME.map(([dice, label, pts], i) => `<li class="${i === 2 || i === 7 ? 'sep' : ''}"><span class="bm-dice">${dice.map((v) => A.die(v, 'bm-die', A.DIE_STYLES[2])).join('')}</span><span class="bm-label">${label}</span><b>${pts}</b></li>`).join('')}</ul>
        <div class="side-rinc"></div>
      </div>
    </aside>`;

  setApp(`
  <main class="screen game players-${n} ${cur.bot ? 'bot-turn' : ''} ${powered ? 'mode-powers' : ''} ${virtual ? 'mode-virtual' : ''} ${picking !== null ? 'is-picking' : ''}">
    ${tabsBar('play')}
    ${sides}

    <section class="board band" aria-label="Scores">
      <p class="band-round"><span class="band-ribbon">${status}</span><span class="target">Objectif ${fmt(g.target)}</span></p>
      <ol class="pl-list">${board}</ol>
    </section>

    <section class="turn" aria-label="Tour de ${esc(cur.name)}">
      <div class="turn-head">
        <div class="who">
          <span class="who-label">${cur.bot ? `Le bot ${BOT.BOT_LEVELS[cur.bot]?.label.toLowerCase() ?? ''} joue` : 'Au tour de'}</span>
          <h1 class="who-name">${esc(cur.name)}</h1>
        </div>
        <div class="turn-pts" aria-label="Points du tour">
          <span class="tp-label">Ce tour</span>
          <span class="tp-val">${fmt(t.points)}</span>
        </div>
        ${powered ? powerChips(g, g.current) : ''}
      </div>

      <div class="tray ${sel.length ? (valid ? 'ok' : 'bad') : 'empty'} ${aside.length ? 'has-aside' : ''}"><span class="pouch" aria-hidden="true"></span>${tray}</div>

      <div class="slots" aria-label="${plural(keptDice.length, 'dé')} mis de côté">${slots}</div>

      ${virtual ? '' : `<div class="pad" role="group" aria-label="Dés à garder">${pad}</div>`}

      <div class="actions ${virtual ? (dead ? 'is-dead' : 'is-live') : 'is-real'}">
        <button class="btn ink undo" data-act="undo" ${canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">
          ${A.icons.undo}<span class="b-main">Reprendre</span>
        </button>
        <button class="btn red farkle ${dead ? 'urge' : ''}" data-act="farkle" ${virtual && !dead ? 'disabled' : ''}>
          <span class="b-main">Rien ne marque</span><span class="b-sub">${t.points ? `perd ${fmt(t.points)}` : 'tour perdu'}</span>
        </button>
        <button class="btn green reroll ${allScored ? 'hot' : ''}" data-act="reroll" ${valid ? '' : 'disabled'}>${rerollLabel}</button>
        <button class="btn gold bank" data-act="bank" ${valid ? '' : 'disabled'}>
          <span class="b-main">Encaisser</span><span class="b-sub">${valid ? `+${fmt(pending)}` : 'gardez un dé'}</span>
        </button>
      </div>
    </section>
  </main>`);
  animateChanges(g);
  throwFresh();
}

/* ---------- Dés de l'app ---------- */

let shownRoll = null; // dernier lancer affiché : un nouveau lancer (ou un dé changé) roule à l'écran
let toThrow = []; // dés à lancer après le rendu
const flying = new Map(); // dé en l'air (couleur → fin du vol) : reste caché si l'écran se redessine
// Dés éparpillés sur la table : place de chaque dé (px dans la table), taille, dimensions de la table.
let spread = { key: '', W: 0, H: 0, s: 0, pos: new Map() };
const spreads = new Map(); // lancers déjà vus (clé + dés) → leur éparpillement, pour les retrouver après « Annuler »
let restoring = false; // le prochain rendu vient d'une annulation : on repose les dés sans les relancer

/** Annulation : on coupe le lancer en cours et la poussière ; le lancer rendu sera reposé tel quel. */
function settleDice() {
  D3.stopDice();
  flying.clear();
  toThrow = [];
  UI.clearLayer();
  restoring = true;
}

function rollPad(g, roll, dead, bad = new Set()) {
  if (!roll) {
    return `<button class="btn gold roll-btn" data-act="roll">
      <span class="rb-dice">${A.die(5, 'roll-ico', A.DIE_STYLES[2])}${A.die(3, 'roll-ico', A.DIE_STYLES[0])}</span>
      <span class="rb-text"><span class="b-main">Lancer les dés</span><span class="b-sub">${plural(g.turn.diceLeft, 'dé')} dans le cornet</span></span>
    </button>`;
  }
  const key = `${g.id}:${g.current}:${g.round}:${g.turn.rolls}:${g.turn.hotDice}`;
  const sig = roll.map((d) => `${d.c}:${d.v}`);
  const full = `${key}|${sig.join(',')}`;
  const back = restoring && spreads.get(full);
  restoring = false;
  if (back) {
    // retour arrière : les dés reprennent leur place, sans rouler
    spread = back;
    toThrow = [];
  } else {
    const prev = shownRoll && shownRoll.key === key ? shownRoll.dice : null;
    // Lancer neuf : tous les dés roulent. Même lancer retouché (pouvoir) : seulement les dés changés.
    toThrow = roll.filter((d) => !prev || !prev.includes(`${d.c}:${d.v}`)).map((d) => d.c);
    const keep = spread.key === key ? spread.pos : new Map();
    if (spread.full !== full) {
      spread = { key, full, W: spread.key === key ? spread.W : 0, H: spread.key === key ? spread.H : 0, s: 0, pos: new Map(keep) };
      spreads.set(full, spread);
      if (spreads.size > 40) spreads.delete(spreads.keys().next().value);
    }
    toThrow.forEach((c) => spread.pos.delete(c));
  }
  shownRoll = { key, dice: sig };
  const chosen = new Set(G.selectionColors(g));
  const powered = G.isPowers(g);
  return roll
    .map((d) => {
      const pw = powered ? G.powerOf(g, g.current, d.c) : null;
      const at = spread.pos.get(d.c);
      const hidden = !at || toThrow.includes(d.c) || (flying.get(d.c) ?? 0) > Date.now();
      return `<button class="pad-die rolled ${chosen.has(d.c) ? 'chosen' : ''} ${bad.has(d.c) ? 'bad' : ''} ${hidden ? 'throwing' : ''} ${dead ? 'dead' : ''}" data-act="toggle-roll" data-c="${d.c}" data-v="${d.v}"${at ? ` style="${dieSpot(at)}"` : ''}
        aria-pressed="${chosen.has(d.c)}" aria-label="${d.v} ${COLOR_NAMES[d.c]}${pw ? ` (${POWERS[pw.id].short})` : ''}">${A.die(d.v, pw ? 'powered' : '', A.DIE_STYLES[d.c])}${
          pw ? `<span class="pad-pw r-${rarityOf(pw.id)}">${POWERS[pw.id].short}</span>` : ''
        }</button>`;
    })
    .join('');
}

/** Dés de l'app : le tapis est la table. Les dés y roulent et y restent ; on touche ceux qu'on garde. */
function virtualTray(g, roll, dead, info, sel, valid, powered) {
  const t = g.turn;
  const bot = g.players[g.current].bot ? esc(g.players[g.current].name) : null;
  if (!roll) {
    shownRoll = null;
    restoring = false;
    return `<div class="tray-main tray-empty roll-zone">
      <p class="tray-what">${bot ? `${bot} prend le cornet…` : t.rolls === 0 ? 'À vous de lancer !' : 'Lancez les dés'}</p>
      ${rollPad(g, null, false)}
    </div>`;
  }
  let line;
  if (!sel.length) {
    line = dead
      ? `<p class="tray-tip bad"><b>Rien ne marque !</b> ${
          powered && hasPlayablePower(g) ? 'Un pouvoir peut encore vous sauver.' : t.points ? `${fmt(t.points)} points s'envolent.` : 'Le tour est perdu.'
        }</p>`
      : bot
        ? `<p class="tray-tip"><b>${bot}</b> <span>réfléchit…</span></p>`
        : `<p class="tray-tip">Touchez les dés à garder <span>· ${t.rolls === 0 ? 'un 1, un 5, ou une combinaison' : 'puis relancez ou encaissez'}</span></p>`;
  } else {
    line = valid
      ? `<p class="tray-tip"><b class="sel-pts">+${fmt(info.points)}</b> <span class="sel-combos">${info.combos.map((c) => esc(c.label)).join(' · ')}${
          info.tags?.length ? ` · ✦ ${info.tags.map(esc).join(' · ')}` : ''
        }</span></p>`
      : `<p class="tray-tip bad"><b class="sel-pts">${info.points ? '+' + fmt(info.points) : '0'}</b> <span>${deadMessage(info.dead)}</span></p>`;
    line += `<button class="icon-btn clear" data-act="clear" aria-label="Vider la sélection">${A.icons.close}</button>`;
  }
  // dés choisis qui ne marquent pas : cerclés de rouge
  const deadVals = valid ? [] : info.dead.slice();
  const bad = new Set();
  for (const d of sel) {
    const k = deadVals.indexOf(d.v);
    if (k >= 0) {
      deadVals.splice(k, 1);
      bad.add(d.c);
    }
  }
  return `<div class="tray-table" role="group" aria-label="Dés lancés">${rollPad(g, roll, dead, bad)}</div><div class="tray-line">${line}</div>`;
}

/** Place d'un dé sur la table (le dessin du dé a une marge de 6 % : la boîte est un peu plus grande). */
function dieSpot({ x, y, psi }) {
  const b = spread.s / 0.88;
  return `left:${(x - b / 2).toFixed(1)}px;top:${(y - b / 2).toFixed(1)}px;width:${b.toFixed(1)}px;rotate:${psi}deg`;
}

/** Après le rendu : lance les dés neufs (physique + canevas), et place les dés sans place. */
function throwFresh() {
  const list = toThrow;
  toThrow = [];
  const table = $app.querySelector('.tray-table');
  if (!table) return;
  const W = table.clientWidth;
  const H = table.clientHeight;
  if (!W || !H) return;
  // la table a changé de taille (rotation de l'écran) : on garde l'éparpillement, à l'échelle
  if (spread.W && (Math.abs(spread.W - W) > 2 || Math.abs(spread.H - H) > 2)) {
    for (const p of spread.pos.values()) {
      p.x *= W / spread.W;
      p.y *= H / spread.H;
    }
  }
  spread.W = W;
  spread.H = H;
  spread.s = D3.dieSize(W, H);
  const els = [...table.querySelectorAll('.pad-die.rolled')];
  const dice = els.map((el) => {
    const c = +el.dataset.c;
    const at = spread.pos.get(c);
    return at ? { c, v: +el.dataset.v, ...at, fixed: true } : { c, v: +el.dataset.v };
  });
  if (dice.every((d) => d.fixed)) {
    els.forEach((el) => el.setAttribute('style', dieSpot(spread.pos.get(+el.dataset.c))));
    return;
  }
  const sim = D3.simulate({ W, H, s: spread.s, dice });
  sim.dice.forEach((d) => spread.pos.set(d.c, { x: d.x, y: d.y, psi: d.psi }));
  els.forEach((el) => el.setAttribute('style', dieSpot(spread.pos.get(+el.dataset.c))));
  const shown = (c) => $app.querySelector(`.pad-die[data-c="${c}"]`)?.classList.remove('throwing');
  const thrown = sim.dice.filter((d) => list.includes(d.c));
  sim.dice.filter((d) => !list.includes(d.c)).forEach((d) => shown(d.c));
  if (!thrown.length || !D3.diceReady() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    D3.prepareDice();
    return thrown.forEach((d) => shown(d.c));
  }
  const r = table.getBoundingClientRect();
  const ms = D3.play({
    sim: { ...sim, dice: thrown },
    s: spread.s,
    ox: r.left,
    oy: r.top,
    onImpact: (x, y, f) => f > 0.35 && UI.puff(x, y + spread.s * 0.3),
    onDone: () => thrown.forEach((d) => {
      flying.delete(d.c);
      shown(d.c);
    }),
  });
  thrown.forEach((d) => flying.set(d.c, Date.now() + ms));
}

/* ---------- Tirage des pouvoirs ---------- */

function renderDraft() {
  const g = game;
  const d = g.draft;
  const p = g.players[d.player];
  const k = (d.player - g.starter + g.players.length) % g.players.length;
  const now = Date.now();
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
        fresh.push(id);
        plan[id] = { at: t + R.mid };
        revealPlan.set(key, now + t);
        t += R.slot;
      }
      // Carte en cours d'apparition (même après un redessin) : l'animation reprend où elle en est.
      const start = revealPlan.get(key);
      const anim = start !== undefined && now < start + R.mid + 3300;
      const flip = anim ? `style="--delay:${start - now}ms;--dur:${R.dur}ms;--mid:${R.mid}ms"` : '';
      return `<div class="pw-card r-${P.rarity} ${on ? 'on' : ''} ${anim ? 'flip' : ''}" ${flip} data-act="draft-mark" data-id="${id}" role="button" tabindex="0" aria-pressed="${on}">
        <span class="pw-art">${on ? A.blankDie(c, 'card-die', A.powerGlyph(id)) : A.powerIcon(id, 'card-ico')}</span>
        <span class="pw-text">
          <span class="pw-name">${esc(P.name)}</span>${rarityTag(id)}
          <span class="pw-desc">${esc(P.desc)}</span>
        </span>
        ${anim ? `<span class="pw-back" aria-hidden="true">${A.powerIcon('fortune', 'back-ico')}</span>` : ''}
        ${
          on
            ? `<button class="pw-color" data-act="draft-color" data-id="${id}" aria-label="Changer de dé">dé ${COLOR_NAMES[c]} <small>changer</small></button>`
            : `<span class="pw-take">garder</span>`
        }
      </div>`;
    })
    .join('');
  const left = KEEP - d.marks.length;
  const canReroll = G.canDraftReroll(g);
  setApp(`
  <main class="screen draft ${p.bot ? 'bot-turn' : ''}">
    <header class="topbar">
      <button class="icon-btn" data-act="undo" ${canUndo() ? '' : 'disabled'} aria-label="Annuler">${A.icons.undo}</button>
      <p class="topinfo"><span class="status">Tirage des pouvoirs</span><span class="target">joueur ${k + 1} sur ${g.players.length}</span></p>
      ${liveButton()}
      <button class="icon-btn" data-act="menu" aria-label="Menu">${A.icons.menu}</button>
    </header>
    <section class="draft-head">
      <h1 class="who-name">${esc(p.name)}</h1>
      <p class="draft-hint">${
        left ? `Gardez encore ${plural(left, 'pouvoir')}.` : 'Vos 3 dés pipés sont prêts.'
      } ${G.rerollsLeft(g) ? `Verrouillez-en 1 ou 2 pour relancer les autres (${G.rerollsLeft(g) > 1 ? `${G.rerollsLeft(g)} relances` : 'dernière relance'}).` : 'Plus de relance.'}</p>
    </section>
    <section class="pw-cards">${cards}</section>
    <div class="actions draft-actions">
      <button class="btn green" data-act="draft-reroll" ${canReroll ? '' : 'disabled'}>
        <span class="b-main">Relancer le tirage</span><span class="b-sub">${!G.rerollsLeft(g) ? 'plus de relance' : canReroll ? `${plural(5 - d.marks.length, 'pouvoir')} · reste ${G.rerollsLeft(g)}` : `verrouillez 1 ou 2 · reste ${G.rerollsLeft(g)}`}</span>
      </button>
      <button class="btn gold" data-act="draft-ok" ${left ? 'disabled' : ''}>
        <span class="b-main">Valider</span><span class="b-sub">${left ? `encore ${left}` : 'mes 3 pouvoirs'}</span>
      </button>
    </div>
  </main>`);
  // Chaque carte, en se retournant, joue l'effet de sa rareté.
  if (!fresh.length) return;
  revealEnd = now + t;
  for (const id of fresh) {
    const r = rarityOf(id);
    revealTimers.push(
      setTimeout(() => {
        const el = $app.querySelector(`.pw-card[data-id="${id}"]`);
        if (el) burstAt(el, r);
        if (r === 'rare') vibrate(25);
        if (r === 'legend') {
          vibrate([40, 30, 80]);
          drawFx({ name: POWERS[id].name, rarity: r, label: RARITIES[r].label, icon: A.powerIcon(id, 'fx-pw') });
        }
      }, plan[id].at)
    );
  }
}

/** Toucher pendant l'apparition : tout s'affiche d'un coup. */
function skipReveal() {
  stopReveal();
  clearFx();
  render();
}

/** Onglets du haut, en arches gothiques : la partie (et son menu), l'historique, la table, les règles. */
function tabsBar(on = 'play') {
  const n = live.active ? (live.status === 'online' ? Math.max(1, live.peers) : '!') : '';
  return `<nav class="tabs-bar" aria-label="Navigation">
      <button class="tab ${on === 'play' ? 'on' : ''}" data-act="menu" aria-label="Menu de la partie">${A.tabIcons.dice}<span>Partie</span></button>
      <button class="tab" data-act="history">${A.tabIcons.scroll}<span>Historique</span></button>
      <button class="tab live-tab ${live.active ? `s-${live.status}` : ''}" data-act="invite" aria-label="${live.active ? `Table ${live.code} : ${liveLabel()}` : "Inviter d'autres appareils"}">${A.tabIcons.helm}<span>Table</span>${
        live.active ? `<b class="tab-count">${n}</b><i class="dot"></i>` : ''
      }</button>
      <button class="tab" data-act="rules">${A.tabIcons.book}<span>Règles</span></button>
    </nav>`;
}

function liveButton() {
  if (!live.active) return `<button class="icon-btn live-btn" data-act="invite" aria-label="Inviter d'autres appareils">${A.icons.people}</button>`;
  const n = live.status === 'online' ? Math.max(1, live.peers) : '!';
  return `<button class="icon-btn live-btn s-${live.status}" data-act="invite" aria-label="Table ${live.code} : ${liveLabel()}">${A.icons.people}<span>${n}</span><i class="dot"></i></button>`;
}

/** Pouvoirs d'un joueur : dé de couleur + nom ; touchez pour le détail. */
function powerChips(g, player) {
  const list = g.players[player].powers ?? [];
  return `<div class="pw-chips">${list
    .map((pw) => {
      const spent = G.powerSpent(g, player, pw.id);
      return `<button class="pw-chip r-${rarityOf(pw.id)} ${spent ? 'spent' : ''}" data-act="power" data-id="${pw.id}" aria-label="${esc(POWERS[pw.id].name)}, dé ${COLOR_NAMES[pw.c]}${spent ? ', utilisé' : ''}">
        ${A.blankDie(pw.c, 'chip-die', A.powerGlyph(pw.id))}<span>${POWERS[pw.id].short}</span></button>`;
    })
    .join('')}</div>`;
}

function powerKindNote(kind) {
  return {
    auto: 'Automatique : appliqué au score.',
    turn: 'Une fois par tour : touchez « Utiliser » pour vous en souvenir.',
    game: 'Une fois par partie : touchez « Utiliser » quand vous le jouez.',
    rescue: 'Proposé automatiquement quand rien ne marque.',
    steal: 'Une fois par partie, pendant votre tour : touchez « Voler ».',
  }[kind];
}

function openPower(id) {
  const g = game;
  const pw = g.players[g.current].powers?.find((p) => p.id === id);
  if (!pw) return;
  const P = POWERS[id];
  const spent = G.powerSpent(g, g.current, id);
  const manual = P.kind === 'turn' || P.kind === 'game';
  const playable = g.virtual && manual && !spent;
  let useBtn = manual ? `<button class="btn ${spent ? 'ghost' : 'gold'}" data-act="use-power" data-id="${id}"><span class="b-main">${spent ? 'Rendre disponible' : 'Utiliser'}</span></button>` : '';
  let faces = '';
  if (g.virtual && manual) {
    // dés de l'app : le pouvoir agit pour de vrai sur le lancer
    const die = G.rolledDieOf(g, id);
    const ready = playable && g.turn.roll && (id === 'fortune' || die);
    const why = spent ? '' : !g.turn.roll ? 'Lancez d’abord les dés.' : !ready ? `Le dé ${COLOR_NAMES[pw.c]} doit être dans le lancer (pas gardé).` : '';
    if (id === 'plombe' && ready) {
      faces = `<p class="pw-note">Posez le dé ${COLOR_NAMES[pw.c]} sur :</p><div class="pw-faces">${[1, 2, 3, 4, 5, 6]
        .map((v) => `<button class="pad-die" data-act="play-power" data-id="${id}" data-v="${v}" aria-label="Face ${v}">${A.die(v, '', A.DIE_STYLES[pw.c])}</button>`)
        .join('')}</div>`;
      useBtn = '';
    } else {
      const label = { tricheur: 'Relancer son dé', heraut: 'Retourner son dé', fortune: 'Relancer tout le lancer' }[id] ?? 'Utiliser';
      useBtn = spent ? '' : `<button class="btn gold" data-act="play-power" data-id="${id}" ${ready ? '' : 'disabled'}><span class="b-main">${label}</span>${why ? `<span class="b-sub">${why}</span>` : ''}</button>`;
    }
  }
  openModal(
    `<div class="pw-detail">
      ${A.blankDie(pw.c, 'pw-big', A.powerGlyph(id))}
      <div>
        <h2>${esc(P.name)}</h2>${rarityTag(id)}
        <p class="pw-of">Dé ${COLOR_NAMES[pw.c]} de ${esc(g.players[g.current].name)}</p>
        <p class="modal-text">${esc(P.desc)}</p>
        <p class="pw-note">${g.virtual && manual ? '' : powerKindNote(P.kind)}${spent ? ' <b>Déjà utilisé.</b>' : ''}</p>
        ${faces}
      </div>
    </div>
    <div class="menu-list row">
      <button class="btn ghost" data-act="close"><span class="b-main">Fermer</span></button>
      ${useBtn}
      ${P.kind === 'steal' ? stealButton(g, spent) : ''}
    </div>`,
    'confirm power'
  );
}

function stealButton(g, spent) {
  if (spent) return '';
  const v = G.stealTarget(g);
  if (v < 0) return `<button class="btn ghost" disabled><span class="b-main">Personne à voler</span></button>`;
  const pts = Math.min(STEAL, g.players[v].score);
  return `<button class="btn red" data-act="use-power" data-id="voleur"><span class="b-main">Voler ${fmt(pts)}</span><span class="b-sub">à ${esc(g.players[v].name)}</span></button>`;
}

/** Rien ne marque, mais un pouvoir peut sauver le tour. */
function openRescue() {
  const list = G.rescues(game);
  const t = game.turn;
  openModal(
    `<h2>Rien ne marque…</h2>
    <p class="modal-text">${t.points ? `${fmt(t.points)} points sont en jeu.` : 'Le tour est perdu.'} Un pouvoir peut vous sauver :</p>
    <div class="menu-list">
      ${list
        .map(
          (r) => `<button class="btn ${r.save ? 'gold' : 'ink'} rescue-btn" data-act="rescue" data-id="${r.id}">${A.blankDie(r.c, 'chip-die', A.powerGlyph(r.id))}
            <span class="b-main">${esc(POWERS[r.id].name)}</span><span class="b-sub">${r.save ? `encaisser ${fmt(r.save)}` : 'relancer tous les dés'}</span></button>`
        )
        .join('')}
      <button class="btn red" data-act="farkle-confirm"><span class="b-main">Perdre le tour</span></button>
    </div>`,
    'confirm rescue'
  );
}

/** Pouvoirs de tous les joueurs. */
function openAllPowers() {
  const g = game;
  openModal(
    `<h2>Pouvoirs de la table</h2>
    <ul class="pw-table">${g.players
      .map(
        (p, i) => `<li><span class="pw-who">${esc(p.name)}</span><span class="pw-list">${(p.powers ?? [])
          .map(
            (pw) => `<span class="pw-item r-${rarityOf(pw.id)} ${G.powerSpent(g, i, pw.id) ? 'spent' : ''}">${A.blankDie(pw.c, 'chip-die', A.powerGlyph(pw.id))}${esc(POWERS[pw.id].short)}<small>${COLOR_NAMES[pw.c]}</small></span>`
          )
          .join('')}</span></li>`
      )
      .join('')}</ul>`,
    'all-powers'
  );
}

function powersRulesHtml() {
  return `<h3>Mode Pouvoirs</h3>
    <ul>
      <li>En début de partie, chaque joueur tire 5 pouvoirs et en garde 3. Plus un pouvoir est rare, moins il sort.</li>
      <li>Deux fois, il peut verrouiller 1 ou 2 pouvoirs et relancer les autres.</li>
      <li>Chaque pouvoir gardé est attaché à un vrai dé de couleur : c'est votre dé pipé.</li>
      <li>En jeu, touchez le dé de la bonne couleur, puis sa face : l'app applique le pouvoir.</li>
    </ul>
    ${RARITY_ORDER.map((r) => {
      const total = RARITY_ORDER.reduce((s, x) => s + RARITIES[x].weight, 0);
      const ids = Object.keys(POWERS).filter((id) => POWERS[id].rarity === r);
      return `<h4 class="pw-tier r-${r}">${RARITIES[r].label} <small>· ${Math.round((RARITIES[r].weight / total) * 100)} % des tirages</small></h4>
      <ul class="pw-rules">${ids.map((id) => `<li>${A.powerIcon(id, 'inline')}<b>${esc(POWERS[id].name)}</b> — ${esc(POWERS[id].desc)}</li>`).join('')}</ul>`;
    }).join('')}`;
}

function deadMessage(dead) {
  if (!dead.length) return '';
  const vals = [...new Set(dead)];
  if (dead.length === 1) return `Le ${vals[0]} ne marque pas`;
  return `Ces dés ne marquent pas : ${dead.join(', ')}`;
}

/* ---------- Fin de partie ---------- */

let celebrated = ''; // partie déjà fêtée (les feuilles d'or ne tombent qu'une fois)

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
        <span class="rk-stats"><span class="rk-avg">moyenne ${fmt(G.average(p))} par tour</span><span class="rk-more"> · meilleur ${fmt(p.bestTurn)} · ${plural(p.farkles, 'tour')} à vide</span></span>
      </li>`
    )
    .join('');

  setApp(`
  <main class="screen over players-${g.players.length}">
    <section class="trophy">
      <div class="victory">
        ${A.gonfanon('azur', 'tour', 'gf-left')}
        ${A.swords('v-swords')}
        ${A.medal('couronne', 'v-medal', 'gueules')}
        ${A.gonfanon('verm', 'heaume', 'gf-right')}
      </div>
      <h1 class="over-title">${tie ? 'Égalité !' : 'Victoire !'}</h1>
      <p class="over-who">${tie ? winners.join(' &amp; ') : winners[0]}</p>
      <p class="over-sub">${tie ? 'se partagent la coupe' : 'remporte la coupe'} · objectif ${fmt(g.target)}</p>
      <button class="link-btn light" data-act="undo" ${canUndo() ? '' : 'disabled'}>${A.icons.undo}<span>Annuler le dernier coup</span></button>
    </section>
    <section class="card parchment ranking">
      <h2>Classement</h2>
      <ol class="rk-list">${list}</ol>
      <div class="over-actions">
        <button class="btn gold" data-act="rematch"><span class="b-main">Revanche</span><span class="b-sub">mêmes joueurs</span></button>
        <button class="btn green" data-act="newgame"><span class="b-main">Nouvelle partie</span><span class="b-sub">changer les réglages</span></button>
      </div>
    </section>
  </main>`);
  if (celebrated !== g.id) {
    celebrated = g.id;
    $app.querySelector('.over')?.classList.add('celebrate');
    UI.confetti();
  }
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
  if (!$toast.className) return;
  $toast.className = '';
  // une fois effacée, la bulle quitte la page (Safari en gardait les coins du bord de vélin)
  toastTimer = setTimeout(() => $toast.replaceChildren(), 250);
}

function announce(ev) {
  if (!ev || !game) return;
  const name = esc(game.players[ev.player].name);
  if (ev.type === 'farkle') {
    hideToast();
    vibrate([60, 40, 120]);
    farkleFx({ name: game.players[ev.player].name, points: ev.points });
  } else if (ev.type === 'hot' || ev.type === 'keep') {
    hideToast();
    if (ev.type === 'hot') vibrate(40);
    comboFx(ev);
  } else if (ev.type === 'draft-next') {
    toast(`<p class="t-main">À ${name} de tirer</p><p class="t-sub">Passez-lui l'appareil : 5 pouvoirs, gardez-en 3.</p>`, 'info', 2600);
  } else if (ev.type === 'draft-done') {
    toast(`<p class="t-main">Que la partie commence !</p><p class="t-sub">${name} lance les dés.</p>`, 'info', 2200);
  } else if (ev.type === 'draft-reroll') {
    toast(`<p class="t-main">Tirage relancé</p>`, 'info', 1100);
  } else if (ev.type === 'power') {
    const P = POWERS[ev.id];
    toast(`<p class="t-main">${esc(P.name)}</p><p class="t-sub">${ev.on ? (P.kind === 'turn' ? 'utilisé pour ce tour' : 'utilisé pour la partie') : 'de nouveau disponible'}</p>`, 'info', 1500);
  } else if (ev.type === 'steal') {
    vibrate([20, 40, 20]);
    const victim = esc(game.players[ev.from].name);
    let extra = '';
    if (ev.reached) extra = ` ${name} atteint ${fmt(game.target)} !`;
    toast(`${A.powerIcon('voleur', 'toast-ico')}<p class="t-main">Au voleur !</p><p class="t-sub">${name} prend ${fmt(ev.points)} points à ${victim}.${extra}</p>`, 'info', 2600);
  } else if (ev.type === 'rescue') {
    vibrate([30, 30, 60]);
    toast(`${A.powerIcon(ev.id, 'toast-ico')}<p class="t-main">${esc(POWERS[ev.id].name)} !</p><p class="t-sub">Relancez tous les dés : ${fmt(ev.points)} points toujours en jeu.</p>`, 'info', 2600);
  } else if (ev.type === 'bank') {
    hideToast();
    vibrate(ev.points >= 1500 ? [40, 30, 40, 30, 80] : 30);
    const p = game.players[ev.player];
    let reached = null;
    if (ev.reached) {
      const others = G.lastTurnQueue(game).map((i) => esc(game.players[i].name));
      reached = `${name} atteint ${fmt(game.target)} !${others.length ? ` Dernier tour pour ${others.join(', ')}.` : ''}`;
    }
    const note = ev.rescue ? `sauvé par ${POWERS[ev.rescue].name}` : ev.bonus ? `dont +${fmt(ev.bonus)} de l'Usurier` : null;
    bankFx(ev, { name: p.name, total: p.score, reached, note });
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

function openRules(powersFirst = false) {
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
    </div>
    <div class="rules-powers" id="rules-powers">${powersRulesHtml()}</div>`,
    'rules'
  );
  if (powersFirst) $modal.querySelector('#rules-powers')?.scrollIntoView({ block: 'start' });
}

function openMenu() {
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  openModal(
    `<h2>La taverne</h2>
    <div class="menu-list">
      <button class="btn green" data-act="close"><span class="b-main">Reprendre la partie</span></button>
      <button class="btn ghost" data-act="invite">${A.icons.people}<span class="b-main">${live.active ? `Table ${live.code}` : 'Inviter des joueurs'}</span></button>
      <button class="btn ghost" data-act="history">${A.icons.scroll}<span class="b-main">Historique</span></button>
      ${game && G.isPowers(game) && game.phase === 'playing' ? `<button class="btn ghost" data-act="all-powers">${A.powerIcon('seigneur', 'ico')}<span class="b-main">Pouvoirs de la table</span></button>` : ''}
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
    <p class="modal-text">Les scores seront effacés${live.active ? ', pour tous les appareils de la table' : ''}. Les noms et réglages sont gardés pour la prochaine partie.</p>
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
  // Tirage en cours d'apparition : un toucher n'importe où affiche tout d'un coup.
  if (revealing() && e.target.closest('.draft')) {
    skipReveal();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  const i = Number(el.dataset.i);
  switch (a) {
    case 'keep': flyKeep(el, () => act(G.addDie, Number(el.dataset.v), el.dataset.c === undefined ? undefined : Number(el.dataset.c))); break;
    case 'pick': picking = Number(el.dataset.c); render(); break;
    case 'pick-cancel': picking = null; render(); break;
    case 'power': openPower(el.dataset.id); break;
    case 'use-power': closeModal(); act(G.togglePower, el.dataset.id); break;
    case 'play-power': closeModal(); act(G.playPower, el.dataset.id, el.dataset.v === undefined ? undefined : Number(el.dataset.v)); break;
    case 'roll': act(G.rollDice); break;
    case 'toggle-roll': flyKeep(el, () => act(G.toggleRolled, Number(el.dataset.c))); break;
    case 'rescue': closeModal(); act(G.rescue, el.dataset.id); break;
    case 'farkle-confirm': closeModal(); act(G.farkle); break;
    case 'all-powers': openAllPowers(); break;
    case 'powers-rules': openRules(true); break;
    case 'draft-mark': act(G.draftToggle, el.dataset.id, Math.random); break;
    case 'draft-color': act(G.draftColor, el.dataset.id); break;
    case 'draft-reroll': act(G.draftReroll, Math.random); break;
    case 'draft-ok': act(G.draftConfirm, Math.random); break;
    case 'unkeep': if (!Number.isNaN(i)) act(G.removeDie, i); break;
    case 'clear': act(G.clearSelection); break;
    case 'reroll': act(G.keepAndReroll); break;
    case 'bank': act(G.bank); break;
    case 'farkle':
      if (G.rescues(game).length) openRescue();
      else act(G.farkle);
      break;
    case 'undo': undo(); break;
    case 'rules': openRules(); break;
    case 'invite': openInvite(); break;
    case 'join': openJoin(); break;
    case 'leave': leaveTable(); break;
    case 'history': openHistory(); break;
    case 'hist-tab': openHistory(el.dataset.tab); break;
    case 'clear-past': S.clearPast(); openHistory('past'); break;
    case 'forget': S.forgetPlayer(el.dataset.name); openHistory('players'); if (!game) renderSetup(); break;
    case 'roster': addFromRoster(el.dataset.name); break;
    case 'share':
      navigator.share?.({ title: 'Dés de Taverne', text: `Rejoins la table ${live.code}`, url: inviteUrl(live.code) }).catch(() => {});
      break;
    case 'copy':
      navigator.clipboard?.writeText(inviteUrl(live.code)).then(
        () => toast(`<p class="t-main">Lien copié</p>`, 'info', 1200),
        () => toast(`<p class="t-main">${esc(inviteUrl(live.code))}</p>`, 'info', 4000)
      );
      break;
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
        setup.bots.splice(i, 1);
        if (setup.starter >= i && setup.starter > 0) setup.starter--;
        saveAndRenderSetup();
      }
      break;
    case 'add':
      if (setup.names.length < G.MAX_PLAYERS) {
        setup.names.push('');
        setup.bots.push(null);
        saveAndRenderSetup();
        const inputs = $app.querySelectorAll('input.name');
        const last = inputs[inputs.length - 1];
        last?.focus();
        last?.select();
      }
      break;
    case 'add-bot':
      if (setup.names.length < G.MAX_PLAYERS) {
        setup.names.push('');
        setup.bots.push('ruse');
        saveAndRenderSetup();
      }
      break;
    case 'bot-level': {
      const ids = BOT.BOT_LEVEL_IDS;
      setup.bots[i] = ids[(ids.indexOf(setup.bots[i]) + 1) % ids.length];
      saveAndRenderSetup();
      break;
    }
    case 'opt':
      setup[el.dataset.key] = ['mode', 'roll'].includes(el.dataset.key) ? el.dataset.v : Number(el.dataset.v);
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

document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'join') return;
  e.preventDefault();
  joinTable(e.target.elements.code.value);
});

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
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pw-card')) {
    e.preventDefault();
    e.target.click();
  }
});

document.addEventListener('pointerdown', (e) => {
  const active = document.activeElement;
  if (active && active.matches('input') && !e.target.closest('input')) active.blur();
  // éclat d'or au toucher des boutons
  const b = e.target.closest('.btn, .icon-btn, .seg button, .tabs button, .chip, .crown-btn, .pad-die, .kept, .pw-color');
  if (b && !b.disabled) UI.tapBurst(e.clientX, e.clientY, b.matches('.red, .farkle') ? 'red' : b.matches('.green, .live-btn') ? 'blue' : 'gold');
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
/* Taille de l'écran                                                   */
/* ------------------------------------------------------------------ */

/*
 * iPhone, app installée (barre d'état superposée) : iOS lance l'app en portrait avec une fenêtre trop
 * courte de la hauteur de la barre d'état, et peint la bande restante en bas avec le fond de la page.
 * Il ne l'agrandit que si la racine de la page mesure 100vh (voir style.css, display-mode: standalone) :
 * la fenêtre grandit alors en moins d'une seconde et un « resize » arrive. Ici on suit simplement la
 * hauteur réelle de la fenêtre, à chaque changement. (Ne jamais forcer une hauteur plus grande : tout ce
 * qui dépasse la fenêtre est coupé.)
 */
function fitViewport() {
  const root = document.documentElement;
  const h = navigator.standalone === true ? window.innerHeight : Math.max(window.innerHeight, root.clientHeight);
  root.style.setProperty('--app-w', `${window.innerWidth}px`);
  root.style.setProperty('--app-h', `${h}px`);
}
for (const ev of ['resize', 'orientationchange', 'pageshow']) addEventListener(ev, () => requestAnimationFrame(fitViewport));
document.addEventListener('focusout', () => setTimeout(fitViewport, 300));
document.addEventListener('focusin', () => setTimeout(fitViewport, 0));
visualViewport?.addEventListener('resize', () => requestAnimationFrame(fitViewport));

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

const saved = S.loadGame();
if (saved) {
  game = saved.game;
  history = saved.history;
}
// Lien d'invitation : ?t=CODE
const invited = normaliseCode(new URLSearchParams(location.search).get('t'));
if (CODE_RE.test(invited)) {
  if (live.code !== invited) {
    joinToast = true;
    live.join(invited);
  }
  window.history.replaceState(null, '', location.pathname);
}
fitViewport();
render();
document.fonts?.ready.then(() => document.body.classList.add('fonts-ok'));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Nouvelle version installée : on recharge aussitôt (la partie est sauvegardée), plus de version périmée.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {}));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  });
}
