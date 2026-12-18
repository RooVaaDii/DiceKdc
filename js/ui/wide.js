// Paliers d'écran (version ordinateur, PLAN section 2) : un seul endroit où le JavaScript les lit.
//
//   téléphone  largeur < 700 px, ou hauteur < 600 px (rien ne change : aucun code de bureau ne s'y exécute)
//   tablette   700 ≤ largeur < 1 100 px, hauteur ≥ 600 px (barre en bas, colonne plus large)
//   ordinateur largeur ≥ 1 100 px, hauteur ≥ 600 px (rail d'onglets à gauche, panneau en colonne à droite)
//
// Mêmes nombres que les attributs media des feuilles css/wide-*.css (index.html). Tout code propre au bureau
// commence par `if (!isDesk()) return`. onTier(cb) prévient d'un changement de palier (fenêtre redimensionnée).
export const WIDE_MQ = '(min-width: 700px) and (min-height: 600px)';
export const DESK_MQ = '(min-width: 1100px) and (min-height: 600px)';
/** Feuille centrée (boîte au milieu de l'écran) : même seuil que css/app.css. */
export const CENTERED_MQ = '(min-width: 700px) and (min-height: 520px)';
/** Souris ou pavé : survol possible (css/pointer.css, infobulles des raccourcis). */
export const POINTER_MQ = '(hover: hover) and (pointer: fine)';

const mq = (q) => (typeof matchMedia === 'function' ? matchMedia(q) : null);
const wide = mq(WIDE_MQ);
const desk = mq(DESK_MQ);

/** Ordinateur : rail à gauche, panneaux à droite. */
export const isDesk = () => !!desk?.matches;
/** Tablette : barre en bas, colonne de 680 px. */
export const isTablet = () => !!wide?.matches && !desk?.matches;
/** Tablette ou ordinateur. */
export const isWide = () => !!wide?.matches;
/** 'phone' | 'tablet' | 'desk'. */
export const tier = () => (isDesk() ? 'desk' : isWide() ? 'tablet' : 'phone');
/** La feuille (#sheet) est une boîte centrée. */
export const sheetCentered = () => !!mq(CENTERED_MQ)?.matches;
/** Pointeur fin avec survol. */
export const finePointer = () => !!mq(POINTER_MQ)?.matches;

const subs = new Set();
let last = tier();
function changed() {
  const now = tier();
  if (now === last) return;
  const prev = last;
  last = now;
  for (const cb of [...subs]) {
    try {
      cb(now, prev);
    } catch (e) {
      console.warn('[wide]', e);
    }
  }
}
wide?.addEventListener?.('change', changed);
desk?.addEventListener?.('change', changed);

/** cb(palier, ancien palier) à chaque changement de palier ; renvoie de quoi se désabonner. */
export function onTier(cb) {
  subs.add(cb);
  return () => subs.delete(cb);
}
