// Armoiries et déblocages (module pur, utilisé par l'app et par le Worker, copié en worker/unlocks.js).
//  - RULES : paliers et exploits (trophées, parties, victoires, bots, campagne, exploits de jeu) ; chacun est
//    aussi une médaille, qu'on peut épingler sous sa bannière ;
//  - PARTS : ce qui compose la bannière (forme d'écu, fond, couleurs, meuble, cadre, décor, ornement de la tête,
//    effet animé) ; une pièce avec need ne s'utilise qu'une fois ce palier atteint ;
//  - factsOf(rows, extra) : les chiffres d'un profil, d'après ses parties (mêmes lignes que la fiche du Worker) ;
//  - unlockedOf(facts) : paliers atteints ; cleanLook(look, unlocked) : armoiries validées (null si refusées).

export const UNLOCK_RULES = 1; // version : un changement fait recalculer les paliers de tous les profils

/** Paliers et exploits. metric : clé de factsOf ; goal : seuil (>=). group : rubrique d'affichage. */
export const RULES = [
  // trophées (record atteint : un palier ne se reperd pas)
  { id: 'tr350', group: 'trophees', metric: 'peak', goal: 350, label: '350 trophées' },
  { id: 'tr400', group: 'trophees', metric: 'peak', goal: 400, label: '400 trophées' },
  { id: 'tr450', group: 'trophees', metric: 'peak', goal: 450, label: '450 trophées' },
  { id: 'tr500', group: 'trophees', metric: 'peak', goal: 500, label: '500 trophées' },
  { id: 'tr600', group: 'trophees', metric: 'peak', goal: 600, label: '600 trophées' },
  { id: 'tr700', group: 'trophees', metric: 'peak', goal: 700, label: '700 trophées' },
  { id: 'tr800', group: 'trophees', metric: 'peak', goal: 800, label: '800 trophées' },
  { id: 'tr1000', group: 'trophees', metric: 'peak', goal: 1000, label: '1 000 trophées' },
  // parties et victoires
  { id: 'g5', group: 'parties', metric: 'games', goal: 5, label: '5 parties', desc: 'Terminer 5 parties.' },
  { id: 'g10', group: 'parties', metric: 'games', goal: 10, label: '10 parties', desc: 'Terminer 10 parties.' },
  { id: 'g25', group: 'parties', metric: 'games', goal: 25, label: '25 parties', desc: 'Terminer 25 parties.' },
  { id: 'g50', group: 'parties', metric: 'games', goal: 50, label: '50 parties', desc: 'Terminer 50 parties.' },
  { id: 'g100', group: 'parties', metric: 'games', goal: 100, label: '100 parties', desc: 'Terminer 100 parties.' },
  { id: 'w1', group: 'parties', metric: 'wins', goal: 1, label: 'Première victoire', desc: 'Gagner une partie.' },
  { id: 'w10', group: 'parties', metric: 'wins', goal: 10, label: '10 victoires', desc: 'Gagner 10 parties.' },
  { id: 'w25', group: 'parties', metric: 'wins', goal: 25, label: '25 victoires', desc: 'Gagner 25 parties.' },
  { id: 'w50', group: 'parties', metric: 'wins', goal: 50, label: '50 victoires', desc: 'Gagner 50 parties.' },
  // bots
  { id: 'b1', group: 'bots', metric: 'botWins', goal: 1, label: 'Dompteur', desc: 'Gagner une partie contre un bot.' },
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
  { id: 'x-turn3000', group: 'exploits', metric: 'bestTurn', goal: 3000, label: 'Coup de tonnerre', desc: 'Encaisser 3 000 points en un tour.' },
  { id: 'x-hot', group: 'exploits', metric: 'hot', goal: 10, label: 'Mains chaudes', desc: 'Faire marquer les six dés 10 fois.' },
  { id: 'x-clean', group: 'exploits', metric: 'cleanWins', goal: 1, label: 'Sans faute', desc: 'Gagner sans un seul tour à vide.' },
  { id: 'x-streak3', group: 'exploits', metric: 'streak', goal: 3, label: 'Trois d’affilée', desc: 'Gagner 3 parties de suite.' },
  { id: 'x-table5', group: 'exploits', metric: 'bigWins', goal: 1, label: 'Roi de la tablée', desc: 'Gagner une partie à 5 joueurs ou plus.' },
  { id: 'x-crush', group: 'exploits', metric: 'crushWins', goal: 1, label: 'Écrasant', desc: 'Gagner avec au moins le double de chaque adversaire.' },
  { id: 'x-powers5', group: 'exploits', metric: 'powersWins', goal: 5, label: 'Maître des pouvoirs', desc: 'Gagner 5 parties avec pouvoirs.' },
  { id: 'x-tdb5', group: 'exploits', metric: 'tdb', goal: 5, label: 'Bonne oreille', desc: 'Dire « Trou de bite » le premier 5 fois.' },
  { id: 'x-fion5', group: 'exploits', metric: 'fion', goal: 5, label: 'Crieur de fion', desc: 'Dire « Fion » le premier 5 fois.' },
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
 * Pièces des armoiries, par sorte. need : palier qui les débloque (sans need : libre).
 * Couleurs (émaux) : métaux, couleurs, fourrures (motif) ; le rendu est dans js/ui/arms.js.
 */
export const PARTS = {
  shape: [
    { id: 'classique', label: 'Classique' },
    { id: 'francais', label: 'Français' },
    { id: 'rond', label: 'Rondache', need: 'w25' },
    { id: 'ogive', label: 'Ogive', need: 'x-clean' },
    { id: 'losange', label: 'Losange', need: 'x-crush' },
    { id: 'echancre', label: 'Échancré', need: 'tr600' },
  ],
  field: [
    { id: 'plein', label: 'Plein' },
    { id: 'parti', label: 'Parti' },
    { id: 'coupe', label: 'Coupé' },
    { id: 'fasce', label: 'Rayé' },
    { id: 'pale', label: 'Palé' },
    { id: 'cercle', label: 'Cercle', need: 'w1' },
    { id: 'echiquete', label: 'Carreaux', need: 'g5' },
    { id: 'tranche', label: 'Tranché', need: 'g10' },
    { id: 'ecartele', label: 'Écartelé', need: 'tr350' },
    { id: 'losange', label: 'Losangé', need: 'b10' },
    { id: 'chevron', label: 'Chevron', need: 'c-boss' },
    { id: 'gironne', label: 'Gironné', need: 'x-turn1500' },
    { id: 'bordure', label: 'Bordure', need: 'x-table5' },
    { id: 'onde', label: 'Ondé', need: 'x-fion5' },
    { id: 'croix', label: 'Croix', need: 'w10' },
    { id: 'rayons', label: 'Rayonnant', need: 'tr1000' },
    { id: 'damas', label: 'Damassé', need: 'tr450' },
    { id: 'etoiles', label: 'Ciel étoilé', need: 'c-act' },
    { id: 'constellations', label: 'Constellations', need: 'c-won' },
    { id: 'firmament', label: 'Firmament', need: 'c-heroic' },
    { id: 'marbre', label: 'Marbre veiné d’or', need: 'x-clean' },
    { id: 'vitrail', label: 'Vitrail', need: 'x-powers5' },
    { id: 'dore', label: 'Feuille d’or', need: 'tr700' },
    { id: 'gemmes', label: 'Gemmes serties', need: 'x-turn3000' },
  ],
  tincture: [
    { id: 'or', label: 'Or' },
    { id: 'argent', label: 'Argent' },
    { id: 'gueules', label: 'Gueules' },
    { id: 'azur', label: 'Azur' },
    { id: 'sinople', label: 'Sinople' },
    { id: 'sable', label: 'Sable' },
    { id: 'pourpre', label: 'Pourpre', need: 'tr400' },
    { id: 'tenne', label: 'Orangé', need: 'b25' },
    { id: 'hermine', label: 'Hermine', need: 'g25' },
    { id: 'vair', label: 'Vair', need: 'c-act' },
  ],
  charge: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'lys', label: 'Lys' },
    { id: 'etoile', label: 'Étoile' },
    { id: 'de', label: 'Dé' },
    { id: 'coeur', label: 'Cœur' },
    { id: 'chope', label: 'Chope', need: 'g10' },
    { id: 'cle', label: 'Clé', need: 'b1' },
    { id: 'hache', label: 'Hache', need: 'c-fight' },
    { id: 'epee', label: 'Épée', need: 'w10' },
    { id: 'croissant', label: 'Croissant', need: 'x-powers5' },
    { id: 'cor', label: 'Cor', need: 'x-tdb5' },
    { id: 'couronne', label: 'Couronne', need: 'tr450' },
    { id: 'tour', label: 'Tour', need: 'g50' },
    { id: 'soleil', label: 'Soleil', need: 'x-turn1000' },
    { id: 'capybara', label: 'Capybara', need: 'b3' },
  ],
  frame: [
    { id: 'parchemin', label: 'Parchemin' },
    { id: 'chene', label: 'Chêne' },
    { id: 'cuir', label: 'Cuir clouté', need: 'w1' },
    { id: 'fer', label: 'Fer forgé', need: 'x-streak3' },
    { id: 'bronze', label: 'Bronze', need: 'g25' },
    { id: 'givre', label: 'Givre', need: 'b10' },
    { id: 'or', label: 'Or', need: 'g50' },
    { id: 'braise', label: 'Fer de braise', need: 'x-hot' },
    { id: 'runique', label: 'Runique', need: 'c-won' },
    { id: 'royal', label: 'Royal', need: 'tr1000' },
  ],
  decor: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'chateau', label: 'Château' },
    { id: 'moulin', label: 'Moulin' },
    { id: 'lune', label: 'Clair de lune', need: 'tr600' },
    { id: 'dragon', label: 'Dragon', need: 'c-boss' },
    { id: 'foret', label: 'Forêt aux lucioles', need: 'b3' },
    { id: 'tournoi', label: 'Tournoi', need: 'tr500' },
    { id: 'port', label: 'Port et phare', need: 'x-crush' },
    { id: 'cathedrale', label: 'Cathédrale', need: 'c-fight' },
    { id: 'montagnes', label: 'Cimes et aurore', need: 'x-tdb5' },
    { id: 'cite', label: 'Cité d’or', need: 'x-turn1000' },
  ],
  crown: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'lauriers', label: 'Lauriers', need: 'w50' },
    { id: 'rayons', label: 'Gloire', need: 'g100' },
    { id: 'couronne', label: 'Couronne', need: 'tr800' },
    { id: 'ailes', label: 'Ailes', need: 'c-heroic' },
  ],
  fx: [
    { id: 'aucun', label: 'Aucun' },
    { id: 'halo', label: 'Halo d’or', need: 'tr500' },
    { id: 'braises', label: 'Braises', need: 'g100' },
    { id: 'flammes', label: 'Flammes', need: 'tr700' },
    { id: 'arcane', label: 'Arcanes', need: 'c-won' },
    { id: 'eclairs', label: 'Éclairs', need: 'x-turn3000' },
  ],
};
/** Bannière de départ commune : écu classique de gueules plein, un dé d'or, cadre de parchemin. */
export const DEFAULT_LOOK = Object.freeze({ v: 1, shape: 'classique', field: 'plein', t1: 'gueules', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: [] });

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
  { id: 'mage', label: 'Mage', need: 'w1' },
  { id: 'viking', label: 'Viking', need: 'g5' },
  { id: 'pirate', label: 'Pirate', need: 'b1' },
  { id: 'medecin', label: 'Médecin', need: 'g10' },
  { id: 'druide', label: 'Druide', need: 'c-fight' },
  { id: 'alchimiste', label: 'Alchimiste', need: 'x-turn1000' },
  { id: 'barbare', label: 'Barbare', need: 'w10' },
  { id: 'mousquetaire', label: 'Mousquetaire', need: 'x-streak3' },
  { id: 'eveque', label: 'Évêque', need: 'c-act' },
  { id: 'erudit', label: 'Érudit', need: 'g25' },
  { id: 'ombre', label: 'Ombre', need: 'x-clean' },
  { id: 'roi', label: 'Roi', need: 'tr500' },
];
const HEAD_NEED = Object.fromEntries(HEAD_UNLOCKS.map((h) => [h.id, h.need ?? null]));
export const FREE_HEADS = HEAD_UNLOCKS.filter((h) => !h.need).map((h) => h.id);
/** Palier qui débloque une tête (null : libre). */
export const headNeed = (id) => HEAD_NEED[id] ?? null;
/** Tête utilisable avec ces paliers ? */
export const ownsHead = (id, unlocked) => id in HEAD_NEED && (!HEAD_NEED[id] || unlocked.has(HEAD_NEED[id]));

export const PART_KINDS = Object.keys(PARTS);
const PART = Object.fromEntries(PART_KINDS.map((k) => [k, Object.fromEntries(PARTS[k].map((p) => [p.id, p]))]));
export const partOf = (kind, id) => PART[kind]?.[id] ?? null;
export const MEDALS_MAX = 3;

/** Ce que débloque un palier : [{kind, id, label}]. */
export function rewardsOf(ruleId) {
  const out = [];
  for (const k of PART_KINDS) for (const p of PARTS[k]) if (p.need === ruleId) out.push({ kind: k, id: p.id, label: p.label });
  for (const h of HEAD_UNLOCKS) if (h.need === ruleId) out.push({ kind: 'head', id: h.id, label: h.label });
  return out;
}

/** Pièce utilisable avec ces paliers ? */
export const owns = (kind, id, unlocked) => {
  const p = partOf(kind, id);
  return !!p && (!p.need || unlocked.has(p.need));
};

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
/* Armoiries                                                           */
/* ------------------------------------------------------------------ */

const BASE = (kind) => PARTS[kind].filter((p) => !p.need);
const METALS = ['or', 'argent'];

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s ?? '').toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

/** Armoiries par défaut (pièces libres seulement) : une seule bannière, la même pour tous les profils non personnalisés. */
export function defaultLook(_name) {
  // la même bannière pour tous tant que le profil n'a pas choisi la sienne (le nom ne compte plus)
  return { ...DEFAULT_LOOK, medals: [] };
}

const FIELDS = { shape: 'shape', field: 'field', t1: 'tincture', t2: 'tincture', charge: 'charge', ct: 'tincture', frame: 'frame', decor: 'decor', crown: 'crown', fx: 'fx' };

/**
 * Armoiries reçues, validées : pièces connues et débloquées, médailles atteintes (3 au plus, sans doublon).
 * @param unlocked Set des paliers atteints
 * @returns l'objet nettoyé, ou null (look absent ou invalide) ; { locked: [...] } si une pièce n'est pas débloquée
 */
export function cleanLook(look, unlocked = new Set()) {
  if (!look || typeof look !== 'object' || Array.isArray(look)) return null;
  const out = { v: 1 };
  const locked = [];
  for (const [k, kind] of Object.entries(FIELDS)) {
    const id = look[k];
    if (typeof id !== 'string' || !partOf(kind, id)) return null;
    if (!owns(kind, id, unlocked)) locked.push(`${kind}:${id}`);
    out[k] = id;
  }
  const medals = look.medals ?? [];
  if (!Array.isArray(medals) || medals.length > MEDALS_MAX) return null;
  out.medals = [];
  for (const m of medals) {
    if (typeof m !== 'string' || !RULE[m]) return null;
    if (!unlocked.has(m)) locked.push(`medal:${m}`);
    if (!out.medals.includes(m)) out.medals.push(m);
  }
  return locked.length ? { locked } : out;
}

/* ------------------------------------------------------------------ */
/* Niveau                                                              */
/* ------------------------------------------------------------------ */

/** Expérience : 100 par partie, 150 de plus par victoire, 200 par palier atteint. */
export const xpOf = (p) => (p?.games ?? 0) * 100 + (p?.wins ?? 0) * 150 + (p?.unlocks?.length ?? 0) * 200;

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

/** Armoiries affichées : celles du profil si elles sont valides, sinon celles du nom. */
export function lookOf(name, profile = null) {
  const l = profile?.look;
  if (l && typeof l === 'object' && !l.locked && cleanLook(l, new Set(profile.unlocks ?? []))?.v) return l;
  return defaultLook(name);
}
