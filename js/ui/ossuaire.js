// L'Ossuaire, façade du mode pour js/app.js : un seul écran « ossuaire » côté hôte, qui choisit son module d'écran.
//
//   active()               vrai quand le mode est ouvert (app.js prend alors cette vue, data-screen="ossuaire")
//   open(core)             entre dans le mode (bannière de l'écran Jouer, js/ui/setup.js)
//   render(_g, core)       HTML de l'écran courant ; before / after : relais vers le module d'écran
//   actions                toutes les actions du mode (kit + écrans), fusionnées par app.js
//   bannerMeta()           ligne de la bannière : « Seul », ou la descente en cours
//
// Routage (contrat §3) : state().view ∈ home | prerun | chapel | end → ce module ; sinon selon run.phase
// (map, combat, reward, shop, forge, event, treasure, cursed, sanctuary, gamble, passeur ; victory/defeat → end).
// Phase 'map' à l'entrée d'un biome pas encore validée (entry.pending) : l'écran « entry » (./ossuaire/entry.js),
// une fois par biome ; « Descendre » le valide et la carte suit (son tuto passe donc après l'entrée).
// Chaque module d'écran exporte render(ctx), after?(ctx), before?(ctx), actions ; ctx = { core, s }.
//
// after() pose sur <body> : data-oss = nom de l'écran (le CSS rouvre #dice-layer en combat), data-oss-tier
// (1 à 4, biome de la run ; 0 hors run) et --oss-depth (0 → 1), qui assombrit le papier avec la profondeur.
// Changement d'écran interne : fondu d'entrée et défilement remis en haut (app.js ne le fait qu'entre écrans hôtes).
// Entrée du biome → carte → salle : passages continus (./ossuaire/passage.js, joués par map.js), l'écran suivant déjà
// en place dessous.
// Tutos (./ossuaire/tuto.js) : au premier passage sur un écran, after() attend la fin de ses animations d'entrée
// (fondu, arrivée de l'accueil), puis montre la carte de cet écran si personne n'a changé d'écran ni ouvert de feuille
// entre-temps. Une carte au plus par passage sur un écran (screenLessons). Le combat déclenche lui-même ses tutos.
// Mode test (?test=1) : window.__oss = { session, run, combat, meta, content, entry }.
import { testMode } from '../core.js';
import * as session from './ossuaire/session.js';
import * as kit from './ossuaire/kit.js';
import * as home from './ossuaire/home.js';
import * as prerun from './ossuaire/prerun.js';
import * as chapel from './ossuaire/chapel.js';
import * as end from './ossuaire/end.js';
import * as passeur from './ossuaire/passeur.js';
import * as entry from './ossuaire/entry.js';
import * as map from './ossuaire/map.js';
import * as passage from './ossuaire/passage.js';
import * as combat from './ossuaire/combat.js';
import * as reward from './ossuaire/reward.js';
import * as shop from './ossuaire/shop.js';
import * as forge from './ossuaire/forge.js';
import * as event from './ossuaire/event.js';
import * as treasure from './ossuaire/treasure.js';
import * as cursed from './ossuaire/cursed.js';
import * as sanctuary from './ossuaire/sanctuary.js';
import * as gamble from './ossuaire/gamble.js';
import * as tuto from './ossuaire/tuto.js';
import * as RUN from '../ossuaire/core/run.js';
import * as COMBAT from '../ossuaire/core/combat.js';
import * as META from '../ossuaire/core/meta.js';
import * as CONTENT from '../ossuaire/content/index.js';

const VIEWS = { home, prerun, chapel, end };
const PHASES = { map, combat, reward, shop, forge, event, treasure, cursed, sanctuary, gamble, passeur, victory: end, defeat: end };

/** Profondeur affichée par palier de biome : le papier vire à la suie (css/ossuaire-kit.css). */
const DEPTH = { 1: 0, 2: 0.3, 3: 0.8, 4: 1 };

export const active = session.active;
export const open = session.open;

/** [nom de l'écran, module]. */
function current() {
  const s = session.state();
  if (s.view && VIEWS[s.view]) return [s.view, VIEWS[s.view]];
  const phase = s.run?.phase;
  // l'entrée d'un biome (écran d'interface, ./ossuaire/entry.js) précède sa carte, une fois par biome
  if (phase === 'map' && entry.pending(s.run)) return ['entry', entry];
  if (phase && PHASES[phase]) return [phase === 'victory' || phase === 'defeat' ? 'end' : phase, PHASES[phase]];
  return ['home', home];
}

const ctxOf = (core) => ({ core, s: session.state() });
let shown = null;
let visit = 0; // passage courant sur un écran

export function render(_g, core) {
  const [, mod] = current();
  return mod.render(ctxOf(core));
}

export function before(_g, core) {
  const [name, mod] = current();
  if (name === shown) mod.before?.(ctxOf(core));
}

export function after(_g, core) {
  const [name, mod] = current();
  const s = session.state();
  const body = document.body;
  body.dataset.oss = name;
  const inRun = !!s.run && !VIEWS[s.view] || name === 'end';
  const tier = inRun ? CONTENT.BIOMES[s.run?.map?.biome]?.tier ?? 1 : 0;
  body.dataset.ossTier = String(tier);
  body.style.setProperty('--oss-depth', String(DEPTH[tier] ?? 0));
  if (shown !== name) {
    const root = document.querySelector('#app > .oss');
    if (root && shown !== null) {
      root.scrollTop = 0;
      root.classList.add('screen-in');
    }
    shown = name;
    visit += 1;
  }
  mod.after?.(ctxOf(core));
  queueTuto(core, tutoKey(name, s));
}

/* ---------- Tutos d'écran ---------- */

/** Écrans qui ont leur tuto ; le combat appelle les siens (combat, farkle, poison…) à ses moments calmes. */
const SCREEN_TUTOS = new Set(['reward', 'shop', 'forge', 'event', 'treasure', 'cursed', 'sanctuary', 'gamble', 'passeur', 'chapel', 'end']);
/** Au plus, attente des animations d'entrée (l'arrivée de l'accueil dure ≈ 660 ms). */
const ENTRY_WAIT_MAX = 1500;
/** Un temps pour voir l'écran avant que la carte monte. */
const ENTRY_PAUSE = 250;

/**
 * Leçons d'un écran, dans l'ordre où elles servent : la première pas encore vue passe, une seule par visite.
 * Le reste attend la visite où il sera utile (fioles une fois blessé, salles quand il y en a une à portée…).
 */
export function screenLessons(name, s) {
  const { meta, run } = s;
  switch (name) {
    case 'home': return ['home:0'];
    case 'prerun': return ['prerun:0', meta.cercleMax > 0 && 'prerun:1'];
    case 'entry': return [run.biomeIndex > 0 && 'home:1'];
    case 'map': return [
      'map:0',
      run.hp < run.maxHp && 'map:2',
      RUN.reachableNodes(run).some((n) => n.kind !== 'combat') && 'map:1',
      run.cendres > 0 && 'home:2',
    ];
    case 'chapel': return [s.ui?.chapel?.tab === 'codex' ? 'codex' : 'chapel'];
    default: return SCREEN_TUTOS.has(name) ? [name] : [];
  }
}

let served = ''; // dernier passage qui a eu sa carte

function tutoKey(name, s) {
  const key = screenLessons(name, s).find((k) => k && !tuto.isSeen(k)) ?? null;
  return key && served !== `${visit}:${key === 'codex' ? 'codex' : name}` ? key : null;
}

let tutoTimer = 0;
let tutoFor = null;

/** Fin des animations d'entrée de l'écran (les animations sans fin, comme la lueur des salles, ne comptent pas). */
function entrySettled(root) {
  const anims = (root?.getAnimations?.({ subtree: true }) ?? []).filter((a) => {
    const t = a.effect?.getComputedTiming?.();
    return t && Number.isFinite(t.endTime) && a.playState !== 'finished';
  });
  if (!anims.length) return Promise.resolve();
  return Promise.race([
    Promise.allSettled(anims.map((a) => a.finished)),
    new Promise((r) => setTimeout(r, ENTRY_WAIT_MAX)),
  ]);
}

function queueTuto(core, key) {
  if (!key || tutoFor === key || tuto.isOff() || tuto.isSeen(key)) return;
  clearTimeout(tutoTimer);
  tutoFor = key;
  tutoTimer = setTimeout(async () => {
    await passage.settled(); // l'ancien écran, en calque, finit de partir
    await entrySettled(document.querySelector('#app > .oss'));
    const still = () => session.active() && tutoKey(current()[0], session.state()) === key;
    if (still()) await new Promise((r) => setTimeout(r, ENTRY_PAUSE));
    tutoTimer = 0;
    tutoFor = null;
    if (still() && tuto.maybe(core, key)) served = `${visit}:${key === 'codex' ? 'codex' : current()[0]}`;
  }, 0);
}

/** Ligne de la bannière de l'écran Jouer. */
export function bannerMeta() {
  let run = session.state().run;
  if (!session.active()) {
    try {
      run = META.loadRun();
    } catch {
      run = null;
    }
  }
  if (!run || run.phase === 'victory' || run.phase === 'defeat') return 'Seul';
  const biome = CONTENT.BIOMES[run.map?.biome]?.name;
  return biome ? `Descente en cours : ${biome}` : 'Descente en cours';
}

export const actions = Object.assign(
  {},
  kit.actions,
  tuto.actions,
  ...[home, prerun, chapel, end, passeur, entry, map, combat, reward, shop, forge, event, treasure, cursed, sanctuary, gamble].map((m) => m.actions ?? {})
);

if (testMode && typeof window !== 'undefined') {
  window.__oss = { session, run: RUN, combat: COMBAT, meta: META, content: CONTENT, entry };
}
