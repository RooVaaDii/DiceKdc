// Campagne : état prêt à afficher. Un état de partie peut venir d'un autre appareil (table partagée, campagne
// récupérée) : rien de ce qu'il contient ne doit pouvoir devenir du HTML.
//
//   safe(g)          copie de la partie où tout ce qui se compte est un nombre, et où les identifiants (classe, dé pipé,
//                    lieu…) ont perdu les caractères qui sortent d'un attribut. Les textes libres (TEXT) sont gardés
//                    tels quels : l'écran les échappe (core.esc).
//   guarded(screens) les mêmes écrans, servis avec safe(g).
// Le moteur, lui, reçoit toujours l'état d'origine.

/** Textes libres : noms saisis, chronique, récits. Tout écran qui en affiche un passe par core.esc. */
const TEXT = new Set(['name', 'text', 'heirOf', 'intent', 'out', 'names']);

/** Champs qui se comptent : un texte à leur place vaut le nombre qu'il écrit, sinon 0. */
const NUMBER = new Set([
  'a', 's', 'act', 'step', 'at', 'gold', 'potions', 'level', 'xp', 'hearts', 'shields', 'scars', 'gen',
  'fights', 'bosses', 'falls', 'deaths', 'retreats', 'dealt', 'hp', 'maxHp', 'guard', 'enrage', 'poison', 'armor', 'min',
  'n', 'heal', 'by', 'absorbed', 'blocked', 'lost', 'rounds', 'round', 'seq', 'idx', 'price', 'drop', 'roll', 'hero',
  'actor', 'c', 'v', 'current', 'starter', 'diceCount', 'score', 'points', 'dealtBy', 'targets', 'revive',
]);

const UNSAFE = /[<>"'&`;]/g;

function clean(x, key) {
  if (Array.isArray(x)) return x.map((y) => clean(y, key));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k.replace(UNSAFE, ''), clean(y, k)]));
  if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
  if (typeof x !== 'string') return x;
  if (NUMBER.has(key)) return Number.isFinite(Number(x)) ? Number(x) : 0;
  return TEXT.has(key) ? x : x.replace(UNSAFE, '');
}

export const safe = (g) => (g ? clean(g, '') : g);

export const guarded = (screens) => Object.fromEntries(Object.entries(screens).map(([k, f]) => [k, (g, core) => f(safe(g), core)]));
