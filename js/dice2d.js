// Dés 2D : face peinte (img/v2/die-face-<style>.webp) et pastilles CSS (géométrie DICE_FACES de sprites.js).
//
// dieHtml(v, style, cls, opts) : un dé pour les emplacements, le pavé des vrais dés, le tirage, les
//   animations. Le dé de la table 3D garde la même matière (stylesFor, dice-styles.js).
// Table2D : la table en 2D (repli sans WebGL 2, bundle absent, contexte perdu, lancer refusé) : dés
//   éparpillés dans la zone de jeu, lancer animé depuis un bord, dés en main sous le pointeur.

import { TINTS } from './dice-styles.js';
import * as SP from './sprites.js';

const STYLES = new Set(['bone', 'marble', 'obsidian', 'amber']);
const FACES = {
  1: ['c'],
  2: ['tr', 'bl'],
  3: ['tr', 'c', 'bl'],
  4: ['tl', 'tr', 'bl', 'br'],
  5: ['tl', 'tr', 'c', 'bl', 'br'],
  6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'],
};

const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- marques des dés à pouvoir (icône du pouvoir sur la face 1) ---------- */

/**
 * URL de la marque : un id de pouvoir (clé de POWERS : 'heraut', 'plombe'…) → son icône (sprites.powerIcon,
 * img/v2/pw-<id>.webp) ; une chaîne qui contient « / », « . » ou « : » est prise telle quelle (URL).
 * null si pas de marque.
 */
export function markUrl(mark) {
  if (!mark || typeof mark !== 'string') return null;
  if (/[/.:]/.test(mark)) return mark;
  try {
    if (typeof SP.powerIcon === 'function') {
      const u = SP.powerIcon(mark);
      if (u) return u;
    }
  } catch {
    /* sprites sans icône pour cet id */
  }
  return `${SP.DIR ?? 'img/v2/'}pw-${mark}.webp`;
}

// Images de marque : la face 1 garde sa pastille tant que l'image n'est pas chargée (ou si elle manque),
// puis les dés déjà posés dans la page (data-mark) sont redessinés avec la marque.
const markState = new Map(); // url -> 'loading' | 'ready' | 'failed'
const markFit = new Map(); // url -> style inline : contenu visible de l'icône (les toiles ont une marge transparente)
// Boîte du contenu visible (alpha > 4 %) en fractions de l'image : l'icône est agrandie pour que ce contenu,
// et non la toile, fasse ≈ 70 % de la face plate, et centrée sur lui (comme la marque des dés 3D).
function measureMark(url, im) {
  try {
    const n = 64;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    let x0 = n, y0 = n, x1 = -1, y1 = -1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 10) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < x0) return;
    const f = Math.max(x1 - x0 + 1, y1 - y0 + 1) / n;
    const r = (v) => Math.round(v * 1000) / 1000;
    markFit.set(url, `--mf:${r(Math.max(0.2, f))};--mcx:${r((x0 + x1 + 1) / 2 / n)};--mcy:${r((y0 + y1 + 1) / 2 / n)}`);
  } catch {
    /* image d'une autre origine : toile entière */
  }
}
function markReady(url) {
  if (!url) return false;
  const st = markState.get(url);
  if (st) return st === 'ready';
  if (typeof Image !== 'function') return false;
  markState.set(url, 'loading');
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => {
    measureMark(url, im);
    markState.set(url, 'ready');
    if (typeof document === 'undefined') return;
    for (const el of document.querySelectorAll('.die2d[data-mark][data-face="1"]')) {
      if (el.dataset.mark === url) setFace(el, 1);
    }
  };
  im.onerror = () => markState.set(url, 'failed');
  im.src = url;
  return false;
}
/** Précharge les marques (ids de pouvoir ou URL) : la face 1 les montre dès le prochain dessin. */
export function preloadMarks(marks = []) {
  for (const m of marks) markReady(markUrl(m));
}

function pips(v, mark = null) {
  if (Number(v) === 1 && mark && markReady(mark)) {
    const fit = markFit.get(mark);
    return `<img class="pip-mark" src="${escAttr(mark)}" alt="" draggable="false" decoding="async"${fit ? ` style="${fit}"` : ''}>`;
  }
  return (FACES[v] ?? []).map((k) => `<i class="pip ${k}"></i>`).join('');
}

/**
 * Un dé 2D en HTML.
 * @param {number} v face 1–6 (0 : face vierge, sans pastille)
 * @param {string} [style] bone | marble | obsidian | amber (défaut bone)
 * @param {string} [cls] classes en plus (ex. « in-slot »)
 * @param {{tag?:string, c?:number, tint?:number, rot?:number, label?:string, attrs?:string, mark?:string|null}} [opts]
 *   tag : élément (span par défaut, « button » pour un dé cliquable) ; c : couleur (data-c, sert à flash()) ;
 *   tint : couleur physique, anneau teinté (vrais dés) ; rot : rotation en degrés ; label : aria-label ;
 *   attrs : attributs bruts en plus (déjà échappés par l'appelant) ;
 *   mark : dé à pouvoir, id du pouvoir ('heraut'…) ou URL d'image : son icône remplace la pastille de la
 *     face 1 (dans le ton de la matière, cf. css/dice.css .pip-mark) ; faces 2–6 inchangées. Le dé garde
 *     data-mark : setFace / tumble la remettent quand il revient sur le 1. Tant que l'image n'est pas
 *     chargée, pastille ordinaire. Pour les emplacements, cartes du tirage, fenêtres :
 *       dieHtml(v, styleOf(game, c), 'in-slot', { mark: marksFor(game)[c] })   (dice-styles.js)
 */
export function dieHtml(v, style = 'bone', cls = '', opts = {}) {
  const st = STYLES.has(style) ? style : 'bone';
  const tag = opts.tag === 'button' ? 'button' : opts.tag === 'div' ? 'div' : 'span';
  const mark = markUrl(opts.mark);
  const vars = [];
  if (Number.isFinite(opts.rot)) vars.push(`--rot:${Math.round(opts.rot)}deg`);
  if (Number.isInteger(opts.tint) && TINTS[opts.tint]) vars.push(`--tint:${TINTS[opts.tint]}`);
  const attrs = [
    `class="die2d${Number.isInteger(opts.tint) ? ' tinted' : ''}${cls ? ` ${escAttr(cls)}` : ''}"`,
    `data-style="${st}"`,
    `data-face="${Number(v) || 0}"`,
    Number.isInteger(opts.c) ? `data-c="${opts.c}"` : '',
    mark ? `data-mark="${escAttr(mark)}"` : '',
    tag === 'button' ? 'type="button"' : '',
    opts.label ? `aria-label="${escAttr(opts.label)}"` : tag === 'button' ? `aria-label="Dé ${Number(v) || ''}"` : 'aria-hidden="true"',
    vars.length ? `style="${vars.join(';')}"` : '',
    opts.attrs ?? '',
  ].filter(Boolean);
  return `<${tag} ${attrs.join(' ')}><span class="face">${pips(v, mark)}</span></${tag}>`;
}

/** Même dé, en élément DOM. */
export function dieEl(v, style, cls, opts) {
  const t = document.createElement('template');
  t.innerHTML = dieHtml(v, style, cls, opts);
  return t.content.firstElementChild;
}

/** Change la face d'un dé 2D existant (pastilles, ou marque sur le 1 si le dé en porte une : data-mark). */
export function setFace(el, v, style) {
  if (!el) return;
  el.dataset.face = String(v);
  if (style && STYLES.has(style)) el.dataset.style = style;
  const f = el.querySelector('.face');
  if (f) f.innerHTML = pips(v, el.dataset.mark || null);
}

/* ------------------------------------------------------------------ */
/* Table 2D                                                            */
/* ------------------------------------------------------------------ */

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = () => !reduced() && typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
const rnd = (a, b) => a + Math.random() * (b - a);

const HAND_SPOTS = [[-0.62, -0.5], [0.5, -0.62], [0.05, 0.12], [-0.6, 0.62], [0.62, 0.5], [-0.05, -1.05]];

/**
 * Table de dés 2D dans un calque positionné. Coordonnées en px du calque.
 * dice : [{c, v, style, selected, bad}]
 */
export class Table2D {
  constructor(layer, { onClick } = {}) {
    this.layer = layer;
    this.onClick = onClick;
    this.box = document.createElement('div');
    this.box.className = 'dice2d';
    layer.appendChild(this.box);
    this.zone = { x: 0, y: 0, w: layer.clientWidth || 300, h: layer.clientHeight || 200 };
    this.size = 48;
    this.recs = new Map(); // c -> { el, u, v, rot, face, style }
    this.interactive = false;
    this.invalid = false;
    this.hand = null;
  }

  destroy() {
    this.box.remove();
    this.recs.clear();
    this.hand = null;
  }

  setSize(px) {
    this.size = Math.max(24, Math.round(px));
    this.box.style.setProperty('--d2', `${this.size}px`);
    this.recs.forEach((r) => this.#place(r));
  }

  /** zone {x, y, w, h} en px du calque ; les dés posés suivent proportionnellement. */
  setZone(z) {
    if (!z || !(z.w > 0) || !(z.h > 0)) return;
    this.zone = z;
    this.recs.forEach((r) => this.#place(r));
  }

  #center(r) {
    const m = this.size / 2 + 4;
    const z = this.zone;
    return { x: z.x + m + r.u * Math.max(0, z.w - 2 * m), y: z.y + m + r.v * Math.max(0, z.h - 2 * m) };
  }

  #place(r) {
    const p = this.#center(r);
    r.el.style.left = `${p.x - this.size / 2}px`;
    r.el.style.top = `${p.y - this.size / 2}px`;
    r.el.style.width = r.el.style.height = `${this.size}px`;
  }

  #spots(n, keep = []) {
    const z = this.zone;
    const m = this.size / 2 + 4;
    const uw = Math.max(1, z.w - 2 * m);
    const uh = Math.max(1, z.h - 2 * m);
    const fixed = keep.map((r) => this.#center(r));
    for (let attempt = 0; attempt < 30; attempt++) {
      const minD = this.size * (1.45 - attempt * 0.03);
      const out = [];
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        let placed = false;
        for (let t = 0; t < 300; t++) {
          const u = Math.random();
          const v = Math.random();
          const x = z.x + m + u * uw;
          const y = z.y + m + v * uh;
          if (out.concat(fixed).every((s) => Math.hypot(s.x - x, s.y - y) >= minD)) {
            out.push({ u, v, x, y, rot: Math.round(rnd(-35, 35)) });
            placed = true;
            break;
          }
        }
        if (!placed) ok = false;
      }
      if (ok) return out;
    }
    return Array.from({ length: n }, (_, j) => ({ u: (j % 3) / 2, v: j < 3 ? 0 : 1, rot: 0 }));
  }

  #create(d, spot) {
    const el = dieEl(d.v, d.style, '', { tag: 'button', c: d.c, rot: spot.rot, mark: d.mark ?? null });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (this.interactive && this.onClick) this.onClick(d.c);
    });
    this.box.appendChild(el);
    const r = { el, u: spot.u, v: spot.v, rot: spot.rot, face: d.v, style: d.style };
    this.recs.set(d.c, r);
    this.#place(r);
    this.#paint(d.c, !!d.selected, !!d.bad);
    return r;
  }

  #paint(c, selected, bad) {
    const r = this.recs.get(c);
    if (!r) return;
    r.selected = selected;
    r.bad = bad;
    r.el.classList.toggle('selected', selected);
    r.el.classList.toggle('invalid', selected && (this.invalid || bad));
    r.el.setAttribute('aria-pressed', selected ? 'true' : 'false');
    r.el.setAttribute('aria-label', `Dé ${r.face}${selected ? ', choisi' : ''}`);
    r.el.disabled = !this.interactive;
  }

  #removeAll(fade) {
    this.recs.forEach((r) => {
      if (fade && canAnimate()) {
        r.el.classList.add('leaving');
        r.el.disabled = true;
        setTimeout(() => r.el.remove(), 360);
      } else r.el.remove();
    });
    this.recs.clear();
  }

  #throwIn(r, i, from) {
    const p = this.#center(r);
    const dx = from.x - p.x;
    const dy = from.y - p.y;
    const spin = (Math.random() < 0.5 ? -1 : 1) * rnd(300, 540);
    const opts = { duration: 640, delay: i * 45, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'backwards' };
    r.el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(.55)`, opacity: 0 },
        { opacity: 1, offset: 0.18 },
        { transform: 'translate(0, 0) scale(1.06)', offset: 0.78 },
        { transform: 'none', opacity: 1 },
      ],
      opts
    );
    r.el.querySelector('.face').animate([{ transform: `rotate(${r.rot + spin}deg)` }, { transform: `rotate(${r.rot}deg)` }], opts);
    return opts.duration + opts.delay;
  }

  /** Point de départ d'un lancer : milieu du bord bas ou haut de la zone, ou la main. */
  #fromPoint(from) {
    const z = this.zone;
    if (from && typeof from === 'object') return from;
    return { x: z.x + z.w / 2, y: from === 'top' ? z.y - this.size : z.y + z.h + this.size };
  }

  /** Remplace la table par un lancer ; résolue à l'arrêt. animate:false = pose directe. */
  roll(dice, { from = 'bottom', animate = true } = {}) {
    this.dropHand();
    this.#removeAll(animate);
    const spots = this.#spots(dice.length);
    const anim = animate && canAnimate();
    const start = this.#fromPoint(from);
    let longest = 0;
    dice.forEach((d, i) => {
      const r = this.#create(d, spots[i]);
      if (anim) longest = Math.max(longest, this.#throwIn(r, i, start));
    });
    // minuterie plutôt que animation.finished : fiable même onglet masqué
    return new Promise((resolve) => setTimeout(resolve, anim ? longest + 40 : 0));
  }

  /** Change la face d'un seul dé, avec une culbute sur place. */
  reface(c, v, style) {
    const r = this.recs.get(c);
    if (!r) return 0;
    r.face = v;
    if (style) r.style = style;
    tumble(r.el, v, style);
    return canAnimate() ? 520 : 0;
  }

  has(c) {
    return this.recs.has(c);
  }

  setSelected(c, on, bad = false) {
    this.#paint(c, !!on, !!bad);
  }

  setInvalid(bad) {
    this.invalid = !!bad;
    this.recs.forEach((r, c) => this.#paint(c, !!r.selected, !!r.bad));
  }

  setInteractive(on) {
    this.interactive = !!on;
    this.recs.forEach((r) => {
      r.el.disabled = !this.interactive;
    });
  }

  /** {x, y, size, angle} en px du calque, ou null. */
  where(c) {
    const r = this.recs.get(c);
    if (!r) return null;
    const p = this.#center(r);
    return { x: p.x, y: p.y, size: this.size, angle: r.rot };
  }

  positions() {
    const out = new Map();
    this.recs.forEach((r, c) => out.set(c, this.where(c)));
    return out;
  }

  clear() {
    this.dropHand();
    this.#removeAll(false);
  }

  /* ---- dés en main ---- */
  grab({ count, styles, marks, x, y }) {
    if (!(count >= 1)) return false;
    this.dropHand();
    this.#removeAll(true);
    this.hand = { els: [], x, y };
    for (let i = 0; i < count; i++) {
      const el = dieEl(1 + Math.floor(Math.random() * 6), styles?.[i] ?? 'bone', 'in-hand', { rot: rnd(-30, 30), mark: marks?.[i] ?? null });
      this.box.appendChild(el);
      this.hand.els.push(el);
    }
    this.#placeHand();
    return true;
  }

  #placeHand() {
    const s = this.size * 0.78;
    this.hand.els.forEach((el, i) => {
      const o = HAND_SPOTS[i % 6];
      el.style.width = el.style.height = `${s}px`;
      el.style.left = `${this.hand.x + o[0] * s - s / 2}px`;
      el.style.top = `${this.hand.y - s * 1.2 + o[1] * s - s / 2}px`;
    });
  }

  moveHand(x, y) {
    if (!this.hand) return;
    this.hand.x = x;
    this.hand.y = y;
    this.#placeHand();
  }

  release(dice) {
    if (!this.hand) return this.roll(dice);
    const from = { x: this.hand.x, y: this.hand.y - this.size * 1.2 };
    this.dropHand();
    return this.roll(dice, { from });
  }

  dropHand() {
    if (!this.hand) return;
    this.hand.els.forEach((el) => el.remove());
    this.hand = null;
  }

  holding() {
    return !!this.hand;
  }
}

/** Culbute d'un dé 2D vers une nouvelle face (Tricheur, Héraut, Plombé). */
export function tumble(el, v, style) {
  if (!el) return;
  if (!canAnimate()) {
    setFace(el, v, style);
    return;
  }
  const face = el.querySelector('.face');
  const a = el.animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-38%) scale(1.12) rotate(-14deg)', offset: 0.35 },
      { transform: 'translateY(-46%) scale(1.16) rotate(8deg)', offset: 0.5 },
      { transform: 'translateY(0) scale(.94, 1.06)', offset: 0.82 },
      { transform: 'none' },
    ],
    { duration: 520, easing: 'cubic-bezier(.3,.6,.4,1)' }
  );
  if (face) face.animate([{ filter: 'none' }, { filter: 'blur(1.5px) brightness(1.25)', offset: 0.45 }, { filter: 'none' }], { duration: 520 });
  setTimeout(() => setFace(el, v, style), 230);
  return a;
}
