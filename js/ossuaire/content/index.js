// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
import { AFFIXES } from './affixes.js';
import { CERCLES } from './cercles.js';
import { HERITAGES } from './heritages.js';
import { RUN_CURSES } from './runcurses.js';
import { TRAITS } from './traits.js';
import { BIOMES } from './biomes.js';
import { COMBOS, startingComboLevels } from './combos.js';
import { CURSES } from './curses.js';
import { DICE } from './dice.js';
import { ENEMIES } from './enemies.js';
import { EVENTS } from './events.js';
import { RELICS } from './relics.js';
import { RUNES } from './runes.js';
import { UNLOCKS } from './unlocks.js';
export { AFFIXES, BIOMES, CERCLES, COMBOS, CURSES, DICE, ENEMIES, EVENTS, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS, UNLOCKS, startingComboLevels };
/** Héritage par défaut. */
export const DEFAULT_HERITAGE = 'fossoyeur';
/** Cercle maximal. */
export const MAX_CERCLE = 8;
/** Id du dé de départ (dé standard 1–6). */
export const BASIC_DIE_ID = 'os';
/** Premier biome d'une run. */
export const FIRST_BIOME = 'catacombes';
function get(reg, id, what) {
    const v = reg[id];
    if (!v)
        throw new Error(`${what} inconnu : ${id}`);
    return v;
}
export const getDie = (id) => get(DICE, id, 'Dé');
export const getRelic = (id) => get(RELICS, id, 'Relique');
export const getRune = (id) => get(RUNES, id, 'Rune');
export const getEnemy = (id) => get(ENEMIES, id, 'Ennemi');
export const getEvent = (id) => get(EVENTS, id, 'Évènement');
export const getBiome = (id) => get(BIOMES, id, 'Biome');
export const getUnlock = (id) => get(UNLOCKS, id, 'Déblocage');
export const getTrait = (id) => get(TRAITS, id, 'Trait');
export const getAffix = (id) => get(AFFIXES, id, 'Affixe');
export const getHeritage = (id) => get(HERITAGES, id, 'Héritage');
export const getRunCurse = (id) => get(RUN_CURSES, id, 'Malédiction de descente');
export const getCercle = (level) => {
    const c = CERCLES[level];
    if (!c)
        throw new Error(`Cercle inconnu : ${level}`);
    return c;
};
