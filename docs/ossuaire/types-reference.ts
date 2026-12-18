/**
 * OSSUAIRE — contrat partagé.
 *
 * Règle d'or : tout ce qui est dans RunState / MetaState est sérialisable en JSON.
 * Les définitions de contenu (qui peuvent porter des fonctions) sont référencées par id
 * et résolues via les registres de src/content/.
 * Voir docs/DESIGN.md pour les règles.
 */

// ───────────────────────────── Dés ─────────────────────────────

/** 1–6 = valeur normale, 0 = Joker (vaut n'importe quelle valeur, le moteur choisit la meilleure). */
export type FaceValue = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Traits de dés (DESIGN.md §2 et §9.4). v2 : echo, lunaire, givre, venin, ecorche.
 */
export type DieTrait =
  | 'ardent'
  | 'vitrail'
  | 'dore'
  | 'sanglant'
  | 'pierre'
  | 'echo'
  | 'lunaire'
  | 'givre'
  | 'venin'
  | 'ecorche';

export const DIE_TRAITS: DieTrait[] = ['ardent', 'vitrail', 'dore', 'sanglant', 'pierre', 'echo', 'lunaire', 'givre', 'venin', 'ecorche'];

export interface TraitDef {
  id: DieTrait;
  name: string;
  desc: string;
  /** Prix d'incrustation à la forge (avant remises). */
  forgePrice: number;
}

export type Rarity = 'common' | 'uncommon' | 'rare';

export interface DieDef {
  id: string;
  name: string;
  /** Exactement 6 faces, tirées uniformément. Le « truquage » passe par les faces répétées. */
  faces: FaceValue[];
  trait?: DieTrait;
  rarity: Rarity;
  price: number;
  desc: string;
  /** true = disponible dès le départ dans les tirages ; false = nécessite un déblocage. */
  unlockedByDefault: boolean;
}

/** Un dé possédé par le joueur. Les faces sont copiées : la forge peut les modifier. */
export interface DieInstance {
  uid: string;
  defId: string;
  faces: FaceValue[];
  trait?: DieTrait;
}

// ───────────────────────────── Combinaisons ─────────────────────────────

export type ComboKind =
  | 'one'
  | 'five'
  | 'triple'
  | 'quad'
  | 'quint'
  | 'sext'
  | 'lowStraight'
  | 'highStraight'
  | 'fullStraight'
  /** v2 : trois paires (6 dés), 750 points. */
  | 'threePairs'
  /** v2 : deux brelans (6 dés), 2500 points. */
  | 'twoTriples';

export const COMBO_KINDS: ComboKind[] = [
  'one',
  'five',
  'triple',
  'quad',
  'quint',
  'sext',
  'lowStraight',
  'highStraight',
  'fullStraight',
  'threePairs',
  'twoTriples',
];

export interface ComboDef {
  kind: ComboKind;
  name: string;
  /** Mult ajouté par occurrence au niveau 1. */
  baseMult: number;
  /** Ajoutés par occurrence pour chaque niveau au-delà de 1. */
  perLevelPoints: number;
  perLevelMult: number;
  desc: string;
}

export type ComboLevels = Record<ComboKind, number>;

/** Une combinaison trouvée dans une sélection de dés. */
export interface ScoredCombo {
  kind: ComboKind;
  /** Pour triple/quad/quint/sext/one/five : la valeur de face (1–6) effectivement comptée. */
  face?: number;
  /** Indices (dans le tableau de valeurs passé à findCombos) des dés utilisés. */
  dice: number[];
  /** Points et mult de la combinaison, niveaux inclus, AVANT traits et reliques. */
  points: number;
  mult: number;
}

/** Règles de score actives (malédictions, règle de biome). */
export interface ScoringRules {
  /** Faces qui ne marquent plus en combinaison isolée (ex. [5] pour la malédiction noFives). */
  disabledSingles: number[];
  /** Les suites ne comptent pas. */
  noStraights: boolean;
}

// ───────────────────────────── Reliques, runes ─────────────────────────────

/** Ce qu'un hook (relique, trait, rune) rapporte. Tout est optionnel. */
export interface ScoreDelta {
  points?: number;
  mult?: number;
  /** Multiplicateur appliqué au mult (appliqué à l'encaissement, après les additions). */
  xmult?: number;
  gold?: number;
  heal?: number;
  guard?: number;
  /** v2 : poison ajouté à l'ennemi (voir EnemyState.poison). */
  poison?: number;
  /** Texte court pour l'UI (ex. « +4 mult »). Défaut généré par le moteur si absent. */
  text?: string;
}

/** Évènement de score, consommé par l'UI pour animer le décompte. */
export interface ScoreEvent {
  /** Libellé de la source : nom de relique, « Brelan de 4 », « Dé ardent »… */
  source: string;
  kind: 'combo' | 'trait' | 'relic' | 'rune' | 'curse' | 'rule' | 'bank';
  points?: number;
  mult?: number;
  xmult?: number;
  text: string;
  /** uid de la relique ou du dé concerné, pour le faire réagir dans l'UI. */
  ref?: string;
}

export interface RelicInstance {
  uid: string;
  defId: string;
  /** Compteur libre pour les reliques qui grandissent (ex. +1 mult par Farkle). */
  counter: number;
}

/** Contexte passé aux hooks. Les hooks PEUVENT muter ctx.relic.counter, rien d'autre. */
export interface HookContext {
  run: RunState;
  combat: CombatState;
  relic: RelicInstance;
}

export interface RelicDef {
  id: string;
  name: string;
  rarity: Rarity;
  price: number;
  /** Description en français, ton sobre. Peut contenir {counter} remplacé par l'UI. */
  desc: string;
  unlockedByDefault: boolean;
  /** Une combinaison vient d'être mise de côté. `dice` = les dés en jeu qui la composent. */
  onCombo?: (ctx: HookContext, combo: ScoredCombo, dice: DieInPlay[]) => ScoreDelta | void;
  /** Encaissement, avant calcul des dégâts. */
  onBank?: (ctx: HookContext) => ScoreDelta | void;
  /** Farkle (après consommation éventuelle de la Grâce, si le Farkle est confirmé). */
  onBust?: (ctx: HookContext) => ScoreDelta | void;
  /** Début du tour du joueur, avant le premier lancer. */
  onTurnStart?: (ctx: HookContext) => ScoreDelta | void;
  onCombatStart?: (ctx: HookContext) => ScoreDelta | void;
  /** v2 : dés brûlants (les 6 dés ont marqué), juste avant la relance des 6. */
  onHotDice?: (ctx: HookContext) => ScoreDelta | void;
  /** Fin de combat gagné. Peut rapporter de l'or (gold) ou soigner (heal). */
  onCombatWon?: (ctx: HookContext) => ScoreDelta | void;
}

export type RuneId = string;

export interface RuneDef {
  id: RuneId;
  name: string;
  desc: string;
  price: number;
  rarity: Rarity;
  /** Utilisable seulement quand le combat est en phase 'selecting' (sauf mention contraire). */
  usableIn: CombatPhase[];
  /** Applique l'effet. Retourne un texte de log. Peut muter combat et run. */
  use: (run: RunState, combat: CombatState) => string;
}

// ───────────────────────────── Ennemis, malédictions ─────────────────────────────

export type CurseId = 'noFives' | 'sealedDie' | 'brittle' | 'halfMult' | 'noHotDice';

export interface CurseDef {
  id: CurseId;
  name: string;
  desc: string;
}

export type IntentKind = 'attack' | 'guard' | 'curse' | 'heal' | 'enrage' | 'multiAttack';

export interface Intent {
  kind: IntentKind;
  /** attack : dégâts ; multiAttack : dégâts par coup ; guard : bouclier ; heal : PV ; enrage : +force. */
  value: number;
  /** multiAttack : nombre de coups. */
  hits?: number;
  curse?: CurseId;
}

export type EnemyTier = 'normal' | 'elite' | 'boss';

/**
 * v2 : passifs d'ennemis (DESIGN.md §9.5). value selon le type :
 * thorns : PV perdus par le joueur à chaque encaissement (la Garde absorbe) ;
 * regen : % des PV max régénérés au début du tour de l'ennemi ;
 * armored : % de réduction des dégâts de chaque encaissement ;
 * vampiric : % des dégâts infligés au joueur que l'ennemi récupère en PV ;
 * hexer : tous les `value` tours ennemis, pose une malédiction aléatoire en plus de son intention ;
 * evasive : % de réduction du PREMIER encaissement du combat.
 */
export type EnemyPassiveKind = 'thorns' | 'regen' | 'armored' | 'vampiric' | 'hexer' | 'evasive';

export interface EnemyPassive {
  kind: EnemyPassiveKind;
  value: number;
}

/** v2 : seconde phase d'un boss, déclenchée une fois quand ses PV passent sous atHpPct. */
export interface BossPhaseDef {
  /** Seuil en fraction des PV max (ex. 0.5). */
  atHpPct: number;
  /** Texte d'annonce (« Le Roi des os se relève, couronné de flammes. »). */
  text: string;
  /** Remplace le pattern ; intentIndex repart à 0. */
  pattern: Intent[];
  /** Malédiction permanente pour la suite du combat (optionnel). */
  curse?: CurseId;
  /** Passif ajouté ou remplacé (optionnel). */
  passive?: EnemyPassive;
  /** Bouclier immédiat au changement de phase (optionnel). */
  shield?: number;
}

export type EliteAffixId = 'blinde' | 'vampire' | 'epineux' | 'enrage' | 'maudit';

/** v2 : affixe d'élite tiré au sort à l'entrée du nœud (DESIGN.md §9.5). Interprété par le moteur. */
export interface EliteAffixDef {
  id: EliteAffixId;
  name: string;
  desc: string;
  /** Multiplicateur de PV (blinde). */
  hpMult?: number;
  /** Passif accordé (vampire, epineux). */
  passive?: EnemyPassive;
  /** Force gagnée à chaque tour ennemi (enrage). */
  strengthPerTurn?: number;
  /** Pose une malédiction aléatoire à chaque tour ennemi en plus de son intention (maudit). */
  curseEveryTurn?: boolean;
}

export interface EnemyDef {
  id: string;
  name: string;
  tier: EnemyTier;
  hp: number;
  /** Intentions jouées en boucle, dans l'ordre. */
  pattern: Intent[];
  gold: [number, number];
  cendres: number;
  desc: string;
  /** Glyphe/emoji ou courte chaîne servant de portrait provisoire. */
  glyph: string;
  /** v2 : passif permanent. */
  passive?: EnemyPassive;
  /** v2 : boss uniquement, seconde phase. */
  phase2?: BossPhaseDef;
}

export interface EnemyState {
  defId: string;
  hp: number;
  maxHp: number;
  /** Bouclier : absorbe les dégâts du joueur, retombe à 0 au début du tour de l'ennemi. */
  shield: number;
  /** Bonus de dégâts permanents (enrage). */
  strength: number;
  intentIndex: number;
  /** v2 : poison. Au début du tour de l'ennemi : perd 1,5 % de ses PV max par poison (min 1 PV par poison), puis poison − 1. */
  poison: number;
  /** v2 : 1, ou 2 après la bascule de phase d'un boss. */
  phase: 1 | 2;
  /** v2 : affixe d'élite éventuel. */
  affix: EliteAffixId | null;
  /** v2 : passif effectif (déf, affixe ou phase 2). */
  passive: EnemyPassive | null;
  /** v2 : nombre de tours ennemis joués (pour hexer). */
  turnsPlayed: number;
}

// ───────────────────────────── Biomes ─────────────────────────────

/** v2 : 9 biomes sur 4 tiers (tier 4 = le Puits, biome final court). */
export type BiomeId =
  | 'catacombes'
  | 'carrieres'
  | 'egouts'
  | 'scriptorium'
  | 'jardins'
  | 'clocher'
  | 'forteresse'
  | 'cathedrale'
  | 'puits';

export interface BiomeRuleDef {
  id: string;
  name: string;
  desc: string;
  /** Malédiction permanente pendant tous les combats du biome (optionnel). */
  curse?: CurseId;
  /** Ajustement des règles de score (optionnel). */
  scoring?: Partial<ScoringRules>;
  /** Bonus/malus appliqué à chaque combo mis de côté dans ce biome (optionnel). */
  onCombo?: (combo: ScoredCombo) => ScoreDelta | void;
}

export interface BiomeDef {
  id: BiomeId;
  name: string;
  tier: 1 | 2 | 3 | 4;
  desc: string;
  rule?: BiomeRuleDef;
  enemies: { normal: string[]; elite: string[]; boss: string };
  /** Biomes proposés ensuite (vide au tier 4). */
  next: BiomeId[];
  /** Couleur d'ambiance (hex) utilisée par l'UI pour teinter l'écran. */
  tint: string;
}

// ───────────────────────────── Combat ─────────────────────────────

export type CombatPhase =
  /** Le joueur choisit des dés sur la table. */
  | 'selecting'
  /** Farkle confirmé : l'UI affiche, puis appelle acknowledgeBust(). */
  | 'busted'
  /** v2, tripot uniquement : la mise est perdue (Farkle ou encaissement sous la cible). Pas une défaite de run. */
  | 'wagerLost'
  /** L'ennemi va jouer : l'UI appelle runEnemyTurn() (après une petite pause). */
  | 'enemyTurn'
  | 'won'
  | 'lost';

export interface DieInPlay {
  /** Index dans run.dice (stable pendant le combat). */
  slot: number;
  value: FaceValue;
  /**
   * table : sur la table, disponible ; held : sélectionné par le joueur dans ce lancer ;
   * set : mis de côté plus tôt dans ce tour ; sealed : scellé par malédiction (hors jeu ce tour).
   */
  state: 'table' | 'held' | 'set' | 'sealed';
  /** Incrémenté à chaque fois que ce dé est relancé (clé d'animation pour l'UI). */
  rollId: number;
}

export interface TurnState {
  points: number;
  mult: number;
  /** Produit des xmult accumulés (appliqués à l'encaissement). */
  xmult: number;
  combos: ScoredCombo[];
  /** slots des dés vitrail ayant marqué ce tour. */
  vitrailScored: number[];
  /** v2 : slots des dés à trait venin ayant déjà empoisonné ce tour (une fois par tour et par dé). */
  veninScored?: number[];
  /** Nombre de lancers dans ce tour (1 = premier lancer). */
  rolls: number;
  hotDice: number;
  graceUsed: boolean;
}

export interface CombatLogEntry {
  text: string;
  tone: 'neutral' | 'good' | 'bad' | 'enemy';
}

export interface CombatState {
  enemy: EnemyState;
  dice: DieInPlay[];
  phase: CombatPhase;
  turn: TurnState;
  turnNumber: number;
  playerGuard: number;
  /** Grâces restantes pour ce combat (Tactique). */
  grace: number;
  /** Malédictions actives pendant le tour courant du joueur. */
  activeCurses: CurseId[];
  /** Malédictions posées par l'ennemi, qui s'activeront au prochain tour du joueur. */
  pendingCurses: CurseId[];
  /** Évènements de score du dernier appel (vidé à chaque action). L'UI les anime. */
  lastEvents: ScoreEvent[];
  /** Dégâts infligés lors du dernier encaissement (null sinon). */
  lastDamage: number | null;
  /** Dégâts subis lors du dernier tour ennemi (null sinon). */
  lastEnemyHit: number | null;
  log: CombatLogEntry[];
  /** slots des dés vitrail ayant marqué pendant tout le combat (test de bris en fin de combat). */
  vitrailUsed: number[];
  /** Dégâts totaux infligés, pour les stats. */
  totalDamage: number;
  /** v2 : tripot. Non null = partie de taverne : pas de tour ennemi, un seul tour joueur. */
  wager: { stake: number; target: number } | null;
  /** v2 : nombre d'encaissements faits dans ce combat (evasive). */
  banks: number;
  /** v2 : texte d'annonce de bascule de phase du boss lors de la dernière action (null sinon), pour l'UI. */
  phaseShift: string | null;
}

/** Aperçu de la sélection courante (dés `held`). */
export interface HeldPreview {
  /** true si tous les dés held forment des combinaisons valides (et au moins un dé held). */
  valid: boolean;
  combos: ScoredCombo[];
  /** Points/mult qu'ajouterait la sélection (base + niveaux, hors reliques). */
  points: number;
  mult: number;
  /** Indices (slots) des dés held qui ne marquent pas — l'UI peut les signaler. */
  deadSlots: number[];
}

// ───────────────────────────── Carte ─────────────────────────────

/** v2 : cursed (coffre maudit), sanctuary (sanctuaire), gamble (tripot). */
export type NodeKind =
  | 'combat'
  | 'elite'
  | 'shop'
  | 'forge'
  | 'event'
  | 'treasure'
  | 'boss'
  | 'cursed'
  | 'sanctuary'
  | 'gamble';

export interface MapNode {
  id: string;
  row: number;
  /** Colonne 0..2 (position horizontale). */
  col: number;
  kind: NodeKind;
  /** ids des nœuds de la rangée suivante accessibles depuis celui-ci. */
  next: string[];
  visited: boolean;
  /** Pour combat/elite/boss : id de l'ennemi pré-tiré. */
  enemyId?: string;
  /** Pour event : id de l'évènement pré-tiré. */
  eventId?: string;
  /** v2, elite : affixe pré-tiré. */
  affix?: EliteAffixId;
}

export interface MapState {
  biome: BiomeId;
  nodes: MapNode[];
  /** Nombre de rangées (boss inclus). */
  rows: number;
}

// ───────────────────────────── Boutique, récompenses, évènements ─────────────────────────────

export type OfferKind = 'relic' | 'die' | 'rune' | 'grimoire' | 'fiole' | 'scroll';

export type ScrollKind = 'brutalite' | 'tactique' | 'survie';

export interface Offer {
  kind: OfferKind;
  /** relic/die/rune : id de déf ; grimoire : ComboKind ; scroll : ScrollKind ; fiole : 'fiole'. */
  refId: string;
  price: number;
  sold: boolean;
}

export interface ShopState {
  offers: Offer[];
  rerollCost: number;
}

export interface RewardState {
  gold: number;
  interest: number;
  cendres: number;
  /** Choix 1 parmi N (prix ignoré). Vide si aucun. */
  choices: Offer[];
  /** Choix de parchemin (élite). */
  scrollChoices: ScrollKind[];
  /** true quand le choix principal a été fait ou passé. */
  choiceDone: boolean;
  scrollDone: boolean;
  /** Dés vitrail brisés en fin de combat (noms), pour l'affichage. */
  broken: string[];
  /**
   * Si l'offre choisie est un dé, le joueur doit choisir quel dé remplacer :
   * l'offre est mise ici en attente de chooseDieReplacement().
   */
  pendingDie?: Offer;
}

export interface EventChoiceDef {
  label: string;
  /** Conséquence en clair, affichée sous le bouton. */
  hint: string;
  available?: (run: RunState) => boolean;
  /** Applique l'effet et retourne le texte de résultat. rng fourni par le moteur. */
  apply: (run: RunState, rng: Rng) => string;
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  choices: EventChoiceDef[];
}

export interface EventState {
  eventId: string;
  /** Texte de résultat une fois un choix fait (null avant). */
  result: string | null;
}

export interface ForgeState {
  /** Nombre d'opérations déjà faites ici (le prix monte). */
  uses: number;
  /** v2 : 3 traits proposés à l'incrustation dans cette forge. */
  traitOffers: DieTrait[];
}

/** v2 : coffre maudit. Une relique rare contre une malédiction de run. */
export interface CursedState {
  offer: Offer;
  /** Id de RunCurseDef tirée. */
  curseId: string;
  /** null = pas encore décidé. */
  taken: boolean | null;
}

/** v2 : sanctuaire, un seul choix parmi soin / purification / fiole. */
export type SanctuaryChoice = 'heal' | 'purge' | 'fiole';
export interface SanctuaryState {
  used: SanctuaryChoice | null;
  /** Texte de résultat. */
  result: string | null;
}

/** v2 : tripot, choix de la mise avant la partie de taverne. */
export interface GambleState {
  /** Mises possibles (or). */
  stakes: number[];
  /** Points à atteindre en un seul tour (encaissement ≥ cible) pour gagner 2× la mise. */
  target: number;
  /** Résultat de la dernière partie (null avant). */
  result: 'won' | 'lost' | null;
  lastStake: number;
}

// ───────────────────────────── v2 : héritages, cercles, malédictions de run ─────────────────────────────

/** Modificateurs de run cumulés (héritage + cercle). Valeurs neutres dans defaultRunMods(). */
export interface RunMods {
  /** Remise sur la forge (0..1). */
  forgeDiscount: number;
  /** Plafond des intérêts (défaut 5). */
  interestCap: number;
  /** PV soignés à chaque encaissement. */
  healOnBank: number;
  /** Remise sur les runes (0..1). */
  runeDiscount: number;
  /** Multiplicateur des prix de boutique (1 = normal). */
  shopPriceMult: number;
  /** Multiplicateur de PV des ennemis. */
  enemyHpMult: number;
  /** Bonus de dégâts ajouté à chaque attaque ennemie (par coup). */
  enemyAttackBonus: number;
  /** Élites supplémentaires imposées par carte. */
  extraElites: number;
  /** PV perdus à chaque Farkle (en plus de brittle). */
  bustDamage: number;
  /** Malédiction permanente dans tous les combats (null = aucune). */
  permanentCurse: CurseId | null;
  /** Grâces supplémentaires par combat. */
  graceBonus: number;
  /** Multiplicateur des cendres gagnées. */
  cendresMult: number;
  /** Mult de base ajouté à chaque tour (s'ajoute à la Brutalité). */
  baseMult: number;
}

export interface HeritageDef {
  id: string;
  name: string;
  /** Une phrase de fiction. */
  flavor: string;
  /** Effets exacts, en clair. */
  desc: string;
  unlockedByDefault: boolean;
  /** Exactement 6 ids de dés. */
  dice: string[];
  relics: string[];
  runes: string[];
  hpDelta: number;
  goldDelta: number;
  fiolesDelta: number;
  mods: Partial<RunMods>;
}

/** Cercle de difficulté. CERCLES[0] = aucun. Les mods des cercles 1..n se cumulent. */
export interface CercleDef {
  level: number;
  name: string;
  desc: string;
  mods: Partial<RunMods>;
  /** Écart de fioles (max et charges) au départ de la run, cumulé sur les cercles 1..n (ex. −1). */
  fiolesDelta?: number;
}

export type RunCurseKind = 'bustDamage' | 'enemyStrength' | 'noFiole' | 'halfGold' | 'sealed';

/** Malédiction de run (coffre maudit), active pendant N combats gagnés. */
export interface RunCurseDef {
  id: string;
  name: string;
  desc: string;
  kind: RunCurseKind;
  value: number;
  /** Nombre de combats gagnés avant qu'elle se lève. */
  combats: number;
}

export interface RunCurse {
  defId: string;
  combatsLeft: number;
}

// ───────────────────────────── Run ─────────────────────────────

export type RunPhase =
  | 'map'
  | 'combat'
  | 'reward'
  | 'shop'
  | 'forge'
  | 'event'
  | 'treasure'
  | 'cursed'
  | 'sanctuary'
  | 'gamble'
  /** Fin de biome : le Passeur (dépôt des cendres + choix du biome suivant). */
  | 'passeur'
  | 'victory'
  | 'defeat';

export interface RunStats {
  combatsWon: number;
  elitesWon: number;
  bossesWon: number;
  busts: number;
  bestHit: number;
  totalDamage: number;
  hotDice: number;
  /** Cendres déposées chez le Passeur pendant la run. */
  cendresDeposited: number;
  /** Cendres portées au moment de la fin de run : déposées d'office (victoire) ou perdues (mort). */
  cendresAtEnd: number;
}

export interface RunState {
  seed: number;
  /** État interne du RNG (mis à jour à chaque tirage). */
  rngState: number;
  /** Compteur pour générer des uid uniques. */
  uidCounter: number;

  hp: number;
  maxHp: number;
  gold: number;
  /** Cendres portées sur soi (perdues à la mort). */
  cendres: number;
  fioles: { charges: number; max: number };

  /** Les dés du joueur (6 normalement ; un dé brisé est remplacé). */
  dice: DieInstance[];
  /** Max 5 emplacements. */
  relics: RelicInstance[];
  relicSlots: number;
  /** Max runeSlots runes. */
  runes: RuneId[];
  runeSlots: number;

  comboLevels: ComboLevels;
  scrolls: Record<ScrollKind, number>;

  /** Index du biome courant dans biomePath (0..2). */
  biomeIndex: number;
  biomePath: BiomeId[];
  map: MapState;
  currentNodeId: string | null;

  phase: RunPhase;
  combat: CombatState | null;
  reward: RewardState | null;
  shop: ShopState | null;
  event: EventState | null;
  forge: ForgeState | null;
  /** Pour treasure : l'offre de relique révélée. */
  treasure: Offer | null;
  /** v2 */
  cursed: CursedState | null;
  sanctuary: SanctuaryState | null;
  gamble: GambleState | null;

  /** v2 : héritage choisi (id HeritageDef). */
  heritage: string;
  /** v2 : cercle de difficulté (0 = aucun). */
  cercle: number;
  /** v2 : modificateurs cumulés héritage + cercles, figés au départ. */
  mods: RunMods;
  /** v2 : malédictions de run actives (coffres maudits). */
  runCurses: RunCurse[];
  /** v2 : ce qui a été vu pendant la run (codex), fusionné dans la méta en fin de run et chez le Passeur. */
  seen: { relics: string[]; dice: string[]; enemies: string[] };

  stats: RunStats;
  /** Ids de contenu tirables pendant cette run (défauts + déblocages), figés au départ. */
  pool: { relics: string[]; dice: string[]; runes: string[] };
}

// ───────────────────────────── Méta ─────────────────────────────

export interface UnlockDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  /** Déblocages requis avant (ids). */
  requires?: string[];
  /** Ce que ça débloque : défs ajoutées aux tirages, ou bonus de départ. */
  grants:
    | { kind: 'relic'; id: string }
    | { kind: 'die'; id: string }
    | { kind: 'rune'; id: string }
    | { kind: 'heritage'; id: string }
    | { kind: 'biome'; id: BiomeId }
    | { kind: 'startBonus'; bonus: 'fiole' | 'gold' | 'hp' | 'startDie' | 'runeSlot' | 'relicSlot'; amount: number; dieId?: string };
}

export interface MetaState {
  /** v2 : migration depuis 1 par fusion avec les défauts. */
  version: 2;
  /** Cendres déposées (banque permanente). */
  cendresBank: number;
  unlocked: string[];
  runs: number;
  wins: number;
  /** Meilleur biome atteint (index 0..2, 3 = victoire). */
  bestDepth: number;
  bestHit: number;
  /** v2 : plus haut cercle débloqué (gagner au cercle n débloque n + 1, max 8). */
  cercleMax: number;
  /** v2 : victoires par héritage (id → nombre). */
  heritageWins: Record<string, number>;
  /** v2 : codex, ids déjà rencontrés. */
  seen: { relics: string[]; dice: string[]; enemies: string[] };
}

/** v2 : options de départ d'une run. */
export interface NewRunOpts {
  seed?: number;
  heritage?: string;
  cercle?: number;
  /** Biome d'entrée (tier 1), s'il est débloqué. */
  startBiome?: BiomeId;
}

// ───────────────────────────── RNG ─────────────────────────────

/** RNG déterministe. Voir core/rng.ts. */
export interface Rng {
  /** Flottant dans [0, 1). */
  next(): number;
  /** Entier dans [min, max] inclus. */
  int(min: number, max: number): number;
  pick<T>(arr: readonly T[]): T;
  shuffle<T>(arr: T[]): T[];
  chance(p: number): boolean;
}
