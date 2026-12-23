// L'Ossuaire : dessins du mode (js/ui/ossuaire/art.js, img/modes/ossuaire.webp).
// Chaque id de contenu produit un SVG non vide, bien formé (balises équilibrées, attributs entre guillemets),
// masqué aux lecteurs d'écran, à la taille demandée ; même id → même dessin ; deux ennemis → deux sceaux distincts.
// Portraits peints : chaque ennemi, héritage et le Passeur ont leur WebP sur disque, et l'URL produite pointe dessus.
// Décors et lieux peints : chaque biome (deux tailles), chaque évènement d'autel, la chapelle, le sanctuaire et les
// deux fins ont leur WebP sur disque ; biomeArt / sceneArt pointent dessus, chargés à la demande.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import * as ART from '../js/ui/ossuaire/art.js';
import { ENEMIES, BIOMES, RELICS, RUNES, TRAITS, HERITAGES, EVENTS } from '../js/ossuaire/content/index.js';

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

test('bannière : BANNER_URL pointe sur img/modes/ossuaire.webp, image WebP présente', () => {
  assert.match(ART.BANNER_URL, /\/img\/modes\/ossuaire\.webp$/);
  const file = fileURLToPath(ART.BANNER_URL);
  assert.ok(existsSync(file) && statSync(file).size > 1000, 'fichier présent et non vide');
  const head = readFileSync(file).subarray(0, 12).toString('latin1');
  assert.ok(head.startsWith('RIFF') && head.slice(8) === 'WEBP', 'signature WebP');
});

/* ------------------------------------------------------------------ */
/* Portraits peints (img/ossuaire/**)                                   */
/* ------------------------------------------------------------------ */


/** Le fichier WebP derrière une URL de portrait : présent, non vide, signature RIFF/WEBP. */
function webpAt(url, what) {
  assert.match(url, /^file:.*\/img\/ossuaire\/(monstres|heritages|personnages)\/[\w-]+\.webp$/, `${what} : URL ${url}`);
  const file = fileURLToPath(url);
  assert.ok(existsSync(file), `${what} : fichier absent ${file}`);
  assert.ok(statSync(file).size > 1000, `${what} : fichier vide`);
  const head = readFileSync(file).subarray(0, 12).toString('latin1');
  assert.ok(head.startsWith('RIFF') && head.slice(8) === 'WEBP', `${what} : pas un WebP`);
}
/** HTML bien formé : l'<img> (balise vide du HTML) mise à part, le reste en XML strict. */
const wellHtml = (html) => wellFormed(html.replace(/<img [^>]*>/g, ''));
/** L'<img> du portrait : son src, ses attributs de chargement. */
function imgOf(html) {
  const m = html.match(/<img [^>]*>/);
  assert.ok(m, 'une balise <img>');
  const attr = (k) => m[0].match(new RegExp(`\\s${k}="([^"]*)"`))?.[1] ?? null;
  return { tag: m[0], src: attr('src'), alt: attr('alt'), loading: attr('loading'), decoding: attr('decoding'), kind: attr('data-oss-portrait') };
}

test('portraits : chaque ennemi a son fichier, et enemyPortrait pointe dessus', () => {
  const ids = Object.keys(ENEMIES);
  assert.equal(ids.length, 65);
  for (const id of ids) {
    webpAt(ART.portraitUrl('enemy', id), id);
    const out = ART.enemyPortrait(id);
    wellHtml(out);
    const img = imgOf(out);
    assert.equal(img.src, ART.portraitUrl('enemy', id), `${id} : l'image pointe sur son fichier`);
    assert.equal(img.kind, 'enemy');
    assert.equal(img.alt, '', `${id} : alt vide par défaut (le nom est affiché à côté)`);
    assert.equal(img.decoding, 'sync', `${id} : petite image, décodée avec l'écran`);
    assert.match(img.tag, / data-soft /, `${id} : fondu si elle se fait attendre`);
    assert.equal(img.loading, 'lazy', `${id} : chargé à la demande hors combat`);
    assert.equal(ART.enemyPortrait(id), out, `${id} : même portrait à chaque appel`);
    assert.ok(!/undefined|NaN|null|\[object/.test(out.replace(/data-oss-pt="[^"]*"/, '')), `${id} : aucune valeur manquante`);
  }
});

test('portraits : le rang se lit au médaillon (normal, élite avec ruban, boss couronné)', () => {
  for (const [id, def] of Object.entries(ENEMIES)) {
    const tier = def.tier === 'boss' ? 'boss' : def.tier === 'elite' ? 'elite' : 'normal';
    const out = ART.enemyPortrait(id);
    assert.match(out, new RegExp(`class="oss-pt oss-pt-enemy is-${tier}`), `${id} : rang du registre`);
    assert.equal(/oss-pt-crown/.test(out), tier === 'boss', `${id} : couronne seulement pour un boss`);
    assert.equal(/oss-pt-rib/.test(out), tier === 'elite', `${id} : ruban seulement pour une élite`);
  }
  const elite = ART.enemyPortrait('squelette', { rank: 'elite', ribbon: 'Blindé' });
  assert.match(elite, /is-elite/);
  assert.match(elite, /<span class="oss-pt-rib">Blindé<\/span>/);
  assert.doesNotMatch(ART.enemyPortrait('squelette', { rank: 'elite', ribbon: false }), /oss-pt-rib/);
  assert.match(ART.enemyPortrait('squelette', { rank: 'elite', ribbon: '<b>x' }), /<span class="oss-pt-rib">&#60;b&#62;x<\/span>/, 'ruban échappé');
  assert.match(ART.enemyPortrait('squelette', { rank: 'boss' }), /is-boss[^>]*>.*oss-pt-crown/);
  assert.match(ART.enemyPortrait('squelette', { size: 72 }), /style="--oss-pt:72px"/);
  assert.doesNotMatch(ART.enemyPortrait('squelette', { lazy: false }), /loading=/, 'en combat : chargement immédiat');
  assert.match(ART.enemyPortrait('squelette', { lazy: false }), /fetchpriority="high"/, 'et en tête de file');
  assert.match(ART.enemyPortrait('squelette', { unknown: true }), /is-unknown[^>]*>.*<span class="oss-pt-q">\?<\/span>/, 'silhouette et « ? »');
  assert.equal(ART.rankBanner('Le Roi', 'boss'), '<span class="oss-pt-banner">Le Roi</span>');
  assert.equal(ART.rankBanner('Goule', 'elite'), 'Goule');
});

test('portraits : héritages et Passeur ont leur fichier, et les fonctions pointent dessus', () => {
  const ids = Object.keys(HERITAGES);
  assert.equal(ids.length, 6);
  for (const id of ids) {
    webpAt(ART.portraitUrl('heritage', id), id);
    const out = ART.heritagePortrait(id, { size: 52 });
    wellHtml(out);
    assert.equal(imgOf(out).src, ART.portraitUrl('heritage', id));
    assert.equal(imgOf(out).kind, 'heritage');
    assert.match(ART.heritagePortrait(id, { unknown: true }), /is-unknown/, `${id} : verrouillé en silhouette`);
  }
  webpAt(ART.portraitUrl('npc', 'passeur'), 'passeur');
  const p = ART.npcPortrait('passeur', { size: 92 });
  wellHtml(p);
  assert.equal(imgOf(p).src, ART.portraitUrl('npc', 'passeur'));
  assert.equal(imgOf(p).kind, 'npc');
});

test('portraits : URL sûres, sorte inconnue refusée', () => {
  assert.equal(ART.portraitUrl('autre', 'squelette'), '');
  assert.match(ART.portraitUrl('enemy', '../../x"y'), /\/img\/ossuaire\/monstres\/xy\.webp$/, 'id réduit à un nom de fichier');
});

/* ------------------------------------------------------------------ */
/* Décors des biomes et lieux peints (img/ossuaire/biomes|scenes)       */
/* ------------------------------------------------------------------ */

/** Le WebP derrière une URL de décor ou de lieu, et ses dimensions (en-tête VP8/VP8L/VP8X). */
function webpPic(url, what) {
  assert.match(url, /^file:.*\/img\/ossuaire\/(biomes|scenes)\/[\w-]+\.webp$/, `${what} : URL ${url}`);
  const file = fileURLToPath(url);
  assert.ok(existsSync(file), `${what} : fichier absent ${file}`);
  assert.ok(statSync(file).size > 1000, `${what} : fichier vide`);
  const b = readFileSync(file);
  assert.ok(b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP', `${what} : pas un WebP`);
  const chunk = b.subarray(12, 16).toString('latin1');
  if (chunk === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
  if (chunk === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  const v = b.readUInt32LE(21);
  return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 };
}
/** L'<img> d'une peinture : attributs. */
function picOf(html) {
  const m = html.match(/<img [^>]*>/);
  assert.ok(m, 'une balise <img>');
  const attr = (k) => m[0].match(new RegExp(`\\s${k}="([^"]*)"`))?.[1] ?? null;
  return { src: attr('src'), alt: attr('alt'), loading: attr('loading'), decoding: attr('decoding'), kind: attr('data-oss-picimg'), w: attr('width'), h: attr('height') };
}

test('décors : chaque biome a ses deux fichiers, et biomeArt pointe dessus', () => {
  const ids = Object.keys(BIOMES);
  assert.equal(ids.length, 9);
  for (const id of ids) {
    const lg = webpPic(ART.biomeArtUrl(id, 'lg'), `${id} (grand)`);
    const sm = webpPic(ART.biomeArtUrl(id, 'sm'), `${id} (petit)`);
    assert.match(ART.biomeArtUrl(id, 'sm'), new RegExp(`/biomes/${id}-sm\\.webp$`));
    assert.match(ART.biomeArtUrl(id), new RegExp(`/biomes/${id}\\.webp$`), 'grand par défaut');
    assert.ok(lg.w > sm.w, `${id} : le grand est plus large que le petit`);
    assert.equal(sm.w, 480, `${id} : petit en 480 px`);
    for (const size of ['sm', 'lg']) {
      const out = ART.biomeArt(id, { size });
      wellHtml(out);
      const img = picOf(out);
      assert.equal(img.src, ART.biomeArtUrl(id, size), `${id} ${size} : l'image pointe sur son fichier`);
      assert.equal(img.kind, 'biome');
      assert.equal(img.alt, '');
      assert.equal(img.decoding, size === 'sm' ? 'sync' : 'async', `${id} ${size} : un grand décor pas encore prêt ne retient pas l'écran`);
      assert.equal(img.loading, 'lazy');
      const dims = size === 'sm' ? sm : lg;
      assert.deepEqual([Number(img.w), Number(img.h)], [dims.w, dims.h], `${id} ${size} : width/height du fichier`);
      assert.match(out, new RegExp(`class="oss-pic oss-pic-biome is-${size}"`));
      assert.match(out, /style="--oss-tint:#[0-9a-f]{6};background-image:url\(data:image\/png;base64,[\w+/=]+\);background-size:cover;[^"]*"/i, `${id} : fond d'attente`);
      assert.equal(ART.biomeArt(id, { size }), out, `${id} : même rendu à chaque appel`);
    }
  }
});

test('lieux : chaque évènement, la chapelle, le sanctuaire et les deux fins ont leur fichier', () => {
  const events = Object.keys(EVENTS);
  assert.equal(events.length, 12);
  assert.equal(ART.SCENE_IDS.length, 16);
  for (const id of [...events.map((e) => `event-${e}`), 'chapelle', 'sanctuaire', 'fin-victoire', 'fin-defaite']) {
    assert.ok(ART.SCENE_IDS.includes(id), `${id} : listé`);
  }
  for (const id of ART.SCENE_IDS) {
    const dims = webpPic(ART.sceneArtUrl(id), id);
    const out = ART.sceneArt(id);
    wellHtml(out);
    const img = picOf(out);
    assert.equal(img.src, ART.sceneArtUrl(id));
    assert.equal(img.kind, 'scene');
    assert.equal(img.decoding, 'sync');
    assert.equal(img.loading, 'lazy');
    assert.match(out, /background-image:url\(data:/, `${id} : fond d'attente`);
    assert.ok(Math.abs(Number(img.w) - dims.w) <= 2 && Math.abs(Number(img.h) - dims.h) <= 5, `${id} : rapport du fichier (${dims.w}×${dims.h})`);
  }
  for (const e of events) assert.equal(ART.eventScene(e), ART.sceneArt(`event-${e}`), `${e} : eventScene`);
});

test('peintures : options, URL sûres', () => {
  assert.doesNotMatch(ART.biomeArt('puits', { lazy: false }), /loading=/);
  assert.match(ART.sceneArt('chapelle', { pos: '50% 62%' }), /--oss-pic-pos:50% 62%/);
  assert.doesNotMatch(ART.sceneArt('chapelle', { pos: '1px;color:red' }), /color:red/, 'position filtrée');
  assert.match(ART.sceneArt('chapelle', { cls: 'a"><b' }), /class="oss-pic oss-pic-scene is-scene ab"/);
  assert.match(ART.biomeArtUrl('../../x"y', 'sm'), /\/img\/ossuaire\/biomes\/xy-sm\.webp$/, 'id réduit à un nom de fichier');
  assert.match(ART.sceneArtUrl('../fin-victoire'), /\/img\/ossuaire\/scenes\/fin-victoire\.webp$/);
});
