import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plateHtml, partPreview, frameThumb } from '../js/ui/plate.js';
import { medalSvg, partSwatch, furLayer } from '../js/ui/arms.js';
import { medallionSvg, prestigeCard, PRESTIGE_ART } from '../js/ui/prestige.js';
import { LYS } from '../js/ui/art.js';
import { DEFAULT_LOOK, PARTS, PRESTIGE, RULES, tierOf, MEDALS_MAX } from '../js/unlocks.js';

// joueur de niveau 1 (aucune partie) et joueur de niveau élevé
const novice = { name: 'Ysolde', head: null, trophies: 0, games: 0, wins: 0, unlocks: [] };
const veteran = { name: 'Perceval', head: null, trophies: 905, games: 400, wins: 220, unlocks: [] };
const look = (o = {}) => ({ ...DEFAULT_LOOK, medals: ['tr350', 'w5'], ...o });
const lis = (html) => (html.match(/<li style="--i:/g) ?? []).length;

test('plateHtml : h 80 et h 68 sans écu, ruban, décor ni bannière fine ; deux médailles', () => {
  for (const h of [80, 68]) {
    const html = plateHtml(veteran, look(), { h });
    for (const gone of ['plate-slim', 'plate-arms', 'plate-decor', 'plate-lvl']) assert.ok(!html.includes(gone), `${gone} à h ${h}`);
    assert.equal(lis(html), MEDALS_MAX);
    assert.equal(MEDALS_MAX, 2);
    assert.match(html, new RegExp(`style="--lbh:${h};`));
    assert.match(html, /<i class="plate-light"><\/i>/);
    assert.ok(html.trimEnd().endsWith('</div>'));
    assert.equal(html.includes('plate-h68'), h === 68);
    assert.equal(html.includes('plate-xp'), h === 80);
  }
});

test('plateHtml : pastille de classement si et seulement si rankN', () => {
  assert.ok(!plateHtml(veteran, look(), { h: 68 }).includes('plate-rkn'));
  const html = plateHtml(veteran, look(), { h: 68, rankN: 2 });
  assert.match(html, /<span class="plate-rkn plate-rkn-2" aria-hidden="true">2<\/span>/);
  assert.match(plateHtml(veteran, look(), { h: 68, rankN: 14 }), /<span class="plate-rkn" aria-hidden="true">14<\/span>/);
});

test('plateHtml : médaillon « Sans rang » sous le niveau 5, rang porté au-dessus', () => {
  const low = plateHtml(novice, look());
  assert.match(low, /aria-label="Bannière de Ysolde, niveau 1, Sans rang"/);
  assert.match(low, /plate-lay-med prs-novice/);
  const at = (L) => plateHtml(novice, look(), { level: L });
  assert.match(at(4), /niveau 4, Sans rang"/);
  assert.match(at(5), /niveau 5, Écuyer"/);
  assert.match(at(52), /niveau 52, Duc"/);
  assert.match(plateHtml(novice, look({ prestige: 'chevalier' }), { level: 52 }), /niveau 52, Chevalier"/);
  assert.match(medallionSvg(null, 3, { h: 68 }), /^<svg class="plate-lay plate-lay-med[^"]*"[^>]* viewBox="0 0 300 68"/);
});

test('plateHtml : le meuble est posé en haut, sans lys du cadre', () => {
  for (const f of PARTS.frame) {
    const html = plateHtml(novice, look({ frame: f.id, charge: 'aucun' }), { fx: false });
    assert.ok(html.includes('plate-lay-top'), f.id);
    assert.ok(!html.includes(LYS), `lys dans ${f.id}`);
    assert.ok(plateHtml(novice, look({ frame: f.id, charge: 'de' })).includes('plate-meuble"><g transform'), f.id);
  }
});

test('fourrures : calque sur la bannière, motif dans la pastille', () => {
  const html = plateHtml(veteran, look({ t1: 'hermine', field: 'parti' }));
  assert.match(html, /class="plate-fur"/);
  assert.match(html, /url\(#pl-fur-hermine\)/);
  assert.ok(!plateHtml(veteran, look({ t1: 'gueules' })).includes('plate-fur'));
  assert.equal(furLayer({ t1: 'vair', t2: 'or', field: 'damas' }, 80), '', 'fond riche : pas de fourrure');
  const sw = partSwatch('tincture', 'vair', look());
  assert.match(sw, /pl-fur-vair/);
  assert.match(sw, /sw-tinct-fur/);
});

test('ciels de nuit et rayons : calques à part', () => {
  const sky = plateHtml(veteran, look({ field: 'constellations' }));
  assert.match(sky, /plate-sky plate-sky-1/);
  assert.match(sky, /plate-sky-twl/);
  assert.ok(!sky.includes('rf-shoot'));
  assert.match(plateHtml(veteran, look({ field: 'etoiles' })), /plate-sky plate-sky-0/);
  assert.match(plateHtml(veteran, look({ field: 'rayons' })), /<svg class="plate-rays"/);
  // un fond retiré revient en plein
  assert.match(plateHtml(veteran, look({ field: 'chevron' })), /plate-in f-plein/);
});

test('medalSvg : la rareté vient de tierOf', () => {
  for (const r of RULES) {
    const t = tierOf(r.id);
    const svg = medalSvg(r.id);
    assert.match(svg, new RegExp(`data-rarity="${Math.min(5, Math.max(1, t))}"`), r.id);
    assert.match(svg, new RegExp(`medal-r${Math.min(5, Math.max(1, t))}`), r.id);
  }
  assert.equal(medalSvg('inconnu'), '');
});

test('vignettes : cadre et effet en petite bannière, meuble seul, cartes de prestige', () => {
  const pv = partPreview('frame', 'or', look());
  assert.match(pv, /plate fr-or[^"]*plate-mini sw-plate/);
  assert.ok(!pv.includes('plate-xp'));
  assert.match(partSwatch('charge', 'de', look()), /^<svg class="sw-arms sw-meuble" viewBox="0 0 100 100"/);
  assert.match(frameThumb('givre', look()), /^<svg class="plate-fthumb"/);
  for (const r of PRESTIGE) {
    assert.ok(PRESTIGE_ART[r.id], r.id);
    for (const st of ['locked', 'open', 'worn']) assert.match(prestigeCard(r.id, st, '3 niveaux'), /class="prs-card/);
  }
  assert.match(prestigeCard('baron', 'locked', '3 niveaux'), /verrouillé, encore 3 niveaux/);
});

test('effet du classement posé par le contrôleur (data-fxh) ; ailleurs dans la chaîne (morph) ; liveShine sans effet', async () => {
  const lazy = plateHtml(veteran, look({ fx: 'lueur-3' }), { h: 68, rankN: 4 });
  assert.match(lazy, /data-fx="lueur-3" data-fxh="68"/);
  assert.ok(!lazy.includes('bfx-lay'));
  // profil, en ligne, aperçu : sous un conteneur mis à jour sur place, l'effet est dans le modèle
  const eager = plateHtml(veteran, look({ fx: 'lueur-3' }), { h: 80 });
  assert.ok(eager.includes('bfx-lay') && !eager.includes('data-fxh'));
  assert.ok(plateHtml(veteran, look({ fx: 'lueur-3' }), { h: 80, lazyFx: true }).includes('data-fxh="80"'));
  assert.ok(!plateHtml(veteran, look({ fx: 'aucun' }), { rankN: 1 }).includes('data-fxh'));
  assert.ok(!plateHtml(veteran, look({ fx: 'lueur-3' }), { fx: false, rankN: 1 }).includes('data-fxh'));
  const mini = partPreview('fx', 'givre-1', look());
  assert.ok(mini.includes('bfx-lay') && !mini.includes('data-fxh'));
  const { liveShine } = await import('../js/ui/plate.js');
  assert.equal(liveShine(true), undefined);
  assert.equal(liveShine.length, 0);
});

test('gemmes : éclats en quatre groupes de deux calques (8 animations), même nombre d’éclats ; rangées de pierres partagées', () => {
  for (const h of [80, 68]) {
    const html = plateHtml(veteran, look({ field: 'gemmes', frame: 'royal', fx: 'aucun' }), { h });
    assert.equal((html.match(/class="rf-glints rf-gl-[sb]"/g) ?? []).length, 8, `h${h}`);
    assert.ok(!html.includes('rf-glint"'));
    const big = [...html.matchAll(/class="rf-glints rf-gl-b"[^>]*>(.*?)<\/svg>/g)].reduce((n, m) => n + (m[1].match(/<use href="#rfg/g) ?? []).length, 0);
    assert.equal(big, h === 80 ? 32 : 28, `éclats h${h}`);
    // fond et cadre : au plus 16 animations (contrat 5.1) avec le cadre Royal (reflet + 7 étincelles)
    const anims = (html.match(/class="rf-glints /g) ?? []).length + (html.match(/class="plate-shine"/g) ?? []).length + (html.match(/<i style="--i:\d"><\/i>/g) ?? []).length;
    assert.equal(anims, 16, `h${h}`);
    // pierres : deux rangées en defs, reprises par <use y>
    assert.match(html, /<g id="rf[a-z]*\d+ra">/);
    assert.ok((html.match(/<use href="#rf\d+r[ab]" y=/g) ?? []).length >= 8);
  }
});
