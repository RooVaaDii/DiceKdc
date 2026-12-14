// Illustrations originales en SVG (dessinées pour cette app).
// Les dégradés partagés sont définis une seule fois dans index.html (#defs).

const PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};

// Les six dés de la table (d'après les vrais dés du joueur) : corps, contour, points, reflets.
export const DIE_STYLES = [
  { body: 'url(#g-die-black)', edge: '#000', pip: 'url(#g-pip-gold)', shine: '#fff', shineOp: 0.18 },
  { body: 'url(#g-die-pearl)', edge: '#7c7f7b', pip: 'url(#g-pip)', shine: '#fff', shineOp: 0.7, swirl: ['#ffffff', '#9fa39f'] },
  { body: 'url(#g-die-white)', edge: '#a9a49a', pip: 'url(#g-pip-gold)', shine: '#fff', shineOp: 0.8 },
  { body: 'url(#g-die-purple)', edge: '#2a1040', pip: 'url(#g-pip-white)', shine: '#e6d2ff', shineOp: 0.3 },
  { body: 'url(#g-die-yellow)', edge: '#8a6d00', pip: 'url(#g-pip)', shine: '#fffbd0', shineOp: 0.6 },
  { body: 'url(#g-die-green)', edge: '#04231a', pip: 'url(#g-pip-white)', shine: '#bff5dc', shineOp: 0.25, swirl: ['#3fae84', '#06301f'] },
];

/** Style du dé qui montre une valeur donnée (chaque face du pavé a « son » dé). */
export const styleFor = (value) => DIE_STYLES[value - 1];

function swirls([light, dark]) {
  return `<g fill="none" stroke-linecap="round" opacity=".55">
      <path d="M14 30 C30 12 46 40 62 22 S84 30 82 48" stroke="${light}" stroke-width="9"/>
      <path d="M12 66 C26 52 40 78 58 62 S78 70 84 80" stroke="${light}" stroke-width="7"/>
      <path d="M20 46 C36 40 46 58 70 44" stroke="${dark}" stroke-width="5" opacity=".7"/>
    </g>`;
}

/** Dé vu de face. */
export function die(value, cls = '', style = styleFor(value)) {
  const r = value === 1 ? 12 : 9;
  const pips = PIPS[value].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${style.pip}"/>`).join('');
  return `<svg class="die ${cls}" viewBox="-4 -4 108 108" aria-hidden="true">
    <rect x="2" y="5" width="96" height="96" rx="20" fill="#000" opacity=".4"/>
    <rect x="0" y="0" width="96" height="96" rx="20" fill="${style.body}" stroke="${style.edge}" stroke-width="3"/>
    ${style.swirl ? swirls(style.swirl) : ''}
    <rect x="6" y="5" width="84" height="84" rx="15" fill="none" stroke="${style.shine}" stroke-opacity="${style.shineOp}" stroke-width="2"/>
    <g transform="translate(-2 -2)">${pips}</g>
  </svg>`;
}

/** Petit dé vu en icône, pour compter les dés restants (un par vrai dé de la table). */
export function miniDie(on = true, index = 0) {
  const st = DIE_STYLES[index % DIE_STYLES.length];
  return `<svg class="mini-die ${on ? 'on' : 'off'}" viewBox="0 0 20 20" aria-hidden="true">
    <rect x="1.5" y="1.5" width="17" height="17" rx="4" fill="${on ? st.body : 'none'}" stroke="${on ? st.edge : '#c9a35b'}" stroke-width="1.6" stroke-dasharray="${on ? '0' : '3 2'}"/>
    ${on ? `<circle cx="10" cy="10" r="2.6" fill="${st.pip}"/>` : ''}
  </svg>`;
}

/** Enseigne de taverne suspendue, avec le titre peint. */
export function sign() {
  const chain = (x) => {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const y = 30 + i * 10;
      s += i % 2
        ? `<rect x="${x - 2}" y="${y - 1}" width="4" height="12" rx="2" fill="none" stroke="#2b2622" stroke-width="2.6"/>`
        : `<ellipse cx="${x}" cy="${y + 5}" rx="4.5" ry="6.5" fill="none" stroke="#4a443d" stroke-width="2.6"/>`;
    }
    return s;
  };
  return `<svg class="art sign" viewBox="0 0 420 300" role="img" aria-label="Enseigne de la taverne">
    <!-- potence en fer forgé -->
    <rect x="4" y="6" width="16" height="70" rx="3" fill="#2b2622"/>
    <circle cx="12" cy="18" r="3" fill="#6b625a"/><circle cx="12" cy="64" r="3" fill="#6b625a"/>
    <path d="M20 22 H404 q8 0 8 8 q0 8 -8 8 q-6 0 -6 -6" fill="none" stroke="#2b2622" stroke-width="8" stroke-linecap="round"/>
    <path d="M20 66 C70 66 90 30 150 30" fill="none" stroke="#2b2622" stroke-width="6" stroke-linecap="round"/>
    <path d="M44 58 c-10 -16 8 -26 18 -16 c8 8 -2 18 -8 12" fill="none" stroke="#2b2622" stroke-width="4" stroke-linecap="round"/>
    <path d="M88 40 c-6 -14 10 -20 16 -10 c4 8 -4 12 -8 8" fill="none" stroke="#2b2622" stroke-width="4" stroke-linecap="round"/>
    ${chain(120)}${chain(330)}
    <!-- planche -->
    <g filter="url(#f-shadow)">
      <path d="M70 84 Q72 74 82 74 H170 Q225 56 280 74 H368 Q378 74 380 84 V270 Q380 286 364 286 H86 Q70 286 70 270 Z" fill="url(#g-wood-sign)" stroke="#2a170b" stroke-width="4"/>
    </g>
    <path d="M70 140 H380 M70 205 H380" stroke="#3a210f" stroke-width="2" opacity=".55"/>
    <path d="M100 100 q40 6 80 -2 M240 160 q50 8 110 0 M96 236 q60 -6 120 4" stroke="#7a4a24" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M84 88 Q86 84 92 84 H172 Q225 68 278 84 H358 Q366 84 366 92 V266 Q366 274 358 274 H92 Q84 274 84 266 Z" fill="none" stroke="#c9a24a" stroke-width="3" opacity=".85"/>
    ${[[92, 92], [358, 92], [92, 266], [358, 266]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#1d140c"/><circle cx="${x - 1}" cy="${y - 1}" r="1.6" fill="#8a7a62"/>`).join('')}
    <!-- emblème : chope entre deux dés -->
    <g transform="translate(225 118)">
      <g transform="translate(-92 -6) rotate(-14)">
        <rect x="-22" y="-22" width="44" height="44" rx="9" fill="url(#g-bone)" stroke="#2a170b" stroke-width="3"/>
        <circle cx="-10" cy="-10" r="4.6" fill="#3b1a10"/><circle cx="10" cy="10" r="4.6" fill="#3b1a10"/><circle cx="0" cy="0" r="4.6" fill="#3b1a10"/>
      </g>
      <g transform="translate(92 -6) rotate(12)">
        <rect x="-22" y="-22" width="44" height="44" rx="9" fill="url(#g-bone)" stroke="#2a170b" stroke-width="3"/>
        <circle cx="0" cy="0" r="7" fill="#9b1c14"/>
      </g>
      <g transform="translate(-30 -42) scale(.5)">${tankardShape()}</g>
    </g>
    <text x="225" y="222" text-anchor="middle" class="sign-title" font-size="62" fill="url(#g-gold)" stroke="#2a170b" stroke-width="2.5" paint-order="stroke">Dés de Taverne</text>
    <text x="225" y="256" text-anchor="middle" class="sign-sub" font-size="20" fill="#e9d6a7" opacity=".9">— le compte des points du tavernier —</text>
  </svg>`;
}

function tankardShape() {
  return `
    <path d="M96 44 c34 0 40 18 40 40 s-6 42 -40 44" fill="none" stroke="#2a170b" stroke-width="16"/>
    <path d="M96 44 c34 0 40 18 40 40 s-6 42 -40 44" fill="none" stroke="url(#g-iron)" stroke-width="9"/>
    <path d="M10 34 L16 140 Q17 150 28 150 H88 Q99 150 100 140 L106 34 Z" fill="url(#g-wood-tankard)" stroke="#2a170b" stroke-width="4"/>
    <path d="M33 38 L36 148 M58 38 V150 M83 38 L80 148" stroke="#3a210f" stroke-width="2.5" opacity=".7"/>
    <path d="M12 58 H104" stroke="url(#g-iron)" stroke-width="9"/><path d="M15 126 H101" stroke="url(#g-iron)" stroke-width="9"/>
    <path d="M12 58 H104 M15 126 H101" stroke="#1d1915" stroke-width="1.5" fill="none" transform="translate(0 5)" opacity=".7"/>
    <path d="M2 36 C-4 20 10 8 22 14 C26 0 48 -2 56 10 C64 -2 88 -2 94 12 C108 8 118 22 110 36 C114 46 104 52 98 46 C96 58 86 58 84 48 C78 52 70 50 70 44 Q58 52 46 44 C40 52 30 50 30 42 C22 50 8 48 10 40 Z" fill="url(#g-foam)" stroke="#8c7a55" stroke-width="2.5"/>
    <circle cx="30" cy="24" r="4" fill="#fff" opacity=".9"/><circle cx="72" cy="20" r="3" fill="#fff" opacity=".9"/><circle cx="52" cy="30" r="2.5" fill="#fff"/>`;
}

/** Chope de bière en bois cerclée de fer. */
export function tankard(cls = '') {
  return `<svg class="art tankard ${cls}" viewBox="-6 -6 152 164" aria-hidden="true">${tankardShape()}</svg>`;
}

/** Bougie sur bougeoir, flamme animée. */
export function candle(cls = '') {
  return `<svg class="art candle ${cls}" viewBox="0 0 80 190" aria-hidden="true">
    <circle cx="40" cy="38" r="36" fill="url(#g-glow)"/>
    <g class="flame">
      <path d="M40 10 C50 26 54 36 50 46 C47 54 33 54 30 46 C26 36 32 26 40 10 Z" fill="url(#g-flame)"/>
      <path d="M40 30 C44 36 45 42 43 46 C41 50 39 50 37 46 C35 42 36 36 40 30 Z" fill="#fff6d0"/>
    </g>
    <path d="M40 50 v8" stroke="#1d140c" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M26 58 Q40 52 54 58 V150 H26 Z" fill="url(#g-wax)"/>
    <path d="M26 58 Q30 74 28 88 Q27 96 31 96 Q34 96 33 84 Q33 66 36 58 M48 57 Q50 68 49 78 Q49 84 52 84 Q55 84 54 74 V59" fill="#f8ecd0"/>
    <path d="M30 62 V146" stroke="#fffaf0" stroke-width="3" opacity=".6"/>
    <ellipse cx="40" cy="160" rx="36" ry="10" fill="#1d140c" opacity=".5"/>
    <path d="M6 152 Q40 140 74 152 Q74 164 40 166 Q6 164 6 152 Z" fill="url(#g-brass)" stroke="#3a2a10" stroke-width="2"/>
    <rect x="22" y="146" width="36" height="8" rx="3" fill="url(#g-brass)" stroke="#3a2a10" stroke-width="1.5"/>
    <path d="M74 152 c12 -2 14 12 2 14" fill="none" stroke="#7a5a1c" stroke-width="4"/>
  </svg>`;
}

/** Coupe d'or et lauriers, pour la victoire. */
export function goblet(cls = '') {
  // Branche de laurier : feuilles alternées le long d'un arc, côté gauche (le droit est un miroir).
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
      branch += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="5.5" ry="13" transform="rotate(${ang.toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="url(#g-leaf)" stroke="#1f3a1c" stroke-width="1.3"/>`;
    }
  }
  const arc = `<path d="M${(100 + 86 * Math.cos((96 * Math.PI) / 180)).toFixed(1)} ${(122 + 86 * Math.sin((96 * Math.PI) / 180)).toFixed(1)} A86 86 0 0 1 ${(100 + 86 * Math.cos((210 * Math.PI) / 180)).toFixed(1)} ${(122 + 86 * Math.sin((210 * Math.PI) / 180)).toFixed(1)}" fill="none" stroke="#3d2a12" stroke-width="3.5" stroke-linecap="round"/>`;
  const laurel = `<g>${arc}${branch}</g><g transform="translate(200 0) scale(-1 1)">${arc}${branch}</g>
    <path d="M86 210 Q100 200 114 210 L108 222 Q100 216 92 222 Z" fill="#9b1c14" stroke="#4e0d09" stroke-width="2"/>`;
  return `<svg class="art goblet ${cls}" viewBox="0 0 200 228" aria-hidden="true">
    <circle cx="100" cy="96" r="80" fill="url(#g-glow)" opacity=".8"/>
    ${laurel}
    <path d="M48 40 H152 Q152 104 112 118 V150 Q112 156 120 160 L136 172 Q142 180 132 182 H68 Q58 180 64 172 L80 160 Q88 156 88 150 V118 Q48 104 48 40 Z" fill="url(#g-gold)" stroke="#4a320c" stroke-width="3.5"/>
    <ellipse cx="100" cy="40" rx="52" ry="9" fill="#7a5414" stroke="#4a320c" stroke-width="3"/>
    <ellipse cx="100" cy="41" rx="46" ry="6" fill="#3a1408"/>
    <path d="M60 52 Q64 92 92 108" stroke="#fff3c4" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>
    <rect x="84" y="134" width="32" height="10" rx="5" fill="url(#g-gold)" stroke="#4a320c" stroke-width="2.5"/>
    <circle cx="100" cy="76" r="11" fill="#9b1c14" stroke="#4a320c" stroke-width="2.5"/><circle cx="96" cy="72" r="3.5" fill="#fff" opacity=".6"/>
    <circle cx="72" cy="66" r="6" fill="#1f4c8a" stroke="#4a320c" stroke-width="2"/>
    <circle cx="128" cy="66" r="6" fill="#1f4c8a" stroke="#4a320c" stroke-width="2"/>
    <path d="M60 182 H140 V192 Q100 200 60 192 Z" fill="#7a5414" stroke="#4a320c" stroke-width="2.5"/>
  </svg>`;
}

/** Chope renversée : rien ne marque. */
export function spilled(cls = '') {
  return `<svg class="art spilled ${cls}" viewBox="0 0 260 150" aria-hidden="true">
    <path d="M30 128 C20 112 60 104 100 108 C150 100 230 106 236 122 C242 140 170 144 120 140 C70 146 36 142 30 128 Z" fill="url(#g-ale)" opacity=".92"/>
    <path d="M60 120 C80 114 120 116 150 112" stroke="#ffe6a0" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>
    <circle cx="196" cy="124" r="5" fill="#fff4d6"/><circle cx="210" cy="118" r="3.5" fill="#fff4d6"/><circle cx="182" cy="130" r="3" fill="#fff4d6"/>
    <g transform="translate(150 22) rotate(98) scale(.72)">${tankardShape()}</g>
    <g transform="translate(206 70) rotate(18)">
      <rect x="-18" y="-18" width="36" height="36" rx="8" fill="url(#g-bone)" stroke="#2a170b" stroke-width="3"/>
      <circle cx="-8" cy="-8" r="4" fill="#3b1a10"/><circle cx="8" cy="8" r="4" fill="#3b1a10"/>
      <circle cx="8" cy="-8" r="4" fill="#3b1a10"/><circle cx="-8" cy="8" r="4" fill="#3b1a10"/>
    </g>
  </svg>`;
}

/** Flammes : « main chaude », tous les dés ont marqué. */
export function flames(cls = '') {
  return `<svg class="art flames ${cls}" viewBox="0 0 60 70" aria-hidden="true">
    <path d="M30 2 C44 18 54 30 52 46 C50 62 38 68 30 68 C18 68 8 60 8 46 C8 34 16 28 20 18 C24 30 28 32 30 28 C34 20 30 12 30 2 Z" fill="url(#g-flame)"/>
    <path d="M30 34 C38 42 42 50 40 56 C38 62 34 64 30 64 C24 64 20 60 20 54 C20 48 26 46 28 40 C30 44 32 40 30 34 Z" fill="#fff2b0"/>
  </svg>`;
}

/** Couronne : premier joueur. */
export function crown(cls = '') {
  return `<svg class="ico crown ${cls}" viewBox="0 0 40 30" aria-hidden="true">
    <path d="M4 26 L2 8 L12 16 L20 3 L28 16 L38 8 L36 26 Z" fill="url(#g-gold)" stroke="#4a320c" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="20" cy="18" r="3" fill="#9b1c14"/><rect x="4" y="24" width="32" height="4" rx="1.5" fill="#7a5414"/>
  </svg>`;
}

/** Ornement horizontal (filet de séparation). */
export function flourish(cls = '') {
  return `<svg class="ico flourish ${cls}" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 10 H80 M120 10 H196" stroke="currentColor" stroke-width="1.6"/>
    <path d="M100 2 L108 10 L100 18 L92 10 Z" fill="currentColor"/>
    <path d="M84 10 q4 -7 8 0 q-4 7 -8 0 Z M108 10 q4 -7 8 0 q-4 7 -8 0 Z" fill="currentColor"/>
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
