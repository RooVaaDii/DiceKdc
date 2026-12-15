// Petites animations d'interface : éclats d'or au toucher, dés qui volent jusqu'au plateau,
// chiffres qui défilent, pluie de feuilles d'or. Calque #fx-ui, qui ne bloque jamais les touches.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');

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

/** Un dé quitte le pavé et vole, en tournant, jusqu'à sa place sur le plateau. */
export function flyDie(html, from, target) {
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
  const anim = el.animate(
    [
      { transform: 'translate(0, 0) rotate(0deg) scale(1)' },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) rotate(${spin * 0.55}deg) scale(${((1 + s) / 2) * 1.12})`, offset: 0.5 },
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

/** Pluie de feuilles d'or et de fleurons (fin de partie). */
export function confetti(n = 46, ms = 6500) {
  if (reduced()) return;
  const w = document.createElement('div');
  w.className = 'confetti';
  const kinds = ['leaf', 'leaf', 'lozenge', 'lozenge-red', 'lozenge-blue', 'fleur'];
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

/* ---------- Lancer des dés en 3D ---------- */

// Où se trouve chaque face sur le cube (faces opposées : 7), et la rotation qui la ramène face à nous.
const FACE_AT = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
const SHOW = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };

// Hauteur au-dessus du cuir (1 = posé) et part de rotation qui reste, au fil du lancer :
// chute, premier choc, rebond, second choc, petit sautillement, glissade jusqu'à l'arrêt.
const OFFS = [0, 0.4, 0.56, 0.73, 0.83, 0.91, 1];
const HIGH = [1.85, 1, 1.26, 1, 1.06, 1, 1];
const PATH = [1, 0.3, 0.16, 0.05, 0.025, 0.008, 0];
const SPIN = [1, 0.32, 0.15, 0.05, 0.018, 0, 0];
const FALL = 'cubic-bezier(.5,0,.9,.55)';
const RISE = 'cubic-bezier(.1,.45,.5,1)';
const EASE = [FALL, RISE, FALL, RISE, FALL, 'cubic-bezier(.2,.7,.4,1)'];

/**
 * Lance des dés : chacun part d'un coin bas de l'écran comme jeté de la main, tourne sur lui-même en 3D,
 * frappe le plateau, rebondit et s'arrête sur sa face, pile à la place du vrai dé (caché pendant le vol).
 * Rend la durée totale (0 si rien n'est animé) ; onLand(d) est appelé à l'arrêt de chaque dé.
 */
export function throwDice(dice, onLand) {
  if (!dice.length || reduced() || !Element.prototype.animate) return 0;
  const W = innerWidth;
  const H = innerHeight;
  const n = dice.length;
  const dur = 1250;
  const side = Math.random() < 0.5 ? -1 : 1;
  let total = 0;
  dice.forEach((d, i) => {
    const r = d.el.getBoundingClientRect();
    if (!r.width) return onLand?.(d);
    const s = r.width * 0.88;
    const h = s / 2;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    // départ : jetés de la main, depuis un coin bas de l'écran (gauche ou droite), un peu écartés
    const sx = side < 0 ? -s * 0.8 - i * s * 0.25 : W + s * 0.8 + i * s * 0.25;
    const sy = Math.min(H + s * 0.6, cy + 150) + (i - (n - 1) / 2) * s * 0.35 + (Math.random() - 0.5) * 40;
    const dx = sx - cx;
    const dy = sy - cy;
    const sign = () => (Math.random() < 0.5 ? -1 : 1);
    const [fx, fy] = SHOW[d.v] ?? [0, 0];
    const ax = 360 * (2 + Math.floor(Math.random() * 2)) * sign();
    const ay = 360 * (1 + Math.floor(Math.random() * 2)) * sign();
    const az = (120 + Math.random() * 260) * sign();
    const delay = i * 70 + Math.random() * 40;

    const el = document.createElement('div');
    el.className = 'throw';
    el.style.cssText = `left:${cx}px;top:${cy}px;--s:${s}px`;
    const core = ['none', 'rotateY(90deg)', 'rotateX(90deg)'].map((t) => `<i class="tc" style="transform:${t};background:${d.core}"></i>`).join('');
    const faces = [1, 2, 3, 4, 5, 6].map((v) => `<i class="tf" style="transform:${FACE_AT[v]} translateZ(${h}px)">${d.faces[v - 1]}</i>`).join('');
    el.innerHTML = `<i class="th-shadow"></i><div class="th-move"><div class="th-cube">${core}${faces}</div></div>`;
    getLayer().append(el);
    const [shadow, move] = el.children;
    const cube = move.firstElementChild;

    const opt = { duration: dur, delay, fill: 'both' };
    move.animate(
      OFFS.map((offset, k) => ({
        offset,
        easing: EASE[k] ?? 'linear',
        transform: `translate(${dx * PATH[k]}px, ${dy * PATH[k]}px) scale(${HIGH[k]})`,
      })),
      opt
    );
    shadow.animate(
      OFFS.map((offset, k) => {
        const up = HIGH[k] - 1;
        return {
          offset,
          easing: EASE[k] ?? 'linear',
          transform: `translate(${dx * PATH[k] + up * s * 0.55}px, ${dy * PATH[k] + up * s * 0.75}px) scale(${1 + up * 0.5})`,
          opacity: Math.max(0.12, 0.5 - up * 0.32),
        };
      }),
      opt
    );
    const spin = cube.animate(
      OFFS.map((offset, k) => ({
        offset,
        transform: `translateZ(${-h}px) rotateX(${fx + ax * SPIN[k]}deg) rotateY(${fy + ay * SPIN[k]}deg) rotateZ(${az * SPIN[k]}deg)`,
      })),
      opt
    );
    // le choc sur le cuir : un peu de poussière
    setTimeout(() => puff(cx + dx * PATH[1], cy + dy * PATH[1] + s * 0.35), delay + dur * OFFS[1]);
    setTimeout(() => puff(cx + dx * PATH[3], cy + dy * PATH[3] + s * 0.35), delay + dur * OFFS[3]);
    const done = () => {
      onLand?.(d);
      el.remove();
    };
    spin.onfinish = done;
    spin.oncancel = done;
    total = Math.max(total, delay + dur);
  });
  return total;
}
