// L'Ossuaire : le lexique des règles et les pièces des feuilles d'explication. Une carte = une idée, comprise en
// 3 secondes : un nom, une phrase, les vrais chiffres du moment (ou un exemple), une étiquette de durée, et au plus
// trois lignes repliées. Les limites de longueur et les chiffres sont vérifiés par tests/ossuaire-textes.test.js ;
// les textes suivent le moteur (js/ossuaire/core/*, js/ossuaire/content/*), rien d'inventé.
//
//   TERMS                       { id: { name, short, scope, ex, details, icon?, cat } }
//   termFor(kind, id)           id du terme d'un objet du contenu : 'passive' (kind de passif), 'trait', 'affix',
//                               'curse', 'runcurse', 'combo', 'scroll' ; null s'il n'y en a pas
//   PASSIVE_TERM                kind de passif → id du terme
//   kwText(text, opts)          échappe le texte, puis entoure la première occurrence de chaque mot-clé d'un
//                               <button class="oss-kw" data-act="oss-kw" data-k="id">. opts = { skip: id|[ids],
//                               all: bool (toutes les occurrences), inert: bool (des <span> : à utiliser DANS un
//                               bouton, où un bouton imbriqué casserait le HTML) }
//   termSheet(id, ctx)          HTML de la feuille d'un terme ; ctx = { run, meta, back: bool }
//   liveLine(id, run, meta)     les vrais chiffres d'un terme dans la descente en cours (HTML), '' s'il n'y a rien
//   infoHead, lineHtml, hereHtml, moreHtml, tagHtml
//                               les pièces d'une feuille : en-tête, phrase, « Ici » / « Exemple », « Détails », étiquette
//   figures(text)               échappe, chiffres en gras
//   richText(text, opts)        kwText, chiffres en gras
//   passiveText, phase2Text, intentName, intentText, relicText, relicLive, relicDetails, runCurseText, comboGain
//                               phrases chiffrées partagées par le kit et l'écran de combat
//   statusChips(entity, opts)   pastilles d'état ; entity = un ennemi de combat (run.combat.enemy) ou le joueur
//                               { guard, grace, curses: [CurseId] } ; opts = { run, banks } ; chaque pastille ouvre
//                               son terme (data-act="oss-kw")
//   intentOutlook(run, c)       ce que le prochain tour ennemi donnera (poison, seconde phase, épines et Garde compris)
//   bindShown(fn), shownRun(run) la descente telle que l'écran de combat la montre pendant une séquence
//   keepSheet()                 garde la feuille ouverte pour « Retour » (oss-kw-back)
//   scopeOf(x)                  étiquette de durée d'une relique, d'un trait ou d'une rune (déf, instance ou id) ; null
//   bindState(fn)               fn() → { run, meta } : la session, pour les chiffres du moment (posé par kit.js)
//   actions                     'oss-kw' (ouvre la feuille du terme ; depuis une autre feuille, propose le retour),
//                               'oss-kw-back' (revient à la feuille d'avant)
//
// Ce module ne dépend ni de core.js ni du DOM au chargement : il se teste sous Node.
import { icon } from '../icons.js';
import * as ART from './art.js';
import {
  AFFIXES, BIOMES, CERCLES, COMBOS, CURSES, ENEMIES, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS, startingComboLevels,
} from '../../ossuaire/content/index.js';
import { BRUTALITE_MULT, POISON_PCT, TACTIQUE_GRACES, TACTIQUE_POINTS, currentIntent } from '../../ossuaire/core/combat.js';
import {
  FIOLE_HEAL_RATIO, FORGE_USES, INTEREST_MAX, INTEREST_STEP, START_RELIC_SLOTS, START_RUNE_SLOTS, SURVIE_HP, fioleHeal,
} from '../../ossuaire/core/run.js';
import { DEFAULT_RULES, comboValue, scoringPossible } from '../../ossuaire/core/scoring.js';

/* ------------------------------------------------------------------ */
/* Petits outils                                                       */
/* ------------------------------------------------------------------ */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
/** Nombre à la française (virgule décimale, espace fine pour les milliers). */
const num = (n) => {
  const r = Math.round(n * 100) / 100;
  const [i, d] = Math.abs(r).toString().split('.');
  return `${r < 0 ? '-' : ''}${i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}${d ? `,${d}` : ''}`;
};
const pct = (x) => `${num(Math.round(x * 1000) / 10)} %`;

/** Poison : PV perdus par charge pour un ennemi de `maxHp` PV (moteur : runEnemyTurn). */
export const poisonPerCharge = (maxHp) => Math.max(1, Math.round(maxHp * POISON_PCT));

/** Risque de Farkle avec 1, 2 et 3 dés ordinaires, en % (calculé avec le moteur : scoringPossible). */
export const FARKLE_ODDS = [1, 2, 3].map((n) => {
  const total = 6 ** n;
  let bad = 0;
  for (let k = 0; k < total; k++) if (!scoringPossible(Array.from({ length: n }, (_, i) => (Math.floor(k / 6 ** i) % 6) + 1), DEFAULT_RULES)) bad++;
  return Math.round((100 * bad) / total);
});
const LV1 = startingComboLevels();
const STRAIGHTS = { low: comboValue('lowStraight', null, LV1), high: comboValue('highStraight', null, LV1), full: comboValue('fullStraight', null, LV1) };

/* ------------------------------------------------------------------ */
/* Catégories                                                          */
/* ------------------------------------------------------------------ */

/** Nature d'un terme, affichée au-dessus de son nom ; vide quand le nom suffit. */
export const CATS = {
  calc: '',
  res: '',
  etat: '',
  flow: '',
  objet: '',
  combo: 'Combinaison',
  passif: 'Pouvoir de l’ennemi',
  affixe: 'Affixe d’élite',
  curse: 'Malédiction',
  runcurse: 'Malédiction de descente',
  trait: 'Trait de dé',
  scroll: 'Parchemin',
};

/* ------------------------------------------------------------------ */
/* Termes                                                              */
/* ------------------------------------------------------------------ */
// Une carte = une idée, comprise en 3 secondes (limites vérifiées par tests/ossuaire-textes.test.js) :
//   short    ce que ça fait pour le joueur : une ou deux phrases, 100 caractères au plus
//   scope    combien de temps : une étiquette de 32 caractères au plus
//   ex       un exemple chiffré, montré quand aucun combat ne donne les vrais chiffres (liveLine)
//   details  ce qui reste indispensable : 3 lignes courtes au plus, repliées
// Vocabulaire : Points, Mult, Dégâts, PV, Bouclier (l'ennemi), Garde (vous), charge. Un mot = une chose.

const S = {
  turn: 'Ce tour',
  combat: 'Ce combat',
  run: 'Toute la descente',
};

const base = {
  /* --- le calcul --- */
  tour: {
    cat: 'calc', icon: 'hourglass', name: 'Tour', scope: null,
    short: 'Lancez, gardez ce qui marque, relancez… puis encaissez avant le Farkle.',
    ex: 'Départ : 0 point et mult 1.',
    details: ['L’ennemi joue après chacun de vos tours.'],
  },
  lancer: {
    cat: 'calc', icon: 'dice', name: 'Lancer', scope: null,
    short: 'Fait rouler les dés qui sont sur la table.',
    ex: 'Premier lancer du tour : vos six dés.',
    details: ['Si rien ne marque, c’est un Farkle.'],
  },
  garder: {
    cat: 'calc', icon: 'check', name: 'Mettre de côté', scope: null,
    short: 'Touchez les dés qui marquent : ils ajoutent leurs points et leur mult au tour.',
    ex: 'Brelan de 4 : +400 points et +1 mult.',
    details: ['Au moins un dé à chaque lancer.', 'Chaque dé choisi doit marquer.'],
  },
  points: {
    cat: 'calc', icon: 'plus', name: 'Points', scope: S.turn,
    short: 'Chaque combinaison en ajoute. Quand vous encaissez : dégâts = points × mult.',
    ex: '600 points × 2 mult = 1 200 dégâts.',
    details: ['Un Farkle les efface.', `Un parchemin de Tactique : +${TACTIQUE_POINTS} au départ de chaque tour.`],
  },
  mult: {
    cat: 'calc', icon: 'star', name: 'Mult', scope: S.turn,
    short: 'Il multiplie vos points quand vous encaissez. Il repart de 1 à chaque tour.',
    ex: '600 points × 2 mult = 1 200 dégâts.',
    details: ['Brelan, carré, suite et trois paires en ajoutent.', 'Un Farkle l’efface.', `Un parchemin de Brutalité : +${num(BRUTALITE_MULT)} au départ de chaque tour.`],
  },
  xmult: {
    cat: 'calc', icon: 'star', name: 'Multiplicateur ×', scope: S.turn,
    short: 'Un « × » multiplie votre mult au lieu de s’y ajouter.',
    ex: 'Mult 4 puis ×1,5 : mult 6.',
    details: ['Plusieurs se cumulent : ×1,5 deux fois font ×2,25.'],
  },
  encaisser: {
    cat: 'calc', icon: 'purse', name: 'Encaisser', scope: null,
    short: 'Vous frappez de points × mult, et votre tour s’arrête.',
    ex: '600 points × 2 mult = 1 200 dégâts.',
    details: ['Le bouclier de l’ennemi absorbe d’abord.', 'Puis l’ennemi joue.'],
  },
  relancer: {
    cat: 'calc', icon: 'reroll', name: 'Relancer', scope: null,
    short: 'Vous gardez vos gains et relancez les dés restants. Un Farkle les efface.',
    ex: `Risque de Farkle avec ${FARKLE_ODDS.map((p, i) => `${i + 1} dé${i ? 's' : ''} : ${p} %`).join(', ')}.`,
    details: [],
  },
  farkle: {
    cat: 'calc', icon: 'shatter', name: 'Farkle', scope: null,
    short: 'Aucun dé ne marque : vous perdez les points et le mult du tour.',
    ex: `Le risque avec ${FARKLE_ODDS.map((p, i) => `${i + 1} dé${i ? 's' : ''} : ${p} %`).join(', ')}.`,
    details: ['L’ennemi joue aussitôt.', 'Une Grâce relance votre premier Farkle du tour.', 'Certaines malédictions vous coûtent alors des PV.'],
  },
  brulants: {
    cat: 'calc', icon: 'reroll', name: 'Dés brûlants', scope: S.turn,
    short: 'Vos six dés ont marqué : ils reviennent tous, et vous gardez vos gains.',
    ex: '1, 1, 1 puis 5, 5, 5 : vos six dés repartent.',
    details: ['Avec un dé scellé, les cinq autres suffisent.', 'Avec Dés froids, le tour s’encaisse à la place.'],
  },
  combinaison: {
    cat: 'calc', icon: 'dice', name: 'Combinaison', scope: null,
    short: 'Des dés qui marquent ensemble : brelan, carré, suite… Un as ou un 5 marque seul.',
    ex: 'Brelan de 4 : 400 points et +1 mult.',
    details: ['As et 5 seuls : des points, pas de mult.', 'Les Règles donnent toutes les valeurs.'],
  },
  suite: {
    cat: 'combo', icon: 'dice', name: 'Suites', scope: null,
    short: 'Cinq ou six valeurs qui se suivent.',
    ex: `1 à 5 : ${num(STRAIGHTS.low.points)} points. 2 à 6 : ${num(STRAIGHTS.high.points)}. 1 à 6 : ${num(STRAIGHTS.full.points)}.`,
    details: [`Petite et grande suite : +${num(STRAIGHTS.low.mult)} mult.`, `Suite royale : +${num(STRAIGHTS.full.mult)} mult.`],
  },
  niveau: {
    cat: 'calc', icon: 'book', name: 'Niveau de combinaison', scope: S.run,
    short: 'Chaque niveau fait rapporter plus à une combinaison.',
    ex: `Brelan, un niveau de plus : +${num(COMBOS.triple.perLevelPoints)} points et +${num(COMBOS.triple.perLevelMult)} mult.`,
    details: ['Une page de grimoire donne un niveau.'],
  },
  joker: {
    cat: 'calc', icon: 'star', name: 'Joker ★', scope: null,
    short: 'La face ★ prend la valeur qui vous rapporte le plus.',
    ex: '★ avec 5 et 5 : un brelan de 5.',
    details: [],
  },
  scelle: {
    cat: 'calc', icon: 'lock', name: 'Dé scellé', scope: S.turn,
    short: 'Il ne roule pas et ne marque pas : vous jouez sans lui.',
    ex: 'Un dé scellé : vous jouez à cinq.',
    details: ['Il vous reste toujours au moins un dé.', 'Dés brûlants : les autres dés suffisent.'],
  },

  /* --- ressources --- */
  pv: {
    cat: 'res', icon: 'heart', name: 'PV', scope: S.run,
    short: 'Vos points de vie. À 0, la descente s’arrête.',
    ex: 'Vous finissez un combat à 32 PV : le suivant commence à 32.',
    details: ['Fioles et sanctuaires en rendent.', 'Un gardien vaincu vous les rend tous.'],
  },
  garde: {
    cat: 'res', icon: 'guard', name: 'Garde', scope: 'Jusqu’à votre prochain tour',
    short: 'Elle absorbe les coups de l’ennemi avant vos PV.',
    ex: '5 de Garde contre 8 dégâts : −3 PV.',
    details: ['Elle absorbe aussi les épines.', 'Elle ne couvre pas les PV perdus sur un Farkle.'],
  },
  grace: {
    cat: 'res', icon: 'reroll', name: 'Grâce', scope: S.combat,
    short: 'Votre premier Farkle du tour est relancé tout seul.',
    ex: 'Vos deux derniers dés ne marquent pas : ils repartent.',
    details: ['Une seule par tour.', `Un parchemin de Tactique : +${TACTIQUE_GRACES} Grâce par combat.`],
  },
  fiole: {
    cat: 'res', icon: 'potion', name: 'Fiole', scope: S.run,
    short: `Rend ${pct(FIOLE_HEAL_RATIO)} de vos PV max, pendant votre tour ou entre deux salles.`,
    ex: `Avec 60 PV max : +${num(Math.ceil(60 * FIOLE_HEAL_RATIO))} PV.`,
    details: ['La boire ne termine pas votre tour.', 'Le Passeur les remplit toutes.'],
  },
  or: {
    cat: 'res', icon: 'coin', name: 'Or', scope: S.run,
    short: 'Il paie le marchand, la forge et le tripot.',
    ex: 'Chaque combat gagné en rapporte.',
    details: ['En garder rapporte des intérêts.'],
  },
  interets: {
    cat: 'res', icon: 'coin', name: 'Intérêts', scope: 'À chaque combat gagné',
    short: `+1 or par tranche de ${INTEREST_STEP} or en poche, jusqu’à +${INTEREST_MAX}.`,
    ex: `12 or en poche : +${Math.floor(12 / INTEREST_STEP)} or.`,
    details: ['L’or du combat compte aussi.', `L’Usurier va jusqu’à +${HERITAGES.usurier.mods.interestCap}.`],
  },
  cendres: {
    cat: 'res', icon: null, name: 'Cendres', scope: 'Perdues si vous tombez',
    short: 'Déposez-les chez le Passeur : elles paient les déblocages de la Chapelle.',
    ex: 'Déposées, elles sont à vous pour toujours.',
    details: ['Élites et gardiens en laissent le plus.', 'Le Passeur attend entre deux biomes.'],
  },

  /* --- effets d'état --- */
  poison: {
    cat: 'etat', icon: 'drop', name: 'Poison', scope: 'Une charge de moins par tour',
    short: `Au début de son tour, l’ennemi perd ${pct(POISON_PCT)} de ses PV max par charge.`,
    ex: `4 charges sur 2 000 PV : ${[4, 3, 2, 1].map((n) => `−${num(poisonPerCharge(2000) * n)}`).join(', puis ')} PV.`,
    details: ['Le bouclier ne l’arrête pas.', 'Il peut achever l’ennemi.', 'Les charges s’ajoutent.'],
  },
  bouclier: {
    cat: 'etat', icon: 'shield', name: 'Bouclier', scope: 'Jusqu’à son prochain tour',
    short: 'Il absorbe vos dégâts avant les PV de l’ennemi.',
    ex: 'Bouclier 200, vous frappez de 500 : −300 PV.',
    details: ['Le poison passe à travers.', 'La Rune de sel le détruit.'],
  },
  force: {
    cat: 'etat', icon: 'sword', name: 'Force', scope: S.combat,
    short: 'Chaque coup de l’ennemi fait 1 dégât de plus par point de force.',
    ex: 'Attaque 8 avec 3 de force : 11 dégâts.',
    details: ['Le trait givre et la Rune de givre la retirent.'],
  },
  epines: {
    cat: 'passif', icon: 'sword', name: 'Épines', scope: S.combat,
    short: 'Vous perdez des PV chaque fois que vous encaissez.',
    ex: 'Épines 3 : −3 PV à chaque fois.',
    details: ['Votre Garde absorbe d’abord.', 'Rien si votre coup l’achève.'],
  },
  regen: {
    cat: 'passif', icon: 'heal', name: 'Régénération', scope: S.combat,
    short: 'Il reprend des PV au début de chacun de ses tours.',
    ex: '3 % de 2 000 PV : +60 PV par tour.',
    details: ['Le poison agit juste avant.'],
  },
  cuirasse: {
    cat: 'passif', icon: 'guard', name: 'Cuirasse', scope: S.combat,
    short: 'Elle réduit chacun de vos coups.',
    ex: 'Cuirasse 20 % : 1 000 dégâts n’en font que 800.',
    details: ['Le poison l’ignore.'],
  },
  vampirisme: {
    cat: 'passif', icon: 'drop', name: 'Vampirisme', scope: S.combat,
    short: 'Il se soigne quand il vous fait perdre des PV.',
    ex: 'À 50 % : vous perdez 10 PV, il en reprend 5.',
    details: ['Ce que votre Garde absorbe ne le soigne pas.'],
  },
  envouteur: {
    cat: 'passif', icon: 'skull', name: 'Envoûteur', scope: S.combat,
    short: 'Il vous maudit à intervalle régulier, en plus de son action.',
    ex: 'Envoûteur 3 : une malédiction tous les 3 tours.',
    details: ['La malédiction est tirée au hasard.', 'Elle pèse sur votre tour suivant.'],
  },
  esquive: {
    cat: 'passif', icon: 'shatter', name: 'Esquive', scope: 'Votre premier coup seulement',
    short: 'Elle réduit votre premier coup du combat.',
    ex: 'À 50 % : 400 dégâts n’en font que 200.',
    details: ['Commencez par un petit coup.'],
  },

  /* --- déroulement --- */
  intention: {
    cat: 'flow', icon: 'sword', name: 'Intention', scope: 'Son prochain tour',
    short: 'Ce que l’ennemi fera juste après votre tour.',
    ex: 'Attaque 8 : 8 dégâts, moins votre Garde.',
    details: ['Sa fiche montre aussi les suivantes.'],
  },
  phase2: {
    cat: 'flow', icon: 'crown', name: 'Seconde phase', scope: 'Jusqu’à la fin du combat',
    short: 'Affaibli, un gardien change d’attaques et se renforce, une seule fois.',
    ex: 'Souvent à la moitié de ses PV.',
    details: ['Il peut gagner un bouclier ou un pouvoir.', 'Il peut vous maudire pour tout le combat.'],
  },
  affixe: {
    cat: 'flow', icon: 'crown', name: 'Affixe d’élite', scope: S.combat,
    short: 'Un pouvoir de plus, porté par une élite.',
    ex: `${AFFIXES.blinde.name} : ${AFFIXES.blinde.desc.replace(/\.$/, '')}.`,
    details: ['La carte le montre avant d’entrer.'],
  },
  malediction: {
    cat: 'flow', icon: 'skull', name: 'Malédiction', scope: 'Votre prochain tour',
    short: 'Une gêne que l’ennemi pose sur votre tour suivant.',
    ex: `${CURSES.brittle.name} : chaque Farkle vous coûte 6 PV.`,
    details: ['Celles du biome durent tout le combat.'],
  },
  'malediction-descente': {
    cat: 'flow', icon: 'skull', name: 'Malédiction de descente', scope: '2 à 4 combats gagnés',
    short: 'Le prix d’un coffre maudit : elle vous suit de combat en combat.',
    ex: 'Fioles fendues : pas de fiole pendant 2 combats.',
    details: ['Un sanctuaire les lève toutes.'],
  },
  'regle-biome': {
    cat: 'flow', icon: 'book', name: 'Règle du biome', scope: 'Tout le biome',
    short: 'Une règle propre à ce biome, valable dans tous ses combats.',
    ex: 'Égouts : chaque Farkle vous coûte 6 PV.',
    details: ['Les Catacombes n’en ont pas.', 'Touchez le nom du biome pour la relire.'],
  },

  /* --- objets --- */
  relique: {
    cat: 'objet', icon: 'crown', name: 'Relique', scope: S.run,
    short: 'Un objet qui agit tout seul, tant que vous le gardez.',
    ex: `${RELICS.crane_fele.name} : ${RELICS.crane_fele.desc}`,
    details: [`${START_RELIC_SLOTS} emplacements au départ.`, 'Elles agissent dans l’ordre de vos emplacements.'],
  },
  rune: {
    cat: 'objet', icon: 'book', name: 'Rune', scope: 'Une seule fois',
    short: 'Un sort : touchez-la pendant votre tour, elle agit puis disparaît.',
    ex: `${RUNES.rune_fer.name} : ${RUNES.rune_fer.desc}`,
    details: [`${START_RUNE_SLOTS} emplacements au départ.`, 'Certaines servent juste après un Farkle.'],
  },
  parchemin: {
    cat: 'objet', icon: 'book', name: 'Parchemin', scope: S.run,
    short: 'Un gain permanent, à choisir après une élite ou un gardien.',
    ex: `Brutalité : +${num(BRUTALITE_MULT)} mult au départ de chaque tour.`,
    details: [`Tactique : +${TACTIQUE_POINTS} points au départ, +${TACTIQUE_GRACES} Grâce par combat.`, `Survie : +${SURVIE_HP} PV max.`, 'Ils se cumulent.'],
  },
  grimoire: {
    cat: 'objet', icon: 'book', name: 'Page de grimoire', scope: S.run,
    short: 'Monte une combinaison d’un niveau : elle rapporte plus.',
    ex: `Brelan : +${num(COMBOS.triple.perLevelPoints)} points et +${num(COMBOS.triple.perLevelMult)} mult.`,
    details: [],
  },
  trait: {
    cat: 'objet', icon: 'star', name: 'Trait de dé', scope: S.run,
    short: 'Une marque gravée sur un dé : elle agit quand ce dé marque.',
    ex: `${TRAITS.ardent.name} : ${TRAITS.ardent.desc}`,
    details: ['La forge peut en graver un.', 'Un dé n’en porte qu’un à la fois.'],
  },
  forge: {
    cat: 'flow', icon: 'gear', name: 'La forge', scope: `${FORGE_USES} gravures par visite`,
    short: 'Changez une face d’un dé, ou gravez-y un trait. C’est pour toute la descente.',
    ex: 'Un 6 devient un 1 : un as de plus.',
    details: ['La seconde gravure coûte plus cher.'],
  },
  heritage: {
    cat: 'objet', icon: 'user', name: 'Héritage', scope: S.run,
    short: 'Votre départ : dés, reliques, runes, parfois une règle à vous.',
    ex: `${HERITAGES.parieur.name} : ${HERITAGES.parieur.desc.split('. ')[0]}.`,
    details: ['La Chapelle en ouvre d’autres.'],
  },
  cercle: {
    cat: 'flow', icon: 'skull', name: 'Cercle', scope: S.run,
    short: 'Un cran de difficulté : une contrainte de plus, et plus de cendres.',
    ex: `Chaque cercle : +${num(Math.round((CERCLES[1].mods.cendresMult - 1) * 100))} % de cendres.`,
    details: ['Leurs contraintes s’additionnent.', 'Gagner au plus haut ouvre le suivant.'],
  },
  passeur: {
    cat: 'flow', icon: 'bed', name: 'Le Passeur', scope: 'Entre deux biomes',
    short: 'Déposez-lui vos cendres, puis choisissez le biome suivant.',
    ex: 'Cendres déposées : à vous pour toujours.',
    details: ['Vos fioles sont remplies au passage.'],
  },
};

/** Ce qu'un trait a de particulier, en plus de sa phrase (moteur : applyTrait, rollAgain, resolveBank). */
const TRAIT_DETAILS = {
  ardent: [],
  vitrail: ['Brisé, il devient un Dé d’os.', 'Deux dés vitrail se cumulent : ×2,25.'],
  dore: ['L’or arrive tout de suite, même si le tour échoue.'],
  sanglant: ['Le soin arrive tout de suite, même si le tour échoue.'],
  pierre: ['La Garde tient jusqu’à votre prochain tour.'],
  echo: [],
  lunaire: ['Il doit faire partie des derniers dés mis de côté.'],
  givre: [],
  venin: ['Le poison reste, même si le tour échoue.'],
  ecorche: ['Il ne vous fait jamais descendre sous 1 PV.'],
};
/** Un exemple chiffré par trait. */
const TRAIT_EX = {
  ardent: 'Un as ardent : 150 points au lieu de 100.',
  vitrail: 'Mult 4 : il passe à 6.',
  dore: 'Trois fois dans le tour : +6 or.',
  sanglant: 'Trois fois dans le tour : +6 PV.',
  pierre: 'Trois fois dans le tour : +9 Garde.',
  echo: 'Dans un brelan : +2 mult au lieu de +1.',
  lunaire: 'Vos six dés marquent, dont lui : +3 mult.',
  givre: 'Force 3 : il lui en reste 1.',
  venin: `Une charge sur 2 000 PV : −${num(poisonPerCharge(2000))} PV.`,
  ecorche: 'Brelan de 4 : 600 points au lieu de 400, −3 PV.',
};

/** kind de passif d'ennemi → terme. */
export const PASSIVE_TERM = { thorns: 'epines', regen: 'regen', armored: 'cuirasse', vampiric: 'vampirisme', hexer: 'envouteur', evasive: 'esquive' };

const COMBO_POINTS = {
  one: '100', five: '50', triple: 'valeur × 100', quad: 'brelan × 2', quint: 'brelan × 4', sext: 'brelan × 8',
  threePairs: num(750), twoTriples: num(2500), lowStraight: num(500), highStraight: num(750), fullStraight: num(1500),
};
/** Points de base d'une combinaison, en clair (moteur : scoring.basePoints). */
export const comboPoints = (kind) => COMBO_POINTS[kind] ?? '';

const SETS = new Set(['triple', 'quad', 'quint', 'sext']);
const gain = (p, m) => [p ? `${num(p)} points` : '', m ? `+${num(m)} mult` : ''].filter(Boolean).join(' et ');
/** Ce que rapporte une combinaison à un niveau donné : « 400 points et +1 mult » (moteur : comboValue ; valeur 4 pour les identiques). */
export function comboGain(kind, level = 1) {
  const v = comboValue(kind, 4, { [kind]: level });
  return gain(v.points, v.mult);
}
const comboEx = (kind, level) => `${SETS.has(kind) ? `${COMBOS[kind].name}${kind === 'triple' || kind === 'quad' ? ' de 4' : ' (des 4)'} : ` : ''}${comboGain(kind, level)}`;

function contentTerms() {
  const out = {};
  for (const [id, t] of Object.entries(TRAITS)) {
    out[`trait-${id}`] = { cat: 'trait', icon: null, trait: id, name: t.name, scope: S.run, short: t.desc, ex: TRAIT_EX[id], details: TRAIT_DETAILS[id] ?? [] };
  }
  const AFFIX_EX = {
    blinde: '1 000 PV en deviennent 1 400.', vampire: 'Vous perdez 10 PV, il en reprend 5.', epineux: 'Trois encaissements : −9 PV.',
    enrage: 'Après trois de ses tours : +3 dégâts par coup.', maudit: 'La malédiction est tirée au hasard.',
  };
  const AFFIX_MORE = { epineux: base.epines.details, vampire: base.vampirisme.details };
  for (const [id, a] of Object.entries(AFFIXES)) {
    out[`affix-${id}`] = { cat: 'affixe', icon: 'crown', name: a.name, scope: S.combat, short: a.desc, ex: AFFIX_EX[id] ?? '', details: AFFIX_MORE[id] ?? [] };
  }
  const CURSE_EX = {
    noFives: 'Un 5 dans un brelan ou une suite compte encore.', sealedDie: 'Il revient au tour suivant.', brittle: 'La Garde ne l’absorbe pas.',
    halfMult: 'Mult 4 : il ne compte que pour 2.', noHotDice: 'Laissez un dé sur la table pour continuer.',
  };
  for (const [id, c] of Object.entries(CURSES)) {
    out[`curse-${id}`] = { cat: 'curse', icon: 'skull', name: c.name, scope: 'Votre prochain tour', short: c.desc, ex: CURSE_EX[id] ?? '', details: ['Venue du biome, d’un cercle ou d’un gardien : tout le combat.'] };
  }
  for (const [id, c] of Object.entries(RUN_CURSES)) {
    out[`runcurse-${id}`] = { cat: 'runcurse', icon: 'skull', name: c.name, scope: `${c.combats} combats gagnés`, short: runCurseText(c), ex: '', details: ['Un sanctuaire peut la lever avant.'] };
  }
  for (const [kind, c] of Object.entries(COMBOS)) {
    out[`combo-${kind}`] = {
      cat: 'combo', icon: 'dice', combo: kind, name: c.name, scope: null, short: c.desc, ex: `${comboEx(kind, 1)}.`,
      details: [`Chaque niveau : +${gain(c.perLevelPoints, c.perLevelMult)}.`, 'Une page de grimoire donne un niveau.'],
    };
  }
  out['scroll-brutalite'] = { cat: 'scroll', icon: 'book', name: 'Brutalité', scope: S.run, short: `+${num(BRUTALITE_MULT)} mult au départ de chaque tour.`, ex: `Vos tours commencent à mult ${num(1 + BRUTALITE_MULT)}.`, details: ['Plusieurs se cumulent.'] };
  out['scroll-tactique'] = { cat: 'scroll', icon: 'book', name: 'Tactique', scope: S.run, short: `+${TACTIQUE_POINTS} points au départ de chaque tour, +${TACTIQUE_GRACES} Grâce par combat.`, ex: `Vos tours commencent à ${TACTIQUE_POINTS} points.`, details: ['Un Farkle emporte aussi ces points.', 'Plusieurs se cumulent.'] };
  out['scroll-survie'] = { cat: 'scroll', icon: 'book', name: 'Survie', scope: S.run, short: `+${SURVIE_HP} PV max, et rend ${SURVIE_HP} PV.`, ex: `60 PV max en deviennent ${60 + SURVIE_HP}.`, details: ['Plusieurs se cumulent.'] };
  return out;
}

/** Texte d'une malédiction de descente sans sa durée (montrée en étiquette). */
export const runCurseText = (def) => def.desc.replace(/\s*Se lève après [^.]*\.\s*$/u, '').trim();

export const TERMS = { ...base, ...contentTerms() };

/** Id du terme d'un objet du contenu, ou null. */
export function termFor(kind, id) {
  const k =
    kind === 'passive' ? PASSIVE_TERM[id]
    : kind === 'trait' ? `trait-${id}`
    : kind === 'affix' ? `affix-${id}`
    : kind === 'curse' ? `curse-${id}`
    : kind === 'runcurse' ? `runcurse-${id}`
    : kind === 'combo' ? `combo-${id}`
    : kind === 'scroll' ? `scroll-${id}`
    : id;
  return k && TERMS[k] ? k : null;
}

/* ------------------------------------------------------------------ */
/* Mots-clés dans le texte                                             */
/* ------------------------------------------------------------------ */

// [motif, id] : motifs en minuscules, insensibles à la casse ; les accords sont écrits dans le motif.
// À la même position, le motif le plus long l'emporte (liste triée) ; un motif qui commence plus tôt l'emporte toujours.
const SP = '[\\s\\u00a0\\u202f]';
const D = `(?:d['’]|de${SP}|du${SP})`;
const RAW = [
  // runes et coffre maudit d'abord : « Rune de givre », « Rune d’écho » ne sont pas des traits
  [`runes?(?:${SP}${D}[\\p{L}]+)?`, 'rune'],
  [`coffres?${SP}maudits?`, 'malediction-descente'],
  [`malédictions?${SP}de${SP}(?:la${SP})?descente`, 'malediction-descente'],
  [`règles?${SP}du${SP}biome`, 'regle-biome'],
  // calcul
  [`×${SP}?\\d+(?:[,.]\\d+)?${SP}?mult`, 'xmult'],
  ['multiplicateurs?', 'xmult'],
  ['mult', 'mult'],
  ['points', 'points'], ['pts', 'points'],
  ['tours?', 'tour'],
  ['lancers?', 'lancer'],
  [`(?:mettez|mettre|met|mis|mise|mises)${SP}de${SP}côté`, 'garder'],
  ['encaiss(?:er|ez|e|é|és|ée|ées|ent|ements?)', 'encaisser'],
  ['relan(?:cer|cez|ces?|cé|cés|cée|cées)', 'relancer'],
  ['farkles?', 'farkle'],
  [`dés?${SP}brûlants?`, 'brulants'],
  ['combinaisons?', 'combinaison'],
  ['niveaux?', 'niveau'],
  ['jokers?', 'joker'], ['★', 'joker'],
  ['scell(?:é|ée|és|ées|er)', 'scelle'],
  // combinaisons
  [`as${SP}(?:isolés?|seuls?)`, 'combo-one'], ['as', 'combo-one'],
  [`(?:5|cinq)${SP}(?:isolés?|seuls?)`, 'combo-five'],
  ['brelans?', 'combo-triple'],
  ['carrés?', 'combo-quad'],
  [`cinq${SP}identiques`, 'combo-quint'],
  [`six${SP}identiques`, 'combo-sext'],
  [`petites?${SP}suites?`, 'combo-lowStraight'],
  [`grandes?${SP}suites?`, 'combo-highStraight'],
  [`suites?${SP}royales?`, 'combo-fullStraight'],
  ['suites?', 'suite'],
  [`trois${SP}paires`, 'combo-threePairs'],
  [`deux${SP}brelans`, 'combo-twoTriples'],
  // ressources
  ['pv', 'pv'],
  ['gardes?', 'garde'],
  ['grâces?', 'grace'],
  ['fioles?', 'fiole'],
  [`(?<=\\d${SP}?)or`, 'or'], [`d['’]or`, 'or'], [`or${SP}détenus?`, 'or'],
  ['intérêts?', 'interets'],
  ['cendres?', 'cendres'],
  // états
  [`(?:charges?${SP}de${SP})?poisons?`, 'poison'],
  ['empoisonn(?:é|ée|és|ées|er|e|ent)', 'poison'],
  ['boucliers?', 'bouclier'],
  [`(?:de${SP})?force`, 'force'],
  ['épines', 'epines'],
  ['régénér(?:ation|e|ent)', 'regen'],
  ['cuirasses?', 'cuirasse'],
  ['vampirisme', 'vampirisme'],
  ['envoûteurs?', 'envouteur'],
  ['esquives?', 'esquive'],
  // déroulement
  ['intentions?', 'intention'],
  [`(?:seconde|deuxième)${SP}phase`, 'phase2'], [`phase${SP}2`, 'phase2'],
  ['affixes?', 'affixe'],
  ['malédictions?', 'malediction'],
  // « il vous maudit » : le verbe, pas l'affixe Maudit
  [`vous${SP}maudi(?:t|re)`, 'malediction'],
  // malédictions nommées
  [`cinq${SP}maudits`, 'curse-noFives'],
  [`dé${SP}scellé`, 'curse-sealedDie'],
  [`os${SP}friables`, 'curse-brittle'],
  [`mult${SP}brisé`, 'curse-halfMult'],
  [`dés${SP}froids`, 'curse-noHotDice'],
  // affixes
  ['blindés?', 'affix-blinde'],
  ['vampires?', 'affix-vampire'],
  ['épineux', 'affix-epineux'],
  ['enragés?', 'affix-enrage'],
  ['maudits?', 'affix-maudit'],
  // objets
  ['reliques?', 'relique'],
  [`(?:parchemins?${SP}de${SP})?brutalité`, 'scroll-brutalite'],
  [`(?:parchemins?${SP}de${SP})?tactique`, 'scroll-tactique'],
  [`parchemins?${SP}de${SP}survie`, 'scroll-survie'],
  ['parchemins?', 'parchemin'],
  [`pages?${SP}de${SP}grimoire`, 'grimoire'],
  [`dés?${SP}à${SP}traits?`, 'trait'],
  ['traits?', 'trait'],
  ['héritages?', 'heritage'],
  ['cercles?', 'cercle'],
  ['passeur', 'passeur'],
  ['forges?', 'forge'],
  // traits nommés (adjectifs accordés)
  ['ardents?', 'trait-ardent'],
  ['vitra(?:il|ux)', 'trait-vitrail'],
  ['dorés?', 'trait-dore'],
  ['sanglants?', 'trait-sanglant'],
  [`dés?${SP}de${SP}pierre`, 'trait-pierre'], ['pierre', 'trait-pierre'],
  ['écho', 'trait-echo'],
  ['lunaires?', 'trait-lunaire'],
  ['givre', 'trait-givre'],
  ['venin', 'trait-venin'], ['venimeux', 'trait-venin'],
  ['écorchés?', 'trait-ecorche'],
];

const literalLength = (src) => src.replace(/\(\?<=[^)]*\)/g, '').replace(/\[[^\]]*\]|\\.|[()?:|+*]/g, 'x').length;
const PATTERNS = RAW.filter(([, id]) => TERMS[id]).map(([src, id], i) => ({ src, id, i, len: literalLength(src) }));
PATTERNS.sort((a, b) => b.len - a.len || a.i - b.i);
const KW_RE = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${PATTERNS.map((p, n) => `(?<k${n}>${p.src})`).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');

/** Motifs de chaque terme (pour les tests). */
export const KW_PATTERNS = PATTERNS.map(({ src, id }) => [src, id]);

/** Id du terme qui reconnaît ce mot, ou null (pour les tests et les écrans). */
export function kwOf(word) {
  KW_RE.lastIndex = 0;
  const m = KW_RE.exec(String(word));
  if (!m || m.index !== 0 || m[0].length !== String(word).length) return null;
  return matchId(m);
}

function matchId(m) {
  for (const [name, v] of Object.entries(m.groups ?? {})) if (v !== undefined) return PATTERNS[Number(name.slice(1))].id;
  return null;
}

/**
 * Texte → HTML : échappe tout, puis entoure les mots-clés connus (première occurrence de chaque terme).
 * opts = { skip: id | [ids], all: bool, inert: bool }.
 */
export function kwText(text, opts = {}) {
  const src = String(text ?? '');
  if (!src) return '';
  const skip = new Set([].concat(opts.skip ?? []));
  const seen = new Set();
  let out = '';
  let last = 0;
  KW_RE.lastIndex = 0;
  for (let m = KW_RE.exec(src); m; m = KW_RE.exec(src)) {
    const id = matchId(m);
    if (!id || skip.has(id) || (!opts.all && seen.has(id))) continue;
    seen.add(id);
    out += esc(src.slice(last, m.index));
    const word = esc(m[0]);
    out += opts.inert
      ? `<span class="oss-kw is-inert" data-k="${id}">${word}</span>`
      : `<button class="oss-kw" type="button" data-act="oss-kw" data-k="${id}" aria-label="${esc(`${m[0]} : ${TERMS[id].name}, voir la règle`)}">${word}</button>`;
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

/* ------------------------------------------------------------------ */
/* Portée                                                              */
/* ------------------------------------------------------------------ */

/**
 * Combien de temps ça vaut, en une étiquette : relique, trait ou rune (déf, instance ou id), ou id de terme.
 * Rune : quand s'en servir. null si on ne sait pas (un dé : c'est son trait qui agit).
 */
export function scopeOf(x) {
  if (!x) return null;
  if (typeof x === 'string') {
    if (TRAITS[x] || RELICS[x]) return S.run;
    if (RUNES[x]) return scopeOf(RUNES[x]);
    return TERMS[x]?.scope ?? null;
  }
  if ((x.defId && RELICS[x.defId]) || (x.id && RELICS[x.id] === x)) return S.run;
  if (x.id && TRAITS[x.id] === x) return S.run;
  if (x.id && RUNES[x.id] === x) {
    const after = (x.usableIn ?? []).includes('busted');
    const before = (x.usableIn ?? []).includes('selecting');
    return after && before ? 'Une fois, même après un Farkle' : after ? 'Une fois, après un Farkle' : 'Une fois, à votre tour';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Reliques                                                            */
/* ------------------------------------------------------------------ */

/** Description d'une relique sans la phrase de son compteur : la valeur se lit dans la ligne « Ici ». */
export const relicText = (def) => String(def?.desc ?? '').replace(/ [^.]*\{counter\}\.$/u, '');

/** Ce qu'il reste à savoir d'une relique, après sa phrase (3 lignes au plus). */
export function relicDetails(def) {
  if (!def) return [];
  const out = [];
  if (String(def.desc).includes('{counter}')) {
    out.push(typeof def.onCombatStart === 'function' ? 'Le compteur repart de zéro à chaque combat.' : 'Le compteur est gardé toute la descente.');
  }
  if (def.id === 'chapelet' || def.id === 'tison') out.push('Il compte à partir du moment où vous avez la relique.');
  if (def.id === 'ostensoir') out.push('Deux traits : ×1,1 mult. Trois : ×1,16.');
  if (def.id === 'fournaise') out.push('Deux fois dans le tour : ×2,25 mult.');
  if (def.id === 'suaire') out.push('Deux suites dans le tour : ×4 mult.');
  return out;
}

/** Ce dont dépend une relique variable, mis en mots ; le gain vient de son propre hook (jamais recalculé ici). */
const RELIC_NOW = {
  chapelet: { hook: 'onBank', why: ({ relic }) => count(relic.counter, 'Farkle subi', 'Farkles subis') },
  registre: { hook: 'onBank', why: () => 'quand vous encaissez' },
  tambour: { hook: 'onBank', combat: true, why: ({ relic }) => count(relic.counter, 'encaissement fait', 'encaissements faits') },
  tison: { hook: 'onBank', why: ({ relic }) => count(relic.counter, 'fois dés brûlants') },
  balance: { hook: 'onBank', why: ({ run }) => `${num(run.gold)} or en poche` },
  couronne_or: { hook: 'onBank', why: ({ run }) => `${num(run.gold)} or en poche` },
  saignee: { hook: 'onBank', why: ({ run }) => `${num(Math.max(0, run.maxHp - run.hp))} PV manquants` },
  glas: { hook: 'onBank', why: ({ run }) => `${num(run.hp)} PV sur ${num(run.maxHp)}` },
  soufflet: { hook: 'onBank', why: ({ run }) => count(run.dice.filter((d) => d.trait).length, 'dé à trait', 'dés à trait') },
  ostensoir: { hook: 'onBank', why: ({ run }) => count(new Set(run.dice.flatMap((d) => (d.trait ? [d.trait] : []))).size, 'trait différent', 'traits différents') },
  mortier: { hook: 'onCombatStart', why: ({ run }) => count(run.dice.filter((d) => d.trait === 'venin').length, 'dé venin', 'dés venin') },
  stigmate: { hook: 'onBank', why: ({ run }) => count((run.runCurses ?? []).length, 'malédiction de descente', 'malédictions de descente') },
  calice_noir: { hook: 'onBank', combat: true, why: ({ combat }) => count(combat.enemy.poison ?? 0, 'charge de poison', 'charges de poison') },
};
const count = (n, one, many = one) => `${num(n)} ${n > 1 ? many : one}`;

/** Ce que vaut une relique possédée maintenant : « 85 or en poche : +1 mult » (HTML), ou ''. Le compteur n'est pas touché. */
export function relicLive(inst, run) {
  const def = RELICS[inst?.defId];
  if (!def || !run) return '';
  if (def.id === 'fiole_venin') {
    const n = inst.counter ?? 0;
    const left = (4 - (n % 4)) % 4;
    return left === 0 ? `${b('+1 poison')} à votre prochain encaissement.` : `${b('+1 poison')} dans ${b(left + 1)} encaissements.`;
  }
  const now = RELIC_NOW[def.id];
  if (!now || (now.combat && !run.combat)) return '';
  const ctx = { run, combat: run.combat, relic: { ...inst } };
  let d = null;
  try {
    d = def[now.hook]?.(ctx) ?? null;
  } catch {
    return '';
  }
  const g = d ? [d.points && `+${num(d.points)} points`, d.mult && `+${num(d.mult)} mult`, d.xmult && d.xmult !== 1 && `×${num(d.xmult)} mult`, d.poison && `+${num(d.poison)} poison`].filter(Boolean).join(', ') : '';
  return `${esc(cap(now.why({ ...ctx, relic: inst })))} : ${g ? b(g) : 'rien pour l’instant'}.`;
}

/* ------------------------------------------------------------------ */
/* Ennemi : pouvoirs et intentions                                     */
/* ------------------------------------------------------------------ */

/**
 * Nom et effet chiffré d'un pouvoir d'ennemi. banks : encaissements déjà faits (esquive) ; turns : tours joués par
 * l'ennemi, pour dire quand tombe la prochaine malédiction d'un envoûteur.
 */
export function passiveText(p, banks = 0, turns) {
  const v = num(p.value);
  const name = TERMS[PASSIVE_TERM[p.kind]]?.name ?? p.kind;
  switch (p.kind) {
    case 'thorns': return { name, desc: `Vous perdez ${v} PV chaque fois que vous encaissez.` };
    case 'regen': return { name, desc: `Il reprend ${v} % de ses PV max au début de son tour.` };
    case 'armored': return { name, desc: `Il réduit chacun de vos coups de ${v} %.` };
    case 'vampiric': return { name, desc: `Il se soigne de ${v} % des PV qu’il vous prend.` };
    case 'evasive': return { name, desc: banks > 0 ? 'Déjà passée : vos coups portent en plein.' : `Votre premier coup du combat est réduit de ${v} %.` };
    case 'hexer': {
      const left = turns === undefined ? 0 : p.value - (turns % p.value);
      const next = p.value > 1 && left ? (left === 1 ? ' La prochaine : à son prochain tour.' : ` La prochaine : dans ${left} tours.`) : '';
      return { name, desc: `${p.value <= 1 ? 'Il vous maudit à chaque tour' : `Il vous maudit tous les ${v} tours`}, en plus de son action.${next}` };
    }
    default: return { name, desc: '' };
  }
}

/** Ce qui change à la seconde phase d'un gardien : le seuil (en PV si l'ennemi est là), puis ce qu'il gagne. e : ennemi de combat. */
export function phase2Text(def, e = null) {
  const p2 = def?.phase2;
  if (!p2) return '';
  const p = p2.passive;
  const gains = [
    p2.shield ? `bouclier ${num(p2.shield)}` : '',
    p ? `${TERMS[PASSIVE_TERM[p.kind]].name.toLowerCase()} ${num(p.value)}${p.kind === 'thorns' ? '' : ' %'}` : '',
    p2.curse && CURSES[p2.curse] ? `« ${CURSES[p2.curse].name} » sur vous` : '',
  ].filter(Boolean).join(', ');
  const when = e?.phase === 2 ? 'Elle a commencé' : e ? `Sous ${num(Math.floor(e.maxHp * p2.atHpPct))} PV` : `Sous ${pct(p2.atHpPct)} de ses PV`;
  return `${when} : nouvelles attaques${gains ? `, ${gains}` : ''}.`;
}

/** Nom court d'une intention, dans les mots du mode (l'ennemi a un Bouclier, la Garde est à vous). */
export function intentName(it) {
  switch (it?.kind) {
    case 'attack': return `Attaque ${num(it.value)}`;
    case 'multiAttack': return `${it.hits ?? 1} coups de ${num(it.value)}`;
    case 'guard': return `Bouclier ${num(it.value)}`;
    case 'heal': return `Soin ${num(it.value)}`;
    case 'enrage': return `Force +${num(it.value)}`;
    case 'curse': return `Malédiction${CURSES[it.curse] ? ` : ${CURSES[it.curse].name}` : ''}`;
    default: return 'Rien';
  }
}

/** Ce que l'intention vous fera, avec votre Garde du moment (moteur : hitPlayer, coup après coup). */
export function intentText(it, guard = 0) {
  const hit = (total) => {
    const lost = Math.max(0, total - guard);
    if (guard <= 0) return `Vous perdrez ${num(total)} PV : vous n’avez pas de Garde.`;
    return lost ? `Vous perdrez ${num(lost)} PV : votre Garde en absorbe ${num(guard)}.` : 'Votre Garde absorbe tout.';
  };
  switch (it?.kind) {
    case 'attack': return hit(it.value);
    case 'multiAttack': return hit((it.hits ?? 1) * it.value);
    case 'guard': return `Son bouclier absorbera vos ${num(it.value)} prochains dégâts.`;
    case 'heal': return `Il reprendra jusqu’à ${num(it.value)} PV.`;
    case 'enrage': return `Chacun de ses coups fera ${num(it.value)} dégâts de plus.`;
    case 'curse': return CURSES[it.curse]?.desc ?? 'Il vous maudit pour votre prochain tour.';
    default: return '';
  }
}

/**
 * Ce que le prochain tour de l'ennemi donnera vraiment (moteur : runEnemyTurn). Le poison passe avant son action : il
 * peut l'achever, ou lancer la seconde phase d'un gardien ; ses épines entament votre Garde avant son coup.
 */
export function intentOutlook(run, c) {
  const e = c.enemy;
  const loss = e.poison > 0 ? poisonPerCharge(e.maxHp) * e.poison : 0;
  if (loss >= e.hp) return 'Le poison l’achèvera avant qu’il agisse.';
  const at = e.phase === 2 ? null : ENEMIES[e.defId]?.phase2?.atHpPct;
  if (loss && at && e.hp - loss <= e.maxHp * at) return 'Le poison lancera d’abord sa seconde phase : il changera d’action.';
  const it = currentIntent(c, run);
  const hits = it.kind === 'attack' || it.kind === 'multiAttack';
  const worn = hits && c.playerGuard > 0 && e.passive?.kind === 'thorns' && e.passive.value > 0;
  return `${intentText(it, c.playerGuard)}${worn ? ' Encaisser entame cette Garde : ses épines passent avant.' : ''}`;
}

/** L'affixe de cet ennemi est déjà son pouvoir (Vampire, Épineux) : une seule ligne, pas deux. */
export const affixIsPassive = (affix, passive) => !!affix?.passive && affix.passive.kind === passive?.kind;

/* ------------------------------------------------------------------ */
/* Feuille : les pièces communes (terme, kit, combat)                  */
/* ------------------------------------------------------------------ */

let getState = () => null;
/** fn() → { run, meta } : la session (kit.js). */
export function bindState(fn) {
  if (typeof fn === 'function') getState = fn;
}

let getShown = null;
/**
 * fn(run) → la descente telle que l'écran de combat la montre. Le moteur a de l'avance pendant une séquence : sans elle,
 * une feuille ouverte à ce moment dirait la suite (poison déjà compté, Farkle pas encore annoncé).
 */
export function bindShown(fn) {
  getShown = typeof fn === 'function' ? fn : null;
}
/** La descente à lire dans une feuille : celle de l'écran en plein combat, sinon la descente elle-même. */
export function shownRun(run) {
  if (!getShown || !run?.combat || run.phase !== 'combat') return run;
  try {
    return getShown(run) ?? run;
  } catch {
    return run;
  }
}

const b = (x) => `<b class="num">${esc(x)}</b>`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Étiquette sous le titre : la durée (sablier), ou un état sans icône (opts.plain). */
export const tagHtml = (text, opts = {}) =>
  text ? `<p class="oss-tag${opts.plain ? ' is-plain' : ''}"><span class="oss-tag-in">${opts.plain ? '' : icon('hourglass')}${esc(text)}</span></p>` : '';

/** En-tête d'une feuille : dessin, nature, nom, étiquette. title en texte ; art en HTML. */
export const infoHead = ({ title, meta = '', art = '', tag = '', plain = false }) => `<div class="oss-info-head">
    ${art ? `<span class="oss-info-art" aria-hidden="true">${art}</span>` : ''}
    <div class="oss-info-titles">
      ${meta ? `<p class="oss-info-meta">${esc(meta)}</p>` : ''}
      <h2 class="sheet-title oss-info-title">${esc(title)}</h2>
      ${tagHtml(tag, { plain })}
    </div>
  </div>`;

/** La phrase de la feuille, en grand : ce que ça fait. */
export const lineHtml = (text, opts = {}) => (text ? `<p class="oss-line">${richText(text, opts)}</p>` : '');

/** Les vrais chiffres du moment (« Ici ») ou un exemple. html : de confiance, écrit ici. */
export const hereHtml = (html, label = 'Ici') =>
  html ? `<p class="oss-here${label === 'Exemple' ? ' is-ex' : ''}"><span class="oss-here-k">${esc(label)}</span><span class="oss-here-v">${html}</span></p>` : '';

/** « Détails » : trois lignes courtes au plus, repliées. */
export const moreHtml = (lines, opts = {}) => {
  const list = (lines ?? []).filter(Boolean).slice(0, 3);
  return list.length
    ? `<details class="oss-more"><summary>Détails</summary><ul>${list.map((l) => `<li>${richText(l, opts)}</li>`).join('')}</ul></details>`
    : '';
};

/** Un chiffre avec son signe et son « % » : « −120 », « 1 200 », « ×1,5 », « 40 % » ; pas ceux d'une balise ni d'une entité. */
const FIG = '(?<![\\p{L}\\d#&])[+−×-]?\\d+(?:[\u202f,]\\d+)*(?:[\u202f\u00a0 ]?%)?';
const boldFigures = (html) => html.replace(new RegExp(`<[^>]*>|${FIG}`, 'gu'), (m) => (m[0] === '<' ? m : `<b class="num">${m}</b>`));
/** Texte échappé, chiffres en gras. */
export const figures = (text) => boldFigures(esc(text));
/** Texte de règle : mots-clés touchables (kwText) et chiffres en gras. */
export const richText = (text, opts = {}) => boldFigures(kwText(text, opts));

// les marques de traits viennent du dessin du mode (./art.js) ; un dessin manquant donne une chaîne vide
const drawTrait = (id, size) => {
  try {
    return typeof ART.traitMark === 'function' ? ART.traitMark(id, { size }) ?? '' : '';
  } catch {
    return '';
  }
};

function termArt(t) {
  if (t.trait) return drawTrait(t.trait, 40);
  if (t.icon) return icon(t.icon);
  return '';
}

/**
 * Ce que vaut le terme maintenant, dans la descente en cours (HTML, chiffres du moteur), ou ''. L'exemple du terme
 * prend sa place quand il n'y a rien à dire.
 */
export function liveLine(id, run, meta = null) {
  if (!run) return '';
  const c = run.combat && !['won', 'lost', 'wagerLost'].includes(run.combat.phase) ? run.combat : null;
  const e = c && !c.wager ? c.enemy : null;
  const p = e?.passive ?? null;
  const passive = (kind) => (p?.kind === kind ? p.value : 0);
  switch (id) {
    case 'poison': {
      if (!(e?.poison > 0)) return '';
      const loss = poisonPerCharge(e.maxHp) * e.poison;
      const n = `${b(e.poison)} charge${e.poison > 1 ? 's' : ''}`;
      if (loss >= e.hp) return `${n} : il en meurt à son prochain tour.`;
      return `${n}, ${b(`−${num(loss)} PV`)} à son prochain tour, puis ${e.poison > 1 ? b(e.poison - 1) : 'plus rien'}.`;
    }
    case 'bouclier': return e?.shield > 0 ? `il absorbe vos ${b(num(e.shield))} prochains dégâts.` : '';
    case 'force': return e?.strength > 0 ? `${b(`+${num(e.strength)}`)} dégât${e.strength > 1 ? 's' : ''} à chacun de ses coups.` : '';
    case 'garde': return c?.playerGuard > 0 ? `elle absorbe les ${b(num(c.playerGuard))} prochains dégâts.` : '';
    case 'grace': return c ? (c.grace > 0 ? `il vous en reste ${b(num(c.grace))} pour ce combat.` : 'aucune pour ce combat.') : '';
    case 'tour': {
      const p0 = TACTIQUE_POINTS * (run.scrolls?.tactique ?? 0);
      const m0 = 1 + BRUTALITE_MULT * (run.scrolls?.brutalite ?? 0) + (run.mods?.baseMult ?? 0);
      return `vos tours partent de ${b(num(p0))} point${p0 > 1 ? 's' : ''} et mult ${b(num(m0))}.`;
    }
    case 'points': return c?.turn?.points > 0 ? `${b(num(c.turn.points))} points mis de côté ce tour.` : '';
    case 'mult': return c?.turn?.mult > 1 ? `mult ${b(num(c.turn.mult))} ce tour.` : '';
    case 'xmult': return c?.turn && c.turn.xmult !== 1 ? `${b(`×${num(c.turn.xmult)}`)} ce tour.` : '';
    case 'epines': return passive('thorns') ? `${b(`−${num(p.value)} PV`)} à chaque encaissement.` : '';
    case 'regen': return passive('regen') ? `${b(`+${num(Math.max(1, Math.round((e.maxHp * p.value) / 100)))} PV`)} à chacun de ses tours.` : '';
    case 'cuirasse': return passive('armored') ? `${b(`−${num(p.value)} %`)} : ${b(num(1000))} dégâts n’en font que ${b(num(Math.round(1000 * (1 - p.value / 100))))}.` : '';
    case 'vampirisme': return passive('vampiric') ? `vous perdez ${b('10 PV')}, il en reprend ${b(num(Math.round((10 * p.value) / 100)))}.` : '';
    case 'envouteur': {
      if (!passive('hexer')) return '';
      const left = p.value - ((e.turnsPlayed ?? 0) % p.value);
      return left === 1 ? 'prochaine malédiction à son prochain tour.' : `prochaine malédiction dans ${b(left)} tours.`;
    }
    case 'esquive':
      if (!passive('evasive')) return '';
      return (c.banks ?? 0) > 0 ? 'déjà passée, vos coups portent en plein.' : `${b(`−${num(p.value)} %`)} sur votre premier coup.`;
    case 'intention': return e ? `${b(intentName(currentIntent(c, run)))}. ${figures(intentOutlook(run, c))}` : '';
    case 'phase2': {
      const at = e ? ENEMIES[e.defId]?.phase2?.atHpPct : null;
      if (!at) return '';
      return e.phase === 2 ? 'elle a commencé.' : `elle commence à ${b(num(Math.floor(e.maxHp * at)))} PV.`;
    }
    case 'pv': return `${b(num(run.hp))} sur ${b(num(run.maxHp))}.`;
    case 'fiole': return run.fioles ? `${b(num(run.fioles.charges))} sur ${b(num(run.fioles.max))}, ${b(`+${num(fioleHeal(run))} PV`)} chacune.` : '';
    case 'or': return `${b(num(run.gold))} or en poche.`;
    case 'interets': {
      const top = run.mods?.interestCap ?? INTEREST_MAX;
      return `avec ${b(num(run.gold))} or : ${b(`+${num(Math.min(top, Math.floor(run.gold / INTEREST_STEP)))}`)}, jusqu’à ${b(`+${num(top)}`)}.`;
    }
    case 'cendres': return `${b(num(run.cendres))} sur vous${meta ? `, ${b(num(meta.cendresBank ?? 0))} à l’abri` : ''}.`;
    case 'cercle': return run.cercle > 0 ? `cercle ${b(run.cercle)}.` : 'sans cercle.';
    case 'relique': return `${b(run.relics.length)} sur ${b(run.relicSlots)} emplacements.`;
    case 'rune': return `${b(run.runes.length)} sur ${b(run.runeSlots)} emplacements.`;
    case 'regle-biome': {
      const r = BIOMES[run.map?.biome]?.rule;
      return r ? `${esc(r.name)}. ${figures(r.desc)}` : 'aucune règle particulière.';
    }
    default: break;
  }
  const t = TERMS[id];
  if (t?.combo) {
    const lv = run.comboLevels?.[t.combo] ?? 1;
    return `niveau ${b(lv)}, ${figures(comboEx(t.combo, lv))}.`;
  }
  if (t?.trait) {
    const n = run.dice.filter((d) => d.trait === t.trait).length;
    return n ? `${b(n)} de vos dés ${n > 1 ? 'le portent' : 'le porte'}. ${figures(t.ex)}` : '';
  }
  if (id.startsWith('scroll-')) {
    const n = run.scrolls?.[id.slice(7)] ?? 0;
    return n ? `${b(n)} parchemin${n > 1 ? 's' : ''} lu${n > 1 ? 's' : ''}.` : '';
  }
  if (id.startsWith('curse-') && c) {
    const k = id.slice(6);
    if (c.activeCurses.includes(k)) return isLasting(run, c, k) ? 'active pendant tout ce combat.' : 'active ce tour, puis elle s’en va.';
    if (c.pendingCurses.includes(k)) return 'elle commence à votre prochain tour.';
  }
  if (id.startsWith('runcurse-')) {
    const rc = (run.runCurses ?? []).find((x) => x.defId === id.slice(9) && x.combatsLeft > 0);
    return rc ? `encore ${b(rc.combatsLeft)} combat${rc.combatsLeft > 1 ? 's' : ''} à gagner.` : '';
  }
  return '';
}

/** Une malédiction active qui dure tout le combat : biome, cercle ou seconde phase (moteur : permanentCurses). */
export function isLasting(run, c, id) {
  return BIOMES[run.map?.biome]?.rule?.curse === id || run.mods?.permanentCurse === id || (c.enemy.phase === 2 && ENEMIES[c.enemy.defId]?.phase2?.curse === id);
}

/** HTML de la feuille d'un terme. ctx = { run, meta, back } ; back : propose « Retour ». */
export function termSheet(id, ctx = {}) {
  const t = TERMS[id];
  if (!t) return '';
  const s = getState();
  const run = ctx.run ?? shownRun(s?.run ?? null);
  const live = liveLine(id, run, ctx.meta ?? s?.meta ?? null);
  const c = run?.combat;
  const curse = id.startsWith('curse-') && c ? id.slice(6) : '';
  const tag = curse && isLasting(run, c, curse) ? S.combat : curse && c.activeCurses.includes(curse) ? S.turn : t.scope ?? '';
  return `<div class="oss-term" data-k="${esc(id)}">
    ${infoHead({ title: t.name, meta: CATS[t.cat] ?? '', art: termArt(t), tag })}
    ${lineHtml(t.short, { skip: id })}
    ${live ? hereHtml(cap(live)) : hereHtml(figures(t.ex ?? ''), 'Exemple')}
    ${moreHtml(t.details, { skip: id })}
    ${ctx.back ? '<div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="oss-kw-back">Retour</button></div>' : ''}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Pastilles d'état                                                    */
/* ------------------------------------------------------------------ */

function chip(id, n, word, tone, label) {
  const t = TERMS[id];
  if (!t) return '';
  const ico = t.trait ? drawTrait(t.trait, 16) : t.icon ? icon(t.icon) : '';
  return `<button class="oss-st is-${tone}" type="button" data-act="oss-kw" data-k="${esc(id)}" aria-label="${esc(label ?? `${word}${n != null ? ` ${n}` : ''} : ${t.short}`)}"><span class="oss-st-in">${ico}${n != null ? `<b class="num">${esc(n)}</b>` : ''}<span class="oss-st-w">${esc(word)}</span></span></button>`;
}

/**
 * Pastilles d'état. Ennemi de combat (run.combat.enemy) : poison, bouclier, force, passif, affixe, seconde phase.
 * Joueur { guard, grace, curses } : Garde, Grâce, malédictions actives. opts = { banks } (esquive déjà passée).
 */
export function statusChips(entity, opts = {}) {
  if (!entity) return '';
  const out = [];
  if ('defId' in entity || 'maxHp' in entity) {
    const e = entity;
    if (e.poison > 0) out.push(chip('poison', num(e.poison), 'poison', 'venin', `Poison ${e.poison} : perdra ${num(Math.min(e.hp, poisonPerCharge(e.maxHp) * e.poison))} PV au début de son tour`));
    if (e.shield > 0) out.push(chip('bouclier', num(e.shield), 'bouclier', 'givre'));
    if (e.strength > 0) out.push(chip('force', `+${num(e.strength)}`, 'force', 'sang'));
    const p = e.passive;
    if (p && PASSIVE_TERM[p.kind] && !(p.kind === 'evasive' && (opts.banks ?? 0) > 0)) {
      const id = PASSIVE_TERM[p.kind];
      const v = p.kind === 'thorns' ? num(p.value) : p.kind === 'hexer' ? null : `${num(p.value)} %`;
      out.push(chip(id, v, TERMS[id].name.toLowerCase(), 'sang'));
    }
    if (e.affix && TERMS[`affix-${e.affix}`]) out.push(chip(`affix-${e.affix}`, null, TERMS[`affix-${e.affix}`].name.toLowerCase(), 'or'));
    if (e.phase === 2) out.push(chip('phase2', null, 'seconde phase', 'sang'));
  } else {
    if (entity.guard > 0) out.push(chip('garde', num(entity.guard), 'Garde', 'givre'));
    if (entity.grace > 0) out.push(chip('grace', num(entity.grace), entity.grace > 1 ? 'Grâces' : 'Grâce', 'or'));
    for (const c of entity.curses ?? []) if (TERMS[`curse-${c}`]) out.push(chip(`curse-${c}`, null, TERMS[`curse-${c}`].name.toLowerCase(), 'sang'));
  }
  return out.length ? `<span class="oss-sts">${out.join('')}</span>` : '';
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/** Feuilles d'avant (pour « Retour ») : { html, cls, top, k }. */
const stack = [];

function snapshot() {
  const m = typeof document !== 'undefined' ? document.getElementById('sheet') : null;
  const box = m && !m.hidden ? m.querySelector(':scope > .sheet') : null;
  if (!box) return null;
  const copy = box.cloneNode(true);
  copy.querySelectorAll(':scope > .sheet-grab, :scope > .sheet-x').forEach((n) => n.remove());
  const cls = [...box.classList].filter((c) => c !== 'sheet').join(' ');
  return { html: copy.innerHTML, cls, top: box.scrollTop };
}

/** La feuille ouverte est gardée pour « Retour ». Faux s'il n'y en a pas. Une feuille sans « Retour » est un départ. */
export function keepSheet() {
  const snap = snapshot();
  if (!snap || !snap.html.includes('data-act="oss-kw-back"')) stack.length = 0;
  if (snap) stack.push(snap);
  return !!snap;
}

function openTerm(core, id, from) {
  const back = stack.length > 0;
  core.openModal(termSheet(id, { back }), 'oss-sheet oss-info-sheet oss-term-sheet');
  if (back && from) stack[stack.length - 1].k = from;
}

export const actions = {
  'oss-kw': (el, core) => {
    const id = el.dataset.k;
    if (!TERMS[id]) return;
    keepSheet();
    openTerm(core, id, el.dataset.k);
  },
  'oss-kw-back': (_el, core) => {
    const prev = stack.pop();
    if (!prev) return core.closeModal?.();
    core.openModal(prev.html, prev.cls);
    const box = document.getElementById('sheet')?.querySelector(':scope > .sheet');
    if (!box) return;
    box.scrollTop = prev.top;
    const k = prev.k ? box.querySelector(`[data-act="oss-kw"][data-k="${CSS.escape(prev.k)}"]`) : null;
    k?.focus({ preventScroll: true });
  },
};
