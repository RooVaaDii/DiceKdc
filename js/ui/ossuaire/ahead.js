// L'Ossuaire : images que l'écran suivant peut montrer (js/ui/images.js les prépare).
//
//   nextArt(s)   s = { meta, run, view } (session.state()) → URL, les plus probables d'abord
//   homeArt(s)   l'accueil du mode : décor, personnage, petits décors de la profondeur (préparés depuis l'écran Jouer)
//   allArt(run)  toutes les images du mode : le biome de la descente, ceux où il mène, puis le reste
//
// js/ui/ossuaire-porte.js les relit après chaque rendu du mode. tests/ossuaire-images.test.js dessine les vrais écrans et
// vérifie que leurs images étaient annoncées par l'écran d'avant : un écran qui change d'image se corrige ici.
import { portraitUrl, biomeArtUrl, sceneArtUrl, SCENE_IDS } from './art.js';
import { BIOMES, ENEMIES, HERITAGES, FIRST_BIOME, DEFAULT_HERITAGE } from '../../ossuaire/content/index.js';
import { availableStartBiomes, firstDescent, loadMeta, loadRun } from '../../ossuaire/core/meta.js';
import { reachableNodes, isFinalBiome } from '../../ossuaire/core/run.js';
import * as session from './session.js';

const foe = (id) => portraitUrl('enemy', id);
const heritage = (id) => portraitUrl('heritage', id);
const lg = (id) => biomeArtUrl(id, 'lg');
const sm = (id) => biomeArtUrl(id, 'sm');

/** L'écran d'entrée d'un biome, puis sa carte : le décor et le gardien. */
const entrance = (id) => [lg(id), foe(BIOMES[id]?.enemies?.boss)];

/** Ce que montre une salle, à sa porte (map.js) et une fois dedans. */
function room(n) {
  switch (n.kind) {
    case 'shop': return [sceneArtUrl('event-colporteur')];
    case 'forge': return [heritage('forgeron')];
    case 'gamble': return [foe('tenancier')];
    case 'sanctuary': return [sceneArtUrl('sanctuaire')];
    case 'event': return n.eventId ? [sceneArtUrl(`event-${n.eventId}`)] : [];
    default: return n.enemyId ? [foe(n.enemyId)] : [];
  }
}

/** Derrière le gardien : le Passeur et les biomes qu'il propose, ou la fin. */
function beyond(run) {
  if (isFinalBiome(run)) return [sceneArtUrl('fin-victoire'), ...run.biomePath.map(lg)];
  const to = BIOMES[run.map.biome]?.next ?? [];
  return [portraitUrl('npc', 'passeur'), ...to.map(lg), ...to.map((id) => foe(BIOMES[id]?.enemies?.boss))];
}

const alive = (run) => !!run && !session.ended(run);
/** Décor et personnage de l'accueil : ceux de la descente en cours, sinon le premier biome et le Fossoyeur. */
const front = (run) => [lg(alive(run) ? run.map.biome : FIRST_BIOME), heritage(alive(run) && HERITAGES[run.heritage] ? run.heritage : DEFAULT_HERITAGE)];
export const homeArt = ({ run }) => [...front(run), ...Object.keys(BIOMES).map(sm)];

export function nextArt({ meta, run, view }) {
  const live = alive(run);
  const start = entrance(FIRST_BIOME);
  if (view === 'prerun') return [...availableStartBiomes(meta).flatMap(entrance)];
  if (view || !run) {
    // accueil, chapelle, fin : l'accueil lui-même, puis la descente en cours ou celle qui va commencer
    const home = front(run);
    if (live) return [...new Set([...home, ...nextArt({ meta, run, view: null })])];
    const prep = firstDescent(meta) ? [] : [...Object.keys(HERITAGES).map(heritage), ...availableStartBiomes(meta).map(sm)];
    return [...new Set([...home, ...start, ...prep, sceneArtUrl('chapelle')])];
  }
  if (!live) return [];
  if (run.phase === 'passeur') return beyond(run).slice(1);
  const at = run.map.biome;
  const near = reachableNodes(run);
  const far = run.map.nodes.filter((n) => near.some((a) => a.next.includes(n.id)));
  const last = !near.length || near.some((n) => n.kind === 'boss');
  return [...new Set([
    ...near.flatMap(room),
    ...entrance(at),
    ...(last ? beyond(run) : []),
    ...far.flatMap(room),
  ])];
}

export function allArt(run) {
  const own = (id) => {
    const e = BIOMES[id].enemies;
    return [...entrance(id), ...e.normal.map(foe), ...e.elite.map(foe)];
  };
  const here = BIOMES[run?.map?.biome]?.id ?? FIRST_BIOME;
  const ids = [here, ...BIOMES[here].next, ...Object.keys(BIOMES)];
  return [...new Set([
    ...SCENE_IDS.map(sceneArtUrl),
    portraitUrl('npc', 'passeur'),
    ...Object.keys(HERITAGES).map(heritage),
    ...ids.flatMap(own),
    ...Object.keys(BIOMES).map(sm),
    ...Object.keys(ENEMIES).map(foe),
  ])];
}

/** État du mode, ou ce que la sauvegarde en dit tant qu'il n'est pas ouvert. */
export function state() {
  if (session.active()) return session.state();
  return { meta: loadMeta(), run: loadRun(), view: 'home' };
}
