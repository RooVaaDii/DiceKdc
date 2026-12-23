// L'Ossuaire, l'entrée dans un biome : un écran d'interface (le moteur n'en sait rien) qui précède la carte, une fois
// par biome. Au départ d'une descente (après « Descendre » à la préparation) et après le choix au Passeur.
//
//   pending(run) → boolean    la run est à l'entrée d'un biome (phase 'map', aucune salle encore) et cette entrée
//                             n'a pas été validée ; la façade (js/ui/ossuaire.js) montre alors cet écran au lieu de la carte
//   markSeen(run)             l'entrée de ce biome est validée (« Descendre »)
//   entryKey(run)             clé d'une entrée : graine de la run, rang du biome, biome
//   reset()                   oublie l'entrée validée (contrôles, tests)
//   render(ctx), after(ctx)   ctx = { core, s }
//   actions                   oss-entry-go (« Descendre » : valide l'entrée ; l'écran passe en calque, ./passage.js, et la
//                             carte s'ouvre dans le même décor)
//
// Stockage : localStorage['des-de-taverne.ossuaire.entry.v1'] = la clé de la dernière entrée validée (une seule run
// à la fois), repli en mémoire. Après un rechargement, une entrée pas encore validée se revoit ; sinon, la carte.
//
// Écran (DECISIONS-DECORS.md, variante A) : le décor du biome plein cadre ; dans son centre libre, sur un halo sombre,
// le palier, le nom et la devise ; plus bas, le gardien du biome en autocollant (art.js, opts.sticker : figure détourée
// cernée de blanc), son nom sur la banderole des gardiens (toucher : sa fiche) ; « Descendre » dans la barre du bas.
// Seul moment orchestré : le gardien qui se lève sous le titre (css/ossuaire-decor.css).
// Ce module reste importable sous Node (tests) : ni kit.js ni js/core.js.
import * as session from './session.js';
import * as passage from './passage.js';
import { biomeArt, enemyPortrait, rankBanner } from './art.js';
import { BIOMES, ENEMIES } from '../../ossuaire/content/index.js';

export const STORE_KEY = 'des-de-taverne.ossuaire.entry.v1';
const BIOME_COUNT = 4;

/* ------------------------------------------------------------------ */
/* État « entrée vue »                                                 */
/* ------------------------------------------------------------------ */

let mem = null; // repli quand localStorage manque ou refuse

function storage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readSeen() {
  try {
    const v = storage()?.getItem(STORE_KEY);
    if (typeof v === 'string') return v;
  } catch {
    /* stockage illisible : la mémoire */
  }
  return mem;
}

export function entryKey(run) {
  if (!run || !run.map) return null;
  return `${run.seed ?? ''}:${run.biomeIndex ?? 0}:${run.map.biome ?? ''}`;
}

export function pending(run) {
  if (!run || run.phase !== 'map' || run.currentNodeId != null) return false;
  const key = entryKey(run);
  return !!key && readSeen() !== key;
}

export function markSeen(run) {
  const key = entryKey(run);
  if (!key) return;
  mem = key;
  try {
    storage()?.setItem(STORE_KEY, key);
  } catch {
    /* gardé en mémoire */
  }
}

export function reset() {
  mem = null;
  try {
    storage()?.removeItem(STORE_KEY);
  } catch {
    /* rien à oublier */
  }
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

const draw = (fn, ...args) => {
  try {
    return fn(...args) ?? '';
  } catch {
    return '';
  }
};

/** Le gardien du biome : celui de la salle du gardien sur la carte, sinon celui du registre. */
function guardianOf(run, biome) {
  const node = run.map?.nodes?.find((n) => n.kind === 'boss');
  const id = node?.enemyId ?? biome?.enemies?.boss ?? null;
  return id && ENEMIES[id] ? ENEMIES[id] : null;
}

const dots = (tier) => `<span class="oss-dc-dots" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i${i <= tier ? ' class="is-on"' : ''}></i>`).join('')}</span>`;

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const biome = BIOMES[run.map.biome] ?? { id: run.map.biome, name: run.map.biome, tier: 1 };
  const tier = biome.tier ?? 1;
  const boss = guardianOf(run, biome);
  const pic = draw(biomeArt, biome.id, { size: 'lg', lazy: false });
  const bossPic = boss ? draw(enemyPortrait, boss.id, { sticker: true, size: 168, lazy: false }) : '';
  const name = core.esc(boss?.name ?? '');
  const guardian = boss
    ? `<button class="oss-entry-boss" type="button" data-act="oss-info" data-kind="enemy" data-id="${core.esc(boss.id)}" aria-label="${core.esc(`${boss.name}, le gardien du biome : sa fiche`)}" data-key="entry-boss">
        <span class="oss-entry-boss-pic" aria-hidden="true">${bossPic}</span>
        <span class="oss-entry-boss-cap" aria-hidden="true"><span class="oss-dc-halo" data-oss-veil="halo"></span><span class="oss-entry-boss-name">${rankBanner(name, 'boss')}</span><span class="oss-entry-boss-k">vous attend au fond</span></span>
      </button>`
    : '';
  return `<main class="screen oss oss-entry" data-oss-screen="entry" data-key="oss-entry-${core.esc(biome.id)}">
    <section class="oss-dc oss-entry-dc" data-oss-decor data-biome="${core.esc(biome.id)}" aria-labelledby="oss-entry-title">
      <span class="oss-dc-bg" aria-hidden="true">${pic}</span>
      <span class="oss-dc-fade oss-entry-fade" data-oss-veil="fade" aria-hidden="true"></span>
      <div class="oss-entry-in">
        <header class="oss-dc-ctr oss-entry-head">
          <span class="oss-dc-halo" data-oss-veil="halo" aria-hidden="true"></span>
          <p class="oss-dc-k"><span>Palier ${tier}</span>${dots(tier)}<span class="sr-only"> sur ${BIOME_COUNT}</span></p>
          <h1 id="oss-entry-title" class="oss-dc-t">${core.esc(biome.name)}</h1>
          ${biome.desc ? `<p class="oss-dc-d">${core.esc(biome.desc)}</p>` : ''}
        </header>
        ${guardian}
      </div>
    </section>
    <div class="action-bar oss-foot oss-entry-bar">
      <button class="btn btn-primary btn-lg" type="button" data-act="oss-entry-go">Descendre</button>
    </div>
  </main>`;
}

/** L'écran est immobile et le premier combat approche : le moteur des dés se prépare ici, pas pendant la descente. */
let warmed = false;
export function after() {
  if (warmed || typeof document === 'undefined') return;
  warmed = true;
  setTimeout(() => import('../dice3d.js').then((m) => m.preload()).catch(() => {}), 500);
}

export const actions = {
  'oss-entry-go': (_el, core) => {
    const run = session.state().run;
    if (!run) return;
    markSeen(run);
    core.closeModal?.();
    // sans coupure : cet écran devient un calque, son texte s'efface, et la carte s'ouvre dans le même décor (map.js)
    const root = typeof document === 'undefined' ? null : document.querySelector('#app .oss-entry');
    const g = root && !passage.reduced() ? passage.lift(root, 'is-descent') : null;
    if (g) passage.hold('descent', { g });
    core.render();
    if (g && passage.take('descent')) g.end(); // la carte n'a pas pris le relais
  },
};
