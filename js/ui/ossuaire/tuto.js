// L'Ossuaire, tutos : des cartes qu'on feuillette à la première rencontre de chaque chose (contrat v2 UX, rôle tuto).
//
//   maybe(core, key) → boolean   montre le tuto key s'il n'a jamais été vu, si les tutos ne sont pas coupés et si
//                                aucune autre feuille n'est ouverte ; le marque vu. false sinon (rien n'est marqué
//                                quand une feuille est déjà ouverte : on retentera au prochain moment calme).
//   show(core, key) → boolean    le montre de force (menu « Revoir les tutos »), même tutos coupés ; le marque vu.
//   reset()                      tout redevient à voir, et les tutos sont rallumés.
//   setOff(bool), isOff()        coupés ou non. En mode test (?test=1), ils sont coupés d'office, sauf avec ?tuto=1.
//   isSeen(key)                  déjà vu ?
//   isShowing()                  une feuille de tuto est ouverte.
//   KEYS                         [{ key, title, group }] dans l'ordre de la descente, pour « Revoir un tuto ».
//   actions                      oss-tuto-next, oss-tuto-prev, oss-tuto-done, oss-tuto-off,
//                                oss-tuto-show (data-k : ouvre ce tuto, pour un menu « Revoir »)
//
// Leçon : « série:i » est la carte i d'une série, montrée seule au moment où elle sert (une à la fois). maybe et isSeen
// l'acceptent partout où ils prennent une clé ; une série déjà vue couvre toutes ses leçons, et « Revoir » rouvre la
// série entière. Première descente : home:0 à l'accueil, map:0 sur la carte, puis combat:1, 2, 5, 4 et 3 en jouant.
//
// Clés d'écran (la façade js/ui/ossuaire.js les déclenche après l'entrée d'un écran) : home, prerun, map, reward,
// shop, forge, event, treasure, cursed, sanctuary, gamble, passeur, chapel, codex, end.
// Clés de combat (l'écran de combat les déclenche à un moment calme) : combat (par leçons),
// farkle, hot, poison, elite, boss, phase2, rune, curse.
//
// Stockage : localStorage['des-de-taverne.ossuaire.tuto.v1'] = { off, seen: { [key]: true } }, repli en mémoire.
//
// Forme : une feuille (#sheet, core.openModal) qui porte une carte à la fois. En tête, une vignette posée sur le
// tapis du jeu (le cartouche de l'hôte : cadre crème cerné d'encre, cuir rouille, lys), avec des dés d'os (ossDie du
// kit) ou les dessins du mode (art.js). Puis le titre en Taverne Fraktur, un texte court, la suite des cartes en lys,
// et les boutons : « Passer » et « Suivant », puis « Compris » sur la dernière ; « Ne plus afficher les tutos ».
// Les chiffres viennent du moteur (js/ossuaire/core/*.js) : les importer plutôt que les recopier quand ils existent.
//
// kit.js est chargé à la demande (import dynamique) : le kit importe ce module pour son menu, et ce module doit rester
// importable sous Node pour ses tests (le kit tire js/core.js, qui lit location).
import { frameHtml, drawFrames, lys } from '../art.js';
import * as ART from './art.js';
import {
  FIOLE_HEAL_RATIO, FORGE_TRAIT_STEP, FORGE_USES, GAMBLE_TARGETS, INTEREST_MAX, INTEREST_STEP, MAP_ROWS, FINAL_MAP_ROWS,
  SANCTUARY_HEAL_RATIO, SHOP_REROLL_START, START_RELIC_SLOTS, START_RUNE_SLOTS, forgePrice,
} from '../../ossuaire/core/run.js';
import { POISON_PCT } from '../../ossuaire/core/combat.js';
import { COMBOS } from '../../ossuaire/content/index.js';

export const STORE_KEY = 'des-de-taverne.ossuaire.tuto.v1';
const SHEET_CLS = 'oss-sheet oss-tuto-sheet';

/* ------------------------------------------------------------------ */
/* Stockage                                                            */
/* ------------------------------------------------------------------ */

let data = null; // { off, seen } : lu une fois, écrit à chaque changement (et gardé ici si localStorage manque)

function storage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function load() {
  if (data) return data;
  let raw = null;
  try {
    raw = storage()?.getItem(STORE_KEY) ?? null;
  } catch {
    raw = null;
  }
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  const seen = {};
  if (parsed && typeof parsed.seen === 'object' && parsed.seen) {
    for (const [k, v] of Object.entries(parsed.seen)) if (v === true) seen[k] = true;
  }
  data = { off: parsed?.off === true, seen };
  return data;
}

function save() {
  try {
    storage()?.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    /* stockage plein ou interdit : la mémoire suffit pour la session */
  }
}

/** Mode test (?test=1) : coupés d'office, sauf ?tuto=1. Lu à chaque appel (les tests changent location). */
function testGate() {
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '');
    return q.get('test') === '1' && q.get('tuto') !== '1';
  } catch {
    return false;
  }
}

export function isOff() {
  return load().off || testGate();
}

export function setOff(off) {
  load().off = !!off;
  save();
}

export function isSeen(key) {
  const { seen } = load();
  if (seen[key] === true) return true;
  const [name, i] = String(key).split(':');
  if (i !== undefined) return seen[name] === true;
  // une série dont chaque carte a été vue seule est vue
  const n = cardCount(name);
  return n > 0 && Array.from({ length: n }, (_, k) => k).every((k) => seen[`${name}:${k}`] === true);
}

function markSeen(key) {
  load().seen[key] = true;
  save();
}

export function reset() {
  data = { off: false, seen: {} };
  save();
}

/* ------------------------------------------------------------------ */
/* Chiffres du moteur, mis en phrase                                   */
/* ------------------------------------------------------------------ */

const nb = (n) => String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const pct = (r) => `${nb(Math.round(r * 1000) / 10)}\u00a0%`;
/** PV perdus par charge de poison pour un ennemi de maxHp PV (combat.js : runEnemyTurn). */
const poisonTick = (maxHp) => Math.max(1, Math.round(maxHp * POISON_PCT));
const POISON_HP = 2000;
const POISON_N = 4;
const poisonSeq = () => Array.from({ length: POISON_N }, (_, i) => poisonTick(POISON_HP) * (POISON_N - i));
const mult = (k) => COMBOS[k]?.baseMult ?? 0;
const FIRST_FORGE = forgePrice({ forge: { uses: 0 } });

/* ------------------------------------------------------------------ */
/* Vignettes                                                           */
/* ------------------------------------------------------------------ */

let KIT = null;
const kitReady =
  typeof window !== 'undefined'
    ? import('./kit.js').then((m) => (KIT = m)).catch((e) => {
        console.warn('[ossuaire] tuto : kit indisponible', e);
        return null;
      })
    : Promise.resolve(null);

const safe = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

/** Dés d'os sur le tapis. vals : faces ; held : indices gardés ; set : indices déjà mis de côté. */
function dice(vals, { held = [], set = [], defIds = {}, size = 'md' } = {}) {
  const row = vals
    .map((v, i) => {
      const state = held.includes(i) ? 'held' : set.includes(i) ? 'set' : 'table';
      return safe(KIT?.ossDie, { defId: defIds[i] ?? 'os', value: v }, { size, state });
    })
    .join('');
  return `<span class="oss-tuto-dice">${row}</span>`;
}

const icons = (list) =>
  `<span class="oss-tuto-icons">${list.map(([html, label]) => `<span class="oss-tuto-ico">${html}<span>${label}</span></span>`).join('')}</span>`;

const node = (kind, label) => [safe(ART.nodeIcon, kind, { size: 30 }), label];

/** Ligne de calcul sur le cuir : « 600 × 2 = 1 200 », chaque terme sous son nom. */
function formula(terms, cls = '') {
  return `<span class="oss-tuto-calc${cls ? ` ${cls}` : ''}">${terms
    .map((t) => (t.op ? `<span class="oss-tuto-op" aria-hidden="true">${t.op}</span>` : `<span class="oss-tuto-term${t.hot ? ' is-hot' : ''}"><b class="num">${t.v}</b><span>${t.k}</span></span>`))
    .join('')}</span>`;
}

const ico = (core, name) => safe(core?.ico, name);

/* ------------------------------------------------------------------ */
/* Les tutos                                                           */
/* ------------------------------------------------------------------ */
// Chaque carte : { title, text (HTML de confiance, écrit ici), scene(core) → HTML posé sur le tapis }.

const COMBAT_CARDS = [
  {
    title: 'Lancez les six dés',
    text: `<p>Chaque tour commence par un lancer. Touchez <b>Lancer</b> : vos six dés d’os roulent sur le tapis.</p>
      <p>Tant que vous n’avez pas lancé, rien n’est joué.</p>`,
    scene: () => dice([1, 5, 5, 5, 3, 2]),
  },
  {
    title: 'Gardez ce qui marque',
    text: `<p>Touchez un dé pour le garder. Un <b>1</b> vaut 100 points, un <b>5</b> vaut 50, trois dés pareils font un <b>brelan</b>. Les 2, 3, 4 et 6 seuls ne marquent pas.</p>
      <p>À chaque lancer, gardez au moins un dé. « Garder le meilleur » choisit pour vous.</p>`,
    scene: () => dice([1, 5, 5, 5, 3, 2], { held: [0, 1, 2, 3] }),
  },
  {
    title: 'Points × mult',
    text: `<p>Ce que vous gardez s’ajoute au tour : des <b>points</b> d’un côté, du <b>mult</b> de l’autre. Le mult du tour part de 1, et les grosses combinaisons en ajoutent : brelan +${mult('triple')}, carré +${mult('quad')}, suites +${mult('lowStraight')}, trois paires +${mult('threePairs')}.</p>
      <p>Un as (100) et un brelan de 5 (500, +${mult('triple')} mult) : 600 points, mult ${1 + mult('triple')}. Vous frappez de 600 × ${1 + mult('triple')}.</p>`,
    scene: () => formula([{ v: '600', k: 'Points du tour' }, { op: '×' }, { v: nb(1 + mult('triple')), k: 'Mult du tour' }, { op: '=' }, { v: nb(600 * (1 + mult('triple'))), k: 'Dégâts', hot: true }]),
  },
  {
    title: 'Le mult ne vaut qu’un tour',
    text: `<p>Un tour, c’est un seul coup : il finit quand vous encaissez, ou sur un Farkle. Les points et le mult repartent alors de zéro, et le mult de 1. Les parchemins de Brutalité et de Tactique relèvent ce départ.</p>
      <p>Ce qui reste toute la descente : vos PV, votre or, vos reliques, les traits de vos dés, les niveaux de vos combinaisons et vos parchemins.</p>`,
    scene: () => formula([{ v: '1', k: 'Début du tour' }, { op: '→' }, { v: nb(1 + mult('triple')), k: 'Brelan gardé' }, { op: '→' }, { v: '1', k: 'Tour suivant', hot: true }]),
  },
  {
    title: 'Relancer ou encaisser',
    text: `<p><b>Relancer</b> : les dés qui restent repartent et vous continuez d’accumuler. Si vos six dés ont tous marqué, ils reviennent tous.</p>
      <p><b>Encaisser</b> : vous frappez de points × mult et votre tour s’arrête. Moins il vous reste de dés, plus le prochain lancer risque de ne rien donner.</p>`,
    scene: () => dice([1, 5, 5, 5, 6, 4], { set: [0, 1, 2, 3] }),
  },
  {
    title: 'L’intention de l’ennemi',
    text: `<p>Au-dessus de l’ennemi, son intention : ce qu’il fera juste après votre tour. Frapper, se protéger, se soigner, enrager ou vous maudire.</p>
      <p>Votre <b>Garde</b> pare ses coups, puis retombe à 0 au début de votre tour suivant. Touchez l’ennemi ou ses pastilles pour lire chaque effet.</p>`,
    scene: (core) => icons([[safe(ART.enemySigil, 'squelette', { size: 48 }), 'L’ennemi'], [ico(core, 'sword'), 'Son intention'], [ico(core, 'guard'), 'Votre Garde']]),
  },
];

const TUTOS = {
  home: {
    title: 'L’Ossuaire',
    group: 'La descente',
    cards: [
      {
        title: 'Bienvenue dans l’Ossuaire',
        text: `<p>Une descente en solitaire, salle après salle. Vous jouez au Farkle avec six dés d’os contre les morts qui gardent la crypte.</p>
          <p>Vos PV vous suivent d’une salle à l’autre. À 0, la descente s’arrête.</p>`,
        scene: () => dice([1, 2, 3, 4, 5, 6]),
      },
      {
        title: 'Quatre biomes jusqu’au Puits',
        text: `<p>Chaque biome est une carte de ${MAP_ROWS} rangées de salles (${FINAL_MAP_ROWS} au Puits), avec un gardien au bout. Battez-le et le Passeur vous fait descendre au biome suivant.</p>
          <p>Chaque biome a sa règle, lisible en entrant : aux Carrières de craie, par exemple, les 5 seuls ne marquent pas. Le gardien du Puits vaincu, la descente est gagnée.</p>`,
        scene: () => icons(['catacombes', 'egouts', 'clocher', 'puits'].map((b, i) => [safe(ART.biomeEmblem, b, { size: 40 }), ['I', 'II', 'III', 'IV'][i]])),
      },
      {
        title: 'Les cendres',
        text: `<p>Chaque victoire rapporte des cendres, surtout contre les élites et les gardiens. Tant que vous les portez, une mort les fait perdre.</p>
          <p>Déposez-les chez le Passeur, entre deux biomes : elles sont alors à l’abri pour toujours. À la Chapelle, elles ouvrent des héritages, des dés, des reliques et des runes.</p>`,
        scene: (core) => icons([[safe(KIT?.cendreIcon), 'Portées'], [ico(core, 'chevron'), ''], [safe(KIT?.cendreIcon), 'Déposées']]),
      },
    ],
  },
  prerun: {
    title: 'Préparer la descente',
    group: 'La descente',
    cards: [
      {
        title: 'L’héritage',
        text: `<p>Il fixe votre départ : vos dés, parfois une relique, une rune ou une règle à vous. Le Fossoyeur part avec six dés d’os, sans bonus ni malus.</p>
          <p>Les autres héritages s’ouvrent à la Chapelle. Touchez-en un pour lire ce qu’il change.</p>`,
        scene: () => icons(['fossoyeur', 'apothicaire', 'parieur'].map((h) => [safe(ART.heritageCrest, h, { size: 44 }), ''])),
      },
      {
        title: 'Le cercle',
        text: `<p>Chaque cercle ajoute une contrainte (prix plus chers, ennemis plus solides…) et rapporte plus de cendres. Les contraintes des cercles s’additionnent.</p>
          <p>Gagnez une descente à votre cercle le plus haut pour ouvrir le suivant.</p>`,
        scene: (core) => icons([[`<b class="oss-tuto-big num">0</b>`, 'Sans cercle'], [ico(core, 'chevron'), ''], [`<b class="oss-tuto-big num">1</b>`, 'Cercle 1']]),
      },
    ],
  },
  map: {
    title: 'La carte',
    group: 'La descente',
    cards: [
      {
        title: 'Choisissez votre route',
        text: `<p>La carte se lit de haut en bas. Vous n’entrez que dans les salles reliées à la vôtre, celles qui sont mises en avant.</p>
          <p>Touchez une salle pour voir ce qu’elle contient, puis <b>Entrer</b>. Le gardien attend tout en bas.</p>`,
        scene: () => icons([node('combat', 'Combat'), node('elite', 'Élite'), node('boss', 'Gardien')]),
      },
      {
        title: 'Les autres salles',
        text: `<p>Le marchand vend, la forge retaille vos dés, l’autel propose un choix, le coffre offre une relique. Le sanctuaire soigne ; le coffre maudit et le tripot font payer leur chance.</p>
          <p>Les combats rapportent de l’or ; les élites, des cendres et un parchemin.</p>`,
        scene: () => icons([node('shop', 'Marchand'), node('forge', 'Forge'), node('event', 'Autel'), node('treasure', 'Coffre')]),
      },
      {
        title: 'Le sac et les fioles',
        text: `<p>En haut de l’écran, le <b>Sac</b> montre vos dés et leurs faces, vos reliques, vos runes et le niveau de vos combinaisons.</p>
          <p>Une fiole soigne ${pct(FIOLE_HEAL_RATIO)} de vos PV max, en combat ou sur la carte. Elles se remplissent à chaque nouveau biome.</p>`,
        scene: (core) => icons([[ico(core, 'purse'), 'Le sac'], [ico(core, 'potion'), 'Fiole']]),
      },
    ],
  },
  combat: { title: 'Premier combat', group: 'Combat', cards: COMBAT_CARDS },
  farkle: {
    title: 'Le Farkle',
    group: 'Combat',
    cards: [
      {
        title: 'Farkle : rien ne marque',
        text: `<p>Aucun dé de ce lancer ne marquait. Les points et le mult du tour sont perdus, et l’ennemi joue.</p>
          <p>Le risque monte quand il reste peu de dés : avec un seul dé d’os, deux fois sur trois ; avec deux, presque une fois sur deux. Encaisser plus tôt le protège.</p>`,
        scene: () => dice([2, 3, 4, 6, 6, 2]),
      },
    ],
  },
  hot: {
    title: 'Les dés brûlants',
    group: 'Combat',
    cards: [
      {
        title: 'Dés brûlants',
        text: `<p>Vos six dés ont tous marqué : ils reviennent tous sur la table. Vos points et votre mult restent, le tour continue.</p>
          <p>Relancez les six, ou encaissez. Sous la malédiction <b>Dés froids</b>, et au Puits, six dés mis de côté encaissent le tour.</p>`,
        scene: () => dice([1, 1, 1, 5, 5, 5], { held: [0, 1, 2, 3, 4, 5] }),
      },
    ],
  },
  poison: {
    title: 'Le poison',
    group: 'Combat',
    cards: [
      {
        title: 'Le poison ronge',
        text: `<p>Au début de son tour, l’ennemi perd ${pct(POISON_PCT)} de ses PV max par charge de poison, puis une charge s’en va. Le bouclier ne l’arrête pas.</p>
          <p>Un ennemi de ${nb(POISON_HP)} PV perd ${nb(poisonTick(POISON_HP))} PV par charge : avec ${POISON_N} charges, ${poisonSeq().map(nb).join(', puis ')}. Le nombre de charges est sur sa plaque.</p>`,
        scene: () => formula(poisonSeq().map((v, i) => ({ v: `−${nb(v)}`, k: POISON_N - i > 1 ? `${POISON_N - i} charges` : '1 charge', hot: i === 0 })).flatMap((t, i) => (i ? [{ op: '→' }, t] : [t])), 'is-long'),
      },
      {
        title: 'Qui empoisonne ?',
        text: `<p>Les dés <b>venin</b> posent 1 charge quand ils marquent, une fois par tour et par dé. Certaines runes et reliques en posent aussi : leur feuille dit combien.</p>
          <p>Le poison peut achever l’ennemi avant qu’il frappe.</p>`,
        scene: () => icons([[safe(ART.traitMark, 'venin', { size: 32 }), 'Venin'], [safe(ART.runeIcon, 'rune_cigue', { size: 32 }), 'Rune de ciguë']]),
      },
    ],
  },
  elite: {
    title: 'Les élites',
    group: 'Combat',
    cards: [
      {
        title: 'Une élite',
        text: `<p>Plus coriace qu’un mort ordinaire, elle porte un <b>affixe</b> : Blindé (PV ×1,4), Vampire, Épineux, Enragé ou Maudit. Touchez sa pastille pour lire l’effet.</p>
          <p>Victoire : de l’or, des cendres, un butin et un parchemin.</p>`,
        scene: () => icons([[safe(ART.enemySigil, 'gardien_ossuaire', { size: 52, elite: true }), 'Élite']]),
      },
    ],
  },
  boss: {
    title: 'Les gardiens',
    group: 'Combat',
    cards: [
      {
        title: 'Le gardien du biome',
        text: `<p>Il garde la sortie. Vers la moitié de ses PV, il passe en <b>seconde phase</b> : il change d’intentions et peut gagner un bouclier, un passif ou une malédiction.</p>
          <p>Victoire : un butin de choix, souvent une relique rare, des cendres, et tous vos PV rendus.</p>`,
        scene: () => icons([[safe(ART.enemySigil, 'roi_os', { size: 56, boss: true }), 'Gardien']]),
      },
    ],
  },
  phase2: {
    title: 'La seconde phase',
    group: 'Combat',
    cards: [
      {
        title: 'Seconde phase',
        text: `<p>Le gardien change de jeu : nouvelles intentions, parfois un bouclier immédiat, un passif, et une malédiction qui pèse jusqu’à la fin du combat.</p>
          <p>Relisez sa plaque avant de lancer : touchez chaque pastille.</p>`,
        scene: () => icons([[safe(ART.enemySigil, 'roi_os', { size: 56, boss: true }), 'Phase 2']]),
      },
    ],
  },
  rune: {
    title: 'Les runes',
    group: 'Combat',
    cards: [
      {
        title: 'Une rune sert une fois',
        text: `<p>Touchez une rune pendant votre tour pour la briser : son effet joue tout de suite, puis elle disparaît. Certaines servent même après un Farkle.</p>
          <p>Vous avez ${START_RUNE_SLOTS} emplacements de rune au départ. Le Sac les montre.</p>`,
        scene: () => icons(['rune_fer', 'rune_braise', 'rune_cigue'].map((r) => [safe(ART.runeIcon, r, { size: 32 }), ''])),
      },
    ],
  },
  curse: {
    title: 'Les malédictions',
    group: 'Combat',
    cards: [
      {
        title: 'Vous êtes maudit',
        text: `<p>Une malédiction posée par un ennemi pèse sur votre <b>prochain tour</b> seulement : Dé scellé, Cinq maudits, Mult brisé, Os friables ou Dés froids.</p>
          <p>Celles du biome et de la seconde phase durent tout le combat. Celles du coffre maudit durent plusieurs combats gagnés : le Sac les montre.</p>`,
        scene: (core) => icons([[ico(core, 'skull'), 'Malédiction'], [ico(core, 'lock'), 'Dé scellé']]),
      },
    ],
  },
  reward: {
    title: 'Le butin',
    group: 'Les salles',
    cards: [
      {
        title: 'Le butin',
        text: `<p>Après chaque victoire : de l’or, plus 1 or d’intérêt par tranche de ${INTEREST_STEP} or gardés (${INTEREST_MAX} au plus).</p>
          <p>Choisissez ensuite une récompense parmi trois, ou passez. Un nouveau dé remplace l’un des vôtres : vous choisissez lequel.</p>`,
        scene: (core) => icons([[ico(core, 'coin'), 'Or'], [safe(ART.relicIcon, 'lanterne', { size: 30 }), 'Relique'], [safe(KIT?.ossDie, { defId: 'braise', value: 6 }, { size: 'sm' }), 'Dé']]),
      },
    ],
  },
  shop: {
    title: 'Le marchand',
    group: 'Les salles',
    cards: [
      {
        title: 'Le marchand',
        text: `<p>Touchez une offre pour la lire, puis <b>Acheter</b>. Relancer l’étal coûte ${SHOP_REROLL_START} or, puis 1 de plus à chaque fois. Une relique se revend à moitié prix.</p>
          <p>Un <b>grimoire</b> monte une combinaison d’un niveau pour toute la descente : plus de points, souvent plus de mult.</p>`,
        scene: (core) => icons([node('shop', 'Marchand'), [ico(core, 'book'), 'Grimoire']]),
      },
    ],
  },
  forge: {
    title: 'La forge',
    group: 'Les salles',
    cards: [
      {
        title: 'La forge',
        text: `<p><b>Regraver</b> : changez une face d’un dé, de 1 à 6. <b>Incruster</b> : posez un trait sur un dé ; il remplace l’ancien.</p>
          <p>${FORGE_USES} gravures par visite, face ou trait. La première face coûte ${FIRST_FORGE} or ; la gravure suivante, ${FORGE_TRAIT_STEP} or de plus.</p>`,
        scene: () => icons([node('forge', 'Forge'), [safe(KIT?.ossDie, { defId: 'os', value: 5 }, { size: 'sm' }), 'Une face regravée']]),
      },
    ],
  },
  event: {
    title: 'L’autel',
    group: 'Les salles',
    cards: [
      {
        title: 'L’autel',
        text: `<p>Un choix, avec ses conséquences écrites en clair : certains coûtent des PV ou de l’or, d’autres rapportent gros.</p>
          <p>Rien ne vous oblige : vous pouvez partir sans rien prendre.</p>`,
        scene: () => icons([node('event', 'Autel')]),
      },
    ],
  },
  treasure: {
    title: 'Le coffre',
    group: 'Les salles',
    cards: [
      {
        title: 'Le coffre',
        text: `<p>Une relique, offerte. Il lui faut un emplacement libre : vous en avez ${START_RELIC_SLOTS} au départ.</p>
          <p>Une relique agit toute la descente, tant que vous la gardez.</p>`,
        scene: () => icons([node('treasure', 'Coffre')]),
      },
    ],
  },
  cursed: {
    title: 'Le coffre maudit',
    group: 'Les salles',
    cards: [
      {
        title: 'Le coffre maudit',
        text: `<p>Une relique, souvent rare, contre une <b>malédiction de descente</b>. Elle dure de 2 à 4 combats gagnés, puis se lève.</p>
          <p>Vous pouvez refuser. Le sanctuaire peut aussi la lever.</p>`,
        scene: (core) => icons([node('cursed', 'Coffre maudit'), [ico(core, 'skull'), 'Malédiction']]),
      },
    ],
  },
  sanctuary: {
    title: 'Le sanctuaire',
    group: 'Les salles',
    cards: [
      {
        title: 'Le sanctuaire',
        text: `<p>Un seul choix : un soin de ${pct(SANCTUARY_HEAL_RATIO)} de vos PV max, lever toutes vos malédictions de descente, ou une fiole de plus, déjà pleine.</p>`,
        scene: (core) => icons([node('sanctuary', 'Sanctuaire'), [ico(core, 'potion'), 'Fiole']]),
      },
    ],
  },
  gamble: {
    title: 'Le tripot',
    group: 'Les salles',
    cards: [
      {
        title: 'Le tripot',
        text: `<p>Misez un quart, la moitié ou tout votre or, puis jouez un seul tour contre le Tenancier. Encaissez au moins la cible (points × mult) : vous récupérez le double de la mise.</p>
          <p>Farkle ou score trop bas : la mise est perdue, mais jamais vos PV. La cible va de ${nb(GAMBLE_TARGETS[1])} au premier biome à ${nb(GAMBLE_TARGETS[4])} au Puits.</p>`,
        scene: (core) => icons([node('gamble', 'Tripot'), [ico(core, 'coin'), 'Mise × 2']]),
      },
    ],
  },
  passeur: {
    title: 'Le Passeur',
    group: 'Les salles',
    cards: [
      {
        title: 'Le Passeur',
        text: `<p>Le biome est fini. Déposez vos cendres : déposées, elles sont à l’abri pour toujours, même si vous mourez plus bas.</p>
          <p>Choisissez ensuite le biome suivant. Vos fioles sont remplies au départ.</p>`,
        scene: () => icons([[safe(KIT?.cendreIcon), 'Cendres'], [safe(ART.biomeEmblem, 'egouts', { size: 40 }), 'Biome suivant']]),
      },
    ],
  },
  chapel: {
    title: 'La Chapelle',
    group: 'Entre deux descentes',
    cards: [
      {
        title: 'La Chapelle',
        text: `<p>Vos cendres déposées s’échangent ici contre des déblocages qui restent acquis : héritages, dés, reliques, runes, bonus de départ.</p>
          <p>Certains en demandent d’autres d’abord ; la fiche le dit.</p>`,
        scene: () => icons([[safe(KIT?.cendreIcon), 'Cendres'], [safe(ART.heritageCrest, 'apothicaire', { size: 44 }), 'Héritage'], [safe(ART.relicIcon, 'calice_noir', { size: 30 }), 'Relique']]),
      },
    ],
  },
  codex: {
    title: 'Le codex',
    group: 'Entre deux descentes',
    cards: [
      {
        title: 'Le codex',
        text: `<p>Tout ce que vous avez croisé en descente : reliques, dés et ennemis. Touchez une entrée pour relire son effet.</p>
          <p>Le reste se dévoile en jouant.</p>`,
        scene: () => icons([[safe(ART.relicIcon, 'crane_fele', { size: 30 }), 'Reliques'], [safe(KIT?.ossDie, { defId: 'cigue', value: 6 }, { size: 'sm' }), 'Dés'], [safe(ART.enemySigil, 'goule', { size: 40 }), 'Ennemis']]),
      },
    ],
  },
  end: {
    title: 'Fin de descente',
    group: 'Entre deux descentes',
    cards: [
      {
        title: 'Fin de descente',
        text: `<p>Victoire ou défaite, la descente compte dans vos statistiques. Les cendres déposées restent ; celles que vous portiez à la mort sont perdues.</p>
          <p>Une nouvelle descente repart de zéro : dés, reliques, runes et or. Vos déblocages, eux, restent.</p>`,
        scene: (core) => icons([[ico(core, 'trophy'), 'Victoire'], [ico(core, 'skull'), 'Défaite']]),
      },
    ],
  },
};

/** Ordre de la liste « Revoir un tuto ». */
const ORDER = [
  'home', 'prerun', 'map', 'combat', 'farkle', 'hot', 'poison', 'rune', 'curse', 'elite', 'boss', 'phase2',
  'reward', 'shop', 'forge', 'event', 'treasure', 'cursed', 'sanctuary', 'gamble', 'passeur', 'chapel', 'codex', 'end',
];

export const KEYS = Object.freeze(ORDER.map((key) => Object.freeze({ key, title: TUTOS[key].title, group: TUTOS[key].group })));

/** Cartes d'une clé : la série entière, ou la seule carte d'une leçon « série:i » ; [] si inconnue. */
function cardsOf(key) {
  const [name, i] = String(key).split(':');
  const cards = Object.hasOwn(TUTOS, name) ? TUTOS[name].cards : [];
  return i === undefined ? cards : cards.slice(Number(i), Number(i) + 1);
}

/** Nombre de cartes d'un tuto (0 si inconnu) : pour les tests et les menus. */
export const cardCount = (key) => cardsOf(key).length;

/* ------------------------------------------------------------------ */
/* Feuille                                                             */
/* ------------------------------------------------------------------ */

let cur = null; // { key, page }

const escText = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function sheetHtml(core) {
  const t = TUTOS[cur.key.split(':')[0]];
  const cards = cardsOf(cur.key);
  const n = cards.length;
  const page = Math.max(0, Math.min(n - 1, cur.page));
  const card = cards[page];
  const last = page === n - 1;
  let scene = '';
  try {
    scene = card.scene?.(core) ?? '';
  } catch (e) {
    console.warn('[ossuaire] tuto : vignette', cur.key, page, e);
  }
  // en-tête (la ligne du bouton Fermer de la feuille) : la série et la place de la carte, s'il y en a plusieurs
  const top = `<p class="oss-tuto-top">${n > 1 ? `${escText(t.title)}, carte ${page + 1} sur ${n}` : ''}</p>`;
  const pager = n > 1
    ? `<div class="oss-tuto-pager">
        ${page > 0 ? `<button class="icon-btn oss-tuto-prev" type="button" data-act="oss-tuto-prev" aria-label="Carte précédente">${safe(core?.ico, 'back')}</button>` : ''}
        <span class="oss-tuto-lys" aria-hidden="true">${cards.map((_, i) => lys(`oss-tuto-dot${i === page ? ' is-on' : i < page ? ' is-past' : ''}`)).join('')}</span>
      </div>`
    : '';
  const actions = last
    ? `<div class="sheet-actions"><button class="btn btn-primary btn-block" type="button" data-act="oss-tuto-done">Compris</button></div>`
    : `<div class="sheet-actions row-2">
        <button class="btn btn-secondary" type="button" data-act="oss-tuto-done">Passer</button>
        <button class="btn btn-primary" type="button" data-act="oss-tuto-next">Suivant</button>
      </div>`;
  return `<div class="oss-tuto" data-tuto="${escText(cur.key)}" data-page="${page}">
    ${top}
    <div class="oss-tuto-stage">
      ${frameHtml('cartouche', 'oss-tuto-frame')}
      <div class="oss-tuto-scene" data-key="sc-${escText(cur.key)}-${page}">${scene}</div>
    </div>
    <div class="oss-tuto-card" data-key="cd-${escText(cur.key)}-${page}">
      <h2 class="sheet-title oss-tuto-title">${escText(card.title)}</h2>
      <div class="oss-tuto-text">${card.text}</div>
    </div>
    ${pager}
    ${actions}
    <button class="btn btn-ghost oss-tuto-off" type="button" data-act="oss-tuto-off">Ne plus afficher les tutos</button>
  </div>`;
}

const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

function paint(core, update, dir = 1) {
  if (!cur || !cardCount(cur.key)) return;
  if (!KIT && typeof window !== 'undefined') {
    const want = cur;
    kitReady.then(() => {
      if (cur === want) paint(core, update, dir);
    });
    return;
  }
  core.openModal(sheetHtml(core), SHEET_CLS, { update });
  if (typeof document === 'undefined') return;
  const sheet = document.querySelector('#sheet .oss-tuto-sheet');
  if (!sheet) return;
  drawFrames(sheet);
  if (update) {
    sheet.scrollTop = 0;
    if (!reducedMotion()) {
      for (const el of sheet.querySelectorAll('.oss-tuto-card, .oss-tuto-scene')) {
        el.animate?.([{ opacity: 0, transform: `translateX(${dir * 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      }
    }
  }
}

function open(core, key) {
  cur = { key, page: 0 };
  paint(core, false);
}

export function isShowing() {
  if (typeof document === 'undefined') return !!cur;
  return !!document.querySelector('#sheet:not([hidden]) .oss-tuto-sheet');
}

export function maybe(core, key) {
  if (!cardCount(key) || isOff() || isSeen(key)) return false;
  try {
    if (core?.modalOpen?.()) return false;
  } catch {
    /* sans feuille connue : on montre */
  }
  markSeen(key);
  open(core, key);
  return true;
}

export function show(core, key) {
  if (!cardCount(key)) return false;
  markSeen(key);
  open(core, key);
  return true;
}

function close(core) {
  cur = null;
  core.closeModal?.();
}

export const actions = {
  'oss-tuto-next': (_el, core) => {
    if (!cur) return close(core);
    if (cur.page >= cardCount(cur.key) - 1) return close(core);
    cur = { ...cur, page: cur.page + 1 };
    paint(core, true, 1);
  },
  'oss-tuto-prev': (_el, core) => {
    if (!cur || cur.page <= 0) return;
    cur = { ...cur, page: cur.page - 1 };
    paint(core, true, -1);
  },
  'oss-tuto-done': (_el, core) => close(core),
  'oss-tuto-off': (_el, core) => {
    setOff(true);
    close(core);
    core.toast?.('Tutos coupés', { sub: 'Le menu de la descente permet de les revoir ou de les rallumer.' });
  },
  'oss-tuto-show': (el, core) => show(core, el.dataset.k),
};
