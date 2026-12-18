// Bannière de joueur : plaque horizontale (rapport 3 : 1) composée comme une carte de joueur :
//   fanion des armoiries · buste du capybara (orné : couronne, lauriers, gloire, ailes) · nom, trophées, niveau et
//   expérience · médailles épinglées · ruban « Niv. » · décor estompé (château, moulin, lune, dragon).
// Le cadre est un SVG (boîte 300 × 100, même rapport que la plaque) : dix matières, chacune avec ses ornements
// (cimier, rivets, coins, rubans, runes, braises) ; l'effet animé (js/ui/fx.js) tourne autour du cadre.
// Tout est dimensionné en cqw : la même plaque sert en grand (profil) et en vignette (éditeur, révélation).
import { LYS } from './art.js';
import { TINCTURES, pennantSvg, medalSvg, medalSlotSvg, partSwatch } from './arms.js';
import { headHtml } from '../heads.js';
import { fxHtml } from './fx.js';
import { levelOf, MEDALS_MAX } from '../unlocks.js';
import { icon } from './icons.js';

const INK = '#3b1a12';
const LIGHT = new Set(['or', 'argent', 'hermine']);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
const f1 = (n) => Math.round(n * 10) / 10;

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
  <linearGradient id="pl-shine" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="50" y2="30">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    <animateTransform attributeName="gradientTransform" type="translate" values="-140 0;420 0;420 0" keyTimes="0;.42;1" dur="4.2s" repeatCount="indefinite"/></linearGradient>
  <radialGradient id="pl-gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9a86"/><stop offset=".5" stop-color="#c0392b"/><stop offset="1" stop-color="#5e100c"/></radialGradient>
  <radialGradient id="pl-vgem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f2dcff"/><stop offset=".5" stop-color="#9b5ee0"/><stop offset="1" stop-color="#3a1666"/></radialGradient>
  <linearGradient id="pl-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8401c"/><stop offset=".5" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ffe9a0"/></linearGradient>
  <linearGradient id="pl-ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8432a"/><stop offset="1" stop-color="#7e2313"/></linearGradient>
</defs></svg>`;
if (typeof document !== 'undefined' && !document.querySelector('.plate-defs')) document.body?.insertAdjacentHTML('beforeend', DEFS);

/* ------------------------------------------------------------------ */
/* Géométrie du cadre                                                  */
/* ------------------------------------------------------------------ */

/** Rectangle aux coins coupés, rentré de i (boîte 300 × 100). */
function oct(i, c = 7) {
  const k = Math.max(1, c - i * 0.4142);
  const a = f1(i);
  const p = [
    [a + k, a], [300 - a - k, a], [300 - a, a + k], [300 - a, 100 - a - k],
    [300 - a - k, 100 - a], [a + k, 100 - a], [a, 100 - a - k], [a, a + k],
  ];
  return `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
}
/** Bande du cadre en relief : matière, cernes d'encre, filet de lumière, ombre portée vers l'intérieur. */
function band(mat, w, { shine = false, c = 7 } = {}) {
  return `<path d="${oct(0, c)}${oct(w, c)}" fill-rule="evenodd" fill="url(#pl-${mat})"/>
    ${shine ? `<path d="${oct(0, c)}${oct(w, c)}" fill-rule="evenodd" fill="url(#pl-shine)" style="mix-blend-mode:overlay"/>` : ''}
    <path d="${oct(0.7, c)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".55"/>
    <path d="${oct(w - 0.6, c)}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".7"/>
    <path d="${oct(0, c)}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${oct(w, c)}" fill="none" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="${oct(w + 0.9, c)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>`;
}
/** Le même motif dans les quatre coins (dessiné pour le coin haut-gauche). */
const corners = (g) =>
  ['', 'translate(300 0) scale(-1 1)', 'translate(0 100) scale(1 -1)', 'translate(300 100) scale(-1 -1)'].map((t) => `<g transform="${t}">${g}</g>`).join('');
const lys = (x, y, s, fill, stroke = 'none', sw = 0) =>
  `<path d="${LYS}" transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${s / 100})" fill="${fill}" stroke="${stroke}" stroke-width="${sw ? f1(sw / (s / 100)) : 0}" paint-order="stroke"/>`;
const rivet = (x, y, r = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" fill-opacity=".55"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.45)}" fill="#fff" fill-opacity=".6"/>`;
const rivets = (w, n = 7) =>
  Array.from({ length: n }, (_, k) => {
    const x = f1(30 + (k * 240) / (n - 1));
    return rivet(x, f1(w / 2)) + rivet(x, f1(100 - w / 2));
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
const ribbons = `<path d="M3 24L-11 19L-6 32L-13 46L3 41Z" fill="url(#pl-ribbon)" ${st}/><path d="M3 24L-6 32L3 41" fill="none" stroke="#5a1a0e" stroke-width=".7"/>
  <g transform="translate(300 0) scale(-1 1)"><path d="M3 24L-11 19L-6 32L-13 46L3 41Z" fill="url(#pl-ribbon)" ${st}/><path d="M3 24L-6 32L3 41" fill="none" stroke="#5a1a0e" stroke-width=".7"/></g>`;
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

/**
 * Cadres : w (épaisseur, unités de la boîte), lvl (couleur du ruban de niveau), et le dessin.
 * Les ornements qui débordent (cimier, rubans, pics) sortent de la boîte : le SVG est en overflow visible.
 */
const FRAMES = {
  parchemin: {
    w: 1.8,
    lvl: 'red',
    svg: () => `${band('rust', 1.8)}
      <path d="${oct(4.2)}" fill="none" stroke="#94502c" stroke-width=".6"/>
      ${corners(`<path d="M7.5 4.2L10.5 7.2L7.5 10.2L4.5 7.2Z" fill="#94502c"/>`)}
      <path d="M140 0.9H160" stroke="#f6ecdc" stroke-width="2.6"/>${lys(150, 0.5, 13, '#94502c', '#f6ecdc', 1.6)}
      <path d="M146 100H154" stroke="#f6ecdc" stroke-width="2.6"/><path d="M150 96.6L153 100L150 103.4L147 100Z" fill="#94502c"/>`,
  },
  chene: {
    w: 4.6,
    lvl: 'red',
    svg: () => `${band('wood', 4.6)}
      <path d="${oct(1.7)}" fill="none" stroke="#2a1508" stroke-opacity=".35" stroke-width=".35" stroke-dasharray="14 3 6 4"/>
      <path d="${oct(3)}" fill="none" stroke="#2a1508" stroke-opacity=".3" stroke-width=".35" stroke-dasharray="9 5 18 3"/>
      ${corners(`<path d="M0 7L7 0H24V5.6H9.3L5.6 9.3V24H0Z" fill="url(#pl-iron)" ${st}/>${rivet(16, 2.8, 1.1)}${rivet(2.8, 16, 1.1)}`)}
      <path d="M140 -1.5H160V6H140Z" fill="url(#pl-iron)" ${st}/>${rivet(144, 2.3, 1)}${rivet(156, 2.3, 1)}${lys(150, 2.3, 8, INK)}`,
  },
  cuir: {
    w: 4.6,
    lvl: 'red',
    svg: () => `${band('leather', 4.6)}
      <path d="${oct(2.3)}" fill="none" stroke="#f1d9b0" stroke-opacity=".85" stroke-width=".5" stroke-dasharray="2.2 1.6"/>
      ${corners(`<path d="M0 7L7 0H17L0 17Z" fill="url(#pl-gold)" ${st}/>${rivet(6.5, 6.5, 1.3)}`)}
      ${[60, 105, 195, 240].map((x) => rivet(x, 2.3, 1.05) + rivet(x, 97.7, 1.05)).join('')}
      <circle cx="150" cy="1" r="6" fill="url(#pl-gold)" ${st}/>${lys(150, 1, 8, '#7e2313')}`,
  },
  fer: {
    w: 4.4,
    lvl: 'gold',
    svg: () => `${band('iron', 4.4, { shine: true })}${rivets(4.4)}
      <path d="M131 1Q141 1 145 -5L150 -13L155 -5Q159 1 169 1V4.4H131Z" fill="url(#pl-iron)" ${st}/>
      <path d="M140 3.4Q145 2 147.4 -3L150 -8L152.6 -3Q155 2 160 3.4" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>${lys(150, -1.4, 8.5, INK)}
      <path d="M-6 50L0 42L6 50L0 58Z" fill="url(#pl-iron)" ${st}/>${gem(0, 50, 1.8)}
      <path d="M294 50L300 42L306 50L300 58Z" fill="url(#pl-iron)" ${st}/>${gem(300, 50, 1.8)}`,
  },
  bronze: {
    w: 4.6,
    lvl: 'gold',
    svg: () => `${band('bronze', 4.6, { shine: true })}
      <path d="${oct(6.2)}" fill="none" stroke="#d08a4a" stroke-width=".6"/>
      ${corners(`<g transform="translate(5.5 5.5)">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="0" cy="-3.2" rx="1.6" ry="2.8" transform="rotate(${k * 45})" fill="url(#pl-bronze)" ${st}/>`).join('')}<circle r="2" fill="url(#pl-gold)" ${st}/></g>`)}
      <circle cx="150" cy="0" r="7.5" fill="url(#pl-bronze)" ${st}/><circle cx="150" cy="0" r="5.4" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>${lys(150, 0, 8, INK)}`,
  },
  givre: {
    w: 4.2,
    lvl: 'ice',
    fx: 'sparks',
    svg: () => `${band('ice', 4.2, { shine: true })}
      ${corners(`<path d="M2 2L-7 -5L-2 1L-9 4L1 4Z M5 0L3 -9L7 -1Z M0 5L-9 3L-1 7Z" fill="url(#pl-ice)" ${st}/>`)}
      ${[40, 75, 225, 260].map((x) => `<path d="M${x} 0L${x + 2} -5L${x + 4} 0Z" fill="url(#pl-ice)" ${st}/><path d="M${x} 100L${x + 2} 106L${x + 4} 100Z" fill="url(#pl-ice)" ${st}/>`).join('')}
      <g transform="translate(150 -1)" stroke="#5d8fb8" stroke-width="1.3" stroke-linecap="round"><circle r="7" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".9"/>${[0, 60, 120].map((a) => `<path d="M0 -5V5M-2 -3.6L0 -2L2 -3.6M-2 3.6L0 2L2 3.6" transform="rotate(${a})" fill="none"/>`).join('')}</g>`,
  },
  or: {
    w: 5,
    lvl: 'gold',
    svg: () => `${ribbons}${band('gold', 5, { shine: true })}
      <path d="${oct(6.6)}" fill="none" stroke="url(#pl-gold)" stroke-width="1"/><path d="${oct(7.2)}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".5"/>
      ${corners(`<path d="M9 13Q8 6 15 7Q19 8 18 11Q16 13 14 11" fill="none" stroke="url(#pl-gold)" stroke-width="1.2"/><path d="M9 13Q8 6 15 7Q19 8 18 11Q16 13 14 11" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".35"/>`)}
      ${laurelBranch(140, 116, 2)}${laurelBranch(160, 184, 2)}
      <path d="M140 -9H160V2C160 9 155 12.5 150 14.5C145 12.5 140 9 140 2Z" fill="url(#pl-gold)" ${st}/>
      <path d="M142.6 -6.4H157.4V2C157.4 7.4 153.6 10 150 11.6C146.4 10 142.6 7.4 142.6 2Z" fill="#7e2313"/>${lys(150, 1.6, 10.5, '#f4d57a')}
      <path d="M150 94L156 100L150 106L144 100Z" fill="url(#pl-gold)" ${st}/>${gem(150, 100, 2.2)}`,
  },
  braise: {
    w: 4.8,
    lvl: 'red',
    svg: () => `${band('ember', 4.8)}
      <g class="pl-ember" fill="none" stroke="#ff8a2a" stroke-width=".8" stroke-linecap="round">
        <path d="M14 2.4L22 1.4L30 3.4L41 1.8L52 3L60 2M96 2.6L108 1.6L117 3.2L130 2M170 2.2L181 3.4L193 1.6L205 3M240 2L251 3.4L262 1.8L276 3M20 97.6L31 98.6L44 96.8L55 98.2M110 97.4L122 98.8L134 97L148 98.4M190 98L202 96.6L214 98.4L228 97.2M262 97.6L274 98.8L286 97.2M2.4 22L1.4 34L3.2 46L1.8 60M297.6 30L298.6 44L297 58L298.4 72"/></g>
      ${corners(`<path d="M2 2L-8 -8L-1 4ZM2 2L-8 -8L4 -1Z" fill="url(#pl-ember)" ${st}/>`)}
      <path d="M141 -1H159L156 5H144Z" fill="url(#pl-ember)" ${st}/>
      <path class="pl-flame" d="M150 -14C152 -9 156 -7 156 -3C156 0 153 -1 150 -1C147 -1 144 0 144 -3C144 -7 148 -8 150 -14Z" fill="url(#pl-fire)" ${st}/>`,
  },
  runique: {
    w: 5,
    lvl: 'violet',
    svg: () => `${band('stone', 5)}
      <g class="pl-rune" fill="#dcc0ff" font-family="serif" font-size="3.6" text-anchor="middle">
        ${Array.from({ length: 22 }, (_, k) => `<text x="${f1(20 + k * 12.4)}" y="3.8">${RUNES[k % RUNES.length]}</text><text x="${f1(20 + k * 12.4)}" y="98.6">${RUNES[(k + 7) % RUNES.length]}</text>`).join('')}</g>
      ${corners(`<path d="M2 2L9 2L2 9Z" fill="url(#pl-vgem)" ${st}/>`)}
      <path d="M150 -10L157 0L150 10L143 0Z" fill="url(#pl-vgem)" ${st}/><path d="M150 -10L150 10M143 0H157" stroke="#fff" stroke-opacity=".35" stroke-width=".5"/>`,
  },
  royal: {
    w: 6,
    lvl: 'gold',
    fx: 'sparks',
    svg: () => `${ribbons}${band('gold', 6, { shine: true })}
      <path d="${oct(7.4)}" fill="none" stroke="#7e2313" stroke-width="1.6"/><path d="${oct(8.6)}" fill="none" stroke="url(#pl-gold)" stroke-width=".8"/>
      ${corners(`${gem(7, 7, 2.6)}<path d="M12 4Q20 3 24 8" fill="none" stroke="#7a5010" stroke-width=".6"/>`)}
      ${laurelBranch(138, 108, 3)}${laurelBranch(162, 192, 3)}
      <path d="M139 -4H161V4C161 11 156 15 150 17C144 15 139 11 139 4Z" fill="url(#pl-gold)" ${st}/>
      <path d="M142 -1.4H158V4C158 9.6 154 12.6 150 14.2C146 12.6 142 9.6 142 4Z" fill="#7e2313"/>${lys(150, 5, 10.5, '#f4d57a')}
      <path d="M140 -5L138 -17L144.5 -11L150 -20L155.5 -11L162 -17L160 -5Z" fill="url(#pl-gold)" ${st}/>${gem(150, -9, 1.6)}${gem(143, -8.5, 1.1)}${gem(157, -8.5, 1.1)}
      <path d="M150 93L157 100L150 107L143 100Z" fill="url(#pl-gold)" ${st}/>${gem(150, 100, 2.6)}`,
  },
};
const FRAME_ALIAS = { bois: 'chene' };

/* ------------------------------------------------------------------ */
/* Décors (boîte 160 × 80, silhouettes)                                */
/* ------------------------------------------------------------------ */

const crenels = (x, y, w, n) => Array.from({ length: n }, (_, k) => `M${x + (k * w) / n} ${y}h${w / n / 2}v-4h-${w / n / 2}Z`).join('');
const tower = (x, y, w, h) => `M${x} ${y + h}V${y}H${x + w}V${y + h}Z${crenels(x, y, w, 3)}`;
const flag = (x, y) => `M${x} ${y}v-14h1.6v14ZM${x + 1.6} ${y - 14}l9 3-9 3Z`;
const CASTLE = `${tower(62, 34, 18, 34)}${tower(80, 24, 22, 44)}${tower(102, 36, 16, 32)}${tower(52, 46, 10, 22)}${tower(118, 44, 10, 24)}${flag(90, 24)}${flag(68, 34)}${flag(108, 36)}M84 68v-10a7 7 0 0 1 14 0v10Z`;
const HILLS = 'M0 80Q30 60 64 68T128 62Q146 58 160 64V80Z';
const DECORS = {
  chateau: `<path d="${HILLS}"/><path d="${CASTLE}"/><path d="M12 28a8 5 0 0 1 16 0a6 4 0 0 1 10 2H10a4 3 0 0 1 2-2ZM132 18a6 4 0 0 1 12 0a4 3 0 0 1 8 1.6h-22Z" opacity=".6"/>`,
  moulin: `<path d="${HILLS}"/><path d="M92 70L98 34H114L120 70Z"/><path d="M96 34L106 23L116 34Z"/>
    <g class="dc-blades"><path d="M106 36L103 4H109ZM106 36L138 33V39ZM106 36L109 68H103ZM106 36L74 39V33Z"/></g>
    <circle cx="106" cy="36" r="3"/><path d="M30 70V58H42V70ZM28 58L36 50L44 58Z"/>`,
  lune: `<circle class="dc-moon" cx="112" cy="32" r="25"/><path d="${HILLS}"/><path class="dc-sil" d="${CASTLE}"/>`,
  dragon: `<path d="${HILLS}"/><g class="dc-drake"><path d="M66 40C80 30 96 34 104 40C112 46 124 44 132 38C128 48 116 54 104 50C96 48 88 50 80 56L72 50Z"/>
    <path d="M86 40C88 22 100 10 118 4C110 14 110 22 116 28C106 26 98 32 94 42Z"/><path d="M132 38L144 33L139 43Z"/><path d="M66 40L58 44L68 47Z"/></g>
    <path d="${tower(22, 42, 16, 26)}"/>`,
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
 * @param o   { cls, edit (tête et nom cliquables), fx (false : sans effet animé), mini (vignette) }
 */
export function plateHtml(p, look, o = {}) {
  const frame = FRAMES[look.frame] ? look.frame : FRAME_ALIAS[look.frame] ?? 'parchemin';
  const F = FRAMES[frame];
  const base = TINCTURES[look.t1] ?? TINCTURES.gueules;
  const alt = TINCTURES[look.t2] ?? TINCTURES.or;
  const light = LIGHT.has(look.t1);
  const { level, xp, need } = levelOf(p);
  const medals = (look.medals ?? []).slice(0, MEDALS_MAX);
  const slots = Array.from({ length: MEDALS_MAX }, (_, i) => `<li style="--i:${i}">${medals[i] ? medalSvg(medals[i], 'plate-medal') : medalSlotSvg('plate-medal')}</li>`).join('');
  const name = `<b class="plate-name" style="--n:${Math.max(6, [...String(p.name)].length)}">${esc(p.name)}</b>`;
  const head = `${headOrn(look.crown, true)}${headHtml(p.head, 'plate-face')}${headOrn(look.crown, false)}`;
  const decor = DECORS[look.decor] ? `<svg class="plate-decor dc-${look.decor}" viewBox="0 0 160 80" aria-hidden="true">${DECORS[look.decor]}</svg>` : '';
  const sparks = F.fx === 'sparks' && !o.mini ? `<span class="plate-sparks" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>` : '';
  return `<div class="plate fr-${frame} lvl-${F.lvl}${light ? ' is-light' : ''}${look.crown === 'rayons' ? ' has-rays' : ''}${o.cls ? ` ${o.cls}` : ''}" style="--a:${base};--b:${alt};--bw:${f1(F.w / 3)}cqw" role="img" aria-label="Bannière de ${esc(p.name)}, niveau ${level}">
    <span class="plate-in f-${look.field}" aria-hidden="true"><i class="plate-light"></i>${decor}</span>
    <svg class="plate-frame" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">${F.svg()}</svg>
    <span class="plate-flag" aria-hidden="true">${pennantSvg(look)}</span>
    ${o.edit ? `<button class="plate-head" type="button" data-act="pro-head" aria-label="Changer de tête">${head}<i class="plate-pen">${icon('edit')}</i></button>` : `<span class="plate-head">${head}</span>`}
    <i class="plate-sep plate-sep-1" aria-hidden="true"></i>
    <span class="plate-main">
      ${o.edit ? `<button class="plate-rename" type="button" data-act="pro-rename" aria-label="Renommer">${name}${icon('edit', 'plate-pen-ico')}</button>` : name}
      <span class="plate-troph">${icon('trophy')}<b class="num" data-count="${p.trophies ?? 0}">${fmt(p.trophies ?? 0)}</b></span>
      <span class="plate-xp"><span class="plate-bar"><i style="--at:${f1(xp / need)}"></i></span><small class="num">${fmt(xp)} / ${fmt(need)} XP</small></span>
    </span>
    <i class="plate-sep plate-sep-2" aria-hidden="true"></i>
    <ul class="plate-medals">${slots}</ul>
    <span class="plate-lvl">Niv. <b class="num">${level}</b></span>
    ${o.fx === false ? '' : fxHtml(look.fx, 'plate-fx')}${sparks}
  </div>`;
}

/** Vignette d'une pièce : cadres, décors et effets sur une petite bannière, le reste sur l'écu. */
export function partPreview(kind, id, look, p = { name: '', head: null, trophies: 0 }) {
  if (kind === 'frame' || kind === 'decor' || kind === 'fx')
    return plateHtml(p, { ...look, [kind]: id, medals: [] }, { mini: true, fx: kind === 'fx', cls: 'plate-mini sw-plate' });
  return partSwatch(kind, id, look);
}
