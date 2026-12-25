// Onglet Classement : trophées (profils partagés), parties passées, cette partie, habitués de l'appareil.
import * as G from '../game.js';
import { headHtml } from '../heads.js';
import * as S from '../store.js';
import { POWERS } from '../powers.js';
import { lookOf, levelOf } from '../unlocks.js';
import { plateHtml } from './plate.js';
import { pruneShared } from './arms.js';
import { ensureFx, mountBanners, FX_BLEED } from './fx.js';
import { isDesk } from './wide.js';

export const title = 'Classement';

let tab = null; // onglet choisi (null : selon le contexte)
const STEP = 25; // bannières montrées d'un coup (puis « Afficher la suite »)
let shown = STEP;
/** Bannières déjà dessinées (même profil, même apparence : même SVG), pour ne pas tout refaire à chaque mise à jour. */
const plateMemo = new Map();
function rankPlate(p, core, rankN) {
  const look = lookOf(p.name, p);
  const key = JSON.stringify([p, look, core.headOf(p.name), rankN]);
  let html = plateMemo.get(key);
  // dessins partagés (médailles, cadre : js/ui/arms.js, sharedSvg) retirés de la page depuis : on redessine
  if (html && typeof document !== 'undefined' && (html.match(/#sh-[a-z]+/g) ?? []).some((h) => !document.getElementById(h.slice(1)))) html = null;
  if (!html) {
    if (plateMemo.size > 400) plateMemo.clear();
    // bannière basse (300 × 68), numéro de rang posé sur le cadre (coin bas gauche)
    html = plateHtml({ ...p, head: core.headOf(p.name) }, look, { h: 68, rankN, cls: 'rank-plate', level: levelOf(p).level });
    plateMemo.set(key, html);
  }
  return html;
}

const TABS = [
  ['trophees', 'Trophées'],
  ['parties', 'Parties'],
  ['partie', 'En cours'],
  ['habitues', 'Habitués'],
];

function current(core) {
  const g = core.getGame();
  const inGame = !!g && g.phase !== 'over';
  if (tab === 'partie' && !g) tab = null;
  return tab ?? (inGame && g.log?.length ? 'partie' : 'trophees');
}

function ago(ms) {
  if (!ms) return '';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return "à l'instant";
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function trophies(core) {
  const { esc, fmt, plural } = core;
  if (!core.profiles.ready) return `<p class="empty">Le classement partagé n'est pas disponible sur cet appareil pour l'instant.</p>`;
  const list = core.profiles
    .list()
    .filter((p) => p && p.name)
    .slice()
    .sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0));
  const pending = core.profiles.pending() | 0;
  const synced = core.profiles.syncInfo()?.at || null;
  const foot = `<p class="rank-sync">${synced ? `Mis à jour ${ago(synced)}` : ''}${pending ? `${synced ? ' · ' : ''}${plural(pending, 'envoi')} en attente` : ''}
      <button class="btn btn-ghost" type="button" data-act="rank-refresh">Actualiser</button></p>`;
  if (!list.length) return `<p class="empty">Aucun profil pour l'instant : termine une partie à deux joueurs nommés pour entrer au classement.</p>${foot}`;
  let rank = 0;
  let prev = null;
  const ranks = list.map((p, k) => {
    if (p.trophies !== prev) rank = k + 1;
    prev = p.trophies;
    return rank;
  });
  const more = list.length - shown;
  // --fxb : débord des effets (js/ui/fx.js, FX_BLEED), pour les marges de la liste en grand écran (css/wide-panes.css)
  return `<ol class="rk-list troph-list rk-plates" style="--fxb:${FX_BLEED}">${list
    .slice(0, shown)
    .map((p, k) => {
      const rank = ranks[k];
      return `<li class="troph-row is-plate" data-key="rk-${esc(p.id)}">
        <div class="tr-slide"><span class="tr-pos" aria-hidden="true"></span>
        <button class="tr-plate" type="button" data-act="rank-profile" data-id="${esc(p.id)}" aria-label="${rank}${rank === 1 ? 'er' : 'e'} : fiche de ${esc(p.name)}, ${fmt(p.trophies ?? 0)} trophées, ${plural(p.wins ?? 0, 'victoire')}">${rankPlate(p, core, rank)}</button></div>
      </li>`;
    })
    .join('')}</ol>${more > 0 ? `<button class="btn btn-ghost rank-more" type="button" data-act="rank-more">Afficher la suite (${more})</button>` : ''}${foot}`;
}

/** Duel en ligne (partie gardée sur l'appareil) : étiquette « En ligne », et « Abandon » s'il s'est fini ainsi. */
const isOnlinePast = (g) => !!g.online || g.mode === 'online' || String(g.id ?? '').startsWith('online:');
function onlineTags(g) {
  if (!isOnlinePast(g)) return '';
  const why = g.online?.reason ?? g.reason ?? g.end;
  return `<span class="pill pg-online">En ligne</span>${['resign', 'timeout', 'gone'].includes(why) ? '<span class="pill pg-online is-end">Abandon</span>' : ''}`;
}

function deltaFor(g, p) {
  const d = g.deltas?.find((x) => (p.pid && x.pid === p.pid) || String(x.name ?? '').toLowerCase() === p.name.toLowerCase());
  return d && Number.isFinite(d.delta) ? d.delta : null;
}

function parties(core) {
  const { esc, fmt } = core;
  const past = S.loadPast();
  if (!past.length) return `<p class="empty">Les parties terminées s'afficheront ici.</p>`;
  if (asTable(core)) return partiesTable(core, past);
  return `<ol class="past">${past
    .map((g) => {
      const date = new Date(g.endedAt || g.at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const ranked = g.players.map((p, i) => ({ ...p, win: g.winners?.includes(i) })).sort((a, b) => b.score - a.score);
      return `<li class="past-game">
        <p class="pg-head"><span>${date}</span><span>${onlineTags(g)}${g.mode === 'powers' ? 'pouvoirs · ' : ''}objectif ${fmt(g.target)} · ${core.num(g.diceCount)} dés</span></p>
        <p class="pg-players">${ranked
          .map((p) => {
            const d = deltaFor(g, p);
            return `<span class="${p.win ? 'win' : ''}">${p.win ? core.ico('star', 'win-ico') : ''}${esc(p.name)} <b>${fmt(p.score)}</b>${
              d === null ? '' : ` <small class="pg-delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${core.signed(d)}</small>`
            }</span>`;
          })
          .join('')}</p>
      </li>`;
    })
    .join('')}</ol><button class="btn btn-ghost" type="button" data-act="rank-clear-past">Effacer l'historique des parties</button>`;
}

function partie(core) {
  const { esc, fmt, plural } = core;
  const game = core.getGame();
  const log = game?.log ?? [];
  if (!log.length) return `<p class="empty">Aucun tour joué pour l'instant.</p>`;
  return `<ul class="list avg-list">${game.players
    .map(
      (p) => `<li class="row avg-row"><span class="row-main avg-name">${esc(p.name)}<span class="row-sub">${plural(p.turns, 'tour')} joué${p.turns > 1 ? 's' : ''}</span></span>
        <span class="row-end avg-val"><b class="num">${fmt(G.average(p))}</b><small>par tour</small></span></li>`
    )
    .join('')}</ul>${logHtml(core, game)}`;
}

/**
 * Journal des tours, le plus récent en haut, groupé par manche : <ol class="log"> (.log-round, .log-row).
 * Onglet « En cours » du Classement, et journal de la partie sur ordinateur (js/ui/game.js).
 * limit : nombre d'entrées au plus (les plus récentes). Chaîne vide si aucun tour n'a été joué.
 */
export function logHtml(core, game, { limit = Infinity } = {}) {
  const { esc, fmt } = core;
  const log = game?.log ?? [];
  if (!log.length) return '';
  let round = null;
  let body = '<ol class="log">';
  const last = Number.isFinite(limit) ? log.slice(Math.max(0, log.length - Math.max(0, Math.floor(limit)))) : log;
  for (const e of last.slice().reverse()) {
    if (e.r !== round) {
      round = e.r;
      body += `<li class="log-round">Manche ${core.num(round)}</li>`;
    }
    const name = esc(game.players[e.p]?.name ?? '?');
    if (e.t === 'tdb') {
      body += e.pts
        ? `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">trou de bite (${esc(game.players[e.from]?.name ?? '?')})</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`
        : `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">trou de bite : rejoue</span><span class="lg-pts">0</span><span class="lg-total">${fmt(e.total)}</span></li>`;
      continue;
    }
    if (e.t === 'fion') {
      body += `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">fion : brelan de ${core.num(e.face)}</span><span class="lg-pts">0</span><span class="lg-total">${fmt(e.total)}</span></li>`;
      continue;
    }
    if (e.t === 'fion-wrong') {
      body += `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">fion à tort</span><span class="lg-pts down">${e.pts ? '−' + fmt(e.pts) : '0'}</span><span class="lg-total">${fmt(e.total)}</span></li>`;
      continue;
    }
    if (e.t === 'steal') {
      body += `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">vole ${esc(game.players[e.from]?.name ?? '?')}</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`;
      continue;
    }
    body +=
      e.t === 'bank'
        ? `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">${e.save ? `sauvé (${esc(POWERS[e.save]?.short ?? '')})` : 'encaisse'}</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`
        : `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">${e.wrong ? 'fion à tort' : e.fion != null ? `fion (${esc(game.players[e.fion]?.name ?? '?')})` : 'rien ne marque'}</span><span class="lg-pts down">${e.pts ? '−' + fmt(e.pts) : '0'}</span><span class="lg-total">${fmt(e.total)}</span></li>`;
  }
  return body + '</ol>';
}

/** Chiffres d'un habitué sur les parties gardées de l'appareil, celles jouées sous un ancien nom comprises. */
function regularOf(core, name, past) {
  const id = core.profiles.byName(name)?.id;
  let played = 0;
  let wins = 0;
  let best = 0;
  let total = 0;
  let pts = 0;
  let turns = 0;
  for (const g of past) {
    let i = id ? g.players.findIndex((p) => S.pastPid(g, p) === id) : -1;
    if (i < 0) i = g.players.findIndex((p) => p.name.toLowerCase() === name.toLowerCase() && (!id || !S.pastPid(g, p)));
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
  return { played, wins, best, avgScore: played ? Math.round(total / played) : null, perTurn: turns ? Math.round(pts / turns) : null };
}

function habitues(core) {
  const { esc, fmt, plural } = core;
  const past = S.loadPast();
  const roster = S.loadRoster();
  if (!roster.length) return `<p class="empty">Les joueurs de tes parties seront retenus ici.</p>`;
  if (asTable(core)) return habituesTable(core, roster, past);
  return `<p class="hint">Les joueurs retenus sur cet appareil, d'après ses ${S.MAX_PAST} dernières parties.</p><ol class="roster-list">${roster
    .map((name) => {
      const { played, wins, best, avgScore, perTurn } = regularOf(core, name, past);
      const avg = [];
      if (avgScore !== null) avg.push(`score moyen ${fmt(avgScore)}`);
      if (perTurn !== null) avg.push(`${fmt(perTurn)} par tour`);
      const prof = core.profiles.byName(name);
      return `<li class="rs-row">
        <span class="rs-name">${esc(name)}${prof && Number.isFinite(prof.trophies) ? ` <small class="rs-troph">${core.ico('trophy', 'troph-ico')}${fmt(prof.trophies)}</small>` : ''}</span>
        <span class="rs-stats">${plural(played, 'partie')} · ${plural(wins, 'victoire')}${best ? ` · meilleur tour ${fmt(best)}` : ''}${avg.length ? `<br>moyenne : ${avg.join(' · ')}` : ''}</span>
        <button class="icon-btn rs-forget" type="button" data-act="rank-forget" data-name="${esc(name)}" aria-label="Oublier ${esc(name)}">${core.ico('trash')}</button>
      </li>`;
    })
    .join('')}</ol>`;
}

/* ---------- Classement agrandi sur ordinateur (bouton Agrandir) : Parties et Habitués en tableaux ----------
   Mêmes données que les listes ; colonnes en grille CSS (css/wide-panes.css : .rk-table), rangées .list > .row.
   Rendu seulement en page sur ordinateur : la colonne, la tablette et le téléphone gardent les listes. */
const asTable = (core) => isDesk() && !!core.paneIsPage?.();
const cell = (cls, html, role = 'cell') => `<span class="rt-c ${cls}" role="${role}">${html}</span>`;

function partiesTable(core, past) {
  const { esc, fmt } = core;
  const MODE = { powers: 'Pouvoirs', adventure: 'Campagne' };
  const head = `<div class="row rt-head" role="row">${cell('rt-date', 'Date', 'columnheader')}${cell('rt-mode', 'Partie', 'columnheader')}${cell(
    'rt-win',
    'Vainqueur',
    'columnheader'
  )}${cell('rt-who', 'Joueurs et scores', 'columnheader')}</div>`;
  const rows = past
    .map((g) => {
      const when = new Date(g.endedAt || g.at);
      const day = when.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
      const hour = when.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      const ranked = g.players.map((p, i) => ({ ...p, win: g.winners?.includes(i) })).sort((a, b) => b.score - a.score);
      const wins = ranked.filter((p) => p.win);
      const delta = (p) => {
        const d = deltaFor(g, p);
        return d === null ? '' : ` <small class="pg-delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${core.signed(d)}</small>`;
      };
      const who = (p) =>
        `<span class="rt-p${p.win ? ' win' : ''}">${headHtml(core.headOf(p.name), 'rt-head-ico')}<span class="rt-name">${esc(p.name)}</span> <b class="num">${fmt(p.score)}</b>${delta(p)}</span>`;
      return `<div class="row rt-row" role="row">
        ${cell('rt-date', `<b>${esc(day)}</b><small>${esc(hour)}</small>`)}
        ${cell('rt-mode', `<b>${isOnlinePast(g) ? 'En ligne' : MODE[g.mode] ?? 'Classique'}</b>${isOnlinePast(g) ? onlineTags(g).replace(/^<span class="pill pg-online">En ligne<\/span>/, '') : ''}<small>objectif ${fmt(g.target)} · ${core.num(g.diceCount)} dés</small>`)}
        ${cell('rt-win', wins.length ? wins.map((p) => `<span class="rt-p win">${core.ico('star', 'win-ico')}<span class="rt-name">${esc(p.name)}</span></span>`).join('') : '–')}
        ${cell('rt-who', ranked.map(who).join(''))}
      </div>`;
    })
    .join('');
  return `<div class="list rk-table rt-past" role="table" aria-label="Parties terminées">${head}${rows}</div><button class="btn btn-ghost" type="button" data-act="rank-clear-past">Effacer l'historique des parties</button>`;
}

function habituesTable(core, roster, past) {
  const { esc, fmt } = core;
  const COLS = [
    ['rt-name-c', 'Joueur'],
    ['rt-n', 'Trophées'],
    ['rt-n', 'Parties'],
    ['rt-n', 'Victoires'],
    ['rt-n', 'Meilleur tour'],
    ['rt-n', 'Score moyen'],
    ['rt-n', 'Par tour'],
    ['rt-act', '<span class="sr-only">Oublier</span>'],
  ];
  const head = `<div class="row rt-head" role="row">${COLS.map(([c, t]) => cell(c, t, 'columnheader')).join('')}</div>`;
  const num = (v) => (v === null || v === undefined ? '<span class="muted">–</span>' : fmt(v));
  const rows = roster
    .map((name) => {
      const r = regularOf(core, name, past);
      const prof = core.profiles.byName(name);
      const troph = prof && Number.isFinite(prof.trophies) ? `${core.ico('trophy', 'troph-ico')}${fmt(prof.trophies)}` : '<span class="muted">–</span>';
      return `<div class="row rt-row" role="row">
        ${cell('rt-name-c', `${headHtml(core.headOf(name), 'rt-head-ico')}<span class="rt-name">${esc(name)}</span>`)}
        ${cell('rt-n rt-troph', troph)}
        ${cell('rt-n', fmt(r.played))}
        ${cell('rt-n', fmt(r.wins))}
        ${cell('rt-n', r.best ? fmt(r.best) : num(null))}
        ${cell('rt-n', num(r.avgScore))}
        ${cell('rt-n', num(r.perTurn))}
        ${cell('rt-act', `<button class="icon-btn rs-forget" type="button" data-act="rank-forget" data-name="${esc(name)}" aria-label="Oublier ${esc(name)}">${core.ico('trash')}</button>`)}
      </div>`;
    })
    .join('');
  return `<div class="list rk-table rt-regulars" role="table" aria-label="Habitués de l'appareil">${head}${rows}</div>`;
}

/* ---------- Fiche d'un profil (GET /api/profiles/:id/stats) ---------- */

// (chiffres venus du serveur : toujours forcés en nombres avant d'entrer dans la page)
const pct = (x) => `${Math.round((Number(x) || 0) * 100)} %`;
const one = (x) => (Number(x) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Courbe des trophées : polyligne sur les valeurs après chaque partie notée. */
function curve(history, core) {
  if (history.length < 2) return '';
  const v = history.map((h) => core.num(h.after));
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = Math.max(1, hi - lo);
  const W = 300;
  const H = 90;
  const pts = v.map((y, i) => [(i / (v.length - 1)) * W, H - 8 - ((y - lo) / span) * (H - 16)]);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return `<figure class="pf-curve"><div class="pf-plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <polygon points="0,${H} ${line} ${W},${H}" class="pf-area"/>
      <polyline points="${line}" class="pf-line" vector-effect="non-scaling-stroke"/>
    </svg><i class="pf-dot" style="left:${(lx / W) * 100}%;top:${(ly / H) * 100}%"></i></div>
    <figcaption><span>${core.fmt(lo)}</span><span>${history.length} parties notées</span><span>${core.fmt(hi)}</span></figcaption></figure>`;
}

const RIVALS = 8; // adversaires montrés d'office, les autres sur demande

/** Sections de statistiques d'une fiche (GET /api/profiles/:id/stats), pour la page profil. */
export function statsHtml(core, d, { all = false } = {}) {
  const { esc, fmt, plural, num } = core;
  const st = d.style;
  const tile = (v, label) => `<li class="pf-tile"><b class="num">${v}</b><span>${label}</span></li>`;
  const streak = d.streak && d.streak.n >= 2 ? `${num(d.streak.n)} ${d.streak.win ? 'victoires' : 'défaites'} d’affilée` : '';
  const form = d.form?.length
    ? `<section class="pf-sec"><h3 class="pf-h">Forme</h3><ol class="pf-form" aria-label="Dix dernières parties, de la plus ancienne à la plus récente">${d.form
        .map((r) => `<li class="${r === 'V' ? 'win' : 'loss'}" title="${r === 'V' ? 'Victoire' : 'Défaite'}">${r === 'V' ? 'V' : 'D'}</li>`)
        .join('')}</ol>${streak ? `<p class="hint">${streak}</p>` : ''}</section>`
    : '';
  // jauge Prudent ↔ Téméraire : dés encore en main au moment d'encaisser (4 → prudent, 1 → téméraire)
  const risk = st ? Math.max(0, Math.min(1, (4 - num(st.leftAtBank)) / 3)) : 0;
  const style = st
    ? `<section class="pf-sec pf-style"><h3 class="pf-h">Manière de jouer</h3>
        ${st.style ? `<p class="pf-style-name">${esc(st.style.label)}</p><p class="pf-style-line">${esc(st.style.line)}</p>` : ''}
        ${st.style?.tags?.length ? `<p class="pf-tags">${st.style.tags.map((t) => `<button class="chip" type="button" data-act="pro-tag" data-tag="${esc(t)}">${esc(t)}${core.ico('info')}</button>`).join('')}</p>` : ''}
        <div class="pf-gauge" role="img" aria-label="Prise de risque : ${Math.round(risk * 100)} sur 100"><span>Prudent</span><i style="--at:${risk}"></i><span>Téméraire</span></div>
        <ul class="pf-tiles">
          ${tile(fmt(st.perTurn), 'points par tour')}
          ${tile(fmt(st.avgBank), 'par encaissement')}
          ${tile(fmt(st.bestTurn), 'meilleur tour')}
          ${tile(pct(st.farkleRate), 'tours à vide')}
          ${tile(one(st.rerollsPerTurn), 'relances par tour')}
          ${tile(one(st.leftAtBank), 'dés en main à l’encaissement')}
        </ul>
        <p class="hint">Sur ${plural(st.games, 'partie')} et ${plural(st.turns, 'tour')}${st.hotPerGame ? ` · ${one(st.hotPerGame)} main${st.hotPerGame >= 2 ? 's' : ''} pleine${st.hotPerGame >= 2 ? 's' : ''} par partie` : ''}.</p>
      </section>`
    : `<section class="pf-sec"><h3 class="pf-h">Manière de jouer</h3><p class="hint">Elle se dessinera au fil des prochaines parties : le détail des tours n’était pas encore enregistré.</p></section>`;
  // règles orales : dites en premier, subies sur son lancer, criées à tort
  const o = st?.oral;
  const oral =
    o && o.tdb + o.tdbHit + o.fion + o.fionHit + o.fionWrong > 0
      ? `<section class="pf-sec pf-oral"><h3 class="pf-h">Règles orales</h3><ul class="list pf-orals">
        <li class="row"><span class="row-main"><b>Trou de bite</b><small>dit le premier · subi sur son lancer</small></span><span class="row-end num pf-o"><b class="up">${num(o.tdb)}</b> · <b class="down">${num(o.tdbHit)}</b></span></li>
        <li class="row"><span class="row-main"><b>Fion</b><small>dit le premier · subi · crié à tort</small></span><span class="row-end num pf-o"><b class="up">${num(o.fion)}</b> · <b class="down">${num(o.fionHit)}</b> · <b class="down">${num(o.fionWrong)}</b></span></li>
      </ul>${o.tdb + o.fion >= 3 ? `<p class="hint">${o.tdb + o.fion >= o.tdbHit + o.fionHit ? 'Bonne oreille : souvent le premier à crier.' : 'Se fait souvent prendre de vitesse.'}</p>` : ''}</section>`
      : st
        ? `<section class="pf-sec pf-oral"><h3 class="pf-h">Règles orales</h3><p class="hint">Aucun « Trou de bite » ni « Fion » encore compté (depuis cette version).</p></section>`
        : '';
  // adversaires (sans les bots), du plus rencontré au moins rencontré ; toucher un joueur ouvre sa page (js/ui/profile.js, pro-rival)
  const rivalRow = (o) => {
    const id = o.id ?? core.profiles.byName(o.name)?.id;
    const inner = `<span class="row-main">${headHtml(core.headOf(o.name), 'pf-rhead')}<span class="pf-rname">${esc(o.name)}</span><small>${plural(num(o.games), 'partie')}</small></span>
          <span class="row-end pf-h2h num"><b class="${o.won > o.lost ? 'up' : o.won < o.lost ? 'down' : ''}">${num(o.won)} – ${num(o.lost)}</b></span>`;
    return id
      ? `<li class="row pf-rival"><button class="pf-rival-btn" type="button" data-act="pro-rival" data-id="${esc(id)}" aria-label="Page de ${esc(o.name)} : ${plural(num(o.games), 'partie')}, ${num(o.won)} fois devant, ${num(o.lost)} fois derrière">${inner}${core.ico('chevron', 'pf-rgo')}</button></li>`
      : `<li class="row pf-rival">${inner}<i class="pf-rgo"></i></li>`;
  };
  const met = (d.rivals ?? []).filter((o) => !o.bot).sort((a, b) => num(b.games) - num(a.games));
  const more = met.slice(RIVALS);
  const rivals = met.length
    ? `<section class="pf-sec"><h3 class="pf-h">Adversaires</h3><ul class="list pf-rivals">${met.slice(0, RIVALS).map(rivalRow).join('')}</ul>${
        more.length ? `<details class="pf-more"${all ? ' open' : ''}><summary class="btn btn-ghost btn-block" data-act="pro-more">Voir les ${more.length} autres</summary><ul class="list pf-rivals">${more.map(rivalRow).join('')}</ul></details>` : ''
      }<p class="hint">Devant / derrière l’adversaire, partie par partie.</p></section>`
    : '';
  return `${curve(d.history, core)}
    <ul class="pf-tiles">
      ${tile(d.games ? pct(d.wins / d.games) : '–', `${plural(d.wins, 'victoire')} sur ${plural(d.games, 'partie')}`)}
      ${tile(d.games ? one(d.avgRank) : '–', 'place moyenne')}
      ${tile(fmt(d.avgScore), 'score moyen')}
      ${tile(fmt(d.bestScore), 'meilleur score')}
    </ul>
    ${form}${style}${oral}${rivals}
    ${d.modes?.powers && !d.split ? `<p class="hint pf-modes">${plural(d.modes.classic, 'partie')} classique${d.modes.classic > 1 ? 's' : ''} · ${num(d.modes.powers)} avec pouvoirs</p>` : ''}`;
}

export function render(_game, core, arg) {
  if (arg?.tab) {
    tab = arg.tab;
    arg.tab = null;
  }
  const on = current(core);
  const game = core.getGame();
  const tabs = TABS.filter(([k]) => k !== 'partie' || game);
  const body = { trophees: trophies, parties, partie, habitues }[on](core);
  return `<h2 class="pane-title">Classement</h2>
    <div class="seg rank-tabs" role="tablist">${tabs
      .map(([k, label]) => `<button type="button" role="tab" data-act="rank-tab" data-tab="${k}" aria-selected="${k === on}">${label}</button>`)
      .join('')}</div>
    <div class="rank-body hist-body" data-tab="${on}">${body}</div>
    <button class="btn btn-ghost rank-essai" type="button" data-act="rank-essai">Profil d’essai : tout essayer</button>`;
}

/* Bannières du classement : ce qui bouge est fait de calques entiers (déplacés, fondus) que le navigateur compose sans
   rien redessiner. Au plus 6 bannières animées à la fois, celles hors de l'écran figées (js/ui/fx.js, mountBanners). */
/** Conteneur qui défile autour de el (#pane, ou la feuille quand le panneau y est logé) ; null : la fenêtre. */
export function scrollRoot(el) {
  for (let e = el?.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  }
  return null;
}

/** Fiche ouverte depuis le Classement : position et rangée touchée, rendues au Retour (js/ui/profile.js, pro-back). */
let backTo = null;
function keepBack(el) {
  const box = scrollRoot(el);
  const sel = el.matches('[data-act="rank-profile"]') ? `[data-act="rank-profile"][data-id="${CSS.escape(el.dataset.id)}"]` : `[data-act="${el.dataset.act}"]`;
  backTo = { sel, top: box?.scrollTop ?? 0, off: box ? el.getBoundingClientRect().top - box.getBoundingClientRect().top : 0 };
}
function restoreBack(el) {
  const b = backTo;
  backTo = null;
  const target = el.querySelector(b.sel);
  const box = scrollRoot(target ?? el.querySelector('.rank-body'));
  target?.focus({ preventScroll: true });
  if (!box) return;
  // la rangée touchée revient à la même hauteur ; reprise aux images suivantes, car le panneau peut encore changer de
  // taille juste après le rendu (ordinateur : il repasse de la page à la colonne) ; un geste de l'utilisateur arrête tout
  const fix = () => {
    if (target) box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - b.off;
    else box.scrollTop = b.top;
  };
  fix();
  let stop = false;
  const quit = () => (stop = true);
  const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  evs.forEach((t) => box.addEventListener(t, quit, { passive: true }));
  const t0 = performance.now();
  const again = () => {
    if (stop || !box.isConnected || performance.now() - t0 > 800) return evs.forEach((t) => box.removeEventListener(t, quit));
    fix();
    requestAnimationFrame(again);
  };
  requestAnimationFrame(again);
}

/* Rangées hors de l'écran : rendu suspendu (content-visibility), leurs animations ne coûtent plus rien.
   Réobservées après chaque rendu : morph peut avoir retiré la classe. La racine est le conteneur qui défile (#pane) :
   avec la fenêtre pour racine, la marge de 160 px ne servait à rien (le panneau rogne ce qui dépasse) et une rangée
   passait masquée dès qu'elle sortait du panneau, puis revenait vide un moment. */
let offIO = null;
export function after(el, _core, arg) {
  pruneShared();
  if (arg?.back) {
    arg.back = false;
    if (backTo) restoreBack(el);
  }
  offIO?.disconnect();
  const rows = el.querySelectorAll('.troph-row.is-plate');
  if (!rows.length) return;
  ensureFx();
  mountBanners(el, { scroller: scrollRoot(rows[0]), max: 6 });
  if (!('IntersectionObserver' in window)) return;
  offIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { root: scrollRoot(rows[0]), rootMargin: '160px 0px' });
  rows.forEach((r) => offIO.observe(r));
}

/** Données changées (partie, profils) : on redessine l'onglet s'il en dépend. */
export function sync(core, what = 'game') {
  if (core.paneName() !== 'classement') return;
  const on = current(core);
  if ((what === 'game' && on === 'partie') || (what === 'profiles' && (on === 'trophees' || on === 'parties' || on === 'habitues'))) core.refreshPane('classement');
}

export const actions = {
  'rank-profile': (el, core) => {
    keepBack(el);
    core.openPane('profil', { id: el.dataset.id, from: 'classement' });
  },
  'rank-essai': (el, core) => {
    keepBack(el);
    core.openPane('profil', { id: 'essai', from: 'classement' });
  },
  'rank-more': (_el, core) => {
    shown += STEP * 2;
    core.refreshPane('classement');
  },
  'rank-tab': (el, core) => {
    tab = el.dataset.tab;
    shown = STEP;
    core.refreshPane('classement');
  },
  'rank-clear-past': (_el, core) => {
    S.clearPast();
    core.refreshPane('classement');
  },
  'rank-forget': (el, core) => {
    S.forgetPlayer(el.dataset.name);
    core.refreshPane('classement');
    if (!core.getGame()) core.render();
  },
  'rank-refresh': (_el, core) => {
    core.profiles.flush({ force: true }).then(() => core.profiles.refresh()).then(() => core.refreshPane('classement'));
  },
};
