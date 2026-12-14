// Planche de propositions : dés usés, enluminures. SVG dessinés à la main.

const PIPS = {
  1: [[50, 50]],
  2: [[29, 29], [71, 71]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[29, 29], [71, 29], [29, 71], [71, 71]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[29, 26], [71, 26], [29, 50], [71, 50], [29, 74], [71, 74]],
};

/** Matières des dés de la table. */
export const DICE = {
  noir: { label: 'Noir, point d’or', body: 'url(#d-noir)', pip: 'url(#gold-tex)', rim: '#000', pipEdge: '#3b2808' },
  marbre: { label: 'Marbre gris', body: 'url(#marble-tex)', pip: '#2a2a2c', rim: '#4a4a4e', pipEdge: '#111' },
  blanc: { label: 'Ivoire, points d’or', body: 'url(#d-ivoire)', pip: 'url(#gold-tex)', rim: '#6b5c40', pipEdge: '#5a3d0c' },
  violet: { label: 'Violet, points blancs', body: 'url(#d-violet)', pip: '#f2ead8', rim: '#1d0f2c', pipEdge: '#8d82a0' },
  jaune: { label: 'Jaune, points noirs', body: 'url(#d-jaune)', pip: '#1a1410', rim: '#5a420c', pipEdge: '#000' },
  verre: { label: 'Verre vert', glass: true },
};

let uid = 0;

/** Un dé vu de dessus, usé. */
export function die(v, kind, cls = '') {
  const m = DICE[kind];
  const id = `dd${uid++}`;
  const pips = PIPS[v];
  if (m.glass) {
    const back = pips.map(([x, y]) => `<circle cx="${100 - x}" cy="${y}" r="7.5" fill="#dff7e6" opacity="0.32"/>`).join('');
    return `<svg class="die die-glass ${cls}" viewBox="0 0 100 100" aria-hidden="true">
      <defs><clipPath id="${id}c"><rect x="6" y="6" width="88" height="88" rx="17"/></clipPath></defs>
      <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#glass-body)"/>
      <g clip-path="url(#${id}c)">
        <g filter="url(#glass-blur)">${back}</g>
        <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#glass-depth)"/>
        <path d="M6,40 C30,22 60,14 94,10 L94,6 L6,6Z" fill="#fff" opacity="0.18"/>
        <path d="M14,88 C40,80 70,84 92,70" stroke="#c9ffd9" stroke-width="2.2" fill="none" opacity="0.45"/>
      </g>
      <rect x="7.5" y="7.5" width="85" height="85" rx="16" fill="none" stroke="#c7f5d4" stroke-opacity="0.75" stroke-width="2.4"/>
      <rect x="6" y="6" width="88" height="88" rx="17" fill="none" stroke="#0d3a20" stroke-width="2.2"/>
      ${pips
        .map(
          ([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f6fff8" stroke="#2e6b45" stroke-width="1"/>
            <circle cx="${x - 2}" cy="${y - 2.4}" r="2.6" fill="#fff" opacity="0.9"/>`
        )
        .join('')}
      <path d="M18,14 Q24,10 36,11" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8" fill="none"/>
    </svg>`;
  }
  return `<svg class="die die-${kind} ${cls}" viewBox="0 0 100 100" aria-hidden="true">
    <g filter="url(#wear)">
      <rect x="6" y="6" width="88" height="88" rx="17" fill="${m.body}"/>
      <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#bevel)"/>
      ${pips
        .map(
          ([x, y]) => `<circle cx="${x}" cy="${y}" r="8.4" fill="${m.pip}"/>
          <circle cx="${x}" cy="${y}" r="8.4" fill="url(#pip-hollow)"/>
          <circle cx="${x}" cy="${y}" r="8.4" fill="none" stroke="${m.pipEdge}" stroke-width="1.1" opacity="0.8"/>`
        )
        .join('')}
      <rect x="6" y="6" width="88" height="88" rx="17" fill="url(#scuffs)" opacity="0.7"/>
    </g>
    <rect x="6.6" y="6.6" width="86.8" height="86.8" rx="16.5" fill="none" stroke="${m.rim}" stroke-width="2.2" opacity="0.85"/>
  </svg>`;
}

/** Figures d'enluminure (viewBox 0 0 100 100) : contour noir, rehauts blancs. */
export const FIGURES = {
  epee: {
    label: 'L’Épée',
    d: `M50,8 L55.5,20 L55,64 L45,64 L44.5,20Z
        M30,64 C30,60 34,59 38,61 L62,61 C66,59 70,60 70,64 C70,68 66,69 62,67 L38,67 C34,69 30,68 30,64Z
        M46.5,67 L53.5,67 L53.5,83 L46.5,83Z
        M50,82 C55,82 57.5,85.5 57.5,89 C57.5,93 54,95.5 50,95.5 C46,95.5 42.5,93 42.5,89 C42.5,85.5 45,82 50,82Z`,
    details: `M50,20 L50,60`,
  },
  couronne: {
    label: 'La Couronne',
    d: `M18,72 L18,44 L32,56 L40,30 L50,46 L60,30 L68,56 L82,44 L82,72Z
        M15,72 L85,72 L85,84 L15,84Z`,
    gems: [[50, 78, 4.2, '#b8331f'], [32, 78, 3.2, '#2b4f8c'], [68, 78, 3.2, '#2b4f8c']],
    balls: [[18, 40, 4.4], [40, 26, 4.4], [60, 26, 4.4], [82, 40, 4.4], [50, 42, 3.4]],
    details: `M22,62 L78,62`,
  },
  roue: {
    label: 'La Roue de Fortune',
    d: `M50,10 A40,40 0 1 0 50.01,10Z M50,22 A28,28 0 1 1 49.99,22Z`,
    spokes: true,
  },
  calice: {
    label: 'Le Calice',
    d: `M26,16 L74,16 C74,40 64,52 50,54 C36,52 26,40 26,16Z
        M46,54 L54,54 L54,62 C58,63 58,69 54,70 L54,78 L46,78 L46,70 C42,69 42,63 46,62Z
        M50,77 C62,77 72,82 74,90 L26,90 C28,82 38,77 50,77Z`,
    details: `M30,24 L70,24`,
  },
  tour: {
    label: 'La Tour',
    d: `M24,92 L28,34 L72,34 L76,92Z
        M22,34 L22,18 L31,18 L31,25 L40,25 L40,18 L48,18 L48,25 L56,25 L56,18 L64,18 L64,25 L69,25 L69,18 L78,18 L78,34Z`,
    holes: `M42,92 L42,72 C42,64 58,64 58,72 L58,92Z M46,44 L54,44 L54,56 L46,56Z`,
  },
  heaume: {
    label: 'Le Heaume',
    d: `M24,88 L24,40 C24,20 36,10 50,10 C64,10 76,20 76,40 L76,88 C66,92 34,92 24,88Z`,
    holes: `M28,46 L47,46 L47,51 L28,51Z M53,46 L72,46 L72,51 L53,51Z`,
    details: `M50,12 L50,88 M36,64 L40,64 M36,70 L40,70 M36,76 L40,76 M60,64 L64,64 M60,70 L64,70 M60,76 L64,76`,
  },
};

function spokes() {
  let s = '';
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI / 4) * k;
    s += `M${50 + 10 * Math.cos(a)},${50 + 10 * Math.sin(a)} L${50 + 28 * Math.cos(a)},${50 + 28 * Math.sin(a)} `;
  }
  return s;
}

/** Figure peinte : fond (selon le style), figure, rehauts, usure. */
export function illum(name, style, cls = '') {
  const f = FIGURES[name];
  const id = `il${uid++}`;
  const fig = style.figure; // couleur de la figure
  const knobs =
    f.spokes
      ? Array.from({ length: 8 }, (_, k) => {
          const a = (Math.PI / 4) * k + Math.PI / 8;
          return `<circle cx="${50 + 44 * Math.cos(a)}" cy="${50 + 44 * Math.sin(a)}" r="4.2"/>`;
        }).join('') + `<circle cx="50" cy="50" r="10"/>`
      : '';
  const body = `<path d="${f.d}${f.holes ? ' ' + f.holes : ''}" fill-rule="evenodd"/>${knobs}${
    f.balls ? f.balls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') : ''
  }`;
  const figure = `
    <g fill="${fig}" stroke="#14100c" stroke-width="2.4" stroke-linejoin="round">${body}</g>
    ${f.spokes ? `<path d="${spokes()}" stroke="#14100c" stroke-width="7" stroke-linecap="round"/><path d="${spokes()}" stroke="${style.spoke ?? fig}" stroke-width="3.6" stroke-linecap="round"/>` : ''}
    <g clip-path="url(#${id}f)"><g transform="translate(1.6,1.8)" fill="none" stroke="#fffaf0" stroke-width="1.6" opacity="0.75">${body}</g></g>
    ${f.details ? `<path d="${f.details}" stroke="#14100c" stroke-width="1.6" fill="none" opacity="0.75"/>` : ''}
    ${f.gems ? f.gems.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#14100c" stroke-width="1.3"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#fff" opacity="0.8"/>`).join('') : ''}`;
  return `<svg class="illum ${cls}" viewBox="0 0 120 120" aria-label="${f.label}">
    <defs>
      <clipPath id="${id}f"><path d="${f.d}"/>${knobs}</clipPath>
      <clipPath id="${id}g">${style.shape === 'round' ? '<circle cx="60" cy="60" r="52"/>' : '<rect x="10" y="10" width="100" height="100" rx="3"/>'}</clipPath>
    </defs>
    ${style.frameBack}
    <g clip-path="url(#${id}g)">
      ${style.ground}
      <g filter="url(#${style.wear ?? 'chips'})">
        <g transform="translate(10,10)">${figure}</g>
      </g>
    </g>
    ${style.frame}
  </svg>`;
}

/** Fonds et cadres des enluminures, par proposition. */
export const ILLUM = {
  a: {
    figure: '#2b4f8c',
    spoke: '#b8331f',
    ground: `<rect x="10" y="10" width="100" height="100" fill="#6e2a14"/>
      <rect x="10" y="10" width="100" height="100" fill="url(#gold-tex)" filter="url(#chips-gold)"/>
      <g fill="none" stroke="#7a4f12" stroke-width="0.9" opacity="0.55">${Array.from({ length: 9 }, (_, k) => `<circle cx="${10 + k * 12.5}" cy="14" r="1.6"/><circle cx="${10 + k * 12.5}" cy="106" r="1.6"/>`).join('')}</g>`,
    frameBack: '',
    frame: `<rect x="10" y="10" width="100" height="100" rx="3" fill="none" stroke="#14100c" stroke-width="3"/>
      <rect x="14.5" y="14.5" width="91" height="91" fill="none" stroke="#b8331f" stroke-width="1.6" opacity="0.85"/>`,
  },
  b: {
    figure: 'url(#gold-tex)',
    spoke: '#e3c46a',
    ground: `<rect x="10" y="10" width="50" height="50" fill="#2b4f8c"/><rect x="60" y="60" width="50" height="50" fill="#2b4f8c"/>
      <rect x="60" y="10" width="50" height="50" fill="#a9341f"/><rect x="10" y="60" width="50" height="50" fill="#a9341f"/>
      <rect x="10" y="10" width="100" height="100" fill="url(#filigree)"/>`,
    frameBack: `<rect x="4" y="4" width="112" height="112" rx="4" fill="url(#gold-tex)" stroke="#14100c" stroke-width="2.4"/>`,
    frame: `<rect x="10" y="10" width="100" height="100" rx="3" fill="none" stroke="#14100c" stroke-width="2.4"/>`,
  },
  c: {
    shape: 'round',
    figure: 'url(#gold-tex)',
    spoke: '#e3c46a',
    ground: `<circle cx="60" cy="60" r="52" fill="url(#oxblood)"/><circle cx="60" cy="60" r="52" fill="url(#filigree)" opacity="0.5"/>`,
    frameBack: `<circle cx="60" cy="60" r="58" fill="#14100c"/>`,
    frame: `<circle cx="60" cy="60" r="52" fill="none" stroke="url(#gold-tex)" stroke-width="3.2"/>
      ${Array.from({ length: 24 }, (_, k) => {
        const a = (Math.PI / 12) * k;
        return `<circle cx="${60 + 55.5 * Math.cos(a)}" cy="${60 + 55.5 * Math.sin(a)}" r="1.9" fill="#e3c46a"/>`;
      }).join('')}`,
  },
};

/** Définitions communes (textures, usure, verre). */
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <pattern id="gold-tex" patternUnits="userSpaceOnUse" width="90" height="90"><image href="tex/gold.jpg" width="90" height="90"/></pattern>
  <pattern id="marble-tex" patternUnits="userSpaceOnUse" width="170" height="170" patternTransform="rotate(-18)"><image href="tex/marble.jpg" width="170" height="170"/></pattern>
  <radialGradient id="d-noir" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#3a3632"/><stop offset="0.6" stop-color="#1c1a18"/><stop offset="1" stop-color="#0d0c0b"/></radialGradient>
  <radialGradient id="d-ivoire" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#fbf4e2"/><stop offset="0.7" stop-color="#e8dcc0"/><stop offset="1" stop-color="#cdbb94"/></radialGradient>
  <radialGradient id="d-violet" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#7b4fa6"/><stop offset="0.65" stop-color="#4c2a72"/><stop offset="1" stop-color="#2c1646"/></radialGradient>
  <radialGradient id="d-jaune" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#f6d65a"/><stop offset="0.65" stop-color="#dcae25"/><stop offset="1" stop-color="#a87912"/></radialGradient>
  <linearGradient id="bevel" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.18" stop-color="#fff" stop-opacity="0.05"/>
    <stop offset="0.8" stop-color="#000" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/>
  </linearGradient>
  <radialGradient id="pip-hollow" cx="40%" cy="38%" r="62%"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="0.55" stop-color="#000" stop-opacity="0.08"/><stop offset="0.8" stop-color="#fff" stop-opacity="0.0"/><stop offset="1" stop-color="#fff" stop-opacity="0.35"/></radialGradient>
  <radialGradient id="glass-body" cx="38%" cy="30%" r="90%">
    <stop offset="0" stop-color="#7fe0a2" stop-opacity="0.62"/><stop offset="0.55" stop-color="#239a58" stop-opacity="0.55"/><stop offset="1" stop-color="#0c5a30" stop-opacity="0.78"/>
  </radialGradient>
  <linearGradient id="glass-depth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#003a18" stop-opacity="0.35"/></linearGradient>
  <filter id="glass-blur"><feGaussianBlur stdDeviation="1.6"/></filter>
  <radialGradient id="oxblood" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#7a1e1a"/><stop offset="1" stop-color="#3a0c0b"/></radialGradient>
  <pattern id="filigree" patternUnits="userSpaceOnUse" width="12" height="12">
    <circle cx="3" cy="3" r="0.9" fill="#fff" opacity="0.75"/><circle cx="9" cy="9" r="0.9" fill="#fff" opacity="0.75"/>
    <path d="M6,0 C8,3 4,3 6,6 C8,9 4,9 6,12" stroke="#fff" stroke-width="0.5" fill="none" opacity="0.45"/>
  </pattern>
  <pattern id="scuffs" patternUnits="userSpaceOnUse" width="100" height="100">
    <path d="M12,70 l18,-5 M60,18 l14,6 M70,80 l10,-12 M20,30 l6,10 M44,88 l20,-2" stroke="#fff" stroke-width="0.7" opacity="0.35"/>
    <path d="M30,50 l12,-3 M76,46 l4,12" stroke="#000" stroke-width="0.6" opacity="0.3"/>
  </pattern>
  <filter id="wear" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="9" result="t2"/>
    <feColorMatrix in="t2" type="matrix" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.88  14 0 0 0 -10.2" result="spots0"/>
    <feComponentTransfer in="spots0" result="spots"><feFuncA type="linear" slope="0.3"/></feComponentTransfer/>
    <feComposite in="spots" in2="d" operator="in" result="sp"/>
    <feMerge><feMergeNode in="d"/><feMergeNode in="sp"/></feMerge>
  </filter>
  <filter id="chips" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="3" seed="2" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -16 0 0 0 11.6" result="m"/>
    <feComposite in="SourceGraphic" in2="m" operator="in"/>
  </filter>
  <filter id="chips-gold" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="4" seed="6" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -14 0 0 0 10.6" result="m"/>
    <feComposite in="SourceGraphic" in2="m" operator="in"/>
  </filter>
</defs></svg>`;
