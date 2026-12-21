// Bannière de joueur : plaque horizontale (300 × 80 ; 300 × 68 au classement et en ligne) composée comme une carte :
//   médaillon de prestige à gauche (le niveau en chiffre, l'habit du rang : js/ui/prestige.js) · buste du capybara ·
//   nom, trophées et expérience · deux médailles épinglées · le meuble en haut du cadre, sur le support du cadre.
// Le cadre est un SVG (boîte 300 × 80, tassée à 68 au besoin) : dix matières, chacune avec ses ornements (rivets,
// coins, rubans, runes, braises). Les effets animés (js/ui/fx.js, injectFx) se posent en dernier, en calques.
// Tout est dimensionné en cqw : la même plaque sert en grand (profil) et en vignette (éditeur, révélation).
// Report de docs/profil/labo-banniere.js (bannerHtml, cadres retouchés, SUPPORT, raysSvg, roomFor), construit
// directement (sans post-traitement), classes du labo renommées dans l'espace du jeu (plate-*, prs-*).
import { TINCTURES, furLayer, medalSvg, medalSlotSvg, meubleInner, partSwatch, sharedSvg } from './arms.js';
import { RICH, SKY_LV, nightSky, richField, richLayers } from './fields.js';
import { medallionSvg } from './prestige.js';
import { headHtml } from '../heads.js';
import { injectFx } from './fx.js';
import { levelOf, MEDALS_MAX, PARTS, prestigeOf } from '../unlocks.js';
import { icon } from './icons.js';

const INK = '#3b1a12';
const LIGHT = new Set(['or', 'argent', 'hermine']);
/** Fonds chargés : un voile sombre derrière le texte. */
const BUSY = new Set(['gemmes', 'vitrail', 'marbre']);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
const f1 = (n) => Math.round(n * 10) / 10;
/** Boîte du cadre : toujours 300 × 80 ; à 68, le cadre est dessiné à 80 puis tassé (preserveAspectRatio none). */
const H = 80;
/** Pièces dessinées pour le bas d'une boîte de 100 : remontées au bas de la boîte. */
const bot = (g) => `<g transform="translate(0 ${H - 100})">${g}</g>`;
const mid = (g) => `<g transform="translate(0 ${H / 2 - 50})">${g}</g>`;

/* ------------------------------------------------------------------ */
/* Matières (dégradés partagés, posés une fois dans la page)           */
/* ------------------------------------------------------------------ */

const MATS = {
  rust: ['#b8693e', '#94502c', '#6e361b', '#a15a33', '#5a2b14'],
  gold: ['#fff3c0', '#e8b94a', '#b98222', '#f3d27a', '#8f6012'],
  // or mat du cadre Or : plus pâle et plus jaune que l'or riche de Royal
  ormat: ['#fffbe2', '#f3e19a', '#d2b25a', '#f1e2a8', '#9a7f34'],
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
const DEFS = `<svg class="plate-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  ${Object.entries(MATS).map(([k, c]) => grad(k, c)).join('')}
  <linearGradient id="pl-shine-band" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="50" y2="30">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="pl-gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".5" stop-color="#c0392b"/><stop offset="1" stop-color="#5e100c"/></radialGradient>
  <radialGradient id="pl-vgem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f2dcff"/><stop offset=".5" stop-color="#9b5ee0"/><stop offset="1" stop-color="#3a1666"/></radialGradient>
  <linearGradient id="pl-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8401c"/><stop offset=".5" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ffe9a0"/></linearGradient>
  <linearGradient id="pl-ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8432a"/><stop offset="1" stop-color="#7e2313"/></linearGradient>
</defs></svg>`;
/** Pose les matières une fois dans la page, au premier rendu (rien au chargement du module : importable sous node). */
function ensureDefs() {
  if (typeof document === 'undefined' || !document.body || document.querySelector('.plate-defs')) return;
  document.body.insertAdjacentHTML('beforeend', DEFS);
}
/**
 * Sans effet, gardée pour ses appelants (js/ui/profile.js, ranking.js, reveal.js). Le reflet des cadres est un calque
 * CSS (.plate-shine) qui se fige avec le reste de la bannière (.is-still, html.bfx-hidden : js/ui/fx.js) ; plus aucun
 * reflet SMIL ne reste à mettre en pause (le seul servait au décor « cité », retiré).
 */
export function liveShine() {}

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
/** Coin orné (coin haut-gauche) : feuille d'acanthe sur la diagonale, deux rinceaux le long des bords, une gemme (gemAt : [centre, reflet]). */
function cornerOrn(w, g = 'pl-gem', big = 1, mat = 'gold', gemAt = null) {
  const s = big;
  const arm = `M${f1(w + 1)} ${f1(w + 2.5)}C${f1(w + 6 * s)} ${f1(w - 0.5)} ${f1(w + 13 * s)} ${f1(w - 0.8)} ${f1(w + 18 * s)} ${f1(w + 1.6 * s)}C${f1(w + 21 * s)} ${f1(w + 3.6 * s)} ${f1(w + 19 * s)} ${f1(w + 7 * s)} ${f1(w + 16 * s)} ${f1(w + 6 * s)}C${f1(w + 14 * s)} ${f1(w + 5.2 * s)} ${f1(w + 15 * s)} ${f1(w + 3 * s)} ${f1(w + 16.6 * s)} ${f1(w + 3.6 * s)}`;
  const leaf = `M${f1(w * 0.5)} ${f1(w * 0.5)}C${f1(w + 4 * s)} ${f1(w - 1 * s)} ${f1(w + 7 * s)} ${f1(w + 3 * s)} ${f1(w + 8 * s)} ${f1(w + 8 * s)}C${f1(w + 3 * s)} ${f1(w + 7 * s)} ${f1(w - 1 * s)} ${f1(w + 4 * s)} ${f1(w * 0.5)} ${f1(w * 0.5)}Z`;
  return `${wire(arm, 1.7, mat)}<g transform="matrix(0 1 1 0 0 0)">${wire(arm, 1.7, mat)}</g>
    <path d="${leaf}" fill="url(#pl-${mat})" ${st}/><path d="M${f1(w * 0.5 + 1)} ${f1(w * 0.5 + 1)}L${f1(w + 6 * s)} ${f1(w + 6 * s)}" stroke="#7a5010" stroke-width=".5"/>
    ${gem(gemAt?.[0] ?? f1(w * 0.55 + 1.2), gemAt?.[0] ?? f1(w * 0.55 + 1.2), f1(2.2 * s), g)}<circle cx="${gemAt?.[1] ?? f1(w * 0.55 + 0.5)}" cy="${gemAt?.[1] ?? f1(w * 0.55 + 0.5)}" r="${f1(0.7 * s)}" fill="#fff" fill-opacity=".7"/>`;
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

/* ------------------------------------------------------------------ */
/* Cadres                                                              */
/* ------------------------------------------------------------------ */

/*
 * Givre : éclats d'angle et pics des bords dessinés SOUS la bande du cadre (la bande cache leurs racines et fait un
 * raccord net). Coin : une seule couronne d'éclats, symétrique sur la diagonale, arêtes claires ; pics en miroir
 * exact (40 et 75 / 221 et 256), même hauteur en haut et en bas.
 */
const ICE_TIPS = [[6.5, -8.5], [-1.8, -8.2], [-6.6, -6.6], [-8.2, -1.8], [-8.5, 6.5]];
const ICE_PTS = [[10, 2], [6.5, -8.5], [4.4, -1], [-1.8, -8.2], [0.6, -0.8], [-6.6, -6.6], [-0.8, 0.6], [-8.2, -1.8], [-1, 4.4], [-8.5, 6.5], [2, 10]];
function iceCorner() {
  const d = `M${ICE_PTS.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
  const ridges = ICE_TIPS.map(([x, y]) => {
    const k = ICE_PTS.findIndex(([a, b]) => a === x && b === y);
    const [p, q] = [ICE_PTS[k - 1], ICE_PTS[k + 1]];
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return `M${f1(m[0])} ${f1(m[1])}L${f1(m[0] + (x - m[0]) * 0.82)} ${f1(m[1] + (y - m[1]) * 0.82)}`;
  }).join('');
  return `<path d="${d}" fill="url(#pl-ice)" ${st}/><path d="${ridges}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".45" stroke-linecap="round"/>`;
}
const ICE_EDGE = [40, 75, 221, 256];
function iceSpike(x, top) {
  const sg = top ? 1 : -1;
  const y0 = top ? 0 : H;
  return `<path d="M${x} ${f1(y0 + sg * 1.5)}L${x + 2} ${f1(y0 - sg * 5.5)}L${x + 4} ${f1(y0 + sg * 1.5)}Z" fill="url(#pl-ice)" ${st}/><path d="M${x + 2} ${f1(y0 + sg * 1)}L${x + 2} ${f1(y0 - sg * 4.4)}" stroke="#fff" stroke-opacity=".7" stroke-width=".4" stroke-linecap="round"/>`;
}
/** Braises du cadre Braise : leur propre calque (over), qui pulse en entier ; la lueur est un trait large et translucide (aucun filtre). */
const EMBERS_TOP = 'M14 2.4L22 1.4L30 3.4L41 1.8L52 3L60 2M96 2.6L108 1.6L117 3.2L130 2M170 2.2L181 3.4L193 1.6L205 3M240 2L251 3.4L262 1.8L276 3M2.4 18L1.4 30L3.2 42L1.8 56M297.6 22L298.6 36L297 50L298.4 62';
const EMBERS_BOT = 'M20 97.6L31 98.6L44 96.8L55 98.2M110 97.4L122 98.8L134 97L148 98.4M190 98L202 96.6L214 98.4L228 97.2M262 97.6L274 98.8L286 97.2';
const embers = () => {
  const draw = (d) => `<path d="${d}" stroke="#ff6a00" stroke-opacity=".35" stroke-width="2.2"/><path d="${d}" stroke="#ff8a2a" stroke-width=".8"/>`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${draw(EMBERS_TOP)}${bot(draw(EMBERS_BOT))}</g>`;
};

/**
 * Cadres : w (épaisseur, unités de la boîte) et le dessin, sans emblème au milieu du haut (le meuble y est posé,
 * sur SUPPORT). Les ornements qui débordent (rubans, pics, cimier) sortent de la boîte : le SVG est en overflow visible.
 * over : ce qui pulse (runes, braises), dessiné dans un calque à part posé sur le cadre et animé en entier.
 * fx 'sparks' : étincelles (givre, royal).
 */
const FRAMES = {
  parchemin: {
    w: 1.8,
    svg: () => `${band('rust', 1.8)}
      <path d="${oct(4.2)}" fill="none" stroke="#94502c" stroke-width=".6"/>
      ${corners(`<path d="M7.5 4.2L10.5 7.2L7.5 10.2L4.5 7.2Z" fill="#94502c"/>`)}
      ${bot(`<path d="M146 100H154" stroke="#f6ecdc" stroke-width="2.6"/><path d="M150 96.6L153 100L150 103.4L147 100Z" fill="#94502c"/>`)}`,
  },
  chene: {
    w: 4.6,
    svg: () => `${band('wood', 4.6)}
      <path d="${oct(1.7)}" fill="none" stroke="#2a1508" stroke-opacity=".35" stroke-width=".35" stroke-dasharray="14 3 6 4"/>
      <path d="${oct(3)}" fill="none" stroke="#2a1508" stroke-opacity=".3" stroke-width=".35" stroke-dasharray="9 5 18 3"/>
      ${corners(`<path d="M0 7L7 0H24V5.6H9.3L5.6 9.3V24H0Z" fill="url(#pl-iron)" ${st}/>${rivet(16, 2.8, 1.1)}${rivet(2.8, 16, 1.1)}`)}`,
  },
  cuir: {
    w: 4.6,
    svg: () => `${band('leather', 4.6)}
      <path d="${oct(2.3)}" fill="none" stroke="#f1d9b0" stroke-opacity=".85" stroke-width=".5" stroke-dasharray="2.2 1.6"/>
      ${corners(`<path d="M0 7L7 0H17L0 17Z" fill="url(#pl-gold)" ${st}/>${rivet(6.5, 6.5, 1.3)}`)}
      ${[60, 105, 195, 240].map((x) => rivet(x, 2.3, 1.05) + rivet(x, H - 2.3, 1.05)).join('')}`,
  },
  fer: {
    w: 4.4,
    svg: () => `${band('iron', 4.4)}${rivets(4.4)}
      <path d="M131 1Q141 1 145 -5L150 -13L155 -5Q159 1 169 1V4.4H131Z" fill="url(#pl-iron)" ${st}/>
      ${mid(`<path d="M-6 50L0 42L6 50L0 58Z" fill="url(#pl-iron)" ${st}/>${gem(0, 50, 1.8)}
      <path d="M294 50L300 42L306 50L300 58Z" fill="url(#pl-iron)" ${st}/>${gem(300, 50, 1.8)}`)}`,
  },
  bronze: {
    w: 4.6,
    svg: () => `${band('bronze', 4.6)}
      <path d="${oct(6.2)}" fill="none" stroke="#d08a4a" stroke-width=".6"/>
      ${corners(`<g transform="translate(5.5 5.5)">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="0" cy="-3.2" rx="1.6" ry="2.8" transform="rotate(${k * 45})" fill="url(#pl-bronze)" ${st}/>`).join('')}<circle r="2" fill="url(#pl-gold)" ${st}/></g>`)}`,
  },
  givre: {
    w: 4.2,
    fx: 'sparks',
    svg: () => `<g>${corners(iceCorner())}${ICE_EDGE.map((x) => iceSpike(x, true) + iceSpike(x, false)).join('')}</g>${band('ice', 4.2)}
      ${corners(cornerOrn(4.2, 'pl-vgem', 0.9, 'ice', [5.2, 4.5]))}`,
  },
  or: {
    // éloigné de Royal : or mat, filet d'azur, ni rubans, ni lauriers, ni volutes de cimier, ni perles
    w: 5,
    svg: () => `${band('ormat', 5)}${vines(5)}
      <path d="${oct(6.4)}" fill="none" stroke="#2e5c8e" stroke-width=".9"/>
      ${corners(cornerOrn(5, 'pl-gem', 1, 'ormat'))}
      ${bot(`${wire('M136 99C140 104 145 104 147 100M164 99C160 104 155 104 153 100', 1.2, 'ormat')}<path d="M150 93.5L156.5 100L150 106.5L143.5 100Z" fill="url(#pl-ormat)" ${st}/>${gem(150, 100, 2.4)}`)}`,
  },
  braise: {
    w: 4.8,
    over: embers,
    svg: () => `${band('ember', 4.8)}
      ${corners(`<path d="M2 2L-8 -8L-1 4ZM2 2L-8 -8L4 -1Z" fill="url(#pl-ember)" ${st}/>${cornerOrn(4.8, 'pl-fire', 1, 'ember')}`)}`,
  },
  runique: {
    w: 6.4,
    over: () => runeRow(6.4),
    svg: () => `${band('stone', 6.4)}
      <path d="${oct(3.2)}" fill="none" stroke="#0c0814" stroke-opacity=".55" stroke-width="4.4"/>
      ${corners(cornerOrn(6.4, 'pl-vgem', 1, 'stone'))}`,
  },
  royal: {
    w: 6,
    fx: 'sparks',
    svg: () => `${ribbons()}${band('gold', 6)}${vines(6, [118, 182])}
      <path d="${oct(7.2)}" fill="none" stroke="#7e2313" stroke-width="1.5"/><path d="${oct(8.3)}" fill="none" stroke="url(#pl-gold)" stroke-width=".7"/>${beads(9.4, null, 0.5, 3)}
      ${corners(cornerOrn(6, 'pl-gem', 1.25))}
      ${[60, 96, 204, 240].map((x) => `${gem(x, 3, 1.4)}${gem(x, H - 3, 1.4)}`).join('')}
      ${laurelBranch(136, 104, 3)}${laurelBranch(164, 196, 3)}${crestScrolls(2, 13)}
      <path d="M139 -4H161V4C161 11 156 15 150 17C144 15 139 11 139 4Z" fill="url(#pl-gold)" ${st}/>
      <path d="M142 -1.4H158V4C158 9.6 154 12.6 150 14.2C146 12.6 142 9.6 142 4Z" fill="#7e2313"/><path d="M143.4 0H156.6" stroke="#fff" stroke-opacity=".25" stroke-width=".8"/>
      <path d="M140 -5L138 -17L144.5 -11L150 -20L155.5 -11L162 -17L160 -5Z" fill="url(#pl-gold)" ${st}/><path d="M139.6 -5H160.4V-2.4H139.6Z" fill="url(#pl-gold)" ${st}/>
      ${gem(150, -8.6, 1.7)}${gem(143.4, -8.4, 1.15, 'pl-vgem')}${gem(156.6, -8.4, 1.15, 'pl-vgem')}
      <circle cx="138" cy="-17.6" r="1.4" fill="#fbf4e4" ${st}/><circle cx="150" cy="-20.8" r="1.6" fill="#fbf4e4" ${st}/><circle cx="162" cy="-17.6" r="1.4" fill="#fbf4e4" ${st}/>
      ${bot(`${wire('M134 99.5C139 105.5 145 105 147.5 100.5M166 99.5C161 105.5 155 105 152.5 100.5', 1.3)}<path d="M150 92.5L157.5 100L150 107.5L142.5 100Z" fill="url(#pl-gold)" ${st}/>${gem(150, 100, 2.8)}<circle cx="149" cy="99" r=".8" fill="#fff" fill-opacity=".7"/>`)}`,
  },
};
const FRAME_ALIAS = { bois: 'chene' };
const frameOf = (id) => (Object.hasOwn(FRAMES, id) ? id : FRAME_ALIAS[id] ?? 'parchemin');

/* ------------------------------------------------------------------ */
/* Meuble et son support, en haut au milieu du cadre                   */
/* ------------------------------------------------------------------ */

const riv = (x, y) => `<circle cx="${x}" cy="${y}" r=".9" fill="${INK}" fill-opacity=".55"/><circle cx="${f1(x - 0.3)}" cy="${f1(y - 0.3)}" r=".4" fill="#fff" fill-opacity=".6"/>`;
/**
 * Support du meuble par cadre (boîte 300 × 80) : [dessin, y du meuble, taille du meuble].
 * Fer et Royal gardent leur propre support (cimier de fer, écusson d'or émaillé de gueules).
 */
const SUPPORT = {
  parchemin: [`<circle cx="150" cy="1" r="8.6" fill="#f6ecdc" stroke="#94502c" stroke-width="1.3"/><circle cx="150" cy="1" r="7" fill="none" stroke="#94502c" stroke-opacity=".45" stroke-width=".5"/>`, 1, 11],
  chene: [`<path d="M141 -5.4H159L161.4 -3V6.4L159 8.8H141L138.6 6.4V-3Z" fill="url(#pl-iron)" ${st}/>${riv(140.9, -2.9)}${riv(159.1, -2.9)}${riv(140.9, 6.3)}${riv(159.1, 6.3)}`, 1.7, 10.5],
  cuir: [`<circle cx="150" cy="1" r="8.6" fill="url(#pl-gold)" ${st}/><circle cx="150" cy="1" r="6.9" fill="#4e160c"/>`, 1, 10.5],
  fer: ['', -2.4, 9.5],
  bronze: [`<circle cx="150" cy="0" r="9.2" fill="url(#pl-bronze)" ${st}/><circle cx="150" cy="0" r="7.2" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>`, 0, 11],
  givre: [`${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M150 -10.6L151.6 -8.2H148.4Z" transform="rotate(${a} 150 -1)" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".5"/>`).join('')}<circle cx="150" cy="-1" r="8.4" fill="url(#pl-ice)" ${st}/><circle cx="150" cy="-1" r="6.8" fill="none" stroke="#5d8fb8" stroke-width=".6"/>`, -1, 10.5],
  or: [`<circle cx="150" cy="0" r="9.4" fill="url(#pl-ormat)" ${st}/><circle cx="150" cy="0" r="7.4" fill="#2e5c8e"/><circle cx="150" cy="0" r="7.4" fill="none" stroke="#fffbe2" stroke-opacity=".55" stroke-width=".5"/>`, 0, 10.5],
  braise: [`<path d="M140.6 -6.4H159.4V1.6C159.4 7.2 155.2 9.8 150 11.6C144.8 9.8 140.6 7.2 140.6 1.6Z" fill="url(#pl-ember)" ${st}/><path d="M142.4 -4.6H157.6V1.6C157.6 6 154 8.2 150 9.7C146 8.2 142.4 6 142.4 1.6Z" fill="none" stroke="#ff8a2a" stroke-opacity=".75" stroke-width=".7"/>`, 1.2, 10.5],
  runique: [`<path d="M150 -12.4L162 0L150 12.4L138 0Z" fill="url(#pl-stone)" ${st}/><path d="M150 -10.2L159.8 0L150 10.2L140.2 0Z" fill="none" stroke="#b98aff" stroke-opacity=".8" stroke-width=".7"/>`, 0, 10.5],
  royal: ['', 5.4, 10.5],
};
/** Le meuble (boîte de 100) centré en (x, y), de taille s, dessiné une fois par page (sharedSvg). */
function meubleAt(charge, ct, x, y, s) {
  const raw = meubleInner(charge, ct);
  if (!raw) return '';
  return `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${f1(s / 100)})">${sharedSvg(`meuble:${charge}:${ct}`, () => raw)}</g>`;
}

/* ------------------------------------------------------------------ */
/* Fond Rayonnant                                                      */
/* ------------------------------------------------------------------ */

/**
 * Rayons du fond Rayonnant : 24 rayons de 6° tous les 15° (comme le dégradé .f-rayons), dans leur propre calque
 * carré centré au point des rayons (26cqw, mi-hauteur) ; c'est le calque entier qui tourne (css/plate.css,
 * .plate-rays), découpé par le champ (.plate-in, overflow caché).
 */
const RAYS = (() => {
  const R = 100;
  const d = Array.from({ length: 24 }, (_, k) => {
    const a0 = (k * 15 * Math.PI) / 180;
    const a1 = ((k * 15 + 6) * Math.PI) / 180;
    return `M0 0L${f1(R * Math.cos(a0))} ${f1(R * Math.sin(a0))}L${f1(R * Math.cos(a1))} ${f1(R * Math.sin(a1))}Z`;
  }).join('');
  return `<svg class="plate-rays" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false"><path d="${d}" style="fill:var(--mix)"/></svg>`;
})();

/* ------------------------------------------------------------------ */
/* Place réservée autour de la bannière                                */
/* ------------------------------------------------------------------ */

/**
 * Place à réserver autour d'une bannière (unités de la boîte, 300 de large), mesurée dans Chromium sur chaque cadre
 * (scratchpad perf/ovf2.cjs) : la tête et le haut du cadre dépassent en haut, les pointes et braises en bas. Posée en
 * marges (css/plate.css : .plate), elle empêche la bannière suivante de recouvrir celle-ci.
 */
const ROOM_TOP = { parchemin: 13, chene: 16, cuir: 16, fer: 16, bronze: 16, givre: 15.5, or: 16.5, braise: 16, runique: 17.5, royal: 23 };
const ROOM_BOT = { parchemin: 7.5, chene: 5, cuir: 5, fer: 5, bronze: 5, givre: 9.5, or: 7, braise: 10.5, runique: 3, royal: 8 };
/** Haut de chaque cadre au-dessus du bord (support du meuble compris), en unités de la boîte de 80. */
const FRAME_TOP = { parchemin: 7.6, chene: 5.4, cuir: 7.6, fer: 13, bronze: 9.2, givre: 11.6, or: 9.4, braise: 6.4, runique: 12.4, royal: 21 };
/** Bannière basse (h < 80) : place recalculée au plus juste (tête ou haut du cadre ; bas du cadre). */
function room(frame, h) {
  if (h === 80) return [ROOM_TOP[frame], ROOM_BOT[frame]];
  const k = h / 80;
  return [f1(Math.max(90 * k + FRAMES[frame].w - h, FRAME_TOP[frame] * k) + 1), f1(ROOM_BOT[frame] * k)];
}

/* ------------------------------------------------------------------ */
/* Bannière                                                            */
/* ------------------------------------------------------------------ */

const FIELD_IDS = new Set(PARTS.field.map((f) => f.id));
const SPARKS = `<span class="plate-sparks" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;

/** Fond de la bannière (contenu de .plate-in, sans la lumière) : fourrure, rayons, fond riche ou ciel de nuit. */
function fieldHtml(look, field, base, alt, h, mini) {
  let out = furLayer({ ...look, field }, h, FRAMES[frameOf(look.frame)].w);
  if (field === 'rayons') out += RAYS;
  if (Object.hasOwn(SKY_LV, field)) {
    if (mini) out += `<svg class="plate-rich plate-sky plate-sky-${SKY_LV[field]}" viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice">${sharedSvg(`sky:${field}:${base}:${alt}:${h}`, () => nightSky(SKY_LV[field], base, alt, 300, h, { mini: true }).base)}</svg>`;
    else {
      const sky = nightSky(SKY_LV[field], base, alt, 300, h);
      out += `<svg class="plate-rich plate-sky plate-sky-${SKY_LV[field]}" viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice">${sky.base}</svg><svg class="plate-rich plate-sky-twl" viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice">${sky.tw}</svg>`;
    }
    return out;
  }
  if (RICH.has(field)) {
    out += `<svg class="plate-rich" viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice">${mini ? sharedSvg(`rich:${field}:${base}:${alt}:${h}`, () => richField(field, base, alt, 300, h, 'mini')) : richField(field, base, alt, 300, h, true)}</svg>`;
    if (!mini)
      out += richLayers(field, 300, h)
        .map((l) => (l.html ? l.html : `<svg class="plate-rich rf-layer ${l.cls}" viewBox="${l.box ?? `0 0 300 ${h}`}" preserveAspectRatio="xMidYMid ${l.box ? 'meet' : 'slice'}"${l.style ? ` style="${l.style}"` : ''}>${l.svg}</svg>`))
        .join('');
  }
  return out;
}

/**
 * @param p   { name, head, trophies, games, wins, unlocks? } (niveau = levelOf(p) sauf o.level)
 * @param look look v2 (js/unlocks.js : lookOf / fixLook) ; un id inconnu revient au défaut
 * @param o   { h: 80 | 68, cls, edit (tête et nom cliquables), mini (vignette fixe), fx (false : sans effet),
 *            level (niveau déjà calculé), rankN (numéro de classement, pastille sur le bord gauche),
 *            lazyFx (effet posé à l'approche de l'écran par mountBanners ; défaut : oui avec rankN) }
 * @returns <div class="plate fr-<frame> …" data-fx="<id>" style="--lbh:<h>;…">…</div> ; avec lazyFx, l'effet est posé
 *          par mountBanners (js/ui/fx.js), qui doit donc couvrir la liste
 */
export function plateHtml(p, look, o = {}) {
  ensureDefs();
  const h = Math.min(80, Math.max(60, Math.round(+o.h || 80)));
  const frame = frameOf(look.frame);
  const F = FRAMES[frame];
  const field = FIELD_IDS.has(look.field) ? look.field : 'plein';
  const base = TINCTURES[look.t1] ?? TINCTURES.gueules;
  const alt = TINCTURES[look.t2] ?? TINCTURES.or;
  const light = field === 'dore' || (LIGHT.has(look.t1) && !['etoiles', 'constellations', 'gemmes', 'vitrail'].includes(field));
  const lv = levelOf(p);
  const level = o.level ?? lv.level;
  const rank = prestigeOf(look, level);
  const medals = (look.medals ?? []).slice(0, MEDALS_MAX);
  const slots = Array.from({ length: MEDALS_MAX }, (_, i) => `<li style="--i:${i}">${medals[i] ? medalSvg(medals[i], 'plate-medal') : medalSlotSvg('plate-medal')}</li>`).join('');
  const name = `<b class="plate-name" style="--n:${Math.min(14, Math.max(6, [...String(p.name)].length))}">${esc(p.name)}</b>`;
  const head = headHtml(p.head, 'plate-face');
  const [ot, ob] = room(frame, h);
  const [sup, my, ms] = SUPPORT[frame];
  const k = h / 80;
  const xp = h === 80 && !o.mini;
  const over = F.over ? `<svg class="plate-over plate-over-${frame}" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${sharedSvg(`over:${frame}`, F.over)}</svg>` : '';
  const top = `<svg class="plate-lay plate-lay-top" viewBox="0 0 300 ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${sup ? `<g transform="scale(1 ${f1(k)})">${sharedSvg(`support:${frame}`, () => sup)}</g>` : ''}<g class="plate-meuble">${meubleAt(look.charge, look.ct, 150, my * k, ms)}</g></svg>`;
  const rkn = o.rankN ? `<span class="plate-rkn${o.rankN <= 3 ? ` plate-rkn-${o.rankN}` : ''}" aria-hidden="true">${esc(o.rankN)}</span>` : '';
  // effet : posé dans la chaîne ; pour les bannières en liste (lazyFx, par défaut celles du classement : rankN), posé
  // par le contrôleur de mouvement (js/ui/fx.js, mountBanners) quand la bannière approche de l'écran (data-fxh : sa
  // hauteur), pour ne pas construire d'un coup les effets de tout un classement. Jamais sous un conteneur mis à jour
  // sur place (js/ui/morph.js : #app, feuilles) : le modèle sans calques les retirerait.
  const fx = o.fx !== false && look.fx && look.fx !== 'aucun';
  const lazy = fx && !o.mini && (o.lazyFx ?? !!o.rankN);
  const html = `<div class="plate fr-${frame}${h < 80 ? ' plate-h68' : ''}${light ? ' is-light' : ''}${o.cls ? ` ${o.cls}` : ''}" data-fx="${esc(look.fx ?? 'aucun')}"${lazy ? ` data-fxh="${h}"` : ''} style="--lbh:${h};--a:${base};--b:${alt};--bw:${f1(F.w / 3)}cqw;--ot:${ot};--ob:${ob}" role="img" aria-label="Bannière de ${esc(p.name)}, niveau ${level}, ${esc(rank?.label ?? 'Sans rang')}">
    <span class="plate-in f-${field}${BUSY.has(field) ? ' is-busy' : ''}" aria-hidden="true">${fieldHtml(look, field, base, alt, h, !!o.mini)}<i class="plate-light"></i></span>
    <svg class="plate-frame" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${sharedSvg(`frame:${frame}`, F.svg)}</svg>
    ${SHINY.has(frame) && !o.mini ? shineHtml(F.w) : ''}${over}
    ${o.edit ? `<button class="plate-head" type="button" data-act="pro-head" aria-label="Changer de tête">${head}<i class="plate-pen">${icon('edit')}</i></button>` : `<span class="plate-head">${head}</span>`}
    <i class="plate-sep plate-sep-1" aria-hidden="true"></i>
    <span class="plate-main">
      ${o.edit ? `<button class="plate-rename" type="button" data-act="pro-rename" aria-label="Renommer">${name}${icon('edit', 'plate-pen-ico')}</button>` : name}
      <span class="plate-troph">${icon('trophy')}<b class="num" data-count="${p.trophies ?? 0}">${fmt(p.trophies ?? 0)}</b></span>
      ${xp ? `<span class="plate-xp"><span class="plate-bar"><i style="--at:${f1(lv.xp / lv.need)}"></i></span><small class="num">${fmt(lv.xp)} / ${fmt(lv.need)} XP</small></span>` : ''}
    </span>
    <i class="plate-sep plate-sep-2" aria-hidden="true"></i>
    <ul class="plate-medals">${slots}</ul>
    ${F.fx === 'sparks' && !o.mini ? SPARKS : ''}${medallionSvg(rank, level, { h })}${top}${rkn}
  </div>`;
  return fx && !lazy ? injectFx(html, look.fx, { h }) : html;
}

/** Vignette d'une pièce : cadres et effets sur une petite bannière figée, le reste en pastille (arms.js). */
export function partPreview(kind, id, look, p = { name: '', head: null, trophies: 0 }) {
  if (kind === 'frame' || kind === 'fx')
    return plateHtml(p, { ...look, [kind]: id, medals: [] }, { mini: true, fx: kind === 'fx', cls: 'plate-mini sw-plate' });
  return partSwatch(kind, id, look);
}

/** Vignette de cadre de l'éditeur : le cadre, son support et le meuble du joueur, sur sa couleur de fond. */
export function frameThumb(id, look) {
  ensureDefs();
  const frame = frameOf(id);
  const [sup, my, ms] = SUPPORT[frame];
  return `<svg class="plate-fthumb" viewBox="-6 -14 312 104" aria-hidden="true" focusable="false"><rect x="0" y="0" width="300" height="80" fill="${TINCTURES[look?.t1] ?? TINCTURES.gueules}"/>${sharedSvg(`frame:${frame}`, FRAMES[frame].svg)}${sup ? sharedSvg(`support:${frame}`, () => sup) : ''}${meubleAt(look?.charge, look?.ct, 150, my, ms)}</svg>`;
}
