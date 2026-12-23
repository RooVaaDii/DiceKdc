// Porte de L'Ossuaire : ce que l'accueil et js/app.js en savent sans charger le mode (js/ui/ossuaire.js, ses écrans,
// son contenu et ses feuilles de style : le quart du code). Le mode arrive au repos, ou au premier toucher.
//
//   active() render before after actions     comme js/ui/ossuaire.js ; rien tant qu'il n'est pas chargé
//   open(core)        entre dans le mode ; le charge d'abord s'il le faut (la bannière dit « Ouverture… »)
//   bannerMeta()      ligne de la bannière : « Seul », ou la descente en cours
//   preload()         charge sans ouvrir, sans rien dire en cas d'échec
//   homeArt()         images de l'accueil du mode, à préparer depuis l'écran Jouer (js/app.js) ; vide tant qu'il n'est pas chargé
//   init({ onLoad, onFail })   app.js : actions du mode à fusionner ; chargement raté (vrai = l'app se recharge)
//
// Échec : une feuille propose de réessayer. Un import raté peut le rester pour toute la vie de la page (cache des
// modules) : si le réseau répond à nouveau, le deuxième échec recharge l'app, qui rouvre le mode (js/app.js).
import { testMode } from '../core.js';
import * as IMG from './images.js';

/** Feuilles du mode, dans l'ordre. Une fois l'app construite (scripts/build.mjs) : une seule, avec empreinte. */
const SHEETS = typeof __OSS_CSS__ === 'undefined' ? ['kit', 'home', 'combat', 'route', 'mat', 'fx', 'tuto', 'decor', 'map'].map((n) => `css/ossuaire-${n}.css`) : __OSS_CSS__;

/** Sauvegarde de la descente et noms des biomes : tenus à l'identique de js/ossuaire (tests/ossuaire-porte.test.js). */
export const RUN_KEY = 'des-de-taverne.ossuaire.run.v1';
export const BIOME_NAMES = {
  catacombes: 'Catacombes',
  carrieres: 'Carrières de craie',
  egouts: 'Égouts de la Lèpre',
  scriptorium: 'Scriptorium noyé',
  jardins: 'Jardin des gisants',
  clocher: 'Clocher des Pendus',
  forteresse: 'Forteresse de Sel',
  cathedrale: 'Cathédrale engloutie',
  puits: 'Le Puits',
};

let mod = null; // js/ui/ossuaire.js
let art = null; // js/ui/ossuaire/ahead.js : images de l'écran suivant
let loading = null;
let opening = false;
let fails = 0;
let hooks = {};

export function init(h) {
  hooks = h;
}

/** Une feuille de style, une seule fois ; ratée, elle est retirée pour pouvoir être redemandée. */
function sheet(href) {
  if (document.querySelector(`link[data-oss-css="${href}"]`)) return Promise.resolve();
  return new Promise((ok, ko) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.onload = () => {
      l.dataset.ossCss = href;
      ok();
    };
    l.onerror = () => {
      l.remove();
      ko(new Error(`feuille ${href}`));
    };
    document.head.append(l);
  });
}

function load() {
  if (mod) return Promise.resolve(mod);
  return (loading ??= Promise.all([import('./ossuaire.js'), import('./ossuaire/ahead.js').catch(() => null), ...SHEETS.map(sheet)])
    .then(([m, a]) => {
      mod = m;
      art = a;
      hooks.onLoad?.();
      return m;
    })
    .finally(() => (loading = null)));
}
export const preload = () => load().catch(() => null);

const onHome = () => !!document.querySelector('#app .setup-home');

export function open(core) {
  if (mod) return mod.open(core);
  if (opening) return;
  opening = true;
  core.render();
  load().then(
    () => {
      opening = false;
      // parti ailleurs entre-temps (autre mode, partie, fenêtre) : le mode est prêt, sans s'imposer
      if (onHome() && !core.windowOpen()) mod.open(core);
      else core.render();
    },
    async (e) => {
      console.warn('[ossuaire]', e?.message ?? e);
      const again = fails++ > 0;
      if (await hooks.onFail?.(again)) return;
      opening = false;
      core.render();
      core.openModal(
        `<h2 class="sheet-title">L’Ossuaire n’a pas pu s’ouvrir</h2>
        <p class="sheet-text">Il manque une partie de l’app. Vérifie ta connexion, puis réessaie.</p>
        <div class="sheet-actions">
          <button class="btn btn-primary btn-block" type="button" data-act="oss-retry">Réessayer</button>
          <button class="btn btn-ghost btn-block" type="button" data-act="close">Plus tard</button>
        </div>`,
        'confirm'
      );
    }
  );
}

export const active = () => mod?.active() ?? false;
export const render = (g, core) => mod.render(g, core);
export const before = (g, core) => mod.before?.(g, core);
export function after(g, core) {
  mod.after?.(g, core);
  prepare();
}

/* ---------- Images d'avance (js/ui/images.js) ---------- */

/** À chaque salle, à chaque écran : ce que le suivant montrera ; puis, au repos, le reste du mode. */
let prepared = '';
function prepare() {
  if (!art) return;
  const s = art.state();
  const key = [s.view, s.run?.seed, s.run?.phase, s.run?.biomeIndex, s.run?.currentNodeId].join('|');
  if (key === prepared) return;
  prepared = key;
  try {
    IMG.ahead(art.nextArt(s));
    IMG.fill(art.allArt(s.run));
  } catch (e) {
    console.warn('[images]', e); // l'écran les demandera lui-même
  }
}
export function homeArt() {
  prepared = '';
  try {
    return art && !IMG.thrifty() ? art.homeArt(art.state()) : [];
  } catch {
    return [];
  }
}

const own = {
  'oss-retry': (_el, core) => {
    core.closeModal();
    open(core);
  },
};
export const actions = own;
/** Actions du mode, une fois chargé (app.js les fusionne à onLoad). */
export const modeActions = () => mod?.actions ?? {};

/** Ligne de la bannière de l'écran Jouer. */
export function bannerMeta() {
  if (opening) return 'Ouverture…';
  let run = null;
  try {
    run = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
  } catch {
    /* stockage indisponible ou illisible : pas de descente */
  }
  if (typeof run?.phase !== 'string' || run.phase === 'victory' || run.phase === 'defeat' || !Array.isArray(run.map?.nodes)) return 'Seul';
  const biome = Object.hasOwn(BIOME_NAMES, run.map.biome) ? BIOME_NAMES[run.map.biome] : '';
  return biome ? `Descente en cours : ${biome}` : 'Descente en cours';
}

if (testMode) setTimeout(preload, 0); // ?test=1 : window.__oss dès l'ouverture
