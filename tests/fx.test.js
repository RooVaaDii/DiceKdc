// Effets de bannière v2 (js/ui/fx.js, lot C) : contrôles sur la chaîne rendue (docs/profil/INTEGRATION.md, 4 et 5.1).
// Le rendu (équivalence avec le labo, pauses, image figée calculée) est contrôlé en Chrome sans interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FX_BLEED, injectFx, ensureFx, mountBanners, setMotion } from '../js/ui/fx.js';
import { PARTS } from '../js/unlocks.js';

const IDS = ['brume-1', 'eclairs-1', 'eclairs-2', 'braises-1', 'braises-2', 'arcanes-1', 'arcanes-2', 'lueur-1', 'lueur-2', 'lueur-3', 'givre-1'];
const PLATE = '<div class="plate fr-parchemin" data-fx="x" style="--lbh:80"><span class="plate-in f-plein" aria-hidden="true"><i class="plate-light"></i></span><svg class="plate-frame" viewBox="0 0 300 80"></svg></div>';
const HS = [80, 68];
const added = (id, h) => injectFx(PLATE, id, { h }).length - PLATE.length;
/** Éléments animés d'une chaîne : groupes bfx-a (une animation CSS chacun) et SMIL. */
const animCount = (html) => (html.match(/class="bfx-a /g) ?? []).length + (html.match(/<animate\b/g) ?? []).length;
// plafonds du contrat (5.1)
const MAX_ANIM = 90;
const MAX_BYTES = 32 * 1024;

test('exports du contrat (3.5)', () => {
  assert.equal(typeof injectFx, 'function');
  assert.equal(typeof ensureFx, 'function');
  assert.equal(typeof mountBanners, 'function');
  assert.equal(typeof setMotion, 'function');
  assert.equal(FX_BLEED, 14);
});

test('PARTS.fx : chaque id (sauf aucun) est un effet connu', () => {
  const ids = PARTS.fx.map((p) => p.id).filter((id) => id !== 'aucun');
  assert.deepEqual([...ids].sort(), [...IDS].sort());
});

test('chaque effet pose au moins un calque bfx-lay, à h 80 et h 68', () => {
  for (const id of IDS) for (const h of HS) {
    const out = injectFx(PLATE, id, { h });
    assert.ok(/<svg class="bfx-lay bfx-(back|around|over)"/.test(out), `${id} h${h}`);
    assert.ok(out.endsWith('</div>'), id);
    assert.ok(out.includes(`viewBox="0 0 300 ${h}"`) || !out.includes('bfx-field'), `${id} : calque de fond à la hauteur ${h}`);
  }
});

test('aucun et id inconnu : la chaîne revient à l’identique', () => {
  assert.equal(injectFx(PLATE, 'aucun'), PLATE);
  assert.equal(injectFx(PLATE, 'aucun', { h: 68 }), PLATE);
  for (const old of ['halo', 'braises', 'flammes', 'arcane', 'eclairs', '', undefined, 'toString', '__proto__']) assert.equal(injectFx(PLATE, old), PLATE, String(old));
});

test('reposer un effet retire les calques du précédent', () => {
  const twice = injectFx(injectFx(PLATE, 'givre-1'), 'braises-1');
  assert.equal(twice, injectFx(PLATE, 'braises-1').replace(/bfx-rr-[\w-]+/g, ''));
  assert.equal(injectFx(injectFx(PLATE, 'lueur-3'), 'aucun'), PLATE);
});

test('ni animateMotion ni offset-path, ni dans les chaînes ni dans les sources', () => {
  const src = readFileSync(new URL('../js/ui/fx.js', import.meta.url), 'utf8') + readFileSync(new URL('../css/banner-fx.css', import.meta.url), 'utf8');
  assert.ok(!/animateMotion|offset-path|motion-path|backdrop-filter/.test(src));
  for (const id of IDS) for (const h of HS) {
    const out = injectFx(PLATE, id, { h });
    assert.ok(!/animateMotion|offset-path|motion-path/.test(out), id);
    // seul SMIL permis : le startOffset des anneaux de runes
    for (const m of out.matchAll(/<animate\b[^>]*attributeName="([^"]+)"/g)) assert.equal(m[1], 'startOffset', id);
  }
});

test('keyframes : transform et opacity seulement, toutes préfixées bfx-', () => {
  const css = readFileSync(new URL('../css/banner-fx.css', import.meta.url), 'utf8');
  const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)];
  assert.ok(frames.length >= 25);
  for (const [, name, body] of frames) {
    assert.ok(name.startsWith('bfx-'), name);
    for (const [, decls] of body.matchAll(/\{([^{}]*)\}/g)) {
      for (const d of decls.split(';').map((x) => x.trim()).filter(Boolean)) {
        assert.ok(/^(transform|opacity|animation-timing-function)\s*:/.test(d), `${name} : ${d}`);
      }
    }
  }
  assert.ok(!/animation\s*:\s*none/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'jamais animation: none (mouvement réduit figé)');
  assert.ok(css.includes('.plate.is-still *, html.bfx-hidden .plate * { animation-play-state: paused !important; }'));
  // Safari : masque toujours doublé
  assert.ok(css.includes('-webkit-mask-size') && css.includes('-webkit-mask-repeat'));
});

test('budget par effet : animations ≤ 90, chaîne ≤ 32 Ko (givre-1 compris)', () => {
  for (const id of IDS) for (const h of HS) {
    const out = injectFx(PLATE, id, { h });
    assert.ok(animCount(out) <= MAX_ANIM, `${id} h${h} : ${animCount(out)} animations`);
    assert.ok(added(id, h) <= MAX_BYTES, `${id} h${h} : ${added(id, h)} octets`);
  }
  // les allègements tiennent : givre sous 10 Ko et 60 animations, Lueur III sous 24 Ko
  assert.ok(added('givre-1', 80) < 10 * 1024);
  assert.ok(animCount(injectFx(PLATE, 'givre-1')) < 60);
  assert.ok(added('lueur-3', 80) < 24 * 1024);
});

test('masque over doublé en -webkit-, découpe du givre en clip-path CSS (sans id)', () => {
  for (const id of IDS) {
    const out = injectFx(PLATE, id);
    for (const [style] of out.matchAll(/class="bfx-lay bfx-over"[^>]*style="[^"]*"/g)) {
      if (style.includes('mask-image')) assert.ok(style.includes('-webkit-mask-image'), id);
    }
  }
  const g = injectFx(PLATE, 'givre-1');
  assert.ok(/bfx-over"[^>]*-webkit-clip-path:polygon\(/.test(g));
  assert.ok(!/clipPath|clip-path="url/.test(g));
});

test('id uniques par bannière : 10 bannières sur une page', () => {
  const page = [...IDS, 'arcanes-2', 'givre-1'].map((id, k) => injectFx(PLATE, id, { h: HS[k % 2] })).join('');
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'id en double');
  // les seuls id posés par bannière sont ceux des anneaux de runes, et chaque renvoi vise un id existant ou partagé
  assert.ok(ids.every((x) => x.startsWith('bfx-rr-')));
  for (const [, ref] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(ref) || /^bfx-(gv\w+-\d+-\d+-\d+|dash|dash-s|tip)$/.test(ref), ref);
  for (const [, ref] of page.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ref.startsWith('bfx-'), ref);
});

test('image figée (mouvement réduit) non vide pour chaque effet', () => {
  // au moins un groupe qui ne s'éteint jamais (respiration, dérive, éclat de bord…), ou une image figée choisie (--sb)
  const ALWAYS = /class="bfx-a bfx-(breathe|drift|sway|pulse|flash|tipglow|flare)\b|--sb:/;
  for (const id of IDS) assert.ok(ALWAYS.test(injectFx(PLATE, id)), id);
});

test('sans document (node) : rien ne casse', () => {
  assert.doesNotThrow(() => ensureFx(null));
  assert.doesNotThrow(() => setMotion(null, false));
  assert.equal(typeof mountBanners(null), 'function');
});

test('anneaux de runes : préfixe de session sans chiffre (js/core.js, plateKey, reconnaît la bannière redessinée)', () => {
  const a = injectFx(PLATE, 'arcanes-2', { h: 68 });
  const b = injectFx(PLATE, 'arcanes-2', { h: 68 });
  const id = a.match(/id="(bfx-rr-[^"]+)"/)[1];
  assert.match(id, /^bfx-rr-[a-z]{5}-\d+$/);
  // même règle que plateKey : seuls les chiffres de fin changent d'une pose à l'autre
  const key = (s) => s.replace(/(id="|#)([A-Za-z_-]+)\d+([A-Za-z_-]*)(?=["),\s])/g, '$1$2~$3');
  assert.notEqual(a, b);
  assert.equal(key(a), key(b));
});

test('mouvement réduit : durée et image figée reposées plus précises que css/app.css (*)', () => {
  const css = readFileSync(new URL('../css/banner-fx.css', import.meta.url), 'utf8');
  const reduce = css.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)[1];
  assert.match(reduce, /\.bfx-a \{[^}]*animation-duration: var\(--t, 4s\) !important/);
  assert.match(reduce, /\.bfx-a \{[^}]*animation-delay: var\(--sb, var\(--b, 0s\)\) !important/);
  const plate = readFileSync(new URL('../css/plate.css', import.meta.url), 'utf8');
  const pr = plate.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)[1];
  for (const sel of ['.rf-glints', '.rf-vein i', '.rf-sheen', '.plate-shine svg', '.plate-sparks i']) assert.ok(pr.includes(sel), sel);
});

test('bannière cuite : animations retirées sous .is-baked seulement, will-change rendu quand elle est figée', () => {
  const css = readFileSync(new URL('../css/banner-fx.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual([...css.matchAll(/([^{}]+)\{[^}]*animation-name: none/g)].map((m) => m[1].trim()), ['.plate.is-baked *']);
  for (const sel of ['.plate.is-still > .bfx-lay', '.bfx-still .plate > .bfx-lay', 'html.bfx-hidden .plate > .bfx-lay']) assert.ok(css.includes(sel), sel);
  // les calques qui s'animent eux-mêmes n'ont pas de will-change permanent
  const plate = readFileSync(new URL('../css/plate.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/will-change/.test(plate));
});

test('sans document (node) : plus de reflet SMIL ni d’import à la volée', () => {
  const src = readFileSync(new URL('../js/ui/fx.js', import.meta.url), 'utf8');
  assert.ok(!/plate-defs-live|liveShine|import\(/.test(src));
});
