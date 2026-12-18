// L'Ossuaire : dessins du mode (js/ui/ossuaire/art.js, img/modes/ossuaire.svg).
// Chaque id de contenu produit un SVG non vide, bien formé (balises équilibrées, attributs entre guillemets),
// masqué aux lecteurs d'écran, à la taille demandée ; même id → même dessin ; deux ennemis → deux sceaux distincts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import * as ART from '../js/ui/ossuaire/art.js';
import { ENEMIES, BIOMES, RELICS, RUNES, TRAITS, HERITAGES } from '../js/ossuaire/content/index.js';

const NODE_KINDS = ['combat', 'elite', 'boss', 'shop', 'forge', 'event', 'treasure', 'rest', 'cursed', 'sanctuary', 'gamble'];
const VOID = new Set(['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'use', 'stop']);

/** Vérifie qu'une chaîne est un fragment XML bien formé ; renvoie la liste des balises ouvrantes. */
function wellFormed(str) {
  const stack = [];
  const tags = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>|<!--[\s\S]*?-->/g;
  let last = 0;
  let m;
  while ((m = re.exec(str))) {
    const between = str.slice(last, m.index);
    assert.ok(!/[<>]/.test(between), `texte avec < ou > hors balise : ${between.slice(0, 60)}`);
    last = re.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    const [, close, name, , self] = m;
    if (close) {
      assert.equal(stack.pop(), name, `fermeture inattendue </${name}>`);
    } else {
      tags.push(name);
      if (!self) stack.push(name);
      else assert.ok(VOID.has(name) || name === 'g', `auto-fermante inattendue <${name}/>`);
    }
  }
  assert.ok(!/[<>]/.test(str.slice(last)), 'reste du texte mal formé');
  assert.deepEqual(stack, [], `balises non fermées : ${stack.join(', ')}`);
  return tags;
}

function checkSvg(out, { size, viewBox }) {
  assert.equal(typeof out, 'string');
  assert.ok(out.startsWith('<svg '), 'commence par <svg');
  assert.ok(out.endsWith('</svg>'), 'finit par </svg>');
  assert.match(out, /aria-hidden="true"/);
  assert.match(out, /focusable="false"/);
  assert.match(out, new RegExp(`viewBox="${viewBox}"`));
  assert.match(out, new RegExp(`width="${size}" height="${size}"`));
  assert.ok(!/undefined|NaN|null|\[object/.test(out), 'aucune valeur manquante dans le dessin');
  const tags = wellFormed(out);
  const drawn = tags.filter((t) => VOID.has(t));
  assert.ok(drawn.length >= 1, 'au moins une forme dessinée');
}

test('sceaux : chaque ennemi, aux trois rangs, bien formé et déterministe', () => {
  const ids = Object.keys(ENEMIES);
  assert.equal(ids.length, 65);
  for (const id of ids) {
    const a = ART.enemySigil(id);
    checkSvg(a, { size: 32, viewBox: '0 0 48 48' });
    assert.equal(ART.enemySigil(id), a, `${id} : même dessin à chaque appel`);
    const tier = ENEMIES[id].tier;
    assert.match(a, new RegExp(`oss-sigil-${tier === 'boss' ? 'boss' : tier === 'elite' ? 'elite' : 'normal'}`), `${id} : rang du registre`);
    checkSvg(ART.enemySigil(id, { size: 64, boss: true }), { size: 64, viewBox: '0 0 48 48' });
    checkSvg(ART.enemySigil(id, { size: 28, elite: true, boss: false }), { size: 28, viewBox: '0 0 48 48' });
    assert.match(ART.enemySigil(id, { elite: true, boss: false }), /oss-sigil-elite/);
    assert.match(ART.enemySigil(id, { elite: false, boss: false }), /oss-sigil-normal/);
  }
});

test('sceaux : deux ennemis ne partagent jamais le même sceau', () => {
  const seen = new Map();
  for (const id of Object.keys(ENEMIES)) {
    const out = ART.enemySigil(id);
    assert.ok(!seen.has(out), `${id} et ${seen.get(out)} ont le même sceau`);
    seen.set(out, id);
  }
});

test('sceaux : un id inconnu donne quand même un dessin stable', () => {
  const a = ART.enemySigil('inconnu_42');
  checkSvg(a, { size: 32, viewBox: '0 0 48 48' });
  assert.equal(ART.enemySigil('inconnu_42'), a);
});

test('biomes : emblème et teinte pour les 9 biomes', () => {
  const ids = Object.keys(BIOMES);
  assert.equal(ids.length, 9);
  const tints = new Set();
  for (const id of ids) {
    checkSvg(ART.biomeEmblem(id), { size: 32, viewBox: '0 0 48 48' });
    checkSvg(ART.biomeEmblem(id, { size: 52 }), { size: 52, viewBox: '0 0 48 48' });
    const t = ART.biomeTint(id);
    assert.match(t, /^#[0-9a-f]{6}$/i, `${id} : teinte hexadécimale`);
    tints.add(t);
  }
  assert.equal(tints.size, 9, 'neuf teintes distinctes');
  assert.match(ART.biomeTint('nulle_part'), /^#[0-9a-f]{6}$/i);
  checkSvg(ART.biomeEmblem('nulle_part'), { size: 32, viewBox: '0 0 48 48' });
});

test('nœuds : une icône par type, distincte', () => {
  const seen = new Set();
  for (const k of NODE_KINDS) {
    const out = ART.nodeIcon(k, { size: 26 });
    checkSvg(out, { size: 26, viewBox: '0 0 24 24' });
    assert.match(out, /currentColor/, 'couleur du texte');
    assert.ok(!seen.has(out), `${k} : icône en double`);
    seen.add(out);
  }
  checkSvg(ART.nodeIcon('inconnu'), { size: 32, viewBox: '0 0 24 24' });
});

test('reliques : chaque relique a son objet, distinct', () => {
  const ids = Object.keys(RELICS);
  assert.equal(ids.length, 45);
  const seen = new Map();
  for (const id of ids) {
    const out = ART.relicIcon(id, { size: 24 });
    checkSvg(out, { size: 24, viewBox: '0 0 24 24' });
    assert.ok(!seen.has(out), `${id} et ${seen.get(out)} : même icône`);
    seen.set(out, id);
  }
  checkSvg(ART.relicIcon('inconnue'), { size: 32, viewBox: '0 0 24 24' });
});

test('runes : 12 pierres gravées, distinctes', () => {
  const ids = Object.keys(RUNES);
  assert.equal(ids.length, 12);
  const seen = new Set();
  for (const id of ids) {
    const out = ART.runeIcon(id, { size: 40 });
    checkSvg(out, { size: 40, viewBox: '0 0 24 24' });
    assert.ok(!seen.has(out), `${id} : signe en double`);
    seen.add(out);
  }
});

test('traits : 10 marques, distinctes, et un repli', () => {
  const ids = Object.keys(TRAITS);
  assert.equal(ids.length, 10);
  const seen = new Set();
  for (const id of ids) {
    const out = ART.traitMark(id, { size: 14 });
    checkSvg(out, { size: 14, viewBox: '0 0 16 16' });
    assert.ok(!seen.has(out), `${id} : marque en double`);
    seen.add(out);
  }
  checkSvg(ART.traitMark('ardent'), { size: 32, viewBox: '0 0 16 16' });
  checkSvg(ART.traitMark('inconnu'), { size: 32, viewBox: '0 0 16 16' });
});

test('héritages : 6 écus distincts', () => {
  const ids = Object.keys(HERITAGES);
  assert.equal(ids.length, 6);
  const seen = new Set();
  for (const id of ids) {
    const out = ART.heritageCrest(id, { size: 56 });
    checkSvg(out, { size: 56, viewBox: '0 0 48 48' });
    assert.ok(!seen.has(out), `${id} : écu en double`);
    seen.add(out);
  }
});

test('classe en plus : nettoyée, ajoutée à oss-art', () => {
  const out = ART.relicIcon('chope', { cls: 'x-a"><script>' });
  assert.ok(!/<script/.test(out));
  assert.match(out, /class="oss-art oss-art-relic x-ascript"/);
});

test('bannière : BANNER_URL pointe sur img/modes/ossuaire.svg, fichier SVG bien formé', () => {
  assert.match(ART.BANNER_URL, /\/img\/modes\/ossuaire\.svg$/);
  const file = readFileSync(fileURLToPath(ART.BANNER_URL), 'utf8').trim();
  assert.ok(file.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), 'espace de noms SVG (fichier servi en <img>)');
  assert.match(file, /viewBox="0 0 96 96"/);
  assert.ok(!/<image|href="http|data:image/.test(file), 'aucune image raster ni ressource externe');
  wellFormed(file);
});
