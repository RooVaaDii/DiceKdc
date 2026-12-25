// Fin de partie : vainqueur(s), classement, écarts de trophées, revanche / nouvelle partie / annuler.
// Duel en ligne : écran propre (motif, trophées du serveur, Revanche, Nouvelle recherche, Retour) : js/ui/online.js.
// Rendu simple sur les composants de css/app.css ; la mise en page propre à l'écran va dans css/setup.css.
import * as G from '../game.js';
import { XP_GAME, XP_WIN } from '../unlocks.js';
import { headHtml } from '../heads.js';
import { isOnlineOver, overHtml as onlineOverHtml } from './online.js';
import { openButton as tauntButton, tableOn } from './taunts.js';

/** Écarts de trophées connus pour cette partie : pid ou nom -> delta ; et l'état de l'envoi. */
export function deltasOf(g, core) {
  const res = core.profiles.resultFor(g.id);
  const map = new Map();
  if (res?.deltas) for (const d of res.deltas) {
    if (d?.pid) map.set(`pid:${d.pid}`, d);
    if (d?.name) map.set(`name:${String(d.name).toLowerCase()}`, d);
  }
  const of = (p) => (p.bot || p.guest ? null : map.get(`pid:${p.pid}`) ?? map.get(`name:${p.name.toLowerCase()}`) ?? null);
  const humans = g.players.filter((p) => !p.bot && !p.guest).length;
  let note = '';
  if (core.profiles.ready) {
    if (res) note = res.rated === false ? 'Partie non classée : il faut deux joueurs avec un profil.' : '';
    else note = humans >= 2 ? 'Trophées comptés dans un instant.' : 'Partie non classée.';
  }
  return { of, note, rated: !!res?.rated };
}

/** Trophées : une ligne par joueur classé, avant -> après et l'écart ; sinon la note (non classée, en cours). */
function trophyBlock(g, core, ranks, trophies) {
  const { esc, fmt } = core;
  const best = Math.max(...ranks.filter((p) => trophies.of(p)).map((p) => p.score)); // victoire : premier des joueurs notés
  const rows = ranks
    .map((p) => {
      const d = trophies.of(p);
      if (!d || !Number.isFinite(d.delta)) return '';
      const dir = d.delta > 0 ? 'up' : d.delta < 0 ? 'down' : '';
      const after = Number(d.after) || 0;
      const from = Number.isFinite(d.before) ? d.before : after - d.delta;
      return `<li class="row tr-evo ${dir}">
        <span class="row-main">${esc(p.name)}<small class="tr-xp">+${XP_GAME + (p.score === best ? XP_WIN : 0)} XP</small></span>
        <span class="row-end tr-path num" aria-label="${fmt(from)} à ${fmt(after)} trophées">${core.ico('trophy', 'troph-ico')}<span class="tr-from">${fmt(from)}</span><span class="tr-arrow" aria-hidden="true">›</span><b class="tr-to" data-from="${from}" data-to="${after}">${fmt(after)}</b><span class="pill rk-delta ${dir}">${core.signed(d.delta)}</span></span>
      </li>`;
    })
    .join('');
  if (!rows) return trophies.note ? `<p class="hint over-note">${trophies.note}</p>` : '';
  return `<section class="stack over-troph" style="--gap:8px"><h2 class="over-h">Trophées</h2><ul class="list">${rows}</ul>${trophies.note ? `<p class="hint over-note">${trophies.note}</p>` : ''}</section>`;
}

export function render(state, core) {
  const g = G.tidy(state); // état reçu d'une table : sûr à écrire dans du HTML
  if (isOnlineOver(core, g)) return onlineOverHtml(g, core);
  const { esc, fmt } = core;
  const ranks = G.ranking(g.players);
  const winners = g.winners.map((i) => esc(g.players[i].name));
  const tie = winners.length > 1;
  const trophies = deltasOf(g, core);
  // table (core.live) : provocations, bulles sur la ligne de leur joueur (index dans la partie), bouton en haut à droite
  const anchors = tableOn(core);
  const list = ranks
    .map((p) => {
      const i = anchors && Number.isInteger(p.index) ? p.index : -1;
      return `<li class="row rk ${p.rank === 1 ? 'first' : ''}"${i >= 0 ? ` data-taunt-seat="${i}"` : ''}>
        <span class="rk-pos num">${p.rank}</span>
        ${headHtml(core.headOf(p), `rk-head${p.rank === 1 ? ' on' : ''}`)}
        <span class="row-main"><span class="rk-name">${p.bot ? `${core.ico('bot', 'rk-bot')} ` : ''}${esc(p.name)}</span>
          <span class="row-sub rk-stats">Moyenne ${fmt(G.average(p))} par tour, meilleur tour ${fmt(p.bestTurn)}, rien ne marque ${Number(p.farkles) || 0} fois</span></span>
        <span class="row-end"><span class="rk-score score-pts">${fmt(p.score)}</span></span>
      </li>`;
    })
    .join('');

  return `
  <main class="screen over players-${g.players.length}">
    <header class="stack over-head" style="--gap:4px">
      ${anchors ? tauntButton(core, 'tt-over-open') : ''}
      <h1 class="t-32 over-title">${tie ? 'Égalité' : `${winners[0]} gagne`}</h1>
      <p class="muted over-sub">${tie ? `${winners.join(' et ')} se partagent la victoire` : 'Victoire'}, objectif ${fmt(g.target)}</p>
    </header>
    <ol class="list rk-list" style="margin-top:16px">${list}</ol>
    ${trophyBlock(g, core, ranks, trophies)}
    <button class="btn btn-ghost over-undo" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} style="margin-top:8px">${core.ico('undo')}Annuler le dernier coup</button>
    <div class="action-bar over-actions">
      <button class="btn btn-secondary over-new" type="button" data-act="over-new" aria-label="Fermer et revenir à l'accueil">${core.ico('close')}Fermer</button>
      <button class="btn btn-primary over-rematch" type="button" data-act="over-rematch">Revanche<small>${esc(g.players[G.rematchStarter(g)].name)} commence</small></button>
    </div>
  </main>`;
}

/* ---------- Trophées : chaque ligne arrive, le compteur défile de l'ancien au nouveau total ---------- */

const played = new Set(); // parties dont l'animation des trophées a été jouée
const STEP = 220;
const COUNT_MS = 1200;

export function after(g, core) {
  const rows = [...document.querySelectorAll('#app .over-troph .tr-evo')];
  if (!g?.id || !rows.length || played.has(g.id)) return;
  played.add(g.id);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  rows.forEach((row, i) => {
    const delay = 250 + i * STEP;
    row.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
    const to = row.querySelector('.tr-to');
    const pill = row.querySelector('.rk-delta');
    const a = Number(to?.dataset.from);
    const b = Number(to?.dataset.to);
    if (!to || !Number.isFinite(a) || !Number.isFinite(b)) return;
    to.textContent = core.fmt(a);
    pill?.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 0, transform: 'scale(0.6)' }], { duration: 1, delay: 0, fill: 'forwards' });
    const t0 = performance.now() + delay + 200;
    const step = (now) => {
      if (!to.isConnected || Number(to.dataset.to) !== b) return;
      const k = Math.max(0, Math.min(1, (now - t0) / COUNT_MS));
      to.textContent = core.fmt(Math.round(a + (b - a) * (1 - (1 - k) ** 3)));
      if (k < 1) return requestAnimationFrame(step);
      to.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      pill?.getAnimations().forEach((x) => x.cancel());
      pill?.animate([{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      row.classList.add('is-done');
    };
    requestAnimationFrame(step);
  });
}

export const actions = {
  'over-rematch': (_el, core) => core.rematch(),
  'over-new': (_el, core) => core.quitToSetup(),
};
