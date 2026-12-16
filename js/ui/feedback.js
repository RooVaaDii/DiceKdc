// Retour d'information de l'app : une petite ligne (toast), jamais bloquante, en file d'attente.
//
//   toast(text, { tone, sub, ms, now })
//     text  texte principal (texte brut, échappé ici)
//     tone  'info' (défaut) | 'good' (encaissé, valide) | 'bad' (rien ne marque) | 'accent' (points en jeu)
//     sub   suite de la ligne, plus discrète (texte brut, facultatif)
//     ms    durée d'affichage, 1 400 ms par défaut
//     now   vrai : passe devant, vide la file (réponse directe à un geste : « Action annulée »…)
//   clearToasts()   efface la ligne affichée et la file
//   toastBusy()     une ligne est affichée ou attend
//
// Placement : #toast est fixe, en haut de l'écran (sous la zone sûre). Si l'écran affiché contient un
// élément [data-toast-anchor] visible (le haut de la zone des dés en partie), la ligne se pose en haut
// de cet élément, sur sa largeur : elle ne couvre jamais les boutons. pointer-events: none partout.

const DEFAULT_MS = 1400;
const MAX_WAITING = 3;
const OUT_MS = 160;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $box = () => document.getElementById('toast');

const waiting = [];
let shown = null; // { el, timer }

export const toastBusy = () => !!shown || waiting.length > 0;

function place(box) {
  const a = document.querySelector('#app [data-toast-anchor]');
  const r = a && a.getClientRects().length ? a.getBoundingClientRect() : null;
  if (r && r.width > 0) {
    box.style.top = `${Math.round(r.top + 8)}px`;
    box.style.left = `${Math.round(r.left)}px`;
    box.style.width = `${Math.round(r.width)}px`;
  } else box.removeAttribute('style');
}

function show(item) {
  const box = $box();
  if (!box) return;
  place(box);
  const el = document.createElement('p');
  el.className = `toast t-${item.tone}`;
  el.innerHTML = `<span class="toast-main">${esc(item.text)}</span>${item.sub ? ` <span class="toast-sub">${esc(item.sub)}</span>` : ''}`;
  box.replaceChildren(el);
  shown = { el, timer: setTimeout(() => hide(el), item.ms) };
}

function hide(el) {
  if (!shown || shown.el !== el) return;
  shown = null;
  el.classList.add('is-out');
  setTimeout(() => el.remove(), OUT_MS);
  const next = waiting.shift();
  if (next) show(next);
}

export function toast(text, { tone = 'info', sub = '', ms = DEFAULT_MS, now = false } = {}) {
  if (!text) return;
  const item = { text: String(text), tone, sub: sub ? String(sub) : '', ms: Math.max(600, ms | 0 || DEFAULT_MS) };
  if (now) {
    clearToasts();
    show(item);
    return;
  }
  if (!shown) return show(item);
  waiting.push(item);
  while (waiting.length > MAX_WAITING) waiting.shift();
}

export function clearToasts() {
  waiting.length = 0;
  if (shown) clearTimeout(shown.timer);
  shown = null;
  $box()?.replaceChildren();
}
