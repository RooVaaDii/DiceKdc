// Mode « Pouvoirs » : dés pipés. Module pur (sans DOM).
// Chaque joueur tire 5 pouvoirs, en garde 3, et attache chacun à l'un des vrais dés de couleur.
import { scoreDice } from './rules.js';

export const HAND = 5; // pouvoirs tirés
export const KEEP = 3; // pouvoirs gardés

/** Couleurs des vrais dés de la table, dans l'ordre de DIE_STYLES (art.js). */
export const COLOR_NAMES = ['noir', 'nacré', 'blanc', 'violet', 'jaune', 'vert'];

/**
 * kind : auto (appliqué au score), turn (1× par tour), game (1× par partie),
 *        rescue (1× par partie, proposé quand rien ne marque).
 */
export const POWERS = {
  jumeau: { name: 'Le Jumeau', short: 'Jumeau', kind: 'auto', desc: "Compte pour deux dés de sa face." },
  fou: { name: 'Le Fou', short: 'Fou', kind: 'auto', desc: "Sur un 6 : joker, il prend la face qui rapporte le plus." },
  seigneur: { name: 'Le Seigneur', short: 'Seigneur', kind: 'auto', desc: "Double la combinaison (3 dés ou plus) dont il fait partie." },
  alchimiste: { name: "L'Alchimiste", short: 'Alchimiste', kind: 'auto', desc: "Ses 2 se changent en 1." },
  porte: { name: 'Le Trèfle', short: 'Trèfle', kind: 'auto', desc: 'Il marque toujours : seul, sur 2, 3, 4 ou 6, il vaut 50.' },
  usurier: { name: "L'Usurier", short: 'Usurier', kind: 'auto', desc: "S'il a marqué pendant le tour : +20 % à l'encaissement." },
  plombe: { name: 'Le Plombé', short: 'Plombé', kind: 'game', desc: "1× par partie : posez-le sur la face de votre choix." },
  tricheur: { name: 'Le Tricheur', short: 'Tricheur', kind: 'turn', desc: "1× par tour : relancez-le seul." },
  ange: {
    name: "L'Ange gardien",
    short: 'Ange',
    kind: 'rescue',
    desc: "1× par partie, si rien ne marque et qu'il est en main : encaissez la moitié du tour.",
  },
  sorciere: {
    name: 'La Sorcière',
    short: 'Sorcière',
    kind: 'rescue',
    desc: "1× par partie, si rien ne marque et qu'elle est en main : relancez tous les dés, points gardés.",
  },
};

export const POWER_IDS = Object.keys(POWERS);

/** Tire n pouvoirs distincts, hors de ceux exclus. */
export function drawPowers(n, exclude = [], rng = Math.random) {
  const pool = POWER_IDS.filter((id) => !exclude.includes(id));
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

/** Points sauvés par l'Ange gardien : la moitié, arrondie aux 50 du dessous. */
export function angelSave(points) {
  return Math.floor(points / 2 / 50) * 50;
}

/** Bonus de l'Usurier : 20 %, arrondi à la dizaine. */
export function usuryBonus(points) {
  return Math.round((points * 0.2) / 10) * 10;
}

/** Lectures possibles d'un dé selon son pouvoir. */
function readings(v, power) {
  switch (power) {
    case 'jumeau':
      return [{ vals: [v] }, { vals: [v, v], tag: 'Jumeau' }];
    case 'fou':
      return v === 6 ? [1, 2, 3, 4, 5, 6].map((w) => ({ vals: [w], tag: w === 6 ? null : `Fou : 6 → ${w}` })) : [{ vals: [v] }];
    case 'alchimiste':
      return v === 2 ? [{ vals: [2] }, { vals: [1], tag: 'Alchimiste : 2 → 1' }] : [{ vals: [v] }];
    case 'porte':
      return [2, 3, 4, 6].includes(v) ? [{ vals: [v] }, { vals: [], bonus: 50, show: v, tag: 'Trèfle' }] : [{ vals: [v] }];
    case 'seigneur':
      return [{ vals: [v], lord: v }];
    default:
      return [{ vals: [v] }];
  }
}

function evaluate(picked) {
  const vals = picked.flatMap((o) => o.vals);
  const base = vals.length ? scoreDice(vals) : { points: 0, valid: true, combos: [], dead: [] };
  const combos = base.combos.map((c) => ({ ...c, dice: c.dice.slice() }));
  const tags = picked.filter((o) => o.tag).map((o) => o.tag);
  for (const o of picked) if (o.bonus) combos.push({ label: 'Trèfle', points: o.bonus, dice: [o.show] });
  for (const o of picked) {
    if (!o.lord) continue;
    const top = combos
      .filter((c) => !c.lorded && c.dice.length >= 3 && c.dice.includes(o.lord))
      .sort((a, b) => b.points - a.points)[0];
    if (top) {
      top.points *= 2;
      top.label += ' ×2';
      top.lorded = true;
      tags.push('Seigneur ×2');
    }
  }
  return {
    points: combos.reduce((s, c) => s + c.points, 0),
    valid: base.valid,
    combos: combos.map(({ lorded, ...c }) => c),
    dead: base.dead,
    tags,
  };
}

/**
 * Score d'une sélection de dés de couleur, avec les pouvoirs du joueur.
 * @param {{c:number, v:number}[]} selection
 * @param {(c:number) => string|null} powerOf pouvoir attaché à une couleur
 */
export function scorePowered(selection, powerOf) {
  if (!selection.length) return { points: 0, valid: false, combos: [], dead: [], tags: [] };
  const opts = selection.map(({ c, v }) => readings(v, powerOf(c)));
  let best = null;
  const walk = (i, picked) => {
    if (i === opts.length) {
      const r = evaluate(picked);
      if (!best || (r.valid && !best.valid) || (r.valid === best.valid && r.points > best.points)) best = r;
      return;
    }
    for (const o of opts[i]) walk(i + 1, [...picked, o]);
  };
  walk(0, []);
  return best;
}
