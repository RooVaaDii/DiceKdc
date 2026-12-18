// Duel en ligne : noms refusés (décision D14). Module pur, utilisé par le Lobby (scripts/online.js) à l'entrée en
// file, jamais à la création d'un profil (le jeu entre amis ne change pas). Plan : docs/plan-matchmaking.md, 2.6.
//
// Le nom est comparé par sa clé (nameKey : sans accents ni majuscules, espaces resserrés), puis :
//  - mot entier : la clé coupée sur tout ce qui n'est pas une lettre ou un chiffre (« gros con » est refusé,
//    « Constance » ne l'est pas) ;
//  - collé : la clé sans espaces ni ponctuation, pour les mots longs sans ambiguïté (« s.a.l.o.p.e »).
// La liste est courte exprès : elle arrête l'évident, pas un joueur décidé (il n'y a pas de texte libre ailleurs).
import { nameKey } from '../elo.js';

/** Refusés comme mot entier (courts : ils apparaissent dans des noms innocents). */
export const WORDS = [
  'con', 'cons', 'conne', 'pd', 'fdp', 'ntm', 'tg', 'nazi', 'nazis', 'pute', 'putes', 'bite', 'bites', 'cul',
  'chier', 'merde', 'nique', 'niquer', 'fuck', 'shit', 'cunt', 'dick', 'fag', 'nigger', 'nigga', 'negre',
  'bougnoule', 'youpin', 'salope', 'pedo', 'porn', 'porno', 'sex', 'sexe', 'viol', 'hitler', 'connard',
  'connasse', 'encule', 'enculee', 'enfoire', 'batard', 'pouffiasse', 'tapette', 'gouine', 'pedale',
];

/** Refusés même collés à d'autres lettres (longs, sans faux positif connu : pas « nique », qui est dans
 *  « Monique », ni « salope », dans « salopette »). */
export const STEMS = [
  'connard', 'connasse', 'encule', 'enfoire', 'pouffiasse', 'bougnoule', 'youpin', 'nigger', 'nigga',
  'hitler', 'fuck', 'pedophile', 'filsdepute', 'putain', 'batard',
];

const WORD_SET = new Set(WORDS);

/** Le nom peut-il jouer en ligne ? false si vide ou refusé. */
export function nameAllowed(name) {
  const key = nameKey(name);
  if (!key) return false;
  const words = key.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((w) => WORD_SET.has(w))) return false;
  const glued = key.replace(/[^a-z0-9]+/g, '');
  return !STEMS.some((s) => glued.includes(s));
}
