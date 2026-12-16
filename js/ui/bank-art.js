// Illustrations des paliers d'encaissement (js/ui/bank-fx.js) : piécettes, bourses, coffre, couronne.
// Reprises de la première DA (« manuscrit » : aplats, contours à l'encre), en SVG, sans fichier image.
//
//   bankArt(tier)   -> '<svg class="art …">…</svg>' du palier 0–6 (aria-hidden)

const INK = '#2a1d14';
const PARCH = '#f1e4c3';
const VERM = '#b3361f';
const LAPIS = '#2e4e86';
const GREEN = '#3d7058';
const OCHRE = '#d1a133';
const OCHRE_D = '#a87a1c';
const WOOD = '#8a5a30';
const WOOD_D = '#5e3a1c';

const PIPS = { 3: [[28, 28], [50, 50], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]] };

function miniDie(x, y, rot, value) {
  const p = PIPS[value].map(([px, py]) => `<circle cx="${(px - 50) * 0.42}" cy="${(py - 50) * 0.42}" r="4.2" fill="${INK}"/>`).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-21" y="-21" width="46" height="46" rx="8" fill="${INK}"/>
    <rect x="-23" y="-23" width="46" height="46" rx="8" fill="${OCHRE}" stroke="${INK}" stroke-width="3"/>${p}</g>`;
}

/** Pièce à plat (ellipse) ou debout (cercle frappé d'une croix). */
const flat = (x, y, rx = 15) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${(rx * 0.46).toFixed(1)}" fill="${OCHRE}" stroke="${INK}" stroke-width="2.5"/>`;
const stand = (x, y, r = 16) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${OCHRE}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r - 5}" fill="none" stroke="${OCHRE_D}" stroke-width="2"/><path d="M${x} ${y - r + 8}V${y + r - 8}M${x - r + 8} ${y}H${x + r - 8}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;

function rays(cx, cy, r1, r2, n, from = 0, to = Math.PI * 2, w = 4) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (to - from >= Math.PI * 2 ? n : n - 1);
    s += `<path d="M${(cx + Math.cos(a) * r1).toFixed(0)} ${(cy + Math.sin(a) * r1 * 0.9).toFixed(0)}L${(cx + Math.cos(a) * r2).toFixed(0)} ${(cy + Math.sin(a) * r2 * 0.9).toFixed(0)}" stroke="${OCHRE}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return `<g class="art-rays">${s}</g>`;
}

/** Quelques piécettes : une petite pile et une pièce debout. */
function coins() {
  return `<svg class="art coins" viewBox="22 40 100 68" aria-hidden="true">
    <ellipse cx="70" cy="96" rx="52" ry="8" fill="${INK}" opacity=".18"/>
    ${flat(52, 90)}${flat(54, 82)}${flat(50, 74)}${flat(53, 66)}
    ${stand(92, 72, 20)}
  </svg>`;
}

/** Bourse de cuir nouée ; `extra` : pièces qui débordent (grosse bourse). */
function purse(extra = false) {
  const spill = extra ? `${flat(18, 124, 13)}${flat(122, 126, 13)}${flat(110, 132, 12)}${stand(128, 104, 13)}` : '';
  return `<svg class="art purse${extra ? ' big' : ''}" viewBox="0 0 140 140" aria-hidden="true">
    ${flat(56, 26, 13)}${flat(80, 22, 13)}${flat(68, 16, 13)}
    <path d="M44 40 C20 58 14 92 24 112 C34 130 106 130 116 112 C126 92 120 58 96 40 Z" fill="#9a5d2e" stroke="${INK}" stroke-width="4"/>
    <path d="M104 60 C112 80 112 100 104 116 M96 56 C104 78 104 100 96 120" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M30 100 C50 112 90 112 110 100" fill="none" stroke="${PARCH}" stroke-width="2" stroke-dasharray="5 5"/>
    <path d="M40 40 Q70 52 100 40 L104 30 Q70 40 36 30 Z" fill="${WOOD_D}" stroke="${INK}" stroke-width="3"/>
    <path d="M70 42 C60 52 52 54 46 50 M70 42 C80 52 88 54 94 50" fill="none" stroke="${VERM}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="70" cy="42" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/>
    ${miniDie(70, 84, -8, 3)}
    ${spill}
  </svg>`;
}

/** Coffre ouvert plein d'or ; `glow` : rayons (trésor). */
function chest(glow = false) {
  return `<svg class="art chest" viewBox="0 0 180 150" aria-hidden="true">
    ${glow ? rays(90, 60, 64, 82, 9, Math.PI, Math.PI * 2) : ''}
    <path d="M24 30 Q90 -6 156 30 L150 62 H30 Z" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
    <path d="M60 14 L64 60 M120 14 L116 60" stroke="${INK}" stroke-width="9"/>
    ${flat(62, 70)}${flat(90, 66)}${flat(118, 70)}${flat(76, 60)}${flat(104, 60)}${flat(90, 54)}
    <circle cx="70" cy="52" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/><circle cx="110" cy="56" r="5" fill="${LAPIS}" stroke="${INK}" stroke-width="2"/>
    <path d="M26 72 H154 V136 H26 Z" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
    <path d="M30 92 H154 M30 114 H154 M132 78 L132 132 M140 78 L140 132 M148 78 L148 132" stroke="${INK}" stroke-width="1.6"/>
    <path d="M58 72 V136 M122 72 V136" stroke="${INK}" stroke-width="10"/>
    <rect x="78" y="80" width="24" height="28" fill="${OCHRE}" stroke="${INK}" stroke-width="3"/>
    <path d="M90 90 v8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="90" cy="89" r="3.5" fill="${INK}"/>
  </svg>`;
}

/** Couronne royale rayonnante (légendaire). */
function crown() {
  return `<svg class="art big-crown" viewBox="0 0 200 176" aria-hidden="true">
    ${rays(100, 88, 78, 92, 16)}
    <path d="M30 130 L18 46 L62 86 L100 20 L138 86 L182 46 L170 130 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M40 120 L32 70 M160 120 L168 70 M150 122 L156 80" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="18" cy="44" r="9" fill="${OCHRE}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="100" cy="18" r="10" fill="${OCHRE}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="182" cy="44" r="9" fill="${OCHRE}" stroke="${INK}" stroke-width="3.5"/>
    <rect x="26" y="124" width="148" height="22" fill="${OCHRE_D}" stroke="${INK}" stroke-width="4"/>
    <circle cx="100" cy="96" r="13" fill="${VERM}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="58" cy="104" r="8" fill="${LAPIS}" stroke="${INK}" stroke-width="3"/>
    <circle cx="142" cy="104" r="8" fill="${GREEN}" stroke="${INK}" stroke-width="3"/>
    <circle cx="60" cy="135" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="135" r="5" fill="${LAPIS}" stroke="${INK}" stroke-width="2"/><circle cx="140" cy="135" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/>
  </svg>`;
}

const ART = [coins, () => purse(), () => purse(), () => purse(true), () => chest(), () => chest(true), crown];

export function bankArt(tier) {
  return (ART[Math.max(0, Math.min(ART.length - 1, tier | 0))] ?? coins)();
}
