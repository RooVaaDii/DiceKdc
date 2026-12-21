// Labo « Effets de bannière », catalogue final : tous les effets retenus par Romain au fil des trois tours
// (docs/profil/SELECTION-EFFETS-1..3.md), à valider avant de les porter dans le jeu. Une seule taille, 300 × 80.
// Les niveaux repris tels quels viennent directement des pages précédentes (mêmes fonctions, mêmes graines).
//
// Nouveau ici : l'auréole de la Lueur dorée bouge (chaque rayon s'allonge et se rétracte à son rythme, le halo
// respire en grandissant, des éclats naissent au bout des rayons, de la lumière court le long des rayons), sans
// aucune rotation ; et le Givre épais en plus fin, en deux dosages.
// Interdits tenus : rien ne suit le contour, aucune boule, rien de rond qui tourne hors des anneaux de runes,
// pas d'animateMotion ni d'offset-path. Animations CSS (opacité, transform) ; seuls les anneaux de runes
// gardent leur startOffset SMIL.
import { liveShine } from '../../js/ui/plate.js';
import { RULE } from '../../js/unlocks.js';
import { EFFECTS, banner, defsHtml, setSize, A, T, rng, between, f1, esc, rim, star4, W } from './labo-effets.js';
import { ROWS2 } from './labo-effets-2.js';
import { ROWS3, vitre } from './labo-effets-3.js';

const H = 80;
const ref1 = (id, i) => EFFECTS.find((e) => e.id === id).levels[i];
const item = (rows, row, key) => rows.find((r) => r.id === row).items.find((it) => it.key === key).L;
/** Groupe animé par une keyframe propre à cette page (lef-<name>). */
const AF = (name, v, inner, org = false) => `<g class="le-a lef-${name}${org ? ' le-o' : ''}" style="${Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${{ t: 's', b: 's', x: 'px' }[k] ?? ''}` : x}`).join(';')}">${inner}</g>`;

/* ------------------------------------------------------------------ */
/* Lueur dorée : une auréole qui bouge                                 */
/* ------------------------------------------------------------------ */
// Chaque rayon est posé sur le bord de la bannière (sa base est cachée sous le cadre) et dessiné dans son propre
// repère, pointe vers +x. Les grands rayons s'allongent et se rétractent (scaleX) chacun à son rythme, tiré au
// hasard ; les petits respirent par trois groupes (coût contenu). Rien ne tourne.

/** Point du bord vu du centre, dans la direction a : [x, y]. */
function edgeAt(a) {
  const cx = W / 2;
  const cy = H / 2;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
  return [cx + ux * t, cy + uy * t];
}
/**
 * p : n (rayons), len (longueur), op, halo (épaisseur du halo), grow ([x, y] : ampleur de la respiration du halo),
 * tips (éclats au bout des rayons), runs (traits de lumière qui courent le long des rayons), seed.
 */
function backHalo(p) {
  const r = rng(p.seed);
  // halo d'or derrière le cadre : respire en grandissant (scale autour du centre de la bannière)
  let out = T(W / 2, H / 2, AF('swell', { t: 4.6, sx: p.grow[0], sy: p.grow[1] }, `<g transform="translate(${-W / 2} ${-H / 2})">${rim(-2, '#e8b94a', p.halo, 0.5)}${rim(-4.5, '#f0c35a', p.halo * 0.6, 0.22)}</g>`, true));
  const rays = [];
  const short = ['', '', ''];
  for (let k = 0; k < p.n; k++) {
    const a = (k / p.n) * Math.PI * 2 + 0.03 + (r() - 0.5) * 0.04;
    const [ex, ey] = edgeAt(a);
    const L = p.len * (k % 2 ? between(r, 0.5, 0.72) : between(r, 0.85, 1.05));
    const wd = k % 2 ? 1.5 : 2.3;
    const bx = ex - Math.cos(a) * 3;
    const by = ey - Math.sin(a) * 3;
    rays.push({ a, bx, by, L });
    const shape = `<path d="M0 ${f1(-wd)}L${f1(L + 3)} 0L0 ${f1(wd)}Z" fill="#e7ad36" fill-opacity="${p.op}" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>`;
    // grands rayons : chacun s'allonge et se rétracte à son rythme ; petits rayons : trois groupes qui respirent
    if (k % 2 === 0) out += T(bx, by, AF('stretch', { t: between(r, 2.4, 4.8), b: -r() * 5, s0: f1(between(r, 0.4, 0.6)) }, shape, true), `rotate(${f1((a * 180) / Math.PI)})`);
    else short[Math.floor(k / 2) % 3] += T(bx, by, shape, `rotate(${f1((a * 180) / Math.PI)})`);
  }
  out += short.map((g, k) => A('breathe', { t: 3.2, b: -k * 1.07, lo: 0.25 }, g)).join('');
  // éclats au bout des grands rayons
  const long = rays.filter((_, k) => k % 2 === 0);
  for (let k = 0; k < p.tips; k++) {
    const ray = long[Math.floor(((k + 0.5) / p.tips) * long.length)];
    const tx = ray.bx + Math.cos(ray.a) * (ray.L + 3);
    const ty = ray.by + Math.sin(ray.a) * (ray.L + 3);
    out += T(tx, ty, A('tw', { t: between(r, 2.8, 4.2), b: -r() * 4 }, `${star4(4.6, '#fff4cf', 0.3)}${star4(2.4, '#fffbe8')}`, true));
  }
  // lumière qui court du centre vers l'extérieur le long des grands rayons
  for (let k = 0; k < p.runs; k++) {
    const ray = long[Math.floor(((k + 0.25) / p.runs) * long.length)];
    out += T(ray.bx, ray.by, AF('run', { t: between(r, 1.6, 2.4), b: -r() * 2.4, x: ray.L }, `<path d="M-2.6 0L0 -.9L2.6 0L0 .9Z" fill="#fffbe8"/>`, true), `rotate(${f1((ray.a * 180) / Math.PI)})`);
  }
  return out;
}
/** Un niveau de la Lueur du tour 3, avec l'auréole animée à la place de l'auréole fixe. */
const lueurAnimee = (L, back) => ({ ...L, m: Math.max(L.m, Math.ceil(back.len * 1.05 + 9)), draw: () => ({ ...L.draw(), back: backHalo(back) }) });

/* ------------------------------------------------------------------ */
/* Givre épais, en plus fin                                            */
/* ------------------------------------------------------------------ */
/** La vitre du tour 3, plus douce : opacité d'ensemble réduite. */
function vitreFine(p, op) {
  const d = vitre(p);
  return { ...d, over: `<g opacity="${op}">${d.over}</g>`, field: `<g opacity="${f1(op * 0.7)}">${d.field}</g>` };
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */
// Chaque palier de RULES sert au plus une fois sur la page ; le plus facile au niveau 1, le plus dur au dernier.

const ROWS = [
  {
    id: 'lueur',
    name: 'Lueur dorée',
    line: 'Trois niveaux. L’auréole derrière la bannière bouge maintenant à chaque niveau, de plus en plus : les rayons s’allongent et se rétractent chacun à son rythme, le halo respire en grandissant, puis des éclats naissent au bout des rayons et de la lumière y court.',
    items: [
      { key: 'un', title: 'Niveau 1', where: 'dessus', need: 'tr400', legend: 'Ton niveau 1 ; derrière, un halo qui respire et des rayons courts qui battent.', L: lueurAnimee(item(ROWS3, 'lueur', 'un'), { seed: 21, n: 14, len: 9, op: 0.75, halo: 4, grow: [1.03, 1.12], tips: 0, runs: 0 }) },
      { key: 'deux', title: 'Niveau 2', where: 'dessus', need: 'tr600', legend: 'Ton niveau 2 ; derrière, des rayons qui battent chacun à son rythme et des éclats au bout de quatre d’entre eux.', L: lueurAnimee(item(ROWS3, 'lueur', 'deux'), { seed: 22, n: 40, len: 16, op: 0.85, halo: 5, grow: [1.04, 1.18], tips: 4, runs: 0 }) },
      { key: 'trois', title: 'Niveau 3', where: 'dessus', need: 'tr1000', legend: 'L’ancien « Plus fort » ; derrière, une grande auréole qui bat, huit éclats et de la lumière qui court le long des rayons.', L: lueurAnimee(item(ROWS3, 'lueur', 'quatre'), { seed: 23, n: 48, len: 30, op: 0.95, halo: 7, grow: [1.06, 1.25], tips: 8, runs: 10 }) },
    ],
  },
  {
    id: 'givre',
    name: 'Givre',
    line: 'Le Givre épais en plus fin et plus subtil : germes plus petits, dendrites plus fines et plus nombreuses, voile plus léger. Deux dosages, pour n’en garder qu’un.',
    items: [
      { key: 'discret', title: 'Discret', where: 'dessus', need: 'x-clean', legend: 'Six petits germes très ramifiés, un voile à peine posé, une opacité douce.', L: { m: 10, draw: () => vitreFine({ seed: 11, germs: 6, space: 62, arms: [6, 8], L: [16, 26], dens: 0.95, w: 0.7, film: 2.5 }, 0.65) } },
      { key: 'present', title: 'Un peu plus présent', where: 'dessus', need: 'x-crush', legend: 'Sept germes, des dendrites un peu plus longues et un voile un peu plus marqué.', L: { m: 10, draw: () => vitreFine({ seed: 11, germs: 7, space: 58, arms: [6, 8], L: [20, 32], dens: 0.95, w: 0.85, film: 3.5 }, 0.85) } },
    ],
  },
  {
    id: 'brume',
    name: 'Brume de lande',
    line: 'Un seul niveau : les Volutes, telles quelles.',
    items: [
      { key: 'volutes', title: 'Volutes', where: 'dessus', need: 'g50', legend: 'Des volutes se lèvent du bas, enflent en roulant vers la droite et se dissipent.', L: item(ROWS3, 'brume', 'volutes') },
    ],
  },
  {
    id: 'eclairs',
    name: 'Éclairs',
    line: 'Deux niveaux, tels quels.',
    items: [
      { key: 'ii', title: 'Niveau 1', where: 'dessus', need: 'x-powers5', legend: 'Un éclair zèbre la plaque, avec quelques décharges sur le cadre.', L: ref1('eclairs', 1) },
      { key: 'iv', title: 'Niveau 2', where: 'dessus', need: 'x-turn3000', legend: 'Deux grands éclairs ramifiés, le flash, les décharges, la foudre du dehors et la pluie.', L: ref1('eclairs', 3) },
    ],
  },
  {
    id: 'braises',
    name: 'Braises',
    line: 'Retenues au tour 2 : deux niveaux, tels quels.',
    items: [
      { key: 'douces', title: 'Niveau 1 · Moins fortes', where: 'dessus', need: 'x-hot', legend: 'Retenues au tour 2 : peu d’escarbilles, plus petites, un fond qui chauffe à peine.', L: item(ROWS2, 'braises', 'douces') },
      { key: 'ardentes', title: 'Niveau 2 · Plus fortes', where: 'dessus', need: 'c-heroic', legend: 'Retenues au tour 2 : beaucoup d’escarbilles, sept braises qui palpitent, un fond rouge vif.', L: item(ROWS2, 'braises', 'ardentes') },
    ],
  },
  {
    id: 'arcanes',
    name: 'Arcanes',
    line: 'Retenues au tour 2 : l’anneau classique, puis les deux anneaux, niveau maximal.',
    items: [
      { key: 'classique', title: 'Niveau 1 · Classique', where: 'autour', need: 'w10', legend: 'Retenu au tour 2 : un anneau de runes qui tourne autour du cadre.', L: ref1('arcanes', 0) },
      { key: 'superieur', title: 'Niveau 2 · Supérieur', where: 'autour', need: 'w50', legend: 'Retenu au tour 2 : deux anneaux en sens contraire et des runes qui s’envolent. Niveau maximal.', L: ref1('arcanes', 2) },
    ],
  },
  {
    id: 'couronne',
    name: 'Arcanes, autre veine',
    line: 'Retenues au tour 2 : la couronne de runes, puis la couronne complète, allumée au hasard comme au tour 3.',
    items: [
      { key: 'iii', title: 'Niveau 1 · Couronne', where: 'autour', need: 'c-act', legend: 'Retenue au tour 2 : les runes s’allument du centre vers les bouts.', L: ref1('arcanes2', 2) },
      { key: 'complete', title: 'Niveau 2 · Couronne complète', where: 'autour', need: 'c-won', legend: 'Retenue au tour 2, dans sa version du tour 3 : chaque rune s’allume à son propre rythme, au hasard.', L: item(ROWS3, 'couronne', 'hasard') },
    ],
  },
];

const WHERE = { autour: 'autour', dessus: 'par-dessus' };
function rowHtml(R) {
  const side = Math.max(...R.items.map((it) => it.L.side ?? it.L.m));
  const top = Math.max(...R.items.map((it) => it.L.m));
  const k = side / (W + 2 * side);
  const pad = (extra) => f1((Math.max(0, extra) / W) * (1 - 2 * k) * 100);
  const stage = `--pi:${f1(k * 100)}%;--pt:${pad(top - 13)}%;--pb:${pad(top - 7.5)}%`;
  const cells = R.items.map((it) => {
    const rule = RULE[it.need];
    return `<figure class="le-cell" data-need="${it.need}">
      <figcaption class="le-cap"><span class="lef-title">${esc(it.title)}</span><span class="le-where le-where-${it.where}">${WHERE[it.where]}</span></figcaption>
      <div class="le-stage" style="${stage}">${banner(it.L)}</div>
      <p class="lef-legend">${esc(it.legend)}</p>
      <p class="le-need">${esc(rule?.label ?? it.need)}${rule?.desc && rule.group !== 'trophees' ? ` <span>(${esc(rule.desc.replace(/\.$/, ''))})</span>` : ''}</p>
      ${pickHtml(`${R.id}:${it.key}`, `${R.name}, ${it.title}`)}
    </figure>`;
  }).join('');
  return `<section class="le-row" id="lef-${R.id}" data-fx="${R.id}" aria-labelledby="lef-h-${R.id}">
    <header class="le-row-h"><h2 id="lef-h-${R.id}">${esc(R.name)}</h2><p>${esc(R.line)}</p></header>
    <div class="le-levels">${cells}</div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque niveau               */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-effets-final.choix.v1';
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
    const line = `${R.name}, ${it.title} (${WHERE[it.where]})${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Effets validés (catalogue final) :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
let rowsEl;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#lef-tally');
  if (t) t.textContent = n ? `${n} niveau${n > 1 ? 'x' : ''} gardé${n > 1 ? 's' : ''}` : 'Aucun niveau gardé pour l’instant';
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
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-effets-final.txt' });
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
  setSize(false); // une seule taille : 300 × 80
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

/** Dégradés des tours 2 et 3 dont les effets repris ont besoin (ceux du tour 1 viennent de defsHtml). */
const DEFS = `<svg class="le-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="le2-mist"><stop offset="0" stop-color="#f6f1e8" stop-opacity=".85"/><stop offset=".5" stop-color="#eee7da" stop-opacity=".45"/><stop offset="1" stop-color="#eee7da" stop-opacity="0"/></radialGradient>
</defs></svg>`;

export function mount(el) {
  root = el;
  rowsEl = el.querySelector('#lef-rows');
  el.insertAdjacentHTML('afterbegin', defsHtml() + DEFS);
  liveShine(false);
  render();
  el.querySelector('#lef-motion').addEventListener('click', (e) => {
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
    <span id="lef-tally" class="le-tally" aria-live="polite"></span>
    <button class="le-btn le-btn-main" type="button" id="lef-copy">Copier ma sélection</button>
    <button class="le-btn" type="button" id="lef-dl">Télécharger</button></div>`);
  el.querySelector('#lef-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#lef-dl').addEventListener('click', downloadPicks);
  syncTally();
}
