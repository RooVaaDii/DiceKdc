// Petites animations d'interface : éclats d'or au toucher, dés qui volent jusqu'aux emplacements,
// chiffres qui défilent, pluie de feuilles d'or et de fleurons. Calque #fx-ui, qui ne bloque jamais les touches.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');

let layer = null;
function getLayer() {
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'fx-ui';
    layer.setAttribute('aria-hidden', 'true');
  }
  if (!layer.isConnected) document.body.append(layer);
  return layer;
}

/** Vide le calque (annulation, changement d'écran). */
export function clearLayer() {
  if (layer) layer.replaceChildren();
}

function later(el, ms) {
  setTimeout(() => el.remove(), ms);
}

/** Éclat au toucher : un anneau et quelques losanges d'or (ou de couleur). */
export function tapBurst(x, y, tone = 'gold') {
  if (reduced()) return;
  const w = document.createElement('div');
  w.className = `tap tap-${tone}`;
  w.style.left = `${x}px`;
  w.style.top = `${y}px`;
  let h = '<i class="tap-ring"></i>';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
    const d = 20 + Math.random() * 16;
    h += `<i class="tap-spark" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px"></i>`;
  }
  w.innerHTML = h;
  getLayer().append(w);
  later(w, 650);
}

/** Rectangle d'origine : DOMRect, ou position de DiceView.where(c) ({x, y, size} au centre, px client). */
function fromRect(from) {
  if (!from) return null;
  if (Number.isFinite(from.left) && Number.isFinite(from.width)) return from;
  if (Number.isFinite(from.x) && Number.isFinite(from.size)) {
    const s = from.size;
    return { left: from.x - s / 2, top: from.y - s / 2, width: s, height: s, angle: from.angle ?? 0 };
  }
  return null;
}

/**
 * Un dé quitte la table et vole, en tournant, jusqu'à sa place (emplacement).
 * from : DOMRect ou DiceView.where(c) ; target : élément d'arrivée.
 */
export function flyDie(html, fromPos, target) {
  const from = fromRect(fromPos);
  if (!target || !from || reduced() || !Element.prototype.animate) return;
  const to = target.getBoundingClientRect();
  if (!to.width || !from.width) return;
  const el = document.createElement('div');
  el.className = 'fly-die';
  el.innerHTML = html;
  Object.assign(el.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  getLayer().append(el);
  target.classList.add('landing');
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const s = to.width / from.width;
  const lift = Math.min(110, 40 + Math.abs(dx) * 0.25);
  const spin = dx < 0 ? -360 : 360;
  const a0 = from.angle ?? 0;
  const anim = el.animate(
    [
      { transform: `translate(0, 0) rotate(${a0}deg) scale(1)` },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) rotate(${a0 + spin * 0.55}deg) scale(${((1 + s) / 2) * 1.12})`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg) scale(${s})` },
    ],
    { duration: 430, easing: 'cubic-bezier(.4,.1,.5,1)' }
  );
  const done = () => {
    el.remove();
    target.classList.remove('landing');
    target.classList.add('landed');
    puff(to.left + to.width / 2, to.top + to.height * 0.85);
  };
  anim.onfinish = done;
  anim.oncancel = done;
}

/** Petit nuage de poussière (un dé qui touche le cuir). */
export function puff(x, y) {
  if (reduced()) return;
  const w = document.createElement('div');
  w.className = 'puff';
  w.style.left = `${x}px`;
  w.style.top = `${y}px`;
  w.innerHTML = Array.from({ length: 5 }, (_, i) => `<i style="--x:${(i - 2) * 9 + (Math.random() * 6 - 3)}px;--d:${i * 18}ms"></i>`).join('');
  getLayer().append(w);
  later(w, 700);
}

/** Fait défiler un nombre affiché, de `from` à `to`. */
export function countUp(el, from, to, ms = 700) {
  if (!el) return;
  if (reduced() || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = 1 - (1 - k) ** 3;
    el.textContent = fmt(from + (to - from) * e);
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  el.textContent = fmt(from);
  requestAnimationFrame(step);
}

/** Pluie de feuilles d'or et de fleurons peints (fin de partie). */
export function confetti(n = 46, ms = 6500) {
  if (reduced()) return;
  const w = document.createElement('div');
  w.className = 'confetti';
  const kinds = ['leaf', 'leaf', 'star', 'lozenge-red', 'leaf', 'fleur', 'lozenge-blue', 'star'];
  let h = '';
  for (let i = 0; i < n; i++) {
    const k = kinds[i % kinds.length];
    const x = Math.random() * 100;
    const dur = 2.6 + Math.random() * 2.4;
    const delay = Math.random() * 2.2;
    const sway = (Math.random() * 60 + 20) * (Math.random() < 0.5 ? -1 : 1);
    const size = 0.7 + Math.random() * 0.7;
    h += `<i class="cf cf-${k}" style="left:${x.toFixed(1)}%;--dur:${dur.toFixed(2)}s;--delay:${delay.toFixed(2)}s;--sway:${sway.toFixed(0)}px;--s:${size.toFixed(2)};--r:${(Math.random() * 720 - 360).toFixed(0)}deg"></i>`;
  }
  w.innerHTML = h;
  getLayer().append(w);
  later(w, ms);
}
