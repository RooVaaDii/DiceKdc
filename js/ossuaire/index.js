// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Point d'entrée du moteur de l'Ossuaire pour les vues : un espace de noms par module.
 *   import { run, combat, meta, scoring, mods, content } from '../../ossuaire/index.js';
 * Aucune logique ici (voir docs/ossuaire/CONTRAT.md §1).
 */
export * as run from './core/run.js';
export * as combat from './core/combat.js';
export * as meta from './core/meta.js';
export * as scoring from './core/scoring.js';
export * as mods from './core/mods.js';
export * as content from './content/index.js';
