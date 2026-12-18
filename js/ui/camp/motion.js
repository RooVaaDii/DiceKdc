// Campagne : mouvement (plan §5.4). Transform et opacity seulement, courbes de l'app (--ease, --ease-exit),
// sans dépassement ; mouvement réduit : l'état final tout de suite (les promesses se résolvent aussitôt).
// Chaque aide rend une promesse résolue à la fin du mouvement, ou au plus tard par une minuterie (page cachée :
// les animations peuvent ne pas avancer).
//
//   reduced()                 -> préférence « mouvement réduit »
//   leave(root)               -> l'écran sort : opacity 0, −4 px (120 ms)
//   enter(root, sel?)         -> les blocs montent de 8 px, 5 au plus, décalés de 40 ms (240 ms)
//   chosen(row)               -> la ligne choisie reste, ses voisines s'effacent (200 ms)
// Dans un gestionnaire d'action : `await chosen(row); await leave(root); core.act(…)` ; dans after : enter(root).

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const EXIT_MS = 120;
export const ENTER_MS = 240;
export const STAGGER_MS = 40;
export const ENTER_MAX = 5;
export const CHOSEN_MS = 200;

/** Courbe de l'app lue sur :root (--ease, --ease-exit), avec une valeur de repli identique. */
const curve = (name, dflt) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || dflt;
const EASE = () => curve('--ease', 'cubic-bezier(0.16, 1, 0.3, 1)');
const EASE_EXIT = () => curve('--ease-exit', 'cubic-bezier(0.4, 0, 1, 1)');

/** Attend la fin d'une animation, ou `ms` + une marge si elle n'avance pas. */
function done(anim, ms) {
  return Promise.race([anim?.finished?.catch(() => {}), new Promise((r) => setTimeout(r, ms + 60))]);
}

/** L'écran sort : son contenu pâlit et monte de 4 px. Le contenu reste caché jusqu'au rendu suivant. */
export function leave(root) {
  const el = root?.querySelector?.('.screen') ?? root;
  if (!el || reduced()) return Promise.resolve();
  const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-4px)' }], { duration: EXIT_MS, easing: EASE_EXIT(), fill: 'forwards' });
  return done(a, EXIT_MS);
}

/** Le nouvel écran monte : ses premiers blocs (enfants directs de .screen, ou `sel`), 5 au plus, l'un après l'autre. */
export function enter(root, sel = null) {
  const scope = root?.querySelector?.('.screen') ?? root;
  if (!scope || reduced()) return Promise.resolve();
  const blocks = [...(sel ? scope.querySelectorAll(sel) : scope.children)].filter((b) => !b.classList.contains('action-bar')).slice(0, ENTER_MAX);
  const anims = blocks.map((b, k) =>
    b.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: ENTER_MS, delay: k * STAGGER_MS, easing: EASE(), fill: 'backwards' })
  );
  return done(anims.at(-1), ENTER_MS + Math.max(0, anims.length - 1) * STAGGER_MS);
}

/** Choix validé : la ligne choisie reste, les autres lignes de sa liste s'effacent. */
export function chosen(row) {
  const list = row?.closest?.('.ck-choices');
  if (!list || reduced()) return Promise.resolve();
  const others = [...list.querySelectorAll('.ck-choice')].filter((r) => r !== row);
  const anims = others.map((r) => r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CHOSEN_MS, easing: EASE_EXIT(), fill: 'forwards' }));
  return done(anims.at(-1), CHOSEN_MS);
}

