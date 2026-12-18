// Effets animés autour du cadre d'une bannière : halo d'or, flammes, braises, arcanes, éclairs.
// Tout est en SVG vectoriel (net à toute taille, sans WebGL) : des traînées effilées qui font le tour du cadre
// (tirets animés sur le contour, superposés du plus large et plus pâle au plus fin et plus vif), et des
// éléments qui suivent le contour (animateMotion) : langues de feu, braises, runes, étincelles, arcs électriques.
//
//   fxHtml(kind, cls)   calque <svg> posé sur la bannière, qui déborde de 4cqw autour du cadre
//   mountFx(root)       mouvement réduit : fige les effets de root sur une image
//
// Boîte : celle du cadre (300 × 80, js/ui/plate.js) agrandie de 12 de chaque côté.

const KINDS = ['halo', 'braises', 'flammes', 'arcane', 'eclairs'];
export const FX_KINDS = KINDS;

const W = 300;
const H = 80;
const M = 12;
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
  for (let k = pieces - 1; k >= 0; k--) {
    const taper = 1 - k / pieces;
    for (const [w, op, col] of layers) {
      // la pièce k couvre [tête - (k+1)·seg, tête - k·seg] ; le tiret commence à -offset
      const start = head0 * len - (k + 1) * seg;
      const o0 = -start;
      const o1 = o0 - dir * len;
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${r1(w * (0.35 + 0.65 * taper))}" stroke-opacity="${r1(op * taper * 100) / 100}" stroke-linecap="round"
        stroke-dasharray="${r1(seg + 0.4)} ${r1(len - seg - 0.4)}" stroke-dashoffset="${r1(o0)}"><animate attributeName="stroke-dashoffset" values="${r1(o0)};${r1(o1)}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></path>`;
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

const FX = {
  /** Halo d'or : deux comètes dorées qui se poursuivent, une étoile à leur tête, le cadre qui respire. */
  halo() {
    const p = contour(1.2);
    const layers = [[7, 0.12, '#ffd36b'], [3.6, 0.3, '#ffcf5a'], [1.6, 0.85, '#fff1b8'], [0.7, 1, '#ffffff']];
    const star = (s) => `<path d="M0 ${-s}Q${r1(s * 0.15)} ${r1(-s * 0.15)} ${s} 0Q${r1(s * 0.15)} ${r1(s * 0.15)} 0 ${s}Q${r1(-s * 0.15)} ${r1(s * 0.15)} ${-s} 0Q${r1(-s * 0.15)} ${r1(-s * 0.15)} 0 ${-s}Z" fill="#fffbe6">
      <animateTransform attributeName="transform" type="rotate" values="0;90" dur="1.6s" repeatCount="indefinite"/></path>`;
    let out = `<path d="${p.d}" fill="none" stroke="#ffd36b" stroke-width="4" stroke-opacity=".08"><animate attributeName="stroke-opacity" values=".04;.16;.04" dur="4s" repeatCount="indefinite"/></path>`;
    for (const h of [0.1, 0.6]) {
      out += trail(p, { head0: h, dur: 7, tail: 120, pieces: 7, layers });
      out += rider(p, `<circle r="2.4" fill="#fff4c4" opacity=".5"/>${star(3.4)}`, { head0: h, dur: 7 });
      out += rider(p, `<g transform="translate(0 -3.5) scale(.45)">${star(3.4)}</g>`, { head0: h, dur: 7, lag: 0.04 });
    }
    return out;
  },

  /** Flammes : une flamme légère court sur le cadre, des langues de feu dansent derrière elle. */
  flammes() {
    const p = contour(1);
    const head0 = 0.2;
    const dur = 8;
    let out = trail(p, { head0, dur, tail: 150, pieces: 8, layers: [[6, 0.14, '#ff6a1a'], [3, 0.45, '#ff8c2a'], [1.3, 0.9, '#ffd27a'], [0.5, 1, '#fff6d8']] });
    const lick = (h, w, c1, c2, sp, k) =>
      `<g><path d="M${-w} 0C${r1(-w * 0.9)} ${r1(-h * 0.45)} ${r1(-w * 0.2)} ${r1(-h * 0.6)} 0 ${-h}C${r1(w * 0.3)} ${r1(-h * 0.55)} ${r1(w * 1.1)} ${r1(-h * 0.4)} ${w} 0Z" fill="${c1}"/>
        <path d="M${r1(-w * 0.5)} 0C${r1(-w * 0.45)} ${r1(-h * 0.3)} ${r1(-w * 0.1)} ${r1(-h * 0.4)} 0 ${r1(-h * 0.62)}C${r1(w * 0.2)} ${r1(-h * 0.35)} ${r1(w * 0.55)} ${r1(-h * 0.25)} ${r1(w * 0.5)} 0Z" fill="${c2}"/>
        <animateTransform attributeName="transform" type="scale" values="1 1;.85 1.25;1.1 .8;.9 1.15;1 1" dur="${sp}s" begin="-${r1(k * 0.13)}s" repeatCount="indefinite"/></g>`;
    for (let k = 0; k < 9; k++) {
      const t = 1 - k / 9;
      out += rider(p, `<g opacity="${r1(t * 100) / 100}">${lick(3 + 6 * t, 1.4 + 1.2 * t, '#ff7a1c', '#ffe08a', r1(0.5 + (k % 3) * 0.12), k)}</g>`, { head0, dur, lag: k * 0.016 });
    }
    return out;
  },

  /** Braises : des escarbilles suivent le cadre en montant et en s'éteignant ; le cadre rougeoie. */
  braises() {
    const p = contour(1);
    const r = rng(9);
    let out = `<path d="${p.d}" fill="none" stroke="#ff7a2a" stroke-width="1.6" stroke-opacity=".1"><animate attributeName="stroke-opacity" values=".05;.22;.08;.18;.05" dur="3.4s" repeatCount="indefinite"/></path>`;
    for (let k = 0; k < 16; k++) {
      const life = 1.6 + r() * 1.8;
      const rise = 4 + r() * 7;
      const s = 0.45 + r() * 0.7;
      const b = -r() * life;
      const col = r() > 0.6 ? '#ffd27a' : '#ff8a2a';
      const ember = `<g><circle r="${r1(s * 2.2)}" fill="${col}" opacity=".18"/><circle r="${r1(s)}" fill="${col}"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;${r1((r() - 0.5) * 4)} ${-r1(rise)}" dur="${r1(life)}s" begin="${r1(b)}s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0;1;.8;0" keyTimes="0;.15;.6;1" dur="${r1(life)}s" begin="${r1(b)}s" repeatCount="indefinite"/></g>`;
      out += rider(p, ember, { head0: r(), dur: r1(14 + r() * 10), dir: r() > 0.5 ? 1 : -1 });
    }
    return out;
  },

  /** Arcanes : deux rubans violets tournent en sens contraires, des runes s'allument dans leur sillage. */
  arcane() {
    const p = contour(1.4);
    const q = contour(-2.6);
    const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ';
    let out = trail(p, { head0: 0.05, dur: 9, tail: 110, pieces: 7, layers: [[5, 0.14, '#9b5ee0'], [2.2, 0.5, '#b98af0'], [0.8, 1, '#efe2ff']] });
    out += trail(q, { head0: 0.55, dur: 11, dir: -1, tail: 80, pieces: 6, layers: [[3.4, 0.12, '#6fd3ff'], [1.4, 0.45, '#a8e4ff'], [0.5, 0.9, '#ffffff']] });
    for (let k = 0; k < 7; k++)
      out += rider(
        p,
        `<text y="-4.4" font-family="serif" font-size="5" text-anchor="middle" fill="#e2ccff" opacity="${r1((1 - k / 7) * 85) / 100}">${runes[k]}</text>`,
        { head0: 0.05, dur: 9, lag: 0.012 + k * 0.014 }
      );
    return out;
  },

  /** Éclairs : un arc électrique rampe sur le cadre ; des décharges crépitent çà et là. */
  eclairs() {
    const p = contour(1);
    const r = rng(17);
    let out = trail(p, { head0: 0.3, dur: 5, tail: 70, pieces: 6, layers: [[5, 0.14, '#6fb4ff'], [2, 0.5, '#9ccaff'], [0.7, 1, '#ffffff']] });
    // décharges : un zigzag le long d'un bord, qui clignote deux fois dans son cycle
    const bolts = [
      [40, 0, 1, 0], [170, 0, 1, 0], [300, 22, 0, 1], [230, 80, -1, 0], [90, 80, -1, 0], [0, 55, 0, -1],
    ];
    bolts.forEach(([x, y, ux, uy], k) => {
      const n = 7;
      const step = 5.5;
      let d = `M${x} ${y}`;
      for (let i = 1; i <= n; i++) {
        const off = i === n ? 0 : (r() - 0.5) * 7;
        d += `L${r1(x + ux * step * i + uy * off)} ${r1(y + uy * step * i - ux * off)}`;
      }
      const dur = r1(3.2 + r() * 2.4);
      const b = r1(r() * 3);
      out += `<g opacity="0"><path d="${d}" fill="none" stroke="#8fc2ff" stroke-width="3" stroke-opacity=".3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>
        <animate attributeName="opacity" values="0;1;0;1;0;0" keyTimes="0;.03;.06;.09;.13;1" dur="${dur}s" begin="${b}s" repeatCount="indefinite"/></g>`;
    });
    return out;
  },
};

export const fxHtml = (kind, cls = '') =>
  FX[kind] ? `<svg class="fx fx-${kind}${cls ? ` ${cls}` : ''}" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" preserveAspectRatio="none" aria-hidden="true" data-fx="${kind}" data-u="${++uid}">${FX[kind]()}</svg>` : '';

/** Mouvement réduit : les effets de root sont figés sur une image. */
export function mountFx(root) {
  if (!root || typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const svg of root.querySelectorAll('svg[data-fx]')) {
    svg.pauseAnimations?.();
    svg.setCurrentTime?.(1.5);
  }
}
