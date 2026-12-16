// Matière de chaque dé de couleur (module pur, sans DOM).
//
// Les dés de l'app reprennent les vrais dés de Romain : le noir est en obsidienne, le gris en marbre,
// le jaune en ambre ; les autres sont en os. En mode Pouvoirs, les trois dés pipés du joueur qui agit
// portent les trois matières spéciales (chacun la sienne quand il en a une par affinité), tous les
// autres sont en os : on reconnaît d'un coup d'œil les dés qui ont un pouvoir.

/** Matières des dés (héritées de la version 3D ; l'interface minimale dessine des dés CSS teintés : js/ui/die.js). */
export const STYLE_NAMES = ['bone', 'marble', 'obsidian', 'amber'];

/** Affinité couleur physique → matière (indices de COLOR_NAMES : 0 noir, 1 gris, 4 jaune). */
export const AFFINITY = { 0: 'obsidian', 1: 'marble', 4: 'amber' };

/** Ordre de distribution des matières spéciales restantes (second passage). */
export const SPECIAL_ORDER = ['marble', 'obsidian', 'amber'];

/**
 * Teinte des vrais dés (mode « Mes vrais dés ») : anneau autour du dé pour que chacun reconnaisse
 * le sien. Même ordre que COLOR_NAMES (powers.js).
 */
export const TINTS = ['#1b1714', '#9a9b97', '#efe6d0', '#5b2d86', '#e2b52c', '#2f9a63'];

import { COLOR_NAMES, POWER_DIE } from './powers.js';

const isPowers = (g) => g?.mode === 'powers';

/** Couleurs pipées du joueur : pouvoirs gardés, ou pendant son tirage les dés attachés aux cartes gardées. */
export function poweredColors(game, player) {
  if (!game || !isPowers(game)) return [];
  const p = game.players?.[player];
  let list = (p?.powers ?? []).map((x) => x.c);
  const d = game.draft;
  if (!list.length && game.phase === 'draft' && d && d.player === player) {
    list = (d.marks ?? []).map((id) => d.colors?.[id]);
  }
  const n = game.diceCount ?? 6;
  return [...new Set(list.filter((c) => Number.isInteger(c) && c >= 0 && c < n))].sort((a, b) => a - b);
}

/**
 * Matière de chaque dé, indexée par couleur (longueur = game.diceCount).
 * @param {object} game état de partie (mode, diceCount, players[].powers, draft)
 * @param {number} [player] joueur dont les dés sont montrés (défaut : joueur courant)
 * @returns {string[]}
 */
export function stylesFor(game, player = game?.current ?? 0) {
  const n = game?.diceCount ?? 6;
  const out = Array.from({ length: n }, () => 'bone');
  if (!isPowers(game)) {
    for (const [c, style] of Object.entries(AFFINITY)) if (+c < n) out[+c] = style;
    return out;
  }
  // Aventure : chaque dé pipé est dans la matière de son pouvoir (plusieurs dés de la même matière possibles)
  if (game.adventure) {
    // vrais dés : le noir, le gris et le jaune sont toujours là (obsidienne, marbre, ambre)
    if (!game.virtual) for (const [c, style] of Object.entries(AFFINITY)) if (+c < n) out[+c] = style;
    for (const x of game.players?.[player]?.powers ?? []) if (x.c >= 0 && x.c < n) out[x.c] = POWER_DIE[x.id] ?? 'marble';
    return out;
  }
  const powered = poweredColors(game, player);
  const used = new Set();
  const rest = [];
  // 1er passage : chaque dé pipé prend sa matière d'affinité s'il en a une
  for (const c of powered) {
    const style = AFFINITY[c];
    if (style && !used.has(style)) {
      out[c] = style;
      used.add(style);
    } else rest.push(c);
  }
  // 2e passage : les matières spéciales restantes, dans l'ordre marbre, obsidienne, ambre
  const left = SPECIAL_ORDER.filter((s) => !used.has(s));
  for (const c of rest) {
    const style = left.shift();
    if (!style) break;
    out[c] = style;
  }
  return out;
}

/** Matière d'un dé de couleur c (raccourci). */
export const styleOf = (game, c, player) => stylesFor(game, player)[c] ?? 'bone';

/**
 * Marque de chaque dé (indexée par couleur, longueur = game.diceCount) : l'id du pouvoir porté par ce dé
 * pour le joueur donné, sinon null. Mode Pouvoirs seulement (Classique : que des null). Les pouvoirs déjà
 * utilisés gardent leur marque (le dé reste « pipé »). L'icône du pouvoir remplace la pastille de la face 1
 * (Dice3D : opts.marks ; dés 2D : dieHtml(…, { mark })).
 * @returns {(string|null)[]}
 */
export function marksFor(game, player = game?.current ?? 0) {
  const n = game?.diceCount ?? 6;
  const out = Array.from({ length: n }, () => null);
  if (!isPowers(game)) return out;
  const p = game.players?.[player];
  let list = (p?.powers ?? []).map((x) => [x.id, x.c]);
  const d = game.draft;
  // pendant son tirage : les cartes gardées et leur dé (comme poweredColors)
  if (!list.length && game.phase === 'draft' && d && d.player === player) list = (d.marks ?? []).map((id) => [id, d.colors?.[id]]);
  for (const [id, c] of list) if (Number.isInteger(c) && c >= 0 && c < n && typeof id === 'string') out[c] = id;
  return out;
}

/** Nom de matière après « dé » : « d’obsidienne », « de marbre »… */
export const STYLE_WORD = { bone: 'd’os', marble: 'de marbre', obsidian: 'd’obsidienne', amber: 'd’ambre' };

/**
 * Aspect d'un dé à pouvoir à l'écran. Mode Pouvoirs (dés de l'app comme vrais dés) : sa matière (« obsidian » noir à points
 * dorés, « marble » gris marbré, « amber » jaune à points noirs ; null pour l'os : 3 dés différents, 3 pareils).
 * Mode Classique : l'indice de couleur. À passer en `color` à dieHtml ou powerBadge.
 */
export function dieLook(game, c, player = game?.current ?? 0) {
  if (!Number.isInteger(c)) return null;
  if (isPowers(game)) {
    const s = stylesFor(game, player)[c];
    return s && s !== 'bone' ? s : null;
  }
  return c;
}

/** Nom d'un dé après « dé » : mode Pouvoirs, sa matière (« d’obsidienne ») ou « ordinaire » ; sinon sa couleur. */
export function dieWord(game, c, player = game?.current ?? 0) {
  if (isPowers(game) && Number.isInteger(c)) {
    const s = stylesFor(game, player)[c];
    return s && s !== 'bone' ? STYLE_WORD[s] : 'ordinaire';
  }
  return COLOR_NAMES[c] ?? '';
}
