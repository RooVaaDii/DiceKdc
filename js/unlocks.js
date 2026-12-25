// Bannière et déblocages (module pur, utilisé par l'app et par le Worker, copié en worker/unlocks.js).
//  - RULES : paliers et exploits (trophées, parties, victoires, bots, campagne, exploits de jeu) ; chacun est
//    aussi une médaille, qu'on peut épingler sur sa bannière ;
//  - RULE_TIER / tierOf : rareté d'un palier (2 à 5), donc de la pièce ou de la médaille qu'il donne (1 : libre) ;
//  - PARTS : ce qui compose la bannière (fond, couleurs, meuble, cadre, effet animé) ; une pièce avec need ne
//    s'utilise qu'une fois ce palier atteint. Chaque palier débloque exactement une pièce ou une tête ;
//  - PRESTIGE : rangs affichés sur le médaillon, d'après le niveau ;
//  - factsOf(rows, extra) : les chiffres d'un profil, d'après ses parties (mêmes lignes que la fiche du Worker) ;
//  - unlockedOf(facts) : paliers atteints ; cleanLook(look, unlocked) : bannière validée (serveur, sauvegarde) ;
//    fixLook(look, unlocked) : bannière affichable (ne rend jamais null) ; unlocked y est rightsOf(profil) : paliers
//    atteints et droits acquis figés à la migration v1 -> v2 (profil.legacy, legacyOf).

export const UNLOCK_RULES = 3; // version : un changement fait recalculer les paliers de tous les profils

/** Paliers et exploits. metric : clé de factsOf ; goal : seuil (>=). group : rubrique d'affichage. */
export const RULES = [
  // trophées (record atteint : un palier ne se reperd pas). Les ids gardent leur nom d'origine : tr800 est à 750 et
  // tr1000 à 850 depuis les règles 3, x-tdb5 à 1 et x-tdb20 à 3 (droits déjà acquis et bannières gardés tels quels).
  { id: 'tr350', group: 'trophees', metric: 'peak', goal: 350, label: '350 trophées' },
  { id: 'tr400', group: 'trophees', metric: 'peak', goal: 400, label: '400 trophées' },
  { id: 'tr450', group: 'trophees', metric: 'peak', goal: 450, label: '450 trophées' },
  { id: 'tr500', group: 'trophees', metric: 'peak', goal: 500, label: '500 trophées' },
  { id: 'tr550', group: 'trophees', metric: 'peak', goal: 550, label: '550 trophées' },
  { id: 'tr600', group: 'trophees', metric: 'peak', goal: 600, label: '600 trophées' },
  { id: 'tr700', group: 'trophees', metric: 'peak', goal: 700, label: '700 trophées' },
  { id: 'tr800', group: 'trophees', metric: 'peak', goal: 750, label: '750 trophées' },
  { id: 'tr1000', group: 'trophees', metric: 'peak', goal: 850, label: '850 trophées' },
  // parties et victoires
  { id: 'g5', group: 'parties', metric: 'games', goal: 5, label: '5 parties', desc: 'Terminer 5 parties.' },
  { id: 'g10', group: 'parties', metric: 'games', goal: 10, label: '10 parties', desc: 'Terminer 10 parties.' },
  { id: 'g25', group: 'parties', metric: 'games', goal: 25, label: '25 parties', desc: 'Terminer 25 parties.' },
  { id: 'g50', group: 'parties', metric: 'games', goal: 50, label: '50 parties', desc: 'Terminer 50 parties.' },
  { id: 'g100', group: 'parties', metric: 'games', goal: 100, label: '100 parties', desc: 'Terminer 100 parties.' },
  { id: 'g200', group: 'parties', metric: 'games', goal: 200, label: '200 parties', desc: 'Terminer 200 parties.' },
  { id: 'w1', group: 'parties', metric: 'wins', goal: 1, label: 'Première victoire', desc: 'Gagner une partie.' },
  { id: 'w5', group: 'parties', metric: 'wins', goal: 5, label: '5 victoires', desc: 'Gagner 5 parties.' },
  { id: 'w10', group: 'parties', metric: 'wins', goal: 10, label: '10 victoires', desc: 'Gagner 10 parties.' },
  { id: 'w25', group: 'parties', metric: 'wins', goal: 25, label: '25 victoires', desc: 'Gagner 25 parties.' },
  { id: 'w50', group: 'parties', metric: 'wins', goal: 50, label: '50 victoires', desc: 'Gagner 50 parties.' },
  { id: 'w100', group: 'parties', metric: 'wins', goal: 100, label: '100 victoires', desc: 'Gagner 100 parties.' },
  // bots
  { id: 'b1', group: 'bots', metric: 'botWins', goal: 1, label: 'Dompteur', desc: 'Gagner une partie contre un bot.' },
  { id: 'b5', group: 'bots', metric: 'botWins', goal: 5, label: 'Dresseur de bots', desc: 'Gagner 5 parties contre des bots.' },
  { id: 'b10', group: 'bots', metric: 'botWins', goal: 10, label: 'Briseur de bots', desc: 'Gagner 10 parties contre des bots.' },
  { id: 'b25', group: 'bots', metric: 'botWins', goal: 25, label: 'Fléau des machines', desc: 'Gagner 25 parties contre des bots.' },
  { id: 'b3', group: 'bots', metric: 'botsBeaten', goal: 3, label: 'Seul contre trois', desc: 'Gagner une partie face à 3 bots ou plus.' },
  // campagne (exploits envoyés par l'app, voir js/profiles.js : feat)
  { id: 'c-fight', group: 'campagne', metric: 'c-fight', goal: 1, label: 'Premier sang', desc: 'Gagner un combat de campagne.' },
  { id: 'c-boss', group: 'campagne', metric: 'c-boss', goal: 1, label: 'Tueur de boss', desc: 'Vaincre un boss de campagne.' },
  { id: 'c-act', group: 'campagne', metric: 'c-act', goal: 1, label: 'Acte accompli', desc: 'Finir un acte de campagne.' },
  { id: 'c-won', group: 'campagne', metric: 'c-won', goal: 1, label: 'Légende', desc: 'Finir une campagne.' },
  { id: 'c-heroic', group: 'campagne', metric: 'c-heroic', goal: 1, label: 'Héroïque', desc: 'Finir une campagne en mode héroïque.' },
  // exploits de jeu
  { id: 'x-turn1000', group: 'exploits', metric: 'bestTurn', goal: 1000, label: 'Mille d’un coup', desc: 'Encaisser 1 000 points en un tour.' },
  { id: 'x-turn1500', group: 'exploits', metric: 'bestTurn', goal: 1500, label: 'Main d’or', desc: 'Encaisser 1 500 points en un tour.' },
  { id: 'x-turn2000', group: 'exploits', metric: 'bestTurn', goal: 2000, label: 'Deux mille d’un coup', desc: 'Encaisser 2 000 points en un tour.' },
  { id: 'x-turn3000', group: 'exploits', metric: 'bestTurn', goal: 3000, label: 'Coup de tonnerre', desc: 'Encaisser 3 000 points en un tour.' },
  { id: 'x-hot3', group: 'exploits', metric: 'hot', goal: 3, label: 'Mains tièdes', desc: 'Faire marquer les six dés 3 fois.' },
  { id: 'x-hot', group: 'exploits', metric: 'hot', goal: 10, label: 'Mains chaudes', desc: 'Faire marquer les six dés 10 fois.' },
  { id: 'x-clean', group: 'exploits', metric: 'cleanWins', goal: 1, label: 'Sans faute', desc: 'Gagner sans un seul tour à vide.' },
  { id: 'x-clean3', group: 'exploits', metric: 'cleanWins', goal: 3, label: 'Trois sans faute', desc: 'Gagner 3 parties sans un seul tour à vide.' },
  { id: 'x-streak3', group: 'exploits', metric: 'streak', goal: 3, label: 'Trois d’affilée', desc: 'Gagner 3 parties de suite.' },
  { id: 'x-streak5', group: 'exploits', metric: 'streak', goal: 5, label: 'Cinq d’affilée', desc: 'Gagner 5 parties de suite.' },
  { id: 'x-table5', group: 'exploits', metric: 'bigWins', goal: 1, label: 'Roi de la tablée', desc: 'Gagner une partie à 5 joueurs ou plus.' },
  { id: 'x-crush', group: 'exploits', metric: 'crushWins', goal: 1, label: 'Écrasant', desc: 'Gagner avec au moins le double de chaque adversaire.' },
  { id: 'x-powers1', group: 'exploits', metric: 'powersWins', goal: 1, label: 'Premier sortilège', desc: 'Gagner une partie avec pouvoirs.' },
  { id: 'x-powers5', group: 'exploits', metric: 'powersWins', goal: 5, label: 'Maître des pouvoirs', desc: 'Gagner 5 parties avec pouvoirs.' },
  { id: 'x-tdb5', group: 'exploits', metric: 'tdb', goal: 1, label: 'Bonne oreille', desc: 'Dire « Trou de bite » le premier une fois.' },
  { id: 'x-tdb20', group: 'exploits', metric: 'tdb', goal: 3, label: 'Oreille absolue', desc: 'Dire « Trou de bite » le premier 3 fois.' },
  { id: 'x-fion5', group: 'exploits', metric: 'fion', goal: 5, label: 'Crieur de fion', desc: 'Dire « Fion » le premier 5 fois.' },
  { id: 'x-fion20', group: 'exploits', metric: 'fion', goal: 20, label: 'Héraut du fion', desc: 'Dire « Fion » le premier 20 fois.' },
];
for (const r of RULES) if (!r.desc) r.desc = `Atteindre ${r.label}.`;
export const RULE = Object.fromEntries(RULES.map((r) => [r.id, r]));

export const GROUPS = [
  ['trophees', 'Trophées'],
  ['parties', 'Parties'],
  ['bots', 'Bots'],
  ['campagne', 'Campagne'],
  ['exploits', 'Exploits'],
];

/**
 * Rareté de chaque palier (échelle du BRIEF) : 2 Ouvragé, 3 Précieux, 4 Glorieux, 5 Légendaire (1 Ordinaire : libre).
 * Source unique : la rareté d'une pièce, d'une tête ou d'une médaille est celle de son palier.
 */
export const RULE_TIER = Object.freeze({
  tr350: 2, tr400: 3, tr450: 3, tr500: 3, tr550: 3, tr600: 4, tr700: 4, tr800: 4, tr1000: 5,
  g5: 2, g10: 2, g25: 3, g50: 4, g100: 5, g200: 5,
  w1: 2, w5: 2, w10: 3, w25: 4, w50: 5, w100: 5,
  b1: 2, b5: 2, b10: 3, b25: 4, b3: 3,
  'c-fight': 3, 'c-boss': 4, 'c-act': 4, 'c-won': 5, 'c-heroic': 5,
  'x-turn1000': 3, 'x-turn1500': 4, 'x-turn2000': 4, 'x-turn3000': 5,
  'x-hot3': 2, 'x-hot': 3, 'x-clean': 3, 'x-clean3': 4, 'x-streak3': 4, 'x-streak5': 5,
  'x-table5': 3, 'x-crush': 4, 'x-powers1': 2, 'x-powers5': 3,
  'x-tdb5': 2, 'x-tdb20': 3, 'x-fion5': 2, 'x-fion20': 3,
});
/** Rareté d'un palier (1 si l'élément est libre). */
export const tierOf = (need) => (need ? RULE_TIER[need] ?? 3 : 1);

/** Exploits de campagne acceptés par le serveur. */
export const CAMP_FEATS = ['c-fight', 'c-boss', 'c-act', 'c-won', 'c-heroic'];

/**
 * Sceaux de campagne (js/campaign/data.js : SEALS), gardés dans le profil : envoyés comme exploits
 * « s-<sceau> », ils ne comptent pour aucun palier. Une campagne a les sceaux de tous ses joueurs.
 */
export const SEAL_IDS = ['barde', 'reliques', 'heroique', 'crypte', 'legende'];
export const sealFeat = (id) => `s-${id}`;
export const SEAL_FEATS = SEAL_IDS.map(sealFeat);
/** Sceaux d'une liste d'exploits. */
export const sealsOfFeats = (feats) => SEAL_IDS.filter((id) => (feats ?? []).includes(sealFeat(id)));

/**
 * Pièces de la bannière, par sorte. need : palier qui les débloque (sans need : libre).
 * Couleurs (émaux) : métaux, couleurs, fourrures (motif) ; le rendu est dans js/ui/arms.js et js/ui/plate.js.
 * Cadres et effets portent fam : leur famille, pour les regrouper dans l'éditeur (puis trier par tierOf).
 * Effets : un id par niveau (la correspondance avec les niveaux dessinés est privée à js/ui/fx.js).
 */
export const PARTS = {
  field: [
    { id: 'plein', label: 'Plein' },
    { id: 'parti', label: 'Parti' },
    { id: 'coupe', label: 'Coupé' },
    { id: 'fasce', label: 'Rayé' },
    { id: 'pale', label: 'Palé' },
    { id: 'cercle', label: 'Cercle' },
    { id: 'echiquete', label: 'Carreaux' },
    { id: 'tranche', label: 'Tranché' },
    { id: 'ecartele', label: 'Écartelé' },
    { id: 'losange', label: 'Losangé' },
    { id: 'gironne', label: 'Gironné', need: 'tr350' },
    { id: 'damas', label: 'Damassé', need: 'tr450' },
    { id: 'vitrail', label: 'Vitrail', need: 'tr500' },
    { id: 'etoiles', label: 'Ciel étoilé', need: 'x-table5' },
    { id: 'dore', label: 'Feuille d’or', need: 'tr700' },
    { id: 'marbre', label: 'Marbre veiné d’or', need: 'x-turn2000' },
    { id: 'gemmes', label: 'Gemmes serties', need: 'g100' },
    { id: 'rayons', label: 'Rayonnant', need: 'w50' },
    { id: 'constellations', label: 'Constellations', need: 'g200' },
  ],
  tincture: [
    { id: 'or', label: 'Or' },
    { id: 'argent', label: 'Argent' },
    { id: 'gueules', label: 'Gueules' },
    { id: 'azur', label: 'Azur' },
    { id: 'sinople', label: 'Sinople' },
    { id: 'sable', label: 'Sable' },
    { id: 'pourpre', label: 'Pourpre', need: 'x-hot3' },
    { id: 'hermine', label: 'Hermine', need: 'w10' },
    { id: 'vair', label: 'Vair', need: 'w25' },
    { id: 'tenne', label: 'Orangé', need: 'b25' },
  ],
  charge: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'lys', label: 'Lys' },
    { id: 'etoile', label: 'Étoile' },
    { id: 'de', label: 'Dé' },
    { id: 'coeur', label: 'Cœur' },
    { id: 'chope', label: 'Chope' },
    { id: 'cle', label: 'Clé' },
    { id: 'hache', label: 'Hache' },
    { id: 'epee', label: 'Épée' },
    { id: 'croissant', label: 'Croissant' },
    { id: 'cor', label: 'Cor', need: 'x-tdb5' },
    { id: 'couronne', label: 'Couronne', need: 'tr550' },
    { id: 'capybara', label: 'Capybara', need: 'b3' },
    { id: 'soleil', label: 'Soleil', need: 'x-turn1000' },
    { id: 'tour', label: 'Tour', need: 'x-crush' },
  ],
  frame: [
    { id: 'parchemin', label: 'Parchemin', fam: 'parchemin' },
    { id: 'chene', label: 'Chêne', fam: 'chene' },
    { id: 'cuir', label: 'Cuir clouté', need: 'w1', fam: 'cuir' },
    { id: 'bronze', label: 'Bronze', need: 'g25', fam: 'bronze' },
    { id: 'givre', label: 'Givre', need: 'b10', fam: 'givre' },
    { id: 'fer', label: 'Fer forgé', need: 'c-fight', fam: 'fer' },
    { id: 'braise', label: 'Fer de braise', need: 'x-streak3', fam: 'fer' },
    { id: 'or', label: 'Or', need: 'g50', fam: 'or' },
    { id: 'royal', label: 'Royal', need: 'w100', fam: 'or' },
    { id: 'runique', label: 'Runique', need: 'c-heroic', fam: 'runique' },
  ],
  fx: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'lueur-1', label: 'Lueur dorée I', need: 'tr400', fam: 'lueur' },
    { id: 'lueur-2', label: 'Lueur dorée II', need: 'tr600', fam: 'lueur' },
    { id: 'lueur-3', label: 'Lueur dorée III', need: 'tr1000', fam: 'lueur' },
    { id: 'eclairs-1', label: 'Éclairs I', need: 'x-powers5', fam: 'eclairs' },
    { id: 'eclairs-2', label: 'Éclairs II', need: 'x-turn3000', fam: 'eclairs' },
    { id: 'braises-1', label: 'Braises I', need: 'x-hot', fam: 'braises' },
    { id: 'braises-2', label: 'Braises II', need: 'x-streak5', fam: 'braises' },
    { id: 'arcanes-1', label: 'Arcanes : couronne', need: 'c-act', fam: 'arcanes' },
    { id: 'arcanes-2', label: 'Arcanes : couronne complète', need: 'c-won', fam: 'arcanes' },
    { id: 'brume-1', label: 'Brume de lande', need: 'c-boss', fam: 'brume' },
    { id: 'givre-1', label: 'Givre : fougères', need: 'x-clean', fam: 'givre' },
  ],
};
export const PART_KINDS = Object.keys(PARTS); // ['field', 'tincture', 'charge', 'frame', 'fx']

/** Pièces de la v1 retirées en v2 (une bannière qui les porte revient au défaut pour cette pièce). Tests et doc. */
export const REMOVED = { field: ['chevron', 'bordure', 'onde', 'croix', 'firmament'], fx: ['halo', 'braises', 'flammes', 'arcane', 'eclairs'] };

/**
 * Têtes de joueur (capybaras, js/heads.js) : six libres, les autres débloquées par un palier.
 * Une tête déjà choisie reste au profil même si elle n'est pas débloquée (choix d'avant les déblocages).
 */
export const HEAD_UNLOCKS = [
  { id: 'chevalier', label: 'Chevalier' },
  { id: 'chaperon', label: 'Chaperon' },
  { id: 'moine', label: 'Moine' },
  { id: 'cuisinier', label: 'Cuisinier' },
  { id: 'archer', label: 'Archer' },
  { id: 'troubadour', label: 'Troubadour' },
  { id: 'viking', label: 'Viking', need: 'g5' },
  { id: 'medecin', label: 'Médecin', need: 'g10' },
  { id: 'pirate', label: 'Pirate', need: 'b1' },
  { id: 'mage', label: 'Mage', need: 'x-fion5' },
  { id: 'barbare', label: 'Barbare', need: 'w5' },
  { id: 'druide', label: 'Druide', need: 'b5' },
  { id: 'alchimiste', label: 'Alchimiste', need: 'x-powers1' },
  { id: 'erudit', label: 'Érudit', need: 'x-tdb20' },
  { id: 'ombre', label: 'Ombre', need: 'x-fion20' },
  { id: 'roi', label: 'Roi', need: 'tr800' },
  { id: 'mousquetaire', label: 'Mousquetaire', need: 'x-turn1500' },
  { id: 'eveque', label: 'Évêque', need: 'x-clean3' },
];

/**
 * Ancienne table (UNLOCK_RULES 1) : palier v1 des pièces et des têtes dont le palier a changé en v2. Elle ne sert
 * qu'à la migration 1 -> 2 du Worker (legacyOf), qui fige une fois pour toutes les droits acquis de chaque profil
 * dans profiles.legacy ; ensuite, atteindre un ancien palier ne donne plus rien (un palier, un élément).
 * Les effets v1 n'y sont pas (ils n'existent plus) ; les pièces devenues libres non plus (inutile).
 */
export const LEGACY_NEED = Object.freeze({
  'field:gironne': 'x-turn1500',
  'field:vitrail': 'x-powers5',
  'field:etoiles': 'c-act',
  'field:marbre': 'x-clean',
  'field:gemmes': 'x-turn3000',
  'field:rayons': 'tr1000',
  'field:constellations': 'c-won',
  'tincture:pourpre': 'tr400',
  'tincture:hermine': 'g25',
  'tincture:vair': 'c-act',
  'charge:couronne': 'tr450',
  'charge:tour': 'g50',
  'frame:fer': 'x-streak3',
  'frame:braise': 'x-hot',
  'frame:runique': 'c-won',
  'frame:royal': 'tr1000',
  'head:mage': 'w1',
  'head:barbare': 'w10',
  'head:druide': 'c-fight',
  'head:alchimiste': 'x-turn1000',
  'head:erudit': 'g25',
  'head:ombre': 'x-clean',
  'head:roi': 'tr500',
  'head:mousquetaire': 'x-streak3',
  'head:eveque': 'c-act',
});
/**
 * Droits acquis figés à la migration 1 -> 2 (Worker) : ['kind:id' | 'head:id', …], d'après les paliers v1 du profil.
 * Un profil créé après la migration n'en a aucun.
 */
export const legacyOf = (unlocks) => {
  const had = new Set(Array.isArray(unlocks) ? unlocks : []);
  return Object.keys(LEGACY_NEED).filter((key) => had.has(LEGACY_NEED[key]));
};

/**
 * Droits d'un profil, pour owns, ownsHead, cleanLook et fixLook : ses paliers atteints (ids de RULES) et ses droits
 * acquis figés ('kind:id'). Les deux ne se confondent pas (un id de palier n'a jamais de « : »). À ne pas compter
 * comme des paliers : xpOf et les écrans d'exploits lisent p.unlocks seul.
 */
export const rightsOf = (p) => new Set([...(Array.isArray(p?.unlocks) ? p.unlocks : []), ...(Array.isArray(p?.legacy) ? p.legacy : [])]);

/** Palier libre, palier atteint, ou droit acquis figé ('kind:id' dans le Set). */
const hasNeed = (need, key, unlocked) => need == null || unlocked.has(need) || unlocked.has(key);

const HEAD_NEED = Object.fromEntries(HEAD_UNLOCKS.map((h) => [h.id, h.need ?? null]));
export const FREE_HEADS = HEAD_UNLOCKS.filter((h) => !h.need).map((h) => h.id);
/** Palier qui débloque une tête (null : libre). */
export const headNeed = (id) => (Object.hasOwn(HEAD_NEED, id) ? HEAD_NEED[id] : null);
/** Tête utilisable avec ces droits (rightsOf) ? palier atteint, ou droit acquis figé 'head:id'. */
export const ownsHead = (id, unlocked) => Object.hasOwn(HEAD_NEED, id) && hasNeed(HEAD_NEED[id], `head:${id}`, unlocked);

const PART = Object.fromEntries(PART_KINDS.map((k) => [k, Object.fromEntries(PARTS[k].map((p) => [p.id, p]))]));
export const partOf = (kind, id) => (Object.hasOwn(PART, kind) && Object.hasOwn(PART[kind], id) ? PART[kind][id] : null);
export const MEDALS_MAX = 2;

/** Ce que débloque un palier : [{kind, id, label}] (une seule entrée : chaque palier donne exactement un élément). */
export function rewardsOf(ruleId) {
  const out = [];
  for (const k of PART_KINDS) for (const p of PARTS[k]) if (p.need === ruleId) out.push({ kind: k, id: p.id, label: p.label });
  for (const h of HEAD_UNLOCKS) if (h.need === ruleId) out.push({ kind: 'head', id: h.id, label: h.label });
  return out;
}

/** Pièce utilisable avec ces droits (rightsOf) ? palier atteint, ou droit acquis figé 'kind:id'. */
export const owns = (kind, id, unlocked) => {
  const p = partOf(kind, id);
  return !!p && hasNeed(p.need, `${kind}:${id}`, unlocked);
};

/* ------------------------------------------------------------------ */
/* Prestige                                                            */
/* ------------------------------------------------------------------ */

/** Rangs de prestige, du plus bas au plus haut : lvl = niveau qui les donne ; tier = rareté du médaillon. */
export const PRESTIGE = [
  { id: 'ecuyer', label: 'Écuyer', lvl: 5, tier: 1 },
  { id: 'chevalier', label: 'Chevalier', lvl: 10, tier: 2 },
  { id: 'banneret', label: 'Banneret', lvl: 20, tier: 3 },
  { id: 'baron', label: 'Baron', lvl: 30, tier: 4 },
  { id: 'comte', label: 'Comte', lvl: 40, tier: 5 },
  { id: 'duc', label: 'Duc', lvl: 50, tier: 5 },
];
const PRESTIGE_BY_ID = Object.fromEntries(PRESTIGE.map((r) => [r.id, r]));

/** Plus haut rang atteint à ce niveau (objet de PRESTIGE), ou null (Sans rang, sous le niveau 5). */
export function rankOfLevel(level) {
  let out = null;
  for (const r of PRESTIGE) if (r.lvl <= level) out = r;
  return out;
}

/** Rang affiché (objet de PRESTIGE) : celui choisi (look.prestige) s'il est atteint, sinon le plus haut atteint ; null sous le niveau 5. */
export function prestigeOf(look, level) {
  const id = look?.prestige;
  const chosen = typeof id === 'string' && Object.hasOwn(PRESTIGE_BY_ID, id) ? PRESTIGE_BY_ID[id] : null;
  return chosen && chosen.lvl <= level ? chosen : rankOfLevel(level);
}

/* ------------------------------------------------------------------ */
/* Chiffres d'un profil                                                */
/* ------------------------------------------------------------------ */

/**
 * @param rows parties du profil, de la plus ancienne à la plus récente :
 *        { mode, n, score, win, st, ps: [{ name, bot, guest, score }], i }
 * @param extra { peak, feats: [id] } record de trophées, exploits de campagne
 */
export function factsOf(rows, extra = {}) {
  const f = { peak: extra.peak | 0, games: 0, wins: 0, botWins: 0, botsBeaten: 0, powersWins: 0, bestTurn: 0, hot: 0, cleanWins: 0, streak: 0, bigWins: 0, crushWins: 0, tdb: 0, fion: 0 };
  let run = 0;
  for (const g of rows) {
    f.games++;
    const st = g.st;
    if (st) {
      f.bestTurn = Math.max(f.bestTurn, st.bt | 0);
      f.hot += st.h | 0;
      f.tdb += st.ot | 0;
      f.fion += st.of | 0;
    }
    const others = (g.ps ?? []).filter((_, j) => j !== g.i);
    const bots = others.filter((p) => p.bot).length;
    if (g.win) {
      f.wins++;
      run++;
      f.streak = Math.max(f.streak, run);
      if (bots) f.botWins++;
      f.botsBeaten = Math.max(f.botsBeaten, bots);
      if (g.mode === 'powers') f.powersWins++;
      if (st && st.f === 0) f.cleanWins++;
      if ((g.n ?? others.length + 1) >= 5) f.bigWins++;
      if (others.length && g.score > 0 && others.every((p) => p.score * 2 <= g.score)) f.crushWins++;
    } else run = 0;
  }
  for (const id of extra.feats ?? []) if (CAMP_FEATS.includes(id)) f[id] = 1;
  return f;
}

/** Paliers atteints, dans l'ordre de RULES. */
export function unlockedOf(facts) {
  return RULES.filter((r) => (facts[r.metric] ?? 0) >= r.goal).map((r) => r.id);
}

/** Avancement vers un palier : { cur, goal, done }. */
export function progressOf(rule, facts) {
  const cur = Math.max(0, facts?.[rule.metric] ?? 0);
  return { cur: Math.min(cur, rule.goal), goal: rule.goal, done: cur >= rule.goal };
}

/* ------------------------------------------------------------------ */
/* Bannière (look)                                                     */
/* ------------------------------------------------------------------ */

export const LOOK_VERSION = 2;
/** Bannière de départ commune : fond plein de gueules, un dé d'or, cadre de parchemin, sans effet. */
export const DEFAULT_LOOK = Object.freeze({
  v: 2,
  field: 'plein', // PARTS.field
  t1: 'gueules', // PARTS.tincture : couleur du fond
  t2: 'or', // PARTS.tincture : seconde couleur (partitions, motifs)
  charge: 'de', // PARTS.charge : meuble posé en haut du cadre
  ct: 'or', // PARTS.tincture : couleur du meuble
  frame: 'parchemin', // PARTS.frame
  fx: 'aucun', // PARTS.fx : un id par niveau d'effet
  prestige: 'auto', // 'auto' | id de PRESTIGE
  medals: [], // ids de RULES, au plus MEDALS_MAX, sans doublon, dans l'ordre choisi
});
/** Clés du look qui désignent une pièce, et la sorte de PARTS correspondante. */
export const LOOK_KEYS = Object.freeze({ field: 'field', t1: 'tincture', t2: 'tincture', charge: 'charge', ct: 'tincture', frame: 'frame', fx: 'fx' });

/** Bannière par défaut (pièces libres seulement) : la même pour tous les profils non personnalisés. */
export function defaultLook(_name) {
  // le nom ne compte plus : une seule bannière de départ
  return { ...DEFAULT_LOOK, medals: [] };
}

const isPlain = (x) => !!x && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));

/**
 * Lecture commune de cleanLook et fixLook, élément par élément (migration v1 -> v2 comprise) :
 * une pièce absente, mal typée ou inconnue (fond ou effet retiré…) revient au défaut pour cette clé seulement ;
 * les clés en trop (pièces retirées de la v1, ou n'importe quoi d'autre) sont ignorées. Sortie : exactement les clés de DEFAULT_LOOK.
 * @param unlocked Set des droits (rightsOf), ou null (pas de contrôle de déblocage)
 * @param fix true : une pièce verrouillée revient au défaut, une médaille non atteinte est retirée ;
 *            false : elles sont listées dans { locked }
 */
function readLook(look, unlocked, fix) {
  const out = { v: LOOK_VERSION };
  const locked = [];
  for (const [k, kind] of Object.entries(LOOK_KEYS)) {
    let id = look[k];
    if (typeof id !== 'string' || !partOf(kind, id)) id = DEFAULT_LOOK[k];
    else if (unlocked && !owns(kind, id, unlocked)) {
      if (fix) id = DEFAULT_LOOK[k];
      else if (!locked.includes(`${kind}:${id}`)) locked.push(`${kind}:${id}`);
    }
    out[k] = id;
  }
  const pr = look.prestige;
  out.prestige = typeof pr === 'string' && Object.hasOwn(PRESTIGE_BY_ID, pr) ? pr : 'auto';
  const medals = [];
  for (const m of Array.isArray(look.medals) ? look.medals : []) {
    if (typeof m !== 'string' || !Object.hasOwn(RULE, m) || medals.includes(m)) continue;
    if (fix && unlocked && !unlocked.has(m)) continue;
    medals.push(m);
  }
  out.medals = medals.slice(0, MEDALS_MAX);
  if (!fix && unlocked) for (const m of out.medals) if (!unlocked.has(m)) locked.push(`medal:${m}`);
  return locked.length ? { locked } : out;
}

/**
 * Bannière reçue, validée (serveur, sauvegarde) : chaque pièce inconnue revient au défaut (migration v1),
 * médailles connues, sans doublon, MEDALS_MAX au plus (les suivantes sont coupées).
 * @param unlocked Set des droits (rightsOf : paliers atteints et droits acquis figés)
 * @returns le look v2 nettoyé ; null si look n'est pas un objet simple ;
 *          { locked: ['kind:id' | 'medal:id', …] } si une pièce gardée n'est pas débloquée ou une médaille pas atteinte
 */
export function cleanLook(look, unlocked = new Set()) {
  if (!isPlain(look)) return null;
  return readLook(look, unlocked ?? new Set(), false);
}

/**
 * Bannière affichable (ne rend jamais null) : comme cleanLook, mais une pièce verrouillée revient au défaut
 * et une médaille non atteinte est retirée.
 * @param unlocked Set des droits (rightsOf), ou null : paliers inconnus (adversaire en ligne…), le look est cru tel quel
 *        (le serveur l'a validé à l'écriture)
 */
export function fixLook(look, unlocked = null) {
  if (!isPlain(look)) return defaultLook();
  return readLook(look, unlocked, true);
}

/* ------------------------------------------------------------------ */
/* Niveau                                                              */
/* ------------------------------------------------------------------ */

/** Expérience : 100 par partie, 150 de plus par victoire, 200 par palier atteint. */
export const XP_GAME = 100;
export const XP_WIN = 150;
export const xpOf = (p) => (p?.games ?? 0) * XP_GAME + (p?.wins ?? 0) * XP_WIN + (p?.unlocks?.length ?? 0) * 200;

/** Niveau d'un profil : passer du niveau L au suivant demande 300 + 100 × L points. */
export function levelOf(p) {
  let xp = xpOf(p);
  let level = 1;
  while (xp >= 300 + 100 * level) {
    xp -= 300 + 100 * level;
    level++;
  }
  return { level, xp, need: 300 + 100 * level };
}

/** Bannière affichée : celle du profil, réparée pièce par pièce (fixLook), sinon la bannière par défaut. */
export function lookOf(name, profile = null) {
  const u = Array.isArray(profile?.unlocks) ? rightsOf(profile) : null;
  return profile?.look ? fixLook(profile.look, u) : defaultLook(name);
}
