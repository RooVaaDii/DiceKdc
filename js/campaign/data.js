// Campagne legacy « La Compagnie des Dés » : données (module pur). Le moteur est dans ./engine.js.
//
// Les héros jouent au Farkle (dés de l'app ou vrais dés) contre des ennemis qui ont des PV et frappent.
// Chaque point encaissé blesse l'ennemi ; on peut en convertir une part en boucliers. L'ennemi annonce son
// prochain coup (intention) et le porte à la fin de la manche.

/* ------------------------------------------------------------------ */
/* Classes et talents                                                  */
/* ------------------------------------------------------------------ */

/**
 * Classes de héros. hearts : cœurs au niveau 1. slots : dés pipés au niveau 1. Chaque talent a un effet simple
 * lu par le moteur (fx). Les talents sont proposés deux par deux à chaque niveau gagné.
 */
export const CLASSES = {
  chevalier: {
    name: 'Chevalier',
    hearts: 7,
    slots: 1,
    motto: 'Le rempart de la compagnie',
    passive: 'Ses boucliers coûtent 200 points au lieu de 300.',
    fx: { shieldCost: 200 },
    talents: ['rempart', 'riposte', 'vigueur', 'serment', 'colosse'],
  },
  pretre: {
    name: 'Prêtre',
    hearts: 6,
    slots: 1,
    motto: 'Il soigne et relève',
    passive: 'Chaque bouclier qu’il donne soigne aussi 1 ♥. Relever un allié lui coûte 300.',
    fx: { shieldHeals: true, reviveCost: 300 },
    talents: ['benediction', 'priere', 'lumiere', 'vigueur', 'miracle'],
  },
  voleur: {
    name: 'Voleur',
    hearts: 6,
    slots: 1,
    motto: 'Frappe fort quand ça compte',
    passive: '+25 % de dégâts sur un encaissement de 1 000 ou plus.',
    fx: { bigHit: 0.25 },
    talents: ['esquive', 'larcin', 'assassin', 'vigueur', 'poison'],
  },
  mage: {
    name: 'Mage',
    hearts: 5,
    slots: 2,
    motto: 'Un dé pipé de plus, des sorts',
    passive: 'Commence avec 2 dés pipés. Ignore 50 d’armure.',
    fx: { pierce: 50 },
    talents: ['arcane', 'mana', 'brulure', 'savoir', 'vigueur'],
  },
  barde: {
    name: 'Barde',
    hearts: 6,
    slots: 1,
    motto: 'Ses chansons portent l’équipe',
    passive: 'Quand il encaisse, l’allié suivant gagne +100 sur son prochain encaissement.',
    fx: { inspire: 100 },
    talents: ['ballade', 'refrain', 'vigueur', 'esquive', 'savoir'],
    seal: 'barde', // classe débloquée par un sceau
  },
};

export const CLASS_IDS = Object.keys(CLASSES);

export const TALENTS = {
  vigueur: { name: 'Vigueur', desc: '+1 ♥ maximum (et soigné).' , fx: { hearts: 1 } },
  rempart: { name: 'Rempart', desc: 'Commence chaque combat avec 1 bouclier.', fx: { startShield: 1 } },
  riposte: { name: 'Riposte', desc: 'Quand il perd un cœur, l’ennemi perd 150 PV.', fx: { riposte: 150 } },
  serment: { name: 'Serment', desc: 'Ses boucliers peuvent aller jusqu’à 4 (au lieu de 3).', fx: { maxShield: 4 } },
  colosse: { name: 'Colosse', desc: '+2 ♥ maximum.', fx: { hearts: 2 } },
  benediction: { name: 'Bénédiction', desc: 'Début de combat : +1 ♥ à toute l’équipe.', fx: { startHeal: 1 } },
  priere: { name: 'Prière', desc: '1× par combat, « rien ne marque » ne lui coûte pas de cœur.', fx: { prayer: 1 } },
  lumiere: { name: 'Lumière', desc: '+150 dégâts sur un encaissement de 1 000 ou plus.', fx: { bigFlat: 150 } },
  miracle: { name: 'Miracle', desc: 'Relever un allié le remet à 3 ♥ (au lieu de 2).', fx: { reviveHearts: 3 } },
  esquive: { name: 'Esquive', desc: 'Évite le premier coup reçu à chaque combat.', fx: { dodge: 1 } },
  larcin: { name: 'Larcin', desc: '+50 % d’or gagné par l’équipe.', fx: { gold: 0.5 } },
  assassin: { name: 'Assassin', desc: 'Dégâts doublés quand l’ennemi est sous 25 % de ses PV.', fx: { execute: 1 } },
  poison: { name: 'Poison', desc: 'Chacun de ses encaissements empoisonne : l’ennemi perd 50 PV par manche (cumulable).', fx: { poison: 50 } },
  arcane: { name: 'Arcane', desc: '+15 % de dégâts.', fx: { dmg: 0.15 } },
  mana: { name: 'Bouclier de mana', desc: 'Toutes les deux manches, gagne 1 bouclier.', fx: { manaShield: 1 } },
  brulure: { name: 'Brûlure', desc: 'Ignore toute l’armure de l’ennemi.', fx: { pierce: 9999 } },
  savoir: { name: 'Savoir', desc: '+25 % d’expérience pour l’équipe.', fx: { xp: 0.25 } },
  ballade: { name: 'Ballade', desc: 'Son inspiration passe à +200.', fx: { inspire: 100 } },
  refrain: { name: 'Refrain', desc: 'Quand il encaisse 1 000 ou plus, toute l’équipe gagne 1 bouclier.', fx: { chorus: 1 } },
};

/* ------------------------------------------------------------------ */
/* Niveaux                                                             */
/* ------------------------------------------------------------------ */

/** Expérience totale pour atteindre chaque niveau (index = niveau). */
export const LEVELS = [0, 0, 100, 250, 450, 700, 1000, 1400];
export const MAX_LEVEL = LEVELS.length - 1;
/** Dés pipés en plus du départ, gagnés aux niveaux 3 et 5. */
export const SLOT_LEVELS = [3, 5];
export const MAX_SHIELD = 3;
export const SHIELD_COST = 300;
export const REVIVE_COST = 500;
export const REVIVE_HEARTS = 2;
/** Seul : cœurs en plus (et Dernier souffle, une fois par combat, dans engine.js). */
export const SOLO_HEARTS = 3;
export const SCARS_TO_DIE = 3; // au 3e cicatrice, le héros tombe pour de bon

/* ------------------------------------------------------------------ */
/* Ennemis                                                             */
/* ------------------------------------------------------------------ */

/**
 * Intentions : ce que l'ennemi prépare pour la manche. Les postures (armor, min, guard) jouent pendant la
 * manche ; les attaques et les soins tombent à la fin de la manche.
 *  hit { n, to }      : n cœurs, to = random | strong (le plus de PV) | weak (le moins) | all | last (dernier à jouer)
 *  drain { n, to, heal }: n cœurs et il se soigne de heal
 *  charge { then }    : rien cette manche, `then` la suivante (annoncé)
 *  armor { n }        : chaque encaissement lui fait n de moins cette manche
 *  min { n }          : un encaissement sous n ne le blesse pas cette manche
 *  guard { n, name }  : des sbires absorbent n dégâts avant lui
 *  heal { n }         : il se soigne de n
 *  break              : brise tous les boucliers
 *  enrage             : ses coups font +1 cœur jusqu'à la fin du combat
 *  gold { n }         : vole n pièces d'or si personne n'encaisse 500 ou plus cette manche
 * Passifs (rules) : armor n (toujours), regen n (par manche), min n (toujours).
 * hp : PV pour 2 joueurs (× joueurs / 2). phase2 : intentions sous 50 % de PV.
 */
/** Accords d'un ennemi : féminin, pluriel (champ gram « fs | fp | ms | mp », sinon d'après l'article du nom). */
export const enemyFem = (e) => (e.gram ? e.gram[0] === 'f' : e.name.startsWith('La ') || e.name.startsWith('Morgane'));
export const enemyPl = (e) => !!e.gram && e.gram[1] === 'p';
/** Participe ou adjectif accordé : agree(e, 'vaincu') -> vaincu, vaincue, vaincus, vaincues. */
export const agree = (e, w) => w + (enemyFem(e) ? 'e' : '') + (enemyPl(e) ? 's' : '');
/** Verbe du 1er groupe ou être au présent : verb(e, 'contre-attaque') -> contre-attaque / contre-attaquent. */
export const verb = (e, w) => (!enemyPl(e) ? w : w === 'est' ? 'sont' : `${w}nt`);
/** « face à » + nom : « face aux Goules », « face au Troll du pont », « face à la Liche ». */
/** « de » + nom : « des Goules », « du Troll du pont », « de la Liche ». */
export const ofName = (name) => (name.startsWith('Les ') ? `des ${name.slice(4)}` : name.startsWith('Le ') ? `du ${name.slice(3)}` : `de ${name.replace(/^La /, 'la ')}`);
export const toName = (name) => (name.startsWith('Les ') ? `aux ${name.slice(4)}` : name.startsWith('Le ') ? `au ${name.slice(3)}` : `à ${name.replace(/^La /, 'la ')}`);

export const ENEMIES = {
  // ---- Acte I : la forêt de Brumevieille ----
  loups: {
    name: 'La Meute grise',
    title: 'Loups affamés de Brumevieille',
    tier: 'fight',
    hp: 1600,
    rules: [],
    intents: [
      { k: 'hit', n: 1, to: 'random', name: 'Morsure' },
      { k: 'hit', n: 1, to: 'weak', name: 'Traque' },
      { k: 'enrage', name: 'Hurlement à la lune' },
      { k: 'hit', n: 1, to: 'all', name: 'Encerclement' },
    ],
  },
  brigands: {
    name: 'Les Brigands',
    gram: 'mp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Coupe-jarrets du vieux chemin',
    tier: 'fight',
    hp: 1700,
    rules: [],
    intents: [
      { k: 'hit', n: 1, to: 'strong', name: 'Coup de gourdin' },
      { k: 'gold', n: 10, name: 'Rapine' },
      { k: 'hit', n: 1, to: 'random', name: 'Carreau d’arbalète' },
      { k: 'guard', n: 300, name: 'Embuscade' },
    ],
  },
  sanglier: {
    name: 'Le Grand Sanglier',
    title: 'Fléau des moissons',
    tier: 'fight',
    hp: 1800,
    rules: [{ type: 'armor', n: 30 }],
    intents: [
      { k: 'charge', then: { k: 'hit', n: 2, to: 'random', name: 'Charge' }, name: 'Gratte le sol' },
      { k: 'hit', n: 1, to: 'random', name: 'Coup de boutoir' },
      { k: 'armor', n: 100, name: 'Cuir épais' },
    ],
  },
  chevalier_noir: {
    name: 'Le Chevalier noir',
    title: 'Sans nom, sans blason',
    tier: 'elite',
    hp: 2800,
    rules: [{ type: 'armor', n: 50 }],
    intents: [
      { k: 'hit', n: 2, to: 'weak', name: 'Estoc' },
      { k: 'armor', n: 150, name: 'Garde haute' },
      { k: 'charge', then: { k: 'hit', n: 2, to: 'strong', name: 'Charge à la lance' }, name: 'Abaisse sa lance' },
      { k: 'hit', n: 1, to: 'all', name: 'Moulinet' },
    ],
  },
  seigneur_brigand: {
    name: 'Gautier le Borgne',
    title: 'Seigneur des brigands',
    tier: 'boss',
    hp: 4600,
    rules: [],
    intents: [
      { k: 'hit', n: 3, to: 'strong', name: 'Coup de masse' },
      { k: 'guard', n: 500, name: 'À moi, la garde !' },
      { k: 'gold', n: 15, name: 'Rançon' },
      { k: 'hit', n: 1, to: 'random', name: 'Coup bas' },
    ],
    phase2: {
      line: 'Gautier renverse la table : « Plus de quartier ! »',
      intents: [
        { k: 'hit', n: 1, to: 'all', name: 'Fureur' },
        { k: 'charge', then: { k: 'hit', n: 4, to: 'weak', name: 'Exécution' }, name: 'Désigne sa victime' },
        { k: 'guard', n: 600, name: 'Derniers fidèles' },
      ],
    },
  },
  // ---- Acte II : les marais de Morteau ----
  goules: {
    name: 'Les Goules',
    gram: 'fp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Mangeuses de morts',
    tier: 'fight',
    hp: 2000,
    rules: [],
    intents: [
      { k: 'hit', n: 1, to: 'random', name: 'Griffes' },
      { k: 'drain', n: 1, to: 'weak', heal: 250, name: 'Festin' },
      { k: 'hit', n: 1, to: 'last', name: 'Dans le dos' },
    ],
  },
  feux_follets: {
    name: 'Les Feux follets',
    gram: 'mp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Lueurs qui égarent',
    tier: 'fight',
    hp: 1900,
    rules: [{ type: 'min', n: 200 }],
    intents: [
      { k: 'break', name: 'Égarement' },
      { k: 'hit', n: 1, to: 'all', name: 'Brûlure froide' },
      { k: 'min', n: 400, name: 'Danse trompeuse' },
    ],
  },
  troll: {
    name: 'Le Troll du pont',
    title: 'Qui veut passer paie',
    tier: 'elite',
    hp: 3600,
    rules: [{ type: 'min', n: 350 }, { type: 'regen', n: 150 }],
    intents: [
      { k: 'hit', n: 2, to: 'random', name: 'Massue' },
      { k: 'heal', n: 300, name: 'Mâche une racine' },
      { k: 'charge', then: { k: 'hit', n: 3, to: 'strong', name: 'Écrasement' }, name: 'Lève sa massue' },
      { k: 'gold', n: 15, name: 'Péage' },
    ],
  },
  sorciere: {
    name: 'Morgane des marais',
    title: 'La Sorcière de Morteau',
    tier: 'boss',
    hp: 5200,
    rules: [{ type: 'regen', n: 200 }],
    intents: [
      { k: 'hit', n: 2, to: 'random', name: 'Maléfice' },
      { k: 'heal', n: 400, name: 'Chaudron' },
      { k: 'guard', n: 500, name: 'Crapauds' },
      { k: 'break', name: 'Mauvais œil' },
    ],
    phase2: {
      line: 'Morgane éclate de rire : la brume se lève, noire.',
      intents: [
        { k: 'hit', n: 1, to: 'all', name: 'Nuée de corbeaux' },
        { k: 'charge', then: { k: 'hit', n: 2, to: 'all', name: 'Sabbat' }, name: 'Commence le sabbat' },
        { k: 'drain', n: 2, to: 'strong', heal: 400, name: 'Vole la vie' },
      ],
    },
  },
  // ---- Acte III : le pic du Dragon ----
  gargouilles: {
    name: 'Les Gargouilles',
    gram: 'fp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Gardiennes de pierre',
    tier: 'fight',
    hp: 2300,
    rules: [{ type: 'armor', n: 80 }],
    intents: [
      { k: 'hit', n: 2, to: 'random', name: 'Piqué' },
      { k: 'min', n: 500, name: 'Pétrification' },
      { k: 'hit', n: 1, to: 'all', name: 'Éboulis' },
    ],
  },
  cultistes: {
    name: 'Les Cultistes',
    gram: 'mp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Adorateurs de la flamme',
    tier: 'fight',
    hp: 2200,
    rules: [],
    intents: [
      { k: 'charge', then: { k: 'hit', n: 2, to: 'all', name: 'Invocation' }, name: 'Incantation' },
      { k: 'hit', n: 1, to: 'weak', name: 'Dague rituelle' },
      { k: 'guard', n: 500, name: 'Fanatiques' },
    ],
  },
  liche: {
    name: 'La Liche',
    title: 'Le roi qui ne meurt pas',
    tier: 'elite',
    hp: 4200,
    rules: [{ type: 'armor', n: 60 }],
    intents: [
      { k: 'drain', n: 2, to: 'strong', heal: 350, name: 'Drain de vie' },
      { k: 'break', name: 'Souffle glacé' },
      { k: 'guard', n: 800, name: 'Armée des morts' },
      { k: 'hit', n: 1, to: 'all', name: 'Plainte' },
    ],
  },
  dragon: {
    name: 'Aldaroth le Rouge',
    title: 'Le Dragon du pic',
    tier: 'boss',
    hp: 7000,
    rules: [{ type: 'armor', n: 100 }],
    intents: [
      { k: 'hit', n: 2, to: 'random', name: 'Griffes' },
      { k: 'break', name: 'Battement d’ailes' },
      { k: 'armor', n: 200, name: 'Écailles' },
      { k: 'hit', n: 3, to: 'strong', name: 'Coup de queue' },
    ],
    phase2: {
      line: 'Aldaroth s’envole : le ciel prend feu.',
      intents: [
        { k: 'charge', then: { k: 'hit', n: 2, to: 'all', name: 'Souffle de feu' }, name: 'Inspire' },
        { k: 'hit', n: 3, to: 'weak', name: 'Morsure' },
        { k: 'enrage', name: 'Rugissement' },
        { k: 'hit', n: 2, to: 'random', name: 'Griffes' },
      ],
    },
  },
  // ---- Acte secret (sceau) : la crypte ----
  spectres: {
    name: 'Les Spectres',
    gram: 'mp', // genre et nombre (accords : « Les Goules contre-attaquent »)
    title: 'Âmes en peine',
    tier: 'fight',
    hp: 2600,
    rules: [{ type: 'min', n: 300 }],
    intents: [
      { k: 'drain', n: 1, to: 'random', heal: 300, name: 'Toucher glacé' },
      { k: 'break', name: 'Hurlement' },
      { k: 'hit', n: 1, to: 'all', name: 'Effroi' },
    ],
  },
  roi_mort: {
    name: 'Le Roi sans tête',
    title: 'Seigneur de la crypte',
    tier: 'boss',
    hp: 7200,
    rules: [{ type: 'armor', n: 80 }, { type: 'regen', n: 150 }],
    intents: [
      { k: 'hit', n: 2, to: 'strong', name: 'Épée noire' },
      { k: 'guard', n: 900, name: 'Garde éternelle' },
      { k: 'drain', n: 1, to: 'all', heal: 200, name: 'Moisson' },
      { k: 'break', name: 'Malédiction' },
    ],
    phase2: {
      line: 'La couronne roule : le Roi se relève, plus terrible.',
      intents: [
        { k: 'hit', n: 2, to: 'all', name: 'Tempête d’âmes' },
        { k: 'enrage', name: 'Colère des morts' },
        { k: 'hit', n: 3, to: 'weak', name: 'Décapitation' },
      ],
    },
  },
};

/* ------------------------------------------------------------------ */
/* Actes                                                               */
/* ------------------------------------------------------------------ */

/**
 * Chaque acte : une route de 6 étapes. À chaque étape, l'équipe choisit entre deux lieux (sauf la dernière :
 * le boss). Lieux : fight (combat), elite, tavern, event, treasure, boss. mult : PV des ennemis.
 */
export const ACTS = [
  {
    id: 'foret',
    name: 'La Forêt de Brumevieille',
    intro: 'Une brume épaisse noie les sentiers. On dit que Gautier le Borgne y tient son repaire.',
    mult: 1,
    dmg: 0,
    fights: ['loups', 'brigands', 'sanglier'],
    elite: 'chevalier_noir',
    boss: 'seigneur_brigand',
    route: [['fight'], ['fight', 'event'], ['treasure', 'fight'], ['elite', 'tavern'], ['event', 'fight'], ['tavern', 'treasure'], ['boss']],
  },
  {
    id: 'marais',
    name: 'Les Marais de Morteau',
    intro: 'Des lueurs dansent sur l’eau noire. La sorcière Morgane attend ceux qui s’égarent.',
    mult: 1.15,
    dmg: 1,
    fights: ['goules', 'feux_follets', 'goules'],
    elite: 'troll',
    boss: 'sorciere',
    route: [['fight', 'event'], ['fight', 'treasure'], ['elite', 'fight'], ['tavern', 'event'], ['fight', 'elite'], ['tavern', 'treasure'], ['boss']],
  },
  {
    id: 'pic',
    name: 'Le Pic du Dragon',
    intro: 'Les pierres sont chaudes sous les pas. Au sommet, Aldaroth dort sur son or.',
    mult: 1.3,
    dmg: 2,
    fights: ['gargouilles', 'cultistes', 'gargouilles'],
    elite: 'liche',
    boss: 'dragon',
    route: [['fight', 'treasure'], ['event', 'fight'], ['elite', 'tavern'], ['fight', 'event'], ['elite', 'treasure'], ['tavern'], ['boss']],
  },
  {
    id: 'crypte',
    name: 'La Crypte oubliée',
    intro: 'Sous le pic, une porte scellée s’est ouverte. Le Roi sans tête y règne sur les morts.',
    mult: 1.45,
    dmg: 1,
    fights: ['spectres', 'spectres', 'cultistes'],
    elite: 'liche',
    boss: 'roi_mort',
    route: [['fight', 'event'], ['elite', 'treasure'], ['tavern', 'fight'], ['elite', 'event'], ['tavern'], ['boss']],
    seal: 'crypte',
  },
];

export const PLACES = {
  fight: { name: 'Combat', hint: 'Un ennemi barre la route' },
  elite: { name: 'Élite', hint: 'Plus dur, mais un dé pipé à la clé' },
  boss: { name: 'Boss', hint: 'Le maître des lieux' },
  tavern: { name: 'Taverne', hint: 'Repos, soins et marchand' },
  event: { name: 'Rencontre', hint: 'Une rencontre sur la route' },
  treasure: { name: 'Trésor', hint: 'Un coffre, une relique' },
};

/** Récompenses par type de combat. */
export const SPOILS = {
  fight: { xp: 40, gold: 15, dice: false, relic: false },
  elite: { xp: 70, gold: 30, dice: true, relic: false },
  boss: { xp: 120, gold: 50, dice: true, relic: true },
};

/* ------------------------------------------------------------------ */
/* Reliques (équipe)                                                   */
/* ------------------------------------------------------------------ */

export const RELICS = {
  cor: { name: 'Cor de guerre', desc: 'Le premier encaissement de chaque manche fait +100 dégâts.' },
  fer: { name: 'Fer à cheval', desc: 'Une fois par combat, « rien ne marque » ne coûte pas de cœur.' },
  banniere: { name: 'Bannière', desc: 'Début de combat : 1 bouclier pour chacun.' },
  calice: { name: 'Calice', desc: '+1 ♥ maximum pour toute l’équipe.' },
  bourse: { name: 'Bourse de cuir', desc: '+25 % d’or.' },
  dent: { name: 'Dent de dragon', desc: '+10 % de dégâts.' },
  sablier: { name: 'Sablier', desc: 'Après chaque combat, chacun récupère 1 ♥ de plus.' },
  enclume: { name: 'Petite enclume', desc: 'Les boucliers coûtent 50 de moins.' },
  // reliques anciennes (sceau)
  graal: { name: 'Graal terni', desc: 'Relever un allié ne coûte que 200.', seal: 'reliques' },
  couronne: { name: 'Couronne brisée', desc: '+20 % de dégâts contre les boss.', seal: 'reliques' },
  lanterne: { name: 'Lanterne des morts', desc: 'Les sbires (garde) ne protègent plus l’ennemi.', seal: 'reliques' },
};

export const RELIC_IDS = Object.keys(RELICS);

/* ------------------------------------------------------------------ */
/* Taverne                                                             */
/* ------------------------------------------------------------------ */

export const PRICES = { rest: 20, potion: 15, scar: 40, dice: { commun: 25, peu: 35, rare: 50, legend: 80 } };
export const POTION_HEAL = 2;
/** Halte ouverte après une défaite contre un boss : ce que la défaite apprend, et ce que le barbier offre. */
export const HALT = { xp: 60, scar: true };

/* ------------------------------------------------------------------ */
/* Rencontres                                                          */
/* ------------------------------------------------------------------ */

/**
 * Rencontres sur la route : un texte, deux ou trois choix. fx (lus par le moteur) :
 *  gold n, heal n (tous), hurt n (le plus fort), xp n, potion n, relic 1, dice 1 (dé pipé au choix pour un héros),
 *  roll { lo, mid, hi } : on lance un dé (1-2 / 3-4 / 5-6), chaque issue est une liste d'effets.
 *  need { gold } : choix impossible sans assez d'or.
 */
export const EVENTS = {
  mendiant: {
    name: 'Le Mendiant aveugle',
    text: 'Au bord du chemin, un vieil homme tend sa sébile. « Une pièce, pour la route… »',
    choices: [
      { label: 'Lui donner 10 pièces', need: { gold: 10 }, fx: { gold: -10, heal: 1, xp: 20 }, after: 'Il sourit : « Que la chance vous suive. » Chacun se sent plus léger.' },
      { label: 'Passer son chemin', fx: {}, after: 'Le vieil homme murmure quelque chose dans votre dos.' },
    ],
  },
  autel: {
    name: 'L’Autel oublié',
    text: 'Une pierre couverte de mousse, gravée de dés. Une lame rouillée y attend une offrande de sang.',
    choices: [
      { label: 'Offrir son sang', fx: { hurt: 1, xp: 60 }, after: 'Les gravures s’illuminent. Le savoir des anciens joueurs vous traverse.' },
      { label: 'Prier sans rien donner', fx: { xp: 15 }, after: 'Un calme étrange.' },
    ],
  },
  colporteur: {
    name: 'Le Colporteur',
    text: 'Un petit homme sous un grand chapeau ouvre son manteau : des dés, des dés partout. « Pipés, garantis ! »',
    choices: [
      { label: 'Acheter un dé pipé (30 pièces)', need: { gold: 30 }, fx: { gold: -30, dice: 1 }, after: '« Excellent choix, excellent ! »' },
      { label: 'Une potion (10 pièces)', need: { gold: 10 }, fx: { gold: -10, potion: 1 }, after: 'Ça sent la menthe et le soufre.' },
      { label: 'Repartir', fx: {}, after: 'Il hausse les épaules et disparaît dans la brume.' },
    ],
  },
  source: {
    name: 'La Source claire',
    text: 'Une eau limpide jaillit entre deux rochers. Elle a le goût du matin.',
    choices: [
      { label: 'Boire et se reposer', fx: { heal: 2 }, after: 'Les blessures se referment un peu.' },
      { label: 'Remplir une fiole', fx: { potion: 1 }, after: 'Une potion de plus dans le sac.' },
    ],
  },
  nain: {
    name: 'Le Pari du nain',
    text: '« Un dé, un seul ! » Un nain à la barbe tressée pose 30 pièces sur un tonneau. « 5 ou 6, c’est pour vous. 1 ou 2, c’est pour moi. »',
    choices: [
      { label: 'Lancer le dé', need: { gold: 15 }, roll: { lo: { gold: -15 }, mid: {}, hi: { gold: 30 } }, after: '' },
      { label: 'Refuser', fx: {}, after: '« Poule mouillée ! » ricane le nain.' },
    ],
  },
  errant: {
    name: 'Le Chevalier errant',
    text: 'Un chevalier à l’armure cabossée vous barre le pont. « Un duel ! Le vainqueur emporte ma relique. »',
    choices: [
      { label: 'Accepter le duel', roll: { lo: { hurt: 2 }, mid: { hurt: 1, relic: 1 }, hi: { relic: 1 } }, after: '' },
      { label: 'Faire un détour', fx: {}, after: 'Il vous traite de lâches, mais vous restez entiers.' },
    ],
  },
  tombe: {
    name: 'La Tombe du joueur',
    text: 'Une stèle : « Ci-gît Bertrand, qui n’a jamais su s’arrêter. » Des dés d’os reposent sur la pierre.',
    choices: [
      { label: 'Prendre ses dés', roll: { lo: { hurt: 1 }, mid: { gold: 20 }, hi: { dice: 1 } }, after: '' },
      { label: 'Lui rendre hommage', fx: { xp: 25 }, after: 'On raconte que Bertrand veille sur les prudents.' },
    ],
  },
};

export const EVENT_IDS = Object.keys(EVENTS);

/* ------------------------------------------------------------------ */
/* Sceaux (legacy, gardés sur l'appareil, d'une campagne à l'autre)    */
/* ------------------------------------------------------------------ */

export const SEALS = {
  barde: { name: 'Le Barde', how: 'Vaincre Gautier le Borgne', unlock: 'Nouvelle classe : le Barde.' },
  reliques: { name: 'Reliques anciennes', how: 'Vaincre Morgane des marais', unlock: '3 nouvelles reliques dans les trésors.' },
  heroique: { name: 'Mode héroïque', how: 'Vaincre Aldaroth le Rouge', unlock: 'Difficulté héroïque : ennemis +40 % PV, or et expérience +50 %.' },
  crypte: { name: 'La Crypte oubliée', how: 'Vaincre Aldaroth le Rouge', unlock: 'Un 4e acte après le Pic du Dragon.' },
  legende: { name: 'Légende', how: 'Vaincre le Roi sans tête', unlock: 'Votre compagnie entre dans la légende.' },
};

/** Sceau brisé en battant ce boss. */
export const SEAL_OF_BOSS = { seigneur_brigand: ['barde'], sorciere: ['reliques'], dragon: ['heroique', 'crypte'], roi_mort: ['legende'] };
