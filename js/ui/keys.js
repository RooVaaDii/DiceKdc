// Raccourcis clavier (PLAN 3.8, D7). Chaque touche clique le bouton data-act correspondant s'il est à l'écran et
// actif : les règles du jeu (tour de qui, table partagée, « Rien ne marque » jamais automatique) restent celles
// des boutons. Aucun couplage avec game.js. Les touches ne s'affichent que dans la feuille « ? » et dans les
// infobulles (title, avec un pointeur fin).
//
//   Espace          Lancer, ou Relancer                     en partie
//   E               Encaisser                               en partie
//   1 à 6           choisir ou reprendre le n-ième dé du tapis (de gauche à droite)
//   Retour arrière  vider la sélection                      en partie
//   Ctrl/Cmd + Z    annuler le dernier coup                 en partie
//   M, B            menu de la partie, barème               en partie
//   J T C R         Jouer, Table, Classement, Règles        partout
//   ?               cette liste                             partout
//   Échap           fermer la feuille, puis le panneau      (déjà traité par js/app.js)
//
// Garde-fous : rien si le focus est dans un champ, si Ctrl, Cmd ou Alt est tenu (sauf Ctrl/Cmd + Z), si une
// feuille est ouverte, ou, pour Espace et Entrée, si le focus est sur un bouton (il garde son comportement).
// N'écoute que keydown : rien sur un écran tactile sans clavier.
import { finePointer } from './wide.js';

let core = null;
let goTab = null; // onTab de js/app.js
const inGame = () => document.body.dataset.screen === 'game';
const $act = (act, root = document.getElementById('app')) => root?.querySelector(`[data-act="${act}"]`) ?? null;
/** Sous un panneau ouvert (Règles, Classement… posés sur la colonne de la partie), un contrôle recouvert ne répond pas. */
function covered(el) {
  const pane = document.getElementById('pane');
  if (!pane || pane.hidden || pane.contains(el)) return false;
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!top && pane.contains(top);
}
const usable = (el) => !!el && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && el.getClientRects().length > 0 && !covered(el);
function press(el) {
  if (!usable(el)) return false;
  el.click();
  return true;
}

/* Dés du tapis : numérotés de gauche à droite au moment du lancer ; un dé choisi garde son numéro (pour le reprendre). */
let order = { key: '', cs: [] };
function rollKey() {
  const t = core?.getGame?.()?.turn;
  return t?.roll ? JSON.stringify([t.rolls ?? 0, t.roll.map((d) => [d.c, d.v])]) : '';
}
const TOGGLE = '[data-act="game-toggle"][data-c], [data-act="game-rescue"][data-c]';
function dieByNumber(n) {
  const app = document.getElementById('app');
  const zone = app?.querySelector('.dice-zone');
  if (!zone) return null;
  const key = rollKey();
  const onMat = [...zone.querySelectorAll(TOGGLE)];
  if (key !== order.key || !order.cs.length) {
    const xs = onMat.map((el) => [el.dataset.c, el.getBoundingClientRect()]).sort((a, b) => a[1].left - b[1].left || a[1].top - b[1].top);
    const picked = [...app.querySelectorAll(`.kept-pick${TOGGLE.split(',')[0]}`)].map((el) => el.dataset.c);
    order = { key, cs: [...xs.map(([c]) => c), ...picked.filter((c) => !xs.some(([x]) => x === c))] };
  }
  const c = order.cs[n - 1];
  if (c == null) return null;
  return [...app.querySelectorAll(TOGGLE)].find((el) => el.dataset.c === c) ?? null;
}

const TABS = { j: 'jouer', t: 'table', c: 'classement', r: 'regles' };
const tabEl = (name) => document.querySelector(`#tabs .tab[data-tab="${name}"]`);

function onKey(e) {
  if (!core || e.defaultPrevented || e.isComposing) return;
  const t = e.target;
  if (t?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
  if (core.modalOpen()) return; // Échap : js/app.js ; Tab : focus retenu par core.js
  if (document.querySelector('.reveal, .intro')) return; // révélation de palier, annonce de début de partie
  const key = e.key;
  const k = key.length === 1 ? key.toLowerCase() : key;
  const mod = e.ctrlKey || e.metaKey || e.altKey;
  let done = false;

  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k === 'z') {
    if (inGame()) done = press($act('undo'));
  } else if (mod) {
    return;
  } else if (/^(Digit|Numpad)[1-6]$/.test(e.code) && inGame()) {
    // par la position de la touche : sur un clavier AZERTY, la rangée du haut donne « & é " ' ( - » sans Maj
    done = press(dieByNumber(Number(e.code.slice(-1))));
  } else if (key === '?') {
    openKeys();
    done = true;
  } else if (e.shiftKey) {
    return;
  } else if (key === ' ' || key === 'Enter') {
    if (key === 'Enter' || t?.closest?.('button, a, [role="button"], summary')) return;
    if (inGame()) {
      const b = $act('game-roll') ?? $act('game-reroll');
      done = press(b);
    }
  } else if (inGame() && k === 'e') {
    done = press($act('game-bank'));
  } else if (inGame() && key === 'Backspace') {
    done = press($act('game-clear'));
  } else if (inGame() && k === 'm') {
    done = press($act('menu-open'));
  } else if (inGame() && k === 'b') {
    done = press($act('game-bareme'));
  } else if (TABS[k]) {
    // l'onglet s'il est à l'écran (rail, barre), sinon le même chemin (barre masquée en partie sur téléphone)
    done = press(tabEl(TABS[k])) || (goTab ? (goTab(TABS[k]), true) : false);
  }
  if (done) e.preventDefault();
}

const ROWS = [
  ['En partie', [
    ['Espace', 'Lancer, ou relancer'],
    ['E', 'Encaisser'],
    ['1 … 6', 'Choisir ou reprendre un dé du tapis, de gauche à droite'],
    ['⌫', 'Vider la sélection'],
    ['Ctrl Z', 'Annuler le dernier coup (⌘ Z sur Mac)'],
    ['M', 'Menu de la partie'],
    ['B', 'Barème des points'],
  ]],
  ['Partout', [
    ['J', 'Jouer'],
    ['T', 'Table'],
    ['C', 'Classement'],
    ['R', 'Règles'],
    ['Échap', 'Fermer la feuille, puis le panneau'],
    ['?', 'Cette liste'],
  ]],
];

/** Feuille « Raccourcis clavier ». */
export function openKeys() {
  if (!core) return;
  const esc = core.esc;
  core.openModal(
    `<h2 class="sheet-title">Raccourcis clavier</h2>
    ${ROWS.map(([title, rows]) => `<h3 class="keys-h">${esc(title)}</h3>
      <ul class="list keys-list">${rows.map(([k, what]) => `<li class="row"><span class="row-main">${esc(what)}</span><kbd class="key">${esc(k)}</kbd></li>`).join('')}</ul>`).join('')}`,
    'keys-sheet'
  );
}

/* Infobulles : la touche dans le title des boutons (pointeur fin seulement ; rien sur téléphone). */
const TIPS = [
  ['#tabs .tab[data-tab="jouer"]', 'Jouer', 'J'],
  ['#tabs .tab[data-tab="table"]', 'Table', 'T'],
  ['#tabs .tab[data-tab="classement"]', 'Classement', 'C'],
  ['#tabs .tab[data-tab="regles"]', 'Règles', 'R'],
  ['#app [data-act="game-roll"]', 'Lancer', 'Espace'],
  ['#app [data-act="game-reroll"]', 'Relancer', 'Espace'],
  ['#app [data-act="game-bank"]', 'Encaisser', 'E'],
  ['#app [data-act="game-clear"]', 'Vider la sélection', 'Retour arrière'],
  ['#app [data-act="undo"]', 'Annuler', 'Ctrl Z'],
  ['#app [data-act="menu-open"]', 'Menu de la partie', 'M'],
  ['#app [data-act="game-bareme"]', 'Barème des points', 'B'],
];
/** Pose les infobulles (à rappeler après chaque rendu : le rendu sur place peut retirer l'attribut). */
export function decorate() {
  if (!finePointer()) return;
  for (const [sel, label, key] of TIPS) {
    for (const el of document.querySelectorAll(sel)) {
      const tip = `${label} (${key})`;
      if (el.title !== tip) el.title = tip;
    }
  }
}

let started = false;
/** Branchement (js/app.js) : une fois. */
export function initKeys(c, { onTab } = {}) {
  core = c;
  goTab = onTab ?? null;
  if (started) return;
  started = true;
  document.addEventListener('keydown', onKey);
  decorate();
}
