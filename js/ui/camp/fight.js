// Campagne, le combat : haut de l'écran (S4 : barre, ennemi, intention, héros ; rendu par js/ui/game.js) et
// feuilles du combat : « Frapper ou protéger » (S4b), cri de guerre, fiche d'un héros, potion, fiche de l'ennemi.
// Lot C de la refonte (plan, sections 5.3 et 5.6). La séquence animée est dans ./fight-fx.js : elle repeint le haut
// de l'écran par fightTop et retrouve ses nœuds par leurs classes (.foe-main, .foe-art, .foe-bar, .intent, .int-ico,
// .int-when, .fh[data-hero], .fh-down, .hearts .ht[data-k] / .sh[data-k]) : ces repères ne changent pas.
// Feuilles : classe ck-sheet (les surcharges héritées de .camp-sheet ne s'y appliquent pas). Styles : css/camp-fight.css.
import * as G from '../../game.js';
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import { dieHtml } from '../die.js';
import { enemyArt, classArt } from '../camp-art.js';
import { icon } from '../icons.js';
import { morphHtml } from '../morph.js';
import { hearts, intentIcon, scarsText, sectionH } from './kit.js';
import { safe } from './safe.js';

/** La partie, prête à afficher (feuilles du combat). */
const shown = (core) => safe(core.getGame());

const nCoeurs = (n) => `${n} cœur${n > 1 ? 's' : ''}`;

/* ------------------------------------------------------------------ */
/* Combat : ennemi, intention, héros                                   */
/* ------------------------------------------------------------------ */

/** Texte d'une intention, cibles comprises (« 3 cœurs à Tom »). */
export function intentText(g, it) {
  if (!it) return '';
  const names = (it.targets ?? []).map((t) => g.players[t]?.name).filter(Boolean);
  const to = it.to === 'all' ? 'à toute la compagnie' : names.length ? `à ${names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`}` : '';
  // dégâts réels : coup de base, rage et bonus de l'acte (le moteur frappe it.n + extra, voir endRound)
  const extra = (g.campaign.fight?.enrage ?? 0) + (C.actOf(g.campaign)?.dmg ?? 0);
  const n = (x) => nCoeurs(x + extra);
  switch (it.k) {
    case 'hit':
      return `${n(it.n)} ${to}`.trim();
    case 'drain':
      return `${n(it.n)}${to ? ` ${to}` : ''}, se soigne de ${it.heal}`;
    case 'charge':
      return `La manche prochaine : ${it.then.name}${it.then.n ? ` (${n(it.then.n)}${it.then.to === 'all' ? ' à tous' : ''})` : ''}`;
    case 'armor':
      return `Armure +${it.n} cette manche`;
    case 'min':
      return `Une frappe sous ${it.n} ne le blesse pas cette manche`;
    case 'guard':
      return 'Des sbires le protègent';
    case 'heal':
      return `Se soigne de ${it.n}`;
    case 'break':
      return 'Brisera tous vos boucliers';
    case 'enrage':
      return 'Ses coups feront 1 cœur de plus';
    case 'gold':
      return `Vole ${it.n} or, sauf si quelqu’un frappe de 500 points ou plus`;
    default:
      return '';
  }
}

/** Dernier héros debout à jouer dans la manche : l'ennemi agit après son tour. */
function lastOfRound(g) {
  const n = g.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (g.starter - k + n) % n;
    if (!g.campaign.heroes[i]?.down) return i;
  }
  return null;
}

/** Quand l'intention tombe (troisième ligne) : « Frappe après le tour de Tom ». Pendant la séquence, fight-fx
 *  écrit « maintenant » à la place. */
export function intentWhen(g, it, core) {
  if (!it) return '';
  if (it.k === 'armor' || it.k === 'min') return 'Pendant cette manche';
  if (it.k === 'guard') return 'Dès maintenant';
  const verb = it.k === 'hit' || it.k === 'drain' ? 'Frappe' : 'Agit';
  if (g.players.length === 1) return `${verb} à la fin de votre tour`;
  const last = lastOfRound(g);
  if (last == null) return '';
  if (last === core.mySeat()) return `${verb} après votre tour`;
  return `${verb} après le tour de ${g.players[last].name}`;
}

/** États de l'ennemi, en pilules : règles de l'ennemi, posture de la manche, rage, poison. */
function foeTags(f, e) {
  return [
    ...e.rules.map((r) => (r.type === 'armor' ? `Armure ${r.n}` : r.type === 'min' ? `Seuil ${r.n}` : r.type === 'regen' ? `Régénération ${r.n}` : '')),
    f.stance.armor ? `Armure +${f.stance.armor}` : '',
    f.stance.min ? `Seuil ${f.stance.min}` : '',
    f.enrage ? `Rage +${f.enrage}` : '',
    f.poison ? `Poison ${f.poison}` : '',
  ].filter(Boolean);
}

const TIER = { boss: 'Boss', elite: 'Élite' };

/** Haut de l'écran de combat : la barre (menu, potions, manche, barème, annuler), l'ennemi, son intention, la compagnie. */
export function fightTop(raw, core) {
  const g = safe(raw);
  const c = g.campaign;
  const f = c.fight;
  if (!f) return '';
  const e = D.ENEMIES[f.enemy];
  const pct = Math.max(0, (f.hp / f.maxHp) * 100);
  const gpct = Math.min(100, (f.guard / f.maxHp) * 100);
  const tags = foeTags(f, e);
  const it = f.intent;
  const me = core.mySeat();
  const heroes = g.players
    .map((p, i) => {
      const h = c.heroes[i];
      const on = i === g.current;
      const state = `${D.CLASSES[h.cls]?.name ?? ''}, ${h.down ? 'à terre' : `${nCoeurs(h.hearts)} sur ${C.maxHearts(c, h)}${h.shields ? `, ${h.shields} bouclier${h.shields > 1 ? 's' : ''}` : ''}`}${on ? ', joue' : ''}`;
      return `<button class="card fh${on ? ' is-current' : ''}${h.down ? ' is-down' : ''}" type="button" data-key="fh${i}" data-hero="${i}" data-act="camp-hero" data-i="${i}" ${on ? 'aria-current="true"' : ''} aria-label="${core.esc(p.name)} : ${core.esc(state)}">
        <span class="fh-top"><span class="fh-cls">${classArt(h.cls)}</span><span class="fh-name">${core.esc(p.name)}</span>${i === me ? '<span class="fh-me">vous</span>' : ''}${f.inspire?.to === i ? `<span class="fh-insp" title="Inspiré">${icon('star')}</span>` : ''}${on && !h.down ? '<span class="fh-turn">joue</span>' : ''}</span>
        ${h.down ? '<span class="fh-down">À terre</span>' : hearts(c, h)}
      </button>`;
    })
    .join('');
  const potion = `<button class="icon-btn cf-potion" type="button" data-act="camp-potion-pick" aria-haspopup="dialog" aria-label="Potions : ${c.potions}" ${c.potions > 0 ? '' : 'disabled'}>${icon('potion')}<span class="num">${c.potions}</span></button>`;
  return `<header class="game-top camp-top">
    <button id="game-burger" class="icon-btn" type="button" data-act="menu-open" aria-haspopup="dialog" aria-label="Menu de la partie">${core.ico('menu')}</button>
    ${potion}
    <p class="goal"><span class="goal-k">Manche</span> <span class="goal-v num">${g.round}</span>${f.phase === 2 ? '<span class="goal-k cf-fury">Fureur</span>' : ''}</p>
    <button class="icon-btn sel-open" type="button" data-act="game-bareme" aria-haspopup="dialog" aria-label="Barème des points">${core.ico('book')}</button>
    <button id="btn-undo" class="icon-btn" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}</button>
  </header>
  <section class="card foe tier-${f.tier}${f.phase === 2 ? ' is-phase2' : ''}" data-key="foe" aria-label="${core.esc(e.name)}, ${core.fmt(f.hp)} PV sur ${core.fmt(f.maxHp)}">
    <button class="foe-art" type="button" data-act="camp-foe" aria-label="${core.esc(e.name)} : ${D.enemyPl(e) ? 'leurs' : 'ses'} coups et ${D.enemyPl(e) ? 'leurs' : 'ses'} règles">${enemyArt(f.enemy)}</button>
    <div class="foe-main">
      <div class="foe-id"><div class="foe-name"><b>${core.esc(e.name)}</b>${TIER[f.tier] ? `<span class="pill foe-tier">${TIER[f.tier]}</span>` : ''}</div>
      ${tags.length ? `<div class="foe-tags">${tags.map((x) => `<span class="pill">${x}</span>`).join('')}</div>` : ''}
      <div class="foe-life"><div class="foe-bar" style="--hp:${pct}%;--hpk:${(pct / 100).toFixed(4)};--guard:${gpct}%"><span class="foe-ghost"></span><span class="foe-fill"></span>${f.guard ? '<span class="foe-guard"></span>' : ''}</div><span class="foe-hp num">${core.fmt(f.hp)}${f.guard ? ` <small>+${core.fmt(f.guard)} garde</small>` : ''}</span></div></div>
      <div class="card intent k-${it?.k ?? ''}${it?.charged ? ' charged' : ''}" data-key="intent"><span class="int-ico">${it ? intentIcon(it.k) : ''}</span><span class="int-txt"><b>${core.esc(it?.name ?? '')}</b> ${core.esc(intentText(g, it))}</span><span class="int-when">${core.esc(intentWhen(g, it, core))}</span></div>
    </div>
  </section>
  <div class="fheroes" aria-label="La compagnie">${heroes}</div>`;
}

/* ------------------------------------------------------------------ */
/* Frapper : bouton de l'écran et feuille « Frapper ou protéger »       */
/* ------------------------------------------------------------------ */

let alloc = { shields: {}, revive: null };

/** Parer ou relever est possible avec les points en jeu : le bouton ouvre la feuille au lieu de frapper. */
function protectable(g) {
  const c = g.campaign;
  const h = c.heroes[g.current];
  const pts = G.pendingPoints(g);
  const canShield = pts >= C.shieldCost(c, h) && c.heroes.some((t) => !t.down && t.shields < C.maxShield(t));
  const canRevive = !c.solo && pts >= C.reviveCost(c, h) && c.heroes.some((t) => t.down);
  return canShield || canRevive;
}

/** Bouton « Frapper » de l'écran de combat (js/ui/game.js) : seconde ligne selon les points en jeu. */
export function strikeLabel(raw, core, valid) {
  const g = safe(raw);
  if (!valid || !C.inFight(g)) return { label: 'Frapper', sub: 'rien à frapper' };
  if (protectable(g)) return { label: 'Frapper', sub: 'frapper ou protéger' };
  const dmg = C.bankPreview(g, g.current, G.pendingPoints(g), {}).dmg;
  return { label: 'Frapper', sub: dmg ? `${core.fmt(dmg)} dégâts` : 'aucun dégât' };
}

/** Frapper en campagne : tout de suite, ou par la feuille quand parer ou relever est possible. */
export function openBank(core) {
  const g = core.getGame();
  if (!g || !C.inFight(g) || !G.canBank(g)) return;
  alloc = { shields: {}, revive: null };
  if (!protectable(g)) return core.act(C.campBank, allocOf());
  drawBank(core);
}

function allocOf() {
  return { shields: Object.entries(alloc.shields).map(([to, n]) => ({ to: Number(to), n })).filter((x) => x.n > 0), revive: alloc.revive };
}

/** Cœurs que l'intention ôtera au héros j en fin de manche (avant boucliers) ; 0 s'il n'est pas visé. */
function incoming(g, j) {
  const f = g.campaign.fight;
  const it = f?.intent;
  if (!it || !['hit', 'drain'].includes(it.k)) return 0;
  const aimed = it.to === 'all' || (it.targets ?? []).includes(j);
  return aimed ? it.n + (f.enrage ?? 0) + (C.actOf(g.campaign)?.dmg ?? 0) : 0;
}

function drawBank(core, again = false) {
  const g = shown(core);
  if (!g || !C.inFight(g)) return core.closeModal();
  const c = g.campaign;
  const i = g.current;
  const h = c.heroes[i];
  const pts = G.pendingPoints(g);
  const pv = C.bankPreview(g, i, pts, allocOf());
  const cost = C.shieldCost(c, h);
  const rc = C.reviveCost(c, h);
  const left = pts - pv.cost;
  const art = (t) => `<span class="cf-art">${classArt(t.cls)}</span>`;
  const parry = g.players
    .map((p, j) => {
      const t = c.heroes[j];
      if (t.down) return '';
      const n = alloc.shields[j] ?? 0;
      const room = C.maxShield(t) - t.shields;
      // aperçu : boucliers ajoutés (et cœurs rendus si la classe soigne en parant)
      const heal = D.CLASSES[h.cls].fx.shieldHeals ? Math.min(n, C.maxHearts(c, t) - t.hearts) : 0;
      const after = { ...t, shields: t.shields + n, hearts: t.hearts + heal };
      const hit = incoming(g, j);
      const pass = Math.max(0, hit - after.shields);
      const warn = hit ? `<span class="row-sub cf-hit${pass ? ' is-bad' : ''}">${nCoeurs(hit)} ${hit > 1 ? 'arrivent' : 'arrive'}, ${pass ? `${pass} ${pass > 1 ? 'passent' : 'passe'}` : 'tout est paré'}</span>` : '';
      return `<div class="row cf-al">${art(t)}<span class="row-main"><span class="cf-al-name">${core.esc(p.name)}${j === i ? ' <span class="muted">(vous)</span>' : ''}</span>${hearts(c, after, { plusSh: n, plusHt: heal })}${warn}</span>
        <span class="row-end cf-stepper"><button class="icon-btn" type="button" data-act="camp-al" data-i="${j}" data-d="-1" ${n > 0 ? '' : 'disabled'} aria-label="Un bouclier de moins pour ${core.esc(p.name)}">${icon('minus')}</button><b class="num" aria-live="polite">${n}</b><button class="icon-btn" type="button" data-act="camp-al" data-i="${j}" data-d="1" ${n < room && left >= cost ? '' : 'disabled'} aria-label="Un bouclier de plus pour ${core.esc(p.name)}">${icon('plus')}</button></span></div>`;
    })
    .join('');
  const downs = c.solo ? [] : g.players.map((p, j) => [p, j]).filter(([, j]) => c.heroes[j].down);
  const raise = downs
    .map(([p, j]) => {
      const t = c.heroes[j];
      const on = alloc.revive === j;
      const back = Math.min(C.maxHearts(c, t), h.talents.includes('miracle') ? 3 : D.REVIVE_HEARTS);
      return `<div class="row cf-al">${art(t)}<span class="row-main"><span class="cf-al-name">${core.esc(p.name)}</span><span class="row-sub">${on ? `se relève avec ${nCoeurs(back)}` : 'à terre'}</span></span>
        <span class="row-end"><button class="chip" type="button" data-act="camp-al-revive" data-i="${j}" aria-pressed="${on}" ${on || left >= rc ? '' : 'disabled'}>Relever</button></span></div>`;
    })
    .join('');
  const verbs = [allocOf().shields.length ? 'Parer' : '', alloc.revive != null ? 'Relever' : ''].filter(Boolean);
  const go = pv.dmg ? `Frapper : ${core.fmt(pv.dmg)} dégâts` : verbs.length ? `${verbs.join(' et ')} sans frapper` : 'Frapper : aucun dégât';
  const html = `<h2 class="sheet-title">${core.fmt(pts)} points</h2>
    <p class="sheet-text">Tout ce que vous ne dépensez pas frappe l’ennemi.</p>
    ${sectionH(`Parer · ${core.fmt(cost)} le bouclier`, core)}
    <p class="hint cf-note">Un bouclier arrête un cœur au prochain coup.</p>
    <div class="list cf-al-list">${parry}</div>
    ${raise ? `${sectionH(`Relever · ${core.fmt(rc)}`, core)}<div class="list cf-al-list">${raise}</div>` : ''}
    <div class="card cf-sum"><span class="cf-sum-k">Frappe</span><b class="num">${pv.dmg ? `${core.fmt(pv.dmg)} dégâts` : 'aucun dégât'}</b>${pv.notes.length ? `<span class="cf-sum-notes">${pv.notes.map(core.esc).join(', ')}</span>` : ''}</div>
    <div class="sheet-actions">
      <button class="btn btn-primary btn-lg btn-block" type="button" data-act="camp-bank-go">${go}</button>
      <button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button>
    </div>`;
  // + / − / Relever : la feuille ouverte est mise à jour sur place (sans la rouvrir : pas d'entrée rejouée,
  // même défilement, le focus reste sur le bouton touché)
  const box = again && document.querySelector('#sheet:not([hidden]) > .sheet.cf-bank');
  if (box) {
    // morph : seuls les nœuds qui changent sont touchés (un bouclier déjà donné ne rejoue pas son entrée)
    const top = box.scrollTop;
    // tête posée par openModal (poignée, Fermer et les blancs entre eux) recopiée telle quelle : l'appariement par
    // position reste aligné, rien n'est recréé
    const lead = [];
    for (const n of box.childNodes) {
      if (n.nodeType === 1 && !n.matches('.sheet-grab, .sheet-x')) break;
      lead.push(n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? n.nodeValue : '');
    }
    const head = lead.join('');
    morphHtml(box, head + html);
    box.scrollTop = top;
    const a = document.activeElement;
    if (!a || !box.contains(a) || a.disabled) box.querySelector('.sheet-x')?.focus({ preventScroll: true });
    return;
  }
  core.openModal(html, 'cf-bank ck-sheet');
}

/* ------------------------------------------------------------------ */
/* Cri de guerre                                                       */
/* ------------------------------------------------------------------ */

/** Cri de guerre : qui l'a dit en premier ? Tout le monde y gagne ; personne n'est puni. */
export function openCry(core, rule) {
  const g = shown(core);
  if (!g || !C.inFight(g)) return;
  if (!rule) {
    return core.openModal(
      `<h2 class="sheet-title">Cri de guerre</h2>
      <p class="sheet-text">Quelle règle a été criée ?</p>
      <div class="sheet-actions">
        <button class="btn btn-secondary btn-block" type="button" data-act="camp-cry-rule" data-r="tdb">Trou de bite<small>2, 2, 4, 4, 6, 6 au premier lancer</small></button>
        <button class="btn btn-secondary btn-block" type="button" data-act="camp-cry-rule" data-r="fion">Fion<small>une paire sur les 3 derniers dés</small></button>
        <button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button>
      </div>`,
      'cf-cry ck-sheet'
    );
  }
  const me = core.mySeat();
  const roller = g.current;
  if (me != null && g.virtual) return core.act(C.cry, rule, me);
  if (rule === 'fion' && !g.virtual) return openCryFace(core, null);
  const name = rule === 'tdb' ? 'Trou de bite !' : 'Fion !';
  const gain = rule === 'tdb' ? `${core.esc(g.players[roller].name)} rejoue` : `${core.esc(g.players[roller].name)} fait un brelan et relance tout`;
  core.openModal(
    `<h2 class="sheet-title">${name}</h2>
    <p class="sheet-text">${gain}, et l’ennemi perd 250 PV. Un équipier qui l’a crié en premier gagne un bouclier. Qui l’a dit ?</p>
    <div class="sheet-actions">${g.players
      .map((p, i) => (canCry(g, i, roller) ? `<button class="btn ${i === roller ? 'btn-primary' : 'btn-secondary'} btn-block" type="button" data-act="camp-cry" data-rule="${rule}" data-i="${i}">${core.esc(p.name)}<small>${i === roller ? 'le lanceur' : '+1 bouclier'}</small></button>` : ''))
      .join('')}<button class="btn btn-ghost btn-block" type="button" data-act="close">Personne</button></div>`,
    'cf-cry ck-sheet'
  );
}
/** Peut avoir crié : debout, ou le lanceur. */
const canCry = (g, i, roller) => !g.campaign.heroes[i].down || i === roller;

function openCryFace(core, by) {
  const g = shown(core);
  core.openModal(
    `<h2 class="sheet-title">Fion !</h2>
    <p class="sheet-text">${by == null ? 'Qui l’a crié, et quelle est la paire ?' : 'Quelle est la paire ?'}</p>
    ${by == null ? `<div class="cluster cry-who" role="group" aria-label="Qui l’a crié">${g.players.map((p, i) => `<button class="chip" type="button" data-act="camp-cry-by" data-i="${i}" aria-pressed="${i === g.current}">${core.esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="fion-faces">${[1, 2, 3, 4, 5, 6].map((v) => `<button class="fion-face" type="button" data-act="camp-cry-face" data-v="${v}" aria-label="Paire de ${v}">${dieHtml(v, { size: '44px' })}</button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button></div>`,
    'cf-cry ck-sheet'
  );
  cryBy = by ?? g.current;
}
let cryBy = null;

/* ------------------------------------------------------------------ */
/* Fiche d'un héros, potion                                            */
/* ------------------------------------------------------------------ */

/** Pourquoi ce héros ne peut pas boire, ou '' s'il le peut. */
function noPotion(c, h) {
  if (h.down) return 'à terre';
  if (h.hearts >= C.maxHearts(c, h)) return 'cœurs au complet';
  if (c.potions <= 0) return 'plus de potion';
  return '';
}

function xpLine(h) {
  const p = C.xpProgress(h);
  if (!p.need) return '';
  const pct = Math.round((p.into / p.need) * 100);
  return `<div class="cf-xp"><span class="cf-xp-k">Expérience</span><span class="cf-xp-bar" style="--xp:${(pct / 100).toFixed(3)}"><i></i></span><span class="num">${p.into} sur ${p.need}</span></div>`;
}

function openHero(core, i) {
  const g = shown(core);
  const c = g.campaign;
  const h = c.heroes[i];
  const K = D.CLASSES[h.cls];
  if (!K) return;
  const fight = C.inFight(g);
  const why = noPotion(c, h);
  const scars = scarsText(h);
  core.openModal(
    `<div class="cf-head"><span class="cf-head-art">${classArt(h.cls)}</span><div><h2 class="sheet-title">${core.esc(g.players[i].name)}</h2><p class="sheet-text">${K.name}, niveau ${h.level}${h.gen > 1 ? `, génération ${h.gen}` : ''}${h.down ? ', à terre' : ''}</p></div></div>
    <div class="cf-state">${hearts(c, h)}${scars ? `<span class="ck-scars">${icon('scar')}${scars}</span>` : ''}</div>
    ${xpLine(h)}
    <p class="cf-passive">${core.esc(K.passive)}</p>
    ${h.scars ? `<p class="hint">Chaque cicatrice ôte un cœur. À ${D.SCARS_TO_DIE}, le héros meurt.</p>` : ''}
    ${h.talents.length ? `${sectionH('Talents', core)}<div class="list cf-talents">${h.talents.map((t) => `<div class="row"><span class="row-main"><span class="ck-choice-title">${core.esc(D.TALENTS[t].name)}</span><span class="row-sub">${core.esc(D.TALENTS[t].desc)}</span></span></div>`).join('')}</div>` : ''}
    <div class="sheet-actions">
      ${fight ? `<button class="btn btn-primary btn-block" type="button" data-act="camp-potion" data-i="${i}" ${why ? 'disabled' : ''}>Boire une potion<small>${why || `${c.potions} en réserve, +${nCoeurs(D.POTION_HEAL)}`}</small></button>` : ''}
      <button class="btn btn-ghost btn-block" type="button" data-act="close">Fermer</button>
    </div>`,
    'cf-hero ck-sheet'
  );
}

/** Potion depuis la barre : pour qui ? */
function openPotion(core) {
  const g = shown(core);
  if (!g || !C.inFight(g)) return;
  const c = g.campaign;
  const rows = g.players
    .map((p, i) => {
      const h = c.heroes[i];
      const why = noPotion(c, h);
      return `<button class="row cf-drink" type="button" data-act="camp-potion" data-i="${i}" ${why ? 'disabled' : ''}>
        <span class="cf-art">${classArt(h.cls)}</span>
        <span class="row-main"><span class="cf-al-name">${core.esc(p.name)}</span>${h.down ? '' : hearts(c, h)}</span>
        <span class="row-end">${why ? `<span class="row-sub">${why}</span>` : `<span class="pill">+${nCoeurs(D.POTION_HEAL)}</span>`}</span>
      </button>`;
    })
    .join('');
  core.openModal(
    `<h2 class="sheet-title">Boire une potion</h2>
    <p class="sheet-text">${c.potions} en réserve. Une potion rend ${nCoeurs(D.POTION_HEAL)}, sans finir le tour. Pour qui ?</p>
    <div class="list cf-drinks">${rows}</div>
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Annuler</button></div>`,
    'cf-potion-sheet ck-sheet'
  );
}

/* ------------------------------------------------------------------ */
/* Fiche de l'ennemi                                                   */
/* ------------------------------------------------------------------ */

function openFoe(core) {
  const g = shown(core);
  const f = g.campaign.fight;
  if (!f) return;
  const e = D.ENEMIES[f.enemy];
  // ses coups, sans cibles ni rage (le moteur les choisit au moment de les annoncer)
  const calm = { ...g, campaign: { ...g.campaign, fight: { ...f, enrage: 0 } } };
  const deck = (list) =>
    `<div class="list cf-deck">${list.map((it) => `<div class="row"><span class="cf-deck-ico">${intentIcon(it.k)}</span><span class="row-main"><span class="ck-choice-title">${core.esc(it.name)}</span><span class="row-sub">${core.esc(intentText(calm, { ...it, targets: [] }))}</span></span></div>`).join('')}</div>`;
  const rules = e.rules.map((r) => (r.type === 'armor' ? `Armure ${r.n} : chaque frappe lui fait ${r.n} dégâts de moins.` : r.type === 'min' ? `Seuil ${r.n} : une frappe plus petite ne le blesse pas.` : `Régénération ${r.n} : il reprend ${r.n} PV à chaque manche.`));
  const now = [
    f.stance.armor ? `Armure +${f.stance.armor} : cette manche, chaque frappe lui fait ${f.stance.armor} dégâts de moins.` : '',
    f.stance.min ? `Seuil ${f.stance.min} : cette manche, une frappe plus petite ne le blesse pas.` : '',
    f.guard ? `Garde ${core.fmt(f.guard)} : ses sbires prennent les dégâts avant lui.` : '',
    f.enrage ? `Rage +${f.enrage} : ses coups font ${nCoeurs(f.enrage)} de plus.` : '',
    f.poison ? `Poison ${f.poison} : il perd ${f.poison} PV à chaque fin de manche.` : '',
  ].filter(Boolean);
  const lines = [...rules, ...now];
  core.openModal(
    `<div class="cf-head cf-foe-head"><span class="cf-head-art">${enemyArt(f.enemy)}</span><div><h2 class="sheet-title">${core.esc(e.name)}</h2><p class="sheet-text">${core.esc(e.title)}</p></div></div>
    <p class="cf-hp"><b class="num">${core.fmt(f.hp)}</b> PV sur ${core.fmt(f.maxHp)}</p>
    ${lines.length ? `<ul class="cf-rules">${lines.map((x) => `<li>${core.esc(x)}</li>`).join('')}</ul>` : ''}
    ${sectionH('Ses coups', core)}
    <p class="hint cf-note">Dans cet ordre, un par manche, après le tour du dernier joueur.</p>
    ${deck(e.intents)}
    ${e.phase2 ? `${sectionH('Fureur, sous la moitié de ses PV', core)}${deck(e.phase2.intents)}` : ''}
    <div class="sheet-actions"><button class="btn btn-ghost btn-block" type="button" data-act="close">Fermer</button></div>`,
    'cf-foe ck-sheet'
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

export const actions = {
  'camp-cry-rule': (el, core) => openCry(core, el.dataset.r),
  'camp-hero': (el, core) => openHero(core, Number(el.dataset.i)),
  'camp-foe': (_el, core) => openFoe(core),
  'camp-potion-pick': (_el, core) => openPotion(core),
  'camp-potion': (el, core) => {
    core.closeModal();
    core.act(C.usePotion, Number(el.dataset.i));
  },
  'camp-al': (el, core) => {
    const i = Number(el.dataset.i);
    alloc.shields[i] = Math.max(0, (alloc.shields[i] ?? 0) + Number(el.dataset.d));
    drawBank(core, true);
  },
  'camp-al-revive': (el, core) => {
    const i = Number(el.dataset.i);
    alloc.revive = alloc.revive === i ? null : i;
    drawBank(core, true);
  },
  'camp-bank-go': (_el, core) => {
    core.closeModal();
    core.act(C.campBank, allocOf());
  },
  'camp-cry': (el, core) => {
    core.closeModal();
    core.act(C.cry, el.dataset.rule, Number(el.dataset.i));
  },
  'camp-cry-by': (el) => {
    cryBy = Number(el.dataset.i);
    document.querySelectorAll('#sheet .cry-who .chip').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
  },
  'camp-cry-face': (el, core) => {
    core.closeModal();
    core.act(C.cry, 'fion', cryBy ?? core.getGame().current, Number(el.dataset.v));
  },
};
