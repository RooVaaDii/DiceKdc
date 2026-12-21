// Labo : trois meubles redessinés d'après docs/profil/SELECTION-CATALOGUE-1.md (Dé : « Clean », Croissant : « Clean »,
// Cor : « Refait »). Données au format exact de CHARGES (js/ui/arms.js) : boîte 100 × 100, liste de [d, rôle], rôles
// base (sans rôle), shade, hi, line, cut, strap. Les tracés sont calculés ici une fois (comme star, circ, ell dans arms.js)
// puis figés en chaînes : MEUBLES.de, MEUBLES.croissant, MEUBLES.cor se substituent tels quels à CHARGES.de, etc.
//
//  - Dé : vrai cube isométrique (arêtes égales, 41,57), centré sur 50 × 50, symétrique gauche / droite. Les points sont
//    des cercles posés sur une grille de face (quarts : 0,25 / 0,5 / 0,75), projetés exactement sur chaque face (image
//    affine d'un cercle). Faces 1 (dessus), 2 (gauche), 3 (droite) ; le 3 est le miroir du 2 plus le point central.
//    Arêtes intérieures tracées (avant : dessus et face gauche se confondaient).
//  - Croissant : deux cercles exacts (R 42 et r 35, décalés de 15 à la verticale), pointes à leurs intersections ;
//    l'ombre est la moitié droite, bornée par les mêmes deux arcs (aucun raccord approché) ; boîte centrée sur 50.
//  - Cor : huchet redessiné. Tube courbe effilé (deux cercles non concentriques : 6 de large à l'embouchure, 14 au
//    pavillon), pavillon évasé à bouche ovale, embouchure à cuvette, deux viroles, et le lien en boucle au-dessus.
//
// meubleInnerOf rend une liste de pièces avec exactement l'habillage de chargeSvg (arms.js) : ombre portée, cerne
// d'encre, pièces. C'est ce que renvoie meubleInner (labo-banniere.js), qui lit CHARGES par armsSvg et ne permet pas
// d'injecter d'autres pièces.
import { TINCTURES } from '../../js/ui/arms.js';

const r2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
};
const P = ([x, y]) => `${r2(x)} ${r2(y)}`;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const rad = (deg) => (deg * Math.PI) / 180;
const dir = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];
const K = 0.5523; // poignée de Bézier d'un quart de cercle

/** Image affine d'un cercle : centre c, demi-axes conjugués a et b (vecteurs). Quatre cubiques, exactes à l'affinité près. */
const affEllipse = (c, a, b) => {
  const p = (s, t) => add(c, add(mul(a, s), mul(b, t)));
  return `M${P(p(1, 0))}C${P(p(1, K))} ${P(p(K, 1))} ${P(p(0, 1))}C${P(p(-K, 1))} ${P(p(-1, K))} ${P(p(-1, 0))}C${P(p(-1, -K))} ${P(p(-K, -1))} ${P(p(0, -1))}C${P(p(K, -1))} ${P(p(1, -K))} ${P(p(1, 0))}Z`;
};

/* ------------------------------------------------------------------ */
/* Dé                                                                  */
/* ------------------------------------------------------------------ */

const DIE = (() => {
  const w = 36; // demi-largeur
  const e = w / Math.cos(rad(30)); // arête (isométrie vraie)
  const dy = e / 2;
  const T = [50, 50 - 2 * dy];
  const L = [50 - w, 50 - dy];
  const F = [50, 50];
  const R = [50 + w, 50 - dy];
  const BL = [50 - w, 50 - dy + e];
  const B = [50, 50 + e];
  const BR = [50 + w, 50 - dy + e];
  // repères de face (origine, u, v) ; gauche et droite en miroir : (a, b) à gauche ↔ (a, b) à droite
  const face = {
    top: [T, sub(L, T), sub(R, T)],
    left: [L, sub(F, L), sub(BL, L)],
    right: [R, sub(F, R), sub(BR, R)],
  };
  const pip = (f, a, b, rho) => {
    const [o, u, v] = face[f];
    return affEllipse(add(o, add(mul(u, a), mul(v, b))), mul(u, rho), mul(v, rho));
  };
  const G = [0.25, 0.5, 0.75];
  const pips = [
    pip('top', G[1], G[1], 0.16),
    pip('left', G[0], G[0], 0.11),
    pip('left', G[2], G[2], 0.11),
    pip('right', G[0], G[0], 0.11),
    pip('right', G[1], G[1], 0.11),
    pip('right', G[2], G[2], 0.11),
  ].join('');
  // reflet : le long de l'arête haut-gauche du dessus, rentré de 4,5 vers l'intérieur de la face
  const edge = sub(T, L);
  const nIn = [0.5, Math.sqrt(3) / 2];
  const h0 = add(add(L, mul(edge, 0.2)), mul(nIn, 4.5));
  const h1 = add(add(L, mul(edge, 0.72)), mul(nIn, 4.5));
  return {
    pts: { T, L, F, R, BL, B, BR },
    parts: [
      [`M${P(T)}L${P(R)}L${P(F)}L${P(L)}Z`],
      [`M${P(L)}L${P(F)}L${P(B)}L${P(BL)}Z`],
      [`M${P(F)}L${P(R)}L${P(BR)}L${P(B)}Z`, 'shade'],
      [`M${P(L)}L${P(F)}L${P(R)}M${P(F)}L${P(B)}`, 'line'],
      [pips, 'cut'],
      [`M${P(h0)}L${P(h1)}`, 'hi'],
    ],
  };
})();

/* ------------------------------------------------------------------ */
/* Croissant                                                           */
/* ------------------------------------------------------------------ */

const CRESCENT = (() => {
  const R = 42;
  const r = 35;
  const d = 15; // centre intérieur au-dessus du centre extérieur
  const yh = -(R * R - r * r + d * d) / (2 * d); // pointes, relatif au centre extérieur
  const xh = Math.sqrt(R * R - yh * yh);
  const cy = 50 - (yh + R) / 2; // boîte (pointes → bas) centrée sur 50
  const Co = [50, cy];
  const Ci = [50, cy - d];
  const hL = [50 - xh, cy + yh];
  const hR = [50 + xh, cy + yh];
  const bo = [50, cy + R];
  const bi = [50, cy - d + r];
  const ri = R - 5.5; // reflet : arc concentrique à l'extérieur, rentré de 5,5
  const a0 = add(Co, mul(dir(185), ri));
  const a1 = add(Co, mul(dir(120), ri));
  return {
    circles: { R, r, Co, Ci, hL, hR },
    parts: [
      [`M${P(hL)}A${R} ${R} 0 1 0 ${P(hR)}A${r} ${r} 0 1 1 ${P(hL)}Z`],
      [`M${P(bo)}A${R} ${R} 0 0 0 ${P(hR)}A${r} ${r} 0 0 1 ${P(bi)}Z`, 'shade'],
      [`M${P(a0)}A${ri} ${ri} 0 0 0 ${P(a1)}`, 'hi'],
    ],
  };
})();

/* ------------------------------------------------------------------ */
/* Cor (huchet)                                                        */
/* ------------------------------------------------------------------ */

const HORN = (() => {
  const C = [46, 37]; // centre de l'axe du tube (arc de cercle), tube en bas de ce cercle
  const rho = 35;
  const tm = 148; // angle de l'embouchure (gauche)
  const tb = 42; // angle du pavillon (droite)
  const wm = 5; // demi-épaisseur moyenne
  // effilé : cercles extérieur et intérieur décalés de ±v/2, v orienté de l'embouchure vers le pavillon
  const n = sub(dir(tb), dir(tm));
  const nn = Math.hypot(n[0], n[1]);
  const taper = 8 / (dir(tb)[0] * n[0] / nn + dir(tb)[1] * n[1] / nn) / 2; // écart d'épaisseur ±4 entre les deux bouts
  const v = mul(n, taper / nn);
  const ring = (k) => ({ c: lerp(add(C, mul(v, 0.5)), sub(C, mul(v, 0.5)), k), r: rho + wm - 2 * wm * k });
  const out = ring(0);
  const inn = ring(1);
  // point du cercle (c, r) sur le rayon issu de C à l'angle t
  const hit = (cir, t) => {
    const u = dir(t);
    const w = sub(C, cir.c);
    const b = w[0] * u[0] + w[1] * u[1];
    const cc = w[0] * w[0] + w[1] * w[1] - cir.r * cir.r;
    return add(C, mul(u, -b + Math.sqrt(b * b - cc)));
  };
  const arc = (cir, to, sweep) => `A${r2(cir.r)} ${r2(cir.r)} 0 0 ${sweep} ${P(to)}`;
  const Om = hit(out, tm);
  const Im = hit(inn, tm);
  const Ob = hit(out, tb);
  const Ib = hit(inn, tb);
  const tube = `M${P(Im)}L${P(Om)}${arc(out, Ob, 0)}L${P(Ib)}${arc(inn, Im, 1)}Z`;
  // bande d'ombre : du cercle extérieur à l'axe (k = 0,5 : le cercle d'axe lui-même)
  const mid = ring(0.5);
  const Mm = hit(mid, tm);
  const Mb = hit(mid, tb);
  const band = `M${P(Mm)}L${P(Om)}${arc(out, Ob, 0)}L${P(Mb)}${arc(mid, Mm, 1)}Z`;
  // repère local au bout du tube : s le long de la tangente (vers l'extérieur du tube), q en travers (+ = extérieur)
  const frame = (t, sgn) => {
    const o = hit(mid, t);
    const u = dir(t);
    const tg = sgn > 0 ? [Math.sin(rad(t)), -Math.cos(rad(t))] : [-Math.sin(rad(t)), Math.cos(rad(t))];
    return (s, q) => add(o, add(mul(tg, s), mul(u, q)));
  };
  const half = (t) => Math.hypot(...sub(hit(out, t), hit(inn, t))) / 2;
  // pavillon : côtés concaves (quadratiques) puis bouche ovale bombée vers l'avant
  const fb = frame(tb, 1);
  const wb = half(tb);
  const Lb = 14;
  const Wb = 11;
  const bell = `M${P(fb(-0.5, wb))}Q${P(fb(Lb * 0.62, wb + 0.4))} ${P(fb(Lb, Wb))}C${P(fb(Lb + 4 * K * 1.1, Wb))} ${P(fb(Lb + 4.4, Wb * K))} ${P(fb(Lb + 4.4, 0))}C${P(fb(Lb + 4.4, -Wb * K))} ${P(fb(Lb + 4 * K * 1.1, -Wb))} ${P(fb(Lb, -Wb))}Q${P(fb(Lb * 0.62, -wb - 0.4))} ${P(fb(-0.5, -wb))}Z`;
  const mouth = affEllipse(fb(Lb + 0.9, 0), mul(sub(fb(1, 0), fb(0, 0)), 2.6), mul(sub(fb(0, 1), fb(0, 0)), Wb - 2.6));
  // embouchure : tige fine puis cuvette arrondie
  const fm = frame(tm, -1);
  const wq = half(tm);
  const mp = `M${P(fm(-0.5, wq))}L${P(fm(4, 2.2))}L${P(fm(7, 2.2))}L${P(fm(7, 4.2))}Q${P(fm(10.5, 4.2))} ${P(fm(10.5, 0))}Q${P(fm(10.5, -4.2))} ${P(fm(7, -4.2))}L${P(fm(7, -2.2))}L${P(fm(4, -2.2))}L${P(fm(-0.5, -wq))}Z`;
  // viroles aux deux jonctions : bandes en travers, débordant de 1,6 de chaque côté
  const virole = (f, w) => `M${P(f(-2.6, w + 1.6))}L${P(f(2.6, w + 1.6))}L${P(f(2.6, -w - 1.6))}L${P(f(-2.6, -w - 1.6))}Z`;
  const Am = fm(0, 0);
  const Ab = fb(0, 0);
  // lien : part des viroles vers l'intérieur de la courbe (loin de l'embouchure et du pavillon), monte en boucle
  // au-dessus du tube ; posé sous le tube, ses bouts sont cachés et il sort de chaque virole
  const strap = `M${P(Am)}C${P([Am[0] + 16, Am[1] - 54])} ${P([Ab[0] - 18, Ab[1] - 54])} ${P(Ab)}`;
  // reflet : arc du côté intérieur du tube (k = 0,78)
  const hr = ring(0.78);
  const hi = `M${P(hit(hr, tm - 8))}${arc(hr, hit(hr, tb + 14), 0)}`;
  return {
    parts: [
      [strap, 'strap'],
      [tube],
      [band, 'shade'],
      [bell],
      [mouth, 'shade'],
      [mp],
      [`${virole(fm, wq)}${virole(fb, wb)}`, 'shade'],
      [hi, 'hi'],
    ],
  };
})();

export const MEUBLES = { de: DIE.parts, croissant: CRESCENT.parts, cor: HORN.parts };
/** Repères de construction, pour les contrôles (page de test). */
export const GEOM = { de: DIE.pts, croissant: CRESCENT.circles };

/* ------------------------------------------------------------------ */
/* Rendu, habillage identique à chargeSvg (js/ui/arms.js)              */
/* ------------------------------------------------------------------ */

const INK = '#3b1a12';
const LIGHT = new Set(['or', 'argent', 'hermine']);
function shade(hex, k) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const c = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(c(hex, i) * (1 - k) + c(INK, i) * k).toString(16).padStart(2, '0')).join('')}`;
}
/** Contenu du meuble dans sa boîte de 100 (ce que renvoie meubleInner), pour une liste de pièces et un émail. */
export function meubleInnerOf(parts, ct) {
  if (!parts?.length) return '';
  const color = TINCTURES[ct] ?? TINCTURES.or;
  const light = LIGHT.has(Object.keys(TINCTURES).find((k) => TINCTURES[k] === color) ?? '');
  const cut = light ? 'rgba(59,26,18,.85)' : 'rgba(252,246,236,.9)';
  const dark = shade(color, light ? 0.28 : 0.36);
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`;
  const outline = parts
    .filter(([, role]) => !role || role === 'shade')
    .map(([d]) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="6.4" stroke-linejoin="round"/>`)
    .join('');
  const body = parts
    .map(([d, role]) => {
      if (role === 'cut') return `<path d="${d}" fill="${cut}" stroke="${INK}" stroke-width="1.4"/>`;
      if (role === 'line') return `<path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>`;
      if (role === 'hi') return `<path d="${d}" fill="${d.includes('Z') ? '#fff' : 'none'}" fill-opacity=".38" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/>`;
      if (role === 'shade') return `<path d="${d}" fill="${dark}"/>`;
      if (role === 'strap') return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${dark}" stroke-width="3.6" stroke-linecap="round"/>`;
      if (role === 'gem') return `<path d="${d}" fill="#b3261a" ${st}/><path d="${d}" fill="#fff" fill-opacity=".25" transform="translate(-.8 -.8)"/>`;
      if (role === 'pearl') return `<path d="${d}" fill="#fbf4e4" ${st}/>`;
      return `<path d="${d}" fill="${color}" fill-rule="evenodd"/>`;
    })
    .join('');
  return `<g opacity=".3" transform="translate(2 3)">${outline}</g>${outline}${body}`;
}
