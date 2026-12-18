// Coquille : barre d'onglets (Jouer, Table, Classement, Règles), pastille de la table en direct,
// glissé vers le bas pour fermer la feuille (#sheet).
//
// La barre est dans index.html (#tabs) ; elle est masquée en partie par le CSS (body[data-screen="game"]),
// le menu ≡ de l'écran de jeu la remplace (sur ordinateur, elle devient un rail à gauche et reste visible :
// css/wide-shell.css). Pendant le tirage et sur l'écran de fin, « Jouer » ouvre le
// menu de la partie (data-act="menu-open", traité par app.js).
//
// Contrat : initShell({ onTab }), setTab(name), setLiveBadge({ active, status, peers }), setSearchBadge(on)
// (pastille de l'onglet Jouer pendant une recherche d'adversaire en ligne : js/ui/online.js).
import { getGame, paneOpen, core } from '../core.js';
import { sheetCentered } from './wide.js';

const $ = (id) => document.getElementById(id);
const tabs = () => [...document.querySelectorAll('#tabs .tab[data-tab]')];

let onTabCb = null;
let started = false;

/** Partie en cours, aucun panneau ouvert : « Jouer » porte l'action menu-open. */
function syncJouer() {
  const t = document.querySelector('#tabs .tab[data-tab="jouer"]');
  if (!t) return;
  if (getGame() && getGame().phase !== 'over' && !paneOpen()) {
    t.dataset.act = 'menu-open';
    t.setAttribute('aria-haspopup', 'dialog');
    t.setAttribute('aria-label', 'Jouer : menu de la partie');
  } else {
    delete t.dataset.act;
    t.removeAttribute('aria-haspopup');
    t.removeAttribute('aria-label');
  }
}

/* ---------- Feuille : glisser vers le bas pour fermer ---------- */

let drag = null; // { id, y0, el }
function onSheetDown(e) {
  const el = e.target.closest?.('#sheet .sheet');
  if (!el || e.button !== 0) return;
  // feuille centrée (boîte au milieu, à partir de 700 × 520) : pas de glissé, son transform la centre
  if (sheetCentered()) return;
  // depuis la poignée, ou n'importe où si la feuille n'a pas défilé (hors contrôles)
  const grab = e.target.closest('.sheet-grab') || (el.scrollTop <= 0 && !e.target.closest('button, input, a, [data-act], .no-drag'));
  if (!grab) return;
  drag = { id: e.pointerId, y0: e.clientY, el, dy: 0 };
}
function onSheetMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dy = Math.max(0, e.clientY - drag.y0);
  if (drag.dy > 4) drag.el.style.transform = `translateY(${drag.dy}px)`;
}
function onSheetUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { el, dy } = drag;
  drag = null;
  if (dy > 80) core.closeModal();
  else el.style.transform = '';
}

export function initShell({ onTab } = {}) {
  onTabCb = onTab ?? null;
  if (started) return;
  started = true;

  $('tabs')?.addEventListener('click', (e) => {
    const t = e.target.closest('.tab[data-tab]');
    if (!t) return;
    // « Jouer » en partie : l'action menu-open est traitée par le gestionnaire du document (app.js)
    if (t.dataset.act) return;
    onTabCb?.(t.dataset.tab);
  });

  document.addEventListener('pointerdown', onSheetDown);
  addEventListener('pointermove', onSheetMove, true);
  addEventListener('pointerup', onSheetUp, true);
  addEventListener('pointercancel', onSheetUp, true);

  // Écran ou panneau changé : l'onglet Jouer suit (menu de la partie ou préparation).
  new MutationObserver(() => syncJouer()).observe(document.body, { attributes: true, attributeFilter: ['data-tab', 'data-screen'] });
  syncJouer();
}

export function setTab(name) {
  for (const t of tabs()) {
    const on = t.dataset.tab === name;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  syncJouer();
}

export function setLiveBadge({ active, status, peers } = {}) {
  const t = document.querySelector('#tabs .tab[data-tab="table"]');
  const b = t?.querySelector('.tab-badge');
  if (!b) return;
  b.hidden = !active;
  b.className = `tab-badge${active ? ` s-${status}` : ''}`;
  b.textContent = active ? String(status === 'online' ? Math.max(1, peers | 0) : status === 'connecting' ? '…' : '!') : '';
  t.setAttribute('aria-label', active ? `Table : ${core.liveLabel()}` : 'Table');
}

/** Pastille de l'onglet Jouer : une recherche d'adversaire en ligne tourne (elle continue pendant qu'on navigue). */
export function setSearchBadge(on) {
  const t = document.querySelector('#tabs .tab[data-tab="jouer"]');
  if (!t) return;
  let b = t.querySelector('.tab-badge');
  if (!b && !on) return;
  if (!b) {
    b = document.createElement('span');
    b.className = 'tab-badge s-search';
    b.innerHTML = '<span class="sr-only">recherche d’un adversaire en cours</span>';
    t.append(b);
  }
  b.hidden = !on;
}
