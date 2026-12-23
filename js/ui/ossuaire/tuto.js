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
// kit) ou les dessins du mode (art.js). Puis le titre en Taverne Fraktur, une ou deux phrases, la suite des cartes en lys,
// et les boutons : « Passer » et « Suivant », puis « Compris » sur la dernière ; « Ne plus afficher les tutos ».
// Les chiffres viennent du moteur (js/ossuaire/core/*.js) : les importer plutôt que les recopier quand ils existent.
//
// kit.js est chargé à la demande (import dynamique) : le kit importe ce module pour son menu, et ce module doit rester
// importable sous Node pour ses tests (le kit tire js/core.js, qui lit location).
import { frameHtml, drawFrames, lys } from '../art.js';
import * as ART from './art.js';
import { FIOLE_HEAL_RATIO, FORGE_USES, GAMBLE_TARGETS, SANCTUARY_HEAL_RATIO } from '../../ossuaire/core/run.js';
import { POISON_PCT } from '../../ossuaire/core/combat.js';
import { COMBOS, HERITAGES } from '../../ossuaire/content/index.js';
import { FARKLE_ODDS } from './glossary.js';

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

/** Dés d'os sur le tapis. vals : faces ; held : indices gardés ; set : déjà mis de côté ; sealed : scellés. */
function dice(vals, { held = [], set = [], sealed = [], size = 'md' } = {}) {
  const row = vals
    .map((v, i) => {
      const state = held.includes(i) ? 'held' : set.includes(i) ? 'set' : sealed.includes(i) ? 'sealed' : 'table';
      return safe(KIT?.ossDie, { defId: 'os', value: v }, { size, state });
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
// Chaque carte = une idée : { title (5 mots au plus), text (HTML de confiance, écrit ici : une ou deux phrases,
// 140 caractères au plus), scene(core) → HTML posé sur le tapis, qui montre l'idée ou la chiffre }.
// Limites et chiffres vérifiés par tests/ossuaire-textes.test.js. Trop long ? Couper, pas entasser : le reste est
// dans la feuille du terme (./glossary.js) ou dans les Règles.

const COMBAT_CARDS = [
  {
    title: 'Lancez les six dés',
    text: 'Touchez <b>Lancer</b> : chaque tour commence avec tous vos dés.',
    scene: () => dice([1, 5, 5, 5, 3, 2]),
  },
  {
    title: 'Gardez ce qui marque',
    text: 'Un <b>1</b> vaut 100, un <b>5</b> vaut 50, trois dés pareils font un <b>brelan</b>. Touchez-les pour les garder.',
    scene: () => dice([1, 5, 5, 5, 3, 2], { held: [0, 1, 2, 3] }),
  },
  {
    title: 'Points × mult',
    text: 'Vos dés donnent des <b>points</b> et du <b>mult</b>. Quand vous encaissez, ils se multiplient : c’est votre coup.',
    scene: () => formula([{ v: '600', k: 'Points' }, { op: '×' }, { v: nb(1 + mult('triple')), k: 'Mult' }, { op: '=' }, { v: nb(600 * (1 + mult('triple'))), k: 'Dégâts', hot: true }]),
  },
  {
    title: 'Le mult repart à 1',
    text: 'Il grimpe pendant votre tour. Quand le tour finit, il s’efface, et vos points avec lui.',
    scene: () => formula([{ v: '1', k: 'Départ' }, { op: '→' }, { v: nb(1 + mult('triple')), k: 'Un brelan', hot: true }, { op: '→' }, { v: '1', k: 'Tour suivant' }]),
  },
  {
    title: 'Relancer ou encaisser',
    text: '<b>Relancez</b> pour gagner plus, au risque de tout perdre. <b>Encaissez</b> pour frapper tout de suite.',
    scene: () => dice([1, 5, 5, 5, 6, 4], { set: [0, 1, 2, 3] }),
  },
  {
    title: 'Il annonce son coup',
    text: 'À côté de l’ennemi, voyez ce qu’il fera après votre tour. Votre <b>Garde</b> absorbe ses coups.',
    scene: () => formula([{ v: '8', k: 'Son attaque' }, { op: '−' }, { v: '5', k: 'Votre Garde' }, { op: '=' }, { v: '−3', k: 'PV', hot: true }]),
  },
];

const TUTOS = {
  home: {
    title: 'L’Ossuaire',
    group: 'La descente',
    cards: [
      {
        title: 'Bienvenue dans l’Ossuaire',
        text: 'Battez les morts aux dés, salle après salle. Vos <b>PV</b> vous suivent : à 0, la descente s’arrête.',
        scene: () => icons([[safe(KIT?.ossDie, { defId: 'os', value: 1 }, { size: 'md' }), 'Vos dés'], [safe(ART.enemySigil, 'squelette', { size: 48 }), 'Les morts']]),
      },
      {
        title: 'Quatre biomes jusqu’au Puits',
        text: 'Un <b>gardien</b> ferme chaque biome. Battez les quatre, et la descente est gagnée.',
        scene: () => icons(['catacombes', 'egouts', 'clocher', 'puits'].map((b, i) => [safe(ART.biomeEmblem, b, { size: 40 }), String(i + 1)])),
      },
      {
        title: 'Ne perdez pas vos cendres',
        text: 'Déposez-les chez le <b>Passeur</b>, entre deux biomes. Si vous tombez avant, elles sont perdues.',
        scene: (core) => icons([[safe(KIT?.cendreIcon), 'Sur vous'], [ico(core, 'chevron'), ''], [safe(KIT?.cendreIcon), 'À l’abri']]),
      },
    ],
  },
  prerun: {
    title: 'Préparer la descente',
    group: 'La descente',
    cards: [
      {
        title: 'Choisissez votre héritage',
        text: 'Il fixe votre départ : vos dés, et parfois une relique, une rune ou une règle à vous.',
        scene: () => icons(['fossoyeur', 'apothicaire', 'parieur'].map((h) => [safe(ART.heritageCrest, h, { size: 44 }), (HERITAGES[h]?.name ?? '').replace(/^(Le |La |L’)/, '')])),
      },
      {
        title: 'Les cercles',
        text: 'Chaque cercle ajoute une contrainte et <b>+15 %</b> de cendres. Gagnez au plus haut pour ouvrir le suivant.',
        scene: (core) => icons([['<b class="oss-tuto-big num">1</b>', 'Cercle'], [ico(core, 'chevron'), ''], ['<b class="oss-tuto-big num">+15 %</b>', 'Cendres']]),
      },
    ],
  },
  map: {
    title: 'La carte',
    group: 'La descente',
    cards: [
      {
        title: 'Choisissez une porte',
        text: 'Les salles ouvertes sont <b>en bas</b> : touchez une porte, puis <b>Entrer</b>. Le gardien attend au fond.',
        scene: (core) => icons([node('combat', 'Combat'), [ico(core, 'chevron'), ''], node('elite', 'Élite'), [ico(core, 'chevron'), ''], node('boss', 'Gardien')]),
      },
      {
        title: 'Les autres salles',
        text: 'Ici, pas de combat : on achète, on grave ses dés, on tente sa chance. Touchez-les pour les lire.',
        scene: () => icons([node('shop', 'Marchand'), node('forge', 'Forge'), node('event', 'Autel'), node('treasure', 'Coffre')]),
      },
      {
        title: 'Buvez une fiole à temps',
        text: `Elle rend <b>${pct(FIOLE_HEAL_RATIO)}</b> de vos PV max, pendant votre tour ou entre deux salles.`,
        scene: () => formula([{ v: '20', k: 'PV' }, { op: '+' }, { v: nb(Math.ceil(60 * FIOLE_HEAL_RATIO)), k: 'Une fiole' }, { op: '=' }, { v: nb(20 + Math.ceil(60 * FIOLE_HEAL_RATIO)), k: 'PV sur 60', hot: true }]),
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
        text: `Les gains du tour sont perdus. Moins vous lancez de dés, plus c’est risqué : <b>${FARKLE_ODDS[0]} %</b> avec un seul.`,
        scene: () => formula([{ v: '600', k: 'Vos points' }, { op: '→' }, { v: '0', k: 'Farkle', hot: true }]),
      },
    ],
  },
  hot: {
    title: 'Les dés brûlants',
    group: 'Combat',
    cards: [
      {
        title: 'Dés brûlants',
        text: 'Vos six dés ont marqué : ils reviennent <b>tous</b>, et vous gardez vos gains.',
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
        text: `Au début de son tour, l’ennemi perd <b>${pct(POISON_PCT)}</b> de ses PV max par charge. Puis une charge s’en va.`,
        scene: () => `${formula(poisonSeq().map((v, i) => ({ v: `−${nb(v)}`, k: POISON_N - i > 1 ? `${POISON_N - i} charges` : '1 charge', hot: i === 0 })).flatMap((t, i) => (i ? [{ op: '→' }, t] : [t])), 'is-long')}<span class="oss-tuto-cap">Un ennemi de ${nb(POISON_HP)} PV</span>`,
      },
    ],
  },
  elite: {
    title: 'Les élites',
    group: 'Combat',
    cards: [
      {
        title: 'Une élite',
        text: 'Elle porte un <b>affixe</b>, un pouvoir de plus : touchez-le pour le lire. Vaincue, elle laisse un parchemin.',
        scene: () => icons([[safe(ART.enemySigil, 'gardien_ossuaire', { size: 52, elite: true }), 'Blindé : +40 % de PV']]),
      },
    ],
  },
  boss: {
    title: 'Les gardiens',
    group: 'Combat',
    cards: [
      {
        title: 'Le gardien du biome',
        text: 'Affaibli, il change d’attaques : c’est sa <b>seconde phase</b>. Vaincu, il vous rend tous vos PV.',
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
        text: 'Il change d’attaques et se renforce jusqu’à la fin du combat. <b>Touchez-le</b> pour lire la suite.',
        scene: (core) => icons([[safe(ART.enemySigil, 'roi_os', { size: 56, boss: true }), 'Phase 2'], [ico(core, 'sword'), 'Nouveaux coups']]),
      },
    ],
  },
  rune: {
    title: 'Les runes',
    group: 'Combat',
    cards: [
      {
        title: 'Une rune sert une fois',
        text: 'Touchez-la pour la lire et l’utiliser. Elle agit aussitôt, puis <b>disparaît</b>.',
        scene: (core) => icons([[safe(ART.runeIcon, 'rune_fer', { size: 36 }), 'Rune de fer'], [ico(core, 'chevron'), ''], [ico(core, 'guard'), '+12 Garde']]),
      },
    ],
  },
  curse: {
    title: 'Les malédictions',
    group: 'Combat',
    cards: [
      {
        title: 'Vous êtes maudit',
        text: 'Elle dure <b>un tour</b>, ou tout le combat si elle vient du biome. Touchez sa pastille pour la lire.',
        scene: () => dice([1, 4, 5, 2, 6, 3], { sealed: [3] }),
      },
    ],
  },
  reward: {
    title: 'Le butin',
    group: 'Les salles',
    cards: [
      {
        title: 'Choisissez votre butin',
        text: 'Prenez <b>un</b> objet parmi trois, ou passez. Il rejoint votre Sac, en haut de l’écran.',
        scene: () => icons([[safe(ART.relicIcon, 'lanterne', { size: 30 }), 'Relique'], [safe(KIT?.ossDie, { defId: 'braise', value: 6 }, { size: 'sm' }), 'Dé'], [safe(ART.runeIcon, 'rune_fer', { size: 30 }), 'Rune']]),
      },
    ],
  },
  shop: {
    title: 'Le marchand',
    group: 'Les salles',
    cards: [
      {
        title: 'Le marchand',
        text: 'Touchez une offre pour la lire avant d’acheter. Une relique se revend à <b>moitié prix</b>.',
        scene: (core) => icons([node('shop', 'Marchand'), [ico(core, 'coin'), 'Votre or']]),
      },
    ],
  },
  forge: {
    title: 'La forge',
    group: 'Les salles',
    cards: [
      {
        title: 'La forge',
        text: `Changez une <b>face</b> d’un dé ou gravez-y un <b>trait</b>, pour toute la descente. ${FORGE_USES} gravures par visite.`,
        scene: (core) => icons([[safe(KIT?.ossDie, { defId: 'os', value: 6 }, { size: 'sm' }), 'Un 6'], [ico(core, 'chevron'), ''], [safe(KIT?.ossDie, { defId: 'os', value: 1 }, { size: 'sm' }), 'devient un 1']]),
      },
    ],
  },
  event: {
    title: 'L’autel',
    group: 'Les salles',
    cards: [
      {
        title: 'L’autel',
        text: 'Un choix, avec ses <b>conséquences écrites</b>. Vous pouvez toujours passer votre chemin.',
        scene: (core) => icons([[ico(core, 'heart'), 'Ce qu’il prend'], node('event', 'Autel'), [ico(core, 'coin'), 'Ce qu’il donne']]),
      },
    ],
  },
  treasure: {
    title: 'Le coffre',
    group: 'Les salles',
    cards: [
      {
        title: 'Le coffre',
        text: 'Une <b>relique</b> gratuite. Elle agit toute seule, tant que vous la gardez.',
        scene: (core) => icons([node('treasure', 'Coffre'), [ico(core, 'chevron'), ''], [safe(ART.relicIcon, 'lanterne', { size: 36 }), 'Relique']]),
      },
    ],
  },
  cursed: {
    title: 'Le coffre maudit',
    group: 'Les salles',
    cards: [
      {
        title: 'Le coffre maudit',
        text: 'Une relique contre une <b>malédiction</b> qui vous suit 2 à 4 combats. Vous pouvez refuser.',
        scene: (core) => icons([[safe(ART.relicIcon, 'suaire', { size: 36 }), 'Une relique'], [`<b class="oss-tuto-big">+</b>`, ''], [ico(core, 'skull'), 'Une malédiction']]),
      },
    ],
  },
  sanctuary: {
    title: 'Le sanctuaire',
    group: 'Les salles',
    cards: [
      {
        title: 'Le sanctuaire',
        text: `<b>Un seul</b> choix : ${pct(SANCTUARY_HEAL_RATIO)} de vos PV max, vos malédictions de descente levées, ou une fiole de plus.`,
        scene: (core) => icons([[ico(core, 'heal'), 'Soin'], [ico(core, 'skull'), 'Purification'], [ico(core, 'potion'), 'Fiole']]),
      },
    ],
  },
  gamble: {
    title: 'Le tripot',
    group: 'Les salles',
    cards: [
      {
        title: 'Le tripot',
        text: 'Vous n’avez qu’un tour. Atteignez la <b>cible</b> pour doubler votre mise ; sinon, elle est perdue.',
        scene: () => formula([{ v: '10', k: 'Votre mise' }, { op: '→' }, { v: nb(GAMBLE_TARGETS[1]), k: 'La cible' }, { op: '→' }, { v: '20', k: 'Or', hot: true }]),
      },
    ],
  },
  passeur: {
    title: 'Le Passeur',
    group: 'Les salles',
    cards: [
      {
        title: 'Le Passeur',
        text: '<b>Déposez</b> vos cendres : elles sont à vous pour toujours. Puis choisissez le biome suivant.',
        scene: (core) => icons([[safe(KIT?.cendreIcon), 'Cendres'], [ico(core, 'chevron'), ''], [safe(ART.biomeEmblem, 'egouts', { size: 40 }), 'Biome suivant']]),
      },
    ],
  },
  chapel: {
    title: 'La Chapelle',
    group: 'Entre deux descentes',
    cards: [
      {
        title: 'La Chapelle',
        text: 'Vos cendres déposées paient des déblocages, acquis <b>pour toujours</b>.',
        scene: (core) => icons([[safe(KIT?.cendreIcon), 'Cendres'], [ico(core, 'chevron'), ''], [safe(ART.heritageCrest, 'apothicaire', { size: 44 }), 'Héritage'], [safe(ART.relicIcon, 'calice_noir', { size: 30 }), 'Relique']]),
      },
    ],
  },
  codex: {
    title: 'Le codex',
    group: 'Entre deux descentes',
    cards: [
      {
        title: 'Le codex',
        text: 'Ce que vous croisez en descente s’inscrit ici. Touchez une entrée pour la <b>relire</b>.',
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
        text: 'Vos cendres déposées et vos déblocages <b>restent</b>. Dés, reliques, runes et or repartent de zéro.',
        scene: (core) => icons([[safe(KIT?.cendreIcon), 'Restent'], [ico(core, 'coin'), 'Repart']]),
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
      <p class="oss-tuto-text">${card.text}</p>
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
