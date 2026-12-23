// L'Ossuaire : état du mode (ouvert ou non), méta et run vivantes, écran hors run, état d'interface.
// Seul chemin par lequel l'interface mute la run (act) ou la méta (actMeta) ; chaque geste sauvegarde puis redessine.
//
//   active()                     vrai quand le mode est ouvert
//   open(core)                   entre dans le mode : charge méta et run, view = 'home', core.render()
//   close(core)                  sort vers l'écran Jouer (run sauvegardée), core.render()
//   state()                      { meta, run, view, ui } (objets vivants)
//   act(core, fn, ...args)       fn(run, ...args) ; sauvegarde (run + méta) ; core.render() ; retourne le résultat de fn
//   actMeta(core, fn, ...args)   fn(meta, ...args) ; sauvegarde ; core.render()
//   go(core, view)               'home' | 'prerun' | 'chapel' | 'end' | null (null = écran de la run)
//   startRun(core, opts)         newRun(meta, opts) ; view = null ; render (une descente en cours est d'abord abandonnée)
//   abandon(core)                recordRunEnd(meta, run, false) ; run = null ; view = 'home'
//   finish(core)                 run.phase devenue victory/defeat : fin enregistrée une seule fois, view = 'end'
//
// Fin de run : le moteur (finishCombat) appelle déjà recordRunEnd. Pour ne jamais compter deux fois, on note
// meta.runs au moment où la run devient la run courante (runsMark) : si le compteur a bougé, la fin est enregistrée.
// La run finie reste dans state().run (écran de fin) mais n'est plus sauvegardée ; quitter l'écran de fin l'oublie.
//
// Progression gardée avec le profil (js/ossuaire/cloud.js) : lue à l'ouverture, envoyée au retour à l'accueil, à la fin
// d'une descente et à l'achat, jamais pendant un combat. Ce qui revient du serveur complète la méta en place.
//
// act n'appelle PAS finishCombat : l'écran de combat garde la main pour animer, puis appelle
// act(core, finishCombat, meta) lui-même. ui : état d'interface libre, non sauvegardé, rangé par écran (ui.map…).
import { loadMeta, saveMeta, loadRun, saveRun, recordRunEnd } from '../../ossuaire/core/meta.js';
import { newRun } from '../../ossuaire/core/run.js';
import * as CLOUD from '../../ossuaire/cloud.js';

const VIEWS = ['home', 'prerun', 'chapel', 'end'];
const ENDED = ['victory', 'defeat'];

const S = { meta: null, run: null, view: 'home', ui: {} };
let on = false;
let runsMark = 0;
/** Runs dont la fin est déjà enregistrée (par le moteur ou par settle) : jamais deux fois. */
const recorded = new WeakSet();

export const ended = (run) => !!run && ENDED.includes(run.phase);

export function active() {
  return on;
}

export function state() {
  return S;
}

/** Sauvegarde la méta, et la run si elle est en cours (une run finie efface la sauvegarde). */
function persist() {
  if (S.meta) saveMeta(S.meta);
  saveRun(S.run && !ended(S.run) ? S.run : null);
}

/** Ce que le profil sait de plus : fusionné dans la méta vivante, sauvegardé, redessiné hors descente seulement. */
function receive(core, merged) {
  const extra = merged.runs - (S.meta.runs ?? 0);
  Object.assign(S.meta, merged);
  runsMark += extra; // des descentes jouées ailleurs ne comptent pas pour la fin de celle-ci
  saveMeta(S.meta);
  if (on && S.view !== null) core.render();
}

const syncCloud = (core, force = false) => void CLOUD.sync(() => S.meta, { force, apply: (m) => receive(core, m) });

function adopt(run) {
  S.run = run;
  runsMark = S.meta?.runs ?? 0;
}

export function open(core) {
  S.meta = loadMeta();
  adopt(loadRun());
  S.view = 'home';
  S.ui = {};
  on = true;
  core.closeModal?.();
  core.render();
  syncCloud(core, true);
}

export function close(core) {
  persist();
  on = false;
  S.view = 'home';
  S.ui = {};
  if (typeof document !== 'undefined') {
    delete document.body.dataset.oss;
    delete document.body.dataset.ossTier;
    document.body.style.removeProperty('--oss-depth');
  }
  core.closeModal?.();
  core.render();
}

/** Run devenue victory/defeat : enregistre la fin si le moteur ne l'a pas fait, puis l'écran de fin. */
function settle() {
  const run = S.run;
  if (!ended(run)) return false;
  if (!recorded.has(run)) {
    if ((S.meta?.runs ?? 0) === runsMark) recordRunEnd(S.meta, run, run.phase === 'victory');
    recorded.add(run);
  }
  S.view = 'end';
  return true;
}

export function act(core, fn, ...args) {
  if (!S.run) return undefined;
  let out;
  try {
    out = fn(S.run, ...args);
  } catch (e) {
    console.error('[ossuaire]', e);
  }
  const over = settle();
  persist();
  core.render();
  if (over) syncCloud(core);
  return out;
}

export function actMeta(core, fn, ...args) {
  let out;
  try {
    out = fn(S.meta, ...args);
  } catch (e) {
    console.error('[ossuaire]', e);
  }
  persist();
  core.render();
  syncCloud(core);
  return out;
}

export function go(core, view) {
  const next = VIEWS.includes(view) ? view : null;
  // quitter l'écran de fin : la run finie est oubliée
  if (next !== 'end' && ended(S.run)) S.run = null;
  S.view = next === null && !S.run ? 'home' : next;
  core.closeModal?.();
  core.render();
  if (S.view === 'home') syncCloud(core);
}

export function startRun(core, opts = {}) {
  // une descente en cours qu'on remplace compte comme une défaite (méta : descentes, profondeur ; cendres portées perdues)
  if (S.run && !ended(S.run) && (S.meta.runs ?? 0) === runsMark) recordRunEnd(S.meta, S.run, false);
  adopt(newRun(S.meta, opts));
  S.view = null;
  S.ui = {};
  persist();
  core.closeModal?.();
  core.render();
}

export function abandon(core) {
  if (S.run && !ended(S.run) && (S.meta.runs ?? 0) === runsMark) recordRunEnd(S.meta, S.run, false);
  S.run = null;
  S.view = 'home';
  S.ui = {};
  persist();
  core.closeModal?.();
  core.render();
  syncCloud(core);
}

export function finish(core) {
  if (!settle()) return;
  persist();
  core.render();
  syncCloud(core);
}
