// Campagne, lancement (lot A de la refonte, plan §5.3 S0, S1, S12) :
//   - page Campagne de l'écran Jouer : « Reprendre | Nouvelle », campagnes gardées, sceaux, difficulté ;
//   - choix des héros, un joueur à la fois (S1) ; héritier d'un héros mort (S12) ;
//   - règles : version courte au premier combat (maybeIntro), texte complet depuis le menu (rulesHtml).
// Rendu : chaînes HTML sur le kit (js/ui/camp/kit.js) et les composants de l'app ; styles : css/camp-start.css
// (classes cs-*). Le moteur ne change pas : chooseClass, depart, heirClass, proceed.
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import * as CSTORE from '../../campaign/store.js';
import { classArt, sealIcon } from '../camp-art.js';
import { icon } from '../icons.js';
import { headHtml } from '../../heads.js';
import { CONFIRM_TWICE, ckScreen, topBar, playerBand, choiceList, choiceButton, heroRow, picked, unpick, actions as KIT_ACTIONS } from './kit.js';
import { leave, enter, chosen } from './motion.js';
import { suiteOf } from './rewards.js';
import { guarded } from './safe.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const n1 = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/** « Léa », « Léa et Tom », « Léa, Tom et Max ». */
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs.at(-1)}`);

/* ------------------------------------------------------------------ */
/* Choix : pré-sélection, transitions                                  */
/* ------------------------------------------------------------------ */

/** Pose un choix déjà fait par le moteur (classe d'un héros) dans la liste du kit, s'il n'y en a pas d'autre. */
function prePick(key, id, label) {
  if (!id || picked(key) != null) return;
  KIT_ACTIONS['camp-pick']({ dataset: { ck: key, id, label }, closest: () => null });
}

let busy = false;

/** Le geste joue sa sortie (ligne choisie, écran qui pâlit), puis `run` change l'état, puis le nouvel écran monte. */
async function swap(row, run) {
  if (busy) return;
  busy = true;
  const app = document.getElementById('app');
  try {
    if (row) await chosen(row);
    await leave(app);
    run();
  } finally {
    // l'écran gardé par la mise à jour sur place garde l'animation de sortie : on l'ôte avant l'entrée
    app?.querySelector('.screen')?.getAnimations().forEach((a) => a.cancel());
    busy = false;
  }
  enter(app);
}

/** Ligne de la liste `key` qui porte `id` (pour l'effacement des voisines). */
const rowOf = (key, id) => document.querySelector(`#app .ck-choice[data-ck="${CSS.escape(key)}"][data-id="${CSS.escape(String(id))}"]`);

/** Clé et choix d'un geste de validation : depuis le bouton principal (data-ck-confirm) ou la ligne (un toucher). */
const choiceOf = (el) => ({ key: el.dataset.ckConfirm ?? el.dataset.ck ?? '', id: el.dataset.id ?? '' });

/* ------------------------------------------------------------------ */
/* Héros (S1) : un joueur à la fois                                    */
/* ------------------------------------------------------------------ */

// joueur affiché quand on revient sur un choix (têtes en haut de l'écran) : { id de la campagne, i }
let seat = null;

const classKey = (c, i) => `cls:${c.id}:${i}`;
const heirKey = (c, i) => `heir:${c.id}:${i}:${c.heroes[i]?.gen ?? 1}`;

/** Lignes des classes ouvertes (sceaux) ; `label` : texte du bouton principal une fois la classe touchée. */
function classItems(c, label, { disabled = false } = {}) {
  return C.classesFor(c.seals).map((id) => {
    const K = D.CLASSES[id];
    const hearts = K.hearts + (c.solo ? D.SOLO_HEARTS : 0);
    return {
      id,
      title: K.name,
      sub: K.passive,
      lead: classArt(id),
      end: `<span class="cs-stat num" aria-label="${n1(hearts, 'cœur')}">${icon('heart')}${hearts}</span>`,
      label: label(K),
      disabled,
    };
  });
}

/** Qui l'écran des héros montre : { mode: 'pick' | 'wait' | 'ready', i }. */
function heroesView(g, core) {
  const c = g.campaign;
  const me = core.mySeat();
  const all = c.heroes.every((h) => h.cls);
  const back = seat?.id === c.id && c.heroes[seat.i] ? seat.i : null;
  if (me != null) {
    if (back === me) return { mode: 'pick', i: me };
    if (all) return { mode: 'ready', i: me };
    return { mode: c.heroes[me].cls ? 'wait' : 'pick', i: me };
  }
  if (back != null) return { mode: 'pick', i: back };
  if (all) return { mode: 'ready', i: null };
  return { mode: 'pick', i: c.heroes.findIndex((h) => !h.cls) };
}

/** Têtes des joueurs : revenir sur un choix avant le départ (un seul appareil pour plusieurs joueurs). */
function seatsHtml(g, core, cur) {
  const c = g.campaign;
  return `<div class="cluster cs-seats" role="group" aria-label="Joueurs">${g.players
    .map((p, i) => {
      const h = c.heroes[i];
      return `<button class="chip cs-seat" type="button" data-act="camp-seat" data-i="${i}" data-key="seat${i}" aria-pressed="${i === cur}" aria-label="${core.esc(p.name)} : ${h.cls ? D.CLASSES[h.cls].name : 'à choisir'}">${headHtml(p.head ?? core.headOf(p.name), 'cs-seat-head')}<span>${core.esc(p.name)}</span>${h.cls ? icon('check', 'cs-seat-ok') : ''}</button>`;
    })
    .join('')}</div>`;
}

function heroesScreen(g, core) {
  const c = g.campaign;
  const n = g.players.length;
  const me = core.mySeat();
  const v = heroesView(g, core);
  const name = (i) => core.esc(g.players[i].name);
  const missing = c.heroes.map((h, i) => (h.cls ? null : i)).filter((i) => i != null);

  if (v.mode === 'ready') {
    return ckScreen(
      'heroes',
      `${topBar(g, core, { k: 'La compagnie', company: false })}
      <h1 class="cs-title">${core.esc(c.name)}${c.heroic ? ' <span class="pill cs-heroic">Héroïque</span>' : ''}</h1>
      <div class="list cs-party">${c.heroes.map((_, i) => heroRow(g, i, core, { act: me == null || me === i ? 'camp-seat' : null, end: me == null || me === i ? icon('chevron', 'cs-go') : '' })).join('')}</div>
      <p class="hint cs-note">Touchez un héros pour changer sa classe. Une fois partis, seul un héritier en prendra une autre.</p>
      <div class="action-bar cs-bar"><button class="btn btn-primary btn-lg" type="button" data-act="camp-depart">Partir à l’aventure</button></div>`
    );
  }

  if (v.mode === 'wait') {
    const h = c.heroes[v.i];
    const who = andList(missing.map(name));
    return ckScreen(
      'heroes',
      `${topBar(g, core, { k: 'Héros', v: `${n - missing.length} sur ${n}`, company: false })}
      ${playerBand(g, v.i, core, { sub: core.esc(D.CLASSES[h.cls].name) })}
      <div class="cs-wait">${classArt(h.cls, 'cs-wait-art')}<p class="cs-wait-text">En attente de ${who}.</p><p class="hint">Chacun choisit son héros sur son appareil.</p></div>
      <button class="btn btn-ghost cs-change" type="button" data-act="camp-seat" data-i="${v.i}">Changer de héros</button>
      <div class="action-bar cs-bar"><button class="btn btn-primary btn-lg" type="button" disabled>En attente de ${who}</button></div>`
    );
  }

  // choix d'un joueur
  const i = v.i;
  const h = c.heroes[i];
  const key = classKey(c, i);
  const others = c.heroes.every((x, k) => k === i || x.cls);
  const items = classItems(c, (K) => (others ? 'Partir à l’aventure' : `Prendre le ${K.name}`));
  prePick(key, h.cls, others ? 'Partir à l’aventure' : `Prendre le ${D.CLASSES[h.cls]?.name ?? ''}`);
  const button = choiceButton(key, items, core, { act: 'camp-class', idle: others ? 'Partir à l’aventure' : 'Choisissez un héros' });
  return ckScreen(
    'heroes',
    `${topBar(g, core, { k: c.solo ? 'Votre héros' : 'Héros', v: c.solo ? '' : `${i + 1} sur ${n}`, company: false })}
    ${n > 1 && me == null ? seatsHtml(g, core, i) : ''}
    ${playerBand(g, i, core, { sub: 'Choisissez votre héros' })}
    ${choiceList(key, items, core, { act: 'camp-class' })}
    <p class="hint cs-note">${c.solo ? `Seul, votre héros a ${D.SOLO_HEARTS} cœurs de plus et, une fois par combat, un dernier souffle. ` : ''}Une classe ne change plus : seul un héritier en prendra une autre.</p>
    ${button ? `<div class="action-bar cs-bar">${button}</div>` : ''}`
  );
}

/* ------------------------------------------------------------------ */
/* Héritier (S12)                                                      */
/* ------------------------------------------------------------------ */

function heirScreen(g, core) {
  const c = g.campaign;
  const i = c.actor;
  const h = c.heroes[i];
  const away = !core.isLocalTurn();
  const name = core.esc(g.players[i].name);
  const key = heirKey(c, i);
  const items = classItems(c, (K) => `Prendre le ${K.name}`, { disabled: away });
  prePick(key, h.cls, h.cls ? `Prendre le ${D.CLASSES[h.cls].name}` : '');
  const button = away
    ? `<button class="btn btn-primary btn-lg" type="button" disabled>En attente de ${name}</button>`
    : choiceButton(key, items, core, { act: 'camp-heir', idle: 'Choisissez son héritier' });
  return ckScreen(
    'heir',
    `${(() => { const su = suiteOf(g); return su ? topBar(g, core, { k: 'Suite', v: `${su.n} sur ${su.m}` }) : topBar(g, core, { k: 'Génération', v: h.gen }); })()}
    ${playerBand(g, i, core, { sub: away ? `${name} choisit son héritier` : 'Choisissez votre héritier' })}
    <header class="cs-heir-head">
      <h1 class="cs-title">Le ${core.esc(String(h.heirOf ?? 'héros').toLowerCase())} de ${name} est mort</h1>
      <p class="cs-lead">Son héritier garde ses dés pipés et reprend au niveau ${h.level}${h.level > 1 ? `, avec ${n1(h.level - 1, 'talent')} à choisir` : ''}.</p>
    </header>
    ${choiceList(key, items, core, { act: 'camp-heir' })}
    ${button ? `<div class="action-bar cs-bar">${button}</div>` : ''}`
  );
}

export const screens = guarded({
  heroes: heroesScreen,
  heir: heirScreen,
});

/* ------------------------------------------------------------------ */
/* Règles : courtes au premier combat, complètes depuis le menu         */
/* ------------------------------------------------------------------ */

/** Règles complètes de la campagne (feuille ouverte depuis le menu : « Règles de la campagne »). */
export function rulesHtml() {
  return `<h2 class="sheet-title">Règles de la campagne</h2>
  <div class="cs-rules">
    <p class="cs-rules-lead">Une campagne <b>en coopération</b>, sur plusieurs soirées : vos héros, leur or, leurs cicatrices et vos victoires sont gardés.</p>
    <h3 class="setup-h cs-rules-h">Le combat</h3>
    <ul class="cs-rules-list">
      <li>On joue au Farkle comme d’habitude, mais au lieu d’encaisser, <b>vous frappez</b> : vos points blessent l’ennemi.</li>
      <li>Avec vos points, vous pouvez aussi <b>parer</b> : un bouclier (300 points) bloque un cœur, pour vous ou un allié. Ou <b>relever</b> un allié à terre (500).</li>
      <li>L’ennemi <b>annonce son coup</b> en haut de l’écran et frappe à la fin de la manche. Plus la compagnie est nombreuse, plus il frappe de héros, et ses coups durcissent d’acte en acte.</li>
      <li>Rien ne marque : il contre-attaque, vous perdez <b>un cœur</b>.</li>
      <li>À 0 cœur, un héros est <b>à terre</b> et passe ses tours. Tous à terre : <b>retraite</b>, une cicatrice chacun.</li>
      <li><b>Seul</b> : chaque tour est une manche. Votre héros a ${D.SOLO_HEARTS} cœurs de plus et, une fois par combat, il tient debout à 1 cœur (<b>dernier souffle</b>).</li>
    </ul>
    <h3 class="setup-h cs-rules-h">Les cris de guerre</h3>
    <ul class="cs-rules-list">
      <li>Trou de bite et Fion profitent toujours au lanceur, et l’ennemi prend 250.</li>
      <li>Un équipier qui crie le premier gagne un bouclier.</li>
      <li>Dés de l’app : si personne ne crie avant de toucher aux dés, l’ennemi le crie et frappe le lanceur.</li>
    </ul>
    <h3 class="setup-h cs-rules-h">Progresser</h3>
    <ul class="cs-rules-list">
      <li>Chaque victoire rapporte de l’<b>expérience</b> et de l’<b>or</b>. Chaque niveau : un cœur de plus et un talent ; aux niveaux 3 et 5, un dé pipé de plus.</li>
      <li>Élites et boss donnent des <b>dés pipés</b>, les boss des <b>reliques</b> pour toute la compagnie.</li>
      <li>Sur la carte, choisissez votre route : combats, taverne, rencontres, trésors.</li>
    </ul>
    <h3 class="setup-h cs-rules-h">D’une soirée à l’autre</h3>
    <ul class="cs-rules-list">
      <li><b>Cicatrices</b> : tomber au combat laisse une cicatrice (un cœur de moins au maximum). À ${D.SCARS_TO_DIE}, le héros meurt ; son héritier garde ses dés pipés et reprend un niveau plus bas.</li>
      <li><b>Halte</b> : battus par un boss, vous en apprenez quelque chose (+${D.HALT.xp} XP) et une auberge vous accueille avant d’y retourner. Le barbier y recoud une cicatrice pour rien.</li>
      <li><b>Sceaux</b> : battre certains boss débloque des classes, des reliques, un mode héroïque, un acte secret, pour toutes vos campagnes.</li>
      <li>La <b>chronique</b> raconte votre histoire.</li>
    </ul>
  </div>
  <div class="sheet-actions"><button class="btn btn-secondary btn-block" type="button" data-act="close">Fermer</button></div>`;
}

/** Ancien nom (façade js/ui/campaign.js) : les règles complètes. */
export const introHtml = rulesHtml;

/** Règles courtes, au premier combat : l'essentiel pour jouer la première manche. */
export function shortRulesHtml(g) {
  const solo = !!g?.campaign?.solo;
  return `<h2 class="sheet-title">Premier combat</h2>
  <ul class="cs-rules-list cs-short">
    <li>Au lieu d’encaisser, <b>vous frappez</b> : vos points blessent l’ennemi.</li>
    <li>Il <b>annonce son coup</b> en haut de l’écran et frappe ${solo ? 'à la fin de votre tour' : 'à la fin de la manche'}.</li>
    <li>Avec vos points, vous pouvez aussi <b>parer</b> : un bouclier bloque un cœur.</li>
    <li>Rien ne marque : il contre-attaque, vous perdez un cœur.</li>
    <li>À 0 cœur, un héros est à terre. Tous à terre : retraite.</li>
  </ul>
  <p class="hint cs-short-more">Le reste est dans le menu : Règles de la campagne.</p>
  <div class="sheet-actions"><button class="btn btn-secondary btn-block" type="button" data-act="close">Compris</button></div>`;
}

const SEEN = 'dk-camp-rules';

/**
 * Règles courtes au premier combat d'une campagne, une fois par campagne et par appareil. Sans effet hors combat :
 * l'appeler après chaque rendu suffit (le premier combat est celui où aucun combat n'est encore fini).
 */
export function maybeIntro(g, core) {
  const c = g?.campaign;
  if (!c || !C.inFight(g) || core.windowOpen()) return;
  if ((c.stats?.fights ?? 0) + (c.stats?.retreats ?? 0) > 0) return;
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(SEEN) || '[]');
  } catch {
    /* rien */
  }
  if (list.includes(c.id)) return;
  try {
    localStorage.setItem(SEEN, JSON.stringify([c.id, ...list].slice(0, 20)));
  } catch {
    /* rien */
  }
  core.openModal(shortRulesHtml(g), 'ck-sheet cs-rules-sheet');
}

/* ------------------------------------------------------------------ */
/* Page Campagne de l'écran Jouer (S0)                                  */
/* ------------------------------------------------------------------ */

const going = () => CSTORE.list().filter((x) => x.sum?.result !== 'won');
const finished = () => CSTORE.list().filter((x) => x.sum?.result === 'won');

/** Campagnes en cours gardées (sur cet appareil ou récupérées des profils). */
export const savedCount = () => going().length;

let tab = null; // 'resume' | 'new' ; null : « Reprendre » s'il y a une campagne en cours
let resumeId = null; // campagne en cours choisie

/** Ouverture de la page (bannière, onglet Moi) : onglet par défaut, sauf `want` ('resume' | 'new'). */
export function openPage(want = null) {
  tab = want === 'resume' || want === 'new' ? want : null;
}

/** Onglet affiché : « new » sans campagne en cours. */
export const pageTab = () => (going().length ? tab ?? 'resume' : 'new');

const selected = () => {
  const list = going();
  return list.find((x) => x.id === resumeId) ?? list[0] ?? null;
};

/** « il y a 3 jours », « hier », « à l'instant ». */
function ago(t) {
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'à l’instant';
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  const d = Math.round(s / 86400);
  if (d < 30) return rtf.format(-d, 'day');
  if (d < 365) return rtf.format(-Math.round(d / 30), 'month');
  return rtf.format(-Math.round(d / 365), 'year');
}

/** Où en est une campagne gardée : « Acte II, étape 3 sur 7 », ou « Choix des héros ». */
function whereOf(x) {
  const c = x.game?.campaign;
  const s = x.sum ?? {};
  if (c?.screen === 'heroes') return 'Choix des héros';
  const steps = c ? C.actOf(c)?.route?.length : null;
  const act = `Acte ${ROMAN[(s.act ?? 1) - 1] ?? s.act}`;
  return steps ? `${act}, étape ${Math.min((s.step ?? 0) + 1, steps)} sur ${steps}` : `${act}, ${s.actName ?? ''}`;
}

/** Contrôle « Reprendre | Nouvelle » (seulement avec une campagne en cours). */
export function tabsHtml() {
  if (!going().length) return '';
  const t = pageTab();
  return `<div class="seg cs-tabs" role="tablist" aria-label="Campagne">
    <button type="button" role="tab" data-act="camp-tab" data-tab="resume" aria-selected="${t === 'resume'}">Reprendre</button>
    <button type="button" role="tab" data-act="camp-tab" data-tab="new" aria-selected="${t === 'new'}">Nouvelle</button>
  </div>`;
}

const h2 = (text, extra = '') => `<h2 class="t-17 setup-h">${text}${extra}</h2>`;

function goingHtml(core) {
  const list = going();
  if (!list.length) return '';
  const cur = selected();
  const rows = list
    .map((x) => {
      const s = x.sum ?? {};
      const on = x.id === cur?.id;
      const name = core.esc(s.name ?? 'Campagne');
      return `<div class="card row cs-save${on ? ' on' : ''}" data-key="cs${core.esc(x.id)}">
        <button class="cs-save-pick" type="button" role="radio" aria-checked="${on}" data-act="camp-save-pick" data-id="${core.esc(x.id)}">
          <span class="ck-choice-title">${name}</span>
          <span class="row-sub">${core.esc(whereOf(x))}</span>
          <span class="row-sub">${core.esc([(s.names ?? []).join(', '), ago(x.savedAt)].filter(Boolean).join(' · '))}</span>
        </button>
        <button class="icon-btn cs-forget" type="button" data-act="camp-forget" data-id="${core.esc(x.id)}" aria-label="Oublier ${name}">${icon('trash')}</button>
      </div>`;
    })
    .join('');
  return `<section class="stack cs-sec" style="--gap:8px">${h2('En cours')}<div class="cs-saves" role="radiogroup" aria-label="Campagnes en cours">${rows}</div></section>`;
}

function finishedHtml(core) {
  const list = finished();
  if (!list.length) return '';
  const rows = list
    .map((x) => {
      const s = x.sum ?? {};
      const name = core.esc(s.name ?? 'Campagne');
      return `<div class="row cs-done" data-key="cd${core.esc(x.id)}">
        <span class="row-main"><span class="ck-choice-title">${name}</span><span class="row-sub">${core.esc([`Terminée en ${n1(s.acts ?? 0, 'acte')}`, (s.names ?? []).join(', ')].filter(Boolean).join(' · '))}</span></span>
        <button class="btn btn-secondary cs-revoir" type="button" data-act="camp-resume" data-id="${core.esc(x.id)}">Revoir</button>
        <button class="icon-btn cs-forget" type="button" data-act="camp-forget" data-id="${core.esc(x.id)}" aria-label="Oublier ${name}">${icon('trash')}</button>
      </div>`;
    })
    .join('');
  return `<section class="stack cs-sec" style="--gap:8px">${h2('Terminées')}<div class="list cs-dones">${rows}</div></section>`;
}

function sealsRow(core) {
  const seals = core.campSeals(core.setupNamed());
  return `<div class="list cs-seals-row"><button class="row ck-link" type="button" data-act="camp-seals" aria-haspopup="dialog">
    <span class="row-main">Sceaux</span><span class="row-end"><span class="row-sub num">${seals.length} sur ${Object.keys(D.SEALS).length}</span>${icon('chevron')}</span>
  </button></div>`;
}

/** Onglet « Reprendre » : campagnes en cours (une à choisir), terminées, sceaux. */
export function setupHtml(core) {
  return `${goingHtml(core)}${finishedHtml(core)}${sealsRow(core)}`;
}

/** Onglet « Nouvelle », sous les réglages : campagnes terminées (s'il n'y a pas d'onglet Reprendre), sceaux. */
export function newExtrasHtml(core) {
  return `${going().length ? '' : finishedHtml(core)}${sealsRow(core)}`;
}

/** Réglage de difficulté (sceau « Mode héroïque » brisé), en contrôle segmenté. */
export function difficultyHtml(core, setup) {
  if (!core.campSeals(core.setupNamed()).includes('heroique')) return '';
  const on = !!setup.heroic;
  return `<div class="stack opt" style="--gap:6px"><h3 class="hint">Difficulté</h3>
    <div class="seg cs-difficulty" role="radiogroup" aria-label="Difficulté">
      <button type="button" role="radio" data-act="camp-heroic" data-v="0" aria-checked="${!on}">Normale</button>
      <button type="button" role="radio" data-act="camp-heroic" data-v="1" aria-checked="${on}">Héroïque</button>
    </div>
    <p class="hint">Héroïque : ennemis +40 % de PV ; or et expérience +50 %.</p></div>`;
}

/** Bouton principal de l'onglet « Reprendre ». */
export function resumeButton(core) {
  const x = selected();
  if (!x) return '';
  return `<button class="btn btn-primary btn-lg setup-start cs-resume" type="button" data-act="camp-resume" data-id="${core.esc(x.id)}">Reprendre ${core.esc(x.sum?.name ?? 'la campagne')}</button>`;
}

/** Feuille des sceaux : brisés ou non, ce qu'ils ouvrent et comment les briser. */
function sealsHtml(core) {
  const seals = core.campSeals(core.setupNamed());
  return `<h2 class="sheet-title">Sceaux</h2>
  <p class="sheet-text">Battre certains boss brise un sceau. Ce qu’il ouvre vaut pour toutes vos campagnes.</p>
  <div class="list cs-seals">${Object.entries(D.SEALS)
    .map(([id, S]) => {
      const on = seals.includes(id);
      return `<div class="row cs-seal${on ? ' on' : ''}">${sealIcon()}<span class="row-main"><span class="ck-choice-title">${core.esc(S.name)}</span><span class="row-sub">${core.esc(on ? S.unlock : S.how)}</span></span>${on ? '<span class="row-end"><span class="pill">Brisé</span></span>' : ''}</div>`;
    })
    .join('')}</div>`;
}

/** Feuille de confirmation : oublier une campagne gardée. */
function forgetHtml(core, id) {
  const x = CSTORE.list().find((y) => y.id === id);
  const name = core.esc(x?.sum?.name ?? 'Cette campagne');
  return `<h2 class="sheet-title">Oublier cette campagne ?</h2>
  <p class="sheet-text">${name}, ses héros et sa chronique seront effacés, ici et sur les appareils de ses joueurs. Les sceaux brisés restent.</p>
  <div class="sheet-actions row-2">
    <button class="btn btn-secondary" type="button" data-act="close">Garder</button>
    <button class="btn btn-danger" type="button" data-act="camp-forget-yes" data-id="${core.esc(id)}">Oublier</button>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

export const actions = {
  // héros : valider la classe (bouton principal, ou la ligne si CONFIRM_TWICE est faux) ; le dernier choix part
  'camp-class': (el, core) => {
    const { key, id } = choiceOf(el);
    const i = Number(key.split(':')[2]);
    const me = core.mySeat();
    if (!id || !Number.isInteger(i) || (me != null && me !== i)) return;
    swap(CONFIRM_TWICE ? rowOf(key, id) : null, () => {
      // état local d'abord : core.act redessine aussitôt
      unpick(key);
      seat = null;
      core.act(C.chooseClass, i, id);
      const g = core.getGame();
      const c = g?.campaign;
      if (!c || c.screen !== 'heroes') return;
      if (c.heroes.every((h) => h.cls)) {
        core.act(C.depart);
        return;
      }
      // appareil partagé : le joueur suivant prend la main
      const next = c.heroes.findIndex((h) => !h.cls);
      if (me == null && next >= 0 && g.players.length > 1) core.toast(`À ${g.players[next].name}`, { sub: 'Passez-lui l’appareil.', ms: 2200, now: true });
    });
  },
  // revenir sur le choix d'un joueur (avant le départ)
  'camp-seat': (el, core) => {
    const c = core.getGame()?.campaign;
    const i = Number(el.dataset.i);
    const me = core.mySeat();
    if (!c || c.screen !== 'heroes' || (me != null && me !== i)) return;
    if (seat?.id === c.id && seat.i === i) return;
    swap(null, () => {
      seat = { id: c.id, i };
      core.render();
    });
  },
  'camp-depart': (_el, core) => swap(null, () => core.act(C.depart)),
  // héritier : la classe, puis la suite des récompenses
  'camp-heir': (el, core) => {
    const { key, id } = choiceOf(el);
    if (!id) return;
    swap(CONFIRM_TWICE ? rowOf(key, id) : null, () => {
      core.act(C.heirClass, id); // sans effet si cette classe est déjà la sienne
      const c = core.getGame()?.campaign;
      if (c?.screen !== 'heir' || !c.heroes[c.actor]?.cls) return;
      unpick(key);
      core.act(C.proceed);
    });
  },
  // page Campagne
  'camp-tab': (el, core) => {
    tab = el.dataset.tab === 'new' ? 'new' : 'resume';
    core.render();
  },
  'camp-save-pick': (el, core) => {
    resumeId = el.dataset.id;
    core.render();
  },
  'camp-resume': (el, core) => {
    tab = null; // au retour (pause), la page rouvre sur « Reprendre »
    core.resumeCampaign(el.dataset.id);
  },
  'camp-forget': (el, core) => core.openModal(forgetHtml(core, el.dataset.id), 'confirm cs-forget-sheet'),
  'camp-forget-yes': (el, core) => {
    const id = el.dataset.id;
    core.closeModal();
    core.forgetCampaign(id);
    if (resumeId === id) resumeId = null;
    core.toast('Campagne oubliée', { now: true });
    core.render();
  },
  'camp-seals': (_el, core) => core.openModal(sealsHtml(core), 'ck-sheet cs-seals-sheet'),
};
