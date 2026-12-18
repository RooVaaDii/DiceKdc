// Effets animés autour du cadre d'une bannière : halo d'or, flammes, braises, arcanes, éclairs.
// Tout est en SVG vectoriel (net à toute taille, sans WebGL) : des traînées effilées qui font le tour du cadre
// (tirets animés sur le contour, superposés du plus large et plus pâle au plus fin et plus vif), et des
// éléments qui suivent le contour (animateMotion) : langues de feu, braises, runes, étincelles, arcs électriques.
// Les variations (tirets, opacité, échelle, montée) sont des animations CSS (css/profile.css : fx-*), bien moins
// coûteuses que leurs équivalents SMIL ; seuls les trajets le long du contour restent en animateMotion.
//
//   fxHtml(kind, cls, h, pad) calque <svg> posé sur la bannière, qui déborde du cadre de fxMargin(kind, pad) ;
//                             h : hauteur du cadre, pad : débord des ornements du cadre (FRAMES[…].pad, js/ui/plate.js)
//   fxMargin(kind, pad)       marge du calque (unités du cadre) : la portée de l'effet, et au moins les ornements
//   mountFx(root)             mouvement réduit : fige les effets de root sur une image
//
// Boîte : celle du cadre (300 × 80, ou 300 × 52 en version fine, js/ui/plate.js) agrandie de M de chaque côté
// (M/3 cqw, posé en --fxm sur le calque) : assez pour que l'effet ne soit jamais rogné par sa propre boîte.

const KINDS = ['halo', 'braises', 'flammes', 'arcane', 'eclairs'];
export const FX_KINDS = KINDS;

const W = 300;
let H = 80;
/**
 * Portée de chaque effet hors du cadre (unités), mesurée sur toute l'animation, avec une petite marge :
 * halo (comètes, scintillements) 10, braises (escarbilles qui montent) 26, flammes (langues et étincelles) 22,
 * arcanes (cercle de runes) 16,5, éclairs (décharges le long du cadre) 10.
 */
const REACH = { halo: 13, braises: 27, flammes: 24, arcane: 18, eclairs: 13 };
/** Marge la plus grande (unités) : css/profile.css réserve la place autour des bannières pour celle-là. */
export const FX_MARGIN_MAX = 27;
/** Marge du calque : la portée de l'effet, et de quoi couvrir les ornements du cadre qui débordent (pad). */
export const fxMargin = (kind, pad = 0) => Math.min(FX_MARGIN_MAX, Math.max(REACH[kind] ?? 18, Math.ceil(pad) + 2));
const r1 = (n) => Math.round(n * 10) / 10;

/** Contour du cadre (coins coupés), rentré de i ; longueur exacte, pour les tirets. */
function contour(i, c = 7) {
  const k = Math.max(1, c - i * 0.4142);
  const p = [
    [i + k, i], [W - i - k, i], [W - i, i + k], [W - i, H - i - k],
    [W - i - k, H - i], [i + k, H - i], [i, H - i - k], [i, i + k],
  ];
  let len = 0;
  for (let n = 0; n < p.length; n++) {
    const [x0, y0] = p[n];
    const [x1, y1] = p[(n + 1) % p.length];
    len += Math.hypot(x1 - x0, y1 - y0);
  }
  return { d: `M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`, len };
}

let uid = 0;
/** Animation CSS d'un élément (keyframes fx-* de css/profile.css) ; vars : propriétés --x lues par les keyframes. */
const anim = (name, dur, delay = 0, vars = '', timing = '') =>
  `style="animation:${name} ${r1(dur * 100) / 100}s ${timing || 'ease-in-out'} ${r1(delay * 100) / 100}s infinite${vars ? `;${vars}` : ''}"`;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Traînée effilée : pièces successives (de la tête vers la queue) toujours alignées sur la même tête.
 * head0 : position de départ de la tête (0–1 du tour), dur : durée d'un tour, dir : 1 horaire, -1 inverse.
 * layers : [[largeur, opacité, couleur]] du plus large au plus fin ; tail : longueur de la queue (unités).
 */
function trail(path, { head0 = 0, dur = 6, dir = 1, tail = 90, pieces = 6, layers, begin = 0 }) {
  const { d, len } = path;
  let out = '';
  const seg = tail / pieces;
  const N = 1000 / len; // tirets mesurés en millièmes du tour (pathLength), pour des keyframes communes
  for (let k = pieces - 1; k >= 0; k--) {
    const taper = 1 - k / pieces;
    // la pièce k couvre [tête - (k+1)·seg, tête - k·seg] ; à t = 0 le tiret commence à -offset = start
    const start = (head0 * len - (k + 1) * seg) * N;
    // fx-cw fait passer l'offset de 0 à -1000 en dur : l'offset -start est atteint à la fraction start/1000 (sens inverse : 1 - …)
    const frac = ((((dir > 0 ? start : -start) / 1000) % 1) + 1) % 1;
    const delay = -frac * dur + begin;
    for (const [w, op, col] of layers) {
      out += `<path d="${d}" pathLength="1000" fill="none" stroke="${col}" stroke-width="${r1(w * (0.35 + 0.65 * taper))}" stroke-opacity="${r1(op * taper * 100) / 100}" stroke-linecap="round"
        stroke-dasharray="${r1((seg + 0.4) * N)} ${r1((len - seg - 0.4) * N)}" ${anim(dir > 0 ? 'fx-cw' : 'fx-ccw', dur, delay, '', 'linear')}/>`;
    }
  }
  return out;
}

/** Un élément qui suit le contour, en retard de lag (0–1 du tour) sur la tête ; rotate auto : -y pointe vers l'extérieur. */
function rider(path, inner, { head0 = 0, dur = 6, lag = 0, dir = 1 }) {
  const at = (((head0 - lag) % 1) + 1) % 1;
  const kp = dir > 0 ? `${r1(at * 1000) / 1000};1;0;${r1(at * 1000) / 1000}` : `${r1(at * 1000) / 1000};0;1;${r1(at * 1000) / 1000}`;
  const t1 = dir > 0 ? 1 - at : at;
  const kt = `0;${r1(t1 * 1000) / 1000};${r1(t1 * 1000) / 1000};1`;
  // tour complet en partant de « at » : deux tronçons (at→fin, début→at)
  return `<g>${inner}<animateMotion dur="${dur}s" repeatCount="indefinite" rotate="auto" keyPoints="${kp}" keyTimes="${kt}" calcMode="linear" path="${path.d}"/></g>`;
}

const star4 = (s, fill = '#fffbe6') =>
  `<path d="M0 ${-s}Q${r1(s * 0.15)} ${r1(-s * 0.15)} ${s} 0Q${r1(s * 0.15)} ${r1(s * 0.15)} 0 ${s}Q${r1(-s * 0.15)} ${r1(s * 0.15)} ${-s} 0Q${r1(-s * 0.15)} ${r1(-s * 0.15)} 0 ${-s}Z" fill="${fill}"/>`;

/** Points posés sur le contour p (rentré de i), répartis au hasard : [x, y, normale x, normale y]. */
function spots(n, i, r) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k + r() * 0.8) / n;
    const per = 2 * (W + H);
    let u = t * per;
    if (u < W) out.push([u, i, 0, -1]);
    else if ((u -= W) < H) out.push([W - i, u, 1, 0]);
    else if ((u -= H) < W) out.push([W - u, H - i, 0, 1]);
    else out.push([i, H - (u - W), -1, 0]);
  }
  return out;
}

/** Scintillement : étoile à quatre branches qui s'allume et tourne un instant. */
const twinkle = (x, y, s, dur, b, fill) =>
  `<g transform="translate(${r1(x)} ${r1(y)})"><g class="fx-o" ${anim('fx-twinkle', dur, b, '', 'linear')}>${star4(s, fill)}</g></g>`;

/** Lueur du cadre qui respire : un trait large et pâle sur tout le contour. */
const aura = (p, col, w, lo, hi, dur) =>
  `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${hi}" stroke-linejoin="round" ${anim('fx-breathe', dur, 0, `--lo:${r1((lo / hi) * 100) / 100}`)}/>`;

const FX = {
  /** Halo d'or : deux comètes dorées qui se poursuivent autour du cadre, une étoile à leur tête, le cadre qui rayonne et scintille. */
  halo() {
    const p = contour(1.2);
    const r = rng(5);
    const layers = [[16, 0.14, '#ffd36b'], [6, 0.45, '#ffe08a'], [2.2, 0.95, '#fff1b8'], [1, 1, '#ffffff']];
    let out = aura(p, '#ffd36b', 12, 0.08, 0.26, 4) + aura(p, '#fff1b8', 3, 0.15, 0.45, 4);
    for (const h of [0.1, 0.6]) {
      out += trail(p, { head0: h, dur: 6, tail: 230, pieces: 6, layers });
      out += rider(p, `<circle r="9" fill="#ffe9a0" opacity=".25"/><circle r="4.5" fill="#fff4c4" opacity=".6"/><g ${anim('fx-spin', 1.4, 0, '', 'linear')}>${star4(8)}</g>`, { head0: h, dur: 6 });
      for (let k = 1; k <= 2; k++)
        out += rider(p, `<g transform="translate(${r1((r() - 0.5) * 6)} ${-r1(4 + r() * 6)}) scale(${r1(0.5 - k * 0.1)})">${star4(6)}</g>`, { head0: h, dur: 6, lag: k * 0.05 });
    }
    spots(9, 0, r).forEach(([x, y, nx, ny], k) => (out += twinkle(x + nx * 3, y + ny * 3, r1(3 + r() * 3), r1(2.2 + r() * 2), r1(r() * 3), k % 3 ? '#fff6d0' : '#ffffff')));
    return out;
  },

  /** Flammes : deux flammes courent sur le cadre, de hautes langues de feu dansent derrière elles, des étincelles s'en échappent. */
  flammes() {
    const p = contour(1);
    const r = rng(3);
    const dur = 7;
    let out = aura(p, '#ff6a1a', 10, 0.06, 0.2, 2.6);
    const lick = (h, w, c1, c2, c3, sp, k) =>
      `<g ${anim('fx-lick', sp, -k * 0.13)}><path d="M${-w} 0C${r1(-w * 1.1)} ${r1(-h * 0.5)} ${r1(-w * 0.5)} ${r1(-h * 0.8)} ${r1(w * 0.15)} ${-h}C${r1(-w * 0.05)} ${r1(-h * 0.7)} ${r1(w * 1.2)} ${r1(-h * 0.45)} ${w} 0Z" fill="${c1}" opacity=".85"/>
        <path d="M${r1(-w * 0.62)} 0C${r1(-w * 0.55)} ${r1(-h * 0.32)} ${r1(-w * 0.1)} ${r1(-h * 0.45)} 0 ${r1(-h * 0.72)}C${r1(w * 0.2)} ${r1(-h * 0.4)} ${r1(w * 0.68)} ${r1(-h * 0.28)} ${r1(w * 0.62)} 0Z" fill="${c2}"/>
        <path d="M${r1(-w * 0.3)} 0C${r1(-w * 0.25)} ${r1(-h * 0.2)} 0 ${r1(-h * 0.3)} 0 ${r1(-h * 0.4)}C${r1(w * 0.1)} ${r1(-h * 0.25)} ${r1(w * 0.3)} ${r1(-h * 0.15)} ${r1(w * 0.3)} 0Z" fill="${c3}"/>
</g>`;
    for (const head0 of [0.15, 0.65]) {
      out += trail(p, { head0, dur, tail: 240, pieces: 6, layers: [[14, 0.16, '#ff4a12'], [5.5, 0.5, '#ff8a2a'], [2, 0.95, '#ffe08a'], [0.8, 1, '#fff6d8']] });
      // langues de feu irrégulières qui se chevauchent : hauteur, largeur, penchant et écart tirés au hasard
      let lag = 0;
      for (let k = 0; k < 15; k++) {
        const t = 1 - k / 15;
        const hj = 0.55 + r() * 0.7;
        const tilt = r1((r() - 0.5) * 24 - 8);
        out += rider(p, `<g opacity="${r1((0.35 + 0.65 * t) * 100) / 100}"><g transform="translate(${r1((r() - 0.5) * 3)} 1.5) rotate(${tilt})">${lick(r1((4 + 14 * t) * hj), r1((2 + 2.6 * t) * (0.8 + r() * 0.4)), '#e8461a', '#ff9a2e', '#ffe9a8', r1(0.38 + r() * 0.3), k)}</g></g>`, { head0, dur, lag });
        lag += 0.007 + r() * 0.011;
      }
      for (let k = 0; k < 4; k++) {
        const life = r1(0.9 + r() * 0.9);
        out += rider(p, `<g ${anim('fx-spark', life, -r() * life, `--x:${r1((r() - 0.5) * 10)}px;--y:${-r1(14 + r() * 10)}px`, 'linear')}><circle r="${r1(0.7 + r() * 0.8)}" fill="#ffd27a"/></g>`, { head0, dur, lag: 0.01 + k * 0.03 });
      }
    }
    return out;
  },

  /** Braises : le cadre rougeoie comme une forge, des escarbilles s'en échappent et montent en s'éteignant. */
  braises() {
    const p = contour(1);
    const r = rng(9);
    let out = aura(p, '#ff5a1a', 14, 0.06, 0.2, 3.4) + aura(p, '#ff9a3d', 3, 0.2, 0.55, 2.2);
    for (let k = 0; k < 20; k++) {
      const life = 1.8 + r() * 2;
      const rise = 10 + r() * 14;
      const s = 0.8 + r() * 1;
      const b = -r() * life;
      const col = r() > 0.55 ? '#ffd27a' : '#ff8a2a';
      const ember = `<g ${anim('fx-ember', life, b, `--x:${r1((r() - 0.5) * 8)}px;--y:${-r1(rise)}px`, 'ease-out')}><circle r="${r1(s * 2.6)}" fill="${col}" opacity=".22"/><circle r="${r1(s)}" fill="${col}"/><circle r="${r1(s * 0.45)}" fill="#fff6d8"/></g>`;
      out += rider(p, ember, { head0: r(), dur: r1(12 + r() * 10), dir: r() > 0.5 ? 1 : -1 });
    }
    // foyers : des points du cadre qui s'embrasent un instant
    spots(8, 0, r).forEach(([x, y]) => {
      const d = r1(2 + r() * 2);
      out += `<circle cx="${r1(x)}" cy="${r1(y)}" r="4" fill="#ff8a3a" fill-opacity=".3" class="fx-o" ${anim('fx-glow', d, -r() * d)}/>`;
    });
    return out;
  },

  /** Arcanes : un cercle de runes tourne autour du cadre ; deux rubans violets et bleus le parcourent en sens contraires. */
  arcane() {
    const p = contour(1.4);
    const q = contour(-4);
    const o = contour(-9);
    const id = `fxr${uid}`;
    const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    const line = Array.from({ length: 4 }, () => runes).join(' ');
    let out = `<path id="${id}" d="${o.d}" fill="none"/>` + aura(p, '#9b5ee0', 12, 0.06, 0.22, 3.6);
    out += `<text font-family="serif" font-size="6.4" fill="#d9bfff" fill-opacity=".8" letter-spacing="3.2" ${anim('fx-breathe', 3.6, 0, '--lo:.44')}><textPath href="#${id}">${line}<animate attributeName="startOffset" values="0;-${r1(o.len / 4)}" dur="16s" repeatCount="indefinite"/></textPath>
</text>`;
    out += trail(p, { head0: 0.05, dur: 8, tail: 200, pieces: 6, layers: [[14, 0.12, '#9b5ee0'], [4.5, 0.45, '#c39cf4'], [1.1, 1, '#f6eeff']] });
    out += trail(q, { head0: 0.55, dur: 10, dir: -1, tail: 160, pieces: 5, layers: [[10, 0.12, '#6fd3ff'], [3, 0.5, '#a8e4ff'], [0.7, 1, '#ffffff']] });
    out += rider(p, `<circle r="7" fill="#c9a2ff" opacity=".3"/><circle r="2.6" fill="#fff"/>`, { head0: 0.05, dur: 8 });
    out += rider(q, `<circle r="6" fill="#8fdcff" opacity=".3"/><circle r="2.2" fill="#fff"/>`, { head0: 0.55, dur: 10, dir: -1 });
    return out;
  },

  /** Éclairs : deux arcs électriques rampent sur le cadre ; de longues décharges claquent tout autour, le cadre s'illumine. */
  eclairs() {
    const p = contour(1);
    const r = rng(17);
    let out = `<path d="${p.d}" fill="none" stroke="#7fbaff" stroke-width="12" stroke-opacity=".35" ${anim('fx-flash', 2.8, 0, '', 'linear')}/>`;
    for (const h of [0.3, 0.8])
      out += trail(p, { head0: h, dur: 4.4, tail: 150, pieces: 6, layers: [[14, 0.14, '#6fb4ff'], [4, 0.55, '#b4d6ff'], [0.9, 1, '#ffffff']] })
        + rider(p, `<circle r="8" fill="#9ccaff" opacity=".3"/><circle r="3" fill="#fff"/>`, { head0: h, dur: 4.4 });
    spots(12, 0, r).forEach(([x, y, nx, ny]) => {
      // la décharge court le long de son bord, du côté où il reste de la place (sans dépasser le coin)
      let ux = -ny;
      let uy = nx;
      const n = 8;
      const ahead = ux > 0 ? W - x : ux < 0 ? x : uy > 0 ? H - y : y;
      const back = (ux ? W : H) - ahead;
      if (back > ahead) {
        ux = -ux;
        uy = -uy;
      }
      const step = Math.min(4 + r() * 3, (Math.max(ahead, back) - 4) / n);
      let d = `M${r1(x)} ${r1(y)}`;
      for (let i = 1; i <= n; i++) {
        const out_ = i === n ? 0 : (r() - 0.3) * 9;
        d += `L${r1(x + ux * step * i + nx * out_)} ${r1(y + uy * step * i + ny * out_)}`;
      }
      const dur = r1(2 + r() * 2.4);
      const b = r1(r() * 3);
      out += `<g class="fx-o" ${anim('fx-bolt', dur, b, '', 'linear')}><path d="${d}" fill="none" stroke="#8fc2ff" stroke-width="5" stroke-opacity=".3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#e8f3ff" stroke-width="1.3" stroke-linejoin="round"/></g>`;
    });
    return out;
  },
};

export const fxHtml = (kind, cls = '', h = 80, pad = 0) => {
  if (!FX[kind]) return '';
  H = h;
  ++uid;
  const M = fxMargin(kind, pad);
  return `<svg class="fx fx-${kind}${cls ? ` ${cls}` : ''}" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" preserveAspectRatio="none" style="--fxm:${M}" aria-hidden="true" data-fx="${kind}" data-u="${uid}">${FX[kind]()}</svg>`;
};

/** Mouvement réduit : les effets de root sont figés sur une image. */
export function mountFx(root) {
  if (!root || typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const svg of root.querySelectorAll('svg[data-fx]')) {
    svg.pauseAnimations?.();
    svg.setCurrentTime?.(1.5);
    svg.classList.add('is-still');
  }
}
