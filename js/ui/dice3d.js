// Lancer en 3D : three.js pour l'image, cannon-es pour la physique (js/vendor/dice3d-lib.js, tools/vendor/dice3d-lib.mjs).
//
// Les dés de l'app restent des éléments HTML (morph, sélection, dés gardés) : pendant un lancer, ils sont masqués
// et un calque WebGL au-dessus du tapis fait rouler de vrais cubes jusqu'aux faces tirées. À l'arrêt, chaque dé
// HTML est posé, invisible, exactement sur son cube (position et angle) : on touche le cube, on touche le dé.
//
// Le lancer est simulé d'avance (pas fixe), puis rejoué : la face du dessus de chaque cube est connue avant
// l'image ; on tourne alors l'habillage du cube (pas sa physique) pour que cette face porte la valeur tirée.
// Un lancer où un dé finit penché (calé sur un autre) ou hors du tapis est recommencé avec un autre tirage.
//
// API : preload() → Promise<bool>   charge la bibliothèque, monte le calque (WebGL requis, sinon reste à 'off')
//       ready()                     3D utilisable
//       throwDice(key, zoneEl, dice:[{c, v, style, mark}], size) → Promise<bool>  lancer ; false si remplacé ou raté
//       placed(key) → Map c -> {x, y, rot} | null   places à l'arrêt (fractions de la zone, degrés)
//       flying(key)                 lancer en cours pour cette clé
//       shows(key, c, v)            le cube de c (face v) est sur le tapis : le dé HTML reste invisible
//       sync(key, zoneEl, dice)     un dé revenu sur le tapis (repris du côté) y retombe à sa place ; un dé dont
//                                   la face a changé (pouvoir) saute et se retourne ; → Set des c montrés en 3D
//       prune(key, keep:Set<c>)     retire de la 3D les cubes qui ne sont plus montrés
//       clear()                     vide le tapis 3D ; timeLeft() : ms restantes du lancer en cours

const LIB = new URL('../vendor/dice3d-lib.js', import.meta.url).href;
const SAFETY_MS = 9000;
/** Pas d'horloge du lancer, au plus, entre deux images : un écran qui se fige un instant (textures des dés, rendu
 *  de l'écran) met le vol en pause au lieu de le sauter. Sans cette borne, le téléphone montrait les dés déjà posés. */
const MAX_DT = 50;

let phase = 'idle'; // idle | loading | ready | off
let loading = null;
let T = null; // bibliothèque (three + cannon)
let layer = null;
let renderer = null;
let scene = null;
let camera = null;
let geo = null;
let hullGeo = null;
let shadowGeo = null;
let shadowTex = null;
let toon = null;
let token = 0;
let inFlight = null; // clé du lancer en cours
let throws = 0;
let shownKey = null; // clé des cubes posés
const cubes = new Map(); // c -> { c, v, style, mark, root, mesh, shadow, anim }
let landed = null; // { key, at: Map }
let onReset = null;
let view = null; // { W, H, Z, bounds, px, hit }
let raf = 0;
let play = null; // { frames, order, t0, dur, resolve }


// 3D abandonnée (6 essais ratés) : les dés de l'app passent en 2D, et y restent pendant les nouveaux essais
// (toutes les 20 s) ; seul un essai réussi les remet en 3D. Jamais d'aller-retour 2D / caché.
let gaveUp = false;

export const ready = () => phase === 'ready';
/** La 3D est (ou sera) disponible : les dés de l'app ne s'affichent alors jamais en 2D. */
export const usable = () => !gaveUp;

/** État affiché sur <html data-dice3d="loading|on|off"> : css/app.css cache tout dé 2D du tapis tant que ce
 *  n'est pas « off », quel que soit le rendu en cours (garde-fou indépendant des classes de la zone). */
function mark() {
  const v = gaveUp ? 'off' : phase === 'ready' ? 'on' : 'loading';
  if (document.documentElement.dataset.dice3d !== v) document.documentElement.dataset.dice3d = v;
}
mark();
export const flying = (key) => inFlight !== null && inFlight === key;
/** Heure (Date.now) où le lancer en cours aura fini de rouler ; 0 sans lancer. Le vol est calculé d'avance. */
export function landsAt() {
  if (!play) return 0;
  const left = (play.frames.length - 1) * STEP * REC * 1000 - play.clock;
  return Date.now() + Math.max(0, left);
}
export const placed = (key) => (landed && landed.key === key ? landed.at : null);
export const shows = (key, c, v) => shownKey === key && cubes.get(c)?.v === v;
export const timeLeft = () => (play ? Math.max(0, play.dur - play.clock) : 0);
/** Un lancer est en vol (il peut durer plus que prévu si l'écran se fige : voir MAX_DT). */
export const rolling = () => !!play;

/** Appelé quand la 3D est vidée d'elle-même (taille de l'écran changée) : l'app redessine ses dés. */
export function onCleared(fn) {
  onReset = fn;
}

/* ------------------------------------------------------------------ */
/* Habillage : faces dessinées comme les dés HTML (js/ui/die.js)        */
/* ------------------------------------------------------------------ */

// Valeur portée par chaque face de la géométrie (ordre des groupes de BoxGeometry : +x, -x, +y, -y, +z, -z).
const FACE_VALUE = [2, 5, 1, 6, 3, 4];
const NORMALS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// Matières (css/app.css : .die, .m-obsidian, .m-marble, .m-amber)
const LOOK = {
  bone: { face: ['#fbf3e3', '#f4e5cb', '#e6d1ad'], pip: '#3b1a12', rim: '#3b1a12' },
  obsidian: { face: ['#4b4046', '#1d181b', '#0d0a0c'], pip: ['#f6df98', '#c4973f', '#8f6a26'], rim: '#0d0a0c', icon: 0.4 },
  marble: { face: ['#d4d2d7', '#a3a1a7', '#85838a'], pip: '#1c181b', rim: '#2c272b', veins: true, icon: 0.3 },
  amber: { face: ['#ffe27a', '#f2c41b', '#d6a00c'], pip: '#17121a', rim: '#3b1a12', icon: 0.3 },
};

let iconPaths = null; // id -> [d]
async function loadIcons() {
  if (iconPaths) return;
  try {
    const { powerIcon, POWER_ICONS } = await import('./power-icons.js');
    iconPaths = {};
    for (const id of POWER_ICONS ?? []) iconPaths[id] = [...powerIcon(id).matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  } catch {
    iconPaths = {};
  }
}

/* Une face = une texture de 512 px (≈ 1,4 Mo sur la carte graphique, autant pour son dessin) ; une partie à pouvoirs
   en demande jusqu'à 132. On garde celles des dés à l'écran et une réserve des plus récentes, le reste est libéré. */
const texCache = new Map(); // clé -> texture, de la moins récemment demandée à la plus récente
const TEX_SPARE = 18; // trois dés à pouvoir : ceux du joueur d'avant
function faceTexture(style, mark, v) {
  const k = `${style}|${mark ?? ''}|${v}`;
  const known = texCache.get(k);
  if (known) {
    texCache.delete(k);
    texCache.set(k, known);
    return known;
  }
  const L = LOOK[style] ?? LOOK.bone;
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  // fond : léger dégradé de la matière (le haut gauche plus clair, comme les dés HTML)
  const bg = g.createRadialGradient(S * 0.28, S * 0.18, 0, S * 0.28, S * 0.18, S * 1.15);
  bg.addColorStop(0, L.face[0]);
  bg.addColorStop(0.5, L.face[1]);
  bg.addColorStop(1, L.face[2]);
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);
  if (L.veins) {
    g.save();
    g.lineCap = 'round';
    g.scale(S / 40, S / 40);
    for (const [d, c, w] of [
      ['M-2 9C8 5 12 15 21 12s14-9 21-5', 'rgba(241,239,242,.6)', 1.3],
      ['M-2 27c7-4 11 3 18 0s9-11 16-9 7 6 10 5', 'rgba(241,239,242,.5)', 0.9],
      ['M12 42c2-8 9-10 10-17s6-9 9-10', 'rgba(99,96,102,.55)', 0.8],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke(new Path2D(d));
    }
    g.restore();
  }
  // la zone plate de la face (les arrondis prennent ~10 % de chaque côté de l'image)
  const m = S * 0.1;
  const F = S - 2 * m;
  // emblème du pouvoir en filigrane sur toute la face (dés à pouvoir), les points par-dessus
  const ip = mark && iconPaths?.[mark];
  if (ip?.length) {
    g.save();
    g.globalAlpha = L.icon ?? 0.3;
    g.fillStyle = Array.isArray(L.pip) ? L.pip[1] : L.pip;
    const s = (F * 0.86) / 32;
    g.translate(m + F * 0.07, m + F * 0.07);
    g.scale(s, s);
    for (const d of ip) g.fill(new Path2D(d), 'evenodd');
    g.restore();
  }
  // face Joker (valeur 0, mode L'Ossuaire) : une étoile à cinq branches à la place des points
  if (v === 0) {
    const cx = S / 2;
    const cy = S / 2;
    const ro = F * 0.36;
    const ri = ro * 0.42;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? ri : ro;
      g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fillStyle = Array.isArray(L.pip) ? L.pip[1] : L.pip;
    g.fill();
  }
  // points : même grille que le dé HTML (3 × 3), bord franc, un creux en haut
  const pad = F * 0.1;
  const cell = (F - 2 * pad) / 3;
  const r = cell * 0.36;
  for (const p of PIPS[v] ?? []) {
    const cx = m + pad + cell * (p % 3) + cell / 2;
    const cy = m + pad + cell * ((p / 3) | 0) + cell / 2;
    if (Array.isArray(L.pip)) {
      const pg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 0, cx, cy, r);
      pg.addColorStop(0, L.pip[0]);
      pg.addColorStop(0.65, L.pip[1]);
      pg.addColorStop(1, L.pip[2]);
      g.fillStyle = pg;
    } else g.fillStyle = L.pip;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = r * 0.3;
    g.beginPath();
    g.arc(cx + r * 0.1, cy + r * 0.16, r, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
    g.restore();
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  texCache.set(k, tex);
  return tex;
}

function freeTexture(k, tex) {
  texCache.delete(k);
  tex.dispose();
  tex.image.width = tex.image.height = 0; // le dessin aussi, sans attendre le ramasse-miettes
}

/** Libère les textures au-delà de celles des cubes présents et de `spare` autres, les plus anciennes d'abord. */
function trimTextures(spare = TEX_SPARE) {
  const used = new Set();
  for (const cube of cubes.values()) for (const m of cube.mesh.material) used.add(m.map);
  let extra = -spare;
  for (const tex of texCache.values()) if (!used.has(tex)) extra++;
  for (const [k, tex] of texCache) {
    if (extra <= 0) break;
    if (used.has(tex)) continue;
    freeTexture(k, tex);
    extra--;
  }
}

/** Partie finie ou quittée : cubes et textures libérés (redessinés au prochain lancer). */
export function release() {
  if (phase !== 'ready') return;
  clear();
  trimTextures(0);
}

function makeShadowTex() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, 'rgba(48,10,4,.6)');
  gr.addColorStop(0.5, 'rgba(48,10,4,.3)');
  gr.addColorStop(1, 'rgba(48,10,4,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

function makeCube(c, v, style, mark) {
  const root = new T.Group();
  const mesh = new T.Mesh(
    geo,
    // Joker (v 0) : la face qui porterait le 1 porte l'étoile (skinFor la met en haut)
    FACE_VALUE.map((fv) => new T.MeshToonMaterial({ map: faceTexture(style, mark, v === 0 && fv === 1 ? 0 : fv), gradientMap: toon }))
  );
  // contour encre (coque retournée), comme le filet des dés HTML
  const hull = new T.Mesh(hullGeo, new T.MeshBasicMaterial({ color: (LOOK[style] ?? LOOK.bone).rim, side: T.BackSide }));
  hull.scale.setScalar(1.055);
  mesh.add(hull);
  root.add(mesh);
  const shadow = new T.Mesh(shadowGeo, new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(root, shadow);
  return { c, v, style, mark, root, mesh, shadow, anim: null };
}

function dropCube(cube) {
  scene.remove(cube.root, cube.shadow);
  cube.mesh.material.forEach((m) => m.dispose());
  cube.mesh.children[0]?.material.dispose();
  cube.shadow.material.dispose();
}

/** Ombre portée : sous le dé, décalée vers le bas à droite (lumière en haut à gauche), plus pâle et large en l'air. */
function placeShadow(cube) {
  const p = cube.root.position;
  const h = Math.max(0, p.y - 0.5);
  cube.shadow.position.set(p.x + 0.1 + h * 0.2, 0.002, p.z + 0.12 + h * 0.25);
  const s = 1 + h * 0.22;
  cube.shadow.scale.set(s, s, 1);
  cube.shadow.material.opacity = Math.max(0.12, 1 - h * 0.3);
}

/* ------------------------------------------------------------------ */
/* Calque, caméra, tapis                                                */
/* ------------------------------------------------------------------ */

/**
 * Charge la 3D. Un échec (réseau, contexte WebGL refusé un instant, appli qui revient de l'arrière-plan) ne
 * l'éteint pas : on réessaie, 6 fois en ~5 s ; seulement ensuite les dés de l'app s'affichent sans 3D.
 * Pendant ce temps, usable() reste vrai : jamais de dés 2D sur le tapis. Après l'abandon, un nouvel essai a
 * lieu toutes les 20 s, sans cacher les dés 2D ; s'il réussit, usable() redevient vrai.
 */
let offAt = 0;
export let lastError = '';
export function preload() {
  if (phase === 'ready') return Promise.resolve(true);
  if (phase === 'off' && Date.now() - offAt > 20000) phase = 'idle'; // nouvel essai, 20 s plus tard
  if (phase === 'off') return Promise.resolve(false);
  if (loading) return loading;
  phase = 'loading';
  const attempt = (k) =>
    tryLoad().then((ok) => (ok || k >= 5 ? ok : new Promise((r) => setTimeout(r, 400 + k * 250)).then(() => attempt(k + 1))));
  mark();
  loading = attempt(0).then((ok) => {
    phase = ok ? 'ready' : 'off';
    gaveUp = !ok;
    if (!ok) {
      loading = null;
      offAt = Date.now();
    } else setTimeout(warmUp, 0);
    mark();
    return ok;
  });
  return loading;
}

/**
 * Prépare le GPU avant le premier lancer : compile les trois programmes (faces, contour, ombre) et envoie
 * les textures d'un dé d'os. Sans cela, le premier lancer d'une partie fige l'écran le temps de la compilation
 * (≈ 350 ms sur un ordinateur, davantage sur un téléphone). Le dé d'essai n'est jamais dessiné ni libéré :
 * libérer ses matériaux supprimerait les programmes compilés, que les vrais dés réutilisent.
 */
let warm = null;
function warmUp() {
  if (warm || !renderer || !scene || !camera) return;
  try {
    warm = makeCube(-1, 1, 'bone', null);
    // hors du champ, au cas où un rendu passerait avant la fin de la compilation
    warm.root.position.set(0, -500, 0);
    warm.shadow.position.set(0, -500, 0);
    const textures = [...warm.mesh.material.map((m) => m.map), shadowTex];
    const compiled = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
    compiled
      .then(() => textures.forEach((t) => t.image.width && renderer.initTexture?.(t)))
      .catch(() => {})
      .finally(() => scene.remove(warm.root, warm.shadow));
  } catch (e) {
    console.warn('[dés 3D] préparation', e?.message ?? e);
    if (warm) scene.remove(warm.root, warm.shadow);
  }
}

let tries = 0;
function tryLoad() {
  // un import raté reste en échec pour toute la vie de la page (cache des modules) : chaque nouvel essai demande
  // une autre adresse (le service worker l'ignore : ignoreSearch) ; une fois chargée, la bibliothèque est gardée
  const lib = T ? Promise.resolve(T) : import(tries++ ? `${LIB}?essai=${tries}` : LIB);
  return Promise.all([lib, loadIcons()])
    .then(([lib]) => {
      T = lib;
      const probe = document.createElement('canvas');
      const pgl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!pgl) throw new Error('WebGL indisponible');
      pgl.getExtension('WEBGL_lose_context')?.loseContext(); // le contexte d'essai ne compte pas dans la limite du navigateur
      layer = document.createElement('div');
      layer.id = 'dice-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(pixelRatio(innerWidth, innerHeight));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.NoToneMapping;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      layer.appendChild(renderer.domElement);
      scene = new T.Scene();
      camera = new T.PerspectiveCamera(26, 1, 0.5, 600);
      scene.add(new T.HemisphereLight(0xfff6e6, 0x8a5a40, 1.15));
      const sun = new T.DirectionalLight(0xfff3e0, 2.2);
      sun.position.set(-4, 10, 3);
      scene.add(sun);
      // ombrage en trois aplats (dessin), comme les dés de la maquette
      toon = new T.DataTexture(new Uint8Array([165, 210, 255]), 3, 1, T.RedFormat);
      toon.minFilter = toon.magFilter = T.NearestFilter;
      toon.needsUpdate = true;
      geo = new T.RoundedBoxGeometry(1, 1, 1, 5, 0.17);
      hullGeo = new T.RoundedBoxGeometry(1, 1, 1, 3, 0.2);
      shadowGeo = new T.PlaneGeometry(1.9, 1.9);
      shadowTex = makeShadowTex();
      let last = `${innerWidth}x${innerHeight}`;
      addEventListener('resize', () => {
        const now = `${innerWidth}x${innerHeight}`;
        if (now === last) return;
        last = now;
        if (!cubes.size && !inFlight) return;
        // la vue change de taille (barre d'adresse, retour dans l'app, rotation) : on recadre la caméra sur la zone
        // sans toucher aux dés ; s'ils ne tiennent plus, on efface et l'app les repose (placeDice)
        if (!refit()) clear();
        onReset?.();
      });
      // contexte WebGL perdu (appli en arrière-plan, mémoire) : on le laisse revenir puis on redessine
      renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
      renderer.domElement.addEventListener('webglcontextrestored', () => draw());
      return true;
    })
    .catch((e) => {
      console.warn('[dés 3D]', e.message);
      lastError = String(e?.message ?? e);
      try {
        renderer?.dispose();
      } catch {}
      renderer = null;
      layer?.remove();
      layer = null;
      return false;
    });
}

/** Densité du rendu : celle de l'écran (3 au plus), plafonnée pour que le calque, de la taille de la fenêtre, reste
 *  sous 5 millions de pixels (grand écran en densité 2 : 3 840 × 2 160 sans plafond). Sans effet sur téléphone. */
const MAX_PIXELS = 5e6;
const pixelRatio = (W, H) => Math.min(3, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / Math.max(1, W * H)));

/** Recadre la vue sur la zone des dés après un changement de taille ; les dés posés gardent leur place sur le tapis. */
function refit() {
  const zoneEl = document.querySelector('[data-dice-zone]');
  if (!view || !zoneEl || !frame(zoneEl, view.px)) return false;
  // un dé posé hors du nouveau tapis (fenêtre rétrécie, palier changé) : on efface, l'app repose les dés dedans
  const b = view.bounds;
  if (!inFlight) for (const cube of cubes.values()) {
    const { x, z } = cube.root.position;
    if (x < b.x0 - 0.05 || x > b.x1 + 0.05 || z < b.z0 - 0.05 || z > b.z1 + 0.05) return false;
  }
  if (landed && !inFlight) for (const cube of cubes.values()) landed.at.set(cube.c, spotOf(cube));
  draw();
  return true;
}

/** Caméra au-dessus du tapis, un peu inclinée ; un dé posé au centre de la zone mesure `px` pixels. */
function frame(zoneEl, px, loose = false) {
  const W = innerWidth;
  const H = innerHeight;
  const Z = zoneEl.getBoundingClientRect();
  if (!Z.width || !Z.height) return null;
  const pr = pixelRatio(W, H);
  if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
  renderer.setSize(W, H, false);
  const tilt = (16 * Math.PI) / 180;
  const fov = (camera.fov * Math.PI) / 180;
  const dist = H / (2 * Math.tan(fov / 2) * px);
  camera.aspect = W / H;
  camera.position.set(0, 0.5 + dist * Math.cos(tilt), dist * Math.sin(tilt));
  camera.lookAt(0, 0.5, 0);
  // le centre de la zone sous l'axe de la caméra : décalage de la vue
  camera.setViewOffset(W, H, W / 2 - (Z.left + Z.width / 2), H / 2 - (Z.top + Z.height / 2), W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // coins de la zone ramenés sur le plan des centres des dés (y = 0,5) : le tapis en unités de dé
  const ray = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -0.5);
  const hit = (x, y) => {
    ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
    const p = new T.Vector3();
    return ray.ray.intersectPlane(plane, p) ? p : null;
  };
  const tl = hit(Z.left, Z.top);
  const tr = hit(Z.right, Z.top);
  const bl = hit(Z.left, Z.bottom);
  const br = hit(Z.right, Z.bottom);
  if (!tl || !tr || !bl || !br) return null;
  // rectangle contenu dans le trapèze vu en perspective, moins un demi-dé : les centres possibles
  const bounds = { x0: Math.max(tl.x, bl.x) + 0.55, x1: Math.min(tr.x, br.x) - 0.55, z0: Math.max(tl.z, tr.z) + 0.55, z1: Math.min(bl.z, br.z) - 0.55 };
  if (!loose && (bounds.x1 - bounds.x0 < 1.5 || bounds.z1 - bounds.z0 < 1.5)) return null;
  view = { W, H, Z, bounds, px, hit };
  return view;
}

/** Position écran d'un point du monde (px CSS). */
function toScreen(v) {
  const p = v.clone().project(camera);
  return { x: ((p.x + 1) / 2) * view.W, y: ((1 - p.y) / 2) * view.H };
}

/* ------------------------------------------------------------------ */
/* Simulation                                                           */
/* ------------------------------------------------------------------ */

const STEP = 1 / 120;
const REC = 2; // une image gardée tous les 2 pas (60 / s)

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** Simule un lancer depuis un coin bas du tapis ; null si un dé finit penché ou hors du tapis. */
function simulate(n, corner, seed) {
  const r = rng(seed);
  const b = view.bounds;
  const world = new T.World({ gravity: new T.Vec3(0, -60, 0), allowSleep: true });
  world.broadphase = new T.NaiveBroadphase();
  world.solver.iterations = 16;
  const mFloor = new T.CMaterial('floor');
  const mWall = new T.CMaterial('wall');
  const mDie = new T.CMaterial('die');
  world.addContactMaterial(new T.ContactMaterial(mFloor, mDie, { friction: 0.26, restitution: 0.36 }));
  world.addContactMaterial(new T.ContactMaterial(mWall, mDie, { friction: 0.04, restitution: 0.58 }));
  world.addContactMaterial(new T.ContactMaterial(mDie, mDie, { friction: 0.16, restitution: 0.3 }));
  const plane = (pos, axis, ang, mat) => {
    const body = new T.Body({ mass: 0, material: mat, shape: new T.CPlane() });
    body.position.set(...pos);
    body.quaternion.setFromAxisAngle(new T.Vec3(...axis), ang);
    world.addBody(body);
  };
  // le tapis et ses bords (plans tournés vers l'intérieur). La poignée vient de hors du tapis,
  // presque de hors de l'écran, par le coin bas : les deux bords de ce coin ne se ferment
  // qu'une fois tous les dés entrés.
  plane([0, 0, 0], [1, 0, 0], -Math.PI / 2, mFloor);
  const left = () => plane([b.x0 - 0.5, 0, 0], [0, 1, 0], Math.PI / 2, mWall);
  const right = () => plane([b.x1 + 0.5, 0, 0], [0, 1, 0], -Math.PI / 2, mWall);
  const near = () => plane([0, 0, b.z1 + 0.5], [0, 1, 0], Math.PI, mWall);
  plane([0, 0, b.z0 - 0.5], [0, 1, 0], 0, mWall);
  if (corner === 'r') left();
  else right();
  const sx = corner === 'r' ? -1 : 1;
  const w = b.x1 - b.x0;
  const d = b.z1 - b.z0;
  // départ : le coin bas de l'écran ramené sur le plan des dés, à 9 dés au plus du coin du tapis
  const cx = corner === 'r' ? b.x1 : b.x0;
  const cz = b.z1;
  const far = view.hit(corner === 'r' ? view.W + view.px : -view.px, view.H + view.px);
  let ex = far ? far.x - cx : -sx * 6;
  let ez = far ? far.z - cz : 6;
  const el = Math.hypot(ex, ez) || 1;
  const reach = Math.min(9, Math.max(4.5, el));
  ex = (ex / el) * reach;
  ez = (ez / el) * reach;
  const ox = cx + ex;
  const oz = cz + ez;
  // visée : le côté opposé du tapis, haut ; les dés traversent, tapent la bande et reviennent
  const tx = corner === 'r' ? b.x0 + w * (0.05 + r() * 0.4) : b.x1 - w * (0.05 + r() * 0.4);
  const tz = b.z0 + d * (r() * 0.35);
  const dir = new T.Vec3(tx - ox, 0, tz - oz);
  dir.normalize();
  const speed = 34 + r() * 10;
  const slots = [
    [0, 0],
    [1.06, 0],
    [0.3, -1.06],
  ];
  const bodies = [];
  for (let i = 0; i < n; i++) {
    const lay = Math.floor(i / 3);
    const [a, c] = slots[i % 3];
    const body = new T.Body({ mass: 1, material: mDie, shape: new T.Box(new T.Vec3(0.5, 0.5, 0.5)), linearDamping: 0.1, angularDamping: 0.1, sleepSpeedLimit: 0.2, sleepTimeLimit: 0.15 });
    body.position.set(ox + sx * (a + (lay ? 0.25 : 0)) + (r() - 0.5) * 0.06, 1.6 + lay * 1.06 + r() * 0.3, oz + c + (r() - 0.5) * 0.06);
    body.quaternion.setFromEuler(r() * 6.28, r() * 6.28, r() * 6.28);
    const sp = speed * (0.88 + r() * 0.24);
    body.velocity.set(dir.x * sp + (r() - 0.5) * 3, 2 + r() * 2.5, dir.z * sp + (r() - 0.5) * 3);
    const spin = () => (r() < 0.5 ? -1 : 1) * (16 + r() * 24);
    body.angularVelocity.set(spin(), spin(), spin());
    world.addBody(body);
    bodies.push(body);
  }
  let sealed = false;
  const inside = (bd) => bd.position.z < b.z1 - 0.2 && bd.position.x > b.x0 + 0.2 && bd.position.x < b.x1 - 0.2;
  const frames = [];
  const MAX = Math.round(4.8 / STEP);
  const still = (bd) => bd.sleepState === 2 || (bd.velocity.lengthSquared() < 0.02 && bd.angularVelocity.lengthSquared() < 0.02);
  for (let k = 0; k < MAX; k++) {
    world.step(STEP);
    if (!sealed && bodies.every(inside)) {
      sealed = true;
      near();
      if (corner === 'r') right();
      else left();
    }
    if (!sealed && k * STEP > 1.2) return null;
    if (k % REC === 0) frames.push(bodies.map((bd) => [bd.position.x, bd.position.y, bd.position.z, bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w]));
    if (k > 0.8 / STEP && bodies.every(still)) break;
  }
  if (!bodies.every(still)) return null;
  // repos : chaque dé à plat, sur le tapis (pas sur un autre), dans le tapis
  const up = [];
  for (const bd of bodies) {
    const q = new T.Quaternion(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w);
    let best = 2;
    let dot = -2;
    NORMALS.forEach((nv, i) => {
      const y = new T.Vector3(...nv).applyQuaternion(q).y;
      if (y > dot) {
        dot = y;
        best = i;
      }
    });
    if (dot < 0.996 || bd.position.y > 0.56) return null;
    if (bd.position.x < b.x0 - 0.02 || bd.position.x > b.x1 + 0.02 || bd.position.z < b.z0 - 0.02 || bd.position.z > b.z1 + 0.02) return null;
    up.push(best);
  }
  return { frames, up, dur: (frames.length - 1) * STEP * REC * 1000 };
}

/** Habillage qui met la face portant v sur la face physique i (celle du dessus). */
function skinFor(v, i) {
  // Joker (v 0) : porté par la face du 1 (makeCube y dessine l'étoile)
  const from = new T.Vector3(...NORMALS[FACE_VALUE.indexOf(v === 0 ? 1 : v)]);
  const to = new T.Vector3(...NORMALS[i]);
  return new T.Quaternion().setFromUnitVectors(from, to);
}

/** Valeur montrée en haut par un cube (lue sur l'image : physique × habillage). */
function shownValue(cube) {
  const q = cube.root.quaternion.clone().multiply(cube.mesh.quaternion);
  let best = 0;
  let dot = -2;
  NORMALS.forEach((nv, i) => {
    const y = new T.Vector3(...nv).applyQuaternion(q).y;
    if (y > dot) {
      dot = y;
      best = i;
    }
  });
  return FACE_VALUE[best];
}

/** Face physique du dessus d'un cube posé (indice de NORMALS). */
function upIndex(cube) {
  let best = 2;
  let dot = -2;
  NORMALS.forEach((nv, i) => {
    const y = new T.Vector3(...nv).applyQuaternion(cube.root.quaternion).y;
    if (y > dot) {
      dot = y;
      best = i;
    }
  });
  return best;
}

/* ------------------------------------------------------------------ */
/* Rendu                                                                */
/* ------------------------------------------------------------------ */

const tmpQ = () => new T.Quaternion();
function applyFrame(f, order) {
  order.forEach((cube, i) => {
    const s = f[i];
    cube.root.position.set(s[0], s[1], s[2]);
    cube.root.quaternion.set(s[3], s[4], s[5], s[6]);
    placeShadow(cube);
  });
}

function draw() {
  if (renderer && scene && camera) renderer.render(scene, camera);
}

function tick(now) {
  raf = 0;
  let more = false;
  if (play) {
    // horloge propre au vol : elle avance du temps écoulé, MAX_DT au plus par image (pause plutôt que saut)
    play.clock += Math.min(MAX_DT, Math.max(0, now - play.last));
    play.last = now;
    const t = play.clock / (STEP * REC * 1000);
    const last = play.frames.length - 1;
    const i = Math.min(last, Math.floor(t));
    const j = Math.min(last, i + 1);
    const a = Math.min(1, t - i);
    const A = play.frames[i];
    const B = play.frames[j];
    play.order.forEach((cube, n) => {
      const p = A[n];
      const q = B[n];
      cube.root.position.set(p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a, p[2] + (q[2] - p[2]) * a);
      cube.root.quaternion.set(p[3], p[4], p[5], p[6]).slerp(tmpQ().set(q[3], q[4], q[5], q[6]), a);
      placeShadow(cube);
    });
    if (i >= last) {
      const done = play.resolve;
      applyFrame(play.frames[last], play.order);
      play = null;
      done?.(true);
    } else more = true;
  }
  for (const cube of cubes.values()) {
    const an = cube.anim;
    if (!an) continue;
    const k = Math.min(1, (now - an.t0) / an.dur);
    an.step(k);
    placeShadow(cube);
    if (k >= 1) cube.anim = null;
    else more = true;
  }
  draw();
  if (more) raf = requestAnimationFrame(tick);
}
const kick = () => {
  if (!raf) raf = requestAnimationFrame(tick);
};

/* ------------------------------------------------------------------ */
/* Lancer, places, retours                                              */
/* ------------------------------------------------------------------ */

/** Angle à l'écran d'un dé posé (degrés, -45…45) : son arête la plus proche de l'horizontale. */
function screenAngle(cube) {
  const c = cube.root.position.clone();
  const p0 = toScreen(c);
  let best = 0;
  let bestAbs = 99;
  for (const nv of NORMALS) {
    const w = new T.Vector3(...nv).applyQuaternion(cube.root.quaternion);
    if (Math.abs(w.y) > 0.5) continue;
    const p1 = toScreen(c.clone().add(w.multiplyScalar(0.5)));
    let a = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
    a = ((((a + 45) % 90) + 90) % 90) - 45;
    if (Math.abs(a) < bestAbs) {
      bestAbs = Math.abs(a);
      best = a;
    }
  }
  return best;
}

function spotOf(cube) {
  const Z = view.Z;
  const s = toScreen(cube.root.position);
  return { x: (s.x - Z.left) / Z.width, y: (s.y - Z.top) / Z.height, rot: Math.round(screenAngle(cube) * 10) / 10 };
}

function clearCubes() {
  for (const cube of cubes.values()) dropCube(cube);
  cubes.clear();
}

// duel : le « Fion » s'ouvre 2 500 ms après le coup (js/online/proto.js), mise de côté comprise (460 ms)
const THREE_MS = 2000;
/** Le premier vol réussi des 24 tirages `draw(k)` ; à 3 dés, il doit aussi être court (à défaut, le plus court). */
export function pickFlight(n, draw) {
  const long = n === 3 ? THREE_MS : Infinity;
  let best = null;
  for (let k = 0; k < 24 && !(best?.dur <= long); k++) {
    const s = draw(k);
    if (s && !(s.dur >= best?.dur)) best = s;
  }
  return best;
}

/** Lance les dés : se résout à l'arrêt (true) ; false si un autre lancer l'a remplacé ou si la 3D a échoué. */
export async function throwDice(key, zoneEl, dice, size) {
  if (phase !== 'ready' || !zoneEl || !dice.length) return false;
  const px = Math.max(28, Math.min(110, size || 60));
  if (!frame(zoneEl, px)) return false;
  const my = ++token;
  play?.resolve?.(false);
  play = null;
  inFlight = key;
  shownKey = null;
  landed = null;
  clearCubes();
  const corner = throws++ % 2 ? 'r' : 'l';
  const base = (Math.random() * 1e9) | 0;
  const sim = pickFlight(dice.length, (a) => simulate(dice.length, corner, base + a * 7919));
  if (!sim) {
    inFlight = null;
    return false;
  }
  const order = dice.map((d, i) => {
    const cube = makeCube(d.c, d.v, d.style || 'bone', d.mark || null);
    cube.mesh.quaternion.copy(skinFor(d.v, sim.up[i]));
    cubes.set(d.c, cube);
    return cube;
  });
  trimTextures();
  applyFrame(sim.frames[0], order);
  const ok = await new Promise((resolve) => {
    play = { frames: sim.frames, order, t0: performance.now(), last: performance.now(), clock: 0, dur: sim.dur, resolve };
    kick();
    setTimeout(() => {
      if (play?.resolve !== resolve) return;
      applyFrame(play.frames[play.frames.length - 1], order);
      play = null;
      draw();
      resolve(true);
    }, SAFETY_MS);
  });
  if (!ok || my !== token) return false;
  inFlight = null;
  const at = new Map();
  for (const cube of order) at.set(cube.c, spotOf(cube));
  shownKey = key;
  landed = { key, at };
  return true;
}

/**
 * Dés posés d'un coup, sans lancer : rangés au centre du tapis, un peu de travers, la face v en haut.
 * Sert quand le lancer animé est impossible (mouvements réduits, simulation refusée, lancer manqué) :
 * les dés de l'app restent toujours en 3D. false seulement si la zone n'a pas encore de taille.
 */
export function placeDice(key, zoneEl, dice, size) {
  if (phase !== 'ready' || !zoneEl || !dice.length) return false;
  const px = Math.max(28, Math.min(110, size || 60));
  if (!frame(zoneEl, px, true)) return false;
  token++;
  play?.resolve?.(false);
  play = null;
  inFlight = null;
  clearCubes();
  const b = view.bounds;
  const n = dice.length;
  const cols = n <= 3 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / cols);
  const gap = (span, k) => (k > 1 ? Math.max(1.15, Math.min(1.7, span / (k - 1))) : 0);
  const gx = gap(b.x1 - b.x0, cols);
  const gz = gap(b.z1 - b.z0, rows);
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  const at = new Map();
  const up = new T.Vector3(0, 1, 0);
  dice.forEach((d, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i % cols;
    const cube = makeCube(d.c, d.v, d.style || 'bone', d.mark || null);
    cube.mesh.quaternion.copy(skinFor(d.v, 2));
    const j = (k) => (Math.sin((d.c + 1) * 12.9898 + k * 78.233) * 43758.5453) % 1; // léger désordre, stable
    cube.root.position.set(cx + (col - (inRow - 1) / 2) * gx + j(1) * 0.12, 0.5, cz + (row - (rows - 1) / 2) * gz + j(2) * 0.12);
    cube.root.quaternion.setFromAxisAngle(up, j(3) * 0.5);
    placeShadow(cube);
    cubes.set(d.c, cube);
  });
  trimTextures();
  for (const cube of cubes.values()) at.set(cube.c, spotOf(cube));
  shownKey = key;
  landed = { key, at };
  draw();
  return true;
}

const ease = (k) => 1 - (1 - k) ** 3;
function bounce(k) {
  const n = 7.5625;
  const d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
}

/**
 * Après un rendu : un dé revenu sur le tapis (dé mis de côté qu'on reprend) retombe à sa place ;
 * un dé dont la face a changé (pouvoir) saute et se retourne. Retourne les couleurs montrées en 3D.
 */
export function sync(key, zoneEl, dice) {
  const out = new Set();
  if (phase !== 'ready' || inFlight || !landed || landed.key !== key || shownKey !== key || !view || !zoneEl) return out;
  let moved = false;
  for (const d of dice) {
    const cube = cubes.get(d.c);
    if (cube && cube.v === d.v) {
      out.add(d.c);
      continue;
    }
    if (cube) {
      // nouvelle face : petit saut, le dé se retourne en l'air
      const from = cube.mesh.quaternion.clone();
      const to = skinFor(d.v, upIndex(cube));
      const y0 = cube.root.position.y;
      cube.v = d.v;
      cube.anim = {
        t0: performance.now(),
        dur: 560,
        step: (k) => {
          cube.root.position.y = y0 + Math.sin(Math.PI * k) * 1.8;
          cube.mesh.quaternion.copy(from).slerp(to, ease(k));
        },
      };
      out.add(d.c);
      moved = true;
      continue;
    }
    const spot = landed.at.get(d.c);
    if (!spot) continue;
    const Z = zoneEl.getBoundingClientRect();
    const p = view.hit(Z.left + spot.x * Z.width, Z.top + spot.y * Z.height);
    if (!p) continue;
    const nc = makeCube(d.c, d.v, d.style || 'bone', d.mark || null);
    // posé à plat, la face v en haut, tourné comme sa place ; il retombe de la main en rebondissant
    const rest = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (-spot.rot * Math.PI) / 180);
    nc.mesh.quaternion.copy(skinFor(d.v, 2));
    nc.root.position.set(p.x, 0.5, p.z);
    const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0.4).normalize(), 0.9).premultiply(rest);
    nc.anim = {
      t0: performance.now(),
      dur: 480,
      step: (k) => {
        nc.root.position.y = 0.5 + 2.4 * (1 - bounce(k));
        nc.root.quaternion.copy(tilt).slerp(rest, ease(Math.min(1, k * 1.5)));
      },
    };
    nc.anim.step(0);
    cubes.set(d.c, nc);
    out.add(d.c);
    moved = true;
  }
  if (moved) {
    trimTextures();
    kick();
  }
  return out;
}

/** Retire de la 3D les cubes que le rendu ne montre plus (dé gardé, autre lancer). */
export function prune(key, keep) {
  if (phase !== 'ready' || inFlight) return;
  if (shownKey !== key) {
    if (cubes.size) clear();
    return;
  }
  let gone = false;
  for (const [c, cube] of cubes) {
    if (keep.has(c)) continue;
    dropCube(cube);
    cubes.delete(c);
    gone = true;
  }
  if (gone) kick();
}

export function clear() {
  token++;
  inFlight = null;
  shownKey = null;
  landed = null; // sinon le même lancer passe pour « posé » au retour (pause, reprise) et reste sans cubes
  play?.resolve?.(false);
  play = null;
  if (phase !== 'ready') return;
  clearCubes();
  draw();
}

// Pour les contrôles (tools/check/flows.cjs) : cubes posés et faces lues sur l'image.
window.Dice3D = {
  _test: {
    state: () => ({ count: cubes.size, rolling: !!play }),
    // textures de faces gardées, et textures vivantes sur la carte graphique
    textures: () => ({ faces: texCache.size, gpu: renderer?.info.memory.textures ?? 0 }),
    faces: () => [...cubes.values()].map(shownValue),
    dur: () => play?.dur ?? 0, // durée du vol en cours, en ms
    // part des lancers simulés acceptés (n dés, coin), sur la dernière vue cadrée
    rate: (n, corner, k = 40) => {
      let ok = 0;
      for (let i = 0; i < k; i++) if (view && simulate(n, corner, 1000 + i * 7919)) ok++;
      return ok / k;
    },
  },
};
