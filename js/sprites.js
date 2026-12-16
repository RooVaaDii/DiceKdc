// Sprites V2 : géométrie en données (pas de logique d'affichage).
//
// Origine des valeurs :
//   - tailles : img/v2/manifest.json (écrit par tools/assets/optimize.cjs) ;
//   - slices 9-slice, rectangles de texte, encres, zones de jeu : KCDICE/v2/sprites/manifest-{a,b,c}.json ;
//   - placements « scène » (px de la scène 1672 × 941) et slices propres au CSS : prototype v2/desktop
//     (css/desktop.css, js/app.js) et v2/mobile (css/mobile.css).
// Les chemins sont relatifs à la racine du site (index.html). Depuis css/, préfixer « ../ ».
// Contrôle mécanique : node tools/assets/gen-precache.cjs --check (chemins présents, tailles conformes).

export const DIR = 'img/v2/';

/** Scène « wide » du prototype desktop. */
export const SCENE = {
  w: 1672,
  h: 941,
  maxWidthHiDpi: 1672, // >= 1,5 dppx (PLAN 2.1)
  maxWidthLoDpi: 2090,
  bgContent: [54, 202, 1564, 706], // manifest-b, bg-desktop « content »
};

/** Fond portrait : zone utile peinte (manifest-b, bg-mobile « content »). */
export const MOBILE_BG = { content: [56, 172, 828, 1470] };

/** Tous les sprites livrés : chemin, taille native du fichier livré (px). */
export const SPRITES = {
  // fonds
  'bg-desktop': { src: 'img/v2/bg-desktop.webp', w: 1672, h: 941 },
  'bg-mobile': { src: 'img/v2/bg-mobile.webp', w: 941, h: 1672 },
  // tapis
  'mat-velvet-landscape': { src: 'img/v2/mat-velvet-landscape.webp', w: 1672, h: 941 },
  'mat-velvet-portrait': { src: 'img/v2/mat-velvet-portrait.webp', w: 1024, h: 1536 },
  // panneau joueur (planche C, posé à 1:1 au plus — amendement 1)
  'player-panel-clean': { src: 'img/v2/player-panel-clean.webp', w: 260, h: 793 },
  'player-panel-bg': { src: 'img/v2/player-panel-bg.webp', w: 226, h: 788 },
  'player-portrait': { src: 'img/v2/player-portrait.webp', w: 290, h: 254 },
  'player-ribbon': { src: 'img/v2/player-ribbon.webp', w: 344, h: 86 },
  'player-tag': { src: 'img/v2/player-tag.webp', w: 278, h: 82 },
  'player-vignette': { src: 'img/v2/player-vignette.webp', w: 196, h: 169 },
  'player-separator': { src: 'img/v2/player-separator.webp', w: 186, h: 20 },
  'player-rinceau': { src: 'img/v2/player-rinceau.webp', w: 107, h: 132 },
  // barème
  'score-panel-bg': { src: 'img/v2/score-panel-bg.webp', w: 340, h: 775 },
  'score-herald': { src: 'img/v2/score-herald.webp', w: 193, h: 222 },
  'score-lettrine': { src: 'img/v2/score-lettrine.webp', w: 126, h: 123 },
  'score-title': { src: 'img/v2/score-title.webp', w: 156, h: 75 },
  'score-ornament-top': { src: 'img/v2/score-ornament-top.webp', w: 221, h: 102 },
  'score-separator': { src: 'img/v2/score-separator.webp', w: 128, h: 27 },
  // plaques
  'plate-blue-long': { src: 'img/v2/plate-blue-long.webp', w: 642, h: 169 },
  'plate-brown-long': { src: 'img/v2/plate-brown-long.webp', w: 546, h: 106 },
  'plate-parchment-long': { src: 'img/v2/plate-parchment-long.webp', w: 529, h: 107 },
  'plate-brown': { src: 'img/v2/plate-brown.webp', w: 266, h: 95 },
  'plate-gray': { src: 'img/v2/plate-gray.webp', w: 261, h: 95 },
  // navigation
  'nav-tab-active': { src: 'img/v2/nav-tab-active.webp', w: 182, h: 151 },
  'nav-tab-inactive': { src: 'img/v2/nav-tab-inactive.webp', w: 200, h: 254 },
  'nav-column-full': { src: 'img/v2/nav-column-full.webp', w: 64, h: 251 },
  'nav-pointer': { src: 'img/v2/nav-pointer.webp', w: 144, h: 45 },
  // cadres
  'frame-parchment': { src: 'img/v2/frame-parchment.webp', w: 162, h: 165 },
  'frame-dark': { src: 'img/v2/frame-dark.webp', w: 195, h: 167 },
  'ribbon-parchment': { src: 'img/v2/ribbon-parchment.webp', w: 267, h: 89 },
  'swatch-brown': { src: 'img/v2/swatch-brown.webp', w: 115, h: 116 },
  // écus
  'shield-active-glow': { src: 'img/v2/shield-active-glow.webp', w: 121, h: 141 },
  'shield-blue-fleur': { src: 'img/v2/shield-blue-fleur.webp', w: 93, h: 122 },
  'shield-red-lion': { src: 'img/v2/shield-red-lion.webp', w: 88, h: 122 },
  'shield-stripes': { src: 'img/v2/shield-stripes.webp', w: 82, h: 122 },
  'shield-tower': { src: 'img/v2/shield-tower.webp', w: 85, h: 125 },
  'shield-eagle': { src: 'img/v2/shield-eagle.webp', w: 87, h: 124 },
  'shield-checker': { src: 'img/v2/shield-checker.webp', w: 85, h: 125 },
  'shield-disabled': { src: 'img/v2/shield-disabled.webp', w: 88, h: 113 },
  // gains
  'gain-250': { src: 'img/v2/gain-250.webp', w: 691, h: 207 },
  'gain-500': { src: 'img/v2/gain-500.webp', w: 694, h: 212 },
  'gain-1000': { src: 'img/v2/gain-1000.webp', w: 696, h: 223 },
  'gain-1500': { src: 'img/v2/gain-1500.webp', w: 697, h: 289 },
  'gain-3000': { src: 'img/v2/gain-3000.webp', w: 702, h: 330 },
  // faces de dés 2D (400 -> 192)
  'die-face-bone': { src: 'img/v2/die-face-bone.webp', w: 192, h: 192 },
  'die-face-marble': { src: 'img/v2/die-face-marble.webp', w: 192, h: 192 },
  'die-face-obsidian': { src: 'img/v2/die-face-obsidian.webp', w: 192, h: 192 },
  'die-face-amber': { src: 'img/v2/die-face-amber.webp', w: 192, h: 192 },
  // icônes et ornements
  'ico-dice': { src: 'img/v2/ico-dice.webp', w: 112, h: 111 },
  'ico-swords': { src: 'img/v2/ico-swords.webp', w: 104, h: 98 },
  'ico-chart': { src: 'img/v2/ico-chart.webp', w: 102, h: 86 },
  'ico-book': { src: 'img/v2/ico-book.webp', w: 132, h: 96 },
  'ico-check': { src: 'img/v2/ico-check.webp', w: 93, h: 75 },
  'ico-undo': { src: 'img/v2/ico-undo.webp', w: 81, h: 82 },
  'ico-close': { src: 'img/v2/ico-close.webp', w: 70, h: 69 },
  'ico-scroll': { src: 'img/v2/ico-scroll.webp', w: 95, h: 99 },
  'ico-trophy': { src: 'img/v2/ico-trophy.webp', w: 107, h: 104 },
  'ico-star': { src: 'img/v2/ico-star.webp', w: 87, h: 84 },
  'ornament-star': { src: 'img/v2/ornament-star.webp', w: 34, h: 35 },
  'ornament-fleur': { src: 'img/v2/ornament-fleur.webp', w: 36, h: 49 },
  // texture tuilée (246 × 356) : feuilles et panneaux parchemin, posée à native/2 sur mobile
  parchment: { src: 'img/v2/parchment.webp', w: 246, h: 356 },
  // icônes des pouvoirs (tools/assets/extract-powers.cjs) : 192 × 192, transparentes, voir powerIcon()
  ...Object.fromEntries(
    ['forgeron', 'percepteur', 'mendiant', 'prieur', 'menestrel', 'fortune', 'ange',
      'alchimiste', 'porte', 'tricheur', 'usurier', 'chevalier', 'voleur',
      'heraut', 'plombe', 'fou', 'sorciere',
      'jumeau', 'seigneur', 'mage', 'dragon']
      .map((id) => [`pw-${id}`, { src: `img/v2/pw-${id}.webp`, w: 192, h: 192 }]),
  ),
};

/**
 * 9-slice : slice = [haut, droite, bas, gauche] en px du sprite (border-image-slice).
 * fill : le centre est peint (mot-clé fill). wide : largeurs de bordure posées dans la scène desktop
 * (px de scène, même ordre) ; mobile : largeurs posées dans le prototype mobile (px CSS) quand elles
 * diffèrent. origin : « manifest » (planche) ou « css » (valeur propre au prototype).
 */
export const SLICES = {
  'plate-blue-long': { slice: [83, 72, 84, 72], fill: true, wide: [41.3, 35.8, 41.8, 35.8], origin: 'manifest',
    note: 'hauteur fixe ; mobile : bordures = 60px × slice / 169' },
  'plate-brown-long': { slice: [34, 34, 34, 34], fill: true, wide: [20, 20, 20, 20], origin: 'manifest' },
  'plate-parchment-long': { slice: [34, 34, 34, 34], fill: true, wide: [14, 14, 14, 14], mobile: [12, 12, 12, 12], origin: 'manifest' },
  'plate-brown': { slice: [28, 28, 28, 28], fill: true, wide: [18, 18, 18, 18], mobile: [10, 10, 10, 10], origin: 'manifest' },
  'plate-gray': { slice: [28, 28, 28, 28], fill: true, wide: [18, 18, 18, 18], mobile: [10, 10, 10, 10], origin: 'manifest' },
  'swatch-brown': { slice: [24, 24, 24, 24], fill: true, wide: [16, 16, 16, 16], mobile: [7, 7, 7, 7], origin: 'manifest' },
  'nav-tab-active': { slice: [64, 18, 16, 18], fill: true, wide: [54.4, 15.3, 13.6, 15.3], origin: 'manifest' },
  'nav-tab-inactive': { slice: [156, 12, 58, 12], fill: true, wide: [132.6, 10.2, 49.3, 10.2], origin: 'manifest',
    note: 'étirement vertical seulement' },
  'nav-column-full': { slice: [80, 0, 72, 0], fill: true, wide: [68, 0, 61, 0], origin: 'css' },
  'frame-parchment': { slice: [28, 28, 28, 28], fill: false, wide: [22, 22, 22, 22], mobile: [14, 14, 14, 14], origin: 'manifest' },
  'frame-dark': { slice: [44, 44, 44, 44], fill: true, mobile: [13, 13, 13, 13], origin: 'manifest' },
  'ribbon-parchment': { slice: [0, 64, 0, 64], fill: true, wide: [0, 44.6, 0, 44.6], mobile: [0, 21.5, 0, 21.5], origin: 'manifest',
    note: '3-slice horizontal, hauteur fixe 62 px de scène' },
  'score-panel-bg': { slice: [118, 24, 357, 24], fill: true, repeat: 'stretch round', origin: 'manifest',
    note: 'haut = ornement, bas = fleurs + herbe ; seule la bande unie s’étire (round)' },
  'bg-mobile': { slice: [220, 44, 100, 44], fill: true, origin: 'css', note: 'mobile : bordures = slice × --k' },
  'mat-velvet-portrait': { slice: [252, 167, 298, 167], fill: false, origin: 'css', note: 'mobile : bordures = slice × --s' },
};

/** Tapis : zone de jeu [x, y, l, h] en px du sprite (manifest-b). */
export const MATS = {
  landscape: {
    sprite: 'mat-velvet-landscape',
    playArea: [230, 201, 1208, 518],
    wide: { box: { x: 456, y: 278, w: 760, h: 428 }, from: { x: 836, y: 690 } }, // px de scène (proto desktop)
  },
  portrait: {
    sprite: 'mat-velvet-portrait',
    playArea: [167, 252, 690, 986],
  },
};

/** Emplacements des dés gardés, scène desktop (proto app.js). */
export const SLOTS_WIDE = { centersX: [606, 698, 790, 882, 974, 1066], centerY: 753.3, die: 54, box: 76 };

/**
 * Gains : un panneau par palier de BANK_TIERS (js/fx.js), dans l'ordre (index = palier).
 * label = face plate du cartouche [x, y, l, h] en px du sprite (proto desktop app.js) ;
 * labelRect = rectangle du manifest-c ; fsH = hauteur qui fixe le corps (font-size = fsH × GAIN_W / w × 0,7 px de scène) ;
 * ink = encre du chiffre. gain-750 n'est pas livré (5 paliers).
 */
export const GAIN_W = 540; // largeur posée, px de scène
export const GAINS = [
  { tier: 0, sprite: 'gain-250', label: [240, 144, 210, 44], labelRect: [250, 142, 191, 48], fsH: 48, ink: '#1c0d05' },
  { tier: 1, sprite: 'gain-500', label: [239, 150, 210, 43], labelRect: [249, 147, 190, 48], fsH: 48, ink: '#180b04' },
  { tier: 2, sprite: 'gain-1000', label: [236, 160, 215, 44], labelRect: [246, 157, 197, 49], fsH: 49, ink: '#190b05' },
  { tier: 3, sprite: 'gain-1500', label: [232, 216, 229, 50], labelRect: [242, 213, 210, 56], fsH: 56, ink: '#1c0c04' },
  { tier: 4, sprite: 'gain-3000', label: [221, 253, 253.5, 53], labelRect: [231, 249, 235, 61], fsH: 61, ink: '#1a0b04' },
];

/** Écus : index = crête du profil (0–5, défaut par siège). */
export const SHIELDS = [
  'shield-blue-fleur',
  'shield-red-lion',
  'shield-stripes',
  'shield-tower',
  'shield-eagle',
  'shield-checker',
];
export const SHIELD_ACTIVE = 'shield-active-glow';
export const SHIELD_DISABLED = 'shield-disabled';

/**
 * Faces de dés 2D (sans pastilles : elles sont dessinées en CSS).
 * Géométrie en fractions du sprite (manifest-c « dice ») :
 * pip.cx/cy = centre, pip.r = rayon, pip.d = écart centre -> pastille d'angle (faceInner.w / 2 − 1,25 × r).
 */
export const DICE_FACES = {
  bone: { sprite: 'die-face-bone', pip: { color: '#18140e', cx: 0.502, cy: 0.49, r: 0.0878, d: 0.212 }, faceInner: [0.1807, 0.1683, 0.6436, 0.6436], relief: 'creux' },
  marble: { sprite: 'die-face-marble', pip: { color: '#151411', cx: 0.5061, cy: 0.4938, r: 0.1008, d: 0.2104 }, faceInner: [0.1693, 0.1579, 0.6728, 0.6728], relief: 'creux' },
  obsidian: { sprite: 'die-face-obsidian', pip: { color: '#b27523', cx: 0.514, cy: 0.511, r: 0.0978, d: 0.2099 }, faceInner: [0.1823, 0.1799, 0.6643, 0.6643], relief: 'doré' },
  amber: { sprite: 'die-face-amber', pip: { color: '#16120c', cx: 0.5045, cy: 0.4982, r: 0.0889, d: 0.2138 }, faceInner: [0.1787, 0.1739, 0.6498, 0.6498], relief: 'creux' },
};

/**
 * Panneau joueur, planche C (manifest-c). Rectangles [x, y, l, h] en px du sprite.
 * La composition finale de la colonne gauche est reprise du prototype à l'intégration.
 */
export const PLAYER = {
  panel: {
    sprite: 'player-panel-clean',
    nameRect: [51, 450, 142, 32], nameInk: '#040202', // texte du bandeau effacé dans le sprite
    valueRect: [123, 501, 93, 38], valueInk: '#f9e199', // valeur de l'étiquette effacée
    ribbonRect: [16, 444, 230, 64],
    tagRect: [33, 486, 196, 63],
    // colonne de séparation du proto (moitié droite du sprite, doublée en miroir), état du proto au 16/12
    pillar: { slice: [40, 3.5, 700, 237.5], wide: [40, 0, 700, 0], repeat: 'stretch round', origin: 'css' },
  },
  bg: { sprite: 'player-panel-bg' },
  portrait: { sprite: 'player-portrait' },
  ribbon: { sprite: 'player-ribbon', textRect: [59, 14, 226, 42] },
  tag: { sprite: 'player-tag', valueRect: [93, 12, 168, 61] },
  vignette: { sprite: 'player-vignette' },
  separator: { sprite: 'player-separator' },
  wideBay: { x: 34, y: 30, w: 338, h: 881 }, // travée gauche, px de scène
};

/** Barème (manifest-c) : contentRect [x, y, l, h] en px du sprite. */
export const SCORE = {
  panel: { sprite: 'score-panel-bg', contentRect: [28, 118, 284, 296] },
  wideBay: { x: 1296, y: 30, w: 340, h: 881 },
};

/** Icônes par rôle. */
export const ICONS = {
  jouer: 'ico-dice',
  table: 'ico-swords',
  classement: 'ico-chart',
  regles: 'ico-book',
  check: 'ico-check',
  undo: 'ico-undo',
  close: 'ico-close',
  scroll: 'ico-scroll',
  trophy: 'ico-trophy',
  star: 'ico-star',
};

/** Chemin d'un sprite ; base = préfixe (« ../ » depuis une feuille de style). */
export function spriteUrl(name, base = '') {
  const s = SPRITES[name];
  if (!s) throw new Error(`sprite inconnu : ${name}`);
  return base + s.src;
}

/**
 * Icônes des pouvoirs : id = clé de POWERS (js/powers.js), « porte » = Le Trèfle.
 * Toile carrée transparente de powerIconSize px, icône centrée à sa taille native sur la planche
 * (réduite seulement si elle dépassait 184 px : héraut, plombé, fou, sorcière, jumeau, seigneur, mage,
 * dragon). Règle de netteté : ne pas l'afficher au-delà de powerIconSize / 2 px CSS (96 px).
 */
export const powerIconSize = 192;

/** Chemin de l'icône d'un pouvoir ; base = préfixe (« ../ » depuis une feuille de style). */
export function powerIcon(id, base = '') {
  return spriteUrl(`pw-${id}`, base);
}
