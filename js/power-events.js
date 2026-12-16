// Notifications de pouvoirs (module pur, sans DOM) : ce que le dernier coup a déclenché.
//
// Source : game.last, qui voyage dans l'état partagé et est annoncé sur chaque appareil (coup local,
// bot ou coup reçu d'une table en direct). Aucun changement de format d'état.
//
// powerEventsOf(ev, game) → [{ id, player, seat, title, text, rarity, c? }]
//   id      identifiant du pouvoir (powers.js)
//   player  nom du joueur, seat son index
//   title   nom du pouvoir (« Le Tricheur ») ; text : une ligne d'effet (« relance son dé d'obsidienne : 3 → 5 »)
//   rarity  commun | peu | rare | legend
//   c       couleur du dé concerné, s'il y en a un (pour le faire pulser)
//   style   matière de ce dé (obsidian | marble | amber | bone, dice-styles.js) : anneau du médaillon

import { POWERS, COLOR_NAMES } from './powers.js';
import { stylesFor } from './dice-styles.js';

/**
 * Points à la française : milliers séparés par une espace insécable (U+00A0). Pas d'espace fine
 * insécable (U+202F, ce que donne toLocaleString('fr-FR')) : EB Garamond et Grenze Gotisch ne l'ont
 * pas, le navigateur la prend alors dans une police de secours, d'où un blanc trop large (« +1 000 »).
 * U+00A0 est dans les deux polices (0,2 em) et ne coupe jamais un nombre en fin de ligne.
 */
export const NBSP = '\u00a0';
export function fmtPoints(n) {
  const v = Math.round(Number(n) || 0);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return v < 0 ? `-${s}` : s;
}
const fmt = fmtPoints;

/** Nom d'un dé : matière en dés de l'app, couleur physique avec de vrais dés. */
const STYLE_DIE = { bone: 'd’os', marble: 'de marbre', obsidian: 'd’obsidienne', amber: 'd’ambre' };
function dieName(game, seat, c) {
  if (!Number.isInteger(c)) return 'son dé';
  if (!game?.virtual) return `son dé ${COLOR_NAMES[c] ?? ''}`.trim();
  return `son dé ${STYLE_DIE[stylesFor(game, seat)[c]] ?? ''}`.trim();
}

/**
 * Pouvoirs automatiques : comment les reconnaître dans ev.tags / ev.combos[].label (powers.js), et le
 * texte de l'effet. tag : préfixe d'une étiquette ; combo : libellé (ou préfixe) d'une ligne de score.
 * Toute nouvelle étiquette dans powers.js doit être ajoutée ici : tests/power-events.test.js le vérifie.
 */
export const AUTO = {
  forgeron: { tag: 'Forgeron', text: (m) => `son ${m.from ?? 4} compte pour un ${m.to ?? 5}` },
  alchimiste: { tag: 'Alchimiste', text: (m) => `son ${m.from ?? 2} compte pour un ${m.to ?? 1}` },
  fou: { tag: 'Fou', text: (m) => `joker : son 6 compte pour un ${m.to ?? '?'}` },
  mage: { tag: 'Mage', text: (m) => `sa face passe de ${m.from ?? '?'} à ${m.to ?? '?'}` },
  jumeau: { tag: 'Jumeau', text: () => 'compte pour deux dés' },
  porte: { combo: 'Trèfle', tag: 'Trèfle', text: (m) => `marque quand même : +${fmt(m.points || 50)}` },
  prieur: { combo: 'Prieur', tag: 'Prieur', text: (m) => `son ${m.face ?? 1} vaut +${fmt(m.points)}` },
  percepteur: { combo: 'Percepteur', text: (m) => `+${fmt(m.points || 50)} à chaque prise` },
  chevalier: { combo: 'Chevalier', text: (m) => `combinaison de 3 dés ou plus : +${fmt(m.points || 200)}` },
  menestrel: { combo: 'Ménestrel', text: (m) => `une suite chantée : +${fmt(m.points || 250)}` },
  seigneur: { tag: 'Seigneur', text: (m) => (m.points ? `combinaison doublée : +${fmt(m.points)}` : 'combinaison doublée') },
  dragon: { combo: 'Dragon', text: (m) => `mise doublée : +${fmt(m.points)}` },
};

const ARROW = /(\d)\s*→\s*(\d)/;

/** Pouvoirs automatiques visibles dans une mise de côté (keep, hot, bank). */
function autoMatches(ev) {
  const tags = Array.isArray(ev.tags) ? ev.tags : [];
  const combos = Array.isArray(ev.combos) ? ev.combos : [];
  const out = [];
  for (const [id, rule] of Object.entries(AUTO)) {
    const tag = rule.tag ? tags.find((t) => typeof t === 'string' && t.startsWith(rule.tag)) : null;
    const combo = rule.combo ? combos.find((c) => typeof c?.label === 'string' && c.label.startsWith(rule.combo)) : null;
    if (!tag && !combo) continue;
    const m = { points: combo?.points ?? 0 };
    const a = tag && ARROW.exec(tag);
    if (a) {
      m.from = +a[1];
      m.to = +a[2];
    }
    if (id === 'prieur' && combo) m.face = combo.dice?.[0] ?? +(/(\d)/.exec(combo.label)?.[1] ?? 1);
    if (id === 'seigneur') {
      // ligne doublée par le Seigneur : « … ×2 », hors Dragon ; le gain est la moitié de la ligne
      const top = combos.find((c) => typeof c?.label === 'string' && c.label.endsWith(' ×2') && !c.label.startsWith('Dragon'));
      m.points = top ? Math.round(top.points / 2) : 0;
    }
    out.push({ id, text: rule.text(m) });
  }
  return out;
}

/**
 * @param {object} ev game.last
 * @param {object} game état courant (après le coup)
 * @returns {{id:string, player:string, seat:number, title:string, text:string, rarity:string, c?:number, style?:string}[]}
 */
export function powerEventsOf(ev, game) {
  if (!ev || !game || !Array.isArray(game.players)) return [];
  const seat = ev.player;
  const pl = game.players[seat];
  if (!pl) return [];
  const owned = (id) => pl.powers?.find((p) => p.id === id) ?? null;
  const make = (id, text, c) => {
    const P = POWERS[id];
    if (!P) return null;
    const color = Number.isInteger(c) ? c : owned(id)?.c;
    return {
      id,
      player: pl.name,
      seat,
      title: P.name,
      text,
      rarity: P.rarity,
      ...(Number.isInteger(color) ? { c: color, style: stylesFor(game, seat)[color] ?? 'bone' } : {}),
    };
  };
  const list = [];
  const push = (e) => e && list.push(e);

  switch (ev.type) {
    case 'power': {
      const P = POWERS[ev.id];
      if (!P) break;
      if ('to' in ev || 'from' in ev) {
        // joué sur le lancer de l'app
        const die = dieName(game, seat, ev.c);
        let text;
        if (ev.id === 'tricheur') text = `relance ${die} : ${ev.from} → ${ev.to}`;
        else if (ev.id === 'heraut') text = `retourne ${die} : ${ev.from} → ${ev.to}`;
        else if (ev.id === 'plombe') text = `pose ${die} sur le ${ev.to}`;
        else if (ev.id === 'fortune') text = 'relance tous les dés du lancer';
        else text = 'joue son pouvoir';
        push(make(ev.id, text, ev.id === 'fortune' ? undefined : ev.c));
      } else {
        // coché à la main (vrais dés)
        const text = ev.on ? (P.kind === 'turn' ? 'utilisé pour ce tour' : 'utilisé pour la partie') : 'de nouveau disponible';
        push(make(ev.id, text));
      }
      break;
    }
    case 'steal': {
      const victim = game.players[ev.from]?.name ?? '?';
      push(make(ev.id || 'voleur', `prend ${fmt(ev.points)} points à ${victim}`));
      break;
    }
    case 'rescue': {
      if (ev.id === 'sorciere') push(make('sorciere', `tous les dés relancés, ${fmt(ev.points)} points gardés`));
      else if (POWERS[ev.id]) push(make(ev.id, `${fmt(ev.points)} points toujours en jeu`));
      break;
    }
    case 'keep':
    case 'hot':
    case 'bank': {
      if (ev.type === 'bank' && ev.rescue) {
        if (ev.rescue === 'ange') push(make('ange', `tour sauvé : +${fmt(ev.points)}`));
        else if (ev.rescue === 'mendiant') push(make('mendiant', `consolation : +${fmt(ev.points)}`));
        else push(make(ev.rescue, `+${fmt(ev.points)}`));
      }
      for (const m of autoMatches(ev)) push(make(m.id, m.text));
      if (ev.type === 'bank' && ev.bonus) push(make('usurier', `+${fmt(ev.bonus)} à l’encaissement`));
      break;
    }
    default:
      break;
  }
  return list;
}
