// Bannière de joueur : plaque horizontale (rapport 15 : 4) composée comme une carte de joueur :
//   écu des armoiries · buste du capybara (orné : couronne, lauriers, gloire, ailes) · nom, trophées, niveau et
//   expérience · médailles épinglées · ruban « Niv. » · décor estompé (château, moulin, lune, dragon).
// Le cadre est un SVG (boîte 300 × 80, même rapport que la plaque) : dix matières, chacune avec ses ornements
// (cimier, rivets, coins, rubans, runes, braises) ; l'effet animé (js/ui/fx.js) tourne autour du cadre.
// Tout est dimensionné en cqw : la même plaque sert en grand (profil) et en vignette (éditeur, révélation).
import { LYS } from './art.js';
import { TINCTURES, armsSvg, medalSvg, medalSlotSvg, partSwatch, sharedSvg } from './arms.js';
import { RICH, richField, richLayers } from './fields.js';
import { headHtml } from '../heads.js';
import { fxHtml } from './fx.js';
import { levelOf, MEDALS_MAX } from '../unlocks.js';
import { icon } from './icons.js';

const INK = '#3b1a12';
const LIGHT = new Set(['or', 'argent', 'hermine']);
/** Fonds chargés : un voile sombre derrière le texte. */
const BUSY = new Set(['gemmes', 'vitrail', 'marbre']);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
const f1 = (n) => Math.round(n * 10) / 10;
/** Boîte du cadre : 300 × H (même rapport que la plaque) ; 300 × 52 pour la bannière fine (classement). */
let H = 80;
/** Pièces dessinées pour le bas d'une boîte de 100 : remontées au bas de la boîte. */
const bot = (g) => `<g transform="translate(0 ${H - 100})">${g}</g>`;
const mid = (g) => `<g transform="translate(0 ${H / 2 - 50})">${g}</g>`;

/* ------------------------------------------------------------------ */
/* Matières (dégradés partagés, posés une fois dans la page)           */
/* ------------------------------------------------------------------ */

const MATS = {
  rust: ['#b8693e', '#94502c', '#6e361b', '#a15a33', '#5a2b14'],
  gold: ['#fff3c0', '#e8b94a', '#b98222', '#f3d27a', '#8f6012'],
  iron: ['#ffffff', '#cfd2d9', '#8c909a', '#e6e7eb', '#5f636c'],
  bronze: ['#ffd8ab', '#d08a4a', '#8a4f20', '#e8a868', '#5e3210'],
  wood: ['#b9804e', '#8a5530', '#5e3519', '#7f4d2a', '#3f220f'],
  leather: ['#a3442c', '#7a2a1c', '#4e160c', '#6e2416', '#3a0f08'],
  ice: ['#ffffff', '#dcf1ff', '#94c4e6', '#eaf7ff', '#5d8fb8'],
  ember: ['#62524b', '#3d302b', '#211715', '#3a2d29', '#140e0c'],
  stone: ['#665878', '#463b5e', '#2a2238', '#40355a', '#1c1626'],
};
const grad = (id, c) =>
  `<linearGradient id="pl-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="18" y2="100">${c
    .map((x, i) => `<stop offset="${[0, 0.22, 0.5, 0.78, 1][i]}" stop-color="${x}"/>`)
    .join('')}</linearGradient>`;
const DEFS = `<svg class="plate-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${Object.entries(MATS).map(([k, c]) => grad(k, c)).join('')}
  <linearGradient id="pl-shine-band" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="50" y2="30">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="pl-gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".5" stop-color="#c0392b"/><stop offset="1" stop-color="#5e100c"/></radialGradient>
  <radialGradient id="pl-vgem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f2dcff"/><stop offset=".5" stop-color="#9b5ee0"/><stop offset="1" stop-color="#3a1666"/></radialGradient>
  <linearGradient id="pl-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8401c"/><stop offset=".5" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ffe9a0"/></linearGradient>
  <linearGradient id="pl-ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8432a"/><stop offset="1" stop-color="#7e2313"/></linearGradient>
  <radialGradient id="pl-moonglow"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".55"/><stop offset=".55" stop-color="#ffe7a3" stop-opacity=".12"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>
  <linearGradient id="pl-beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a" stop-opacity=".8"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></linearGradient>
  <linearGradient id="pl-aurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5dffb0" stop-opacity="0"/><stop offset=".3" stop-color="#5dffb0" stop-opacity=".55"/><stop offset=".65" stop-color="#b07cff" stop-opacity=".5"/><stop offset="1" stop-color="#b07cff" stop-opacity="0"/></linearGradient>
</defs></svg>`;
// Le reflet animé vit dans son propre <svg> : animé à côté des autres dégradés, il les faisait tous
// redessiner à chaque image (toutes les bannières à l'écran, même figées ; Classement à 35 images/s au lieu de 60).
const LIVE_DEFS = `<svg class="plate-defs plate-defs-live" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="pl-shine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="50" y2="30">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    <animateTransform attributeName="gradientTransform" type="translate" values="-140 0;420 0;420 0" keyTimes="0;.42;1" dur="4.2s" repeatCount="indefinite"/></linearGradient>
</defs></svg>`;
if (typeof document !== 'undefined' && !document.querySelector('.plate-defs')) document.body?.insertAdjacentHTML('beforeend', DEFS + LIVE_DEFS);
/** Reflet animé en marche ou à l'arrêt : arrêté sur le Classement (bannières figées), relancé là où il sert. */
export function liveShine(on) {
  const svg = typeof document !== 'undefined' ? document.querySelector('.plate-defs-live') : null;
  if (!svg) return;
  if (on) svg.unpauseAnimations?.();
  else svg.pauseAnimations?.();
}

/* ------------------------------------------------------------------ */
/* Géométrie du cadre                                                  */
/* ------------------------------------------------------------------ */

/** Rectangle aux coins coupés, rentré de i (boîte 300 × H). */
function oct(i, c = 7) {
  const k = Math.max(1, c - i * 0.4142);
  const a = f1(i);
  const p = [
    [a + k, a], [300 - a - k, a], [300 - a, a + k], [300 - a, H - a - k],
    [300 - a - k, H - a], [a + k, H - a], [a, H - a - k], [a, a + k],
  ];
  return `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
}
/** Bande du cadre en relief : matière, cernes d'encre, filet de lumière, ombre portée vers l'intérieur. */
function band(mat, w, { c = 7 } = {}) {
  return `<path d="${oct(0, c)}${oct(w, c)}" fill-rule="evenodd" fill="url(#pl-${mat})"/>
    <path d="${oct(0.7, c)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".55"/>
    <path d="${oct(w - 0.6, c)}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".7"/>
    <path d="${oct(0, c)}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${oct(w, c)}" fill="none" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="${oct(w + 0.9, c)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>`;
}
/**
 * Reflet qui court sur la bande du cadre (fer, bronze, givre, or, royal) : un calque découpé à la forme de la bande
 * (masque CSS), où une bande de lumière fixe glisse d'un bloc. Rien n'est redessiné : le navigateur déplace le calque
 * (avant : un dégradé animé partagé, qui faisait redessiner toutes les bannières à chaque image).
 */
const SHINY = new Set(['fer', 'bronze', 'givre', 'or', 'royal']);
function shineHtml(w, c = 7) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${H}" preserveAspectRatio="none"><path d="${oct(0, c)}${oct(w, c)}" fill-rule="evenodd"/></svg>`;
  const m = `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
  return `<span class="plate-shine" style="-webkit-mask-image:${m};mask-image:${m}" aria-hidden="true"><svg viewBox="0 0 300 ${H}" preserveAspectRatio="none"><rect x="${f1(-0.6 * H - 2)}" y="-2" width="${f1(0.6 * H + 74)}" height="${H + 4}" fill="url(#pl-shine-band)"/></svg></span>`;
}
/** Le même motif dans les quatre coins (dessiné pour le coin haut-gauche). */
const corners = (g) =>
  ['', 'translate(300 0) scale(-1 1)', `translate(0 ${H}) scale(1 -1)`, `translate(300 ${H}) scale(-1 -1)`].map((t) => `<g transform="${t}">${g}</g>`).join('');
const lys = (x, y, s, fill, stroke = 'none', sw = 0) =>
  `<path d="${LYS}" transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${s / 100})" fill="${fill}" stroke="${stroke}" stroke-width="${sw ? f1(sw / (s / 100)) : 0}" paint-order="stroke"/>`;
const rivet = (x, y, r = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" fill-opacity=".55"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.45)}" fill="#fff" fill-opacity=".6"/>`;
const rivets = (w, n = 7) =>
  Array.from({ length: n }, (_, k) => {
    const x = f1(30 + (k * 240) / (n - 1));
    return rivet(x, f1(w / 2)) + rivet(x, f1(H - w / 2));
  }).join('');
const st = `stroke="${INK}" stroke-width=".9" stroke-linejoin="round"`;

/** Rameau de lauriers (de x0 vers x1, au-dessus de la ligne y). */
function laurelBranch(x0, x1, y, mat = 'gold') {
  const n = 5;
  const leaves = Array.from({ length: n }, (_, k) => {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / n;
    const yy = y - Math.sin(((k + 0.5) / n) * Math.PI) * 4;
    const dir = x1 > x0 ? 1 : -1;
    return `<path d="M0 0C2 -2.6 5 -2.6 7 0C5 2.6 2 2.6 0 0Z" transform="translate(${f1(x)} ${f1(yy)}) rotate(${dir > 0 ? -150 + k * 6 : -30 - k * 6})" fill="url(#pl-${mat})" ${st}/>`;
  });
  return `<path d="M${x0} ${y}Q${f1((x0 + x1) / 2)} ${y - 7} ${x1} ${y - 2}" fill="none" stroke="#7a5010" stroke-width="1"/>${leaves.join('')}`;
}
const gem = (x, y, r, id = 'pl-gem') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" stroke="${INK}" stroke-width=".7"/>`;
/** Rubans de gueules aux deux bouts, à mi-hauteur : bande pliée derrière le cadre, queue d'aronde, liserés d'or. */
const ribbonL = () => `<g transform="translate(0 ${H / 2 - 40})">
  <path d="M5 30L-4 32V48L5 50Z" fill="#5e170b" ${st}/>
  <path d="M-4 32H-15L-10.5 40L-15 48H-4Z" fill="url(#pl-ribbon)" ${st}/>
  <path d="M-14 33.6H-4.6M-14 46.4H-4.6" stroke="#f4d57a" stroke-width=".55"/>
  <path d="M-4 32L1 34V46L-4 48" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6"/></g>`;
const ribbons = () => `${ribbonL()}<g transform="translate(300 0) scale(-1 1)">${ribbonL()}</g>`;

/** Filigrane gravé le long d'une bande : rinceau ondulé, vrilles et petites feuilles (bande du haut, de x0 à x1, milieu y). */
function vine(x0, x1, y, amp = 1.3, step = 9) {
  let d = `M${x0} ${y}`;
  let curls = '';
  for (let x = x0, k = 0; x < x1 - step / 2; x += step, k++) {
    const s = k % 2 ? 1 : -1;
    d += `Q${f1(x + step / 2)} ${f1(y + s * amp * 2)} ${f1(x + step)} ${y}`;
    const cx = x + step / 2;
    const cy = y + s * amp * 1.05;
    curls += `M${f1(cx)} ${f1(cy)}c${f1(-1.4)} ${f1(-s * 0.2)} ${f1(-1.6)} ${f1(-s * 1.4)} ${f1(-0.5)} ${f1(-s * 1.5)}c.6 0 .7 ${f1(s * 0.6)} .2 ${f1(s * 0.8)}`;
  }
  return `<path d="${d}${curls}" fill="none" stroke="#6b4510" stroke-opacity=".75" stroke-width=".42" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#fff6d0" stroke-opacity=".45" stroke-width=".3" transform="translate(.25 .3)"/>`;
}
/** Rinceaux sur les quatre bandes d'un cadre d'épaisseur w (le haut laisse la place du cimier). */
const vines = (w, gap = [126, 174]) =>
  `${vine(18, gap[0], w / 2)}${vine(gap[1], 282, w / 2)}${vine(18, 282, H - w / 2)}` +
  `<g transform="matrix(0 1 1 0 0 0)">${vine(16, H - 16, w / 2)}</g><g transform="matrix(0 1 -1 0 300 0)">${vine(16, H - 16, w / 2)}</g>`;
/** Rang de perles sur un contour intérieur. */
function beads(i, gapTop = null, r = 0.62, sp = 3.3) {
  const k = Math.max(1, 7 - i * 0.4142);
  const pts = [[i + k, i], [300 - i - k, i], [300 - i, i + k], [300 - i, H - i - k], [300 - i - k, H - i], [i + k, H - i], [i, H - i - k], [i, i + k]];
  let out = '';
  for (let n = 0; n < pts.length; n++) {
    const [x0, y0] = pts[n];
    const [x1, y1] = pts[(n + 1) % pts.length];
    const L = Math.hypot(x1 - x0, y1 - y0);
    const m = Math.max(1, Math.floor(L / sp));
    for (let j = 0; j < m; j++) {
      const x = x0 + ((x1 - x0) * (j + 0.5)) / m;
      const y = y0 + ((y1 - y0) * (j + 0.5)) / m;
      if (gapTop && y < i + 0.1 && x > gapTop[0] && x < gapTop[1]) continue;
      out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`;
    }
  }
  return `<g fill="url(#pl-gold)" stroke="#5a3a10" stroke-width=".22">${out}</g>`;
}
/** Volute d'or (fil doré cerné d'encre) : un trait d, une couche d'encre puis l'or et un reflet. */
const wire = (d, w = 1.7, mat = 'gold') =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f1(w + 1)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#pl-${mat})" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fffbe6" stroke-opacity=".55" stroke-width="${f1(w * 0.28)}" stroke-linecap="round" transform="translate(-.2 -.3)"/>`;
/** Coin orné (coin haut-gauche) : feuille d'acanthe sur la diagonale, deux rinceaux le long des bords, une gemme. */
function cornerOrn(w, g = 'pl-gem', big = 1, mat = 'gold') {
  const s = big;
  const arm = `M${f1(w + 1)} ${f1(w + 2.5)}C${f1(w + 6 * s)} ${f1(w - 0.5)} ${f1(w + 13 * s)} ${f1(w - 0.8)} ${f1(w + 18 * s)} ${f1(w + 1.6 * s)}C${f1(w + 21 * s)} ${f1(w + 3.6 * s)} ${f1(w + 19 * s)} ${f1(w + 7 * s)} ${f1(w + 16 * s)} ${f1(w + 6 * s)}C${f1(w + 14 * s)} ${f1(w + 5.2 * s)} ${f1(w + 15 * s)} ${f1(w + 3 * s)} ${f1(w + 16.6 * s)} ${f1(w + 3.6 * s)}`;
  const leaf = `M${f1(w * 0.5)} ${f1(w * 0.5)}C${f1(w + 4 * s)} ${f1(w - 1 * s)} ${f1(w + 7 * s)} ${f1(w + 3 * s)} ${f1(w + 8 * s)} ${f1(w + 8 * s)}C${f1(w + 3 * s)} ${f1(w + 7 * s)} ${f1(w - 1 * s)} ${f1(w + 4 * s)} ${f1(w * 0.5)} ${f1(w * 0.5)}Z`;
  return `${wire(arm, 1.7, mat)}<g transform="matrix(0 1 1 0 0 0)">${wire(arm, 1.7, mat)}</g>
    <path d="${leaf}" fill="url(#pl-${mat})" ${st}/><path d="M${f1(w * 0.5 + 1)} ${f1(w * 0.5 + 1)}L${f1(w + 6 * s)} ${f1(w + 6 * s)}" stroke="#7a5010" stroke-width=".5"/>
    ${gem(f1(w * 0.55 + 1.2), f1(w * 0.55 + 1.2), f1(2.2 * s), g)}<circle cx="${f1(w * 0.55 + 0.5)}" cy="${f1(w * 0.55 + 0.5)}" r="${f1(0.7 * s)}" fill="#fff" fill-opacity=".7"/>`;
}
/** Grandes volutes en C de part et d'autre du cimier (x = centre). */
const crestScrolls = (y = 1, sp = 12) => {
  const c = `M${150 - sp} ${y + 3}C${150 - sp - 6} ${y + 3} ${150 - sp - 10} ${y - 1} ${150 - sp - 9} ${y - 5}C${150 - sp - 8} ${y - 8} ${150 - sp - 4} ${y - 8} ${150 - sp - 3.6} ${y - 5.4}C${150 - sp - 3.2} ${y - 3.6} ${150 - sp - 5.4} ${y - 3} ${150 - sp - 5.6} ${y - 4.6}`;
  return `${wire(c, 1.5)}<g transform="translate(300 0) scale(-1 1)">${wire(c, 1.5)}</g>`;
};
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
/**
 * Runes gravées dans la bande (épaisseur w) : grandes, claires, cernées d'un liseré violet (lueur sans filtre),
 * espacées, hors des coins ornés et du cimier ; deux de plus sur chaque côté quand la bannière est haute.
 * Posées dans leur propre calque (FRAMES[…].over) : c'est le calque entier qui pulse (opacité), rien ne s'anime
 * dans le SVG du cadre.
 */
function runeRow(w) {
  const y = w / 2;
  const base = 1.9; // décalage de la ligne de base : le glyphe centré dans la bande
  const at = [];
  for (let k = 0; k < 8; k++) {
    const x = 34 + k * 14.6;
    at.push([x, y + base], [300 - x, y + base], [x, H - y + base], [300 - x, H - y + base]);
  }
  if (H >= 70) for (const yy of [H / 2 - 6.5, H / 2 + 6.5]) at.push([y, yy + base], [300 - y, yy + base]);
  const glyphs = at.map(([x, yy], k) => `<text x="${f1(x)}" y="${f1(yy)}">${RUNES[(k * 7) % RUNES.length]}</text>`).join('');
  return `<g fill="#f6ecff" stroke="#a874ff" stroke-opacity=".6" stroke-width="1.1" paint-order="stroke" stroke-linejoin="round" font-family="serif" font-size="5.4" text-anchor="middle">${glyphs}</g>`;
}

/**
 * Cadres : w (épaisseur, unités de la boîte), lvl (couleur du ruban de niveau), et le dessin.
 * Les ornements qui débordent (cimier, rubans, pics) sortent de la boîte : le SVG est en overflow visible.
 * over : ce qui pulse (runes), dessiné dans un calque à part posé sur le cadre et animé en entier.
 * pad : débord des ornements hors de la boîte (unités, le plus grand des quatre côtés) ; le calque de l'effet
 * animé (js/ui/fx.js, fxMargin) déborde au moins d'autant, pour que l'effet ait toute la place autour du cadre.
 */
const FRAMES = {
  parchemin: {
    pad: 6,
    w: 1.8,
    lvl: 'red',
    svg: () => `${band('rust', 1.8)}
      <path d="${oct(4.2)}" fill="none" stroke="#94502c" stroke-width=".6"/>
      ${corners(`<path d="M7.5 4.2L10.5 7.2L7.5 10.2L4.5 7.2Z" fill="#94502c"/>`)}
      <path d="M140 0.9H160" stroke="#f6ecdc" stroke-width="2.6"/>${lys(150, 0.5, 13, '#94502c', '#f6ecdc', 1.6)}
      ${bot(`<path d="M146 100H154" stroke="#f6ecdc" stroke-width="2.6"/><path d="M150 96.6L153 100L150 103.4L147 100Z" fill="#94502c"/>`)}`,
  },
  chene: {
    pad: 2,
    w: 4.6,
    lvl: 'red',
    svg: () => `${band('wood', 4.6)}
      <path d="${oct(1.7)}" fill="none" stroke="#2a1508" stroke-opacity=".35" stroke-width=".35" stroke-dasharray="14 3 6 4"/>
      <path d="${oct(3)}" fill="none" stroke="#2a1508" stroke-opacity=".3" stroke-width=".35" stroke-dasharray="9 5 18 3"/>
      ${corners(`<path d="M0 7L7 0H24V5.6H9.3L5.6 9.3V24H0Z" fill="url(#pl-iron)" ${st}/>${rivet(16, 2.8, 1.1)}${rivet(2.8, 16, 1.1)}`)}
      <path d="M140 -1.5H160V6H140Z" fill="url(#pl-iron)" ${st}/>${rivet(144, 2.3, 1)}${rivet(156, 2.3, 1)}${lys(150, 2.3, 8, INK)}`,
  },
  cuir: {
    pad: 5,
    w: 4.6,
    lvl: 'red',
    svg: () => `${band('leather', 4.6)}
      <path d="${oct(2.3)}" fill="none" stroke="#f1d9b0" stroke-opacity=".85" stroke-width=".5" stroke-dasharray="2.2 1.6"/>
      ${corners(`<path d="M0 7L7 0H17L0 17Z" fill="url(#pl-gold)" ${st}/>${rivet(6.5, 6.5, 1.3)}`)}
      ${[60, 105, 195, 240].map((x) => rivet(x, 2.3, 1.05) + rivet(x, H - 2.3, 1.05)).join('')}
      <circle cx="150" cy="1" r="6" fill="url(#pl-gold)" ${st}/>${lys(150, 1, 8, '#7e2313')}`,
  },
  fer: {
    pad: 13,
    w: 4.4,
    lvl: 'gold',
    svg: () => `${band('iron', 4.4)}${rivets(4.4)}
      <path d="M131 1Q141 1 145 -5L150 -13L155 -5Q159 1 169 1V4.4H131Z" fill="url(#pl-iron)" ${st}/>
      <path d="M140 3.4Q145 2 147.4 -3L150 -8L152.6 -3Q155 2 160 3.4" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>${lys(150, -1.4, 8.5, INK)}
      ${mid(`<path d="M-6 50L0 42L6 50L0 58Z" fill="url(#pl-iron)" ${st}/>${gem(0, 50, 1.8)}
      <path d="M294 50L300 42L306 50L300 58Z" fill="url(#pl-iron)" ${st}/>${gem(300, 50, 1.8)}`)}`,
  },
  bronze: {
    pad: 8,
    w: 4.6,
    lvl: 'gold',
    svg: () => `${band('bronze', 4.6)}
      <path d="${oct(6.2)}" fill="none" stroke="#d08a4a" stroke-width=".6"/>
      ${corners(`<g transform="translate(5.5 5.5)">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="0" cy="-3.2" rx="1.6" ry="2.8" transform="rotate(${k * 45})" fill="url(#pl-bronze)" ${st}/>`).join('')}<circle r="2" fill="url(#pl-gold)" ${st}/></g>`)}
      <circle cx="150" cy="0" r="7.5" fill="url(#pl-bronze)" ${st}/><circle cx="150" cy="0" r="5.4" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>${lys(150, 0, 8, INK)}`,
  },
  givre: {
    pad: 9,
    w: 4.2,
    lvl: 'ice',
    fx: 'sparks',
    svg: () => `${band('ice', 4.2)}
      ${corners(`<path d="M2 2L-7 -5L-2 1L-9 4L1 4Z M5 0L3 -9L7 -1Z M0 5L-9 3L-1 7Z" fill="url(#pl-ice)" ${st}/>${cornerOrn(4.2, 'pl-vgem', 0.9, 'ice')}`)}
      ${[40, 75, 225, 260].map((x) => `<path d="M${x} 0L${x + 2} -5L${x + 4} 0Z" fill="url(#pl-ice)" ${st}/><path d="M${x} ${H}L${x + 2} ${H + 6}L${x + 4} ${H}Z" fill="url(#pl-ice)" ${st}/>`).join('')}
      <g transform="translate(150 -1)" stroke="#5d8fb8" stroke-width="1.3" stroke-linecap="round"><circle r="7" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".9"/>${[0, 60, 120].map((a) => `<path d="M0 -5V5M-2 -3.6L0 -2L2 -3.6M-2 3.6L0 2L2 3.6" transform="rotate(${a})" fill="none"/>`).join('')}</g>`,
  },
  or: {
    pad: 15,
    w: 5,
    lvl: 'gold',
    svg: () => `${ribbons()}${band('gold', 5)}${vines(5)}
      <path d="${oct(6.4)}" fill="none" stroke="#7e2313" stroke-width=".9"/>${beads(7.6, [128, 172], 0.55, 3.1)}
      ${corners(cornerOrn(5))}
      ${laurelBranch(138, 112, 2)}${laurelBranch(162, 188, 2)}${crestScrolls(1.4, 11)}
      <path d="M140 -9H160V2C160 9 155 12.5 150 14.5C145 12.5 140 9 140 2Z" fill="url(#pl-gold)" ${st}/>
      <path d="M142.6 -6.4H157.4V2C157.4 7.4 153.6 10 150 11.6C146.4 10 142.6 7.4 142.6 2Z" fill="#7e2313"/><path d="M144 -5H156" stroke="#fff" stroke-opacity=".25" stroke-width=".8"/>${lys(150, 1.6, 10.5, '#f4d57a', INK, 0.5)}
      ${bot(`${wire('M136 99C140 104 145 104 147 100M164 99C160 104 155 104 153 100', 1.2)}<path d="M150 93.5L156.5 100L150 106.5L143.5 100Z" fill="url(#pl-gold)" ${st}/>${gem(150, 100, 2.4)}`)}`,
  },
  braise: {
    pad: 13,
    w: 4.8,
    lvl: 'red',
    svg: () => `${band('ember', 4.8)}
      <g class="pl-ember" fill="none" stroke="#ff8a2a" stroke-width=".8" stroke-linecap="round">
        <path d="M14 2.4L22 1.4L30 3.4L41 1.8L52 3L60 2M96 2.6L108 1.6L117 3.2L130 2M170 2.2L181 3.4L193 1.6L205 3M240 2L251 3.4L262 1.8L276 3M2.4 18L1.4 30L3.2 42L1.8 56M297.6 22L298.6 36L297 50L298.4 62"/></g>
      ${bot(`<path class="pl-ember" d="M20 97.6L31 98.6L44 96.8L55 98.2M110 97.4L122 98.8L134 97L148 98.4M190 98L202 96.6L214 98.4L228 97.2M262 97.6L274 98.8L286 97.2" fill="none" stroke="#ff8a2a" stroke-width=".8" stroke-linecap="round"/>`)}
      ${corners(`<path d="M2 2L-8 -8L-1 4ZM2 2L-8 -8L4 -1Z" fill="url(#pl-ember)" ${st}/>${cornerOrn(4.8, 'pl-fire', 1, 'ember')}`)}
      <path d="M141 -1H159L156 5H144Z" fill="url(#pl-ember)" ${st}/>
      <path class="pl-flame" d="M150 -14C152 -9 156 -7 156 -3C156 0 153 -1 150 -1C147 -1 144 0 144 -3C144 -7 148 -8 150 -14Z" fill="url(#pl-fire)" ${st}/>`,
  },
  runique: {
    pad: 10,
    w: 6.4,
    lvl: 'violet',
    over: () => runeRow(6.4),
    svg: () => `${band('stone', 6.4)}
      <path d="${oct(3.2)}" fill="none" stroke="#0c0814" stroke-opacity=".55" stroke-width="4.4"/>
      ${corners(cornerOrn(6.4, 'pl-vgem', 1, 'stone'))}
      <path d="M150 -10L157 0L150 10L143 0Z" fill="url(#pl-vgem)" ${st}/><path d="M150 -10L150 10M143 0H157" stroke="#fff" stroke-opacity=".35" stroke-width=".5"/>`,
  },
  royal: {
    pad: 23,
    w: 6,
    lvl: 'gold',
    fx: 'sparks',
    svg: () => `${ribbons()}${band('gold', 6)}${vines(6, [118, 182])}
      <path d="${oct(7.2)}" fill="none" stroke="#7e2313" stroke-width="1.5"/><path d="${oct(8.3)}" fill="none" stroke="url(#pl-gold)" stroke-width=".7"/>${beads(9.4, null, 0.5, 3)}
      ${corners(cornerOrn(6, 'pl-gem', 1.25))}
      ${[60, 96, 204, 240].map((x) => `${gem(x, 3, 1.4)}${gem(x, H - 3, 1.4)}`).join('')}
      ${laurelBranch(136, 104, 3)}${laurelBranch(164, 196, 3)}${crestScrolls(2, 13)}
      <path d="M139 -4H161V4C161 11 156 15 150 17C144 15 139 11 139 4Z" fill="url(#pl-gold)" ${st}/>
      <path d="M142 -1.4H158V4C158 9.6 154 12.6 150 14.2C146 12.6 142 9.6 142 4Z" fill="#7e2313"/><path d="M143.4 0H156.6" stroke="#fff" stroke-opacity=".25" stroke-width=".8"/>${lys(150, 5, 10.5, '#f4d57a', INK, 0.5)}
      <path d="M140 -5L138 -17L144.5 -11L150 -20L155.5 -11L162 -17L160 -5Z" fill="url(#pl-gold)" ${st}/><path d="M139.6 -5H160.4V-2.4H139.6Z" fill="url(#pl-gold)" ${st}/>
      ${gem(150, -8.6, 1.7)}${gem(143.4, -8.4, 1.15, 'pl-vgem')}${gem(156.6, -8.4, 1.15, 'pl-vgem')}
      <circle cx="138" cy="-17.6" r="1.4" fill="#fbf4e4" ${st}/><circle cx="150" cy="-20.8" r="1.6" fill="#fbf4e4" ${st}/><circle cx="162" cy="-17.6" r="1.4" fill="#fbf4e4" ${st}/>
      ${bot(`${wire('M134 99.5C139 105.5 145 105 147.5 100.5M166 99.5C161 105.5 155 105 152.5 100.5', 1.3)}<path d="M150 92.5L157.5 100L150 107.5L142.5 100Z" fill="url(#pl-gold)" ${st}/>${gem(150, 100, 2.8)}<circle cx="149" cy="99" r=".8" fill="#fff" fill-opacity=".7"/>`)}`,
  },
};
const FRAME_ALIAS = { bois: 'chene' };

/* ------------------------------------------------------------------ */
/* Décors (boîte 160 × 80, silhouettes)                                */
/* ------------------------------------------------------------------ */

// Trois plans : s1 lointain, s2 milieu, s3 proche (silhouettes à la couleur du texte, plus ou moins estompées),
// et des touches de couleur qui vivent : fenêtres qui vacillent, lune, vitrail, phare, aurore, dômes dorés.
const crenels = (x, y, w, n) => Array.from({ length: n }, (_, k) => `M${f1(x + (k * w) / n)} ${y}h${f1(w / n / 2)}v-4h-${f1(w / n / 2)}Z`).join('');
const tower = (x, y, w, h) => `M${x} ${y + h}V${y}H${x + w}V${y + h}Z${crenels(x, y, w, 3)}`;
const spire = (x, y, w, h, tip) => `M${x} ${y + h}V${y}L${x + w / 2} ${y - tip}L${x + w} ${y}V${y + h}Z`;
const flagAt = (x, y, k = 0) => `<path d="M${x} ${y}v-14h1.4v14Z"/><path class="dc-flag" style="--d:${k * 0.3}s" d="M${x + 1.4} ${y - 14}l9 2.4-9 3.6Z"/>`;
const win = (x, y, w = 2.2, h = 3.4, k = 0) => `<rect class="dc-win" style="--d:${f1(k * 0.7)}s" x="${x}" y="${y}" width="${w}" height="${h}" rx=".8"/>`;
const FAR = 'M0 80V60Q18 50 40 56T86 52Q114 44 160 54V80Z';
const HILLS = 'M0 80Q30 64 64 70T128 66Q146 62 160 68V80Z';
const CASTLE = `${tower(62, 34, 18, 34)}${tower(80, 24, 22, 44)}${tower(102, 36, 16, 32)}${tower(52, 46, 10, 22)}${tower(118, 44, 10, 24)}M84 68v-10a7 7 0 0 1 14 0v10Z`;
const CASTLE_FLAGS = `${flagAt(90, 24)}${flagAt(68, 34, 1)}${flagAt(108, 36, 2)}`;
const CASTLE_WIN = `${win(85, 32, 2.2, 3.4, 0)}${win(94.6, 32, 2.2, 3.4, 1)}${win(89.8, 42, 2.2, 3.4, 2)}${win(69.6, 42, 2.2, 3.4, 3)}${win(108.6, 44, 2.2, 3.4, 4)}`;
const cloud = (x, y, s = 1) => `<path d="M${x} ${y}a${8 * s} ${5 * s} 0 0 1 ${16 * s} 0a${6 * s} ${4 * s} 0 0 1 ${10 * s} 2H${f1(x - 2 * s)}a${4 * s} ${3 * s} 0 0 1 ${2 * s} -2Z"/>`;
const pine = (x, b, h) => `M${x} ${f1(b - h)}L${f1(x + h * 0.22)} ${f1(b - h * 0.62)}H${f1(x + h * 0.12)}L${f1(x + h * 0.32)} ${f1(b - h * 0.28)}H${f1(x + h * 0.2)}L${f1(x + h * 0.4)} ${b}H${f1(x - h * 0.4)}L${f1(x - h * 0.2)} ${f1(b - h * 0.28)}H${f1(x - h * 0.32)}L${f1(x - h * 0.12)} ${f1(b - h * 0.62)}H${f1(x - h * 0.22)}Z`;
const stars = (pts) => pts.map(([x, y, r], k) => `<circle class="dc-star" style="--d:${f1(k * 0.37)}s" cx="${x}" cy="${y}" r="${r}"/>`).join('');

export const DECORS = {
  chateau: `<g class="s1"><path d="${FAR}"/><g class="dc-cloud">${cloud(14, 24)}${cloud(126, 14, 0.8)}</g></g>
    <g class="s2"><path d="${CASTLE}"/>${CASTLE_FLAGS}</g>${CASTLE_WIN}<path class="s3" d="${HILLS}"/>`,
  moulin: `<path class="s1" d="${FAR}"/>
    <g class="s2"><path d="M86 72L94 34H116L124 72Z"/><path d="M91 34L105 21L119 34Z"/><path d="M26 72V58H40V72ZM24 58L33 50L42 58Z"/><path d="M44 72V63H52V72ZM43 63L48 58L53 63Z"/></g>
    ${win(103, 44, 4, 5, 0)}${win(31, 62, 3, 3.4, 2)}
    <g class="s2 dc-blades"><path d="M105 36L101 2H109ZM105 36L139 32V40ZM105 36L109 70H101ZM105 36L71 40V32Z"/><path d="M102 8H108M102 14H108M102 20H108M131 33V39M125 33V39M119 33V39" stroke="currentColor" stroke-width=".6" opacity=".6"/></g>
    <circle class="s3" cx="105" cy="36" r="3"/>
    <g class="s2 dc-birds"><path d="M16 22q2.4-2.6 4.8 0q2.4-2.6 4.8 0M34 14q1.8-2 3.6 0q1.8-2 3.6 0M52 26q1.6-1.8 3.2 0q1.6-1.8 3.2 0" fill="none" stroke="currentColor" stroke-width="1.1"/></g>
    <path class="s3" d="M0 80V72Q40 66 80 72T160 70V80Z"/>`,
  lune: `<circle cx="112" cy="30" r="36" fill="url(#pl-moonglow)"/>${stars([[18, 12, 0.8], [40, 24, 0.6], [62, 8, 0.9], [76, 22, 0.5], [144, 10, 0.7], [150, 40, 0.6], [28, 40, 0.5]])}
    <g class="dc-moon"><circle cx="112" cy="30" r="20"/><circle cx="104" cy="24" r="3.4" fill="#000" opacity=".07"/><circle cx="118" cy="36" r="4.6" fill="#000" opacity=".06"/><circle cx="116" cy="22" r="2" fill="#000" opacity=".06"/></g>
    <path class="dc-sil s1" d="${FAR}"/><g class="dc-sil"><path d="${CASTLE}"/>${CASTLE_FLAGS}</g>${CASTLE_WIN}<path class="dc-sil" d="${HILLS}"/>`,
  dragon: `<path class="s1" d="M0 80V54L22 36L38 52L60 30L84 56L104 40L126 58L148 44L160 52V80Z"/>
    <g class="s2"><path d="${tower(18, 40, 16, 32)}"/><path d="M16 40H36L26 28Z"/></g>${win(24, 48, 3, 4, 1)}
    <g class="dc-drake s3"><path d="M70 40C84 30 100 34 108 40C116 46 128 44 136 38C132 48 120 54 108 50C100 48 92 50 84 56L76 50Z"/>
      <path class="dc-wing" d="M90 40C92 22 104 10 122 4C114 14 114 22 120 28C110 26 102 32 98 42Z"/><path d="M136 38L148 33L143 43Z"/><path d="M70 40L62 44L72 47Z"/>
      <path class="dc-fire" d="M62 44C54 40 46 44 38 42C44 46 50 48 56 47C50 50 44 54 36 54C46 56 56 52 62 46Z"/></g>
    ${[0, 1, 2, 3, 4].map((k) => `<circle class="dc-ember" style="--d:${k * 0.5}s;--x:${(k % 2 ? 1 : -1) * (2 + k)}px" cx="${24 + k * 2}" cy="38" r="${0.8 + (k % 3) * 0.3}"/>`).join('')}
    <path class="s3" d="${HILLS}"/>`,
  foret: `<g class="s1">${[8, 22, 36, 52, 68, 84, 100, 116, 132, 148].map((x, k) => `<path d="${pine(x, 70, 26 + (k % 3) * 6)}"/>`).join('')}</g>
    <g class="s2">${[16, 44, 76, 108, 140].map((x, k) => `<path d="${pine(x, 78, 38 + (k % 2) * 8)}"/>`).join('')}</g>
    ${[[30, 50], [58, 40], [86, 58], [112, 44], [128, 62], [70, 66], [146, 54], [40, 64]].map(([x, y], k) => `<circle class="dc-fly" style="--d:${f1(k * 0.55)}s;--x:${(k % 2 ? 1 : -1) * 5}px;--y:${-3 - (k % 3) * 2}px" cx="${x}" cy="${y}" r="1.1"/>`).join('')}
    <path class="s3" d="M0 80V74Q40 70 80 74T160 72V80Z"/>`,
  cathedrale: `<path class="s1" d="${FAR}"/>
    <g class="s2"><path d="${spire(56, 28, 16, 44, 22)}${spire(108, 28, 16, 44, 22)}M72 72V36L90 22L108 36V72Z${spire(40, 48, 16, 24, 8)}${spire(124, 48, 16, 24, 8)}"/><path d="M90 22V8M86 12H94" stroke="currentColor" stroke-width="1.4"/></g>
    <g class="dc-rose"><circle cx="90" cy="44" r="9" fill="#2a1208" opacity=".5"/>${Array.from({ length: 8 }, (_, k) => `<path d="M90 44L${f1(90 + 8 * Math.cos((k * Math.PI) / 4))} ${f1(44 + 8 * Math.sin((k * Math.PI) / 4))}A8 8 0 0 1 ${f1(90 + 8 * Math.cos(((k + 1) * Math.PI) / 4))} ${f1(44 + 8 * Math.sin(((k + 1) * Math.PI) / 4))}Z" fill="${['#c0392b', '#2e5c8e', '#e3b246', '#3e7549'][k % 4]}" stroke="#2a1208" stroke-width=".6"/>`).join('')}<circle cx="90" cy="44" r="2.4" fill="#ffe7a3" stroke="#2a1208" stroke-width=".6"/></g>
    ${win(61, 44, 3, 8, 0)}${win(67, 44, 3, 8, 1)}${win(111, 44, 3, 8, 2)}${win(117, 44, 3, 8, 3)}${win(87.5, 62, 5, 8, 1)}
    <path class="s3" d="${HILLS}"/>`,
  port: `<path class="s1" d="M0 80V58Q30 52 60 58V80Z"/>
    <g class="s2"><path d="M124 70L127 30H137L140 70Z"/><path d="M125 30H139V26H125Z"/><path d="M127 26L132 18L137 26Z"/></g>
    <path class="dc-beam" d="M132 24L60 10L60 36Z" fill="url(#pl-beam)"/><circle cx="132" cy="24" r="2.6" fill="#ffe08a"/>
    <g class="dc-ship s2"><path d="M40 62H78L72 70H46Z"/><path d="M58 62V30M66 62V36" stroke="currentColor" stroke-width="1.2"/><path d="M58 32Q48 44 50 58H58ZM66 38Q74 48 72 58H66Z"/><path d="M58 30l8 2.4-8 2.4Z"/></g>
    <g class="dc-waves"><path class="s3" d="M-40 72q5-3 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0V80H-40Z"/></g>`,
  tournoi: `<path class="s1" d="${FAR}"/>
    ${[[30, 18, 0], [72, 22, 1], [118, 20, 2]].map(([x, w, k]) => `<g class="dc-tent"><path class="s2" d="M${x - w / 2} 70V52L${x} 38L${x + w / 2} 52V70Z"/>
      <path d="M${x - w / 2} 52L${x} 38L${x + w / 2} 52Z" fill="var(--b)" opacity=".55"/><path d="M${x - w / 6} 70V56H${x + w / 6}V70Z" fill="#000" opacity=".25"/>
      <path class="s2" d="M${x} 38v-10h1v10Z"/><path class="dc-flag dc-pennon" style="--d:${k * 0.4}s" d="M${x + 1} 28l8 1.8-8 2.6Z"/></g>`).join('')}
    <path class="s3" d="M0 80V72H160V80ZM0 66H160V67.4H0Z${[6, 30, 54, 78, 102, 126, 150].map((x) => `M${x} 66v6h1.4v-6Z`).join('')}"/>`,
  montagnes: `<path class="dc-aurora" d="M-10 30C20 10 50 34 80 18S130 6 170 22V34C130 20 110 34 80 30S20 24 -10 42Z" fill="url(#pl-aurora)"/>
    ${stars([[20, 8, 0.6], [48, 14, 0.7], [100, 6, 0.6], [140, 12, 0.8], [70, 4, 0.5]])}
    <path class="s1" d="M0 80V56L24 32L44 50L70 22L96 52L118 30L144 50L160 40V80Z"/>
    <path d="M70 22L62 32L68 30L72 34L76 30L80 32ZM118 30L112 37L117 36L121 38L124 36Z" fill="#fff" opacity=".45"/>
    <path class="s2" d="M0 80V64L18 52L36 66L58 48L84 68L110 54L134 68L160 58V80Z"/><path class="s3" d="M0 80V74Q40 70 80 74T160 72V80Z"/>`,
  cite: `<path class="s1" d="${FAR}"/>
    <g class="s2"><path d="M30 72V48H44V72ZM46 72V40H58V72ZM96 72V44H108V72ZM110 72V52H124V72ZM126 72V46H136V72Z"/><path d="M60 72V44H92V72Z"/><path d="M73 44V30H79V44Z"/></g>
    <g class="dc-gold"><path d="M60 44A16 14 0 0 1 92 44Z" fill="url(#pl-gold)"/><path d="M60 44A16 14 0 0 1 92 44Z" fill="url(#pl-shine)" style="mix-blend-mode:overlay"/>
      <path d="M46 40A6 6 0 0 1 58 40Z M96 44A6 6 0 0 1 108 44Z" fill="url(#pl-gold)"/><path d="M76 30L74 22L76 14L78 22Z M126 46L131 34L136 46Z" fill="url(#pl-gold)"/>
      <circle cx="76" cy="12.6" r="1.4" fill="#fff6d0"/></g>
    ${win(34, 54, 2, 3, 0)}${win(38, 60, 2, 3, 1)}${win(50, 48, 2, 3, 2)}${win(66, 52, 3, 5, 3)}${win(83, 52, 3, 5, 0)}${win(100, 52, 2, 3, 1)}${win(114, 58, 2, 3, 2)}${win(129, 54, 2, 3, 3)}
    <path class="s3" d="M0 80V74H160V80Z"/>`,
};
/* ------------------------------------------------------------------ */
/* Ornements de la tête (boîte 100 × 100 de l'image)                   */
/* ------------------------------------------------------------------ */

function headOrn(crown, behind) {
  const s = `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`;
  if (crown === 'couronne' && !behind)
    return `<svg class="orn orn-crown" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(52 21) rotate(-8) scale(.72) translate(-50 0)"><path d="M33 -2L30 -22L41 -12L50 -27L59 -12L70 -22L67 -2Z" fill="url(#pl-gold)" ${s}/>
      <path d="M32 -4H68V3H32Z" fill="url(#pl-gold)" ${s}/>${gem(50, -0.5, 2.4)}${gem(40, -0.5, 1.6)}${gem(60, -0.5, 1.6)}
      <circle cx="30" cy="-23" r="2.6" fill="#fbf4e4" ${s}/><circle cx="50" cy="-28.5" r="3" fill="#fbf4e4" ${s}/><circle cx="70" cy="-23" r="2.6" fill="#fbf4e4" ${s}/></g></svg>`;
  if (crown === 'lauriers' && behind) {
    // deux branches qui montent de part et d'autre du buste, ouvertes en haut (pas d'anneau)
    const leaves = Array.from({ length: 6 }, (_, i) => {
      const a = ((98 + i * 16) * Math.PI) / 180;
      const r = 46 - i * 0.6;
      return `<path d="M0 0C4 -4 10 -4 13.5 0C10 4 4 4 0 0Z" transform="translate(${f1(50 + r * Math.cos(a))} ${f1(62 + r * Math.sin(a))}) rotate(${98 + i * 16 + 112}) scale(${f1(1 - i * 0.05)})" fill="url(#pl-gold)" ${s}/>`;
    }).join('');
    const br = `<path d="M48 108A46 46 0 0 1 6 42" fill="none" stroke="#7a5010" stroke-width="2.2" stroke-linecap="round"/>${leaves}`;
    return `<svg class="orn orn-laurel" viewBox="0 0 100 100" aria-hidden="true">${br}<g transform="translate(100 0) scale(-1 1)">${br}</g></svg>`;
  }
  if (crown === 'ailes' && behind) {
    const wing = `<path d="M0 0C-14 -8 -30 -6 -40 -22C-32 -18 -26 -19 -22 -22C-32 -26 -36 -34 -36 -42C-28 -34 -18 -32 -12 -34C-20 -40 -22 -48 -18 -56C-10 -44 0 -38 8 -36Z" fill="#fbf4e4" ${s}/>
      <path d="M-6 -10C-14 -14 -22 -16 -30 -24M-6 -20C-14 -26 -20 -30 -26 -38" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="1.4"/>`;
    return `<svg class="orn orn-wings" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(30 72)">${wing}</g><g transform="translate(70 72) scale(-1 1)">${wing}</g></svg>`;
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Bannière                                                            */
/* ------------------------------------------------------------------ */

/**
 * @param p   { name, head, trophies, games, wins, unlocks }
 * @param look armoiries (js/unlocks.js : lookOf)
 * @param o   { cls, edit (tête et nom cliquables), fx (false : sans effet animé), mini (vignette), slim (bannière fine, sans XP) }
 */
/**
 * Place à réserver autour d'une bannière (unités de la boîte, 300 de large), mesurée dans Chromium sur chaque cadre,
 * couronne et effet (scratchpad perf/ovf2.cjs) : la tête, son ornement et le cimier dépassent en haut, les pointes,
 * braises et l'effet animé en bas. Posée en marges (css/profile.css : .plate), elle empêche la bannière suivante de
 * recouvrir celle-ci (runes, ornements), au Classement comme ailleurs.
 */
const ROOM_TOP = { parchemin: 13, chene: 16, cuir: 16, fer: 16, bronze: 16, givre: 15.5, or: 16.5, braise: 16, runique: 17.5, royal: 23 };
const ROOM_BOT = { parchemin: 7.5, chene: 5, cuir: 5, fer: 5, bronze: 5, givre: 9.5, or: 7, braise: 10.5, runique: 3, royal: 8 };
const FX_BOT = { halo: 10, braises: 10, eclairs: 10, arcane: 15, flammes: 16 };
function room(frame, look) {
  const top = Math.max(ROOM_TOP[frame] ?? 16, look.crown && look.crown !== 'aucun' ? Math.min(23, (ROOM_TOP[frame] ?? 16) + 2.5) : 0);
  const bot = Math.max(ROOM_BOT[frame] ?? 5, FX_BOT[look.fx] ?? 0);
  return `--ot:${top};--ob:${bot}`;
}

export function plateHtml(p, look, o = {}) {
  H = o.slim ? 52 : 80;
  const frame = FRAMES[look.frame] ? look.frame : FRAME_ALIAS[look.frame] ?? 'parchemin';
  const F = FRAMES[frame];
  const base = TINCTURES[look.t1] ?? TINCTURES.gueules;
  const alt = TINCTURES[look.t2] ?? TINCTURES.or;
  const light = look.field === 'dore' || (LIGHT.has(look.t1) && !['etoiles', 'constellations', 'firmament', 'gemmes', 'vitrail'].includes(look.field));
  const { level, xp, need } = levelOf(p);
  const medals = (look.medals ?? []).slice(0, MEDALS_MAX);
  const slots = Array.from({ length: MEDALS_MAX }, (_, i) => `<li style="--i:${i}">${medals[i] ? medalSvg(medals[i], 'plate-medal') : medalSlotSvg('plate-medal')}</li>`).join('');
  const name = `<b class="plate-name" style="--n:${Math.max(6, [...String(p.name)].length)}">${esc(p.name)}</b>`;
  const head = `${headOrn(look.crown, true)}${headHtml(p.head, 'plate-face')}${headOrn(look.crown, false)}`;
  const decor = DECORS[look.decor] ? `<svg class="plate-decor dc-${look.decor}" viewBox="0 0 160 80" aria-hidden="true">${DECORS[look.decor]}</svg>` : '';
  const sparks = F.fx === 'sparks' && !o.mini ? `<span class="plate-sparks" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>` : '';
  return `<div class="plate fr-${frame} lvl-${F.lvl}${light ? ' is-light' : ''}${look.crown === 'rayons' ? ' has-rays' : ''}${o.slim ? ' plate-slim' : ''}${o.cls ? ` ${o.cls}` : ''}" style="--a:${base};--b:${alt};--bw:${f1(F.w / 3)}cqw;${room(frame, look)}" role="img" aria-label="Bannière de ${esc(p.name)}, niveau ${level}">
    <span class="plate-in f-${look.field}${BUSY.has(look.field) ? ' is-busy' : ''}" aria-hidden="true">${RICH.has(look.field) ? `<svg class="plate-rich" viewBox="0 0 300 ${H}" preserveAspectRatio="xMidYMid slice">${o.mini ? sharedSvg(`rich:${look.field}:${base}:${alt}:${H}`, () => richField(look.field, base, alt, 300, H, 'mini')) : richField(look.field, base, alt, 300, H, true)}</svg>` : ''}${(o.mini ? [] : richLayers(look.field, 300, H))
      .map((l) => (l.html ? l.html : `<svg class="plate-rich rf-layer ${l.cls}" viewBox="${l.box ?? `0 0 300 ${H}`}" preserveAspectRatio="xMidYMid ${l.box ? 'meet' : 'slice'}"${l.style ? ` style="${l.style}"` : ''}>${l.svg}</svg>`))
      .join('')}<i class="plate-light"></i>${decor}</span>
    <svg class="plate-frame" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${sharedSvg(`frame:${frame}:${H}`, F.svg)}</svg>
    ${SHINY.has(frame) ? shineHtml(F.w) : ''}
    ${F.over ? `<svg class="plate-over plate-over-${frame}" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${sharedSvg(`over:${frame}:${H}`, F.over)}</svg>` : ''}
    <span class="plate-arms" aria-hidden="true">${armsSvg(look, { still: true, mini: !!o.mini, share: !!o.mini })}</span>
    ${o.edit ? `<button class="plate-head" type="button" data-act="pro-head" aria-label="Changer de tête">${head}<i class="plate-pen">${icon('edit')}</i></button>` : `<span class="plate-head">${head}</span>`}
    <i class="plate-sep plate-sep-1" aria-hidden="true"></i>
    <span class="plate-main">
      ${o.edit ? `<button class="plate-rename" type="button" data-act="pro-rename" aria-label="Renommer">${name}${icon('edit', 'plate-pen-ico')}</button>` : name}
      <span class="plate-troph">${icon('trophy')}<b class="num" data-count="${p.trophies ?? 0}">${fmt(p.trophies ?? 0)}</b></span>
      ${o.slim ? '' : `<span class="plate-xp"><span class="plate-bar"><i style="--at:${f1(xp / need)}"></i></span><small class="num">${fmt(xp)} / ${fmt(need)} XP</small></span>`}
    </span>
    <i class="plate-sep plate-sep-2" aria-hidden="true"></i>
    <ul class="plate-medals">${slots}</ul>
    <span class="plate-lvl">Niv. <b class="num">${level}</b></span>
    ${o.fx === false ? '' : fxHtml(look.fx, 'plate-fx', H, F.pad)}${sparks}
  </div>`;
}

/** Vignette d'une pièce : cadres, décors et effets sur une petite bannière, le reste sur l'écu. */
export function partPreview(kind, id, look, p = { name: '', head: null, trophies: 0 }) {
  if (kind === 'frame' || kind === 'decor' || kind === 'fx')
    return plateHtml(p, { ...look, [kind]: id, medals: [] }, { mini: true, fx: kind === 'fx', cls: 'plate-mini sw-plate' });
  return partSwatch(kind, id, look);
}
