// L'Ossuaire : le lexique des règles (contrat V2-UX, rôle « regles »). Tout terme de règle visible par le joueur a
// ici un nom, une phrase courte, une explication et sa portée (quand et combien de temps il vaut). Les textes
// suivent le moteur (js/ossuaire/core/*, js/ossuaire/content/*) et docs/ossuaire/DESIGN.md : rien d'inventé.
//
//   TERMS                       { id: { name, short, long, scope?, icon?, cat } }
//   termFor(kind, id)           id du terme d'un objet du contenu : 'passive' (kind de passif), 'trait', 'affix',
//                               'curse', 'runcurse', 'combo', 'scroll' ; null s'il n'y en a pas
//   PASSIVE_TERM                kind de passif → id du terme
//   kwText(text, opts)          échappe le texte, puis entoure la première occurrence de chaque mot-clé d'un
//                               <button class="oss-kw" data-act="oss-kw" data-k="id">. opts = { skip: id|[ids],
//                               all: bool (toutes les occurrences), inert: bool (des <span> : à utiliser DANS un
//                               bouton, où un bouton imbriqué casserait le HTML) }
//   termSheet(id, ctx)          HTML de la feuille d'un terme ; ctx = { run, back: bool } (run : chiffres du moment)
//   statusChips(entity, opts)   pastilles d'état ; entity = un ennemi de combat (run.combat.enemy) ou le joueur
//                               { guard, grace, curses: [CurseId] } ; opts = { run, banks } ; chaque pastille ouvre
//                               son terme (data-act="oss-kw")
//   scopeOf(x)                  portée lisible d'une relique (déf ou instance), d'un dé (déf ou instance), d'un trait
//                               (id ou déf) ou d'une rune ; null si on ne sait pas
//   bindState(fn)               fn() → { run } : la session, pour les chiffres du moment (posé par kit.js)
//   actions                     'oss-kw' (ouvre la feuille du terme ; depuis une autre feuille, propose le retour),
//                               'oss-kw-back' (revient à la feuille d'avant)
//
// Ce module ne dépend ni de core.js ni du DOM au chargement : il se teste sous Node.
import { icon } from '../icons.js';
import * as ART from './art.js';
import { AFFIXES, COMBOS, CURSES, RELICS, RUNES, RUN_CURSES, TRAITS } from '../../ossuaire/content/index.js';
import { BRUTALITE_MULT, POISON_PCT, TACTIQUE_GRACES, TACTIQUE_POINTS } from '../../ossuaire/core/combat.js';
import {
  FIOLE_HEAL_RATIO, FORGE_USES, INTEREST_MAX, INTEREST_STEP, START_FIOLES, START_RELIC_SLOTS, START_RUNE_SLOTS, SURVIE_HP,
} from '../../ossuaire/core/run.js';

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

/* ------------------------------------------------------------------ */
/* Catégories                                                          */
/* ------------------------------------------------------------------ */

export const CATS = {
  calc: 'Le calcul',
  combo: 'Combinaison',
  res: 'Ressource',
  etat: 'Effet d’état',
  passif: 'Passif d’ennemi',
  flow: 'Déroulement',
  affixe: 'Affixe d’élite',
  curse: 'Malédiction',
  runcurse: 'Malédiction de descente',
  objet: 'Objet',
  trait: 'Trait de dé',
  scroll: 'Parchemin',
};

/* ------------------------------------------------------------------ */
/* Termes                                                              */
/* ------------------------------------------------------------------ */

const S = {
  combo: 'Une fois par combinaison mise de côté.',
  bank: 'À l’encaissement, pour ce tour.',
  turn: 'Ce tour seulement.',
  combat: 'Ce combat.',
  run: 'Toute la descente.',
};

const base = {
  /* --- le calcul --- */
  tour: {
    cat: 'calc', icon: 'hourglass', name: 'Tour', scope: 'Du premier lancer jusqu’à l’encaissement ou au Farkle.',
    short: 'Votre suite de lancers, du premier lancer jusqu’à l’encaissement ou au Farkle.',
    long: 'Un tour commence quand vous touchez « Lancer » : six dés roulent. Vous mettez de côté, vous relancez, puis vous encaissez ou vous faites Farkle. Ensuite l’ennemi joue, et un nouveau tour commence avec des points à 0 et un mult à 1.',
  },
  lancer: {
    cat: 'calc', icon: 'dice', name: 'Lancer', scope: null,
    short: 'Un jet des dés qui restent sur la table.',
    long: 'Le premier lancer du tour fait rouler vos six dés. Chaque relance fait rouler ceux qui ne sont pas mis de côté. Un lancer où rien ne marque est un Farkle.',
  },
  garder: {
    cat: 'calc', icon: 'check', name: 'Mettre de côté', scope: S.combo,
    short: 'Après chaque lancer, mettez de côté au moins un dé qui marque.',
    long: 'Touchez les dés qui forment une combinaison. Tous les dés mis de côté dans un même lancer doivent marquer. Chaque combinaison ajoute aussitôt ses points et son mult au tour, puis les traits des dés et les reliques qui s’y rapportent jouent.',
  },
  points: {
    cat: 'calc', icon: 'plus', name: 'Points du tour', scope: S.turn,
    short: 'Ce que rapportent vos combinaisons pendant le tour.',
    long: `Les points partent de 0 au début de chaque tour (plus ${TACTIQUE_POINTS} par parchemin de Tactique). Chaque combinaison mise de côté en ajoute, comme certains traits et reliques. À l’encaissement, les dégâts valent points × mult. Un Farkle efface les points du tour.`,
  },
  mult: {
    cat: 'calc', icon: 'star', name: 'Mult du tour', scope: S.turn,
    short: 'Le nombre par lequel vos points sont multipliés à l’encaissement.',
    long: `Le mult vaut 1 au début de chaque tour (plus ${num(BRUTALITE_MULT)} par parchemin de Brutalité). Brelans, carrés, suites, trois paires et deux brelans l’augmentent quand vous les mettez de côté ; certains traits et reliques aussi. Il ne vaut que pour le tour en cours : après l’encaissement ou un Farkle, il repart de 1. Ce qui dure toute la descente, ce sont les niveaux des combinaisons, les reliques, les traits et les parchemins.`,
  },
  xmult: {
    cat: 'calc', icon: 'star', name: 'Multiplicateur ×', scope: S.bank,
    short: 'Un « ×1,5 mult » multiplie le mult du tour au lieu de s’y ajouter.',
    long: 'Les « +N mult » s’additionnent pendant le tour. Les « ×N mult » s’appliquent par-dessus, à l’encaissement, et se multiplient entre eux : deux ×1,5 font ×2,25. Les dégâts valent points × mult × multiplicateurs. Comme le mult, ils ne valent que pour ce tour.',
  },
  encaisser: {
    cat: 'calc', icon: 'purse', name: 'Encaisser', scope: 'Met fin au tour.',
    short: 'Arrêter le tour et frapper : dégâts = points × mult.',
    long: 'Encaisser met de côté les dés choisis, fait jouer les reliques d’encaissement puis les multiplicateurs ×, et inflige les dégâts arrondis. Le bouclier de l’ennemi absorbe d’abord. Puis l’ennemi joue. Les points et le mult du tour repartent ensuite de zéro.',
  },
  relancer: {
    cat: 'calc', icon: 'reroll', name: 'Relancer', scope: S.turn,
    short: 'Mettre de côté les dés choisis et relancer les autres.',
    long: 'Vous gardez les points et le mult déjà gagnés ce tour, et vous tentez d’en ajouter. Le risque : si le nouveau lancer ne marque rien, c’est un Farkle et tout le tour est perdu.',
  },
  farkle: {
    cat: 'calc', icon: 'shatter', name: 'Farkle', scope: S.turn,
    short: 'Un lancer où rien ne marque : le tour est perdu.',
    long: 'Les points et le mult du tour sont perdus, vous n’infligez rien, et l’ennemi joue. Une Grâce peut relancer automatiquement le premier Farkle d’un tour. Certaines malédictions font perdre des PV à chaque Farkle.',
  },
  brulants: {
    cat: 'calc', icon: 'reroll', name: 'Dés brûlants', scope: S.turn,
    short: 'Vos six dés sont mis de côté : ils reviennent tous sur la table.',
    long: 'Le tour continue avec tous vos dés, et vous gardez les points et le mult déjà gagnés. Certaines reliques et le trait lunaire récompensent les dés brûlants. Sous la malédiction Dés froids, le tour s’encaisse à la place.',
  },
  combinaison: {
    cat: 'calc', icon: 'dice', name: 'Combinaison', scope: S.combo,
    short: 'Un groupe de dés qui marque : as, cinq, brelan, suite…',
    long: 'Chaque combinaison rapporte des points et parfois du mult. Les as et les 5 isolés ne donnent que des points ; brelans, carrés, suites, trois paires et deux brelans donnent aussi du mult. Le tableau des Règles donne les valeurs et vos niveaux actuels.',
  },
  suite: {
    cat: 'combo', icon: 'dice', name: 'Suites', scope: S.combo,
    short: 'Petite suite (1 à 5), grande suite (2 à 6), suite royale (1 à 6).',
    long: 'Petite suite : 500 points, +2 mult. Grande suite : 750 points, +2 mult. Suite royale : 1 500 points, +4 mult. Plusieurs reliques et règles de biome jouent sur les suites.',
  },
  niveau: {
    cat: 'calc', icon: 'book', name: 'Niveau de combinaison', scope: S.run,
    short: 'Chaque niveau au-delà du premier ajoute des points et du mult à cette combinaison.',
    long: 'Toutes les combinaisons commencent au niveau 1. Une page de grimoire monte une combinaison d’un niveau pour toute la descente. Le bonus compte à chaque fois que vous mettez cette combinaison de côté.',
  },
  joker: {
    cat: 'calc', icon: 'star', name: 'Joker ★', scope: S.run,
    short: 'Une face ★ vaut la valeur de 1 à 6 qui marque le mieux.',
    long: 'Certains dés portent une face Joker. Quand elle sort, le jeu choisit pour elle la valeur qui donne le meilleur score à votre sélection.',
  },
  scelle: {
    cat: 'calc', icon: 'lock', name: 'Dé scellé', scope: S.turn,
    short: 'Un dé scellé ne roule pas et ne compte pas ce tour : vous jouez à cinq.',
    long: 'La malédiction Dé scellé, certains gardiens et la malédiction de descente Main liée scellent des dés au début de votre tour. Il vous reste toujours au moins un dé. Pour les dés brûlants, il suffit de mettre de côté tous les dés non scellés.',
  },

  /* --- ressources --- */
  pv: {
    cat: 'res', icon: 'heart', name: 'PV', scope: S.run,
    short: 'Vos points de vie. À 0, la descente s’arrête.',
    long: 'Vos PV vous suivent d’un combat à l’autre : ils ne remontent pas seuls. Fioles, sanctuaires, reliques et victoires sur les gardiens les rendent.',
  },
  garde: {
    cat: 'res', icon: 'guard', name: 'Garde', scope: 'Jusqu’au début de votre prochain tour.',
    short: 'Absorbe les dégâts avant vos PV.',
    long: 'Traits, reliques et runes en donnent pendant votre tour. Elle encaisse les coups de l’ennemi et ses épines avant vos PV, puis retombe à 0 au début de votre tour suivant.',
  },
  grace: {
    cat: 'res', icon: 'reroll', name: 'Grâce', scope: 'Ce combat, au plus une par tour.',
    short: 'Relance automatique au premier Farkle d’un tour.',
    long: 'Chaque parchemin de Tactique donne une Grâce par combat. Au premier Farkle d’un tour, une Grâce est utilisée d’elle-même : les dés de la table sont relancés et le tour continue.',
  },
  fiole: {
    cat: 'res', icon: 'potion', name: 'Fiole', scope: S.run,
    short: `Une fiole soigne ${pct(FIOLE_HEAL_RATIO)} de vos PV max.`,
    long: `Vous partez avec ${START_FIOLES} charges. Buvez-en une quand vous voulez, en combat pendant votre tour ou sur la carte. Le Passeur remplit vos fioles entre deux biomes.`,
  },
  or: {
    cat: 'res', icon: 'coin', name: 'Or', scope: S.run,
    short: 'Se dépense chez le marchand, à la forge et au tripot.',
    long: 'Chaque combat gagné en rapporte, plus les intérêts sur ce que vous gardez.',
  },
  interets: {
    cat: 'res', icon: 'coin', name: 'Intérêts', scope: 'À chaque combat gagné.',
    short: `+1 or par tranche de ${INTEREST_STEP} or détenus, jusqu’à +${INTEREST_MAX}.`,
    long: `Après chaque combat gagné, l’or du combat s’ajoute, puis vous touchez 1 or par tranche de ${INTEREST_STEP} or que vous détenez, au plus ${INTEREST_MAX} (l’héritage de l’usurier monte ce plafond).`,
  },
  cendres: {
    cat: 'res', icon: null, name: 'Cendres', scope: 'Portées jusqu’au Passeur, puis gardées pour toujours.',
    short: 'Laissées par les élites et les gardiens ; elles achètent des déblocages à la Chapelle.',
    long: 'Vous les portez sur vous. Déposées chez le Passeur, entre deux biomes, elles sont à vous pour de bon. Si vous tombez avant, celles que vous portez sont perdues.',
  },

  /* --- effets d'état --- */
  poison: {
    cat: 'etat', icon: 'drop', name: 'Poison', scope: 'Ce combat. Une charge de moins à chaque tour ennemi.',
    short: `Au début de son tour, l’ennemi perd ${pct(POISON_PCT)} de ses PV max par charge de poison.`,
    long: `Le poison se compte en charges sur l’ennemi. Au début de chaque tour ennemi, il perd ${pct(POISON_PCT)} de ses PV max par charge (au moins 1 PV par charge), puis une charge s’en va. Exemple : 4 charges sur un ennemi de 200 PV lui ôtent ${num(poisonPerCharge(200) * 4)} PV, puis il en reste 3. Le poison peut l’achever. Le trait venin, des reliques et des runes en posent ; les charges s’ajoutent.`,
  },
  bouclier: {
    cat: 'etat', icon: 'shield', name: 'Bouclier', scope: 'Jusqu’au début du tour de l’ennemi.',
    short: 'Absorbe vos dégâts avant les PV de l’ennemi.',
    long: 'Un ennemi qui se protège gagne du bouclier. Vos encaissements le vident d’abord. Il tombe au début de son tour suivant (le bouclier d’une seconde phase tient jusqu’à son prochain tour). La rune de sel le détruit.',
  },
  force: {
    cat: 'etat', icon: 'sword', name: 'Force', scope: S.combat,
    short: 'Chaque point de force ajoute 1 dégât à chaque coup de l’ennemi.',
    long: 'Un ennemi gagne de la force quand il enrage, avec l’affixe Enragé ou sous certaines malédictions de descente. Elle dure tout le combat. Le trait givre et la rune de givre la lui retirent.',
  },
  epines: {
    cat: 'passif', icon: 'sword', name: 'Épines', scope: 'À chaque encaissement.',
    short: 'Chaque encaissement contre cet ennemi vous coûte des PV.',
    long: 'Tant qu’il reste debout après votre coup, chaque encaissement vous fait perdre le nombre de PV indiqué. Votre Garde absorbe d’abord. Peu d’encaissements, mais gros, limitent la casse.',
  },
  regen: {
    cat: 'passif', icon: 'heal', name: 'Régénération', scope: 'Au début de chaque tour ennemi.',
    short: 'L’ennemi récupère une part de ses PV max au début de son tour.',
    long: 'Juste après le poison, il regagne le pourcentage indiqué de ses PV max (au moins 1 PV). Frapper fort et vite vaut mieux que l’user lentement.',
  },
  cuirasse: {
    cat: 'passif', icon: 'guard', name: 'Cuirasse', scope: 'À chaque encaissement.',
    short: 'Réduit d’un pourcentage les dégâts de chacun de vos encaissements.',
    long: 'La réduction s’applique à l’encaissement, comme un multiplicateur × inférieur à 1. Le poison, lui, l’ignore.',
  },
  vampirisme: {
    cat: 'passif', icon: 'drop', name: 'Vampirisme', scope: 'À chaque coup qui vous touche.',
    short: 'L’ennemi récupère en PV une part des dégâts qu’il vous inflige.',
    long: 'Seuls les PV que vous perdez vraiment comptent : ce que votre Garde absorbe ne le nourrit pas.',
  },
  envouteur: {
    cat: 'passif', icon: 'skull', name: 'Envoûteur', scope: 'Tous les N tours ennemis.',
    short: 'Pose une malédiction en plus de son intention, à intervalle régulier.',
    long: 'La malédiction est tirée au hasard et vaut pendant votre tour suivant, comme celles qu’il annonce.',
  },
  esquive: {
    cat: 'passif', icon: 'shatter', name: 'Esquive', scope: 'Le premier encaissement du combat.',
    short: 'Réduit votre premier encaissement du combat.',
    long: 'Seul le premier encaissement est réduit. Un petit premier coup, puis les gros.',
  },

  /* --- déroulement --- */
  intention: {
    cat: 'flow', icon: 'sword', name: 'Intention', scope: 'Le prochain tour de l’ennemi.',
    short: 'Ce que l’ennemi fera à son prochain tour, annoncé à l’avance.',
    long: 'Attaque (dégâts, plus sa force), plusieurs coups, garde (il gagne du bouclier), malédiction, soin ou rage (il gagne de la force). Les intentions tournent en boucle : la feuille de l’ennemi montre toute la suite.',
  },
  phase2: {
    cat: 'flow', icon: 'crown', name: 'Seconde phase', scope: 'Jusqu’à la fin du combat.',
    short: 'Sous un seuil de PV, un gardien change de manière.',
    long: 'Une seule fois par combat : il annonce la bascule, prend une nouvelle suite d’intentions, et peut gagner un bouclier, un passif ou poser une malédiction qui dure jusqu’à la fin du combat.',
  },
  affixe: {
    cat: 'flow', icon: 'crown', name: 'Affixe d’élite', scope: S.combat,
    short: 'Un trait de plus sur une élite, visible sur la carte avant d’entrer.',
    long: 'Blindé, Vampire, Épineux, Enragé ou Maudit. L’affixe vaut tout le combat contre cette élite.',
  },
  malediction: {
    cat: 'flow', icon: 'skull', name: 'Malédiction', scope: 'Votre prochain tour.',
    short: 'Une gêne posée par l’ennemi, active pendant votre tour suivant.',
    long: 'Cinq maudits, Dé scellé, Os friables, Mult brisé ou Dés froids. Celles d’un ennemi ne valent qu’un tour. Celles d’une règle de biome, d’un cercle ou d’une seconde phase durent tout le combat.',
  },
  'malediction-descente': {
    cat: 'flow', icon: 'skull', name: 'Malédiction de descente', scope: 'Quelques combats gagnés.',
    short: 'Le prix d’un coffre maudit : elle vous suit de combat en combat.',
    long: 'Elle se lève après le nombre de combats gagnés indiqué. Un sanctuaire peut toutes les purifier.',
  },
  'regle-biome': {
    cat: 'flow', icon: 'book', name: 'Règle du biome', scope: 'Tout le biome.',
    short: 'Chaque biome, sauf les Catacombes, change un peu le score.',
    long: 'La règle vaut dans tous les combats du biome. Touchez le nom du biome en haut de l’écran pour la relire.',
  },

  /* --- objets --- */
  relique: {
    cat: 'objet', icon: 'crown', name: 'Relique', scope: S.run,
    short: 'Un objet gardé toute la descente qui modifie le calcul ou vous protège.',
    long: `Vous avez ${START_RELIC_SLOTS} emplacements. Les reliques jouent dans l’ordre des emplacements : quand une combinaison est mise de côté, à l’encaissement, aux dés brûlants, au Farkle, au début du tour ou du combat. Certaines ont un compteur qui grandit toute la descente.`,
  },
  rune: {
    cat: 'objet', icon: 'book', name: 'Rune', scope: 'Une fois, en combat.',
    short: 'Un sort à usage unique, à lancer pendant votre tour.',
    long: `Vous avez ${START_RUNE_SLOTS} emplacements. Une rune se lance pendant votre tour, certaines juste après un Farkle, puis elle disparaît.`,
  },
  parchemin: {
    cat: 'objet', icon: 'book', name: 'Parchemin', scope: S.run,
    short: 'Un gain permanent, à choisir après chaque élite.',
    long: `Brutalité : +${num(BRUTALITE_MULT)} mult de départ à chaque tour. Tactique : +${TACTIQUE_POINTS} points de départ à chaque tour et +${TACTIQUE_GRACES} Grâce par combat. Survie : +${SURVIE_HP} PV max et ${SURVIE_HP} PV soignés. Ils durent toute la descente et se cumulent.`,
  },
  grimoire: {
    cat: 'objet', icon: 'book', name: 'Page de grimoire', scope: S.run,
    short: 'Monte une combinaison d’un niveau.',
    long: 'Le niveau gagné vaut pour toute la descente : chaque fois que vous mettrez cette combinaison de côté, elle rapportera plus de points et souvent plus de mult.',
  },
  trait: {
    cat: 'objet', icon: 'star', name: 'Trait de dé', scope: S.run,
    short: 'Une marque gravée sur un dé, qui agit quand ce dé marque.',
    long: 'Dix traits existent : ardent, vitrail, doré, sanglant, pierre, écho, lunaire, givre, venin et écorché. Certains dés en portent un ; la forge peut en incruster. Un trait reste gravé toute la descente.',
  },
  forge: {
    cat: 'flow', icon: 'gear', name: 'La forge', scope: 'Le dé garde sa gravure toute la descente.',
    short: 'Regrave une face d’un dé, ou y incruste un trait.',
    long: `${FORGE_USES} gravures au plus par visite : une face regravée ou un trait incrusté compte pour une. La seconde coûte plus cher que la première. La prochaine forge de la carte vous en rend ${FORGE_USES}.`,
  },
  heritage: {
    cat: 'objet', icon: 'user', name: 'Héritage', scope: S.run,
    short: 'Votre point de départ : dés, reliques, runes, et parfois une règle à vous.',
    long: 'Choisi avant la descente. La Chapelle en ouvre de nouveaux contre des cendres.',
  },
  cercle: {
    cat: 'flow', icon: 'skull', name: 'Cercle', scope: S.run,
    short: 'Un palier de difficulté : chaque cercle ajoute une contrainte, et plus de cendres.',
    long: 'Les cercles se cumulent. Gagner une descente à un cercle ouvre le suivant.',
  },
  passeur: {
    cat: 'flow', icon: 'bed', name: 'Le Passeur', scope: null,
    short: 'Entre deux biomes : il garde vos cendres, remplit vos fioles et vous fait choisir la suite.',
    long: 'Déposer vos cendres chez lui les met à l’abri pour toujours. Il remplit aussi vos fioles avant le biome suivant.',
  },
};

/** Portée et note de chaque trait (moteur : applyTrait, rollAgain, resolveBank). */
const TRAIT_SCOPE = {
  ardent: S.combo,
  vitrail: 'À l’encaissement, s’il a marqué ce tour.',
  dore: S.combo,
  sanglant: S.combo,
  pierre: 'Une fois par combinaison ; la Garde tient jusqu’à votre prochain tour.',
  echo: S.combo,
  lunaire: 'Quand sa mise de côté déclenche des dés brûlants, pour ce tour.',
  givre: S.combo,
  venin: 'Une fois par tour.',
  ecorche: S.combo,
};
const TRAIT_LONG = {
  ardent: 'Les 50 points s’ajoutent au tour chaque fois que ce dé fait partie d’une combinaison mise de côté.',
  vitrail: 'À l’encaissement, chaque dé vitrail qui a marqué ce tour multiplie le mult par 1,5. À la fin d’un combat où il a marqué, il a 1 chance sur 6 de se briser : il devient un Dé d’os.',
  dore: 'L’or arrive tout de suite et reste à vous.',
  sanglant: 'Le soin arrive tout de suite, sans dépasser vos PV max.',
  pierre: 'La Garde absorbe les prochains coups de l’ennemi, puis retombe à 0 au début de votre tour suivant.',
  echo: 'Le +1 mult s’ajoute au mult du tour, une fois par combinaison qui le contient.',
  lunaire: 'Mettez de côté les derniers dés de la table, dont ce dé, pour déclencher les dés brûlants : +3 mult pour ce tour.',
  givre: 'Si l’ennemi a de la force, il en perd 2. Sinon, vous gagnez 2 Garde.',
  venin: 'Le poison reste sur l’ennemi et le ronge au début de chacun de ses tours. Ce dé n’en pose qu’une fois par tour.',
  ecorche: 'Les points de la combinaison sont multipliés par 1,5 (et encore par 1,5 par dé écorché de plus). Vous perdez 3 PV à chaque fois, sans jamais descendre sous 1 PV.',
};

/** kind de passif d'ennemi → terme. */
export const PASSIVE_TERM = { thorns: 'epines', regen: 'regen', armored: 'cuirasse', vampiric: 'vampirisme', hexer: 'envouteur', evasive: 'esquive' };

const COMBO_POINTS = {
  one: '100', five: '50', triple: 'face × 100 (brelan d’as : 1 000)', quad: 'brelan × 2', quint: 'brelan × 4', sext: 'brelan × 8',
  threePairs: '750', twoTriples: '2 500', lowStraight: '500', highStraight: '750', fullStraight: '1 500',
};
/** Points de base d'une combinaison, en clair (moteur : scoring.basePoints). */
export const comboPoints = (kind) => COMBO_POINTS[kind] ?? '';

function contentTerms() {
  const out = {};
  for (const [id, t] of Object.entries(TRAITS)) {
    out[`trait-${id}`] = {
      cat: 'trait', icon: null, trait: id, name: `Trait ${t.name.toLowerCase()}`, scope: TRAIT_SCOPE[id] ?? S.combo,
      short: t.desc, long: TRAIT_LONG[id] ?? '',
    };
  }
  for (const [id, a] of Object.entries(AFFIXES)) {
    const extra = a.passive ? ` Il compte comme le passif ${base[PASSIVE_TERM[a.passive.kind]]?.name ?? ''}.` : '';
    out[`affix-${id}`] = { cat: 'affixe', icon: 'crown', name: a.name, scope: S.combat, short: a.desc, long: `Un affixe d’élite, tiré sur la carte : vous le voyez avant d’entrer.${extra}` };
  }
  for (const [id, c] of Object.entries(CURSES)) {
    out[`curse-${id}`] = {
      cat: 'curse', icon: 'skull', name: c.name, scope: 'Votre prochain tour (tout le combat si elle vient du biome, d’un cercle ou d’une seconde phase).',
      short: c.desc, long: 'Posée par l’ennemi, elle vaut pendant votre tour suivant. L’intention de l’ennemi l’annonce à l’avance.',
    };
  }
  for (const [id, c] of Object.entries(RUN_CURSES)) {
    const desc = c.desc.replace(/\s*Se lève après [^.]*\.\s*$/u, '').trim();
    out[`runcurse-${id}`] = {
      cat: 'runcurse', icon: 'skull', name: c.name, scope: `Jusqu’à ${c.combats} combats gagnés.`,
      short: desc, long: `Le prix d’un coffre maudit. Elle se lève après ${c.combats} combats gagnés ; un sanctuaire peut la purifier avant.`,
    };
  }
  for (const [kind, c] of Object.entries(COMBOS)) {
    const lv = [c.perLevelPoints ? `+${num(c.perLevelPoints)} points` : '', c.perLevelMult ? `+${num(c.perLevelMult)} mult` : ''].filter(Boolean).join(' et ');
    out[`combo-${kind}`] = {
      cat: 'combo', icon: 'dice', combo: kind, name: c.name, scope: S.combo,
      short: c.desc,
      long: `${comboPoints(kind)} points, ${c.baseMult ? `+${num(c.baseMult)} mult` : 'pas de mult'}. Chaque niveau au-delà du premier ajoute ${lv}.`,
    };
  }
  out['scroll-brutalite'] = { cat: 'scroll', icon: 'book', name: 'Brutalité', scope: S.run, short: `+${num(BRUTALITE_MULT)} mult de départ à chaque tour.`, long: `Chaque parchemin de Brutalité fait commencer vos tours avec ${num(BRUTALITE_MULT)} mult de plus. Il agit à chaque tour, toute la descente.` };
  out['scroll-tactique'] = { cat: 'scroll', icon: 'book', name: 'Tactique', scope: S.run, short: `+${TACTIQUE_POINTS} points de départ à chaque tour, +${TACTIQUE_GRACES} Grâce par combat.`, long: `Chaque parchemin de Tactique fait commencer vos tours avec ${TACTIQUE_POINTS} points de plus, et vous donne une Grâce de plus au début de chaque combat. Un Farkle emporte ces points comme les autres.` };
  out['scroll-survie'] = { cat: 'scroll', icon: 'book', name: 'Survie', scope: S.run, short: `+${SURVIE_HP} PV max et soigne ${SURVIE_HP} PV.`, long: 'Les PV max gagnés durent toute la descente.' };
  return out;
}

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
  [`as${SP}isolés?`, 'combo-one'], ['as', 'combo-one'],
  [`(?:5|cinq)${SP}isolés?`, 'combo-five'],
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

const HOOK_WHEN = {
  onCombo: 'quand une combinaison est mise de côté',
  onBank: 'à l’encaissement',
  onHotDice: 'à chaque dés brûlants',
  onTurnStart: 'au début de chaque tour',
  onCombatStart: 'au début de chaque combat',
  onCombatWon: 'à chaque combat gagné',
  onBust: 'à chaque Farkle',
};
const HOOK_ORDER = ['onCombatStart', 'onTurnStart', 'onCombo', 'onHotDice', 'onBust', 'onBank', 'onCombatWon'];
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function relicScope(def) {
  const hooks = HOOK_ORDER.filter((h) => typeof def[h] === 'function');
  if (!hooks.length) return null;
  const counter = String(def.desc ?? '').includes('{counter}');
  // un compteur remis à zéro au début du combat ne dure que le combat (Tambour de peau)
  const resets = counter && hooks.includes('onCombatStart') && hooks.includes('onBank') && !/poison/i.test(def.desc);
  // les effets « visibles » : ce que le joueur voit jouer (le compteur se nourrit ailleurs)
  const visible = counter && hooks.includes('onBank') ? ['onBank'] : hooks.filter((h) => !(resets && h === 'onCombatStart'));
  const when = cap(visible.map((h) => HOOK_WHEN[h]).join(', puis '));
  const desc = String(def.desc ?? '');
  // l'effet se lit au début de la description : « +2 mult… », « ×1,5 mult… », « Gagne +10 points… »
  const scoring = /^(?:gagne\s+)?[+×]\s?[\d,]+\s(?:mult|points)/iu.test(desc);
  let lasts = '';
  if (counter) lasts = resets ? 'Le compteur repart de zéro à chaque combat.' : 'Le compteur est gardé toute la descente.';
  else if (scoring) lasts = 'Pour ce tour seulement.';
  else if (/Garde/u.test(desc)) lasts = 'La Garde tient jusqu’à votre prochain tour.';
  else if (/poison/u.test(desc)) lasts = 'Le poison reste sur l’ennemi.';
  return `${when}.${lasts ? ` ${lasts}` : ''}`;
}

/**
 * Portée lisible d'une relique, d'un dé, d'un trait ou d'une rune (déf, instance ou id). null si inconnue.
 * Relique : déduite de ses hooks ; trait : du moteur ; dé : de son trait ; rune : une fois, en combat.
 */
export function scopeOf(x) {
  if (!x) return null;
  if (typeof x === 'string') {
    if (TRAITS[x]) return TRAIT_SCOPE[x] ?? S.combo;
    if (RELICS[x]) return relicScope(RELICS[x]);
    if (RUNES[x]) return scopeOf(RUNES[x]);
    return TERMS[x]?.scope ?? null;
  }
  if (x.defId && RELICS[x.defId]) return relicScope(RELICS[x.defId]);
  if (x.id && RELICS[x.id] === x) return relicScope(x);
  if (x.id && RUNES[x.id] === x) {
    const after = (x.usableIn ?? []).includes('busted');
    const only = after && !(x.usableIn ?? []).includes('selecting');
    return only ? 'Une fois, juste après un Farkle.' : after ? 'Une fois, pendant votre tour ou juste après un Farkle.' : 'Une fois, pendant votre tour.';
  }
  if (x.id && TRAITS[x.id] === x) return TRAIT_SCOPE[x.id] ?? S.combo;
  // dé : instance (trait gravé) ou déf
  if ('faces' in x || 'trait' in x) {
    const t = x.trait ?? null;
    return t && TRAITS[t] ? TRAIT_SCOPE[t] ?? S.combo : 'Dans votre sac toute la descente.';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Feuille d'un terme                                                  */
/* ------------------------------------------------------------------ */

let getState = () => null;
/** fn() → { run } : la session (kit.js). */
export function bindState(fn) {
  if (typeof fn === 'function') getState = fn;
}

/** Ligne de portée, commune aux feuilles du kit. `self` : terme de la feuille, jamais lié à lui-même. */
export function scopeLine(scope, self) {
  return scope ? `<p class="oss-scope"><span class="oss-scope-k">Portée</span><span class="oss-scope-v">${kwText(scope, { skip: ['tour', 'combinaison', 'encaisser', ...[].concat(self ?? [])] })}</span></p>` : '';
}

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

/** Ce que vaut le terme maintenant, dans la descente en cours (une phrase), ou ''. */
function liveLine(id, run) {
  if (!run) return '';
  const c = run.combat;
  const e = c?.enemy;
  switch (id) {
    case 'poison':
      return e?.poison > 0 ? `Sur l’ennemi : ${e.poison} charge${e.poison > 1 ? 's' : ''}. À son prochain tour, il perdra ${num(Math.min(e.hp, poisonPerCharge(e.maxHp) * e.poison))} PV.` : '';
    case 'bouclier':
      return e?.shield > 0 ? `Bouclier de l’ennemi : ${num(e.shield)}.` : '';
    case 'force':
      return e?.strength > 0 ? `Force de l’ennemi : ${num(e.strength)}.` : '';
    case 'garde':
      return c?.playerGuard > 0 ? `Votre Garde : ${num(c.playerGuard)}.` : '';
    case 'grace':
      return c ? `Grâces restantes ce combat : ${num(c.grace ?? 0)}.` : '';
    case 'points':
    case 'mult':
    case 'xmult':
      return c?.turn ? `Ce tour : ${num(c.turn.points)} points × ${num(c.turn.mult)} mult${c.turn.xmult !== 1 ? ` × ${num(c.turn.xmult)}` : ''}.` : '';
    case 'fiole':
      return run.fioles ? `Vos fioles : ${run.fioles.charges} sur ${run.fioles.max}.` : '';
    default: {
      const kind = TERMS[id]?.combo;
      if (kind) {
        const lv = run.comboLevels?.[kind] ?? 1;
        return `Votre niveau : ${lv}.`;
      }
      return '';
    }
  }
}

/** HTML de la feuille d'un terme. ctx = { run, back } ; back : propose « Retour ». */
export function termSheet(id, ctx = {}) {
  const t = TERMS[id];
  if (!t) return '';
  const run = ctx.run ?? getState()?.run ?? null;
  const art = termArt(t);
  const live = liveLine(id, run);
  return `<div class="oss-term" data-k="${esc(id)}">
    <div class="oss-info-head">
      ${art ? `<span class="oss-info-art oss-term-art" aria-hidden="true">${art}</span>` : ''}
      <div class="oss-info-titles">
        <p class="oss-info-meta">${esc(CATS[t.cat] ?? 'Règle')}</p>
        <h2 class="sheet-title oss-info-title">${esc(t.name)}</h2>
      </div>
    </div>
    <p class="oss-term-short">${kwText(t.short, { skip: id })}</p>
    ${t.long ? `<p class="oss-info-text">${kwText(t.long, { skip: id })}</p>` : ''}
    ${live ? `<p class="oss-term-live">${esc(live)}</p>` : ''}
    ${scopeLine(t.scope, id)}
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

function openTerm(core, id, from) {
  const back = stack.length > 0;
  core.openModal(termSheet(id, { back }), 'oss-sheet oss-info-sheet oss-term-sheet');
  if (back && from) stack[stack.length - 1].k = from;
}

export const actions = {
  'oss-kw': (el, core) => {
    const id = el.dataset.k;
    if (!TERMS[id]) return;
    const snap = snapshot();
    if (!snap) stack.length = 0;
    else {
      if (!snap.cls.split(' ').includes('oss-term-sheet')) stack.length = 0;
      stack.push(snap);
    }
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
