// Illustrations originales en SVG, style manuscrit médiéval : aplats, contours à l'encre,
// hachures façon gravure sur bois. Palette : encre, parchemin, vermillon, lapis, vert-de-gris, ocre.
// Les motifs partagés (hachures) sont définis une seule fois dans index.html (#defs).

const INK = '#2a1d14';
const PARCH = '#f1e4c3';
const VERM = '#b3361f';
const LAPIS = '#2e4e86';
const GREEN = '#3d7058';
const OCHRE = '#d1a133';
const OCHRE_D = '#a87a1c';
const WOOD = '#8a5a30';
const WOOD_D = '#5e3a1c';

const PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};

// Les six dés de la table (d'après les vrais dés du joueur) : matières peintes, un peu usées.
// Les dégradés et textures (or, marbre, verre) sont dans index.html (#defs).
export const DIE_STYLES = [
  { kind: 'noir', body: 'url(#d-noir)', flat: '#1f1b18', pip: 'url(#gold-tex)', flatPip: OCHRE, rim: '#000', pipEdge: '#3b2808' },
  { kind: 'marbre', body: 'url(#marble-tex)', flat: '#b9bab6', pip: '#232325', flatPip: INK, rim: '#4a4a4e', pipEdge: '#111' },
  { kind: 'ivoire', body: 'url(#d-ivoire)', flat: '#f1e7cf', pip: 'url(#gold-tex)', flatPip: OCHRE_D, rim: '#6b5c40', pipEdge: '#5a3d0c' },
  { kind: 'violet', body: 'url(#d-violet)', flat: '#5b2d86', pip: '#f2ead8', flatPip: '#f2ead8', rim: '#1d0f2c', pipEdge: '#8d82a0' },
  { kind: 'jaune', body: 'url(#d-jaune)', flat: '#e6bd2f', pip: '#1a1410', flatPip: INK, rim: '#5a420c', pipEdge: '#000' },
  { kind: 'verre', glass: true, flat: '#2f9a63', pip: '#f6fff8', flatPip: '#f6fff8', rim: '#0d3a20' },
];

/** Style du dé qui montre une valeur donnée (chaque face du pavé a « son » dé). */
export const styleFor = (value) => DIE_STYLES[value - 1];

let uid = 0;

/** Corps du dé (sans les points) : matière, biseau, éraflures ; ou verre teinté. */
function dieBody(st, backPips = []) {
  if (st.glass) {
    const id = `dg${uid++}`;
    const back = backPips.map(([x, y]) => `<circle cx="${100 - x}" cy="${y}" r="7.5" fill="#dff7e6" opacity=".32"/>`).join('');
    return `<defs><clipPath id="${id}"><rect x="6" y="6" width="88" height="88" rx="17"/></clipPath></defs>
      <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#glass-body)"/>
      <g clip-path="url(#${id})">
        <g filter="url(#glass-blur)">${back}</g>
        <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#glass-depth)"/>
        <path d="M6,40 C30,22 60,14 94,10 L94,6 L6,6Z" fill="#fff" opacity=".18"/>
        <path d="M14,88 C40,80 70,84 92,70" stroke="#c9ffd9" stroke-width="2.2" fill="none" opacity=".45"/>
      </g>
      <rect x="7.5" y="7.5" width="85" height="85" rx="16" fill="none" stroke="#c7f5d4" stroke-opacity=".75" stroke-width="2.4"/>
      <rect x="6" y="6" width="88" height="88" rx="17" fill="none" stroke="#0d3a20" stroke-width="2.2"/>
      <path d="M18,14 Q24,10 36,11" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/>`;
  }
  return `<rect x="6" y="6" width="88" height="88" rx="17" fill="${st.body}"/>
    <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#bevel)"/>
    <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#scuffs)" opacity=".7"/>
    <rect x="6.6" y="6.6" width="86.8" height="86.8" rx="16.5" fill="none" stroke="${st.rim}" stroke-width="2.2" opacity=".85"/>`;
}

function diePips(st, value) {
  return PIPS[value]
    .map(([x, y]) =>
      st.glass
        ? `<circle cx="${x}" cy="${y}" r="8" fill="#f6fff8" stroke="#2e6b45" stroke-width="1"/><circle cx="${x - 2}" cy="${y - 2.4}" r="2.6" fill="#fff" opacity=".9"/>`
        : `<circle cx="${x}" cy="${y}" r="8.4" fill="${st.pip}"/><circle cx="${x}" cy="${y}" r="8.4" fill="url(#pip-hollow)"/><circle cx="${x}" cy="${y}" r="8.4" fill="none" stroke="${st.pipEdge}" stroke-width="1.1" opacity=".8"/>`
    )
    .join('');
}

/** Dés d'os (d'après la maquette) : utilisés hors mode pouvoirs, où la couleur ne compte pas. */
export const BONE = { kind: 'os', bone: true, flat: '#d8c39c', rim: '#5a4630' };
let bone = false;
export const setBone = (on) => { bone = !!on; };
export const boneOn = () => bone;

/** Dé vu de dessus. */
export function die(value, cls = '', st = styleFor(value)) {
  if (bone || st.bone) return `<svg class="die die-os ${cls}" viewBox="0 0 100 100" aria-hidden="true"><image href="img/ref/os-${value}.webp" x="4" y="4" width="92" height="92"/></svg>`;
  return `<svg class="die die-${st.kind} ${cls}" viewBox="0 0 100 100" aria-hidden="true">${dieBody(st, PIPS[value])}${diePips(st, value)}</svg>`;
}

/** Une face de dé pleine (sans marge), pour habiller les cubes 3D du lancer. */
export function dieFace(value, st) {
  return `<svg class="die die-${st.kind}" viewBox="6 6 88 88" aria-hidden="true">${dieBody(st)}${diePips(st, value)}</svg>`;
}

/** Petit dé vu en icône, pour compter les dés restants (un par vrai dé de la table). */
export function miniDie(on = true, index = 0) {
  const st = DIE_STYLES[index % DIE_STYLES.length];
  return `<svg class="mini-die ${on ? 'on' : 'off'}" viewBox="0 0 20 20" aria-hidden="true">
    <rect x="1.5" y="1.5" width="17" height="17" rx="3.5" fill="${on ? st.flat : 'none'}" stroke="${on ? INK : 'currentColor'}" stroke-width="1.8" stroke-dasharray="${on ? '0' : '3 2'}"/>
    ${on ? `<circle cx="10" cy="10" r="2.8" fill="${st.flatPip}"/>` : ''}
  </svg>`;
}

/* ---------- Pièces de dessin réutilisées ---------- */

function tankardShape() {
  return `
    <path d="M96 46 c32 0 38 18 38 38 s-6 40 -38 42" fill="none" stroke="${INK}" stroke-width="15"/>
    <path d="M96 46 c32 0 38 18 38 38 s-6 40 -38 42" fill="none" stroke="#7b7268" stroke-width="7"/>
    <path d="M10 34 L16 140 Q17 150 28 150 H88 Q99 150 100 140 L106 34 Z" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
    <path d="M33 38 L36 148 M58 38 V150 M83 38 L80 148" stroke="${INK}" stroke-width="2.5"/>
    <path d="M86 44 L84 144 M92 44 L90 144 M98 44 L96 140" stroke="${INK}" stroke-width="1.6"/>
    <path d="M12 56 H104 V66 H13 Z M15 122 H101 V132 H16 Z" fill="#7b7268" stroke="${INK}" stroke-width="3"/>
    <circle cx="30" cy="61" r="2.2" fill="${INK}"/><circle cx="86" cy="61" r="2.2" fill="${INK}"/>
    <path d="M2 36 C-4 20 10 8 22 14 C26 0 48 -2 56 10 C64 -2 88 -2 94 12 C108 8 118 22 110 36 C114 46 104 52 98 46 C96 58 86 58 84 48 C78 52 70 50 70 44 Q58 52 46 44 C40 52 30 50 30 42 C22 50 8 48 10 40 Z" fill="#fbf6e6" stroke="${INK}" stroke-width="3.5"/>
    <path d="M24 22 q6 -6 12 0 M60 16 q6 -6 12 0 M84 22 q5 -5 10 0" fill="none" stroke="${INK}" stroke-width="2"/>`;
}

function flameShape(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -34 C10 -20 16 -10 12 2 C9 10 -9 10 -12 2 C-15 -8 -8 -16 -4 -24 C-3 -16 2 -14 2 -18 C4 -24 0 -28 0 -34 Z" fill="${VERM}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M0 -14 C5 -8 7 -2 5 2 C3 6 -3 6 -5 2 C-6 -2 -3 -8 0 -14 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="1.5"/>
  </g>`;
}

function miniDieDrawing(x, y, rot, value, st) {
  const p = PIPS[value].map(([px, py]) => `<circle cx="${(px - 50) * 0.42}" cy="${(py - 50) * 0.42}" r="4.2" fill="${st.flatPip}"/>`).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-21" y="-21" width="46" height="46" rx="8" fill="${INK}"/>
    <rect x="-23" y="-23" width="46" height="46" rx="8" fill="${st.flat}" stroke="${INK}" stroke-width="3"/>${p}</g>`;
}

/** En-tête : médaillon gravé (chope et dés), titre gothique à lettrine et phylactère. */
export function sign() {
  let rays = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    rays += `<path d="M${(210 + Math.cos(a) * 74).toFixed(1)} ${(92 + Math.sin(a) * 74).toFixed(1)} L${(210 + Math.cos(a) * 84).toFixed(1)} ${(92 + Math.sin(a) * 84).toFixed(1)}" stroke="${OCHRE}" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `<svg class="art sign" viewBox="0 0 420 300" role="img" aria-label="Dés de Taverne">
    ${rays}
    <circle cx="210" cy="92" r="68" fill="${LAPIS}" stroke="${INK}" stroke-width="4"/>
    <circle cx="210" cy="92" r="60" fill="none" stroke="${OCHRE}" stroke-width="2.5"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<circle cx="${(210 + Math.cos((k * Math.PI) / 4) * 64).toFixed(1)}" cy="${(92 + Math.sin((k * Math.PI) / 4) * 64).toFixed(1)}" r="2.2" fill="${OCHRE}"/>`).join('')}
    <g transform="translate(176 52) scale(.5)">${tankardShape()}</g>
    ${miniDieDrawing(168, 120, -16, 3, DIE_STYLES[2])}
    ${miniDieDrawing(254, 122, 14, 1, DIE_STYLES[0])}
    <!-- titre -->
    <g transform="translate(0 0)">
      <rect x="40" y="168" width="56" height="60" fill="${VERM}" stroke="${INK}" stroke-width="3.5"/>
      <rect x="45" y="173" width="46" height="50" fill="none" stroke="${OCHRE}" stroke-width="2"/>
      <path d="M48 222 c6 -10 14 -4 10 4 M86 176 c-8 2 -6 12 2 8" fill="none" stroke="${OCHRE}" stroke-width="2"/>
      <text x="68" y="218" text-anchor="middle" class="sign-initial" font-size="52" fill="${PARCH}">D</text>
      <text x="104" y="214" class="sign-title" font-size="50" fill="${OCHRE}" stroke="${INK}" stroke-width="5" paint-order="stroke">és de Taverne</text>
    </g>
    <!-- phylactère -->
    <path d="M58 246 L82 240 L82 266 L58 272 L66 259 Z" fill="${PARCH}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M362 246 L338 240 L338 266 L362 272 L354 259 Z" fill="${PARCH}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M78 240 Q210 226 342 240 L342 266 Q210 252 78 266 Z" fill="${PARCH}" stroke="${INK}" stroke-width="3"/>
    <text x="210" y="258" text-anchor="middle" class="sign-sub" font-size="17" fill="${VERM}">le compte des points du tavernier</text>
  </svg>`;
}

/** Chope de bière gravée. */
export function tankard(cls = '') {
  return `<svg class="art tankard ${cls}" viewBox="-6 -6 152 164" aria-hidden="true">${tankardShape()}</svg>`;
}

/** Chandelle sur bougeoir, flamme enluminée. */
export function candle(cls = '') {
  return `<svg class="art candle ${cls}" viewBox="0 0 80 190" aria-hidden="true">
    <g class="flame-rays" stroke="${OCHRE}" stroke-width="2.5" stroke-linecap="round">
      <path d="M40 2 V10 M18 14 L24 20 M62 14 L56 20 M12 34 H20 M60 34 H68"/>
    </g>
    <g class="flame">${flameShape(40, 50, 1)}</g>
    <path d="M40 50 v8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M26 58 Q40 54 54 58 V150 H26 Z" fill="#f6eed6" stroke="${INK}" stroke-width="3"/>
    <path d="M28 60 Q30 74 29 86 Q29 92 33 92 Q36 92 35 82 Q35 66 37 58" fill="#fbf6e6" stroke="${INK}" stroke-width="2"/>
    <path d="M46 64 V146 M50 62 V146" stroke="${INK}" stroke-width="1.4"/>
    <path d="M6 150 H74 L68 164 H12 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18 156 H62" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 3"/>
    <path d="M74 152 c12 -2 14 12 2 14" fill="none" stroke="${INK}" stroke-width="4"/>
  </svg>`;
}

/** Coupe d'or et lauriers, pour la victoire. */
export function goblet(cls = '') {
  let branch = '';
  for (let k = 0; k < 9; k++) {
    const t = ((100 + k * 13) * Math.PI) / 180;
    const bx = 100 + 86 * Math.cos(t);
    const by = 122 + 86 * Math.sin(t);
    const dx = -Math.sin(t);
    const dy = Math.cos(t);
    for (const side of [-1, 1]) {
      const lx = bx + side * dy * 9 + dx * 4;
      const ly = by - side * dx * 9 + dy * 4;
      const ang = (Math.atan2(-dx, dy) * 180) / Math.PI + 180 + side * 38;
      branch += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="5.5" ry="13" transform="rotate(${ang.toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${GREEN}" stroke="${INK}" stroke-width="2"/>`;
    }
  }
  const p = (a) => [100 + 86 * Math.cos((a * Math.PI) / 180), 122 + 86 * Math.sin((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
  const arc = `<path d="M${p(96)} A86 86 0 0 1 ${p(210)}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  return `<svg class="art goblet ${cls}" viewBox="0 0 200 228" aria-hidden="true">
    <g>${arc}${branch}</g><g transform="translate(200 0) scale(-1 1)">${arc}${branch}</g>
    <path d="M86 210 Q100 200 114 210 L108 224 Q100 218 92 224 Z" fill="${VERM}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M48 40 H152 Q152 104 112 118 V150 Q112 156 120 160 L136 172 Q142 180 132 182 H68 Q58 180 64 172 L80 160 Q88 156 88 150 V118 Q48 104 48 40 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="4"/>
    <path d="M134 50 Q132 92 110 108 M126 52 Q124 86 106 100 M142 48 Q140 90 116 110" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <ellipse cx="100" cy="40" rx="52" ry="9" fill="${OCHRE_D}" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="100" cy="41" rx="44" ry="5" fill="${VERM}"/>
    <rect x="84" y="134" width="32" height="10" rx="3" fill="${OCHRE_D}" stroke="${INK}" stroke-width="3"/>
    <circle cx="100" cy="76" r="11" fill="${VERM}" stroke="${INK}" stroke-width="3"/>
    <circle cx="72" cy="64" r="6" fill="${LAPIS}" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="128" cy="64" r="6" fill="${LAPIS}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M60 182 H140 V192 H60 Z" fill="${OCHRE_D}" stroke="${INK}" stroke-width="3"/>
  </svg>`;
}

/** Chope renversée : rien ne marque. */
export function spilled(cls = '') {
  return `<svg class="art spilled ${cls}" viewBox="0 0 260 150" aria-hidden="true">
    <path d="M30 128 C20 112 60 104 100 108 C150 100 230 106 236 122 C242 140 170 144 120 140 C70 146 36 142 30 128 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="3"/>
    <path d="M60 128 H100 M130 132 H190 M80 120 H120" stroke="${INK}" stroke-width="1.5"/>
    <circle cx="196" cy="118" r="5" fill="#fbf6e6" stroke="${INK}" stroke-width="2"/><circle cx="212" cy="124" r="3.5" fill="#fbf6e6" stroke="${INK}" stroke-width="2"/>
    <g transform="translate(150 22) rotate(98) scale(.72)">${tankardShape()}</g>
    ${miniDieDrawing(214, 70, 18, 4, DIE_STYLES[3])}
  </svg>`;
}

/** Flammes enluminées : « main chaude ». */
export function flames(cls = '') {
  return `<svg class="art flames ${cls}" viewBox="0 2 60 78" overflow="visible" aria-hidden="true">
    <g class="fl">${flameShape(30, 62, 1.6)}</g>
  </svg>`;
}

/** Couronne : premier joueur. */
export function crown(cls = '') {
  return `<svg class="ico crown ${cls}" viewBox="0 0 40 30" aria-hidden="true">
    <path d="M4 26 L2 8 L12 16 L20 3 L28 16 L38 8 L36 26 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="20" cy="18" r="3" fill="${VERM}" stroke="${INK}" stroke-width="1.2"/><rect x="4" y="23" width="32" height="5" fill="${OCHRE_D}" stroke="${INK}" stroke-width="1.6"/>
  </svg>`;
}

/** Ornement horizontal (filet de séparation). */
export function flourish(cls = '') {
  return `<svg class="ico flourish ${cls}" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 10 H80 M120 10 H196" stroke="currentColor" stroke-width="1.6"/>
    <path d="M100 2 L108 10 L100 18 L92 10 Z" fill="currentColor"/>
  </svg>`;
}

/** Bourse de cuir pleine de pièces. */
export function purse(cls = '') {
  return `<svg class="art purse ${cls}" viewBox="0 0 140 140" aria-hidden="true">
    <g stroke="${INK}" stroke-width="2.5">
      <ellipse cx="56" cy="26" rx="13" ry="6" fill="${OCHRE}"/><ellipse cx="80" cy="22" rx="13" ry="6" fill="${OCHRE}"/><ellipse cx="68" cy="16" rx="13" ry="6" fill="${OCHRE}"/>
    </g>
    <path d="M44 40 C20 58 14 92 24 112 C34 130 106 130 116 112 C126 92 120 58 96 40 Z" fill="#9a5d2e" stroke="${INK}" stroke-width="4"/>
    <path d="M104 60 C112 80 112 100 104 116 M96 56 C104 78 104 100 96 120" fill="none" stroke="${INK}" stroke-width="1.6"/>
    <path d="M30 100 C50 112 90 112 110 100" fill="none" stroke="${PARCH}" stroke-width="2" stroke-dasharray="5 5"/>
    <path d="M40 40 Q70 52 100 40 L104 30 Q70 40 36 30 Z" fill="${WOOD_D}" stroke="${INK}" stroke-width="3"/>
    <path d="M70 42 C60 52 52 54 46 50 M70 42 C80 52 88 54 94 50" fill="none" stroke="${VERM}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="70" cy="42" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/>
    ${miniDieDrawing(70, 84, -8, 3, { body: OCHRE, pip: INK })}
  </svg>`;
}

/** Coffre au trésor ouvert. */
export function chest(cls = '') {
  let rays = '';
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    rays += `<path d="M${(90 + Math.cos(a) * 62).toFixed(0)} ${(60 + Math.sin(a) * 50).toFixed(0)} L${(90 + Math.cos(a) * 80).toFixed(0)} ${(60 + Math.sin(a) * 66).toFixed(0)}" stroke="${OCHRE}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return `<svg class="art chest ${cls}" viewBox="0 0 180 150" aria-hidden="true">
    ${rays}
    <path d="M24 30 Q90 -6 156 30 L150 62 H30 Z" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
    <path d="M60 14 L64 60 M120 14 L116 60" stroke="${INK}" stroke-width="9"/>
    <g stroke="${INK}" stroke-width="2.5">
      <ellipse cx="62" cy="70" rx="15" ry="7" fill="${OCHRE}"/><ellipse cx="90" cy="66" rx="15" ry="7" fill="${OCHRE}"/>
      <ellipse cx="118" cy="70" rx="15" ry="7" fill="${OCHRE}"/><ellipse cx="76" cy="60" rx="15" ry="7" fill="${OCHRE}"/>
      <ellipse cx="104" cy="60" rx="15" ry="7" fill="${OCHRE}"/><ellipse cx="90" cy="54" rx="15" ry="7" fill="${OCHRE}"/>
    </g>
    <circle cx="70" cy="52" r="5" fill="${VERM}" stroke="${INK}" stroke-width="2"/><circle cx="110" cy="56" r="5" fill="${LAPIS}" stroke="${INK}" stroke-width="2"/>
    <path d="M26 72 H154 V136 H26 Z" fill="${WOOD}" stroke="${INK}" stroke-width="4"/>
    <path d="M30 92 H154 M30 114 H154 M132 78 L132 132 M140 78 L140 132 M148 78 L148 132" stroke="${INK}" stroke-width="1.6"/>
    <path d="M58 72 V136 M122 72 V136" stroke="${INK}" stroke-width="10"/>
    <rect x="78" y="80" width="24" height="28" fill="${OCHRE}" stroke="${INK}" stroke-width="3"/>
    <path d="M90 90 v8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="90" cy="89" r="3.5" fill="${INK}"/>
  </svg>`;
}

/** Couronne royale (encaissement légendaire). */
export function bigCrown(cls = '') {
  let rays = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    rays += `<path d="M${(100 + Math.cos(a) * 78).toFixed(0)} ${(88 + Math.sin(a) * 70).toFixed(0)} L${(100 + Math.cos(a) * 92).toFixed(0)} ${(88 + Math.sin(a) * 82).toFixed(0)}" stroke="${OCHRE}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return `<svg class="art big-crown ${cls}" viewBox="0 0 200 176" aria-hidden="true">
    ${rays}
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

// Icônes enluminées : formes pleines (couleur du texte), cernées d'encre, rehauts d'or et de vermillon.
const IK = '#1c140e';
const IG = '#e9c46a';
const IR = '#a9341f';
const ico = (body) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
/** Trait cerné : un trait d'encre plus large sous le trait de couleur. */
const inked = (d, w = 2.2) =>
  `<path d="${d}" fill="none" stroke="${IK}" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const PATTEE = 'M9 3.5 H15 L13.2 10.8 L20.5 9 V15 L13.2 13.2 L15 20.5 H9 L10.8 13.2 L3.5 15 V9 L10.8 10.8 Z';
export const icons = {
  // flèche d'or qui revient en arrière
  undo: ico(`<path d="M19.5 20 C19.5 12.4 15.6 8.8 9 8.8" fill="none" stroke="${IK}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M19.5 20 C19.5 12.4 15.6 8.8 9 8.8" fill="none" stroke="url(#gold-tex)" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M2.6 8.8 L10 3.8 L8.6 8.8 L10 13.8 Z" fill="url(#gold-tex)" stroke="${IK}" stroke-width="1.3" stroke-linejoin="round"/>`),
  // livre ouvert d'argent sur sinople
  get book() {
    return shield('livre', 'vert');
  },
  // trois fasces d'or sur gueules
  get menu() {
    return shield('fasces', 'gueules');
  },
  // sautoir pattée (fermer)
  close: ico(`<path d="${PATTEE}" transform="rotate(45 12 12) translate(12 12) scale(.86) translate(-12 -12)" fill="currentColor" stroke="${IK}" stroke-width="1.3" stroke-linejoin="round"/>`),
  // croix pattée (ajouter)
  plus: ico(`<path d="${PATTEE}" transform="translate(12 12) scale(.92) translate(-12 -12)" fill="url(#gold-tex)" stroke="${IK}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.3" fill="${IG}"/>`),
  // retirer : sautoir pattée
  trash: ico(`<path d="${PATTEE}" transform="rotate(45 12 12) translate(12 12) scale(.8) translate(-12 -12)" fill="currentColor" stroke="${IK}" stroke-width="1.3" stroke-linejoin="round"/>`),
  // deux heaumes d'argent sur azur (la table : les autres joueurs)
  get people() {
    return shield('heaume', 'azur');
  },
  // rouleau scellé, parti d'azur et de gueules
  get scroll() {
    return shield('rouleau', 'pale-az-gu');
  },
  // quatre équerres d'or sur sable (plein écran)
  get full() {
    return shield('coins', 'sable');
  },
};


// Icônes d'onglet : figures d'or cernées d'encre (comme les ors de la boiserie).
const gold = (body) => `<svg class="ico tab-ico" viewBox="0 0 32 32" aria-hidden="true"><g fill="url(#gold-tex)" stroke="#140b05" stroke-width="1.4" stroke-linejoin="round">${body}</g></svg>`;
export const tabIcons = {
  dice: gold(`<rect x="3" y="10" width="14" height="14" rx="3" transform="rotate(-12 10 17)"/><rect x="15" y="7" width="14" height="14" rx="3" transform="rotate(10 22 14)"/>
    <g fill="#140b05" stroke="none"><circle cx="7.6" cy="14.8" r="1.4"/><circle cx="10.2" cy="17.4" r="1.4"/><circle cx="12.8" cy="20" r="1.4"/>
    <circle cx="19.2" cy="10.6" r="1.4"/><circle cx="24.6" cy="11.6" r="1.4"/><circle cx="18.4" cy="16" r="1.4"/><circle cx="23.8" cy="17" r="1.4"/></g>`),
  scroll: gold(`<path d="M8,6 H26 V24 H8Z"/><path d="M8,4 C4,4 4,10 8,10 H10 V4Z M24,22 C28,22 28,28 24,28 H6 C2,28 2,22 6,22Z"/>
    <path d="M12,11 H22 M12,15 H22 M12,19 H19" stroke="#140b05" stroke-width="1.6" fill="none"/>`),
  helm: gold(`<path d="M6,28 V15 C6,8 10.5,4 16,4 S26,8 26,15 V28 C22,30 10,30 6,28Z"/><path d="M9,16 H14.5 V18 H9Z M17.5,16 H23 V18 H17.5Z" fill="#140b05" stroke="none"/>
    <path d="M16,5 V28" stroke="#140b05" stroke-width="1.2" fill="none"/>`),
  book: gold(`<path d="M16,9 C12,6 7,5.6 3,7 V25 C7,23.6 12,24 16,27 C20,24 25,23.6 29,25 V7 C25,5.6 20,6 16,9Z"/>
    <path d="M16,9 V27 M6.5,12 H13 M6.5,15.5 H13 M19,12 H25.5 M19,15.5 H25.5 M19,19 H24" stroke="#140b05" stroke-width="1.3" fill="none"/>`),
};

/** Joueur de l'app (bot) : un automate de foire, tête de heaume. */
export function botIcon(cls = '') {
  return `<svg class="ico bot-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 10.5 C6 6 8.6 3.5 12 3.5 S18 6 18 10.5 V15 H6 Z" fill="currentColor" opacity=".18"/>
    <path d="M6 10.5 C6 6 8.6 3.5 12 3.5 S18 6 18 10.5 V15 H6 Z M12 3.5 V1.8 M6 15 H18 L16.5 20 H7.5 Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M8 9.8 H16 M8 12 H16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="10" cy="17.5" r=".9" fill="currentColor"/><circle cx="14" cy="17.5" r=".9" fill="currentColor"/>
  </svg>`;
}

/* ---------- Mode « Pouvoirs » ---------- */

/** Dé de couleur, sans points (le vrai dé de la table), avec un motif au centre. */
export function blankDie(index, cls = '', inner = '') {
  const st = DIE_STYLES[index % DIE_STYLES.length];
  return `<svg class="die blank die-${st.kind} ${cls}" viewBox="0 0 100 100" aria-hidden="true">${dieBody(st)}
    ${inner ? `<circle cx="50" cy="50" r="30" fill="${PARCH}" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="50" r="26.5" fill="none" stroke="${OCHRE}" stroke-width="1.4"/><g transform="translate(26 26) scale(1.2)">${inner}</g>` : ''}
  </svg>`;
}

const S = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const GLYPHS = {
  jumeau: `<rect x="5" y="9" width="19" height="19" rx="4" fill="${VERM}" ${S}/><rect x="16" y="13" width="19" height="19" rx="4" fill="${PARCH}" ${S}/>
    <circle cx="11" cy="15" r="2" fill="${PARCH}"/><circle cx="21.5" cy="19.5" r="2" fill="${INK}"/><circle cx="29.5" cy="26" r="2" fill="${INK}"/>`,
  fou: `<path d="M8 30 Q10 14 20 11 Q30 14 32 30 Z" fill="${OCHRE}" ${S}/><path d="M20 11 Q14 6 6 9 Q9 18 13 24" fill="${VERM}" ${S}/><path d="M20 11 Q26 6 34 9 Q31 18 27 24" fill="${GREEN}" ${S}/>
    <circle cx="6" cy="9" r="2.6" fill="${OCHRE}" ${S}/><circle cx="34" cy="9" r="2.6" fill="${OCHRE}" ${S}/><path d="M7 30 H33 V34 H7 Z" fill="${LAPIS}" ${S}/>`,
  seigneur: `<path d="M6 30 L4 12 L13 20 L20 8 L27 20 L36 12 L34 30 Z" fill="${OCHRE}" ${S}/><path d="M6 30 H34 V35 H6 Z" fill="${OCHRE_D}" ${S}/>
    <circle cx="20" cy="24" r="3" fill="${VERM}" ${S}/><circle cx="12" cy="26" r="1.8" fill="${LAPIS}"/><circle cx="28" cy="26" r="1.8" fill="${LAPIS}"/>`,
  alchimiste: `<path d="M15 5 H25 M17 5 V15 L7 31 Q6 35 10 35 H30 Q34 35 33 31 L23 15 V5" fill="${PARCH}" ${S}/><path d="M11 25 H29 L32 31 Q33 34 30 34 H10 Q7 34 8 31 Z" fill="${GREEN}" ${S}/>
    <circle cx="17" cy="29" r="1.6" fill="${PARCH}"/><circle cx="23" cy="27" r="1.2" fill="${PARCH}"/>`,
  porte: `<g fill="${GREEN}" ${S}><circle cx="14" cy="14" r="6.5"/><circle cx="26" cy="14" r="6.5"/><circle cx="14" cy="26" r="6.5"/><circle cx="26" cy="26" r="6.5"/></g>
    <path d="M20 20 Q24 30 30 36" fill="none" ${S}/><circle cx="20" cy="20" r="2.4" fill="${OCHRE}" ${S}/>`,
  usurier: `<g fill="${OCHRE}" ${S}><ellipse cx="20" cy="31" rx="12" ry="4"/><path d="M8 27 V31 M32 27 V31"/><ellipse cx="20" cy="27" rx="12" ry="4"/><ellipse cx="17" cy="21" rx="12" ry="4"/><ellipse cx="22" cy="14" rx="12" ry="4"/></g>
    <path d="M18 14 H26" ${S}/>`,
  plombe: `<path d="M12 14 H28 L34 34 H6 Z" fill="#6b6f78" ${S}/><circle cx="20" cy="9" r="4.5" fill="none" ${S}/><path d="M14 22 H26" stroke="${PARCH}" stroke-width="2.4"/>
    <text x="20" y="31" font-size="8" font-weight="700" text-anchor="middle" fill="${PARCH}">Pb</text>`,
  tricheur: `<path d="M4 17 Q4 11 12 12 Q17 13 20 16 Q23 13 28 12 Q36 11 36 17 Q36 27 28 27 Q23 27 20 22 Q17 27 12 27 Q4 27 4 17 Z" fill="${INK}" ${S}/>
    <ellipse cx="12" cy="19" rx="4" ry="2.6" fill="${PARCH}"/><ellipse cx="28" cy="19" rx="4" ry="2.6" fill="${PARCH}"/><path d="M4 14 L1 10 M36 14 L39 10" ${S}/>`,
  ange: `<path d="M19 20 Q12 6 3 9 Q5 14 8 15 Q4 17 6 21 Q10 22 12 22 Q10 26 14 28 Q18 26 19 20 Z" fill="${PARCH}" ${S}/>
    <path d="M21 20 Q28 6 37 9 Q35 14 32 15 Q36 17 34 21 Q30 22 28 22 Q30 26 26 28 Q22 26 21 20 Z" fill="${PARCH}" ${S}/><ellipse cx="20" cy="7" rx="6" ry="2.2" fill="none" stroke="${OCHRE}" stroke-width="2.4"/>
    <circle cx="20" cy="24" r="3" fill="${OCHRE}" ${S}/>`,
  sorciere: `<path d="M6 32 Q20 27 34 32 Q30 35 20 35 Q10 35 6 32 Z" fill="${INK}" ${S}/><path d="M11 31 L18 6 Q22 4 25 8 L29 31 Z" fill="${LAPIS}" ${S}/><path d="M12 26 H28" stroke="${OCHRE}" stroke-width="3"/>
    <path d="M25 8 Q32 9 33 14" fill="none" ${S}/><path d="M18 14 l1.5 3 3 .5 -2.2 2 .6 3 -2.9 -1.5 -2.9 1.5 .6 -3 -2.2 -2 3 -.5 Z" fill="${OCHRE}"/>`,
  forgeron: `<path d="M6 25 H30 Q34 25 34 29 H24 L26 35 H12 L14 29 H6 Z" fill="#6b6f78" ${S}/><path d="M17 20 L29 8" stroke="${WOOD}" stroke-width="4" stroke-linecap="round"/>
    <path d="M24 5 L33 14 L30 17 L21 8 Z" fill="#9aa0a8" ${S}/><path d="M8 18 l2 -4 M12 16 l0 -5 M15 18 l3 -3" stroke="${OCHRE}" stroke-width="2" stroke-linecap="round"/>`,
  percepteur: `<path d="M8 8 H28 Q32 8 32 12 V32 H12 Q8 32 8 28 Z" fill="${PARCH}" ${S}/><path d="M12 14 H26 M12 19 H26 M12 24 H20" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="28" cy="29" r="7" fill="${OCHRE}" ${S}/><path d="M28 25 V33 M25.5 27 H30" stroke="${INK}" stroke-width="1.8"/>`,
  heraut: `<path d="M5 17 L22 11 V29 L5 23 Z" fill="${OCHRE}" ${S}/><path d="M22 11 Q30 8 35 6 V34 Q30 32 22 29 Z" fill="${OCHRE_D}" ${S}/>
    <path d="M9 23 L12 33 H17 L14 24" fill="${VERM}" ${S}/><path d="M3 17 V23" ${S}/>`,
  mendiant: `<path d="M5 18 H35 Q34 33 20 33 Q6 33 5 18 Z" fill="${WOOD}" ${S}/><path d="M9 22 Q20 26 31 22" fill="none" stroke="${WOOD_D}" stroke-width="2"/>
    <circle cx="16" cy="14" r="4" fill="${OCHRE}" ${S}/><circle cx="24" cy="11" r="3.4" fill="${OCHRE}" ${S}/>`,
  prieur: `<path d="M17 4 H23 V13 H32 V19 H23 V36 H17 V19 H8 V13 H17 Z" fill="${OCHRE}" ${S}/><circle cx="20" cy="16" r="2.4" fill="${VERM}"/>`,
  menestrel: `<ellipse cx="15" cy="27" rx="10" ry="8.5" fill="${WOOD}" ${S}/><circle cx="15" cy="27" r="3" fill="${INK}"/><path d="M21 21 L33 7" stroke="${WOOD_D}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M30 5 L36 9 L33 12 L28 9 Z" fill="${WOOD_D}" ${S}/><path d="M9 33 L22 20" stroke="${PARCH}" stroke-width="1.2"/>`,
  chevalier: `<path d="M20 4 L34 9 V19 Q34 31 20 37 Q6 31 6 19 V9 Z" fill="${LAPIS}" ${S}/><path d="M20 4 V37 M6 18 H34" stroke="${PARCH}" stroke-width="3"/>
    <path d="M20 4 L34 9 V19 Q34 31 20 37 Q6 31 6 19 V9 Z" fill="none" ${S}/>`,
  fortune: `<circle cx="20" cy="20" r="14" fill="${PARCH}" ${S}/><circle cx="20" cy="20" r="4" fill="${VERM}" ${S}/>
    <path d="M20 6 V34 M6 20 H34 M10 10 L30 30 M30 10 L10 30" stroke="${INK}" stroke-width="2"/><circle cx="20" cy="20" r="14" fill="none" stroke="${OCHRE}" stroke-width="3"/>`,
  voleur: `<path d="M23 14 Q34 16 33 28 Q32 36 20 36 Q8 36 8 28 Q7 16 18 14 Z" fill="${WOOD}" ${S}/><path d="M16 9 L20 14 L24 9 Z" fill="${WOOD_D}" ${S}/>
    <path d="M6 6 L18 24" stroke="#9aa0a8" stroke-width="3.4" stroke-linecap="round"/><path d="M4 9 L9 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="27" r="3" fill="${OCHRE}" ${S}/>`,
  mage: `<path d="M9 35 H31 L28 29 H12 Z" fill="${WOOD_D}" ${S}/><circle cx="20" cy="17" r="12" fill="${LAPIS}" ${S}/>
    <path d="M14 12 Q17 8 22 9" fill="none" stroke="${PARCH}" stroke-width="2.2" stroke-linecap="round"/><path d="M20 13 l1.5 3 3 .5 -2.2 2 .6 3 -2.9 -1.5 -2.9 1.5 .6 -3 -2.2 -2 3 -.5 Z" fill="${OCHRE}"/>`,
  dragon: `<path d="M6 30 Q4 18 14 12 L12 5 L19 10 Q26 7 31 12 L37 11 L33 17 Q36 24 30 28 L33 34 L25 31 Q16 35 6 30 Z" fill="${GREEN}" ${S}/>
    <circle cx="24" cy="16" r="2.4" fill="${OCHRE}" ${S}/><path d="M30 24 L36 26 M30 24 L35 21" stroke="${VERM}" stroke-width="2.4" stroke-linecap="round"/><path d="M10 26 Q16 22 22 25" fill="none" ${S}/>`,
};

/** Emblème d'un pouvoir (contenu SVG 40×40 brut, ou image complète si cls est donné). */
export function powerGlyph(id) {
  return GLYPHS[id] ?? '';
}
export function powerIcon(id, cls = '') {
  return `<svg class="pw-icon ${cls}" viewBox="0 0 40 40" aria-hidden="true">${GLYPHS[id] ?? ''}</svg>`;
}

/* ---------- Médaillons (emblèmes d'or des animations) ---------- */

/** Figures d'enluminure (viewBox 0 0 100 100) : tracés originaux, contour à l'encre. */
const FIGURES = {
  epee: {
    d: `M50,8 L55.5,20 L55,64 L45,64 L44.5,20Z
        M30,64 C30,60 34,59 38,61 L62,61 C66,59 70,60 70,64 C70,68 66,69 62,67 L38,67 C34,69 30,68 30,64Z
        M46.5,67 L53.5,67 L53.5,83 L46.5,83Z
        M50,82 C55,82 57.5,85.5 57.5,89 C57.5,93 54,95.5 50,95.5 C46,95.5 42.5,93 42.5,89 C42.5,85.5 45,82 50,82Z`,
    details: `M50,20 L50,60`,
  },
  couronne: {
    d: `M18,72 L18,44 L32,56 L40,30 L50,46 L60,30 L68,56 L82,44 L82,72Z M15,72 L85,72 L85,84 L15,84Z`,
    gems: [[50, 78, 4.2, VERM], [32, 78, 3.2, LAPIS], [68, 78, 3.2, LAPIS]],
    balls: [[18, 40, 4.4], [40, 26, 4.4], [60, 26, 4.4], [82, 40, 4.4], [50, 42, 3.4]],
    details: `M22,62 L78,62`,
  },
  roue: { d: `M50,10 A40,40 0 1 0 50.01,10Z M50,22 A28,28 0 1 1 49.99,22Z`, spokes: true },
  calice: {
    d: `M26,16 L74,16 C74,40 64,52 50,54 C36,52 26,40 26,16Z
        M46,54 L54,54 L54,62 C58,63 58,69 54,70 L54,78 L46,78 L46,70 C42,69 42,63 46,62Z
        M50,77 C62,77 72,82 74,90 L26,90 C28,82 38,77 50,77Z`,
    details: `M30,24 L70,24`,
  },
  tour: {
    d: `M24,92 L28,34 L72,34 L76,92Z M22,34 L22,18 L31,18 L31,25 L40,25 L40,18 L48,18 L48,25 L56,25 L56,18 L64,18 L64,25 L69,25 L69,18 L78,18 L78,34Z`,
    holes: `M42,92 L42,72 C42,64 58,64 58,72 L58,92Z M46,44 L54,44 L54,56 L46,56Z`,
  },
  heaume: {
    d: `M24,88 L24,40 C24,20 36,10 50,10 C64,10 76,20 76,40 L76,88 C66,92 34,92 24,88Z`,
    holes: `M28,46 L47,46 L47,51 L28,51Z M53,46 L72,46 L72,51 L53,51Z`,
    details: `M50,12 L50,88 M36,64 L40,64 M36,70 L40,70 M36,76 L40,76 M60,64 L64,64 M60,70 L64,70 M60,76 L64,76`,
  },
  ecu: {
    d: `M20,14 C38,20 62,20 80,14 L80,50 C80,72 66,84 50,92 C34,84 20,72 20,50Z`,
    details: `M50,18 L50,90 M21,46 L79,46`,
  },
};

function spokes() {
  let s = '';
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI / 4) * k;
    s += `M${(50 + 10 * Math.cos(a)).toFixed(1)},${(50 + 10 * Math.sin(a)).toFixed(1)} L${(50 + 28 * Math.cos(a)).toFixed(1)},${(50 + 28 * Math.sin(a)).toFixed(1)} `;
  }
  return s;
}

/** Une figure peinte en or (ou couleur), contour encre, rehaut clair. */
function figure(name, id, fill = 'url(#gold-tex)') {
  const f = FIGURES[name];
  const knobs = f.spokes
    ? Array.from({ length: 8 }, (_, k) => {
        const a = (Math.PI / 4) * k + Math.PI / 8;
        return `<circle cx="${(50 + 44 * Math.cos(a)).toFixed(1)}" cy="${(50 + 44 * Math.sin(a)).toFixed(1)}" r="4.2"/>`;
      }).join('') + `<circle cx="50" cy="50" r="10"/>`
    : '';
  const body = `<path d="${f.d}${f.holes ? ' ' + f.holes : ''}" fill-rule="evenodd"/>${knobs}${(f.balls ?? []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}`;
  return `<defs><clipPath id="${id}f"><path d="${f.d}"/>${knobs}</clipPath></defs>
    <g fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">${body}</g>
    ${f.spokes ? `<path d="${spokes()}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${spokes()}" stroke="#e3c46a" stroke-width="3.6" stroke-linecap="round"/>` : ''}
    <g clip-path="url(#${id}f)"><g transform="translate(1.6,1.8)" fill="none" stroke="#fffaf0" stroke-width="1.6" opacity=".7">${body}</g></g>
    ${f.details ? `<path d="${f.details}" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".7"/>` : ''}
    ${(f.gems ?? []).map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${INK}" stroke-width="1.3"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#fff" opacity=".8"/>`).join('')}`;
}

let mid = 0;
/**
 * Médaillon : anneau d'or perlé, fond écartelé azur et gueules semé de filigranes, emblème d'or.
 * name : epee | epees (croisées) | couronne | roue | calice | tour | heaume | ecu | brisee (épée brisée)
 */
export function medal(name, cls = '', ground = 'quart') {
  const id = `md${mid++}`;
  const beads = Array.from({ length: 22 }, (_, k) => {
    const a = (k / 22) * Math.PI * 2;
    return `<circle cx="${(60 + 49.6 * Math.cos(a)).toFixed(1)}" cy="${(60 + 49.6 * Math.sin(a)).toFixed(1)}" r="2.1" fill="#f6e2a0" stroke="${INK}" stroke-width=".7"/>`;
  }).join('');
  const grounds = {
    quart: `<rect x="0" y="0" width="60" height="60" fill="${LAPIS}"/><rect x="60" y="60" width="60" height="60" fill="${LAPIS}"/><rect x="60" y="0" width="60" height="60" fill="#a9341f"/><rect x="0" y="60" width="60" height="60" fill="#a9341f"/>`,
    azur: `<rect width="120" height="120" fill="${LAPIS}"/>`,
    gueules: `<rect width="120" height="120" fill="#a9341f"/>`,
    sable: `<rect width="120" height="120" fill="#2e2620"/>`,
  };
  const place = (inner, t = '') => `<g transform="${t} translate(24 24) scale(.72)">${inner}</g>`;
  let fig;
  if (name === 'epees') {
    fig = `<g transform="rotate(-38 60 60)">${place(figure('epee', id + 'a'))}</g><g transform="rotate(38 60 60)">${place(figure('epee', id + 'b'))}</g>`;
  } else if (name === 'brisee') {
    fig = `<defs><clipPath id="${id}t"><path d="M0,0 H120 V58 L70,52 L60,62 L50,54 L0,60Z"/></clipPath><clipPath id="${id}b"><path d="M0,60 L50,54 L60,62 L70,52 L120,58 V120 H0Z"/></clipPath></defs>
      <g transform="rotate(-20 60 60)"><g class="half-a" clip-path="url(#${id}t)">${place(figure('epee', id + 'a'))}</g><g class="half-b" clip-path="url(#${id}b)">${place(figure('epee', id + 'b'))}</g></g>`;
  } else {
    fig = place(figure(name, id));
  }
  return `<svg class="medal ${cls}" viewBox="0 0 120 120" aria-hidden="true">
    <defs><clipPath id="${id}c"><circle cx="60" cy="60" r="44"/></clipPath>
      <radialGradient id="${id}v" cx=".5" cy=".45" r=".6"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <circle cx="60" cy="60" r="58" fill="${INK}"/>
    <circle cx="60" cy="60" r="55.5" fill="url(#gold-tex)"/>
    <circle cx="60" cy="60" r="55.5" fill="none" stroke="#fff3c4" stroke-width="1" opacity=".5"/>
    ${beads}
    <circle cx="60" cy="60" r="45.5" fill="${INK}"/>
    <g clip-path="url(#${id}c)">${grounds[ground] ?? grounds.quart}<rect width="120" height="120" fill="url(#filigree)" opacity=".6"/><circle cx="60" cy="60" r="44" fill="url(#${id}v)"/></g>
    <g class="medal-fig">${fig}</g>
    <g clip-path="url(#${id}c)"><rect class="medal-shine" x="-60" y="-20" width="40" height="160" fill="url(#${id}s)" transform="rotate(20 60 60)"/></g>
  </svg>`;
}

/** Phylactère : banderole aux bouts fendus, pour les titres des animations. */
export function ribbon(text, cls = '') {
  return `<span class="ribbon ${cls}"><span class="ribbon-text">${text}</span></span>`;
}

/** Deux épées d'or croisées (derrière le médaillon de victoire). */
export function swords(cls = '') {
  const id = `sw${mid++}`;
  return `<svg class="swords ${cls}" viewBox="0 0 100 100" aria-hidden="true">
    <g class="sw-l" transform="rotate(-42 50 50)">${figure('epee', id + 'a')}</g>
    <g class="sw-r" transform="rotate(42 50 50)">${figure('epee', id + 'b')}</g>
  </svg>`;
}

/** Gonfanon : bannière pendue à sa hampe, trois pointes, frange d'or, emblème. */
export function gonfanon(color = 'verm', emblem = 'tour', cls = '') {
  const id = `gf${mid++}`;
  const [hi, lo] = color === 'azur' ? ['#3d64a6', '#1d3766'] : ['#c04a2c', '#7f2413'];
  const cloth = 'M8,14 H52 V104 L45,96 L41,124 L30,106 L19,124 L15,96 L8,104Z';
  return `<svg class="gonfanon ${cls}" viewBox="0 0 60 130" aria-hidden="true">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lo}"/><stop offset=".35" stop-color="${hi}"/><stop offset=".7" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs>
    <g class="gf-cloth">
      <path d="${cloth}" fill="url(#${id}g)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M13,19 H47 V99 L44,94 L41,113 L30,99 L19,113 L16,94 L13,99Z" fill="none" stroke="#e3c46a" stroke-width="1.2" opacity=".9"/>
      <g transform="translate(14 36) scale(.32)">${figure(emblem, id)}</g>
    </g>
    <rect x="2" y="8" width="56" height="7" rx="3.5" fill="url(#gold-tex)" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="3" cy="11.5" r="4.5" fill="url(#gold-tex)" stroke="${INK}" stroke-width="1.4"/><circle cx="57" cy="11.5" r="4.5" fill="url(#gold-tex)" stroke="${INK}" stroke-width="1.4"/>
    <path d="M30,8 L30,1" stroke="${INK}" stroke-width="1.6"/>
  </svg>`;
}

/** Morceau d'une ligne brisée, de la fraction f0 à f1 de sa longueur ; et le point à la fraction f1. */
function cut(pts, f0, f1) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(l);
    total += l;
  }
  const at = (d) => {
    for (let i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) {
        const k = seg[i] ? Math.min(1, d / seg[i]) : 0;
        return { i, p: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k] };
      }
      d -= seg[i];
    }
    return { i: 0, p: pts[0] };
  };
  const a = at(f0 * total);
  const b = at(f1 * total);
  const line = [a.p, ...pts.slice(a.i + 1, b.i + 1), b.p];
  return { line, end: b.p };
}

const ptsAttr = (pts) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');

/**
 * Jauge encadrée : cadre de bois et d'or, gorge de vélin craquelé, part gagnée au vermillon,
 * points du tour en cours à l'or, et une broche d'or qui marque où l'on en est.
 * pts : ligne suivie (unités du viewBox vb = [x, y, w, h]), pct et extra en %.
 */
function gauge(pts, vb, pct, extra = 0) {
  const f = Math.max(0, Math.min(1, pct / 100));
  const g = Math.max(f, Math.min(1, (pct + extra) / 100));
  const all = ptsAttr(pts);
  const done = f > 0.002 ? cut(pts, 0, f) : null;
  const more = g - f > 0.002 ? cut(pts, f, g) : null;
  const pin = cut(pts, 0, Math.max(f, 0.0001)).end;
  const pos = ([x, y]) => `left:${(((x - vb[0]) / vb[2]) * 100).toFixed(2)}%;top:${(((y - vb[1]) / vb[3]) * 100).toFixed(2)}%`;
  const line = (cls, attr) => `<polyline class="${cls}" points="${attr}" vector-effect="non-scaling-stroke"/>`;
  return `<svg class="gauge" viewBox="${vb.join(' ')}" preserveAspectRatio="none">
      ${line('ga-ink', all)}${line('ga-wood', all)}${line('ga-gold', all)}${line('ga-well', all)}${line('ga-cracks', all)}
      ${more ? line('ga-more', ptsAttr(more.line)) : ''}${done ? line('ga-done', ptsAttr(done.line)) + line('ga-shine', ptsAttr(done.line)) : ''}
    </svg>
    <i class="ga-cap" style="${pos(pts[0])}"></i><i class="ga-cap end" style="${pos(pts[pts.length - 1])}"></i>
    <i class="ga-pin" style="${pos(pin)}"><svg viewBox="0 0 10 30"><path d="M5 0.8 L7.6 4.4 L5 8 L2.4 4.4 Z M3.6 8 H6.4 V22 H3.6 Z M5 21.4 L7 25 L5 29 L3 25 Z" fill="url(#gold-tex)" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></svg></i>`;
}

/** Progression d'un joueur : jauge droite. */
export function rowGauge(pct, extra = 0) {
  return gauge([[2, 5], [98, 5]], [0, 0, 100, 10], pct, extra);
}

/** Écu d'un joueur : une couleur par place à la table, son initiale d'or (ou d'encre sur l'or). */
const PLAYER_FIELDS = ['gueules', 'azur', 'vert', 'pourpre', 'sable', 'or'];
const REF_SHIELDS = ['shield-az', 'shield-gu'];
export function playerShield(index, name, cls = '') {
  if (index < REF_SHIELDS.length) return `<img class="ico ico-shield ref-shield ${cls}" src="img/ref/${REF_SHIELDS[index]}.webp" alt="">`;
  const field = PLAYER_FIELDS[index % PLAYER_FIELDS.length];
  const letter = (name.trim()[0] ?? '?').toUpperCase().replace(/[&<>"]/g, '');
  return shield('lettre', field, cls, letter);
}

/* ---------- Blasons (icônes) ---------- */

const ARGENT = '#efe7d6';
const SHIELD = 'M8,11 Q50,3 92,11 V50 C92,78 74,96 50,108 C26,96 8,78 8,50 Z';
const FIELDS = {
  gueules: `<rect width="100" height="112" fill="#a9341f"/>`,
  azur: `<rect width="100" height="112" fill="${LAPIS}"/>`,
  sable: `<rect width="100" height="112" fill="#2b2420"/>`,
  vert: `<rect width="100" height="112" fill="#2f6a3a"/>`,
  pourpre: `<rect width="100" height="112" fill="#5b2d86"/>`,
  or: `<rect width="100" height="112" fill="url(#gold-tex)"/>`,
  'pale-az-gu': `<rect width="50" height="112" fill="${LAPIS}"/><rect x="50" width="50" height="112" fill="#a9341f"/>`,
  'bend-gu-or': `<rect width="100" height="112" fill="url(#gold-tex)"/><path d="M0,0 H100 L0,100Z" fill="#a9341f"/>`,
};
const BLAZONS = {
  // initiale du joueur
  lettre: (id, field, letter) => `<text x="50" y="76" text-anchor="middle" font-family="EB Garamond, Garamond, serif" font-weight="800" font-size="62"
      fill="${field === 'or' ? INK : 'url(#gold-tex)'}" stroke="${field === 'or' ? 'none' : INK}" stroke-width="2.4" paint-order="stroke">${letter}</text>`,
  // rouleau de parchemin scellé (historique)
  rouleau: (id) => `<g transform="translate(18 20) scale(.64)">
      <path d="M18,14 H82 V80 H18Z" fill="${ARGENT}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M18,8 C8,8 8,22 18,22 H82 C92,22 92,8 82,8Z M18,74 C8,74 8,88 18,88 H82 C92,88 92,74 82,74Z" fill="url(#gold-tex)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M30,34 H70 M30,44 H70 M30,54 H62" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" opacity=".8"/>
      <path d="M58,66 L54,96 L62,90 L70,96 L68,66Z" fill="#8e1f17" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="63" cy="64" r="10" fill="#b8382c" stroke="${INK}" stroke-width="2.6"/><circle cx="63" cy="64" r="4.4" fill="url(#gold-tex)" stroke="${INK}" stroke-width="1.2"/>
    </g>`,
  // trois fasces d'or (menu)
  fasces: (id) => `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" fill="url(#gold-tex)">
      <path d="M8,28 H92 V40 H8Z"/><path d="M8,50 H92 V62 H8Z"/><path d="M10,72 H90 L86,84 H14Z"/>
    </g><g fill="#a9341f" stroke="${INK}" stroke-width="1.4"><path d="M50,30 L54,34 L50,38 L46,34Z"/><path d="M50,52 L54,56 L50,60 L46,56Z"/><path d="M50,74 L54,78 L50,82 L46,78Z"/></g>`,
  // deux heaumes d'argent (la table)
  heaume: (id) => `<g transform="translate(19 18) scale(.64)">${figure('heaume', id)}</g>`,
  // quatre équerres d'or (plein écran)
  coins: (id) => `<g fill="url(#gold-tex)" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M18,22 H42 V31 H27 V46 H18Z"/><path d="M82,22 H58 V31 H73 V46 H82Z"/>
      <path d="M18,86 H42 V77 H27 V62 H18Z"/><path d="M82,86 H58 V77 H73 V62 H82Z"/></g>
      <path d="M50,44 L60,54 L50,64 L40,54Z" fill="#a9341f" stroke="${INK}" stroke-width="2"/>`,
  // livre ouvert d'argent, signet de gueules (règles)
  livre: (id) => `<g transform="translate(14 24) scale(.72)">
      <path d="M50,24 C38,14 22,12 8,17 V78 C22,73 38,75 50,85 C62,75 78,73 92,78 V17 C78,12 62,14 50,24Z" fill="${ARGENT}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M50,24 V85" stroke="${INK}" stroke-width="2.6"/>
      <path d="M16,32 H42 M16,42 H42 M16,52 H40 M58,32 H84 M58,42 H84 M58,52 H80 M58,62 H82" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>
      <rect x="16" y="58" width="12" height="12" fill="#b8382c" stroke="${INK}" stroke-width="1.8"/>
      <path d="M70,12 V36 L75,31 L80,36 V11" fill="#b8382c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    </g>`,
};

let bid = 0;
/** Écu peint : bordure d'or, champ émaillé semé de filigranes, meuble d'or ou d'argent, vernis. */
export function shield(blazon, field = 'gueules', cls = '', extra = '') {
  const id = `bz${bid++}`;
  return `<svg class="ico ico-shield ${cls}" viewBox="0 0 100 112" aria-hidden="true">
    <defs><clipPath id="${id}c"><path d="${SHIELD}" transform="translate(50 54) scale(.8) translate(-50 -54)"/></clipPath>
      <radialGradient id="${id}v" cx=".42" cy=".34" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path d="${SHIELD}" fill="url(#gold-tex)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="${SHIELD}" transform="translate(50 54) scale(.9) translate(-50 -54)" fill="none" stroke="#fff3c4" stroke-width="1.6" opacity=".55"/>
    <path d="${SHIELD}" transform="translate(50 54) scale(.8) translate(-50 -54)" fill="${INK}" stroke="${INK}" stroke-width="5"/>
    <g clip-path="url(#${id}c)">${FIELDS[field]}<rect width="100" height="112" fill="url(#filigree)" opacity=".35"/>
      ${BLAZONS[blazon](id, field, extra)}
      <rect width="100" height="112" fill="url(#${id}v)"/><rect width="100" height="112" fill="url(#${id}s)"/></g>
  </svg>`;
}
