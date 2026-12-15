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

/** Dé vu de dessus. */
export function die(value, cls = '', st = styleFor(value)) {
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
  return `<svg class="art flames ${cls}" viewBox="0 0 60 70" aria-hidden="true">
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

export const icons = {
  undo: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L3 10.5 L9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 10.5 H14.5 A5.5 5.5 0 0 1 14.5 21.5 H10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  book: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5 Q7 3 12 6 Q17 3 21 5 V19 Q17 17 12 20 Q7 17 3 19 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 6 V20" stroke="currentColor" stroke-width="2"/></svg>`,
  menu: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6 H20 M4 12 H20 M4 18 H20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  close: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  plus: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 V19 M5 12 H19" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  trash: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7 H18 L17 20 H7 Z M9 7 V4 H15 V7 M4 7 H20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  people: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M2.5 20 C3 15.5 6 13.5 9 13.5 S15 15.5 15.5 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="17" cy="9" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M17.5 13.6 C20 14 21.4 16 21.6 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  scroll: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4 H18 Q20 4 20 6 V7 H16 M6 4 Q4 4 4 6 Q4 8 6 8 M6 4 Q8 4 8 6 V18 Q8 20 10 20 H18 Q20 20 20 18 V7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 10 H17 M11 13 H17 M11 16 H15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  full: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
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
