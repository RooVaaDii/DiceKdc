// Feuilles (#modal) : menu de la partie, abandon, détail d'un pouvoir, sauvetage, pouvoirs de la table.
// La vue de jeu les ouvre par ces fonctions (openPower, farkleOrRescue…) ; leurs boutons sont des actions menu-*.
import * as G from '../game.js';
import * as A from '../art.js';
import { POWERS, COLOR_NAMES, RARITIES, STEAL } from '../powers.js';
import * as SP from '../sprites.js';
import { stylesFor } from '../dice-styles.js';

const rarityOf = (id) => POWERS[id].rarity;
const rarityTag = (id) => `<em class="pw-rarity r-${rarityOf(id)}">${RARITIES[rarityOf(id)].label}</em>`;

/* ---------- Visuel d'un pouvoir : icône (agent C) posée sur la face du dé de sa matière ---------- */

const MATERIALS = new Set(['bone', 'marble', 'obsidian', 'amber']);
/** URL de l'icône d'un pouvoir (img/v2/pw-<id>.webp, sprites.js). */
export const powerIconSrc = (id) => (typeof SP.powerIcon === 'function' ? SP.powerIcon(id) : `${SP.DIR}pw-${id}.webp`);
function iconSize(id) {
  const z = typeof SP.powerIconSize === 'function' ? SP.powerIconSize(id) : SP.powerIconSize;
  const v = typeof z === 'number' ? z : z?.[id] ?? z?.w ?? z;
  const w = Number(typeof v === 'object' ? v?.w : v) || 128;
  return { w, h: Number(typeof v === 'object' ? v?.h : v) || w };
}
export function powerIconHtml(id, cls = '') {
  const { w, h } = iconSize(id);
  return `<img class="pw-ico ${cls}" src="${powerIconSrc(id)}" alt="" width="${w}" height="${h}" draggable="false" decoding="async">`;
}
/** Matière du dé d'un pouvoir (obsidienne, marbre, ambre ; os par défaut). */
export function materialOf(g, player, c) {
  try {
    const m = stylesFor(g, player)[c];
    return MATERIALS.has(m) ? m : 'bone';
  } catch {
    return 'bone';
  }
}
/** Dé vierge de la matière (face peinte, 192 px natifs, posée à <= 96 px) et l'icône du pouvoir dessus. */
export function powerDie(material, id, cls = '') {
  const m = MATERIALS.has(material) ? material : 'bone';
  return `<span class="pw-die m-${m} ${cls}" aria-hidden="true"><img class="pw-face" src="${SP.DIR}die-face-${m}.webp" alt="" width="192" height="192" draggable="false" decoding="async">${powerIconHtml(id)}</span>`;
}

/* ---------- Menu (F27) ---------- */

export function openMenu(core) {
  const game = core.getGame();
  const { live } = core;
  const canFull = document.fullscreenEnabled && !document.fullscreenElement;
  core.openModal(
    `<h2 class="sheet-title">La taverne</h2>
    <div class="menu-list">
      <button class="plate blue long" data-act="menu-resume"><span class="ink">Reprendre la partie</span></button>
      <button class="plate parch long" data-act="menu-table">${core.ico('people')}<span class="ink">${live.active ? `Table ${live.code}` : 'Inviter des joueurs'}</span></button>
      <button class="plate parch long" data-act="menu-history">${core.ico('scroll')}<span class="ink">Classement et historique</span></button>
      ${game && G.isPowers(game) && game.phase === 'playing' ? `<button class="plate parch long" data-act="menu-powers">${powerIconHtml('seigneur', 'ico')}<span class="ink">Pouvoirs de la table</span></button>` : ''}
      <button class="plate parch long" data-act="menu-rules">${core.ico('book')}<span class="ink">Règles et barème</span></button>
      ${canFull ? `<button class="plate parch long" data-act="menu-fullscreen">${core.ico('full')}<span class="ink">Plein écran</span></button>` : ''}
      ${game ? `<button class="plate crimson long" data-act="menu-quit"><span class="ink">Abandonner la partie</span></button>` : ''}
    </div>`,
    'menu'
  );
}

export function askQuit(core) {
  core.openModal(
    `<h2 class="sheet-title">Abandonner la partie ?</h2>
    <p class="sheet-text">Les scores seront effacés${core.live.active ? ', pour tous les appareils de la table' : ''}. Les noms et réglages sont gardés pour la prochaine partie.</p>
    <div class="menu-list row">
      <button class="plate brown" data-act="close"><span class="ink">Non, continuer</span></button>
      <button class="plate crimson" data-act="menu-quit-yes"><span class="ink">Oui, abandonner</span></button>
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
  if (v < 0) return `<button class="plate gray" disabled><span class="ink">Personne à voler</span></button>`;
  const pts = Math.min(STEAL, g.players[v].score);
  return `<button class="plate crimson" data-act="menu-power-use" data-id="voleur"><span class="ink">Voler ${core.fmt(pts)}</span><small>à ${core.esc(g.players[v].name)}</small></button>`;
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
    ? `<button class="plate ${spent ? 'brown' : 'blue'}" data-act="menu-power-use" data-id="${id}"><span class="ink">${spent ? 'Rendre disponible' : 'Utiliser'}</span></button>`
    : '';
  let faces = '';
  if (g.virtual && manual) {
    // dés de l'app : le pouvoir agit pour de vrai sur le lancer
    const die = G.rolledDieOf(g, id);
    const ready = playable && g.turn.roll && (id === 'fortune' || die);
    const why = spent ? '' : !g.turn.roll ? 'Lancez d’abord les dés.' : !ready ? `Le dé ${COLOR_NAMES[pw.c]} doit être dans le lancer (pas gardé).` : '';
    if (id === 'plombe' && ready) {
      faces = `<p class="pw-note">Posez le dé ${COLOR_NAMES[pw.c]} sur :</p><div class="pw-faces">${[1, 2, 3, 4, 5, 6]
        .map((v) => `<button class="pad-die" data-act="menu-power-play" data-id="${id}" data-v="${v}" aria-label="Face ${v}">${A.die(v, '', A.DIE_STYLES[pw.c])}</button>`)
        .join('')}</div>`;
      useBtn = '';
    } else {
      const label = { tricheur: 'Relancer son dé', heraut: 'Retourner son dé', fortune: 'Relancer tout le lancer' }[id] ?? 'Utiliser';
      useBtn = spent ? '' : `<button class="plate blue" data-act="menu-power-play" data-id="${id}" ${ready ? '' : 'disabled'}><span class="ink">${label}</span>${why ? `<small>${why}</small>` : ''}</button>`;
    }
  }
  core.openModal(
    `<div class="pw-detail">
      ${powerDie(materialOf(g, g.current, pw.c), id, 'pw-big')}
      <div>
        <h2 class="sheet-title pw-title">${core.esc(P.name)}</h2>${rarityTag(id)}
        <p class="pw-of">Dé ${COLOR_NAMES[pw.c]} de ${core.esc(g.players[g.current].name)}</p>
        <p class="sheet-text">${core.esc(P.desc)}</p>
        <p class="pw-note">${g.virtual && manual ? '' : powerKindNote(P.kind)}${spent ? ' <b>Déjà utilisé.</b>' : ''}</p>
        ${faces}
      </div>
    </div>
    <div class="menu-list row">
      <button class="plate brown" data-act="close"><span class="ink">Fermer</span></button>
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
    `<h2 class="sheet-title">Rien ne marque…</h2>
    <p class="sheet-text">${t.points ? `${core.fmt(t.points)} points sont en jeu.` : 'Le tour est perdu.'} Un pouvoir peut vous sauver :</p>
    <div class="menu-list">
      ${list
        .map(
          (r) => `<button class="plate ${r.save ? 'blue' : 'parch'} long rescue-btn" data-act="menu-rescue" data-id="${r.id}">${powerDie(materialOf(g, g.current, r.c), r.id, 'chip-die')}
            <span class="rescue-txt"><span class="ink pw-name">${core.esc(POWERS[r.id].name)}</span><small>${r.save ? `encaisser ${core.fmt(r.save)}` : 'relancer tous les dés'}</small></span></button>`
        )
        .join('')}
      <button class="plate crimson long" data-act="menu-farkle"><span class="ink">Perdre le tour</span></button>
    </div>`,
    'confirm rescue'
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
    <ul class="pw-table">${g.players
      .map(
        (p, i) => `<li><span class="pw-who">${core.esc(p.name)}</span><span class="pw-list">${(p.powers ?? [])
          .map(
            (pw) =>
              `<span class="pw-item m-${materialOf(g, i, pw.c)} r-${rarityOf(pw.id)} ${G.powerSpent(g, i, pw.id) ? 'spent' : ''}">${powerDie(materialOf(g, i, pw.c), pw.id, 'chip-die')}<span class="pw-item-txt"><span class="pw-name">${core.esc(POWERS[pw.id].short)}</span><small>${COLOR_NAMES[pw.c]}</small></span></span>`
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
  'menu-farkle': (_el, core) => {
    core.closeModal();
    core.act(G.farkle);
  },
};
