// Labo « Effets de bannière » : les deux décisions qui restent (docs/profil/SELECTION-EFFETS-FINAL.md).
//   1. Lueur dorée : l'étoile de rayons derrière la bannière s'anime comme un tout (trois variantes du niveau 3,
//      sur la base du « Plus fort » du tour 3). Aucun liseré ni cadre qui change de taille : l'ancien halo qui
//      grandissait (lef-swell) est supprimé, et l'auréole fixe du tour 3 est remplacée par l'étoile.
//   2. Givre : des flocons plus petits qui se construisent sous les yeux (germe, bras, ramifications une à une),
//      puis grandissent un peu ; la vitre givre peu à peu, puis fond. Deux variantes.
// Une seule taille, 300 × 80. Rien ne suit le contour, aucune boule. Mouvement réduit : tout est figé.
import { liveShine } from '../../js/ui/plate.js';
import { RULE } from '../../js/unlocks.js';
import { banner, defsHtml, setSize, A, T, rng, between, f1, esc, star4, flakeD, oct, W } from './labo-effets.js';
import { ROWS3 } from './labo-effets-3.js';

const H = 80;
const item = (rows, row, key) => rows.find((r) => r.id === row).items.find((it) => it.key === key).L;
/** Groupe animé par une keyframe propre à cette page (led-<name>). */
const AD = (name, v, inner, org = false) => `<g class="le-a led-${name}${org ? ' le-o' : ''}" style="${Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${{ t: 's', b: 's', x: 'px' }[k] ?? ''}` : x}`).join(';')}">${inner}</g>`;
const deg = (a) => f1((a * 180) / Math.PI);

/* ------------------------------------------------------------------ */
/* Lueur dorée : l'étoile derrière la bannière                         */
/* ------------------------------------------------------------------ */

/** A. Une grande étoile centrée derrière la bannière, aplatie pour l'entourer, qui tourne lentement d'un bloc. */
function sunTurning() {
  const R = 200;
  const n = 36;
  let spikes = '';
  for (let k = 0; k < n; k++) {
    const L = k % 2 ? R * 0.8 : R;
    const w = k % 2 ? 13 : 19;
    spikes += `<g transform="rotate(${f1((360 * k) / n)})"><path d="M20 ${-w}L${L} 0L20 ${w}Z" fill="#e7ad36" fill-opacity=".85" stroke="#b07d22" stroke-opacity=".4" stroke-width=".6"/><path d="M40 ${f1(-w * 0.35)}L${f1(L - 4)} 0L40 ${f1(w * 0.35)}Z" fill="#fff1c4" fill-opacity=".55"/></g>`;
  }
  // aplatie (0,38) pour envelopper la bannière ; la rotation se fait avant l'aplatissement : les rayons glissent
  return `<g transform="translate(${W / 2} ${H / 2}) scale(1 .38)">${A('spin', { t: 50, rot: '360deg' }, spikes, true)}</g>`;
}

/** Point du bord vu du centre, dans la direction a. */
function edgeAt(a) {
  const cx = W / 2;
  const cy = H / 2;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
  return [cx + ux * t, cy + uy * t];
}
/** Rayons de l'étoile, posés sur le bord (base cachée sous le cadre), dans leur repère : pointe vers +x. */
function starRays(n, len) {
  const r = rng(n * 7 + len);
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + 0.03;
    const [ex, ey] = edgeAt(a);
    const long = k % 2 === 0;
    const L = len * (long ? between(r, 0.92, 1.04) : between(r, 0.55, 0.68));
    const wd = long ? 2.4 : 1.6;
    return { a, x: ex - Math.cos(a) * 3, y: ey - Math.sin(a) * 3, L, long, shape: `<path d="M0 ${-wd}L${f1(L + 3)} 0L0 ${wd}Z" fill="#e7ad36" fill-opacity=".92" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>` };
  });
}
const dash = `<path d="M-3.4 0L0 -1.1L3.4 0L0 1.1Z" fill="#fffbe8"/>`;
const tip = `${star4(4.8, '#fff4cf', 0.3)}${star4(2.5, '#fffbe8')}`;
/** B. Tous les rayons battent ensemble (même durée, même départ), et un éclat part du centre à chaque battement. */
function starBeat() {
  const rays = starRays(24, 30);
  let out = '';
  for (const s of rays) out += T(s.x, s.y, AD('beat', { t: 2.4 }, s.shape, true), `rotate(${deg(s.a)})`);
  for (const s of rays.filter((x) => x.long)) {
    out += T(s.x, s.y, AD('burst', { t: 2.4, x: s.L }, dash, true), `rotate(${deg(s.a)})`);
  }
  for (const s of rays.filter((x) => x.long).filter((_, k) => k % 3 === 0)) out += T(s.x + Math.cos(s.a) * (s.L + 3), s.y + Math.sin(s.a) * (s.L + 3), AD('tipbeat', { t: 2.4 }, tip, true));
  return out;
}
/** C. Des vagues de lumière partent du centre et parcourent tous les rayons ensemble ; les pointes s'allument au passage. */
function starWaves() {
  const rays = starRays(24, 30);
  let out = '';
  for (const s of rays) out += T(s.x, s.y, `<g opacity=".78">${s.shape}</g>${AD('wave', { t: 2.2, x: s.L }, dash, true)}`, `rotate(${deg(s.a)})`);
  for (const s of rays.filter((x) => x.long)) out += T(s.x + Math.cos(s.a) * (s.L + 3), s.y + Math.sin(s.a) * (s.L + 3), AD('tipwave', { t: 2.2 }, tip, true));
  return out;
}
/** Le « Plus fort » du tour 3 (fond qui ondoie, reflet, poussière d'or), avec l'étoile à la place de l'auréole fixe. */
const BASE = item(ROWS3, 'lueur', 'quatre');
const withStar = (back, m, side) => ({ ...BASE, m, side, draw: () => ({ ...BASE.draw(), back: back() }) });

/* ------------------------------------------------------------------ */
/* Givre : des flocons qui se construisent                             */
/* ------------------------------------------------------------------ */
// Boucle de 16 s. Chaque flocon naît à son heure (0 à 3,2 s, au hasard) : le germe, puis les bras, puis trois
// rangs de ramifications l'un après l'autre (0,4 s, 0,9 s, 1,4 s, 1,9 s), puis il grandit un peu. Tout tient,
// puis fond d'un bloc (led-thaw, de 54 % à 64 %) ; chaque pièce s'éteint juste après (66,5 %), avant de renaître.
const T0 = 16;
const STEPS = [0, 0.4, 0.9, 1.4, 1.9];
/** Flocon étoilé à six branches, de rayon R : [germe, bras, rang 1, rang 2, rang 3]. */
function starFlake(r, R) {
  const rot = r() * 60;
  const kind = Math.floor(r() * 3); // 0 : dendrite, 1 : plaquettes au bout des bras, 2 : secteur hexagonal
  const k = between(r, 0.5, 0.75);
  const hex = (rr) => `M${Array.from({ length: 6 }, (_, j) => `${f1(rr * Math.cos((j * Math.PI) / 3))} ${f1(rr * Math.sin((j * Math.PI) / 3))}`).join('L')}Z`;
  const out = [hex(R * 0.16), '', '', '', ''];
  for (let j = 0; j < 6; j++) {
    const a = ((rot + j * 60) * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    out[1] += `M0 0L${f1(R * c)} ${f1(R * s)}`;
    [0.35, 0.6, 0.82].forEach((t, i) => {
      const l = R * (1 - t) * k;
      for (const sg of [-1, 1]) {
        const b = a + sg * (Math.PI / 3);
        out[i + 2] += `M${f1(R * t * c)} ${f1(R * t * s)}l${f1(l * Math.cos(b))} ${f1(l * Math.sin(b))}`;
      }
    });
    if (kind === 1) out[4] += hex(R * 0.12).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${f1(+x + R * c)} ${f1(+y + R * s)}`);
  }
  if (kind === 2) out[2] += hex(R * 0.42);
  return out;
}
/** Cristal en aiguille ou en fougère, de rayon R. */
function needleFlake(r, R) {
  const fern = r() > 0.5;
  const a0 = r() * Math.PI;
  const arms = fern ? Math.floor(between(r, 4, 6)) : 2;
  const out = [`M${f1(-R * 0.12)} 0L${f1(R * 0.12)} 0`, '', '', '', ''];
  for (let j = 0; j < arms; j++) {
    const a = fern ? a0 + (j * Math.PI * 2) / arms + (r() - 0.5) * 0.5 : a0 + j * Math.PI;
    const L = R * (fern ? between(r, 0.8, 1.1) : between(r, 1.1, 1.35));
    const c = Math.cos(a);
    const s = Math.sin(a);
    out[1] += `M0 0L${f1(L * c)} ${f1(L * s)}`;
    const ts = fern ? [0.3, 0.55, 0.78] : [0.25, 0.5, 0.75];
    ts.forEach((t, i) => {
      const l = L * (fern ? (1 - t) * 0.55 : 0.22);
      const spread = fern ? 0.85 : 0.55;
      for (const sg of [-1, 1]) {
        const b = a + sg * spread;
        out[i + 2] += `M${f1(L * t * c)} ${f1(L * t * s)}l${f1(l * Math.cos(b))} ${f1(l * Math.sin(b))}`;
      }
    });
  }
  return out;
}
let clipN = 0;
function flakes(kind) {
  const r = rng(kind === 'etoiles' ? 91 : 93);
  const pts = [];
  for (let tries = 0; pts.length < 10 && tries < 900; tries++) {
    const x = between(r, 10, 290);
    const y = between(r, 8, H - 8);
    if (pts.every(([px, py]) => Math.hypot(px - x, (py - y) * 1.5) > 34)) pts.push([x, y]);
  }
  const line = (d, i) => `<path d="${d}" fill="${i === 0 ? '#f4fbff' : 'none'}" fill-opacity=".5" stroke="#4f86b5" stroke-opacity=".5" stroke-width="${f1([1.1, 1.05, 0.9, 0.8, 0.7][i])}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width="${f1([0.45, 0.45, 0.38, 0.34, 0.3][i])}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let out = '';
  for (const [x, y] of pts) {
    const R = kind === 'etoiles' ? between(r, 5, 8.5) : between(r, 5.5, 9);
    const parts = kind === 'etoiles' ? starFlake(r, R) : needleFlake(r, R);
    const d = between(r, 0, 3.2);
    const steps = parts.map((p, i) => (p ? AD('build', { t: T0, b: d + STEPS[i] }, line(p, i), true) : '')).join('');
    out += T(x, y, AD('fgrow', { t: T0, b: d + 2 }, steps, true));
  }
  const id = `led-clip-${++clipN}`;
  return {
    field: AD('haze', { t: T0 }, `<rect width="300" height="${H}" fill="url(#le-frost-h)" opacity=".7"/>`),
    over: `<defs><clipPath id="${id}"><path d="${oct(1.2)}"/></clipPath></defs><g clip-path="url(#${id})" opacity=".9">${AD('thaw', { t: T0 }, out)}</g>`,
  };
}

/* ------------------------------------------------------------------ */
/* Les deux décisions                                                  */
/* ------------------------------------------------------------------ */

const ROWS = [
  {
    id: 'lueur',
    name: 'Lueur dorée, l’étoile animée',
    line: 'Trois façons d’animer l’étoile de rayons derrière la bannière, comme un tout. Le reste est ton « Plus fort » du tour 3 : le fond qui ondoie, le reflet et la poussière d’or. Plus aucun liseré ni cadre qui grandit.',
    items: [
      { key: 'A', title: 'A · Le soleil tourne', where: 'autour', need: 'tr1000', legend: 'Une grande étoile, plus large que la bannière et visible seulement autour : l’étoile tourne lentement, un tour en 50 secondes.', L: withStar(sunTurning, 40, 54) },
      { key: 'B', title: 'B · L’étoile bat', where: 'autour', need: 'tr1000', legend: 'Tous les rayons s’allongent ensemble, en un double battement de cœur ; à chaque battement, un éclat part du centre le long des rayons.', L: withStar(starBeat, 40, 40) },
      { key: 'C', title: 'C · L’étoile scintille en vagues', where: 'autour', need: 'tr1000', legend: 'Des vagues de lumière partent du centre et parcourent tous les rayons ensemble vers l’extérieur ; les pointes s’allument au passage.', L: withStar(starWaves, 40, 40) },
    ],
    memo: [
      { title: 'Niveau 1', need: 'tr400', L: item(ROWS3, 'lueur', 'un') },
      { title: 'Niveau 2', need: 'tr600', L: item(ROWS3, 'lueur', 'deux') },
    ],
  },
  {
    id: 'givre',
    name: 'Givre, des flocons qui se construisent',
    line: 'Des flocons plus petits, placés au hasard, qui se construisent sous tes yeux : le germe, puis les bras, puis les ramifications une à une, puis ils grandissent un peu. La vitre givre peu à peu, puis fond. Une boucle dure 16 secondes.',
    items: [
      { key: 'etoiles', title: 'Flocons étoilés', where: 'dessus', need: 'x-crush', legend: 'Dix flocons à six branches, chacun d’une forme tirée au hasard : dendrite, plaquettes au bout des bras ou secteur hexagonal.', L: { m: 10, draw: () => flakes('etoiles') } },
      { key: 'aiguilles', title: 'Aiguilles et fougères', where: 'dessus', need: 'x-crush', legend: 'Dix cristaux, des aiguilles fines hérissées de piquants ou de petites fougères à quatre ou cinq bras.', L: { m: 10, draw: () => flakes('aiguilles') } },
    ],
  },
];

const WHERE = { autour: 'autour', dessus: 'par-dessus' };
const stageOf = (items) => {
  const side = Math.max(...items.map((L) => L.side ?? L.m));
  const top = Math.max(...items.map((L) => L.m));
  const k = side / (W + 2 * side);
  const pad = (extra) => f1((Math.max(0, extra) / W) * (1 - 2 * k) * 100);
  return `--pi:${f1(k * 100)}%;--pt:${pad(top - 13)}%;--pb:${pad(top - 7.5)}%`;
};
const needHtml = (need) => {
  const rule = RULE[need];
  return `<p class="le-need">${esc(rule?.label ?? need)}${rule?.desc && rule.group !== 'trophees' ? ` <span>(${esc(rule.desc.replace(/\.$/, ''))})</span>` : ''}</p>`;
};
function rowHtml(R) {
  const stage = stageOf(R.items.map((it) => it.L));
  const cells = R.items.map((it) => `<figure class="le-cell" data-key="${it.key}">
      <figcaption class="le-cap"><span class="led-title">${esc(it.title)}</span><span class="le-where le-where-${it.where}">${WHERE[it.where]}</span></figcaption>
      <div class="le-stage" style="${stage}">${banner(it.L)}</div>
      <p class="led-legend">${esc(it.legend)}</p>
      ${needHtml(it.need)}
      ${pickHtml(`${R.id}:${it.key}`, `${R.name}, ${it.title}`)}
    </figure>`).join('');
  const memo = R.memo ? `<aside class="led-memo" aria-label="Pour mémoire"><p class="led-memo-h">Déjà aimés au tour 3, pour mémoire</p>${R.memo.map((m) => `<figure class="led-mini"><figcaption class="led-mini-t">${esc(m.title)}</figcaption><div class="le-stage" style="${stageOf([m.L])}">${banner(m.L)}</div>${needHtml(m.need)}</figure>`).join('')}</aside>` : '';
  return `<section class="le-row" id="led-${R.id}" data-fx="${R.id}" aria-labelledby="led-h-${R.id}">
    <header class="le-row-h"><h2 id="led-h-${R.id}">${esc(R.name)}</h2><p>${esc(R.line)}</p></header>
    <div class="le-levels">${cells}${memo}</div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque variante             */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-effets-decision.choix.v1';
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé : la sélection vit le temps de la page */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key, label) {
  const p = picks[key] ?? {};
  return `<div class="le-pick">
      <button type="button" class="le-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(label)}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <textarea class="le-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(label)}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
function pickText() {
  const lines = [];
  const loose = [];
  for (const R of ROWS) for (const it of R.items) {
    const p = picks[`${R.id}:${it.key}`];
    if (!p) continue;
    const line = `${R.name}, ${it.title}${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Décisions :\n${lines.join('\n') || '- (aucune)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
let rowsEl;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#led-tally');
  if (t) t.textContent = n ? `${n} variante${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}` : 'Aucune variante gardée pour l’instant';
  for (const b of root.querySelectorAll('.le-pickbar .le-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.le-cell')?.classList.toggle('is-liked', p.like);
  savePicks();
  syncTally();
}
function onNote(e) {
  const t = e.target.closest('[data-note]');
  if (!t) return;
  (picks[t.dataset.note] ??= {}).note = t.value;
  savePicks();
  syncTally();
}
async function copyPicks(btn) {
  const text = pickText();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  btn.textContent = 'Copié : colle-le dans la conversation';
  setTimeout(() => (btn.textContent = 'Copier ma sélection'), 2600);
}
function downloadPicks() {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-effets-decision.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const state = { motion: true };
const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
function syncSmil() {
  const off = !state.motion || reduce?.matches;
  for (const row of rowsEl.querySelectorAll('.le-row')) {
    const stop = off || row.classList.contains('le-off');
    for (const svg of row.querySelectorAll('svg.le-lay')) {
      if (!svg.querySelector('animate')) continue;
      if (stop) svg.pauseAnimations?.();
      else svg.unpauseAnimations?.();
    }
  }
}
function render() {
  setSize(false);
  rowsEl.innerHTML = ROWS.map(rowHtml).join('');
  for (const b of rowsEl.querySelectorAll('.le-like[aria-pressed="true"]')) b.closest('.le-cell')?.classList.add('is-liked');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => {
      for (const e of list) e.target.classList.toggle('le-off', !e.isIntersecting);
      syncSmil();
    }, { rootMargin: '120px 0px' });
    for (const row of rowsEl.querySelectorAll('.le-row')) io.observe(row);
  }
  syncSmil();
}

export function mount(el) {
  root = el;
  rowsEl = el.querySelector('#led-rows');
  el.insertAdjacentHTML('afterbegin', defsHtml());
  liveShine(false);
  render();
  el.querySelector('#led-motion').addEventListener('click', (e) => {
    state.motion = !state.motion;
    e.currentTarget.setAttribute('aria-pressed', String(state.motion));
    e.currentTarget.textContent = `Mouvement : ${state.motion ? 'oui' : 'non'}`;
    root.classList.toggle('le-still', !state.motion);
    syncSmil();
  });
  reduce?.addEventListener?.('change', syncSmil);
  rowsEl.addEventListener('click', onPick);
  rowsEl.addEventListener('input', onNote);
  el.insertAdjacentHTML('beforeend', `<div class="le-pickbar" role="region" aria-label="Ma sélection">
    <span id="led-tally" class="le-tally" aria-live="polite"></span>
    <button class="le-btn le-btn-main" type="button" id="led-copy">Copier ma sélection</button>
    <button class="le-btn" type="button" id="led-dl">Télécharger</button></div>`);
  el.querySelector('#led-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#led-dl').addEventListener('click', downloadPicks);
  syncTally();
}
