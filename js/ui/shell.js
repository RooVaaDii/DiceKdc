// Coquille persistante (agent D) : disposition (portrait / wide / low), onglets, pastille de la table,
// travées de la scène (panel.js) rafraîchies à chaque rendu de #app.
//
// Contrat (PLAN section 7) : initShell({ onTab }), setTab(name), setLiveBadge({ active, status, peers }),
// layout() -> 'portrait' | 'wide' | 'low' ; évènement `dk:layout` sur window (detail : { layout }).
import { getGame, paneOpen, core } from '../core.js';
import * as panel from './panel.js';

// Mêmes requêtes que les feuilles de style (game-*.css) et que le script en tête d'index.html.
const Q = {
  portrait: '(max-aspect-ratio: 5/4)',
  low: '(min-aspect-ratio: 1001/800) and (max-height: 599.98px)',
};
const mq = { portrait: matchMedia(Q.portrait), low: matchMedia(Q.low) };

export function layout() {
  if (mq.portrait.matches) return 'portrait';
  if (mq.low.matches) return 'low';
  return 'wide';
}

let current = null;
function applyLayout() {
  const l = layout();
  document.documentElement.dataset.layout = l;
  document.body.dataset.layout = l;
  if (l === current) return;
  const first = current === null;
  current = l;
  if (!first) window.dispatchEvent(new CustomEvent('dk:layout', { detail: { layout: l } }));
}

const $ = (id) => document.getElementById(id);
const tabs = () => [...document.querySelectorAll('#tabs .tab[data-tab]')];

let onTabCb = null;
let started = false;

/** Pendant une partie (aucun panneau ouvert), « Jouer » ouvre le menu : l'onglet porte alors l'action menu-open. */
function syncJouer() {
  const t = document.querySelector('#tabs .tab[data-tab="jouer"]');
  if (!t) return;
  const menu = !!getGame() && !paneOpen();
  if (menu) {
    t.dataset.act = 'menu-open';
    t.setAttribute('aria-haspopup', 'dialog');
    t.setAttribute('aria-label', 'Jouer — menu de la partie');
  } else {
    delete t.dataset.act;
    t.removeAttribute('aria-haspopup');
    t.removeAttribute('aria-label');
  }
}

function refresh() {
  syncJouer();
  try {
    panel.updateBays(core);
  } catch (e) {
    console.warn('[panel]', e);
  }
}

export function initShell({ onTab } = {}) {
  onTabCb = onTab ?? null;
  applyLayout();
  if (started) return;
  started = true;
  for (const q of Object.values(mq)) q.addEventListener('change', applyLayout);
  addEventListener('resize', applyLayout);

  $('tabs')?.addEventListener('click', (e) => {
    const t = e.target.closest('.tab[data-tab]');
    if (!t) return;
    // « Jouer » en partie : l'action menu-open est traitée par le gestionnaire du document (app.js)
    if (t.dataset.act) return;
    onTabCb?.(t.dataset.tab);
  });

  // Chaque rendu de #app (écran, partie) et chaque ouverture de panneau : travées et onglet Jouer à jour.
  const app = $('app');
  let queued = false;
  const later = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      refresh();
    });
  };
  if (app) new MutationObserver(later).observe(app, { childList: true });
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['data-tab', 'data-screen'] });
  later();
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
  b.className = `tab-badge ${active ? `s-${status}` : ''}`;
  const n = status === 'online' ? Math.max(1, peers | 0) : status === 'connecting' ? '…' : '!';
  b.querySelector('.tab-count').textContent = active ? String(n) : '';
  t.setAttribute('aria-label', active ? `Table : ${core.liveLabel()}` : 'Table');
}

// Disposition posée dès le chargement du module (avant le premier rendu de app.js).
applyLayout();
