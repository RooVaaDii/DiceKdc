// Révélation des paliers atteints : un rideau sombre, des rayons qui tournent, la médaille qui surgit, un éclat
// d'étincelles et ce que le palier débloque. Un toucher passe au suivant ; « Tout passer » ferme.
// Ce qui a déjà été montré est gardé par appareil et par profil (des-de-taverne.vus.v1).
import * as U from '../unlocks.js';
import { medalSvg } from './arms.js';
import { partPreview, liveShine } from './plate.js';
import { ensureFx, mountBanners } from './fx.js';
import { headHtml } from '../heads.js';

/** Vignette d'une nouveauté : une tête (capybara) ou une pièce de la bannière. */
const preview = (x, look) => (x.kind === 'head' ? headHtml(x.id, 'rv-head') : partPreview(x.kind, x.id, look));

export const SEEN_KEY = 'des-de-taverne.vus.v1';
const KIND_LABEL = { head: 'Tête', field: 'Fond', tincture: 'Couleur', charge: 'Meuble', frame: 'Cadre', fx: 'Effet' };

function readSeen() {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function markSeen(pid, ids) {
  const all = readSeen();
  all[pid] = [...new Set([...(all[pid] ?? []), ...ids])];
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(all));
  } catch {
    /* stockage plein : tant pis, on reverra la révélation */
  }
}

/** Paliers de ce profil pas encore montrés sur cet appareil. */
export function unseenOf(p) {
  if (!p?.id) return [];
  const seen = new Set(readSeen()[p.id] ?? []);
  return (p.unlocks ?? []).filter((id) => U.RULE[id] && !seen.has(id));
}

const queue = []; // [{ name, look, ids }]
let open = null;
let before = null; // élément qui avait le focus à l'ouverture : il le retrouve à la fermeture

/** Montre les nouveautés d'un profil (s'il y en a), après celles déjà en file. */
export function revealFor(core, p) {
  const ids = unseenOf(p);
  if (!ids.length) return;
  markSeen(p.id, ids);
  queue.push({ name: p.name, look: core.lookOf(p.name), ids });
  liveShine(true);
  if (!open) next(core);
}

/** Après une partie : les nouveautés des joueurs humains qui ont un profil. */
export function revealPlayers(core, players) {
  for (const pl of players ?? []) {
    if (pl.bot) continue;
    const p = (pl.pid && core.profiles.get(pl.pid)) || core.profiles.byName(String(pl.name ?? '').trim());
    if (p) revealFor(core, p);
  }
}

const MANY = 4; // au-delà, un seul tableau récapitulatif

/** Récapitulatif : toutes les médailles d'un coup, puis tout ce qu'elles débloquent. */
function summary(core, item) {
  const rewards = item.ids.flatMap((id) => U.rewardsOf(id));
  const shown = rewards.slice(0, 12);
  return `<div class="rv-card rv-sum">
      <p class="rv-ribbon">Nouveau !</p>
      <p class="rv-who">${core.esc(item.name)}</p>
      <h2 class="rv-title">${item.ids.length} paliers atteints</h2>
      <ul class="rv-medals">${item.ids.map((id, i) => `<li style="--i:${i}" title="${core.esc(U.RULE[id].label)}">${medalSvg(id, 'rv-mini')}</li>`).join('')}</ul>
      ${shown.length ? `<p class="rv-desc">Débloqués pour votre bannière :</p><ul class="rv-rewards">${shown.map((x, i) => `<li style="--i:${i + item.ids.length / 2}">${preview(x, item.look)}<small>${KIND_LABEL[x.kind]}<b>${core.esc(x.label)}</b></small></li>`).join('')}</ul>${rewards.length > shown.length ? `<p class="rv-desc">et ${rewards.length - shown.length} de plus.</p>` : ''}` : ''}
    </div>
    <p class="rv-tap">Touchez pour continuer</p>`;
}

function card(core, item, k) {
  if (item.ids.length >= MANY) return summary(core, item);
  const r = U.RULE[item.ids[k]];
  const rewards = U.rewardsOf(r.id);
  const n = item.ids.length;
  return `<div class="rv-card" style="--g:var(--rv-${r.group})">
      <p class="rv-ribbon">Nouveau !</p>
      <div class="rv-medal">${medalSvg(r.id, 'rv-m')}<i class="rv-shine"></i></div>
      <p class="rv-who">${core.esc(item.name)}</p>
      <h2 class="rv-title">${core.esc(r.label)}</h2>
      <p class="rv-desc">${core.esc(r.desc)}</p>
      ${rewards.length ? `<ul class="rv-rewards">${rewards.map((x, i) => `<li style="--i:${i}">${preview(x, item.look)}<small>${KIND_LABEL[x.kind]}<b>${core.esc(x.label)}</b></small></li>`).join('')}</ul>` : '<p class="rv-desc rv-pin">Une médaille à épingler sous sa bannière.</p>'}
    </div>
    <div class="rv-sparks" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${(i * 360) / 14 + (i % 2) * 9}deg;--d:${110 + (i % 3) * 38}px;--s:${0.6 + (i % 4) * 0.18}"></i>`).join('')}</div>
    <p class="rv-tap">${n > 1 ? `${k + 1} / ${n} · ` : ''}Touchez pour continuer</p>`;
}

function next(core) {
  const item = queue[0];
  if (!item) return close();
  if (!open) {
    open = document.createElement('div');
    open.className = 'reveal';
    open.setAttribute('role', 'dialog');
    open.setAttribute('aria-modal', 'true');
    open.setAttribute('aria-label', 'Nouveautés débloquées');
    open.tabIndex = -1;
    // .rv-scroll : la carte défile quand elle dépasse l'écran (css/profile.css)
    open.innerHTML = `<i class="rv-rays" aria-hidden="true"></i><div class="rv-scroll"><div class="rv-stage"></div></div><button class="rv-skip" type="button">Tout passer</button>`;
    before = document.activeElement;
    document.body.appendChild(open);
    open.focus({ preventScroll: true });
    open.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.rv-skip')) {
        queue.length = 0;
        return close();
      }
      advance(core);
    });
    requestAnimationFrame(() => open?.classList.add('is-in'));
  }
  open.dataset.k = '0';
  show(core);
}

function show(core) {
  const item = queue[0];
  const k = Number(open.dataset.k);
  const stage = open.querySelector('.rv-stage');
  stage.innerHTML = card(core, item, k);
  open.querySelector('.rv-scroll').scrollTop = 0;
  // relance des animations à chaque carte
  stage.classList.remove('is-pop');
  void stage.offsetWidth;
  stage.classList.add('is-pop');
  // vignettes figées, sauf une : la carte montrée (cadre ou effet débloqué)
  ensureFx();
  mountBanners(stage, { scroller: open.querySelector('.rv-scroll'), max: 1 });
  try {
    navigator.vibrate?.([18, 40, 26]);
  } catch {
    /* pas de vibreur */
  }
}

function advance(core) {
  if (!open || performance.now() - (open._at ?? 0) < 350) return; // pas de double toucher accidentel
  open._at = performance.now();
  const item = queue[0];
  const k = Number(open.dataset.k) + 1;
  if (item && item.ids.length < MANY && k < item.ids.length) {
    open.dataset.k = String(k);
    return show(core);
  }
  queue.shift();
  if (queue.length) {
    open.dataset.k = '0';
    return show(core);
  }
  close();
}

function close() {
  if (!open) return;
  const el = open;
  open = null;
  el.classList.remove('is-in');
  el.classList.add('is-out');
  setTimeout(() => el.remove(), 220);
  // le focus revient où il était (sinon il tomberait sur body avec le bouton touché, retiré de la page)
  const back = before;
  before = null;
  if (back?.isConnected && back !== document.body && typeof back.focus === 'function') back.focus({ preventScroll: true });
  else if (el.contains(document.activeElement)) document.activeElement.blur();
}

export const revealOpen = () => !!open;
