// Fin de partie : vainqueur(s), classement, écarts de trophées, revanche / nouvelle partie / annuler.
// Rendu simple sur les composants de css/app.css ; la mise en page propre à l'écran va dans css/setup.css.
import * as G from '../game.js';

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

export function render(g, core) {
  const { esc, fmt, plural } = core;
  const ranks = G.ranking(g.players);
  const winners = g.winners.map((i) => esc(g.players[i].name));
  const tie = winners.length > 1;
  const trophies = deltasOf(g, core);
  const list = ranks
    .map((p) => {
      const d = trophies.of(p);
      const delta = d && Number.isFinite(d.delta) ? `<span class="pill rk-delta ${d.delta > 0 ? 'up' : d.delta < 0 ? 'down' : ''}" aria-label="trophées ${core.signed(d.delta)}">${core.signed(d.delta)}</span>` : '';
      return `<li class="row rk ${p.rank === 1 ? 'first' : ''}">
        <span class="rk-pos num">${p.rank}</span>
        <span class="row-main"><span class="rk-name">${p.bot ? `${core.ico('bot', 'rk-bot')} ` : ''}${esc(p.name)}</span>
          <span class="row-sub rk-stats">Moyenne ${fmt(G.average(p))} par tour, meilleur tour ${fmt(p.bestTurn)}, ${plural(p.farkles, 'tour')} à vide</span></span>
        <span class="row-end"><span class="rk-score score-pts">${fmt(p.score)}</span>${delta}</span>
      </li>`;
    })
    .join('');

  return `
  <main class="screen over players-${g.players.length}">
    <header class="stack over-head" style="--gap:4px">
      <h1 class="t-32 over-title">${tie ? 'Égalité' : `${winners[0]} gagne`}</h1>
      <p class="muted over-sub">${tie ? `${winners.join(' et ')} se partagent la victoire` : 'Victoire'}, objectif ${fmt(g.target)}</p>
    </header>
    <ol class="list rk-list" style="margin-top:16px">${list}</ol>
    ${trophies.note ? `<p class="hint over-note" style="margin-top:8px">${trophies.note}</p>` : ''}
    <button class="btn btn-ghost over-undo" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} style="margin-top:8px">${core.ico('undo')}Annuler le dernier coup</button>
    <div class="action-bar over-actions">
      <button class="btn btn-secondary over-new" type="button" data-act="over-new">Nouvelle partie</button>
      <button class="btn btn-primary over-rematch" type="button" data-act="over-rematch">Revanche</button>
    </div>
  </main>`;
}

export const actions = {
  'over-rematch': (_el, core) => core.rematch(),
  'over-new': (_el, core) => core.quitToSetup(),
};
