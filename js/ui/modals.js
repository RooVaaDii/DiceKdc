// Feuilles (#sheet) : menu de la partie, abandon, détail d'un pouvoir, sauvetage, pouvoirs de la table.
// La vue de jeu les ouvre par ces fonctions (openPower, farkleOrRescue…) ; leurs boutons sont des actions menu-*.
// Rendu simple sur les composants de css/app.css (.sheet-title, .sheet-text, .sheet-actions, .btn…).
import * as G from '../game.js';
import { POWERS, COLOR_NAMES, RARITIES, STEAL } from '../powers.js';
import { dieHtml } from './die.js';
import { powerBadge } from './power-icons.js';
import { dieLook, dieWord } from '../dice-styles.js';

const rarityOf = (id) => POWERS[id].rarity;
const rarityTag = (id) => `<span class="pill pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</span>`;

/** Emblème d'un pouvoir sur son dé, teinté de la couleur du dé (c). */
export const powerDie = (id, c, cls = '', size = '32px') => powerBadge(id, c, size, `pw-die${cls ? ` ${cls}` : ''}`);

/* ---------- Menu (F27) ---------- */

export function openMenu(core) {
  const game = core.getGame();
  const { live } = core;
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  const item = (act, ico, label) => `<button class="btn btn-secondary btn-block menu-item" type="button" data-act="${act}">${core.ico(ico)}${label}</button>`;
  core.openModal(
    `<h2 class="sheet-title">Menu</h2>
    <div class="sheet-actions menu-list">
      <button class="btn btn-primary btn-block" type="button" data-act="menu-resume">Reprendre la partie</button>
      ${item('menu-table', 'table', live.active ? `Table ${live.code}` : 'Inviter des joueurs')}
      ${item('menu-history', 'crown', 'Classement et historique')}
      ${game && G.isPowers(game) && game.phase === 'playing' ? item('menu-powers', 'dice', 'Pouvoirs de la table') : ''}
      ${item('menu-rules', 'book', 'Règles et barème')}
      ${canFull ? item('menu-fullscreen', 'full', 'Plein écran') : ''}
      ${game ? `<button class="btn btn-danger btn-block" type="button" data-act="menu-quit">Abandonner la partie</button>` : ''}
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

/* ---------- Pouvoirs (F15–F18) ---------- */

function powerKindNote(kind) {
  return {
    auto: 'Automatique : appliqué au score.',
    turn: 'Une fois par tour : touchez « Utiliser » pour vous en souvenir.',
    game: 'Une fois par partie : touchez « Utiliser » quand vous le jouez.',
    rescue: 'Proposé automatiquement quand rien ne marque.',
    steal: 'Une fois par partie, pendant votre tour : touchez « Voler ».',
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
export function openPower(core, id) {
  const g = core.getGame();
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
    const why = spent ? '' : !g.turn.roll ? 'Lancez d’abord les dés.' : !ready ? `Le dé ${dieWord(g, pw.c)} doit être dans le lancer (pas gardé).` : '';
    if (id === 'plombe' && ready) {
      faces = `<p class="pw-note hint">Posez le dé ${dieWord(g, pw.c)} sur :</p><div class="cluster pw-faces">${[1, 2, 3, 4, 5, 6]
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
      <p class="pw-note hint">${g.virtual && manual ? '' : powerKindNote(P.kind)}${spent ? ' <b>Déjà utilisé.</b>' : ''}</p>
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

/** Rien ne marque, mais un pouvoir peut sauver le tour. */
export function openRescue(core) {
  const g = core.getGame();
  const list = G.rescues(g);
  const t = g.turn;
  core.openModal(
    `<h2 class="sheet-title">Rien ne marque</h2>
    <p class="sheet-text">${t.points ? `${core.fmt(t.points)} points sont en jeu.` : 'Le tour est perdu.'} Un pouvoir peut vous sauver :</p>
    <div class="sheet-actions">
      ${list
        .map(
          (r) => `<button class="btn ${r.save ? 'btn-primary' : 'btn-secondary'} btn-block rescue-btn" type="button" data-act="menu-rescue" data-id="${r.id}">${core.esc(POWERS[r.id].name)}<small>${r.save ? `encaisser ${core.fmt(r.save)}` : 'relancer tous les dés'}</small></button>`
        )
        .join('')}
      <button class="btn btn-danger btn-block" type="button" data-act="menu-farkle">Perdre le tour</button>
    </div>`,
    'confirm rescue'
  );
}

/** « Trou de bite » (2-2, 4-4, 6-6 au premier lancer) : qui l'a dit en premier ? */
export function openTdb(core) {
  const g = core.getGame();
  if (!g || !G.canTdb(g)) return;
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

/** « Rien ne marque » : propose les sauvetages s'il y en a, sinon le tour est perdu. */
export function farkleOrRescue(core) {
  const g = core.getGame();
  if (!g) return;
  if (G.rescues(g).length) openRescue(core);
  else core.act(G.farkle);
}

/** Pouvoirs de tous les joueurs. */
export function openAllPowers(core) {
  const g = core.getGame();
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
  'menu-table': (_el, core) => {
    core.closeModal();
    core.openPane('table');
  },
  'menu-history': (_el, core) => {
    core.closeModal();
    core.openPane('classement');
  },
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
  'menu-quit-yes': (_el, core) => core.quitToSetup(),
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
  'menu-farkle': (_el, core) => {
    core.closeModal();
    core.act(G.farkle);
  },
};
