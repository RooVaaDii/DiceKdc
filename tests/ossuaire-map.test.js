// L'Ossuaire, la carte (js/ui/ossuaire/map-geo.js, map.js) : aucun anneau coupé ni recouvert, sur des centaines de
// cartes tirées par le moteur et à chaque étape d'une descente ; l'escalier évite les salles ; la vue de repos montre
// les portes entières ; l'iris est animable ; l'écran dit ce qu'il doit dire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* core.js s'attend à un navigateur : le strict nécessaire pour l'importer sous node (rien n'est dessiné). */
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.location ??= { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.document ??= {
  addEventListener() {},
  removeEventListener() {},
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  visibilityState: 'hidden',
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} },
  body: { dataset: {}, classList: { toggle() {}, add() {}, remove() {} } },
};
globalThis.window ??= globalThis;
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const G = await import('../js/ui/ossuaire/map-geo.js');
const M = await import('../js/ui/ossuaire/map.js');
const S = await import('../js/ui/ossuaire/session.js');
const { NODE_INFO } = await import('../js/ui/ossuaire/kit.js');
const { BIOMES, ENEMIES } = await import('../js/ossuaire/content/index.js');
const RUN = await import('../js/ossuaire/core/run.js');
const META = await import('../js/ossuaire/core/meta.js');
const { esc, fmt, plural, ico } = await import('../js/core.js');

const meta = META.loadMeta();
const PER_BIOME = 40; // 9 biomes : 360 cartes

/** Chaque carte, à chaque étape d'une descente (toujours une porte au hasard, reproductible). */
function* states() {
  let k = 0;
  for (const biome of Object.keys(BIOMES))
    for (let i = 0; i < PER_BIOME; i++) {
      const run = RUN.newRun(meta, { seed: 1000 + k });
      run.map = RUN.generateMap(run, biome);
      run.biomeIndex = (BIOMES[biome].tier ?? 1) - 1;
      run.phase = 'map';
      run.currentNodeId = null;
      yield { run, k: ++k, step: 0 };
      for (let step = 1; ; step++) {
        const open = RUN.reachableNodes(run);
        if (!open.length) break;
        const n = open[(k * 7 + step) % open.length];
        n.visited = true;
        run.currentNodeId = n.id;
        yield { run, k, step };
      }
    }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('360 cartes, chaque étape : anneaux entiers, écartés les uns des autres, escaliers à l’écart des salles', () => {
  let maps = 0;
  let views = 0;
  let near = Infinity;
  let edge = Infinity;
  let short = Infinity;
  for (const { run, k, step } of states()) {
    maps = k;
    views++;
    const L = G.layout(run);
    const where = `carte ${k} (${run.map.biome}), étape ${step}`;
    assert.equal(L.w, 320);
    for (const n of L.nodes) {
      edge = Math.min(edge, n.x - n.ring, L.w - n.x - n.ring);
      assert.ok(n.x - n.ring >= 8 && n.x + n.ring <= L.w - 8, `${where} : ${n.id} coupé par un bord`);
      assert.ok(n.y - n.ring >= 0 && n.y + n.ring <= L.h - 90, `${where} : ${n.id} coupé en haut ou en bas`);
      assert.ok(n.box >= 46 && n.box >= 2 * n.ring, `${where} : cible trop petite`);
      assert.ok(dist(n, L.entry) >= n.ring + L.entry.ring + 10, `${where} : ${n.id} sur le seuil`);
    }
    for (let i = 0; i < L.nodes.length; i++)
      for (let j = i + 1; j < L.nodes.length; j++) {
        const [a, b] = [L.nodes[i], L.nodes[j]];
        const gap = dist(a, b) - a.ring - b.ring;
        near = Math.min(near, gap);
        assert.ok(gap >= 10, `${where} : ${a.id} et ${b.id} à ${gap.toFixed(1)} px`);
        assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= (a.box + b.box) / 2, `${where} : cibles ${a.id}, ${b.id} superposées`);
      }
    const pos = new Map([...L.nodes, L.entry].map((n) => [n.id, n]));
    for (const e of L.edges) {
      const pts = G.along(e.part, 24);
      short = Math.min(short, dist(pts[0], pts[24]));
      for (const q of pts) {
        for (const n of pos.values()) {
          const free = dist(q, n) - n.ring;
          if (n.id === e.from || n.id === e.to) assert.ok(free >= 1, `${where} : ${e.id} entre dans l’anneau de ${n.id} (${free.toFixed(1)})`);
          else assert.ok(free >= G.STAIR + 1, `${where} : ${e.id} frôle ${n.id} (${free.toFixed(1)})`);
        }
        assert.ok(q.x >= G.STAIR && q.x <= L.w - G.STAIR, `${where} : ${e.id} sort du puits`);
      }
    }
    // toutes les arêtes du moteur, et une par porte
    assert.equal(L.edges.length, run.map.nodes.reduce((t, n) => t + n.next.length, 0) + run.map.nodes.filter((n) => n.row === 0).length);
    const open = RUN.reachableNodes(run).map((n) => n.id).sort();
    assert.deepEqual(L.nodes.filter((n) => n.state === 'open').map((n) => n.id).sort(), open);
    for (const id of open) assert.ok(G.edgeTo(L, id), `${where} : pas de chemin vers ${id}`);
  }
  assert.ok(maps >= 200);
  assert.ok(short >= 12, `escalier trop court : ${short}`);
  console.log(`      ${maps} cartes, ${views} vues ; écart minimal entre anneaux ${near.toFixed(1)} px, au bord ${edge.toFixed(1)} px, volée la plus courte ${short.toFixed(1)} px`);
});

test('salles ouvertes nettement plus grandes ; anneau autour du médaillon', () => {
  assert.ok(G.RADIUS.open >= G.RADIUS.next * 1.4);
  assert.ok(G.RING >= 6);
});

test('vue de repos : chaque porte ouverte entière, à partir de 124 px de fenêtre', () => {
  for (const { run, k, step } of states()) {
    const L = G.layout(run);
    const open = L.nodes.filter((n) => n.state === 'open');
    for (const view of [124, 180, 320, 470]) {
      const top = G.camera(L, view);
      assert.ok(top >= 0 && top <= Math.max(0, L.h - view));
      for (const n of open) assert.ok(n.y - n.ring >= top && n.y + n.ring <= top + view, `carte ${k}, étape ${step}, fenêtre ${view} : ${n.id} coupé`);
      if (view >= 320 && open.length) assert.ok(L.here.y - L.here.ring >= top, `carte ${k}, étape ${step}, fenêtre ${view} : le dé est hors de vue`);
    }
  }
});

test('le dé suit la courbe à pas égal, de centre à centre', () => {
  const { run } = states().next().value;
  const L = G.layout(run);
  const e = L.edges[0];
  const pts = G.along(e.curve, 30);
  assert.equal(pts.length, 31);
  const steps = pts.slice(1).map((q, i) => dist(q, pts[i]));
  assert.ok(Math.max(...steps) / Math.min(...steps) < 1.05);
  assert.ok(dist(pts[0], L.entry) < 0.01 && dist(pts[30], L.nodes.find((n) => n.id === e.to)) < 0.01);
});

test('iris : deux polygones de même longueur ; ouvert, il découvre tout l’écran', () => {
  const [a, b] = G.irisFrames(100, 300, 375, 667);
  const nums = (p) => p.match(/-?[\d.]+px -?[\d.]+px/g).map((s) => s.split(' ').map(parseFloat));
  assert.equal(nums(a).length, nums(b).length);
  const ring = nums(b).slice(5, -1);
  // l'apothème (milieu d'un côté) dépasse encore le coin le plus loin
  const apo = Math.min(...ring.slice(1).map((q, i) => Math.hypot((q[0] + ring[i][0]) / 2 - 100, (q[1] + ring[i][1]) / 2 - 300)));
  assert.ok(apo >= Math.max(...[[0, 0], [375, 0], [0, 667], [375, 667]].map(([x, y]) => Math.hypot(x - 100, y - 300))));
});

const core = { esc, fmt, plural, ico, renders: 0, render() { this.renders++; }, closeModal() {}, openModal(html) { this.modal = html; } };

test('l’écran : portes, états, une porte choisie d’office quand elle est seule, aucun texte perdu', () => {
  const st = S.state();
  st.meta = meta;
  const kinds = new Set();
  let n = 0;
  for (const { run, k } of states()) {
    if (k % 8) continue;
    st.run = run;
    st.ui = {};
    const html = M.render({ core, s: st });
    n++;
    assert.doesNotMatch(html, /undefined|NaN|\[object/);
    const open = RUN.reachableNodes(run);
    for (const o of open) kinds.add(o.kind);
    assert.equal((html.match(/class="oss-mp-door"/g) ?? []).length, open.length);
    assert.equal((html.match(/data-state="reachable"/g) ?? []).length, open.length);
    const pressed = (html.match(/class="oss-mp-door"[^>]*aria-pressed="true"/g) ?? []).length;
    assert.equal(pressed, open.length === 1 ? 1 : 0);
    assert.equal(/data-act="oss-map-enter"[^>]* disabled/.test(html), open.length !== 1);
    // le gardien et ses élites sont nommés sur leur porte
    for (const o of open) if (o.enemyId) assert.ok(html.includes(esc(ENEMIES[o.enemyId].name)));
  }
  assert.ok(n > 100);
  for (const k of ['combat', 'elite', 'boss', 'shop', 'forge']) assert.ok(kinds.has(k), k);
  st.run = null;
});

test('chaque genre de salle a sa ligne d’enjeu, courte', () => {
  for (const k of Object.keys(NODE_INFO)) assert.ok(M.STAKE[k] && M.STAKE[k].length <= 36, k);
});

test('toucher une salle lointaine ne perd pas la porte choisie ; « Entrer » entre dans la porte choisie', () => {
  const st = S.state();
  const run = RUN.newRun(meta, { seed: 77 });
  Object.assign(st, { meta, run, view: null, ui: {} });
  M.render({ core, s: st });
  const [first] = RUN.reachableNodes(run);
  const boss = run.map.nodes.find((n) => n.kind === 'boss');
  M.actions['oss-map-sel']({ dataset: { id: first.id } }, core);
  M.actions['oss-map-sel']({ dataset: { id: boss.id } }, core);
  const html = M.render({ core, s: st });
  assert.equal(st.ui.map.sel, first.id);
  assert.match(html, new RegExp(`oss-mp-line[^>]*><b>Gardien</b> : ${ENEMIES[boss.enemyId].name}`));
  M.actions['oss-map-enter']({ dataset: { id: boss.id } }, core);
  assert.equal(run.phase, 'map', 'une salle lointaine ne s’ouvre pas');
  M.actions['oss-map-enter']({ dataset: { id: first.id } }, core);
  assert.equal(run.phase, 'combat', 'la salle est ouverte tout de suite');
  assert.equal(run.currentNodeId, first.id);
  st.run = null;
});

test('feuille du biome : la règle, puis les salles présentes', () => {
  const st = S.state();
  const run = RUN.newRun(meta, { seed: 78 });
  run.map = RUN.generateMap(run, 'egouts');
  st.run = run;
  M.actions['oss-map-biome'](null, core);
  assert.match(core.modal, /Miasmes/);
  assert.doesNotMatch(core.modal, /undefined/);
  assert.equal((core.modal.match(/<li>/g) ?? []).length, new Set(run.map.nodes.map((n) => n.kind)).size);
  st.run = null;
});

/* ---------- Défauts fermés à la relecture ---------- */

const CSS = readFileSync(new URL('../css/ossuaire-map.css', import.meta.url), 'utf8');

test('bout du chemin : l’ombre du puits s’arrête avec la marge du bas (sinon le gardien passe sous la barre)', () => {
  const deep = CSS.match(/\.oss-mp-deep \{[^}]+\}/)[0];
  assert.match(deep, /inset: 0 0 calc\(-1 \* var\(--mp-bot/);
});

/** La page réduite à ce que after() lit et écrit ; page cachée : rien ne s'anime. */
function fakeMap({ width = 375, height = 667, head = 128, foot = 242 } = {}) {
  const el = (more = {}) => ({ style: { setProperty(k, v) { this[k] = v; } }, isConnected: true, addEventListener() {}, ...more });
  const parts = { '.oss-mp-bg': el(), '.oss-mp-head': el({ offsetHeight: head }), '.oss-mp-foot': el({ offsetHeight: foot }), '.oss-mp-scroll': el({ scrollTop: 0, scrollHeight: 1400, clientHeight: height }) };
  const root = el({ clientWidth: width, clientHeight: height, closest: () => null, querySelector: (q) => parts[q] ?? null, querySelectorAll: () => [] });
  return { root, parts, scroll: parts['.oss-mp-scroll'] };
}
async function withMap(fn) {
  const keep = [document.querySelector, globalThis.getComputedStyle, globalThis.ResizeObserver];
  const page = { map: null, seen: null, off: 0 };
  document.querySelector = (q) => (q === '#app .oss-map' ? page.map?.root ?? null : null);
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
  globalThis.ResizeObserver = class {
    constructor(cb) { page.seen = cb; }
    observe() {}
    disconnect() { page.off++; }
  };
  const st = S.state();
  const run = RUN.newRun(meta, { seed: 77 });
  // trois salles plus bas : la vue de repos n'est plus en haut
  for (let i = 0; i < 3; i++) {
    const n = RUN.reachableNodes(run)[0];
    n.visited = true;
    run.currentNodeId = n.id;
  }
  Object.assign(st, { meta, run, view: null, ui: {} });
  const show = () => {
    const html = M.render({ core, s: st });
    M.after({ core, s: st });
    return html;
  };
  try {
    await fn({ page, run, show });
  } finally {
    [document.querySelector, globalThis.getComputedStyle, globalThis.ResizeObserver] = keep;
    st.run = null;
  }
}

test('retour de l’accueil : la vue revient sur la salle courante ; un simple rendu garde le défilement du joueur', () =>
  withMap(({ page, run, show }) => {
    const rest = G.camera(G.layout(run), 667 - 128 - 242);
    assert.ok(rest > 100);
    page.map = fakeMap();
    show();
    assert.equal(page.map.scroll.scrollTop, rest);
    page.map.scroll.scrollTop = 40;
    show();
    assert.equal(page.map.scroll.scrollTop, 40, 'même page : rien ne bouge');
    page.map = fakeMap(); // accueil, puis « Reprendre » : page neuve, même salle
    show();
    assert.equal(page.map.scroll.scrollTop, rest);
  }));

test('téléphone tourné : la vue se recadre ; barres qui changent de hauteur : non', () =>
  withMap(({ page, run, show }) => {
    page.map = fakeMap();
    show();
    const { root, parts, scroll } = page.map;
    scroll.scrollTop = 40;
    parts['.oss-mp-foot'].offsetHeight = 260;
    page.seen();
    assert.equal(scroll.scrollTop, 40);
    root.clientWidth = 667;
    root.clientHeight = 375;
    page.seen();
    assert.equal(scroll.scrollTop, G.camera(G.layout(run), Math.max(80, 375 - 128 - 260)));
  }));

test('carte quittée : son observateur se débranche', () =>
  withMap(({ page, show }) => {
    page.map = fakeMap();
    show();
    page.off = 0;
    page.map.parts['.oss-mp-foot'].isConnected = false;
    page.seen();
    assert.equal(page.off, 1);
  }));

test('un rendu redit les marges mesurées (sinon la vue saute près du fond)', () =>
  withMap(({ page, show }) => {
    page.map = fakeMap({ head: 131, foot: 317 });
    show();
    assert.match(show(), /class="oss-mp-scroll"[^>]* style="--mp-top: 131px; --mp-bot: 317px;"/);
  }));

test('le toucher qui coupe un passage est avalé jusqu’à son clic : rien n’est touché dessous', async () => {
  const P = await import('../js/ui/ossuaire/passage.js');
  const keep = { vis: document.visibilityState, make: document.createElement, append: document.body.append, El: globalThis.Element };
  const onPage = new Set();
  const make = () => {
    const on = {};
    return {
      style: {}, dataset: {}, classList: { remove() {}, add() {} }, isConnected: true,
      setAttribute() {}, append() {}, querySelectorAll: () => [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 375, height: 667 }),
      addEventListener(t, f) { (on[t] ??= []).push(f); },
      fire(t) { for (const f of on[t] ?? []) f(); },
      remove() { onPage.delete(this); },
    };
  };
  Object.assign(document, { visibilityState: 'visible', createElement: make });
  document.body.append = (...l) => l.forEach((x) => onPage.add(x));
  globalThis.Element = class { animate() {} };
  try {
    const g = P.lift(make(), 'is-walk');
    const tap = [...onPage].find((x) => x.className === 'oss-passage-tap');
    assert.ok(P.busy() && tap);
    tap.fire('pointerdown');
    assert.ok(!P.busy(), 'le passage est coupé tout de suite');
    assert.ok(!onPage.has(g.el), 'l’ancien écran est parti');
    assert.ok(onPage.has(tap), 'le voile attend le clic');
    tap.fire('pointerup');
    tap.fire('click');
    assert.equal(onPage.size, 0);
    // fin naturelle : le voile part avec le calque ; et sans clic (doigt glissé), il part peu après
    P.lift(make()).end();
    assert.equal(onPage.size, 0);
    P.lift(make());
    const other = [...onPage].find((x) => x.className === 'oss-passage-tap');
    other.fire('pointerdown');
    other.fire('pointercancel');
    await new Promise((r) => setTimeout(r, 420));
    assert.equal(onPage.size, 0);
  } finally {
    Object.assign(document, { visibilityState: keep.vis, createElement: keep.make });
    document.body.append = keep.append;
    globalThis.Element = keep.El;
  }
});
