// Onglet « Moi » (panneau moi) : la page profil du joueur de cet appareil, avec ses campagnes (js/ui/profile.js),
// et de quoi changer de joueur. Sans joueur choisi : le choix « Qui es-tu ? » (js/ui/me.js).
import * as profileView from './profile.js';
import { meName, meProfile } from './me.js';

export const title = 'Moi';

export function render(game, core) {
  const name = meName(core);
  const p = name ? meProfile(core) : null;
  if (p) return profileView.render(game, core, { id: p.id, from: null });
  return `<div class="pro moi-none">${profileView.deletedHtml(core)}
    <h2 class="pane-title">${name ? core.esc(name) : 'Qui es-tu ?'}</h2>
    <p class="hint">${
      name
        ? 'Ton profil se prépare. Hors ligne, il sera créé au retour du réseau : tu retrouveras ici ta bannière, tes exploits et tes campagnes, sur tous tes appareils.'
        : 'Choisis ton profil : ta bannière, tes exploits et tes campagnes te suivront sur tous tes appareils.'
    }</p>
    <button class="btn btn-primary btn-block" type="button" data-act="me-switch">${name ? 'Changer de joueur' : 'Choisir mon profil'}</button>
  </div>`;
}

export function after(el, core) {
  if (meName(core) && meProfile(core)) profileView.after(el, core);
}
