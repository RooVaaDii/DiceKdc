// Feuilles (#sheet) : menu de la partie, abandon, détail d'un pouvoir, sauvetage, pouvoirs de la table.
// La vue de jeu les ouvre par ces fonctions (openPower, farkleOrRescue…) ; leurs boutons sont des actions menu-*.
// Rendu simple sur les composants de css/app.css (.sheet-title, .sheet-text, .sheet-actions, .btn…).
import * as G from '../game.js';
import { POWERS, COLOR_NAMES, RARITIES, STEAL } from '../powers.js';
import { dieHtml } from './die.js';
import { powerBadge } from './power-icons.js';
import { dieLook, dieWord } from '../dice-styles.js';
import { rulesHtml as campRulesHtml } from './camp/start.js';
import { actions as setupActions } from './setup.js';

const gameOf = (core) => G.tidy(core.getGame()); // état reçu d'une table : sûr à écrire dans du HTML
/** L'app tutoie ; la Campagne garde le « vous ». */
const say = (g, tu, vous) => (g?.campaign ? vous : tu);

const rarityOf = (id) => POWERS[id].rarity;
const rarityTag = (id) => `<span class="pill pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</span>`;

/** Emblème d'un pouvoir sur son dé, teinté de la couleur du dé (c). */
export const powerDie = (id, c, cls = '', size = '32px') => powerBadge(id, c, size, `pw-die${cls ? ` ${cls}` : ''}`);

/* ---------- Menu (F27) ---------- */

export function openMenu(core) {
  const game = gameOf(core);
  if (game?.online) return openDuelMenu(core, game);
  const { live } = core;
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  // campagne : jamais « abandonnée » ici, elle est gardée à chaque coup ; on la met en pause et on la reprend plus tard
  const camp = game?.campaign ?? null;
  const item = (act, ico, label) => `<button class="btn btn-secondary btn-block menu-item" type="button" data-act="${act}">${core.ico(ico)}${label}</button>`;
  core.openModal(
    `<h2 class="sheet-title">Menu</h2>
    <div class="sheet-actions menu-list">
      <button class="btn btn-primary btn-block" type="button" data-act="menu-resume">${camp ? 'Retour à la campagne' : 'Reprendre la partie'}</button>
      ${item('menu-table', 'table', live.active ? `Table ${core.esc(live.code)}` : 'Inviter des joueurs')}
      ${live.active && game && game.players.filter((p) => !p.bot).length > 1 ? item('menu-seat', 'user', `Mon joueur : ${core.esc(core.mySeat() != null ? game.players[core.mySeat()].name : live.seat === '*' ? 'plusieurs ici' : 'à choisir')}`) : ''}
      ${item('menu-history', 'crown', 'Classement et historique')}
      ${game && G.isPowers(game) && game.phase === 'playing' ? item('menu-powers', 'dice', 'Pouvoirs de la table') : ''}
      ${camp ? item('menu-camp-rules', 'book', 'Règles de la campagne') : ''}
      ${item('menu-rules', camp ? 'dice' : 'book', 'Règles et barème')}
      ${canFull ? item('menu-fullscreen', 'full', 'Plein écran') : ''}
      ${
        camp
          ? `<button class="btn btn-secondary btn-block" type="button" data-act="menu-pause">${camp.result === 'won' ? 'Quitter la campagne' : 'Mettre en pause'}<small>${camp.result === 'won' ? 'Elle reste dans Campagnes terminées.' : 'Tout est gardé : reprenez-la depuis Campagnes en cours.'}</small></button>`
          : game && game.phase !== 'over'
            ? `<button class="btn btn-danger btn-block" type="button" data-act="menu-quit">Abandonner la partie</button>`
            : ''
      }
    </div>`,
    'menu'
  );
}

export function askQuit(core) {
  core.openModal(
    `<h2 class="sheet-title">Abandonner la partie ?</h2>
    <p class="sheet-text">Les scores seront effacés${core.live.active ? ', pour tous les appareils de la table' : ''}. Les noms et réglages sont gardés pour la prochaine partie.</p>
    <div class="sheet-actions row-2">
      <button class="btn btn-secondary" type="button" data-act="close">Continuer</button>
      <button class="btn btn-danger" type="button" data-act="menu-quit-yes">Abandonner</button>
    </div>`,
    'confirm'
  );
}

/* ---------- Duel en ligne : menu sans table ni changement de joueur, abandon confirmé ---------- */

function openDuelMenu(core, game) {
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  const item = (act, ico, label) => `<button class="btn btn-secondary btn-block menu-item" type="button" data-act="${act}">${core.ico(ico)}${label}</button>`;
  core.openModal(
    `<h2 class="sheet-title">Menu</h2>
    <div class="sheet-actions menu-list">
      <button class="btn btn-primary btn-block" type="button" data-act="menu-resume">Reprendre le duel</button>
      ${item('menu-history', 'crown', 'Classement et historique')}
      ${item('menu-rules', 'book', 'Règles et barème')}
      ${canFull ? item('menu-fullscreen', 'full', 'Plein écran') : ''}
      ${game.phase !== 'over' && core.online?.phase === 'playing' ? `<button class="btn btn-danger btn-block" type="button" data-act="menu-resign">Abandonner le duel<small>compté comme une défaite</small></button>` : ''}
    </div>`,
    'menu'
  );
}

export function askResign(core) {
  const g = gameOf(core);
  const seat = g?.online?.seat ?? core.online?.seat ?? 0;
  const foe = core.esc(g?.players?.[1 - seat]?.name ?? 'Ton adversaire');
  core.openModal(
    `<h2 class="sheet-title">Abandonner le duel ?</h2>
    <p class="sheet-text">${foe} gagne et la cote est comptée comme une défaite.</p>
    <div class="sheet-actions row-2">
      <button class="btn btn-secondary" type="button" data-act="close">Continuer le duel</button>
      <button class="btn btn-danger" type="button" data-act="menu-resign-yes">Abandonner</button>
    </div>`,
    'confirm'
  );
}

/* ---------- Pouvoirs (F15–F18) ---------- */

function powerKindNote(kind, g) {
  return {
    auto: 'Automatique : appliqué au score.',
    turn: say(g, 'Une fois par tour : touche « Utiliser » pour t’en souvenir.', 'Une fois par tour : touchez « Utiliser » pour vous en souvenir.'),
    game: say(g, 'Une fois par partie : touche « Utiliser » quand tu le joues.', 'Une fois par partie : touchez « Utiliser » quand vous le jouez.'),
    rescue: 'Proposé automatiquement quand rien ne marque.',
    steal: say(g, 'Une fois par partie, pendant ton tour : touche « Voler ».', 'Une fois par partie, pendant votre tour : touchez « Voler ».'),
  }[kind];
}

function stealButton(core, g, spent) {
  if (spent) return '';
  const v = G.stealTarget(g);
  if (v < 0) return `<button class="btn btn-secondary" type="button" disabled>Personne à voler</button>`;
  const pts = Math.min(STEAL, g.players[v].score);
  return `<button class="btn btn-primary" type="button" data-act="menu-power-use" data-id="voleur">Voler ${core.fmt(pts)}<small>à ${core.esc(g.players[v].name)}</small></button>`;
}

/** Un pouvoir du joueur courant peut encore agir sur un lancer perdu (dés de l'app). */
export function hasPlayablePower(g) {
  const me = g.players[g.current];
  return (me.powers ?? []).some((pw) => {
    if (G.powerSpent(g, g.current, pw.id)) return false;
    if (POWERS[pw.id].kind === 'rescue') return true;
    if (pw.id === 'fortune') return true;
    return ['tricheur', 'heraut', 'plombe'].includes(pw.id) && !!G.rolledDieOf(g, pw.id);
  });
}

/** Détail d'un pouvoir du joueur courant : Utiliser / Rendre disponible, ou jouer sur le lancer (dés de l'app). */
export function openPower(core, id, seat) {
  const g = gameOf(core);
  const who = Number.isInteger(seat) ? seat : g?.current;
  if (g && (who !== g.current || !core.isLocalTurn())) return openPowerInfo(core, g, id, who);
  const pw = g?.players[g.current].powers?.find((p) => p.id === id);
  if (!pw) return;
  const P = POWERS[id];
  const spent = G.powerSpent(g, g.current, id);
  const manual = P.kind === 'turn' || P.kind === 'game';
  const playable = g.virtual && manual && !spent;
  let useBtn = manual
    ? `<button class="btn ${spent ? 'btn-secondary' : 'btn-primary'}" type="button" data-act="menu-power-use" data-id="${id}">${spent ? 'Rendre disponible' : 'Utiliser'}</button>`
    : '';
  let faces = '';
  if (g.virtual && manual) {
    // dés de l'app : le pouvoir agit pour de vrai sur le lancer
    const die = G.rolledDieOf(g, id);
    const ready = playable && g.turn.roll && (id === 'fortune' || die);
    const why = spent ? '' : !g.turn.roll ? say(g, 'Lance d’abord les dés.', 'Lancez d’abord les dés.') : !ready ? `Le dé ${dieWord(g, pw.c)} doit être dans le lancer (pas gardé).` : '';
    if (id === 'plombe' && ready) {
      faces = `<p class="pw-note hint">${say(g, 'Pose', 'Posez')} le dé ${dieWord(g, pw.c)} sur :</p><div class="cluster pw-faces">${[1, 2, 3, 4, 5, 6]
        .map((v) => dieHtml(v, { color: dieLook(g, pw.c), mark: id, size: '44px', tag: 'button', attrs: `data-act="menu-power-play" data-id="${id}" data-v="${v}" aria-label="Face ${v}"` }))
        .join('')}</div>`;
      useBtn = '';
    } else {
      const label = { tricheur: 'Relancer son dé', heraut: 'Retourner son dé', fortune: 'Relancer tout le lancer' }[id] ?? 'Utiliser';
      useBtn = spent ? '' : `<button class="btn btn-primary" type="button" data-act="menu-power-play" data-id="${id}" ${ready ? '' : 'disabled'}>${label}${why ? `<small>${why}</small>` : ''}</button>`;
    }
  }
  core.openModal(
    `<div class="stack pw-detail" style="--gap:8px">
      <h2 class="sheet-title pw-title">${core.esc(P.name)}</h2>
      <p class="cluster pw-of">${powerDie(id, dieLook(g, pw.c), 'pw-big', '44px')}${rarityTag(id)}<span class="muted">Dé ${dieWord(g, pw.c)} de ${core.esc(g.players[g.current].name)}</span></p>
      <p>${core.esc(P.desc)}</p>
      <p class="pw-note hint">${g.virtual && manual ? '' : powerKindNote(P.kind, g)}${spent ? ' <b>Déjà utilisé.</b>' : ''}</p>
      ${faces}
    </div>
    <div class="sheet-actions row-2">
      <button class="btn btn-secondary" type="button" data-act="close">Fermer</button>
      ${useBtn}
      ${P.kind === 'steal' ? stealButton(core, g, spent) : ''}
    </div>`,
    'confirm power'
  );
}

/** Fiche d'un pouvoir hors de son tour (le sien entre deux tours, ou celui d'un autre) : lecture seule. */
function openPowerInfo(core, g, id, seat) {
  const pw = g.players[seat]?.powers?.find((p) => p.id === id);
  if (!pw) return;
  const P = POWERS[id];
  const spent = G.powerSpent(g, seat, id);
  const mine = seat === core.mySeat();
  core.openModal(
    `<div class="stack pw-detail" style="--gap:8px">
      <h2 class="sheet-title pw-title">${core.esc(P.name)}</h2>
      <p class="cluster pw-of">${powerDie(id, dieLook(g, pw.c, seat), 'pw-big', '44px')}${rarityTag(id)}<span class="muted">Dé ${dieWord(g, pw.c, seat)} de ${core.esc(g.players[seat].name)}</span></p>
      <p>${core.esc(P.desc)}</p>
      <p class="pw-note hint">${powerKindNote(P.kind, g)}${spent ? ' <b>Déjà utilisé.</b>' : mine ? say(g, ' À jouer pendant ton tour.', ' À jouer pendant votre tour.') : ''}</p>
    </div>
    <div class="sheet-actions">
      <button class="btn btn-secondary btn-block" type="button" data-act="close">Fermer</button>
    </div>`,
    'confirm power'
  );
}

/** Rien ne marque, mais un pouvoir peut sauver le tour. */
export function openRescue(core, only = null) {
  const g = gameOf(core);
  const list = G.rescues(g).filter((r) => !only || r.id === only);
  if (!list.length) return;
  const t = g.turn;
  core.openModal(
    `<h2 class="sheet-title">Rien ne marque</h2>
    <p class="sheet-text">${t.points ? `${core.fmt(t.points)} points sont en jeu.` : 'Le tour est perdu.'} Un pouvoir peut ${say(g, 'te', 'vous')} sauver :</p>
    <div class="sheet-actions">
      ${list
        .map(
          (r) => `<button class="btn ${r.save ? 'btn-primary' : 'btn-secondary'} btn-block rescue-btn" type="button" data-act="menu-rescue" data-id="${r.id}">${core.esc(POWERS[r.id].name)}<small>${r.save ? `encaisser ${core.fmt(r.save)}` : 'relancer tous les dés'}</small></button>`
        )
        .join('')}
      ${only ? '<button class="btn btn-ghost btn-block" type="button" data-act="close">Pas maintenant</button>' : '<button class="btn btn-danger btn-block" type="button" data-act="menu-farkle">Perdre le tour</button>'}
    </div>`,
    'confirm rescue'
  );
}

/** « Trou de bite » (2-2, 4-4, 6-6 au premier lancer) : qui l'a dit en premier ? */
export function openTdb(core) {
  const g = gameOf(core);
  if (!g || !G.canTdb(g)) return;
  const me = core.mySeat();
  if (me != null && g.virtual) return core.act(G.tdb, me); // table partagée : le premier qui appuie l'a dit
  const roller = g.current;
  const who = g.players
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => i === roller || !p.bot)
    .sort((a, b) => (a.i === roller ? -1 : b.i === roller ? 1 : 0));
  core.openModal(
    `<h2 class="sheet-title">Trou de bite !</h2>
    <p class="sheet-text">${g.virtual ? '2, 2, 4, 4, 6, 6 au premier lancer. ' : ''}Qui l'a dit en premier ?</p>
    <div class="sheet-actions">
      ${who
        .map(
          ({ p, i }) =>
            `<button class="btn ${i === roller ? 'btn-secondary' : 'btn-primary'} btn-block" type="button" data-act="menu-tdb" data-i="${i}">${core.esc(p.name)}<small>${i === roller ? 'rejoue' : `+${G.TDB_BONUS} points`}</small></button>`
        )
        .join('')}
      <button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Personne</button>
    </div>`,
    'confirm tdb'
  );
}

/** Règles orales : celle qui joue maintenant (les deux avec les vrais dés : on choisit). */
export function openOral(core) {
  const g = gameOf(core);
  if (!g) return;
  // vrais dés : des dés déjà saisis n'empêchent pas la règle (on les retire, Annuler les rend)
  const bare = !g.virtual && g.turn?.selection?.length ? G.clearSelection(g) : g;
  const tdb = G.canTdb(bare);
  const fion = G.canFion(bare) || G.canCallFion(bare);
  if (!tdb && !fion) {
    return core.openModal(
      `<h2 class="sheet-title">Règles orales</h2>
      <p class="sheet-text">Rien ne s'applique à ce moment du tour.</p>
      <p class="sheet-text"><b>Trou de bite</b> : 2, 2, 4, 4, 6, 6 au premier lancer du tour.<br><b>Fion</b> : une paire quand il reste 3 dés à lancer.</p>
      <div class="sheet-actions">
        <button class="btn btn-primary btn-block" type="button" data-act="menu-resume">Compris</button>
      </div>`,
      'confirm oral'
    );
  }
  if (bare !== g) core.act(G.clearSelection);
  if (tdb && fion) {
    return core.openModal(
      `<h2 class="sheet-title">Règles orales</h2>
      <p class="sheet-text">Qu'a-t-on crié ?</p>
      <div class="sheet-actions">
        <button class="btn btn-primary btn-block" type="button" data-act="menu-oral" data-r="tdb">Trou de bite<small>2, 2, 4, 4, 6, 6 au premier lancer</small></button>
        <button class="btn btn-primary btn-block" type="button" data-act="menu-oral" data-r="fion">Fion<small>une paire sur les 3 derniers dés</small></button>
        <button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Rien</button>
      </div>`,
      'confirm oral'
    );
  }
  if (tdb) return openTdb(core);
  if (fion) return openFion(core);
}

/** « Fion » (une paire sur les 3 derniers dés) : qui l'a dit en premier ? */
export function openFion(core) {
  const g = gameOf(core);
  if (!g || !(G.canFion(g) || G.canCallFion(g))) return;
  const me = core.mySeat();
  if (me != null && g.virtual) return core.act(G.fion, me); // table partagée : le premier qui appuie l'a dit
  const roller = g.current;
  const rName = core.esc(g.players[roller].name);
  const face = G.fionFace(g);
  // dés de l'app sans paire : tous ceux qui ont crié ont tort
  const wrong = g.virtual && !face;
  const what = (i) =>
    i === roller ? `brelan${face ? ` de ${face}` : ''}, main chaude` : `tout est perdu pour ${rName}`;
  // les bots crient d'eux-mêmes (js/ui/game.js : watchCry) ; un seul humain à table : c'est lui, sans rien demander
  const who = g.players
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => !p.bot)
    .sort((a, b) => (a.i === roller ? -1 : b.i === roller ? 1 : 0));
  if (g.virtual && who.length === 1) return core.act(G.fion, who[0].i);
  if (wrong) return openFionWrong(core);
  core.openModal(
    `<h2 class="sheet-title">Fion !</h2>
    <p class="sheet-text">${face ? `Une paire de ${face} sur les 3 derniers dés. ` : ''}Qui l'a dit en premier ?</p>
    <div class="sheet-actions">
      ${who
        .map(
          ({ p, i }) =>
            `<button class="btn ${i === roller ? 'btn-primary' : 'btn-secondary'} btn-block" type="button" data-act="menu-fion" data-i="${i}">${core.esc(p.name)}<small>${what(i)}</small></button>`
        )
        .join('')}
      <button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Personne</button>
    </div>`,
    'confirm tdb'
  );
}

/** Vrais dés : l'app ne voit pas le lancer, y avait-il une paire ? */
function openFionCheck(core, i) {
  const g = gameOf(core);
  const roller = g.current;
  const name = core.esc(g.players[i].name);
  core.openModal(
    `<h2 class="sheet-title">Fion !</h2>
    <p class="sheet-text">${name} l'a dit. Y avait-il une paire sur les 3 dés ?</p>
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="menu-fion-yes" data-i="${i}">Oui, une paire<small>${i === roller ? 'brelan, main chaude' : `tout est perdu pour ${core.esc(g.players[roller].name)}`}</small></button>
      <button class="btn btn-secondary btn-block" type="button" data-act="menu-fion-wrong" data-i="${i}">Non, crié à tort<small>tous ceux qui l'ont crié sont punis</small></button>
      <button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Annuler</button>
    </div>`,
    'confirm tdb'
  );
}

/** Pas de paire : tous ceux qui ont crié sont punis. `first` : celui déjà désigné (vrais dés), coché d'avance. */
function openFionWrong(core, first = -1) {
  const g = gameOf(core);
  const roller = g.current;
  const who = g.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.bot);
  core.openModal(
    `<h2 class="sheet-title">Fion à tort</h2>
    <p class="sheet-text">Pas de paire sur les 3 derniers dés. Touche tous ceux qui l'ont crié : chacun est puni.</p>
    <div class="sheet-actions">
      <div class="fion-all" role="group" aria-label="Qui a crié à tort ?">${who
        .map(
          ({ p, i }) =>
            `<button class="btn btn-secondary btn-block" type="button" data-act="menu-fion-who" data-i="${i}" aria-pressed="${i === first}">${core.esc(p.name)}<small>${i === roller ? 'rien ne marque, tour perdu' : `perd ${G.FION_WRONG} points`}</small></button>`
        )
        .join('')}</div>
      <button class="btn btn-primary btn-block" type="button" data-act="menu-fion-punish"${first < 0 ? ' disabled' : ''}>Punir</button>
      <button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Personne</button>
    </div>`,
    'confirm tdb'
  );
}

/** Vrais dés : le lanceur a dit « Fion », quelle est la paire ? */
function openFionFace(core) {
  const g = gameOf(core);
  core.openModal(
    `<h2 class="sheet-title">Fion !</h2>
    <p class="sheet-text">${core.esc(g.players[g.current].name)} complète sa paire : laquelle ?</p>
    <div class="fion-faces">${[1, 2, 3, 4, 5, 6].map((v) => `<button class="fion-face" type="button" data-act="menu-fion-face" data-v="${v}" aria-label="Paire de ${v}">${dieHtml(v, { size: '44px' })}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="menu-resume">Annuler</button></div>`,
    'confirm tdb'
  );
}

/**
 * Table partagée : chaque appareil choisit le joueur qu'il tient. Il ne joue que ses tours, et voit ses pouvoirs.
 * `{ update: true }` (app.js, onLive) : feuille déjà ouverte mise à jour sur place (places prises, pairs arrivés).
 */
export function openSeat(core, opts) {
  const g = gameOf(core);
  if (!g) return;
  const taken = core.live.takenByOthers();
  const me = core.mySeat();
  core.openModal(
    `<h2 class="sheet-title">${say(g, 'Qui es-tu ?', 'Qui êtes-vous ?')}</h2>
    <p class="sheet-text">Plusieurs appareils à la table : chacun joue ses tours et suit ceux des autres en direct.</p>
    <div class="sheet-actions seat-list">
      ${g.players
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => !p.bot)
        .map(({ p, i }) => {
          const busy = taken.has(p.name) && i !== me;
          return `<button class="btn ${i === me ? 'btn-primary' : 'btn-secondary'} btn-block" type="button" data-act="seat-pick" data-name="${core.esc(p.name)}" ${busy ? 'disabled' : ''}>${core.esc(p.name)}<small>${busy ? 'sur un autre appareil' : i === me ? say(g, 'toi', 'vous') : `${core.fmt(p.score)} points`}</small></button>`;
        })
        .join('')}
      <button class="btn btn-ghost btn-block" type="button" data-act="seat-pick" data-name="*">Plusieurs joueurs sur cet appareil</button>
    </div>`,
    'confirm seat',
    opts
  );
}

/** « Rien ne marque » : propose les sauvetages s'il y en a, sinon le tour est perdu. */
export function farkleOrRescue(core) {
  const g = gameOf(core);
  if (!g) return;
  // dés de l'app : « Rien ne marque » touché alors qu'un dé pouvait sauver, le joueur a choisi ; seul le Mendiant
  // (sans dé) est encore proposé. Vrais dés : la fenêtre des sauvetages.
  if (G.rescues(g).some((r) => !g.virtual || r.c == null || r.id === 'mendiant')) openRescue(core);
  else core.act(G.farkle);
}

/** Pouvoirs de tous les joueurs. */
export function openAllPowers(core) {
  const g = gameOf(core);
  if (!g) return;
  core.openModal(
    `<h2 class="sheet-title">Pouvoirs de la table</h2>
    <ul class="stack pw-table">${g.players
      .map(
        (p, i) => `<li class="stack" style="--gap:6px"><span class="t-17 pw-who">${core.esc(p.name)}</span><span class="cluster pw-list">${(p.powers ?? [])
          .map(
            (pw) =>
              `<span class="pill pw-item r-${rarityOf(pw.id)} ${G.powerSpent(g, i, pw.id) ? 'spent' : ''}">${powerBadge(pw.id, dieLook(g, pw.c, i), '20px')}<span class="pw-name">${core.esc(POWERS[pw.id].short)}</span></span>`
          )
          .join('')}</span></li>`
      )
      .join('')}</ul>`,
    'all-powers'
  );
}

export const actions = {
  'menu-open': (_el, core) => openMenu(core),
  'menu-resume': (_el, core) => core.closeModal(),
  'menu-seat': (_el, core) => openSeat(core),
  'seat-pick': (el, core) => {
    core.closeModal();
    core.pickSeat(el.dataset.name);
    const g = gameOf(core);
    const me = core.mySeat();
    core.toast(me != null ? `${say(g, 'Tu joues', 'Vous jouez')} ${g.players[me].name}` : 'Plusieurs joueurs sur cet appareil', { sub: me != null ? `${say(g, 'Tes', 'Vos')} tours se jouent ici ; ceux des autres s’affichent en direct.` : 'Les joueurs pris par d’autres appareils jouent chez eux.', ms: 2200, now: true });
  },
  'menu-table': (_el, core) => {
    core.closeModal();
    core.openPane('table');
  },
  'menu-history': (_el, core) => {
    core.closeModal();
    core.openPane('classement');
  },
  // campagne : les règles complètes en feuille (la version courte s'ouvre au premier combat)
  'menu-camp-rules': (_el, core) => core.openModal(campRulesHtml(), 'ck-sheet cs-rules-sheet'),
  'menu-rules': (_el, core) => {
    core.closeModal();
    core.openPane('regles');
  },
  'menu-powers': (_el, core) => openAllPowers(core),
  'menu-fullscreen': (_el, core) => {
    core.closeModal();
    document.documentElement.requestFullscreen?.().catch(() => {});
  },
  'menu-quit': (_el, core) => askQuit(core),
  'menu-pause': (_el, core) => {
    const won = gameOf(core)?.campaign?.result === 'won';
    core.quitToSetup();
    // page Campagne, onglet Reprendre (même après un rechargement, où l'accueil montrerait les bannières)
    if (!won) setupActions['setup-opt']({ dataset: { key: 'mode', v: 'adventure', tab: 'resume' } }, core);
    if (!won) core.toast('Campagne en pause', { sub: 'Reprenez-la depuis Campagnes en cours.', ms: 2400, now: true });
  },
  'menu-quit-yes': (_el, core) => core.quitToSetup(),
  'menu-resign': (_el, core) => askResign(core),
  'menu-resign-yes': (_el, core) => {
    core.closeModal();
    core.online?.resign?.();
  },
  'menu-power-use': (el, core) => {
    core.closeModal();
    core.act(G.togglePower, el.dataset.id);
  },
  'menu-power-play': (el, core) => {
    core.closeModal();
    core.act(G.playPower, el.dataset.id, el.dataset.v === undefined ? undefined : Number(el.dataset.v));
  },
  'menu-rescue': (el, core) => {
    core.closeModal();
    core.act(G.rescue, el.dataset.id);
  },
  'menu-tdb': (el, core) => {
    core.closeModal();
    core.act(G.tdb, Number(el.dataset.i));
  },
  'menu-oral': (el, core) => (el.dataset.r === 'tdb' ? openTdb(core) : openFion(core)),
  'menu-fion': (el, core) => {
    const g = gameOf(core);
    const i = Number(el.dataset.i);
    if (g && !g.virtual && !g.campaign) return openFionCheck(core, i);
    if (g && !g.virtual && i === g.current) return openFionFace(core);
    core.closeModal();
    core.act(G.fion, i);
  },
  'menu-fion-yes': (el, core) => {
    const g = gameOf(core);
    const i = Number(el.dataset.i);
    if (g && i === g.current) return openFionFace(core);
    core.closeModal();
    core.act(G.fion, i);
  },
  'menu-fion-wrong': (el, core) => {
    if (gameOf(core)) openFionWrong(core, Number(el.dataset.i));
  },
  'menu-fion-who': (el) => {
    el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
    const box = el.closest('.sheet-actions');
    box.querySelector('[data-act="menu-fion-punish"]').disabled = !box.querySelector('.fion-all [aria-pressed="true"]');
  },
  'menu-fion-punish': (el, core) => {
    const all = [...el.closest('.sheet-actions').querySelectorAll('.fion-all [aria-pressed="true"]')].map((b) => Number(b.dataset.i));
    core.closeModal();
    if (all.length) core.act(G.fionWrong, all);
  },
  'menu-fion-face': (el, core) => {
    const g = gameOf(core);
    core.closeModal();
    if (g) core.act(G.fion, g.current, Number(el.dataset.v));
  },
  'menu-farkle': (_el, core) => {
    core.closeModal();
    core.act(G.farkle);
  },
};
