// En ligne : le duel classé du mode Classique (docs/plan-matchmaking.md, section 3).
//   page du mode     ta bannière, ton bilan en ligne, le format, « Chercher un adversaire », joueurs en ligne
//   recherche        chrono, fenêtre de cote qui s'élargit, la place libre en face, Annuler ; après T.lonely,
//                    une table ou un bot proposés (rien n'est lancé tout seul)
//   adversaire trouvé les deux bannières face à face, T.foundScreen (l'app envoie « prêt » d'elle-même)
//   en partie        compte à rebours sur la case du joueur qui joue, bandeau (connexion perdue, délais dépassés)
//   fin              motif, cote gagnée ou perdue, Revanche, Nouvelle recherche, Retour ; provocations
//                    (js/ui/taunts.js : bouton en haut à droite, bulles sur les lignes [data-taunt-seat])
//
// Contrat : js/online/proto.js (« Contrat de l'app ») : tout passe par core.online (phases CLIENT.*, champs,
// actions). Ce module ne parle jamais au serveur. La page vit dans l'écran Jouer (js/ui/setup.js la délègue ici),
// l'écran « adversaire trouvé » est un écran à part (app.js : 'found'), la fin passe par js/ui/over.js.
// Les textes qui changent chaque seconde (chrono, compte à rebours) sont mis à jour par un minuteur local (tick),
// sans redessiner : les éléments portent data-ol-tick.
import { DUEL_START } from '../elo.js';
import { T, TARGET, PAIR, CLIENT, END, ERR } from '../online/proto.js';
import { plateHtml } from './plate.js';
import { ensureFx, mountBanners } from './fx.js';
import { pennant } from './art.js';
import { dieHtml } from './die.js';
import { lookOf } from '../unlocks.js';
import { isHead } from '../heads.js';
import { meName, meProfile, openAsk } from './me.js';
import * as G from '../game.js';
import { openButton as tauntButton } from './taunts.js';

/* Illustration provisoire (décision D15 du plan) : l'art du mode Classique, en attendant une illustration propre à En ligne. */
export const ART = new URL('../../img/modes/classic.webp', import.meta.url).href;

/** Six dés par défaut, comme le duel (proto.js ne fixe que l'objectif). */
const DICE = 6;

const O = (core) => core?.online ?? null;
const phaseOf = (core) => O(core)?.phase ?? CLIENT.idle;
export const searching = (core) => phaseOf(core) === CLIENT.searching;
/** Un duel occupe l'app (de « trouvé » à la fin comprise). */
export const inDuel = (core) => !!O(core)?.active;
/** Partie du duel en ligne (vue publique du serveur). */
export const isOnlineGame = (g) => !!g?.online;

/* ------------------------------------------------------------------ */
/* État de la vue                                                       */
/* ------------------------------------------------------------------ */

let page = false; // page En ligne ouverte dans l'écran Jouer
let pending = 0; // « Chercher » touché sans profil : heure de la demande (la recherche part une fois le profil choisi)
let searchAt = 0; // heure locale du « Chercher » (à défaut de core.online.since)
let stats = null; // { id, games, wins } : bilan en ligne du profil (GET /api/profiles/:id/stats)
let statsFor = '';
let countAt = 0;
let coreRef = null;

/** Page En ligne ouverte (setup.js lui laisse l'écran Jouer). */
export const showing = () => page;

export function open(core) {
  page = true;
  refreshCount(core, true);
  statsFor = ''; // bilan relu à chaque ouverture (un duel a pu finir depuis)
  loadStats(core);
  core.render();
}

export function close() {
  page = false;
}

/* ------------------------------------------------------------------ */
/* Petits calculs                                                      */
/* ------------------------------------------------------------------ */

/** « 0:07 », « 1:42 ». */
export function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Écart de cote accepté après `ms` d'attente (2.3) ; Infinity : tout le monde. */
export const windowAt = (ms) => (ms >= PAIR.open ? Infinity : PAIR.base + PAIR.step * Math.floor(Math.max(0, ms) / PAIR.every));

const sinceOf = (core) => O(core)?.since ?? (searchAt || Date.now());

/** Joueurs en ligne (file + duels), ou null si inconnu. */
function onlineCount(core) {
  const c = O(core)?.count;
  if (!c) return null;
  const n = (Number(c.queue) || 0) + (Number(c.playing) || 0);
  return Number.isFinite(n) ? n : null;
}

function countText(core) {
  const n = onlineCount(core);
  if (n == null) return '';
  if (n === 0) return 'Personne en ligne pour l’instant';
  const duel = Number(O(core)?.count?.playing) || 0;
  return `${core.plural(n, 'joueur')} en ligne${duel ? `, dont ${duel} en duel` : ''}`;
}

/** Nombre de joueurs en ligne : demandé à l'ouverture de la page (30 s d'écart au plus souvent). */
function refreshCount(core, force = false) {
  const o = O(core);
  if (!o?.refreshCount) return;
  if (!force && Date.now() - countAt < 30_000) return;
  countAt = Date.now();
  try {
    o.refreshCount();
  } catch (e) {
    console.warn('[en ligne]', e);
  }
}

/** Bilan en ligne du profil (V-D), lu dans les statistiques du profil : d.online, ou d.modes.online. */
export function onlineRecord(d) {
  const src = d?.online ?? d?.modes?.online;
  if (src == null) return null;
  const games = typeof src === 'number' ? src : Number(src.games) || 0;
  const wins = typeof src === 'number' ? Number(d?.onlineWins) || 0 : Number(src.wins) || 0;
  if (!games) return null;
  return { games, wins, losses: Math.max(0, games - wins - (Number(src?.ties) || 0)) };
}

export const recordText = (r) => (r ? `En ligne : ${r.wins} victoire${r.wins > 1 ? 's' : ''}, ${r.losses} défaite${r.losses > 1 ? 's' : ''}` : '');

async function loadStats(core) {
  const p = meProfile(core);
  if (!p?.id || statsFor === p.id) return;
  statsFor = p.id;
  const r = await core.profiles.stats(p.id);
  if (statsFor !== p.id || !r?.ok) return;
  stats = { id: p.id, rec: onlineRecord(r.data) };
  if (page && !core.getGame()) core.render();
}

/* ------------------------------------------------------------------ */
/* Bannières : la mienne, celle de l'adversaire                        */
/* ------------------------------------------------------------------ */

/** Cote en ligne d'un profil (js/elo.js : rateDuel), séparée de ses trophées. */
const duelOf = (p) => (Number.isFinite(p?.duel) ? p.duel : DUEL_START);
/** Ma fiche en ligne : mon profil, avec ma cote à la place des trophées. */
const mineOnline = (core) => {
  const p = meProfile(core);
  return p && { ...p, trophies: duelOf(p) };
};

/** Bannière basse (300 × 68), comme au classement. level : niveau donné par le serveur (adversaire), sinon calculé. */
function plateOf(core, p, cls, level) {
  return plateHtml({ ...p, head: isHead(p.head) ? p.head : core.headOf(p.name) }, lookOf(p.name, p), { h: 68, duel: true, cls: `ol-plate ${cls}`, ...(level ? { level } : {}) });
}

/** Les deux bannières (moi, l'adversaire) animées, figées hors de l'écran : remontées quand elles changent. */
let olPlates = [];
function mountPlates() {
  const now = [...document.querySelectorAll('#app .ol-plate')];
  if (now.length === olPlates.length && now.every((el, i) => el === olPlates[i])) return;
  olPlates = now;
  if (!now.length) return;
  const root = now[0].closest('.screen') ?? document.getElementById('app');
  if (!root) return;
  ensureFx();
  mountBanners(root, { scroller: root.matches('.screen') ? root : null, max: 2 });
}

function myPlate(core, cls = '') {
  const p = mineOnline(core);
  return p ? plateOf(core, p, cls) : '';
}

/**
 * Fiche d'un joueur du duel ({ pid, name, head, look, trophies, level? } du Lobby) : complétée par son profil s'il est
 * connu ici. Paliers inconnus : laissés absents (pas []), le look validé par le serveur est gardé tel quel
 * (js/unlocks.js, lookOf).
 */
function seatProfile(core, f) {
  if (!f?.name) return null;
  const prof = (f.pid && core.profiles.get(f.pid)) || core.profiles.byName(f.name) || null;
  const { unlocks, ...rest } = prof ?? {};
  return {
    ...rest,
    ...(Array.isArray(unlocks) ? { unlocks } : {}),
    name: f.name,
    trophies: Number.isFinite(f.trophies) ? f.trophies : duelOf(prof),
    head: f.head ?? prof?.head,
    look: f.look ?? prof?.look,
  };
}

/**
 * Niveau de l'adversaire : celui que donne le serveur (found : foe.level, puis state : players[i].level) ; inconnu
 * (ancien serveur) : undefined, la bannière le calcule alors d'après le profil connu ici (plateHtml, levelOf).
 */
const foeLevel = (o, seat) => [o.foe?.level, o.players?.[1 - seat]?.level].find((n) => Number.isFinite(n) && n >= 1);

/* ------------------------------------------------------------------ */
/* Écran Jouer : bannière, bandeau de recherche, page, recherche       */
/* ------------------------------------------------------------------ */

/** Ligne d'information de la bannière « En ligne » de l'accueil. */
export function bannerMeta(core) {
  if (searching(core)) return 'Recherche en cours';
  const n = onlineCount(core);
  if (n) return `${core.plural(n, 'joueur')} en ligne`;
  return 'Duel à 2, cote en jeu';
}

/** Accueil : bandeau pendant une recherche (sinon rien). */
export function homeBand(core) {
  if (!searching(core)) return '';
  return `<div class="row card ol-home-band" data-key="ol-band">
    <span class="ol-dot" aria-hidden="true"></span>
    <p class="row-main"><b>Recherche d’un adversaire</b> <span class="row-sub num" data-ol-tick data-ol-since="${sinceOf(core)}">${clock(Date.now() - sinceOf(core))}</span></p>
    <button class="btn btn-secondary ol-band-see" type="button" data-act="online-open">Voir la recherche</button>
    <button class="btn btn-ghost ol-band-x" type="button" data-act="online-cancel">Annuler</button>
  </div>`;
}

const DETAILS = [
  'Un duel à deux, avec les dés de l’app.',
  `Objectif ${'3 000'}, ${DICE} dés. Sans Trou de bite.`,
  '30 secondes par décision. Deux délais dépassés de suite, et le duel est perdu.',
  'Une cote à part, pour l’en ligne seulement : tes trophées ne bougent pas.',
];

const ERRORS = {
  offline: ['Pas de connexion', 'Vérifie le réseau, puis réessaie.'],
  [ERR.update]: ['Mise à jour nécessaire', 'Ton app est trop ancienne pour jouer en ligne. Recharge-la pour prendre la dernière version.'],
  [ERR.profile]: ['Profil inconnu du serveur', 'Ton profil n’est pas encore enregistré. Réessaie dans un instant.'],
  [ERR.name]: ['Nom refusé en ligne', 'Ce nom ne peut pas jouer en ligne. Change-le dans Moi.'],
  [ERR.key]: ['Ce profil est à un autre appareil', 'Saisis son code de récupération dans Moi pour jouer en ligne avec lui ici.'],
  [ERR.busy]: ['Profil déjà en recherche', 'Ce profil cherche déjà un adversaire sur un autre appareil.'],
  [ERR.ticket]: ['Duel introuvable', 'Ce duel n’est plus disponible.'],
  [ERR.gone]: ['Duel terminé', 'Ce duel n’existe plus sur le serveur.'],
  [ERR.full]: ['Duel complet', 'Les deux places de ce duel sont déjà prises.'],
};
const errorOf = (core) => (phaseOf(core) === CLIENT.error ? ERRORS[O(core)?.error] ?? ['Recherche interrompue', 'Réessaie dans un instant.'] : null);

/** Bouton principal de la page selon l'erreur éventuelle. */
function goButton(core) {
  const err = O(core)?.error;
  if (phaseOf(core) === CLIENT.error && err === ERR.update) return `<button class="btn btn-primary btn-lg ol-go" type="button" data-act="online-reload">Recharger l’app</button>`;
  if (phaseOf(core) === CLIENT.error && (err === ERR.name || err === ERR.key))
    return `<button class="btn btn-secondary btn-lg" type="button" data-act="online-search">Réessayer</button><button class="btn btn-primary btn-lg ol-go" type="button" data-act="online-me-tab">Ouvrir Moi</button>`;
  const retry = phaseOf(core) === CLIENT.error;
  return `<button class="btn btn-primary btn-lg ol-go" type="button" data-act="online-search">${core.ico(retry ? 'reroll' : 'dice')}${retry ? 'Réessayer' : 'Chercher un adversaire'}</button>`;
}

function card(core) {
  const p = meProfile(core);
  if (!p) {
    const name = meName(core);
    return `<section class="card stack ol-card is-empty" style="--gap:8px" aria-label="Ton profil">
      <p class="ol-none-t">${name ? `${core.esc(name)} : profil en préparation` : 'Pas encore de profil'}</p>
      <p class="hint">${name ? 'Il sera prêt dès que le réseau répond. Le jeu en ligne en a besoin pour compter ta cote.' : 'Il faut un profil pour jouer en ligne : ta cote et tes duels y sont comptés.'}</p>
      <button class="btn btn-secondary ol-me-btn" type="button" data-act="online-me">${core.ico('user')}${name ? 'Changer de joueur' : 'Choisir mon profil'}</button>
    </section>`;
  }
  const rec = stats?.id === p.id ? stats.rec : null;
  return `<section class="ol-card" aria-label="Ton profil">
    ${myPlate(core, 'ol-plate-me')}
    <div class="ol-card-foot">
      <p class="ol-record">${rec ? recordText(rec) : 'En ligne : aucun duel pour l’instant'}</p>
      <button class="btn btn-ghost ol-change" type="button" data-act="online-me">Changer</button>
    </div>
  </section>`;
}

function pageHtml(core) {
  const err = errorOf(core);
  const count = countText(core);
  return `
  <main class="screen setup setup-online ol-page">
    <div class="sm-top">
      <button class="btn btn-ghost sm-back" type="button" data-act="online-back">${core.ico('back')}Les modes</button>
    </div>
    <header class="sm-head">
      <img class="sm-art" src="${ART}" alt="" width="84" height="84" decoding="sync" fetchpriority="high">
      <div class="sm-id"><h1 class="sm-title">En ligne</h1><p class="sm-tag">Un duel de Farkle classique contre un joueur de ton niveau.</p></div>
    </header>
    ${card(core)}
    <ul class="sm-details ol-details">${DETAILS.map((d, i) => `<li style="--i:${i}">${d}</li>`).join('')}</ul>
    ${err ? `<div class="card ol-err" role="alert"><p class="ol-err-t">${err[0]}</p><p class="hint">${err[1]}</p></div>` : ''}
    ${count ? `<p class="ol-count"><span class="ol-dot is-still" aria-hidden="true"></span>${count}</p>` : ''}
    ${core.live.active ? `<p class="hint ol-note">Tu es à la table ${core.esc(core.live.code)} : chercher un adversaire la quittera.</p>` : ''}
    <button class="row card ol-refer" type="button" data-act="online-table"><span class="row-main">Pour jouer avec un ami : ouvre une table</span>${core.ico('chevron', 'ol-refer-go')}</button>
    <div class="action-bar setup-foot">${goButton(core)}</div>
  </main>`;
}

/** Fenêtre de cote autour de la mienne : largeur relative (0 à 1) sur une règle de ±600, et son texte. */
function rangeOf(core, ms) {
  const me = meProfile(core);
  const mine = me ? duelOf(me) : NaN;
  const w = windowAt(ms);
  if (!Number.isFinite(w)) return { k: 1, text: 'Tous les joueurs, quelle que soit leur cote' };
  const k = Math.min(1, w / 600);
  if (!Number.isFinite(mine)) return { k, text: `À ${w} points de cote près` };
  return { k, text: `Cote de ${core.fmt(Math.max(0, mine - w))} à ${core.fmt(mine + w)}` };
}

function searchHtml(core) {
  const since = sinceOf(core);
  const ms = Date.now() - since;
  const r = rangeOf(core, ms);
  const count = countText(core);
  const lonely = ms >= T.lonely;
  const faces = [1, 2, 3, 4, 5, 6].map((v, i) => `<span class="ol-face" style="--i:${i}">${dieHtml(v, { size: '40px' })}</span>`).join('');
  return `
  <main class="screen setup setup-online ol-search" data-ol-tick data-ol-since="${since}" data-ol-lonely-at="${since + T.lonely}">
    <div class="sm-top">
      <button class="btn btn-ghost sm-back" type="button" data-act="online-back">${core.ico('back')}Les modes</button>
    </div>
    <section class="ol-duel" aria-label="Toi, et la place libre en face">
      ${myPlate(core, 'ol-plate-me')}
      <span class="ol-vs" aria-hidden="true">${pennant('VS')}</span>
      <div class="card ol-seat" aria-hidden="true">
        <span class="ol-faces">${faces}</span>
        <span class="ol-seat-txt"><b>Place libre</b><small>un adversaire va s’asseoir</small></span>
      </div>
    </section>
    <h1 class="ol-h">Recherche d’un adversaire</h1>
    <p class="ol-chrono num" data-ol-since="${since}" aria-label="Temps d’attente">${clock(ms)}</p>
    <div class="ol-range" style="--k:${r.k.toFixed(3)}" data-ol-range>
      <span class="ol-range-track" aria-hidden="true"><i class="ol-range-band"></i><b class="ol-range-me"></b></span>
      <p class="ol-range-txt" data-ol-range-txt>${r.text}</p>
    </div>
    ${count ? `<p class="ol-count"><span class="ol-dot is-still" aria-hidden="true"></span>${count}</p>` : ''}
    <p class="hint ol-free">Tu peux quitter cet écran : la recherche continue, l’onglet Jouer la signale.</p>
    <div class="card ol-lonely" data-ol-lonely ${lonely ? '' : 'hidden'}>
      <p>Personne pour l’instant. Continue d’attendre, ou joue avec un ami à une table, ou contre un bot : la recherche s’arrêtera alors.</p>
      <div class="ol-lonely-acts">
        <button class="btn btn-secondary" type="button" data-act="online-table">${core.ico('table')}Ouvrir une table</button>
        <button class="btn btn-secondary" type="button" data-act="online-bot">${core.ico('bot')}Jouer contre un bot</button>
      </div>
    </div>
    <div class="action-bar setup-foot"><button class="btn btn-secondary btn-lg ol-cancel" type="button" data-act="online-cancel">Annuler la recherche</button></div>
  </main>`;
}

/** Écran Jouer quand la page En ligne est ouverte : la recherche si elle tourne, sinon la page. */
export function render(core) {
  coreRef = core;
  return searching(core) ? searchHtml(core) : pageHtml(core);
}

/* ------------------------------------------------------------------ */
/* Adversaire trouvé (écran 'found' d'app.js)                          */
/* ------------------------------------------------------------------ */

export const foundView = {
  render(_g, core) {
    coreRef = core;
    const o = O(core) ?? {};
    const mine = mineOnline(core);
    const seat = o.seat ?? 0;
    const players = Array.isArray(o.players) && o.players.length === 2 ? o.players.map((p) => seatProfile(core, p)) : null;
    const me = players?.[seat] ?? (mine ? { ...mine } : { name: meName(core) || 'Toi', trophies: DUEL_START });
    const foe = players?.[1 - seat] ?? seatProfile(core, o.foe) ?? { name: 'Adversaire', trophies: DUEL_START };
    const started = o.phase === CLIENT.playing;
    // partie du serveur déjà reçue (core.online.game ; en phase found, getGame() rend encore la partie locale)
    const first = o.game?.players?.[o.game.current]?.name;
    const firstTxt = first ? (o.game.current === seat ? 'Tu commences.' : `${core.esc(first)} commence.`) : 'Le premier à jouer est tiré au sort.';
    return `
  <main class="screen ol-found" data-key="ol-found-${core.esc(String(o.match ?? ''))}">
    <h1 class="ol-found-t">${started ? 'Le duel commence' : 'Adversaire trouvé'}</h1>
    <div class="ol-stage">
      <div class="ol-side ol-side-me">${plateOf(core, me, 'ol-plate-me')}</div>
      <span class="ol-found-vs" aria-hidden="true">${pennant('VS')}</span>
      <div class="ol-side ol-side-foe">${plateOf(core, foe, 'ol-plate-foe', foeLevel(o, seat))}</div>
    </div>
    <p class="ol-found-meta">Objectif ${core.fmt(Number(o.target) || TARGET)}, ${DICE} dés</p>
    <p class="hint ol-found-sub">${started ? 'Les dés arrivent…' : firstTxt}</p>
    <span class="ol-found-bar" aria-hidden="true" style="--ms:${T.foundScreen}ms"><i></i></span>
  </main>`;
  },
};

/* ------------------------------------------------------------------ */
/* En partie : compte à rebours, bandeau                               */
/* ------------------------------------------------------------------ */

/** Compte à rebours de décision sur la case du joueur `i` (celui dont c'est le tour). */
export function clockHtml(core, g, i) {
  if (!isOnlineGame(g) || g.phase !== 'playing' || i !== g.current) return '';
  const dl = O(core)?.deadline;
  if (!Number.isFinite(dl)) return '';
  const left = dl - Date.now();
  const k = Math.max(0, Math.min(1, left / T.decide));
  return `<span class="ol-clock${left <= 10_000 ? ' is-hurry' : ''}" data-key="clk${dl}" data-ol-tick data-deadline="${dl}" style="--k:${k.toFixed(3)}" aria-label="Temps pour jouer : ${Math.max(0, Math.ceil(left / 1000))} secondes">
    <i class="ol-clock-bar" aria-hidden="true"></i><b class="num" aria-hidden="true">${clock(left)}</b>
  </span>`;
}

/** Bandeau du duel : ma reconnexion, l'adversaire absent, les délais dépassés. Rien sinon. */
export function bandHtml(core, g) {
  if (!isOnlineGame(g)) return '';
  const o = O(core) ?? {};
  const seat = g.online?.seat ?? o.seat ?? 0;
  const foeSeat = 1 - seat;
  const foe = core.esc(g.players[foeSeat]?.name ?? 'L’adversaire');
  const band = (cls, html) => `<p class="ol-gband ${cls}" data-key="ol-gband" role="status">${html}</p>`;
  // coupure : les commandes sont inertes (core.isLocalTurn() faux) ; un abandon part au retour de la connexion
  if (o.status === 'offline') return band('is-me', 'Connexion perdue, reconnexion…');
  if (o.status === 'connecting' || (o.connected === false && o.status !== 'off')) return band('is-me', 'Connexion au duel…');
  const gone = o.gone?.[foeSeat];
  if (Number.isFinite(gone) && g.phase === 'playing') {
    const until = gone + T.gone;
    return band('is-gone', `Connexion perdue : ${foe} a <b class="num" data-ol-tick data-ol-until="${until}">${clock(until - Date.now())}</b> pour revenir`);
  }
  const st = o.strikes ?? [0, 0];
  if (st[seat] > 0 && g.phase === 'playing') return band('is-bad', `Délai dépassé, tour perdu. Encore ${T.strikes - st[seat] > 1 ? `${T.strikes - st[seat]} fois` : 'une fois'} et le duel est perdu.`);
  if (st[foeSeat] > 0 && g.phase === 'playing') return band('', `${foe} a dépassé son délai : tour perdu.`);
  return '';
}

/* ------------------------------------------------------------------ */
/* Fin du duel (js/ui/over.js délègue ici)                             */
/* ------------------------------------------------------------------ */

/** Écran de fin du duel en ligne : phase over (ou partie terminée d'un duel). */
export const isOnlineOver = (core, g) => phaseOf(core) === CLIENT.over || (isOnlineGame(g) && g?.phase === 'over');

function motive(core, reason, winner, seat, foe) {
  const won = winner === seat;
  switch (reason) {
    case END.resign:
      return won ? `${foe} a abandonné.` : 'Tu as abandonné le duel.';
    case END.timeout:
      return won ? `${foe} a dépassé deux délais de suite.` : 'Deux délais dépassés de suite : duel perdu.';
    case END.gone:
      return won ? `${foe} n’est pas revenu à temps.` : 'Connexion perdue trop longtemps : duel perdu.';
    case END.cancel:
      return 'Un des deux joueurs n’était pas prêt. Rien n’est compté.';
    default:
      return winner == null ? `Égalité, objectif ${core.fmt(TARGET)}` : won ? `Victoire, objectif ${core.fmt(TARGET)}` : `Défaite, objectif ${core.fmt(TARGET)}`;
  }
}

function rematchButton(core, o, seat, foe) {
  const until = o.over?.rematchUntil;
  const by = o.rematchBy instanceof Set ? o.rematchBy : new Set(o.rematchBy ?? []);
  const left = Number.isFinite(until) ? until - Date.now() : 0;
  const tick = Number.isFinite(until) ? `<span data-ol-tick data-ol-until="${until}">${clock(left)}</span>` : '';
  const off = (why) => `<button class="btn btn-primary ol-rematch" type="button" disabled>Revanche<small>${why}</small></button>`;
  if (o.over?.reason == null) return off('un instant…'); // l'état « over » arrive avant le message over du serveur
  if (until == null) return off('plus possible'); // duel effacé côté serveur
  if (!Array.isArray(o.over.deltas)) return off('un instant…'); // note pas encore enregistrée : un second over suivra
  if (left <= 0) return off('délai passé');
  if (o.connected === false && !by.has(seat)) return off('reconnexion…');
  if (by.has(seat)) return `<button class="btn btn-primary ol-rematch is-waiting" type="button" aria-disabled="true" data-ol-until-render="${until}">En attente de ${foe}…<small>encore ${tick}</small></button>`;
  if (by.has(1 - seat)) return `<button class="btn btn-primary ol-rematch is-asked" type="button" data-act="online-rematch" data-ol-until-render="${until}">Accepter la revanche<small>${foe} la demande, encore ${tick}</small></button>`;
  return `<button class="btn btn-primary ol-rematch" type="button" data-act="online-rematch" data-ol-until-render="${until}">Revanche<small>encore ${tick}</small></button>`;
}

export function overHtml(g, core) {
  coreRef = core;
  const o = O(core) ?? {};
  const over = o.over ?? {};
  const seat = g?.online?.seat ?? o.seat ?? 0;
  const reason = over.reason ?? END.score;
  const winner = over.winner ?? (g?.winners?.length === 1 ? g.winners[0] : null);
  const names = [0, 1].map((i) => g?.players?.[i]?.name ?? o.players?.[i]?.name ?? (i === seat ? meName(core) || 'Toi' : o.foe?.name ?? 'Adversaire'));
  const foe = core.esc(names[1 - seat]);
  const cancelled = reason === END.cancel;
  const title = cancelled ? 'Duel annulé' : winner == null ? 'Égalité' : winner === seat ? 'Victoire' : `${foe} gagne`;
  // classement de la partie : les deux joueurs, scores du serveur
  const rows = g?.players
    ? G.ranking(g.players)
        .map((p) => {
          const i = g.players.indexOf(p) >= 0 ? g.players.indexOf(p) : g.players.findIndex((q) => q.name === p.name);
          return `<li class="row rk ${p.rank === 1 && !cancelled ? 'first' : ''}"${i === 0 || i === 1 ? ` data-taunt-seat="${i}"` : ''}>
          <span class="rk-pos num">${p.rank}</span>
          <span class="row-main"><span class="rk-name">${core.esc(p.name)}${i === seat ? ' <small class="ol-you">toi</small>' : ''}</span>
            <span class="row-sub rk-stats">Moyenne ${core.fmt(G.average(p))} par tour, meilleur tour ${core.fmt(p.bestTurn ?? 0)}</span></span>
          <span class="row-end"><span class="rk-score score-pts">${core.fmt(p.score)}</span></span>
        </li>`;
        })
        .join('')
    : '';
  // cote : avant (au début du duel) › après, et l'écart (message over du serveur)
  const deltas = Array.isArray(over.deltas) ? over.deltas : null;
  const before = (i) => Number(o.players?.[i]?.trophies ?? (i === seat && meProfile(core) ? duelOf(meProfile(core)) : o.foe?.trophies));
  const troph = deltas
    ? [seat, 1 - seat]
        .map((i) => {
          const d = Number(deltas[i]);
          if (!Number.isFinite(d)) return '';
          const from = Number.isFinite(before(i)) ? before(i) : null;
          const dir = d > 0 ? 'up' : d < 0 ? 'down' : '';
          const path = from == null ? '' : `<span class="tr-from">${core.fmt(from)}</span><span class="tr-arrow" aria-hidden="true">›</span><b class="tr-to" data-from="${from}" data-to="${from + d}">${core.fmt(from + d)}</b>`;
          return `<li class="row tr-evo ${dir}">
            <span class="row-main">${core.esc(names[i])}${i === seat ? ' <small class="ol-you">toi</small>' : ''}</span>
            <span class="row-end tr-path num" aria-label="${from == null ? '' : `cote de ${core.fmt(from)} à ${core.fmt(from + d)}, `}${core.signed(d)}">${core.ico('sword', 'troph-ico')}${path}<span class="pill rk-delta ${dir}">${core.signed(d)}</span></span>
          </li>`;
        })
        .join('')
    : '';
  const trophBlock = troph
    ? `<section class="stack over-troph" style="--gap:8px"><h2 class="over-h">Cote en ligne</h2><ul class="list">${troph}</ul></section>`
    : `<p class="hint over-note">${cancelled ? 'Rien n’est compté.' : 'Cote comptée dans un instant.'}</p>`;
  return `
  <main class="screen over players-2 ol-over">
    <header class="stack over-head" style="--gap:4px">
      ${cancelled ? '' : tauntButton(core, 'ol-over-taunt')}
      <h1 class="t-32 over-title">${title}</h1>
      <p class="muted over-sub">${motive(core, reason, winner, seat, foe)}</p>
    </header>
    ${rows ? `<ol class="list rk-list" style="margin-top:16px">${rows}</ol>` : ''}
    ${trophBlock}
    <div class="action-bar over-actions ol-over-actions">
      ${cancelled ? '' : rematchButton(core, o, seat, foe)}
      <button class="btn btn-secondary ol-again" type="button" data-act="online-again">Nouvelle recherche</button>
      <button class="btn btn-secondary ol-leave" type="button" data-act="online-leave" aria-label="Retour à la page En ligne">Retour</button>
    </div>
  </main>`;
}

/* ------------------------------------------------------------------ */
/* Recherche : profil obligatoire                                       */
/* ------------------------------------------------------------------ */

/** Lance la recherche ; sans profil, « Qui es-tu ? » d'abord (la recherche part au choix du profil). */
export function search(core) {
  const o = O(core);
  if (!o?.search) {
    core.toast('Jeu en ligne indisponible', { sub: 'Cette version de l’app ne sait pas encore jouer en ligne.', tone: 'bad', now: true });
    return;
  }
  const g = core.getGame();
  if (g && !isOnlineGame(g)) return;
  if (!meName(core)) {
    pending = Date.now();
    openAsk(core);
    return;
  }
  const pid = core.mePid ? core.mePid() : meProfile(core)?.id;
  if (!pid) {
    // profil choisi, pas encore créé côté serveur (hors ligne, ou en cours) : la recherche part à son arrivée
    pending = Date.now();
    core.toast('Ton profil se prépare', { sub: 'La recherche partira dès qu’il est prêt.', now: true });
    return;
  }
  pending = 0;
  if (core.live.active) core.leaveTable();
  searchAt = Date.now();
  page = true;
  try {
    o.search();
  } catch (e) {
    console.warn('[en ligne]', e);
  }
  core.render();
}

/** Profil choisi ou arrivé (app.js : « Qui es-tu ? » validé, profils reçus) : la recherche demandée part. */
export function afterMe(core) {
  if (!pending) return;
  if (Date.now() - pending > 120_000 || (core.getGame() && !isOnlineGame(core.getGame()))) {
    pending = 0;
    return;
  }
  if (!meName(core)) return;
  if (!(core.mePid ? core.mePid() : meProfile(core)?.id)) return; // en attente du profil serveur
  search(core);
}

/** « Qui es-tu ? » refermé sans choisir : la recherche demandée est oubliée. */
export function dropPending() {
  pending = 0;
}

/** Une table ou une partie locale commence : la recherche s'arrête (les deux ne vont pas ensemble). */
export function stopSearch(core, why = '') {
  if (!searching(core)) return false;
  try {
    O(core).cancel();
  } catch (e) {
    console.warn('[en ligne]', e);
  }
  core.toast('Recherche arrêtée', { sub: why, now: true });
  return true;
}

/* ------------------------------------------------------------------ */
/* Changements de core.online (app.js : crochet de redessin)           */
/* ------------------------------------------------------------------ */

let lastPhase = CLIENT.idle;
let lastErr = null;
/** À chaque changement de core.online : messages des transitions. Rend la phase précédente. */
export function onChange(core, kind) {
  coreRef = core;
  const ph = phaseOf(core);
  const prev = lastPhase;
  const err = O(core)?.error ?? null;
  lastPhase = ph;
  if (ph === CLIENT.searching && prev !== CLIENT.searching && !searchAt) searchAt = Date.now();
  if (ph !== CLIENT.searching && prev === CLIENT.searching) searchAt = 0;
  // une erreur pendant qu'on est ailleurs : un toast (la page la détaille)
  if (ph === CLIENT.error && (prev !== CLIENT.error || err !== lastErr) && !(page && !core.getGame())) {
    const e = ERRORS[err] ?? ['Jeu en ligne interrompu', ''];
    core.toast(e[0], { sub: e[1], tone: 'bad', ms: 3200, now: true });
  }
  lastErr = err;
  // duel annulé avant de commencer (l'un des deux pas prêt) : celui qui l'était repart seul en file
  if (kind === 'cancelled') {
    if (ph === CLIENT.searching) core.toast('Duel annulé : ton adversaire n’était pas prêt', { sub: 'Tu repars dans la file. Rien n’est compté.', ms: 3600, now: true });
    else core.toast('Duel annulé avant de commencer', { sub: 'Rien n’est compté.', ms: 3200, now: true });
  }
  // fin du duel quittée : retour sur la page En ligne
  if (ph === CLIENT.idle && [CLIENT.over, CLIENT.found, CLIENT.playing].includes(prev)) page = true;
  if (ph === CLIENT.idle && prev === CLIENT.over) {
    refreshCount(core, true);
    // retour sur la page après un duel : le bilan « En ligne : V-D » a changé
    statsFor = '';
    loadStats(core);
  }
  return prev;
}

/* ------------------------------------------------------------------ */
/* Minuteur local : chrono, comptes à rebours, fenêtre de cote           */
/* ------------------------------------------------------------------ */

let ticker = 0;
function tick() {
  const core = coreRef;
  const now = Date.now();
  let redraw = false;
  for (const el of document.querySelectorAll('[data-ol-tick][data-ol-since]')) {
    const ms = now - Number(el.dataset.olSince);
    for (const t of el.matches('.ol-search') ? el.querySelectorAll('.ol-chrono[data-ol-since]') : [el]) t.textContent = clock(ms);
    const r = el.matches('.ol-search') && core ? rangeOf(core, ms) : null;
    if (r) {
      const box = el.querySelector('[data-ol-range]');
      box?.style.setProperty('--k', r.k.toFixed(3));
      const txt = el.querySelector('[data-ol-range-txt]');
      if (txt && txt.textContent !== r.text) txt.textContent = r.text;
      const lonely = el.querySelector('[data-ol-lonely]');
      if (lonely?.hidden && now >= Number(el.dataset.olLonelyAt)) redraw = true;
    }
  }
  for (const el of document.querySelectorAll('[data-ol-tick][data-ol-until]')) el.textContent = clock(Number(el.dataset.olUntil) - now);
  for (const el of document.querySelectorAll('[data-ol-until-render]')) if (now >= Number(el.dataset.olUntilRender)) redraw = true;
  for (const el of document.querySelectorAll('.ol-clock[data-deadline]')) {
    const left = Number(el.dataset.deadline) - now;
    el.style.setProperty('--k', Math.max(0, Math.min(1, left / T.decide)).toFixed(3));
    el.classList.toggle('is-hurry', left <= 10_000);
    const b = el.querySelector('b');
    if (b) b.textContent = clock(left);
    el.setAttribute('aria-label', `Temps pour jouer : ${Math.max(0, Math.ceil(left / 1000))} secondes`);
  }
  if (redraw) core?.render();
}

/** Après chaque rendu (app.js) : le minuteur tourne tant qu'un élément en a besoin. */
export function sync(core) {
  coreRef = core;
  const need = !!document.querySelector('[data-ol-tick], [data-ol-until-render]');
  if (need && !ticker) ticker = setInterval(tick, 250);
  else if (!need && ticker) {
    clearInterval(ticker);
    ticker = 0;
  }
  if (page && !core.getGame() && !searching(core)) refreshCount(core);
  mountPlates();
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  'online-open': (_el, core) => {
    core.closePane();
    open(core);
  },
  'online-back': (_el, core) => {
    page = false;
    core.render();
  },
  'online-search': (_el, core) => search(core),
  'online-cancel': (_el, core) => {
    try {
      O(core)?.cancel();
    } catch (e) {
      console.warn('[en ligne]', e);
    }
    core.render();
  },
  'online-me': (_el, core) => openAsk(core),
  'online-me-tab': (_el, core) => core.openPane('moi'),
  'online-reload': () => location.reload(),
  'online-table': (_el, core) => core.openPane('table'),
  'online-rematch': (_el, core) => O(core)?.rematch(),
  'online-again': (_el, core) => {
    const o = O(core);
    if (!o) return;
    page = true;
    o.leave?.();
    search(core);
  },
  'online-leave': (_el, core) => {
    page = true;
    O(core)?.leave?.();
    core.render();
  },
};
