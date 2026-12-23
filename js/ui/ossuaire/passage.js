// L'Ossuaire, passages d'un écran à l'autre : l'écran qu'on quitte devient un calque posé au-dessus de la page, qui
// s'anime puis disparaît. L'écran suivant est déjà là, en dessous, à jour et sauvegardé : couper l'animation (toucher,
// onglet caché, délai dépassé) ne change que l'image, jamais le jeu.
//
//   lift(root, cls)       détache l'écran affiché et le pose en calque fixe, à la même place, défilements gardés
//                         → { el, root, add(anims), end(), done } ; null si rien ne peut être animé (rien à détacher,
//                         page cachée, pas de Web Animations). Le toucher qui coupe ne touche rien dessous
//   reduced()             l'appareil demande moins de mouvement
//   hold(key, value), take(key)   mot laissé d'un écran au suivant (l'entrée du biome → la carte), lu une fois
//   busy(), settled()     un passage est en cours ; promesse de sa fin (les tutos l'attendent)
//   track(anims)          animations d'arrivée d'un écran vivant : un toucher les termine, sans être avalé
//
// Importable sous Node (tests) : rien ne touche au DOM à l'import.

const MAX = 2200; // filet : aucun calque ne reste plus longtemps (ms)
const CLICK = 350; // du doigt levé à son clic, au plus (ms)

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canMove = () => typeof document !== 'undefined' && document.visibilityState !== 'hidden' && typeof Element !== 'undefined' && !!Element.prototype.animate;

let current = null; // calque en cours
const notes = new Map();

export const hold = (key, value) => void notes.set(key, value);
export function take(key) {
  const v = notes.get(key);
  notes.delete(key);
  return v ?? null;
}

export const busy = () => !!current;
export const settled = () => current?.done ?? Promise.resolve();

export function lift(root, cls = '') {
  current?.end();
  if (!root?.isConnected || !canMove()) return null;
  const r = root.getBoundingClientRect();
  const scrolls = [root, ...root.querySelectorAll('[data-scroll]')].map((el) => [el, el.scrollTop]);
  const el = document.createElement('div');
  el.className = `oss-passage${cls ? ` ${cls}` : ''}`;
  el.setAttribute('aria-hidden', 'true');
  el.inert = true;
  Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  // le calque avale les touchers (inert les laisserait passer dessous) : un voile vide par-dessus
  const tap = document.createElement('div');
  tap.className = 'oss-passage-tap';
  tap.setAttribute('aria-hidden', 'true');
  Object.assign(tap.style, { left: '0', top: '0', right: '0', bottom: '0' });
  root.classList.remove('screen-in');
  el.append(root);
  document.body.append(el, tap);
  for (const [n, top] of scrolls) if (top) n.scrollTop = top;

  const anims = [];
  let finish;
  const done = new Promise((ok) => (finish = ok));
  // le toucher qui coupe est avalé jusqu'à son clic : sans cela, l'écran du dessous le recevrait (un « Lancer » de trop)
  const swallow = () => {
    me.end(true);
    const out = () => tap.remove();
    const soon = () => setTimeout(out, CLICK);
    tap.addEventListener('click', out, { once: true });
    tap.addEventListener('pointerup', soon, { once: true });
    tap.addEventListener('pointercancel', soon, { once: true });
    setTimeout(out, MAX);
  };
  const me = {
    el,
    root,
    done,
    add(list) {
      anims.push(...list.filter(Boolean));
    },
    end(keepTap = false) {
      if (current !== me) return;
      current = null;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', hidden);
      for (const a of anims) a.cancel();
      el.remove();
      if (!keepTap) tap.remove();
      finish();
    },
  };
  const hidden = () => document.visibilityState === 'hidden' && me.end();
  const timer = setTimeout(() => me.end(), MAX);
  document.addEventListener('visibilitychange', hidden);
  tap.addEventListener('pointerdown', swallow, { once: true });
  current = me;
  return me;
}

let tracked = [];
/** Arrivée d'un écran vivant : tout se termine au premier toucher (qui garde son effet). */
export function track(anims) {
  drop();
  tracked = anims.filter(Boolean);
  if (!tracked.length) return;
  document.addEventListener('pointerdown', drop, { capture: true, once: true });
  document.addEventListener('visibilitychange', drop, { once: true });
  const mine = tracked;
  Promise.allSettled(mine.map((a) => a.finished)).then(() => tracked === mine && drop());
}
export function drop() {
  document.removeEventListener('pointerdown', drop, { capture: true });
  document.removeEventListener('visibilitychange', drop);
  // annuler rend l'image de repos : chaque animation d'arrivée part d'ailleurs et finit sur le style posé
  for (const a of tracked) a.cancel();
  tracked = [];
}
