// Mode « Pouvoirs » : dés pipés. Module pur (sans DOM).
// Chaque joueur tire 5 pouvoirs (selon leur rareté), en garde 3, et attache chacun à l'un des vrais dés de couleur.
import { scoreDice } from './rules.js';

export const HAND = 5; // pouvoirs tirés
export const KEEP = 3; // pouvoirs gardés
export const REROLLS = 2; // relances du tirage

/** Couleurs des vrais dés de la table ; mêmes indices que DIE_COLORS (js/ui/die.js) et --die-0…5 (css/app.css). */
export const COLOR_NAMES = ['noir', 'gris', 'blanc', 'violet', 'jaune', 'vert'];

/** Raretés : poids de tirage (chances relatives de tomber sur cette rareté). */
export const RARITIES = {
  commun: { label: 'commun', weight: 38 },
  peu: { label: 'peu commun', weight: 30 },
  rare: { label: 'rare', weight: 22 },
  legend: { label: 'légendaire', weight: 10 },
};
export const RARITY_ORDER = ['commun', 'peu', 'rare', 'legend'];

/**
 * kind : auto (appliqué au score), turn (1× par tour, à cocher), game (1× par partie, à cocher),
 *        steal (1× par partie, effet immédiat), rescue (1× par partie, ou par tour si perTurn ; proposé quand rien ne marque).
 */
export const POWERS = {
  // --- communs ---
  forgeron: {
    name: 'Le Forgeron',
    short: 'Forgeron',
    rarity: 'commun',
    kind: 'auto',
    desc: 'Ses 4 se changent en 5.',
  },
  percepteur: {
    name: 'Le Percepteur',
    short: 'Percepteur',
    rarity: 'commun',
    kind: 'auto',
    desc: 'Chaque fois qu’il marque : +50.',
  },
  mendiant: {
    name: 'Le Mendiant',
    short: 'Mendiant',
    rarity: 'commun',
    kind: 'rescue',
    desc: '1× par partie, si rien ne marque : encaissez 300 de consolation.',
  },
  prieur: {
    name: 'Le Prieur',
    short: 'Prieur',
    rarity: 'commun',
    kind: 'auto',
    desc: 'Seul, son 1 vaut 200 et son 5 vaut 100.',
  },
  menestrel: {
    name: 'Le Ménestrel',
    short: 'Ménestrel',
    rarity: 'commun',
    kind: 'auto',
    desc: 'Une suite dont il fait partie : +250.',
  },
  fortune: {
    name: 'Dame Fortune',
    short: 'Fortune',
    rarity: 'commun',
    kind: 'game',
    desc: '1× par partie : relancez tous les dés du lancer que vous venez de faire.',
  },
  ange: {
    name: "L'Ange gardien",
    short: 'Ange',
    rarity: 'commun',
    kind: 'rescue',
    desc: "1× par partie, si rien ne marque et qu'il est en main : encaissez quand même le tour.",
  },
  // --- peu communs ---
  alchimiste: {
    name: "L'Alchimiste",
    short: 'Alchimiste',
    rarity: 'peu',
    kind: 'auto',
    desc: 'Ses 2 se changent en 1.',
  },
  porte: {
    name: 'Le Trèfle',
    short: 'Trèfle',
    rarity: 'peu',
    kind: 'auto',
    desc: 'Il marque toujours : seul, sur 2, 3, 4 ou 6, il vaut 50.',
  },
  tricheur: {
    name: 'Le Tricheur',
    short: 'Tricheur',
    rarity: 'peu',
    kind: 'turn',
    desc: '1× par tour : relancez-le seul.',
  },
  usurier: {
    name: "L'Usurier",
    short: 'Usurier',
    rarity: 'peu',
    kind: 'auto',
    desc: "S'il a marqué pendant le tour : +20 % à l'encaissement.",
  },
  chevalier: {
    name: 'Le Chevalier',
    short: 'Chevalier',
    rarity: 'peu',
    kind: 'auto',
    desc: 'Une combinaison de 3 dés ou plus dont il fait partie : +200.',
  },
  voleur: {
    name: 'Le Voleur',
    short: 'Voleur',
    rarity: 'peu',
    kind: 'steal',
    desc: '1× par partie, pendant votre tour : volez 300 points au meneur.',
  },
  // --- rares ---
  heraut: {
    name: 'Le Héraut',
    short: 'Héraut',
    rarity: 'rare',
    kind: 'turn',
    desc: '1× par tour : retournez-le sur la face opposée (1↔6, 2↔5, 3↔4).',
  },
  plombe: {
    name: 'Le Plombé',
    short: 'Plombé',
    rarity: 'rare',
    kind: 'game',
    desc: '1× par partie : posez-le sur la face de votre choix.',
  },
  fou: {
    name: 'Le Fou',
    short: 'Fou',
    rarity: 'rare',
    kind: 'auto',
    desc: 'Sur un 6 : joker, il prend la face qui rapporte le plus.',
  },
  sorciere: {
    name: 'La Sorcière',
    short: 'Sorcière',
    rarity: 'rare',
    kind: 'rescue',
    perTurn: true,
    desc: "1× par tour, si rien ne marque et qu'elle est en main : relancez tous les dés, points gardés.",
  },
  // --- légendaires ---
  jumeau: {
    name: 'Le Jumeau',
    short: 'Jumeau',
    rarity: 'legend',
    kind: 'auto',
    desc: 'Compte pour deux dés de sa face.',
  },
  seigneur: {
    name: 'Le Seigneur',
    short: 'Seigneur',
    rarity: 'legend',
    kind: 'auto',
    desc: 'Double la combinaison (3 dés ou plus) dont il fait partie.',
  },
  mage: {
    name: 'Le Mage',
    short: 'Mage',
    rarity: 'legend',
    kind: 'auto',
    desc: "Il change sa face d'un cran au mieux : +1 ou −1 (le 6 et le 1 se touchent).",
  },
  dragon: {
    name: 'Le Dragon',
    short: 'Dragon',
    rarity: 'legend',
    kind: 'auto',
    desc: 'Double toute la mise de côté dont il fait partie.',
  },
};

export const POWER_IDS = Object.keys(POWERS);

/**
 * Chaque pouvoir va toujours sur le même dé : obsidienne (noir, points dorés), marbre (gris) ou ambre (jaune).
 * 7 pouvoirs par dé, raretés réparties ; on retient vite « le Dragon, c'est le noir ».
 */
export const POWER_DIE = {
  // obsidienne : l'or et les ténèbres
  dragon: 'obsidian', seigneur: 'obsidian', voleur: 'obsidian', usurier: 'obsidian', fou: 'obsidian', percepteur: 'obsidian', mendiant: 'obsidian',
  // marbre : la pierre, l'église et la chevalerie
  jumeau: 'marble', chevalier: 'marble', porte: 'marble', heraut: 'marble', plombe: 'marble', forgeron: 'marble', ange: 'marble',
  // ambre : la magie et la chance
  mage: 'amber', sorciere: 'amber', alchimiste: 'amber', tricheur: 'amber', fortune: 'amber', menestrel: 'amber', prieur: 'amber',
};
export const DIE_STYLES = ['obsidian', 'marble', 'amber'];
/** Couleur de la table (indice de dé) de chaque matière : noir 0, gris 1, jaune 4. */
export const STYLE_COLOR = { obsidian: 0, marble: 1, amber: 4 };
/** Dé (indice de couleur) qui porte toujours ce pouvoir. */
export const powerColor = (id) => STYLE_COLOR[POWER_DIE[id]];
export const STEAL = 300;
export const BEGGAR = 300;

/**
 * Tire n pouvoirs distincts, hors de ceux exclus : d'abord une rareté (selon son poids), puis un pouvoir de
 * cette rareté au hasard.
 */
export function drawPowers(n, exclude = [], rng = Math.random, allow = null) {
  const pool = POWER_IDS.filter((id) => !exclude.includes(id) && (!allow || allow(id)));
  const out = [];
  while (out.length < n && pool.length) {
    const tiers = RARITY_ORDER.filter((r) => pool.some((id) => POWERS[id].rarity === r));
    const total = tiers.reduce((s, r) => s + RARITIES[r].weight, 0);
    let x = rng() * total;
    let tier = tiers[tiers.length - 1];
    for (const r of tiers) {
      x -= RARITIES[r].weight;
      if (x < 0) {
        tier = r;
        break;
      }
    }
    const inTier = pool.filter((id) => POWERS[id].rarity === tier);
    const id = inTier[Math.min(inTier.length - 1, Math.floor(rng() * inTier.length))];
    pool.splice(pool.indexOf(id), 1);
    out.push(id);
  }
  return out;
}

/**
 * Main du tirage : n pouvoirs, dont au moins un pour chaque dé demandé (needed), pour pouvoir garder un pouvoir
 * par dé. Les cartes de ces dés viennent en premier (dans un ordre tiré au hasard), puis le reste.
 */
export function drawHand(n, exclude = [], needed = DIE_STYLES, rng = Math.random) {
  const out = [];
  const order = needed.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const style of order) {
    if (out.length >= n) break;
    out.push(...drawPowers(1, [...exclude, ...out], rng, (id) => POWER_DIE[id] === style));
  }
  return out.concat(drawPowers(n - out.length, [...exclude, ...out], rng));
}

/** Points sauvés par l'Ange gardien : tout le tour. */
export function angelSave(points) {
  return points;
}

/** Bonus de l'Usurier : 20 %, arrondi à la dizaine. */
export function usuryBonus(points) {
  return Math.round((points * 0.2) / 10) * 10;
}

const ALL_FACES = [1, 2, 3, 4, 5, 6];

/** Lectures possibles d'un dé selon son pouvoir (la meilleure est retenue). */
function readings(v, power) {
  switch (power) {
    case 'jumeau':
      return [{ vals: [v] }, { vals: [v, v], tag: 'Jumeau' }];
    case 'fou':
      return v === 6
        ? ALL_FACES.map((w) => ({
            vals: [w],
            tag: w === 6 ? null : `Fou : 6 → ${w}`,
          }))
        : [{ vals: [v] }];
    case 'mage':
      return [v, (v % 6) + 1, ((v + 4) % 6) + 1].map((w) => ({
        vals: [w],
        tag: w === v ? null : `Mage : ${v} → ${w}`,
      }));
    case 'alchimiste':
      return v === 2 ? [{ vals: [2] }, { vals: [1], tag: 'Alchimiste : 2 → 1' }] : [{ vals: [v] }];
    case 'forgeron':
      return v === 4 ? [{ vals: [4] }, { vals: [5], tag: 'Forgeron : 4 → 5' }] : [{ vals: [v] }];
    case 'porte':
      return [2, 3, 4, 6].includes(v) ? [{ vals: [v] }, { vals: [], bonus: 50, show: v, label: 'Trèfle', tag: 'Trèfle' }] : [{ vals: [v] }];
    case 'prieur':
      return v === 1 || v === 5
        ? [
            { vals: [v] },
            {
              vals: [],
              bonus: v === 1 ? 200 : 100,
              show: v,
              label: `Prieur : ${v}`,
              tag: 'Prieur',
            },
          ]
        : [{ vals: [v] }];
    case 'percepteur':
      return [{ vals: [v], plus: 50 }];
    case 'seigneur':
      return [{ vals: [v], lord: v }];
    case 'chevalier':
      return [{ vals: [v], knight: v }];
    case 'menestrel':
      return [{ vals: [v], minstrel: v }];
    case 'dragon':
      return [{ vals: [v], dragon: true }];
    default:
      return [{ vals: [v] }];
  }
}

function evaluate(picked) {
  const vals = picked.flatMap((o) => o.vals);
  const base = vals.length ? scoreDice(vals) : { points: 0, valid: true, combos: [], dead: [] };
  const combos = base.combos.map((c) => ({ ...c, dice: c.dice.slice() }));
  const tags = picked.filter((o) => o.tag).map((o) => o.tag);
  for (const o of picked) if (o.bonus) combos.push({ label: o.label, points: o.bonus, dice: [o.show] });
  const big = (v, mark) => combos.filter((c) => !c[mark] && c.dice.length >= 3 && c.dice.includes(v)).sort((a, b) => b.points - a.points)[0];
  for (const o of picked) {
    if (o.lord) {
      const top = big(o.lord, 'lorded');
      if (top) {
        top.points *= 2;
        top.label += ' ×2';
        top.lorded = true;
        tags.push('Seigneur ×2');
      }
    }
  }
  const extras = [];
  for (const o of picked) {
    if (o.knight) {
      const top = big(o.knight, 'knighted');
      if (top) {
        top.knighted = true;
        extras.push({ label: 'Chevalier', points: 200, dice: [] });
      }
    }
    if (o.minstrel && combos.some((c) => c.label.startsWith('Suite') && c.dice.includes(o.minstrel))) {
      extras.push({ label: 'Ménestrel', points: 250, dice: [] });
    }
    if (o.plus && base.valid) {
      extras.push({ label: 'Percepteur', points: o.plus, dice: [] });
    }
  }
  combos.push(...extras);
  let points = combos.reduce((s, c) => s + c.points, 0);
  if (picked.some((o) => o.dragon) && points > 0) {
    combos.push({ label: 'Dragon ×2', points, dice: [] });
    points *= 2;
  }
  return {
    points,
    valid: base.valid,
    combos: combos.map(({ lorded, knighted, ...c }) => c),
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
