// L'Ossuaire, géométrie de la carte : pure, sans DOM (js/ui/ossuaire/map.js la dessine, tests/ossuaire-map.test.js
// la contrôle sur des centaines de cartes tirées par le moteur).
//
//   layout(run)            { w, h, entry, nodes, edges, here } : la descente posée dans un puits de 320 px de large,
//                          la même à toutes les tailles d'écran (il est centré). Unités : px CSS.
//     nodes                [{ id, node, x, y, r, ring, box, state }]  r : médaillon ; ring : bord extérieur de son anneau
//                          de choix ; box : côté de la cible (≥ 46) ; state : here | open | next | done | shut
//     edges                [{ id, from, to, state, d, curve }]  state : walked | open | next | shut ; d : marches, arrêtées
//                          au bord des anneaux ; curve : courbe entière, de centre à centre (le dé la suit)
//   along(curve, n)        n + 1 points de la courbe, à pas égal le long du chemin
//   camera(L, view)        défilement qui montre la salle courante et toutes les portes possibles
//   irisFrames(x, y, w, h) trou qui s'ouvre depuis (x, y) dans un calque w × h (deux polygones animables)
//
// Un médaillon n'est jamais recouvert : aucune étiquette sur le chemin (les portes disent tout), colonnes à 100 px,
// anneau de 39 px au plus, écart d'au plus 6 px à la grille : il reste toujours 10 px entre deux anneaux voisins.

export const SHAFT = 320;
const COLS = [60, 160, 260];
const ENTRY_Y = 40;
const FIRST_Y = 146;
const PITCH = 116;
const BOSS_DROP = 26; // le gardien est un peu plus bas que sa rangée
const FOOT = 118; // sous le gardien : son nom, puis ce qui suit
const DX = 6;
const DY = 8;
/** Rayon du médaillon selon l'état ; le gardien a le sien. */
export const RADIUS = { here: 25, open: 32, next: 22, done: 19, shut: 16 };
const BOSS_R = { here: 40, open: 44, next: 40, done: 40, shut: 40 };
export const RING = 7; // du bord du médaillon au bord extérieur de l'anneau
const GAP = 3; // des marches à l'anneau
export const STAIR = 9; // demi-largeur de l'escalier

/** Hachage stable : même carte, même tracé. */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const r1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => a + (b - a) * t;

/** Point d'une cubique [p0, p1, p2, p3]. */
export function at(c, t) {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return { x: k[0] * c[0].x + k[1] * c[1].x + k[2] * c[2].x + k[3] * c[3].x, y: k[0] * c[0].y + k[1] * c[1].y + k[2] * c[2].y + k[3] * c[3].y };
}

/** Morceau d'une cubique entre t0 et t1 (de Casteljau). */
function slice(c, t0, t1) {
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
  const cut = (q, t) => {
    const a = mix(q[0], q[1], t);
    const b = mix(q[1], q[2], t);
    const d = mix(q[2], q[3], t);
    const e = mix(a, b, t);
    const f = mix(b, d, t);
    const m = mix(e, f, t);
    return [[q[0], a, e, m], [m, f, d, q[3]]];
  };
  const right = cut(c, t0)[1];
  return cut(right, (t1 - t0) / (1 - t0))[0];
}

/** n + 1 points à pas égal le long de la courbe, de 0 à 1. */
export function along(curve, n = 24) {
  const N = 96;
  const pts = Array.from({ length: N + 1 }, (_, i) => at(curve, i / N));
  const len = [0];
  for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = len[N];
  const out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const want = (total * i) / n;
    while (k < N - 1 && len[k + 1] < want) k++;
    const span = len[k + 1] - len[k] || 1;
    const t = Math.min(1, Math.max(0, (want - len[k]) / span));
    out.push({ x: lerp(pts[k].x, pts[k + 1].x, t), y: lerp(pts[k].y, pts[k + 1].y, t) });
  }
  return out;
}

function curveOf(key, a, b) {
  const h = hash(key);
  const w1 = ((h % 17) - 8) * 1.1;
  const w2 = (((h >>> 5) % 17) - 8) * 1.1;
  const dy = b.y - a.y;
  return [
    { x: a.x, y: a.y },
    { x: a.x + w1, y: a.y + dy * 0.5 },
    { x: b.x + w2, y: b.y - dy * 0.5 },
    { x: b.x, y: b.y },
  ];
}

/** Les marches s'arrêtent au bord des deux anneaux. */
function stairs(c, a, b) {
  let t0 = 0;
  let t1 = 1;
  const far = (t, p, d) => {
    const q = at(c, t);
    return Math.hypot(q.x - p.x, q.y - p.y) >= d;
  };
  while (t0 < 0.48 && !far(t0, a, a.ring + GAP)) t0 += 0.01;
  while (t1 > 0.52 && !far(t1, b, b.ring + GAP)) t1 -= 0.01;
  const s = slice(c, t0, t1);
  return { part: s, d: `M${r1(s[0].x)} ${r1(s[0].y)}C${r1(s[1].x)} ${r1(s[1].y)} ${r1(s[2].x)} ${r1(s[2].y)} ${r1(s[3].x)} ${r1(s[3].y)}` };
}

export function layout(run) {
  const raw = run.map.nodes;
  const byId = new Map(raw.map((n) => [n.id, n]));
  const cur = byId.get(run.currentNodeId) ?? null;
  const open = new Set(cur ? cur.next.filter((id) => byId.has(id)) : raw.filter((n) => n.row === 0).map((n) => n.id));
  // ce qu'on peut encore atteindre : le reste de la carte est hors du chemin
  const ahead = new Set(open);
  for (const id of ahead) for (const to of byId.get(id)?.next ?? []) if (byId.has(to)) ahead.add(to);
  const lastRow = Math.max(0, ...raw.map((n) => n.row));

  const nodes = raw.map((node) => {
    const state = node.id === cur?.id ? 'here' : open.has(node.id) ? 'open' : node.visited ? 'done' : ahead.has(node.id) ? 'next' : 'shut';
    const boss = node.kind === 'boss';
    const h = hash(`${run.map.biome}:${node.id}`);
    const x = COLS[node.col] + (boss ? 0 : (h % (2 * DX + 1)) - DX);
    const y = FIRST_Y + node.row * PITCH + (boss ? BOSS_DROP : ((h >>> 6) % (2 * DY + 1)) - DY);
    const r = (boss ? BOSS_R : RADIUS)[state];
    const ring = r + RING;
    return { id: node.id, node, x, y, r, ring, box: Math.max(46, 2 * ring), state };
  });
  const pos = new Map(nodes.map((n) => [n.id, n]));
  const entry = { id: 'in', x: COLS[1], y: ENTRY_Y, r: 17, ring: 21 };
  const here = pos.get(cur?.id) ?? entry;

  const edges = [];
  const link = (a, b, state) => {
    const id = `${a.id}>${b.id}`;
    const curve = curveOf(id, a, b);
    const s = stairs(curve, a, b);
    edges.push({ id, from: a.id, to: b.id, state, d: s.d, part: s.part, curve });
  };
  for (const n of nodes.filter((x) => x.node.row === 0)) link(entry, n, n.node.visited ? 'walked' : cur ? 'shut' : 'open');
  for (const a of nodes)
    for (const id of a.node.next) {
      const b = pos.get(id);
      if (!b) continue;
      const state = a.node.visited && b.node.visited ? 'walked' : a.id === cur?.id ? 'open' : ahead.has(a.id) ? 'next' : 'shut';
      link(a, b, state);
    }
  return { w: SHAFT, h: FIRST_Y + lastRow * PITCH + BOSS_DROP + BOSS_R.open + RING + FOOT, entry, nodes, edges, here };
}

/** Chemin de la salle courante (ou de l'entrée) à une salle ouverte. */
export const edgeTo = (L, id) => L.edges.find((e) => e.to === id && e.from === L.here.id) ?? null;

/**
 * Défilement au repos dans une fenêtre de `view` px : la salle courante en haut, les salles ouvertes entières ; la
 * place qui reste va surtout dessous (la suite du chemin). Trop peu de place : les salles ouvertes d'abord.
 */
export function camera(L, view) {
  const open = L.nodes.filter((n) => n.state === 'open');
  const max = Math.max(0, L.h - view);
  const clamp = (v) => Math.round(Math.min(max, Math.max(0, v)));
  if (!open.length) return clamp(L.here.y - view / 2);
  const top = L.here.y - L.here.ring - 8;
  const low = Math.max(...open.map((n) => n.y + n.ring)) + 14;
  const spare = view - (low - top);
  return clamp(spare >= 0 ? top - spare * 0.3 : low - view);
}

/** Défilement qui met un point au milieu de la fenêtre. */
export const centre = (L, view, y) => Math.round(Math.min(Math.max(0, L.h - view), Math.max(0, y - view / 2)));

const SIDES = 56;
/** Trou d'un calque : le tour du calque, puis un cercle (56 côtés), même nombre de points du début à la fin. */
export function irisFrames(x, y, w, h) {
  const full = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([a, b]) => Math.hypot(a - x, b - y))) + 8;
  const poly = (r) => {
    const p = [];
    for (let i = 0; i <= SIDES; i++) {
      const a = -Math.PI / 2 + (i / SIDES) * 2 * Math.PI;
      p.push(`${r1(x + r * Math.cos(a))}px ${r1(y + r * Math.sin(a))}px`);
    }
    // cercle ouvert sur le haut du calque par une fente nulle : un seul contour, règle pair-impair
    return `polygon(evenodd, 0px 0px, ${w}px 0px, ${w}px ${h}px, 0px ${h}px, 0px 0px, ${p.join(', ')}, 0px 0px)`;
  };
  return [poly(0), poly(full)];
}
