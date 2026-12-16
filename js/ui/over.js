// Fin de partie : vainqueur(s), classement, écarts de trophées, revanche / nouvelle partie / annuler.
import * as G from '../game.js';
import * as A from '../art.js';
import * as UI from '../anim.js';

let celebrated = ''; // partie déjà fêtée (les feuilles d'or ne tombent qu'une fois)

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
      const delta = d && Number.isFinite(d.delta) ? `<span class="rk-delta ${d.delta > 0 ? 'up' : d.delta < 0 ? 'down' : ''}" aria-label="trophées ${core.signed(d.delta)}">${core.ico('trophy', 'troph-ico')}${core.signed(d.delta)}</span>` : '';
      return `<li class="rk ${p.rank === 1 ? 'first' : ''}">
        <span class="rk-pos">${p.rank === 1 ? A.crown('mini') : p.rank + '<sup>e</sup>'}</span>
        <span class="rk-name">${p.bot ? A.botIcon('rk-bot') : ''}${esc(p.name)}</span>
        <span class="rk-score">${fmt(p.score)}</span>
        ${delta}
        <span class="rk-stats"><span class="rk-avg">moyenne ${fmt(G.average(p))} par tour</span><span class="rk-more"> · meilleur ${fmt(p.bestTurn)} · ${plural(p.farkles, 'tour')} à vide</span></span>
      </li>`;
    })
    .join('');

  return `
  <main class="screen over players-${g.players.length}">
    <section class="over-pane pane parch-card">
      <header class="over-head">
        <div class="victory" aria-hidden="true">
          ${A.gonfanon('azur', 'tour', 'gf-left')}
          ${A.swords('v-swords')}
          ${A.medal('couronne', 'v-medal', 'gueules')}
          ${A.gonfanon('verm', 'heaume', 'gf-right')}
        </div>
        <h1 class="over-title">${tie ? 'Égalité !' : 'Victoire !'}</h1>
        <p class="over-who">${tie ? winners.join(' &amp; ') : winners[0]}</p>
        <p class="over-sub">${tie ? 'se partagent la coupe' : 'remporte la coupe'} · objectif ${fmt(g.target)}</p>
      </header>
      <h2 class="over-h">Classement</h2>
      <ol class="rk-list">${list}</ol>
      ${trophies.note ? `<p class="over-note">${trophies.note}</p>` : ''}
      <div class="over-actions">
        <button class="plate blue long over-rematch" data-act="over-rematch"><span class="ink">Revanche</span><small>mêmes joueurs</small></button>
        <button class="plate brown long over-new" data-act="over-new"><span class="ink">Nouvelle partie</span><small>changer les réglages</small></button>
      </div>
      <button class="link-btn over-undo" data-act="undo" ${core.canUndo() ? '' : 'disabled'}>${core.ico('undo')}<span>Annuler le dernier coup</span></button>
    </section>
  </main>`;
}

export function after(g) {
  if (celebrated === g.id) return;
  celebrated = g.id;
  document.querySelector('#app .over')?.classList.add('celebrate');
  UI.confetti();
}

export const actions = {
  'over-rematch': (_el, core) => core.rematch(),
  'over-new': (_el, core) => core.quitToSetup(),
};
