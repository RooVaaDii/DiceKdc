// Onglet Classement : trophées (profils partagés), parties passées, cette partie, habitués de l'appareil.
import * as G from '../game.js';
import { headHtml } from '../heads.js';
import * as S from '../store.js';
import { POWERS } from '../powers.js';

export const title = 'Classement';

let tab = null; // onglet choisi (null : selon le contexte)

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
  if (!list.length) return `<p class="empty">Aucun profil pour l'instant : terminez une partie à deux joueurs nommés pour entrer au classement.</p>${foot}`;
  let rank = 0;
  let prev = null;
  return `<ol class="rk-list troph-list">${list
    .map((p, k) => {
      if (p.trophies !== prev) rank = k + 1;
      prev = p.trophies;
      return `<li class="troph-row">
        <span class="tr-pos">${rank}</span>
        ${headHtml(core.headOf(p.name), 'tr-crest')}
        <span class="tr-name">${esc(p.name)}</span>
        <span class="tr-troph">${core.ico('trophy', 'troph-ico')}<b>${fmt(p.trophies ?? 0)}</b></span>
        <span class="tr-stats">${plural(p.wins ?? 0, 'victoire')} · ${plural(p.games ?? 0, 'partie')}</span>
        <button class="icon-btn tr-del" type="button" data-act="rank-del" data-id="${esc(p.id)}" aria-label="Supprimer ${esc(p.name)}">${core.ico('trash')}</button>
      </li>`;
    })
    .join('')}</ol>${foot}`;
}

function deltaFor(g, p) {
  const d = g.deltas?.find((x) => (p.pid && x.pid === p.pid) || String(x.name ?? '').toLowerCase() === p.name.toLowerCase());
  return d && Number.isFinite(d.delta) ? d.delta : null;
}

function parties(core) {
  const { esc, fmt } = core;
  const past = S.loadPast();
  if (!past.length) return `<p class="empty">Les parties terminées s'afficheront ici.</p>`;
  return `<ol class="past">${past
    .map((g) => {
      const date = new Date(g.endedAt || g.at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const ranked = g.players.map((p, i) => ({ ...p, win: g.winners?.includes(i) })).sort((a, b) => b.score - a.score);
      return `<li class="past-game">
        <p class="pg-head"><span>${date}</span><span>${g.mode === 'powers' ? 'pouvoirs · ' : ''}objectif ${fmt(g.target)} · ${g.diceCount} dés</span></p>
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
  let round = null;
  let body = `<ul class="list avg-list">${game.players
    .map(
      (p) => `<li class="row avg-row"><span class="row-main avg-name">${esc(p.name)}<span class="row-sub">${plural(p.turns, 'tour')} joué${p.turns > 1 ? 's' : ''}</span></span>
        <span class="row-end avg-val"><b class="num">${fmt(G.average(p))}</b><small>par tour</small></span></li>`
    )
    .join('')}</ul><ol class="log">`;
  for (const e of log.slice().reverse()) {
    if (e.r !== round) {
      round = e.r;
      body += `<li class="log-round">Manche ${round}</li>`;
    }
    const name = esc(game.players[e.p]?.name ?? '?');
    if (e.t === 'tdb') {
      body += e.pts
        ? `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">trou de bite (${esc(game.players[e.from]?.name ?? '?')})</span><span class="lg-pts up">+${fmt(e.pts)}</span><span class="lg-total">${fmt(e.total)}</span></li>`
        : `<li class="log-row"><span class="lg-name">${name}</span><span class="lg-what">trou de bite : rejoue</span><span class="lg-pts">0</span><span class="lg-total">${fmt(e.total)}</span></li>`;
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

function habitues(core) {
  const { esc, fmt, plural } = core;
  const past = S.loadPast();
  const roster = S.loadRoster();
  if (!roster.length) return `<p class="empty">Les joueurs de vos parties seront retenus ici.</p>`;
  return `<ol class="roster-list">${roster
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
      const prof = core.profiles.byName(name);
      return `<li class="rs-row">
        <span class="rs-name">${esc(name)}${prof && Number.isFinite(prof.trophies) ? ` <small class="rs-troph">${core.ico('trophy', 'troph-ico')}${fmt(prof.trophies)}</small>` : ''}</span>
        <span class="rs-stats">${plural(played, 'partie')} · ${plural(wins, 'victoire')}${best ? ` · meilleur tour ${fmt(best)}` : ''}${avg.length ? `<br>moyenne : ${avg.join(' · ')}` : ''}</span>
        <button class="icon-btn rs-forget" type="button" data-act="rank-forget" data-name="${esc(name)}" aria-label="Oublier ${esc(name)}">${core.ico('trash')}</button>
      </li>`;
    })
    .join('')}</ol>`;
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
    <div class="rank-body hist-body" data-tab="${on}">${body}</div>`;
}

/** Données changées (partie, profils) : on redessine l'onglet s'il en dépend. */
export function sync(core, what = 'game') {
  if (core.paneName() !== 'classement') return;
  const on = current(core);
  if ((what === 'game' && on === 'partie') || (what === 'profiles' && (on === 'trophees' || on === 'parties' || on === 'habitues'))) core.refreshPane('classement');
}

export const actions = {
  'rank-tab': (el, core) => {
    tab = el.dataset.tab;
    core.refreshPane('classement');
  },
  'rank-clear-past': (_el, core) => {
    S.clearPast();
    core.refreshPane('classement');
  },
  'rank-del': (el, core) => {
    const p = core.profiles.get(el.dataset.id);
    if (!p) return;
    core.openModal(
      `<h2 class="sheet-title">Supprimer ${core.esc(p.name)} ?</h2>
      <p class="sheet-text">Ses ${core.fmt(p.trophies ?? 0)} trophées et ses statistiques quittent le classement, pour tous les appareils. Les parties déjà jouées restent dans l'historique.</p>
      <div class="sheet-actions row-2">
        <button class="btn btn-secondary" type="button" data-act="rank-back">Garder</button>
        <button class="btn btn-danger" type="button" data-act="rank-del-yes" data-id="${core.esc(p.id)}">Supprimer</button>
      </div>`,
      'confirm'
    );
  },
  'rank-back': (_el, core) => {
    core.closeModal();
    core.openPane?.('classement');
  },
  'rank-del-yes': async (el, core) => {
    const name = core.profiles.get(el.dataset.id)?.name ?? '';
    const r = await core.profiles.remove(el.dataset.id);
    if (name) S.forgetPlayer(name);
    core.closeModal();
    core.openPane?.('classement');
    core.toast(r?.ok ? `${name} supprimé du classement` : 'Suppression impossible hors ligne', { tone: r?.ok ? '' : 'bad', now: true });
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
