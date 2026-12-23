// « Qui es-tu ? » : le profil du joueur de cet appareil. Demandé à l'ouverture tant qu'il n'est pas choisi
// (« Plus tard » repousse à la prochaine ouverture) ; il est ensuite toujours le premier joueur de l'écran Jouer.
// Gardé sur l'appareil : { id, name } (le nom suit le profil s'il est renommé).
import * as S from '../store.js';
import { headHtml } from '../heads.js';
import { PSEUDO_MAX } from '../elo.js';

const KEY = 'des-de-taverne.moi.v1';
const LATER = 'des-de-taverne.moi-plus-tard';

/** Nom du joueur de cet appareil, ou ''. */
export function meName(core) {
  const me = S.read(KEY);
  if (!me?.name) return '';
  return (me.id && core.profiles.get(me.id)?.name) || me.name;
}

/** Profil partagé du joueur de cet appareil (par son id, sinon par son nom), ou null. */
export function meProfile(core) {
  const me = S.read(KEY);
  if (!me?.name) return null;
  return (me.id && core.profiles.get(me.id)) || core.profiles.byName(me.name) || null;
}

/** Ce qu'a répondu le serveur à un geste sur un profil : [titre, suite] d'un message utile. `r` absent : hors ligne. */
export function errorText(r) {
  const st = r?.status ?? 0;
  const why = r?.error;
  if (!st) return ['Hors ligne', 'Réessaie une fois connecté.'];
  if (st === 401) return ['Appareil non reconnu', 'Ferme l’app, rouvre-la, puis réessaie.'];
  if (st === 403 && why === 'code') return ['Ce code n’est pas le bon', 'Vérifie ses 10 caractères. Seul le dernier code affiché marche.'];
  if (st === 403 && why === 'locked') return ['Pièce pas encore débloquée', 'Vois l’onglet Exploits.'];
  if (st === 403) return ['Ce profil est à un autre appareil', 'Saisis son code dans Moi pour le modifier ici.'];
  if (st === 409 && why === 'name_taken') return ['Ce nom est déjà pris', 'Un autre profil le porte : choisis-en un autre.'];
  if (st === 409) return ['App à mettre à jour', 'Ferme l’app, rouvre-la, puis réessaie.'];
  if (st === 429) return ['Trop d’essais', 'Réessaie dans une heure.'];
  if (st === 404) return ['Profil introuvable', 'Il n’est plus sur le serveur.'];
  return ['Refusé par le serveur', 'Réessaie dans un instant.'];
}

/** Joueur changé : son profil est réclamé pour cet appareil, l'onglet Moi suit, ses campagnes sont récupérées. */
function changed(core) {
  core.profiles.meChanged?.();
  if (core.paneName?.() === 'moi') core.refreshPane('moi');
  core.syncCampaigns?.();
}

export function setMe(core, name) {
  const n = String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, 18);
  if (!n) return;
  const prev = meName(core);
  const p = core.profiles.byName(n);
  S.write(KEY, { id: p?.id ?? null, name: p?.name ?? n });
  // changement de joueur : l'ancien quitte la première place de l'écran Jouer, le nouveau la prend
  const s = core.getGame() ? null : core.getSetup();
  if (s && prev && prev.toLowerCase() !== n.toLowerCase() && !s.bots[0] && s.names[0]?.trim().toLowerCase() === prev.toLowerCase()) {
    core.setSetup({ ...s, names: ['', ...s.names.slice(1)] });
  }
  ensureMe(core);
  if (p) core.profiles.meChanged?.();
  // profil partagé créé tout de suite (onglet Moi, campagnes sur les autres appareils) ; hors ligne, il attend le réseau
  if (!p) {
    core.profiles.ensure([n]).then(() => {
      const q = core.profiles.byName(n);
      const me = S.read(KEY);
      if (q?.id && me?.name?.toLowerCase() === n.toLowerCase()) S.write(KEY, { id: q.id, name: q.name });
      changed(core);
    });
  }
}

/** Profil supprimé : l'appareil n'a plus de joueur, et son nom quitte l'écran Jouer (une partie recréerait le profil). */
export function clearMe(core, name) {
  S.write(KEY, null);
  if (!name) return;
  S.forgetPlayer(name);
  const s = core.getSetup();
  const same = (n, i) => !s.bots[i] && n.trim().toLowerCase() === name.toLowerCase();
  if (s.names.some(same)) core.setSetup({ ...s, names: s.names.map((n, i) => (same(n, i) ? '' : n)) });
}

/** Écran Jouer (sans partie) : le joueur de l'appareil est en tête des joueurs. */
export function ensureMe(core) {
  const me = meName(core);
  if (!me || core.getGame()) return;
  const s = core.getSetup();
  const key = me.toLowerCase();
  const at = s.names.findIndex((n, i) => !s.bots[i] && n.trim().toLowerCase() === key);
  if (at === 0) return;
  const names = [...s.names];
  const bots = [...s.bots];
  if (at > 0) {
    names.splice(at, 1);
    bots.splice(at, 1);
  }
  if (!names[0]?.trim() && !bots[0]) names[0] = me;
  else {
    names.unshift(me);
    bots.unshift(null);
  }
  core.setSetup({ ...s, names, bots, starter: 0 });
}

/** À l'ouverture : demande le profil s'il manque (une fois par session si « Plus tard »). */
export function askIfNeeded(core) {
  if (meName(core) || core.getGame()) return ensureMe(core);
  try {
    if (sessionStorage.getItem(LATER)) return;
  } catch {}
  openAsk(core);
}

function candidates(core) {
  const seen = new Set();
  const out = [];
  for (const p of [...core.profiles.list()].sort((a, b) => (b.games ?? 0) - (a.games ?? 0))) {
    if (!p?.name || seen.has(p.name.toLowerCase())) continue;
    seen.add(p.name.toLowerCase());
    out.push(p.name);
  }
  for (const n of S.loadRoster()) if (!seen.has(n.toLowerCase())) (seen.add(n.toLowerCase()), out.push(n));
  return out;
}

/** `{ update: true }` (app.js, profils changés) : feuille déjà ouverte mise à jour sur place, saisie gardée. */
export function openAsk(core, opts) {
  const names = candidates(core);
  const typed = opts?.update ? document.querySelector('#sheet:not([hidden]) > .sheet.me-ask .me-new input')?.value ?? '' : '';
  core.openModal(
    `<h2 class="sheet-title">Qui es-tu ?</h2>
    <p class="sheet-text">Ton profil sera toujours le premier joueur sur cet appareil.</p>
    ${
      names.length
        ? `<div class="me-grid">${names
            .map((n) => {
              const p = core.profiles.byName(n);
              return `<button class="head-pick me-pick" type="button" data-act="me-pick" data-name="${core.esc(n)}">${headHtml(core.headOf(n))}<span>${core.esc(n)}</span>${
                p ? `<small class="num">${core.ico('trophy', 'troph-ico')}${core.fmt(p.trophies ?? 0)}</small>` : ''
              }</button>`;
            })
            .join('')}</div>`
        : ''
    }
    <form class="me-new" data-form="me-new" autocomplete="off">
      <input class="input" name="name" maxlength="${PSEUDO_MAX}" value="${core.esc(typed)}" placeholder="${names.length ? 'Ou un nouveau nom' : 'Ton nom'}" aria-label="Nouveau nom" enterkeyhint="done" autocapitalize="words" spellcheck="false">
      <button class="btn btn-primary" type="submit">C’est moi</button>
    </form>
    <button class="btn btn-ghost btn-block me-later" type="button" data-act="me-later">Plus tard</button>`,
    'me-ask',
    opts
  );
}

/** Formulaire « nouveau nom » (app.js : submit). */
export function submit(form, core) {
  // nouveau nom : 14 caractères au plus (les profils existants, choisis dans la grille, gardent le leur)
  const name = String(form.elements.name.value ?? '').trim().replace(/\s+/g, ' ').slice(0, PSEUDO_MAX).trim();
  if (!name) return form.elements.name.focus();
  setMe(core, name);
  core.closeModal();
  core.toast(`Bienvenue, ${name}`, { now: true });
  core.render?.();
  changed(core);
}

export const actions = {
  'me-pick': (el, core) => {
    setMe(core, el.dataset.name);
    core.closeModal();
    core.toast(`Bienvenue, ${el.dataset.name}`, { now: true });
    core.render?.();
    changed(core);
  },
  'me-switch': (_el, core) => openAsk(core),
  'me-later': (_el, core) => {
    try {
      sessionStorage.setItem(LATER, '1');
    } catch {}
    core.closeModal();
  },
  'me-set': (el, core) => {
    setMe(core, el.dataset.name);
    core.toast(`${el.dataset.name} : joueur de cet appareil`, { now: true });
    core.refreshPane?.('profil');
    core.render?.();
  },
};
