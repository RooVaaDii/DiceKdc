// Écran Jouer (pas de partie) : d'abord les quatre bannières (Classique, Pouvoirs, Campagne, En ligne) ;
// une bannière touchée ouvre la page du mode : ce qu'il faut savoir, les joueurs (ajout par nom, habitués, bot), les réglages.
// En ligne (duel classé contre un inconnu) : sa page, la recherche et la fin sont dans ./online.js.
// Rendu simple sur les composants de css/app.css ; la mise en page propre à l'écran va dans css/setup.css.
import * as CUI from './campaign.js';
import * as START from './camp/start.js';
import { minPlayers } from '../core.js';
import * as G from '../game.js';
import { lys, frameHtml, drawFrames } from './art.js';
import { headHtml, headGridHtml, canPickHead } from '../heads.js';
import { headNeed, RULE, rightsOf } from '../unlocks.js';
import { PSEUDO_MAX } from '../elo.js';
import * as S from '../store.js';
import * as BOT from '../bot.js';
import * as ONLINE from './online.js';
import { meName } from './me.js';
import * as OSS from './ossuaire-porte.js';

/** Trophées d'un nom saisi (profil partagé du même nom), ou null. */
function trophiesOf(core, name) {
  const n = String(name ?? '').trim();
  if (!n) return null;
  const p = core.profiles.byName(n);
  return p && Number.isFinite(p.trophies) ? p : null;
}

const trophyHtml = (core, p) => (p ? `${core.ico('trophy', 'troph-ico')}<b>${core.fmt(Number(p.trophies) || 0)}</b>` : '');

const crownIcon = (core, cls = '') => core.ico('star', `crown-ico ${cls}`);

/* Ordre des joueurs (= ordre de jeu) : une poignée par ligne dès deux joueurs. Glisser, ou flèches haut / bas. */
const canReorder = (setup) => setup.names.length > 1;
const ordinal = (k) => (k === 1 ? '1re' : `${k}e`);
const gripLabel = (name, i, n) => `Déplacer ${name}, ${ordinal(i + 1)} position sur ${n} (flèches haut et bas)`;

function row(core, setup, i, value, name) {
  const n = setup.names.length;
  const bot = setup.bots[i];
  const prof = bot ? null : trophiesOf(core, value);
  return `
    <li class="row p-row ${setup.starter === i ? 'is-starter' : ''} ${bot ? 'is-bot' : ''}" data-key="p${i}">
      ${canReorder(setup) ? `<button class="icon-btn p-grip" type="button" data-i="${i}" aria-label="${core.esc(gripLabel(name, i, n))}">${core.ico('grip')}</button>` : ''}
      <button class="p-head" type="button" data-act="setup-head" data-i="${i}" ${bot ? 'disabled' : ''}
        aria-label="Tête de ${core.esc(value.trim() || name)} (toucher pour changer)">${headHtml(core.headOf(value.trim() || name))}</button>
      <button class="icon-btn p-crown" type="button" data-act="setup-starter" data-i="${i}" aria-pressed="${setup.starter === i}"
        aria-label="${core.esc(name)} commence">${crownIcon(core)}</button>
      <input class="input name" data-i="${i}" value="${core.esc(value)}" placeholder="${core.esc(name)}" maxlength="${PSEUDO_MAX}" enterkeyhint="done"
        autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur ${i + 1}">
      <span class="p-troph num" aria-label="${prof ? `${core.fmt(prof.trophies)} trophées` : ''}">${trophyHtml(core, prof)}</span>
      ${
        bot
          ? `<button class="chip p-bot" type="button" data-act="setup-bot-level" data-i="${i}" aria-label="Tempérament du bot : ${BOT.BOT_LEVELS[bot].label} (toucher pour changer)">${core.ico('bot')}<span>${BOT.BOT_LEVELS[bot].label}</span></button>`
          : ''
      }
      <button class="icon-btn p-remove" type="button" data-act="setup-remove" data-i="${i}" ${n <= minPlayers(setup.mode) ? 'disabled' : ''}
        aria-label="Retirer ${core.esc(name)}">${core.ico('close')}</button>
    </li>`;
}

/** Joueurs connus (habitués de l'appareil et profils partagés), les plus joués d'abord. */
function known(core, setup) {
  const used = new Set(core.placeholders(setup.names).map((n) => n.trim().toLowerCase()));
  const roster = S.loadRoster().filter((n) => !used.has(n.toLowerCase()));
  const seen = new Set(roster.map((n) => n.toLowerCase()));
  const shared = core.profiles
    .list()
    .filter((p) => p?.name && !used.has(p.name.toLowerCase()) && !seen.has(p.name.toLowerCase()))
    .map((p) => p.name);
  const games = (n) => core.profiles.byName(n)?.games ?? 0;
  const rank = new Map(roster.map((n, k) => [n, k]));
  return [...roster, ...shared].sort((a, b) => games(b) - games(a) || (rank.get(a) ?? 99) - (rank.get(b) ?? 99));
}

/* Ajout d'un joueur : un champ (nom libre, ou filtre des habitués), les habitués en puces (6 en vue, « Tous » pour le reste),
   et un bot hors campagne. Le texte en cours est gardé ici pour survivre aux redessins. */
let showAllKnown = false;
let draft = '';
const KNOWN_SHOWN = 6;
const fold = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const maxPlayers = (mode) => (mode === 'adventure' ? 4 : G.MAX_PLAYERS);

function adder(core, setup) {
  const n = setup.names.length;
  const max = maxPlayers(setup.mode);
  if (n >= max) return `<p class="hint pa-full">${max} joueurs au plus${setup.mode === 'adventure' ? ' en campagne' : ''}.</p>`;
  const all = known(core, setup);
  const q = fold(draft);
  const chip = (name, k) => {
    const p = trophiesOf(core, name);
    const hide = q ? !fold(name).includes(q) : !showAllKnown && k >= KNOWN_SHOWN;
    const at = `data-name="${core.esc(name)}" data-k="${k}" ${hide ? 'hidden' : ''}`;
    const inner = `${headHtml(core.headOf(name), 'chip-head')}<span>${core.esc(name)}</span>${p ? `<span class="chip-troph muted num">${trophyHtml(core, p)}</span>` : ''}`;
    // nom sans profil partagé, connu de ce seul appareil : une croix l'oublie (les autres reviendraient avec les profils)
    if (core.profiles.list().length && !core.profiles.byName(name))
      return `<span class="known-chip known-local" ${at}><button class="chip" type="button" data-act="setup-roster" data-name="${core.esc(name)}">${inner}</button><button class="icon-btn known-forget" type="button" data-act="setup-forget" data-name="${core.esc(name)}" aria-label="Oublier ${core.esc(name)}">${core.ico('close')}</button></span>`;
    return `<button class="chip known-chip" type="button" data-act="setup-roster" ${at}>${inner}</button>`;
  };
  const more = all.length - KNOWN_SHOWN;
  return `<div class="p-adder">
    <form class="pa-form" data-form="setup-add" autocomplete="off">
      <input class="input pa-input" name="who" value="${core.esc(draft)}" placeholder="Nom d’un joueur…" maxlength="${PSEUDO_MAX}" enterkeyhint="done"
        autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nom du joueur à ajouter">
      <button class="btn btn-secondary pa-go" type="button" data-act="setup-add">${core.ico('plus')}Ajouter</button>
    </form>
    <div class="cluster setup-chips" aria-label="Joueurs connus et bot">
      ${all.map(chip).join('')}
      ${more > 0 ? `<button class="chip chip-more" type="button" data-act="setup-known-more" ${q ? 'hidden' : ''}>${showAllKnown ? 'Moins' : `Tous (${all.length})`}</button>` : ''}
      ${setup.mode === 'adventure' ? '' : `<button class="chip pa-bot" type="button" data-act="setup-add-bot">${core.ico('bot')}<span>Un bot</span></button>`}
    </div>
  </div>`;
}

/* Choix (radios) : contrôle segmenté (.seg). */
function seg(core, setup, key, values, label, names = null) {
  const hasBots = setup.bots.some(Boolean);
  return `
    <div class="seg seg-${key}" role="radiogroup" aria-label="${label}">
      ${values
        .map((v, k) => {
          const forced = key === 'roll' && hasBots && setup.mode !== 'adventure'; // les bots lancent les dés de l'app
          const on = (forced ? 'app' : setup[key]) === v;
          return `<button type="button" role="radio" data-act="setup-opt" data-key="${key}" data-v="${v}" aria-checked="${on}" ${forced && !on ? 'disabled' : ''}>${
            names ? names[k] : key === 'target' ? core.fmt(v) : v
          }</button>`;
        })
        .join('')}
    </div>`;
}

/** Bandeau « Table ABCDE, en attente » (table ouverte, pas encore de partie). */
export function bannerHtml(core) {
  const { live } = core;
  if (!live.active || core.getGame()) return '<div class="table-banner" hidden></div>';
  return `<div class="row card table-banner">
    <p class="row-main"><b>Table ${core.esc(live.code)}</b> <span class="row-sub">${live.status === 'online' ? 'En attente du lancement' : core.esc(core.liveLabel())}</span></p>
    <button class="btn btn-secondary tb-leave" type="button" data-act="table-leave">Quitter</button>
  </div>`;
}

const head = (id, text, extra = '') => `<h2 id="${id}" class="t-17 setup-h">${text}${extra}</h2>`;

/* Les trois modes : bannière de l'écran Jouer, puis en-tête et détails de leur page. */
const ART = {
  classic: new URL('../../img/modes/classic.webp', import.meta.url).href,
  powers: new URL('../../img/modes/powers.webp', import.meta.url).href,
  adventure: new URL('../../img/modes/adventure.webp', import.meta.url).href,
  ossuaire: new URL('../../img/modes/ossuaire.webp', import.meta.url).href,
  // PROVISOIRE (décision D15 du plan matchmaking) : l'art de Classique, en attendant une illustration propre à En ligne
  online: ONLINE.ART,
};
const MODES = {
  classic: {
    title: 'Classique',
    short: 'Le Farkle de toujours, bots compris.',
    tag: 'Le Farkle de toujours, entre amis ou contre des bots.',
    meta: '2 à 10 joueurs',
    details: ['Lance, mets de côté ce qui marque, puis relance… ou encaisse.', 'Rien ne marque : les points du tour sont perdus.', 'Premier à l’objectif ; les autres ont un dernier tour.'],
  },
  powers: {
    title: 'Pouvoirs',
    short: 'Trois pouvoirs chacun, sur des dés de couleur.',
    tag: 'Trois pouvoirs chacun, liés à des dés de couleur.',
    meta: '2 à 10 joueurs',
    details: ['Chacun tire 5 pouvoirs et en garde 3, plus ou moins rares.', 'Chaque pouvoir va sur son dé : obsidienne, marbre ou ambre.', 'La bonne face sortie, l’app applique le pouvoir.'],
  },
  adventure: {
    title: 'Campagne',
    short: 'Une aventure en coopération, d’une soirée à l’autre.',
    tag: 'La Compagnie des Dés : une aventure en coopération.',
    meta: 'Seul ou de 2 à 4',
    details: ['Seul ou à 4 au plus, ensemble contre les ennemis de la carte.', 'Héros, niveaux, dés pipés, cicatrices et sceaux sont gardés d’une soirée à l’autre.', 'Sans bot.'],
  },
  ossuaire: {
    title: 'L’Ossuaire',
    short: 'Descendre seul, de combat en combat.',
    tag: 'Descendre seul, de combat en combat.',
    meta: 'Seul',
    details: [],
  },
};
const MODE_IDS = ['classic', 'powers', 'adventure', 'ossuaire'];
/** Bannière En ligne : pas un mode de la mise en route (pas de joueurs ni de réglages), elle ouvre sa page. */
const ONLINE_BANNER = { title: 'En ligne', short: 'Un duel contre un joueur de ton niveau.' };

/** Page du mode ouverte (sinon : les bannières). Une table ouverte mène droit à la page. */
let picked = false;
// « Les modes » touché à une table : on reste sur les bannières de cette table (une autre table mène à sa page)
let backedAt = null;
const onModePage = (core) => picked || (core.live.active && backedAt !== core.live.code);

function home(core) {
  const camps = CUI.savedCount();
  return `
  <main class="screen setup setup-home">
    <header class="app-head"><span class="ah-rule" aria-hidden="true"></span>${lys('ah-lys')}<h1 class="ah-title">Farkle</h1>${lys('ah-lys')}<span class="ah-rule" aria-hidden="true"></span></header>
    <p class="home-lead">Quelle partie ce soir ?</p>
    ${ONLINE.homeBand(core)}
    <nav class="mode-list" aria-label="Modes de jeu">
      ${MODE_IDS.map((m, k) => {
        const M = MODES[m];
        const meta = m === 'adventure' && camps ? `${camps} campagne${camps > 1 ? 's' : ''} en cours` : m === 'ossuaire' ? OSS.bannerMeta() : M.meta;
        return `<button class="mode-banner mb-${m}" type="button" style="--k:${k}" data-act="setup-opt" data-key="mode" data-v="${m}" aria-label="${M.title} : ${M.short}">
          ${frameHtml('banner', 'mb-frame')}
          <img class="mb-art" src="${ART[m]}" alt="" width="96" height="96" decoding="sync" fetchpriority="high">
          <span class="mb-txt"><b class="mb-title">${M.title}</b><span class="mb-tag">${M.short}</span><span class="mb-meta">${meta}</span></span>
          ${core.ico('chevron', 'mb-go')}
        </button>`;
      }).join('')}
      <button class="mode-banner mb-online" type="button" style="--k:${MODE_IDS.length}" data-act="online-open" aria-label="${ONLINE_BANNER.title} : ${ONLINE_BANNER.short}">
          ${frameHtml('banner', 'mb-frame')}
          <img class="mb-art" src="${ART.online}" alt="" width="96" height="96" decoding="sync" fetchpriority="high">
          <span class="mb-txt"><b class="mb-title">${ONLINE_BANNER.title}</b><span class="mb-tag">${ONLINE_BANNER.short}</span><span class="mb-meta">${ONLINE.bannerMeta(core)}</span></span>
          ${core.ico('chevron', 'mb-go')}
        </button>
    </nav>
    ${bannerHtml(core)}
    ${core.live.active ? '' : `<button class="btn btn-ghost setup-join" type="button" data-act="setup-join">${core.ico('table')}Rejoindre une table</button>`}
  </main>`;
}

export function render(_game, core) {
  if (ONLINE.showing()) return ONLINE.render(core);
  if (!onModePage(core)) return home(core);
  const setup = core.getSetup();
  const m = setup.mode;
  const M = MODES[m];
  const n = setup.names.length;
  const ph = core.placeholders(setup.names, setup.bots);
  const hasBots = setup.bots.some(Boolean);
  const rows = setup.names.map((value, i) => row(core, setup, i, value, ph[i])).join('');
  const roll = `<div class="stack opt" style="--gap:6px"><h3 class="hint">Dés</h3>${seg(core, setup, 'roll', ['real', 'app'], 'Qui lance les dés', ['Mes vrais dés', "Dans l'app"])}</div>`;
  // Classique et Pouvoirs : le choix des dés tout en haut (sans dés sous la main, une partie aux vrais dés semble
  // bloquée) ; la campagne le garde dans ses réglages
  const camp = m === 'adventure';
  // raccourci « Contre un bot » : seulement s'il n'efface personne (ni un autre joueur nommé, ni plusieurs bots),
  // et pas quand la table est déjà un joueur face à un bot
  const nBots = setup.bots.filter(Boolean).length;
  const me = meName(core).trim().toLowerCase();
  const named = setup.names.filter((v, i) => !setup.bots[i] && v.trim()).map((v) => v.trim().toLowerCase());
  const vsBot = m === 'classic' && nBots < 2 && !(n === 2 && nBots) && (me ? named.every((v) => v === me) : named.length < 2);
  const topDice = camp
    ? ''
    : `<section class="stack sm-dice" style="--gap:8px" aria-label="Dés">${roll}${hasBots ? `<p class="hint setup-note">Avec un bot, toute la table joue avec les dés de l'app.</p>` : ''}</section>
    ${vsBot ? `<button class="btn btn-secondary sm-bot" type="button" data-act="setup-vs-bot">${core.ico('bot')}Contre un bot</button>` : ''}`;
  // campagne : « Reprendre » (campagnes gardées) ou « Nouvelle » (joueurs, réglages) ; sans campagne en cours, Nouvelle
  const campTab = m === 'adventure' ? START.pageTab() : null;
  if (campTab === 'resume') {
    return `
  <main class="screen setup setup-mode mode-${m} cs-page cs-page-resume">
    <div class="sm-top">
      <button class="btn btn-ghost sm-back" type="button" data-act="setup-back">${core.ico('back')}Les modes</button>
    </div>
    <header class="sm-head">
      <img class="sm-art" src="${ART[m]}" alt="" width="84" height="84" decoding="sync" fetchpriority="high">
      <div class="sm-id"><h1 class="sm-title">${M.title}</h1><p class="sm-tag">${M.tag}</p></div>
    </header>
    ${START.tabsHtml()}
    <div class="stack sm-camp" style="--gap:24px">${START.setupHtml(core, setup)}</div>
    ${bannerHtml(core)}
    <div class="action-bar setup-foot">${START.resumeButton(core)}</div>
  </main>`;
  }
  return `
  <main class="screen setup setup-mode mode-${m}${campTab ? ' cs-page cs-page-new' : ''}">
    <div class="sm-top">
      <button class="btn btn-ghost sm-back" type="button" data-act="setup-back">${core.ico('back')}Les modes</button>
      ${m === 'classic' ? `<button class="btn btn-ghost sm-how" type="button" data-act="setup-rules">${core.ico('book')}Comment jouer</button>` : ''}
    </div>
    <header class="sm-head">
      <img class="sm-art" src="${ART[m]}" alt="" width="84" height="84" decoding="sync" fetchpriority="high">
      <div class="sm-id"><h1 class="sm-title">${M.title}</h1><p class="sm-tag">${M.tag}</p></div>
    </header>
    ${campTab ? START.tabsHtml() : ''}
    ${topDice}
    <ul class="sm-details">${M.details.map((d, i) => `<li style="--i:${i}">${d}</li>`).join('')}</ul>
    ${m === 'powers' ? `<button class="btn btn-ghost sm-more" type="button" data-act="setup-powers-rules">${core.ico('book')}Les 21 pouvoirs</button>` : ''}
    <div class="stack" style="--gap:24px">
      <section class="stack sec-players" aria-labelledby="h-players">
        ${head('h-players', 'Joueurs', `<small class="setup-count num">${n} / ${maxPlayers(m)}</small>`)}
        <ol class="list p-list">${rows}</ol>
        <p class="p-said" aria-live="polite">${core.esc(said)}</p>
        <p class="hint">${camp ? 'Touchez' : 'Touche'} le fanion du joueur qui commence.</p>
        ${adder(core, setup)}
        ${bannerHtml(core)}
      </section>
      <section class="stack sec-game" aria-labelledby="h-game">
        ${head('h-game', 'Réglages')}
        ${camp ? roll : ''}
        ${
          camp
            ? START.difficultyHtml(core, setup)
            : `<div class="stack opt" style="--gap:6px"><h3 class="hint">Objectif</h3>${seg(core, setup, 'target', G.TARGETS, 'Objectif de points')}</div>
        <div class="stack opt" style="--gap:6px"><h3 class="hint">Nombre de dés</h3>${seg(core, setup, 'diceCount', G.DICE_COUNTS, 'Nombre de dés')}</div>`
        }
      </section>
      ${campTab ? `<div class="stack sm-camp" style="--gap:24px">${START.newExtrasHtml(core)}</div>` : ''}
    </div>
    <div class="action-bar setup-foot">
      <button class="btn btn-primary btn-lg setup-start" type="button" data-act="setup-start">${core.ico('dice')}${m === 'adventure' ? 'Nouvelle campagne' : 'Jouer'}</button>
    </div>
  </main>`;
}

export function after(_game, core) {
  drawFrames(document.getElementById('app') ?? document);
  wireReorder(core);
  // redessin pendant un glisser : le morph a repris classes et styles des lignes, on les repose
  if (!drag) return;
  if (!drag.list.isConnected || rowsOf(drag.list).length !== drag.rows.length) endDrag();
  else if (drag.lifted) {
    liftStyles();
    place();
  }
}

/* ---------- Ordre des joueurs : glisser la poignée (doigt, souris, stylet) ou flèches haut / bas ----------
   La poignée seule a touch-action: none (css/setup.css) : ailleurs, le doigt fait défiler la page comme avant.
   Un toucher sans mouvement ne fait rien ; au-delà de LIFT px, la ligne suit le doigt, les autres s'écartent ;
   lâchée, core.moveSetupPlayer range noms, bots et fanion d'un coup. Près du bord de la zone qui défile
   (.screen), elle défile toute seule. */

const LIFT = 6; // px avant que la ligne décolle
const EDGE = 56; // bande de défilement automatique, en haut et en bas de la partie visible
const SPEED = 14; // px par image au plus près du bord
let drag = null; // glisser en cours (gripDown -> endDrag)
let said = ''; // dernière annonce (aria-live, .p-said) : « Aldric, 3e position sur 4 »
let coreRef = null;
let wired = false;

const rowsOf = (list) => [...list.querySelectorAll(':scope > .p-row')];

function wireReorder(core) {
  coreRef = core;
  if (wired) return;
  wired = true;
  document.addEventListener('pointerdown', gripDown);
  document.addEventListener('pointermove', gripMove, { passive: false });
  document.addEventListener('pointerup', gripUp);
  document.addEventListener('pointercancel', gripCancel);
  document.addEventListener('lostpointercapture', gripCancel);
  document.addEventListener('keydown', gripKey);
}

/** Déplace un joueur, annonce sa nouvelle place, redessine ; au clavier, le focus suit sa poignée. */
function moveTo(from, to, { focus = false } = {}) {
  const s = coreRef.moveSetupPlayer(from, to);
  said = `${rowName(coreRef, to)}, ${ordinal(to + 1)} position sur ${s.names.length}`;
  coreRef.render();
  if (focus) document.querySelector(`#app .p-grip[data-i="${to}"]`)?.focus();
}

/** Zone qui défile autour de la liste (l'écran, .screen), sinon la page. */
function scrollerOf(el) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement;
}

function gripDown(e) {
  const grip = e.target.closest?.('#app .p-grip');
  if (!grip || drag || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault(); // ni sélection de texte ni glisser natif
  const list = grip.closest('.p-list');
  const rows = rowsOf(list);
  const top = list.getBoundingClientRect().top;
  drag = {
    id: e.pointerId,
    grip,
    list,
    rows,
    from: Number(grip.dataset.i),
    to: Number(grip.dataset.i),
    tops: rows.map((r) => r.getBoundingClientRect().top - top), // places d'origine, dans la liste
    hs: rows.map((r) => r.offsetHeight),
    startY: e.clientY,
    grabY: e.clientY - top,
    y: e.clientY,
    lifted: false,
    raf: 0,
    scroller: scrollerOf(list),
  };
  try {
    grip.setPointerCapture(e.pointerId);
  } catch {
    /* pointeur déjà relâché */
  }
}

function gripMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.y = e.clientY;
  if (!drag.lifted) {
    if (Math.abs(e.clientY - drag.startY) < LIFT) return;
    drag.lifted = true;
    liftStyles();
    drag.raf = requestAnimationFrame(tick);
  }
  e.preventDefault();
  place();
}

function liftStyles() {
  drag.list.classList.add('is-sorting');
  drag.rows[drag.from].classList.add('is-lifted');
}

/** La ligne levée suit le pointeur (bornée à la liste) ; les autres glissent vers leur future place. */
function place() {
  const d = drag;
  const h = d.hs[d.from];
  const top = d.list.getBoundingClientRect().top;
  const last = d.rows.length - 1;
  const span = d.tops[last] + d.hs[last];
  const dy = Math.max(-d.tops[d.from], Math.min(d.y - top - d.grabY, span - d.tops[d.from] - h));
  // une ligne voisine cède sa place dès que le bord de la ligne levée passe son milieu
  const at = d.tops[d.from] + dy;
  const half = (k) => d.tops[k] + d.hs[k] / 2;
  d.to = d.from;
  for (let k = d.from + 1; k <= last && at + h > half(k); k++) d.to = k;
  for (let k = d.from - 1; k >= 0 && at < half(k); k--) d.to = k;
  const order = d.rows.map((_, k) => k);
  order.splice(d.to, 0, ...order.splice(d.from, 1));
  let y = d.tops[0];
  for (const k of order) {
    d.rows[k].style.transform = k === d.from ? `translateY(${dy}px)` : y === d.tops[k] ? '' : `translateY(${y - d.tops[k]}px)`;
    y += d.hs[k];
  }
}

/** Défilement automatique : le pointeur près du haut ou du bas de la partie visible (au-dessus de la barre Jouer). */
function edgeSpeed(d) {
  const sc = d.scroller;
  const box = sc === document.scrollingElement ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect();
  const top = Math.max(box.top, 0);
  let bottom = Math.min(box.bottom, innerHeight);
  const bar = d.list.closest('.screen')?.querySelector('.setup-foot')?.getBoundingClientRect();
  if (bar?.height && bar.top < bottom) bottom = Math.max(top + 2 * EDGE, bar.top);
  const list = d.list.getBoundingClientRect();
  if (d.y < top + EDGE && list.top < top) return -Math.ceil(SPEED * Math.min(1, (top + EDGE - d.y) / EDGE));
  if (d.y > bottom - EDGE && list.bottom > bottom) return Math.ceil(SPEED * Math.min(1, (d.y - bottom + EDGE) / EDGE));
  return 0;
}

function tick() {
  const d = drag;
  if (!d?.lifted) return;
  const v = edgeSpeed(d);
  if (v) {
    const before = d.scroller.scrollTop;
    d.scroller.scrollTop = before + v;
    if (d.scroller.scrollTop !== before) place();
  }
  d.raf = requestAnimationFrame(tick);
}

/** Fin du glisser : styles retirés sans transition (la ligne ne revient pas en arrière avant le redessin). */
function endDrag() {
  const d = drag;
  drag = null;
  if (!d) return;
  cancelAnimationFrame(d.raf);
  d.list.classList.remove('is-sorting');
  for (const r of d.rows) {
    r.classList.remove('is-lifted');
    r.style.removeProperty('transform');
  }
  try {
    if (d.grip.hasPointerCapture?.(d.id)) d.grip.releasePointerCapture(d.id);
  } catch {
    /* déjà relâché */
  }
}

function gripUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { from, to, lifted } = drag;
  endDrag();
  if (lifted && to !== from) moveTo(from, to);
}

function gripCancel(e) {
  if (drag && e.pointerId === drag.id) endDrag();
}

function gripKey(e) {
  const grip = e.target.closest?.('#app .p-grip');
  if (!grip || drag || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const from = Number(grip.dataset.i);
  const to = from + step;
  if (to >= 0 && to < coreRef.getSetup().names.length) moveTo(from, to, { focus: true });
}

function save(core, mutate) {
  const s = core.getSetup();
  mutate(s);
  core.setSetup(s);
  core.render();
}

function addFromRoster(core, name) {
  const s = core.getSetup();
  const empty = s.names.findIndex((n, i) => !n.trim() && !s.bots[i]);
  if (empty >= 0) s.names[empty] = name;
  else if (s.names.length < maxPlayers(s.mode)) {
    s.names.push(name);
    s.bots.push(null);
  } else return core.toast(`${maxPlayers(s.mode)} joueurs au plus`, { now: true });
  draft = '';
  core.setSetup(s);
  core.render();
}

/** Place à donner au bot : la première sans nom, sauf celle du joueur de l'appareil (la première tant qu'on ne sait pas
 *  qui il est) ; -1 s'il faut en ajouter une. */
export function botSeat(setup, me = '') {
  const key = me.trim().toLowerCase();
  const at = key ? setup.names.findIndex((n, i) => !setup.bots[i] && n.trim().toLowerCase() === key) : -1;
  const mine = Math.max(0, at);
  return setup.names.findIndex((n, i) => i !== mine && !n.trim() && !setup.bots[i]);
}

/** La page Classique prête pour une partie contre un bot : le joueur de l'appareil, un bot, les dés de l'app. */
function againstBot(core) {
  const s = core.getSetup();
  const me = meName(core) || (s.names.find((n, i) => n.trim() && !s.bots[i]) ?? '');
  core.setSetup({ ...s, mode: 'classic', names: [me, ''], bots: [null, 'ruse'], starter: 0, roll: 'app' });
  ONLINE.close();
  picked = true;
  draft = '';
  core.closePane();
  core.render();
  document.querySelector('#app .setup-start')?.focus({ preventScroll: true });
}

/** Nom d'une ligne : saisi, sinon celui proposé. */
const rowName = (core, i) => {
  const s = core.getSetup();
  return String(s.names[i] ?? '').trim() || core.placeholders(s.names, s.bots)[i];
};

function openHeads(core, i) {
  const name = rowName(core, i);
  const cur = core.headOf(name);
  core.openModal(
    `<h2 class="sheet-title">La tête de ${core.esc(name)}</h2>
    <p class="sheet-text">Elle suit ce nom à chaque partie, sur tous les appareils.</p>
    <div class="head-grid">${lockedTappable(headGridHtml({ cur, unlocked: rightsOf(core.profiles.byName(name)), act: 'setup-head-pick', extra: `data-i="${i}"` }))}</div>
    ${core.profiles.byName(name) ? `<button class="btn btn-secondary btn-block" type="button" data-act="setup-profile" data-id="${core.esc(core.profiles.byName(name).id)}">${core.ico('edit')}Profil et bannière</button>` : ''}`,
    'heads'
  );
}

/** Têtes verrouillées : touchables (aria-disabled au lieu de disabled), pour dire au toucher comment les débloquer. */
const lockedTappable = (html) => html.replace(/ disabled>/g, ' aria-disabled="true">');

/** Toucher une tête verrouillée : la condition de déblocage, en bref. */
function lockedHeadToast(core, id) {
  const rule = RULE[headNeed(id)];
  core.toast('Tête verrouillée', { sub: rule ? rule.desc ?? `Atteindre ${rule.label}.` : '', now: true });
}

export const actions = {
  'setup-head': (el, core) => openHeads(core, Number(el.dataset.i)),
  'setup-profile': (el, core) => {
    core.closeModal();
    core.openPane('profil', { id: el.dataset.id, local: true }); // joueur de l'écran Jouer : profil de l'appareil, modifiable
  },
  'setup-head-pick': (el, core) => {
    const name = rowName(core, Number(el.dataset.i));
    if (!canPickHead(el.dataset.h, rightsOf(core.profiles.byName(name)), core.headOf(name))) return lockedHeadToast(core, el.dataset.h);
    core.closeModal();
    core.pickHead(name, el.dataset.h);
  },
  'setup-starter': (el, core) => save(core, (s) => (s.starter = Number(el.dataset.i))),
  'setup-remove': (el, core) => {
    const i = Number(el.dataset.i);
    if (core.getSetup().names.length <= minPlayers(core.getSetup().mode)) return;
    save(core, (s) => {
      s.names.splice(i, 1);
      s.bots.splice(i, 1);
      if (s.starter >= i && s.starter > 0) s.starter--;
    });
  },
  // « Ajouter » : le nom tapé (un nouveau joueur, ou un habitué), sinon une place de plus au nom proposé
  'setup-add': (_el, core) => addTyped(core),
  'setup-add-bot': (_el, core) => {
    const st = core.getSetup();
    if (st.mode === 'adventure') return;
    // une place sans nom devient le bot : pas de joueur fantôme en plus
    const free = botSeat(st, meName(core));
    if (free < 0 && st.names.length >= maxPlayers(st.mode)) return;
    save(core, (s) => {
      if (free >= 0) {
        s.names[free] = '';
        s.bots[free] = 'ruse';
        return;
      }
      s.names.push('');
      s.bots.push('ruse');
    });
  },
  'setup-bot-level': (el, core) => {
    const i = Number(el.dataset.i);
    const ids = BOT.BOT_LEVEL_IDS;
    save(core, (s) => (s.bots[i] = ids[(ids.indexOf(s.bots[i]) + 1) % ids.length]));
  },
  'setup-opt': (el, core) => {
    if (el.dataset.key === 'mode' && el.dataset.v === 'ossuaire') return OSS.open(core);
    const key = el.dataset.key;
    if (key === 'mode') {
      ONLINE.close();
      // bannière d'un mode : sa page ; la campagne se joue sans bot. Campagne : onglet par défaut (Reprendre s'il y a
      // une campagne en cours), ou celui demandé (dataset.tab : 'resume' | 'new')
      picked = true;
      draft = '';
      if (el.dataset.v === 'adventure') START.openPage(el.dataset.tab);
      return save(core, (s) => {
        s.mode = el.dataset.v;
        if (s.mode !== 'adventure') return;
        const keep = s.names.map((_, i) => i).filter((i) => !s.bots[i]);
        if (keep.length === s.names.length) return;
        s.names = keep.map((i) => s.names[i]);
        s.bots = keep.map(() => null);
        s.starter = Math.max(0, keep.indexOf(s.starter));
      });
    }
    save(core, (s) => (s[key] = key === 'roll' ? el.dataset.v : Number(el.dataset.v)));
  },
  'setup-back': (_el, core) => {
    ONLINE.close();
    picked = false;
    backedAt = core.live.code ?? null;
    draft = '';
    core.render();
  },
  'setup-roster': (el, core) => addFromRoster(core, el.dataset.name),
  'setup-forget': (el, core) => {
    S.forgetPlayer(el.dataset.name);
    core.toast(`${el.dataset.name} oublié`, { now: true });
    core.render();
  },
  'setup-start': (_el, core) => {
    // une partie sur cet appareil et une recherche en ligne ne vont pas ensemble
    ONLINE.stopSearch(core, 'Une partie commence sur cet appareil.');
    if (core.getSetup().mode === 'adventure') START.openPage(); // au retour (pause), la page rouvre sur « Reprendre »
    core.startGame();
  },
  'camp-heroic': (el, core) => save(core, (s) => (s.heroic = el.dataset.v === '1')),
  'setup-join': (_el, core) => core.openPane('table'),
  // En ligne, personne en vue : la page Classique avec un bot face au joueur de l'appareil (rien n'est lancé)
  'online-bot': (_el, core) => {
    againstBot(core);
    core.toast('Une partie contre un bot', { sub: 'Touche Jouer pour la lancer : la recherche s’arrêtera.', ms: 2600, now: true });
  },
  // raccourci de la page Classique : la même mise en route, rien n'est lancé non plus
  'setup-vs-bot': (_el, core) => {
    againstBot(core);
    core.toast('Toi contre un bot', { sub: 'Touche Jouer pour lancer la partie.', ms: 2200, now: true });
  },
  'setup-known-more': (_el, core) => {
    showAllKnown = !showAllKnown;
    core.render();
  },
  'setup-history': (_el, core) => core.openPane('classement'),
  'setup-rules': (_el, core) => core.openPane('regles'),
  'setup-powers-rules': (_el, core) => core.openPane('regles', { powers: true }),
};

/**
 * Nom tapé : 14 caractères au plus (js/elo.js, PSEUDO_MAX). Le nom d'un profil existant, plus long, est gardé tel
 * quel : le couper changerait de joueur.
 */
function pseudo(core, name) {
  if (name.length <= PSEUDO_MAX || core.profiles.byName(name)) return name;
  return name.slice(0, PSEUDO_MAX).trim();
}

/** Ajoute le nom tapé dans le champ d'ajout (place vide d'abord), ou une place au nom proposé si le champ est vide. */
function addTyped(core) {
  const st = core.getSetup();
  const raw = String(document.querySelector('#app .pa-input')?.value ?? draft).trim();
  if (raw) {
    const typed = pseudo(core, G.cleanName(raw, st.names.length));
    const taken = core.placeholders(st.names, st.bots).some((x) => x.trim().toLowerCase() === typed.toLowerCase());
    if (taken) return core.toast(`${typed} est déjà à table`, { now: true });
    // un habitué au nom proche (casse, accents) : on reprend son nom tel quel
    const same = known(core, st).find((x) => fold(x) === fold(typed));
    return addFromRoster(core, same ?? typed);
  }
  if (st.names.length >= maxPlayers(st.mode)) return;
  save(core, (s) => {
    s.names.push('');
    s.bots.push(null);
  });
}

/** Envoi du champ d'ajout (touche Entrée / OK). */
export function submit(_form, core) {
  addTyped(core);
  // le clavier reste ouvert pour enchaîner les noms
  document.querySelector('#app .pa-input')?.focus();
}

/* Saisie des noms : enregistrée à la volée, sans redessiner (le clavier reste ouvert). */

export function onInput(e, core) {
  if (e.target.matches('#app .pa-input')) {
    // filtre des habitués à la frappe, sans redessiner
    draft = e.target.value;
    const q = fold(draft);
    for (const c of document.querySelectorAll('#app .known-chip')) c.hidden = q ? !fold(c.dataset.name).includes(q) : !showAllKnown && Number(c.dataset.k) >= KNOWN_SHOWN;
    const more = document.querySelector('#app .chip-more');
    if (more) more.hidden = !!q;
    return;
  }
  if (!e.target.matches('#app input.name')) return;
  const i = Number(e.target.dataset.i);
  const s = core.getSetup();
  s.names[i] = e.target.value;
  core.setSetup(s);
  const li = e.target.closest('.p-row');
  li?.querySelector('.p-crown')?.setAttribute('aria-label', `${e.target.value || e.target.placeholder} commence`);
  li?.querySelector('.p-grip')?.setAttribute('aria-label', gripLabel(e.target.value.trim() || e.target.placeholder, i, s.names.length));
  const t = li?.querySelector('.p-troph');
  if (t && !s.bots[i]) {
    const p = trophiesOf(core, e.target.value);
    t.innerHTML = trophyHtml(core, p);
    t.setAttribute('aria-label', p ? `${core.fmt(p.trophies)} trophées` : '');
  }
}

export function onFocusOut(e, core) {
  if (!e.target.matches('#app input.name')) return;
  const i = Number(e.target.dataset.i);
  const clean = e.target.value.trim() ? pseudo(core, G.cleanName(e.target.value, i)) : '';
  if (clean !== e.target.value) {
    e.target.value = clean;
    const s = core.getSetup();
    s.names[i] = clean;
    core.setSetup(s);
  }
  // iOS laisse parfois la page décalée après la fermeture du clavier.
  setTimeout(() => window.scrollTo(0, 0), 50);
}
