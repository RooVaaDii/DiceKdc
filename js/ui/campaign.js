// Campagne legacy (« La Compagnie des Dés ») : façade de l'interface. Mêmes exports qu'avant la découpe (v85) ;
// le code est dans js/ui/camp/ :
//   start.js    page Campagne (campagnes gardées, sceaux), héros, héritier, explication        (lot A)
//   route.js    acte, carte, taverne, rencontre, trésor, chronique                               (lot B)
//   fight.js    haut de l'écran de combat, feuilles du combat                                    (lot C)
//   fight-fx.js séquence animée du combat, gains de cœurs et de boucliers                        (lot C)
//   rewards.js  victoire, retraite, talent, dé pipé, relique, légende                            (lot D)
//   kit.js      composants communs de la refonte (et morceaux hérités partagés) ; motion.js : transitions
// render, after et actions agrègent ceux des modules. La logique est dans js/campaign/engine.js ; les données
// dans js/campaign/data.js.
import * as KIT from './camp/kit.js';
import * as START from './camp/start.js';
import * as ROUTE from './camp/route.js';
import * as FIGHT from './camp/fight.js';
import * as REWARDS from './camp/rewards.js';
import { pulseGains } from './camp/fight-fx.js';
import { reduced } from './camp/motion.js';
import { maybeIntro } from './camp/start.js';

export { heartsHtml } from './camp/kit.js';
export { intentText, fightTop, openBank, openCry } from './camp/fight.js';
export { introHtml, maybeIntro, savedCount, setupHtml } from './camp/start.js';
export { afterFight } from './camp/fight-fx.js';

/* ------------------------------------------------------------------ */
/* Écrans                                                             */
/* ------------------------------------------------------------------ */

const SCREENS = { ...START.screens, ...ROUTE.screens, ...REWARDS.screens };

export function render(g, core) {
  const c = g.campaign;
  const f = SCREENS[c.screen] ?? SCREENS.map;
  return f(g, core);
}

/** Écrans hors combat : entrées en cascade, barres d'XP qui se remplissent, compteurs, sceaux. */
let campShown = '';
let campScreen = null; // écran de campagne affiché (carte, taverne…) : remise en haut au changement

export function after(g, core) {
  const c = g?.campaign;
  if (!c) return;
  pulseGains(g);
  const key = `${c.id}|${c.screen}|${c.act}|${c.step}|${c.actor}|${c.queue.length}`;
  if (key === campShown) return;
  campShown = key;
  maybeIntro(g, core);
  // écrans du kit (.ck-screen, sans .camp) comme écrans hérités ; afterShown est appelé même en mouvement réduit :
  // chaque module y gère lui-même ce cas (placement de la carte sur l'étape du jour, etc.)
  const root = document.querySelector('#app .camp') ?? document.querySelector('#app .screen');
  if (!root) return;
  // nouvel écran de campagne : il part du haut (l'écran est mis à jour sur place et gardait le défilement de la
  // carte : taverne ouverte déjà défilée, titre et or cachés). La carte se recale ensuite sur l'étape (afterShown).
  if (c.screen !== campScreen) {
    campScreen = c.screen;
    const sc = document.querySelector('#app .screen');
    if (sc) sc.scrollTop = 0;
  }
  if (reduced()) {
    for (const m of [START, ROUTE, REWARDS]) m.afterShown?.(g, core, root);
    return;
  }
  const stagger = (sel, base = 0, step = 70) =>
    root.querySelectorAll(sel).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: base + Math.min(i, 5) * step, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  stagger('.camp-head, .act-card > *, .scroll-card > *', 0, 30);
  stagger('.class-card, .relic-card, .talent-card, .camp-card, .shop-item, .tav-buy, .ev-choice, .hero-line, .vic-hero, .sp-medal', 60, 40);
  for (const m of [START, ROUTE, REWARDS]) m.afterShown?.(g, core, root);
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

/** Actions réservées au héros qui choisit (table partagée). */
export const SEATED = ['camp-talent', 'camp-dice-pick', 'camp-dice-drop', 'camp-dice-place', 'camp-dice-skip', 'camp-heir'];

export const actions = { ...KIT.actions, ...START.actions, ...ROUTE.actions, ...FIGHT.actions, ...REWARDS.actions };
