// Campagne, la séquence animée du combat (temps forts joués l'un après l'autre) et les gains de cœurs et de
// boucliers. Code déplacé tel quel depuis js/ui/campaign.js (v85, lignes 788-1580) : beatsOf, pump, BEATS, paint
// et leurs aides ne sont pas réécrits. Exporte afterFight (après chaque rendu du combat) et pulseGains (écrans
// hors combat). Lot C : aucun changement dans beatsOf, pump, BEATS, paint ; l'annonce du tour (turnCue) se joue
// après la séquence, depuis afterFight et enqueue.
import * as C from '../../campaign/engine.js';
import * as D from '../../campaign/data.js';
import { morph } from '../morph.js';
import { reduced } from './motion.js';
import { fightTop } from './fight.js';

/* ------------------------------------------------------------------ */
/* Animations du combat : une séquence lisible, coup après coup         */
/* ------------------------------------------------------------------ */
//
// Le moteur note chaque évènement du combat dans fight.fx (dégâts, coups, boucliers…). Après chaque rendu,
// afterFight rejoue les nouveaux en temps (« temps forts » joués l'un après l'autre, chacun attendu) :
//   1. le coup des joueurs : la carte du héros s'élance vers l'ennemi, entaille, recul, gros chiffre, PV qui fondent ;
//   2. le tour de l'ennemi (fin de manche) : « Tour de l'ennemi », l'intention s'exécute, l'ennemi fond sur ses
//      cibles, une à une : boucliers qui sautent d'abord, puis cœurs qui se brisent, « À terre » ;
//   3. la nouvelle intention arrive (glisse en place, brève surbrillance).
// La cause précède l'effet : l'écran garde l'état d'AVANT (cœurs, boucliers, PV, intention : la « vue ») et le
// fait descendre pas à pas. La vue est réappliquée après chaque rendu (morph remet l'état final), sur des nœuds
// recherchés à chaque fois. Un nouveau coup pendant la séquence : ce qui reste se joue en accéléré.
// Mouvement : transform et opacity seulement (Web Animations), rien de plein écran. Mouvement réduit : l'état
// final tout de suite, les annonces seules.

const animate = (el, k, o) => (el && !reduced() ? el.animate(k, o) : null);
// un combat perdu puis repris au même lieu compte pour un nouveau combat (retraites)
const fightKey = (g) => `${g.campaign.id}|${g.campaign.fight.enemy}|${g.campaign.path.length}|${g.campaign.stats?.retreats ?? 0}`;
const $hero = (i) => document.querySelector(`#app .fh[data-hero="${i}"]`);
const $art = () => document.querySelector('#app .foe-art');
const $bar = () => document.querySelector('#app .foe-bar');
const $intent = () => document.querySelector('#app .intent');
const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const IMPACT = 'cubic-bezier(.3,1.45,.5,1)'; // impact : petit dépassement, sans rebond
const OUT = 'cubic-bezier(.16,1,.3,1)';

/** Vecteur de longueur `d` qui va du centre de `a` vers celui de `b`. */
function towards(a, b, d) {
  if (!a || !b) return { x: 0, y: -d };
  const p = center(a.getBoundingClientRect());
  const q = center(b.getBoundingClientRect());
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return { x: Math.round(((q.x - p.x) / len) * d), y: Math.round(((q.y - p.y) / len) * d) };
}

/** Élément d'effet posé sur <body> (position fixe sur `rect`), retiré à la fin de son animation. */
function fxEl(cls, rect, html, frames, opts) {
  if (!rect || reduced()) return null;
  const el = document.createElement('span');
  el.className = `camp-fx ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  el.style.cssText = `left:${rect.left}px;top:${rect.top}px${rect.width != null ? `;width:${rect.width}px;height:${rect.height}px` : ''}`;
  document.body.appendChild(el);
  if (!frames) return el;
  const a = el.animate(frames, { fill: 'forwards', ...opts });
  const done = () => el.remove();
  a.finished.then(done, done);
  setTimeout(done, (opts.duration ?? 0) + (opts.delay ?? 0) + 400); // page cachée : l'horloge des animations peut s'arrêter
  return el;
}

/** Texte qui s'élève d'un élément (dégâts, soins, « esquive ! »…). */
function floatText(anchor, text, cls, { dy = 0, ms = 950 } = {}) {
  if (!anchor || reduced()) return;
  const r = anchor.getBoundingClientRect();
  const el = fxEl(`camp-float ${cls}`, { left: r.left + r.width / 2, top: r.top + r.height / 2 + dy }, '');
  if (!el) return;
  el.textContent = text;
  const a = el.animate(
    [
      { transform: 'translate(-50%, -30%) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%, -100%) scale(1.08)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%, -110%) scale(1)', opacity: 1, offset: 0.55 },
      { transform: 'translate(-50%, -190%)', opacity: 0 },
    ],
    { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
  );
  const done = () => el.remove();
  a.finished.then(done, done);
  setTimeout(done, ms + 400);
}

const STAR = '<svg viewBox="0 0 100 100"><path d="M50 4 59 34 90 20 70 46 96 58 64 62 70 96 50 72 30 96 36 62 4 58 30 46 10 20 41 34Z"/></svg>';
const SLASH = '<svg viewBox="0 0 100 100"><path d="M6 92Q48 50 96 6Q60 54 16 96Z"/></svg>';

/** Étoile d'impact sur un élément (ennemi frappé, héros touché). */
function burst(el, T, scale = 0.8) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const s = Math.min(r.width, r.height) * scale;
  const rect = { left: r.left + r.width / 2 - s / 2, top: r.top + r.height / 2 - s / 2, width: s, height: s };
  fxEl('camp-burst', rect, STAR, [
    { transform: 'scale(.3) rotate(-20deg)', opacity: 1 },
    { transform: 'scale(1.05) rotate(0deg)', opacity: 0.95, offset: 0.4 },
    { transform: 'scale(1.25) rotate(8deg)', opacity: 0 },
  ], { duration: T(300), easing: 'ease-out' });
}

/** Entaille en travers de l'ennemi (deux pour un gros coup). */
function slash(art, T, big) {
  if (!art) return;
  const r = art.getBoundingClientRect();
  const kf = [
    { transform: 'scale(.15)', opacity: 0 },
    { transform: 'scale(1)', opacity: 1, offset: 0.35 },
    { transform: 'scale(1.04)', opacity: 0 },
  ];
  fxEl('camp-slash', r, SLASH, kf, { duration: T(320), easing: 'cubic-bezier(.2,.9,.3,1)' });
  if (big) fxEl('camp-slash is-cross', r, SLASH, kf, { duration: T(320), delay: T(90), easing: 'cubic-bezier(.2,.9,.3,1)' });
}

/** Un cœur ou un bouclier qui saute de la carte d'un héros (la vraie icône, elle, se vide aussitôt). */
function shard(icon, T, kind) {
  if (!icon) return;
  const r = icon.getBoundingClientRect();
  const tilt = kind === 'sh' ? -24 : 22;
  fxEl(`camp-shard is-${kind}`, r, icon.innerHTML, [
    { transform: 'none', opacity: 1 },
    { transform: `translateY(-6px) scale(1.55) rotate(${tilt / 2}deg)`, opacity: 1, offset: 0.35 },
    { transform: `translateY(-16px) scale(1.2) rotate(${tilt}deg)`, opacity: 0 },
  ], { duration: T(380), easing: 'cubic-bezier(.2,.8,.3,1)' });
}

/** Cœurs et boucliers gagnés (pulseGains, fin de séquence) : ils apparaissent un à un. */
function grow(els, from) {
  els.slice(from).forEach((el, n) =>
    el.animate([{ scale: 0.2, opacity: 0 }, { scale: 1.35, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 420, delay: 120 + n * 90, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
}

/** Cœurs et boucliers gagnés depuis le dernier rendu (talent, relique, soin, parade) : ils apparaissent un à un. */
const vit = new Map();
function pulseGains(g, quiet = false) {
  const c = g?.campaign;
  if (!c) return;
  c.heroes.forEach((h, i) => {
    const k = `${c.id}|${i}`;
    const was = vit.get(k);
    vit.set(k, { hearts: h.down ? 0 : h.hearts, shields: h.shields, cls: h.cls });
    if (quiet || !was || was.cls !== h.cls || reduced()) return;
    const box = document.querySelector(`#app .fh[data-hero="${i}"], #app .hero-line[data-key="hl${i}"]`)?.querySelector('.hearts');
    if (!box) return;
    if (h.hearts > was.hearts && !h.down) grow([...box.querySelectorAll('.ht.on')], was.hearts);
    if (h.shields > was.shields) grow([...box.querySelectorAll('.sh')], was.shields);
  });
}

/* ---------- État affiché ---------- */

/** Ce que l'écran de combat montre d'un état : PV, garde, intention, héros. */
function snapOf(g) {
  const f = g.campaign.fight;
  return {
    key: fightKey(g),
    seq: f.seq ?? 0,
    fight: { hp: f.hp, guard: f.guard, intent: f.intent, enrage: f.enrage, stance: f.stance },
    heroes: g.campaign.heroes.map((h) => ({ hearts: h.hearts, shields: h.shields, down: h.down })),
  };
}
const viewOf = (snap) => ({ fight: { ...snap.fight }, heroes: snap.heroes.map((h) => ({ ...h })), acting: false });

let last = null; // dernier état rendu (fin de tout ce qui a été reçu)
let run = null; // séquence en cours : { key, core, view, queue: [lots], held: [animations] }
let ownToast = 0; // fin du dernier toast de la séquence

/** Met l'écran à l'image de la vue (état intermédiaire) : barre de vie, intention, cartes des héros. */
function paint() {
  const r = run;
  const core = r?.core;
  const g = core?.getGame();
  const f = g?.campaign?.fight;
  if (!r?.view || !f || fightKey(g) !== r.key) return;
  const c = g.campaign;
  const v = r.view;
  const gv = { ...g, campaign: { ...c, fight: { ...f, ...v.fight }, heroes: c.heroes.map((h, i) => ({ ...h, ...v.heroes[i] })) } };
  const t = document.createElement('template');
  t.innerHTML = fightTop(gv, core);
  const main = document.querySelector('#app .foe-main');
  const tMain = t.content.querySelector('.foe-main');
  if (main && tMain) morph(main, tMain);
  g.players.forEach((_, i) => {
    const a = $hero(i);
    const b = t.content.querySelector(`.fh[data-hero="${i}"]`);
    if (a && b) morph(a, b);
  });
  const it = $intent();
  if (it && v.acting) {
    it.classList.add('is-acting');
    const when = it.querySelector('.int-when');
    if (when) when.textContent = 'maintenant';
  }
}

/** Fin de la séquence : écran rendu à l'état final. Abandon (clean) : effets en cours retirés aussi ; sinon les
 *  derniers (chiffres qui s'élèvent, liseré de l'intention) finissent seuls. */
function stop({ clean = true } = {}) {
  const r = run;
  run = null;
  if (!r) return;
  r.held.forEach((a) => a.cancel());
  r.cue?.remove();
  if (clean) document.querySelectorAll('.camp-fx').forEach((el) => el.remove());
  const g = r.core.getGame();
  if (!g?.campaign?.fight || fightKey(g) !== r.key) return;
  // le rendu final, tel que l'écran le ferait
  const t = document.createElement('template');
  t.innerHTML = fightTop(g, r.core);
  const main = document.querySelector('#app .foe-main');
  const tMain = t.content.querySelector('.foe-main');
  if (main && tMain) morph(main, tMain);
  g.players.forEach((_, i) => {
    const a = $hero(i);
    const b = t.content.querySelector(`.fh[data-hero="${i}"]`);
    if (a && b) morph(a, b);
  });
}

/* ---------- Annonces ---------- */

const foeName = (g) => D.ENEMIES[g.campaign.fight?.enemy]?.name ?? 'L’ennemi';
const foe = (g) => D.ENEMIES[g.campaign.fight?.enemy] ?? { name: 'L’ennemi' };
const pname = (g, i) => g.players[i]?.name ?? '';

/** Ce qu'un coup de l'ennemi a fait à un héros, en quelques mots. */
function unitLine(g, u) {
  const who = pname(g, u.to);
  if (u.dodge) return `${who} esquive`;
  if (u.saved && !u.hurt) return `${u.saved.why} : ${who} est épargné`;
  const h = u.hurt;
  if (!h) return who;
  const parts = [];
  if (h.blocked) parts.push(`${h.blocked} bouclier${h.blocked > 1 ? 's' : ''} brisé${h.blocked > 1 ? 's' : ''}`);
  if (h.n) parts.push(`−${h.n} cœur${h.n > 1 ? 's' : ''}`);
  return `${who} : ${parts.join(', ') || 'rien'}`;
}

/** Lignes importantes d'un temps fort : [texte, options] ou null. */
function lineOf(g, b) {
  switch (b.t) {
    case 'counter':
      return [`${foeName(g)} ${D.verb(foe(g), 'contre-attaque')}`, { tone: 'bad', sub: unitLine(g, b.units[0]), ms: 1900 }];
    case 'missed':
      return ['L’ennemi l’a crié avant vous !', { tone: 'bad', sub: `${b.e.rule === 'tdb' ? 'Trou de bite' : 'Fion'} oublié${b.units[0] ? ` · ${unitLine(g, b.units[0])}` : ''}`, ms: 2400 }];
    case 'cry':
      return [b.e.rule === 'tdb' ? 'Trou de bite !' : 'Fion !', { tone: 'accent', sub: `${pname(g, b.e.by)} l’a crié${b.e.helper ? ' : +1 bouclier' : ''}. ${b.e.rule === 'tdb' ? 'Le lanceur rejoue.' : 'Brelan, main chaude !'}`, ms: 2400 }];
    case 'phase':
      return ['Fureur !', { tone: 'bad', sub: b.e.line, ms: 3000 }];
    case 'break':
      return ['Boucliers brisés !', { tone: 'bad', ms: 1800 }];
    case 'enrage':
      return [`${foeName(g)} ${D.verb(foe(g), 'enrage')}`, { tone: 'bad', sub: `${D.enemyPl(foe(g)) ? 'Leurs' : 'Ses'} coups font ${b.e.n} cœur${b.e.n > 1 ? 's' : ''} de plus`, ms: 2000 }];
    case 'gold':
      return b.e.k === 'foiled' ? [`${b.e.name} déjoué`, { tone: 'good', sub: 'quelqu’un a frappé de 500 points ou plus', ms: 1800 }] : [`${-b.e.n} pièces volées`, { tone: 'bad', ms: 1800 }];
    default:
      return null;
  }
}
const downLine = (g, i) => [`${pname(g, i)} est à terre`, { tone: 'bad', sub: g.campaign.solo ? 'Encore un coup et le combat est perdu.' : 'Pour le relever : Frapper, puis Relever.', ms: 2200 }];

/* ---------- Temps forts ---------- */

/**
 * Évènements -> temps forts, dans l'ordre du moteur. Le tour de l'ennemi commence au premier évènement de fin de
 * manche (poison, coup de l'intention, soin, bris, rage, vol) et s'encadre d'un signal ; la nouvelle intention clôt.
 */
function beatsOf(evs, g) {
  const out = [];
  const ended = evs.some((e) => e.k === 'intent');
  let enemy = false;
  let cue = false;
  let cueDone = false;
  const startEnemy = () => {
    if (!cue) out.push({ t: 'cue' });
    cue = true;
    enemy = true;
  };
  const endEnemy = () => {
    if (cue && !cueDone) out.push({ t: 'cueEnd' });
    cueDone = cue;
  };
  for (let k = 0; k < evs.length; ) {
    const e = evs[k];
    if (['hurt', 'dodge', 'saved', 'down'].includes(e.k)) {
      // un coup reçu : esquive, sursaut, boucliers et cœurs, riposte, à terre
      const u = { to: e.to };
      let j = k;
      if (evs[j].k === 'saved' && evs[j].why === 'Dernier souffle') u.saved = evs[j++];
      if (evs[j]?.k === 'dodge' && evs[j].to === u.to) u.dodge = evs[j++];
      else if (evs[j]?.k === 'saved' && evs[j].to === u.to && !u.saved) u.saved = evs[j++];
      else if (evs[j]?.k === 'hurt' && evs[j].to === u.to) {
        u.hurt = evs[j++];
        if (evs[j]?.k === 'dmg' && evs[j].why === 'riposte') {
          u.riposte = evs[j++];
          if (evs[j]?.k === 'phase') u.phase = evs[j++];
        }
      }
      if (evs[j]?.k === 'down' && evs[j].to === u.to) {
        u.down = true;
        j++;
      }
      if (j === k) j++; // garde-fou
      const prev = out.at(-1);
      let from = u.hurt?.from;
      if (!from) {
        if (u.saved && u.saved.why !== 'Dernier souffle') from = 'counter'; // Prière, Fer à cheval
        else if (enemy) from = 'intent';
        else if (prev?.t === 'missed' && !prev.units.length) from = 'missed';
        else if (k === 0 && g.last?.type === 'farkle') from = 'counter';
        else from = 'intent';
      }
      if (from === 'intent') {
        startEnemy();
        if (out.at(-1)?.t !== 'assault') out.push({ t: 'assault', units: [] });
        out.at(-1).units.push(u);
      } else if (from === 'missed' && prev?.t === 'missed') prev.units.push(u);
      else out.push({ t: 'counter', units: [u] });
      k = j;
      continue;
    }
    switch (e.k) {
      case 'shield': {
        const prev = out.at(-1);
        if (prev?.t === 'parade' && prev.by === e.by) prev.items.push(e);
        else out.push({ t: 'parade', by: e.by, items: [e] });
        break;
      }
      case 'revive':
      case 'cry':
      case 'phase':
      case 'potion':
        out.push({ t: e.k, e });
        break;
      case 'missed':
        out.push({ t: 'missed', e, units: [] });
        break;
      case 'dmg':
        if (e.why === 'poison') startEnemy();
        out.push({ t: 'strike', e });
        break;
      case 'heal':
      case 'break':
      case 'enrage':
      case 'gold':
      case 'foiled':
        startEnemy();
        out.push({ t: e.k === 'foiled' ? 'gold' : e.k, e });
        break;
      case 'guard':
      case 'intent': {
        if (ended && !cue) startEnemy(); // charge, armure… : l'intention se joue sans coup
        endEnemy();
        const prev = out.at(-1);
        const b = prev?.t === 'reveal' ? prev : (out.push({ t: 'reveal' }), out.at(-1));
        if (e.k === 'guard') b.guard = e;
        break;
      }
      default:
        break;
    }
    k++;
  }
  endEnemy();
  return out;
}

const ABORT = Symbol('abort');

/** Contexte d'un lot : durées (accélérées si un autre coup attend), attente, vue, annonces. Une attente qui finit
 *  sur une séquence abandonnée (annuler, autre combat, autre écran) lève ABORT : rien ne se joue après. */
function ctxOf(r, lot) {
  const T = (ms) => Math.round(ms * (lot.fast ? 0.3 : 1));
  return {
    r,
    core: r.core,
    lot,
    T,
    get view() {
      return r.view;
    },
    wait: (ms) =>
      new Promise((res) => setTimeout(res, T(ms))).then(() => {
        if (run !== r) throw ABORT;
        if (document.body.dataset.screen !== 'game') {
          stop();
          throw ABORT;
        }
      }),
    live: () => run === r && document.body.dataset.screen === 'game',
    say(line) {
      if (!line) return;
      const [text, opts] = line;
      // une ligne à la fois : la suivante de la séquence remplace la précédente si elle est encore affichée
      r.core.toast(text, { ...opts, now: Date.now() < ownToast });
      ownToast = Date.now() + (opts.ms ?? 1400);
    },
  };
}

/** Le héros `by` s'élance vers l'ennemi (frappe, parade). */
function lunge(card, target, T, d = 10) {
  const v = towards(card, target, d);
  animate(card, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) scale(1.04)`, offset: 0.4 }, { transform: 'none' }], { duration: T(360), easing: 'cubic-bezier(.3,0,.25,1)' });
}

/** L'ennemi est touché : entaille, étoile, recul, chiffre ; la barre fond (transition CSS). */
async function hitFoe(x, e, by) {
  const art = $art();
  const card = by != null ? $hero(by) : null;
  if (e.why === 'poison') {
    floatText(art, `−${x.core.fmt(e.n)}`, 'poison');
    animate(art, [{ transform: 'none' }, { transform: 'translateY(2px) scale(.97)' }, { transform: 'none' }], { duration: x.T(300), easing: 'ease-out' });
    x.view.fight.hp = Math.max(0, x.view.fight.hp - e.n);
    paint();
    return x.wait(420);
  }
  if (card && art) {
    lunge(card, art, x.T);
    await x.wait(150);
  }
  if (!x.live()) return;
  if (e.n > 0) {
    const big = e.n >= 800;
    slash(art, x.T, big);
    burst(art, x.T, big ? 1 : 0.8);
    const v = towards(card ?? $bar(), art, big ? 10 : 7);
    animate(art, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) rotate(${v.x >= 0 ? 4 : -4}deg) scale(.96)`, offset: 0.25 }, { transform: 'none' }], { duration: x.T(big ? 420 : 340), easing: IMPACT });
    floatText(art, `−${x.core.fmt(e.n)}`, big ? 'big' : 'dmg', { ms: big ? 1200 : 950 });
    if (e.absorbed) floatText($bar(), `garde −${x.core.fmt(e.absorbed)}`, 'muted', { dy: 14 });
  } else {
    // coup sans effet (sous le seuil) ou tout pris par les sbires : l'arme ricoche
    animate(art, [{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: x.T(260), easing: 'ease-out' });
    floatText(art, e.absorbed ? 'les sbires encaissent' : 'aucun effet', 'muted');
  }
  x.view.fight.hp = Math.max(0, x.view.fight.hp - (e.n || 0));
  x.view.fight.guard = Math.max(0, x.view.fight.guard - (e.absorbed || 0));
  paint();
  await x.wait(e.n > 0 ? 560 : 420);
}

/** Un coup de l'ennemi sur un héros : boucliers qui sautent, puis cœurs, un à un ; riposte ; à terre. */
async function hitHero(x, u, k = 1) {
  const g = x.core.getGame();
  const card = $hero(u.to);
  const hv = x.view.heroes[u.to];
  if (!card || !hv) return;
  const v = towards($art(), card, 7);
  if (u.dodge) {
    animate(card, [{ transform: 'none' }, { transform: `translateX(${v.x >= 0 ? 12 : -12}px)`, offset: 0.35 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    floatText(card, 'esquive !', 'shield');
    return x.wait(420 * k);
  }
  if (u.saved && !u.hurt) {
    animate(card, [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: x.T(360), easing: OUT });
    floatText(card, u.saved.why, 'gold');
    return x.wait(420 * k);
  }
  const h = u.hurt;
  if (!h) return;
  animate(card, [{ transform: 'none' }, { transform: `translate(${v.x}px, ${v.y}px) rotate(${v.x >= 0 ? 2 : -2}deg)`, offset: 0.3 }, { transform: 'none' }], { duration: x.T(340), easing: IMPACT });
  burst(card, x.T, 0.55);
  if (h.n > 0) x.core.vibrate?.([30, 40, 80]);
  floatText(card, h.n ? `−${h.n} ♥` : `paré ×${h.blocked}`, h.n ? 'hurt' : 'shield');
  if (h.n && h.blocked) floatText(card, `paré ×${h.blocked}`, 'shield', { dy: 18 });
  await x.wait(110 * k);
  for (let s = 0; s < h.blocked && hv.shields > 0; s++) {
    if (!x.live()) return;
    shard($hero(u.to)?.querySelector(`.sh[data-k="${hv.shields - 1}"]`), x.T, 'sh');
    hv.shields--;
    paint();
    await x.wait(130 * k);
  }
  if (u.saved) floatText($hero(u.to), u.saved.why, 'gold', { dy: -22 });
  for (let s = 0; s < h.n && hv.hearts > 0; s++) {
    if (!x.live()) return;
    const idx = hv.hearts - 1;
    shard($hero(u.to)?.querySelector(`.ht[data-k="${idx}"]`), x.T, 'ht');
    hv.hearts--;
    paint();
    animate($hero(u.to)?.querySelector(`.ht[data-k="${idx}"]`), [{ transform: 'scale(.4)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: x.T(200), easing: OUT });
    await x.wait(170 * k);
  }
  if (u.riposte) {
    await hitFoe(x, { ...u.riposte }, u.to);
    if (u.phase) await BEATS.phase(x, { e: u.phase });
  }
  if (u.down && x.live()) {
    Object.assign(hv, { down: true, hearts: 0, shields: 0 });
    paint();
    const c2 = $hero(u.to);
    animate(c2, [{ transform: 'none' }, { transform: 'translateY(4px) rotate(-3deg)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(420), easing: OUT });
    animate(c2?.querySelector('.fh-down'), [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: x.T(260), easing: IMPACT });
    x.say(downLine(g, u.to));
    await x.wait(360 * k);
  }
  await x.wait(150 * k);
}

/** L'ennemi fond sur ses cibles (penché vers elles le temps des coups). */
function foeLunge(x, cards) {
  const art = $art();
  if (!art || !cards.length || reduced()) return () => {};
  const p = center(art.getBoundingClientRect());
  const q = cards.map((c) => center(c.getBoundingClientRect())).reduce((a, b) => ({ x: a.x + b.x / cards.length, y: a.y + b.y / cards.length }), { x: 0, y: 0 });
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const to = `translate(${Math.round(((q.x - p.x) / len) * 12)}px, ${Math.round(((q.y - p.y) / len) * 12)}px) scale(1.08)`;
  const a = art.animate([{ transform: 'none' }, { transform: to }], { duration: x.T(170), easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  x.r.held.push(a);
  return () => {
    const el = $art();
    animate(el, [{ transform: to }, { transform: 'none' }], { duration: x.T(260), easing: OUT });
    a.cancel();
    x.r.held = x.r.held.filter((h) => h !== a);
  };
}

const BEATS = {
  async strike(x, { e }) {
    return hitFoe(x, e, e.by);
  },
  async parade(x, { by, items }) {
    const from = $hero(by);
    for (const it of items) {
      const card = $hero(it.to);
      if (from && card && from !== card) lunge(from, card, x.T, 6);
      const hv = x.view.heroes[it.to];
      if (hv) {
        const s0 = hv.shields;
        const h0 = hv.hearts;
        hv.shields += it.n;
        hv.hearts += it.heal || 0;
        paint();
        const box = $hero(it.to)?.querySelector('.hearts');
        if (box && !reduced()) {
          grow([...box.querySelectorAll('.sh')], s0);
          if (it.heal) grow([...box.querySelectorAll('.ht.on')], h0);
        }
      }
      floatText(card, `+${it.n} ⛨${it.heal ? ` +${it.heal} ♥` : ''}`, 'shield');
      await x.wait(320);
    }
  },
  async revive(x, { e }) {
    const g = x.core.getGame();
    const hv = x.view.heroes[e.to];
    const t = g.campaign.heroes[e.to];
    const by = g.campaign.heroes[e.by];
    if (hv && t) Object.assign(hv, { down: false, shields: 0, hearts: Math.min(C.maxHearts(g.campaign, t), by?.talents.includes('miracle') ? 3 : D.REVIVE_HEARTS) });
    paint();
    const card = $hero(e.to);
    animate(card, [{ transform: 'scale(.92)' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    floatText(card, 'debout !', 'gold');
    await x.wait(420);
  },
  async potion(x, { e }) {
    const hv = x.view.heroes[e.to];
    const h0 = hv?.hearts ?? 0;
    if (hv) hv.hearts += e.n;
    paint();
    const box = $hero(e.to)?.querySelector('.hearts');
    if (box && !reduced()) grow([...box.querySelectorAll('.ht.on')], h0);
    floatText($hero(e.to), `+${e.n} ♥`, 'heal');
    await x.wait(360);
  },
  async cry(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const card = $hero(b.e.by);
    animate(card, [{ transform: 'none' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(320), easing: IMPACT });
    if (b.e.helper) {
      const hv = x.view.heroes[b.e.by];
      if (hv) {
        hv.shields++;
        paint();
        grow([...($hero(b.e.by)?.querySelectorAll('.hearts .sh') ?? [])], hv.shields - 1);
      }
      floatText(card, '+1 ⛨', 'shield');
    }
    await x.wait(260);
  },
  async phase(x, b) {
    const art = $art();
    x.say(lineOf(x.core.getGame(), { t: 'phase', e: b.e }));
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.16) rotate(-3deg)', offset: 0.35 }, { transform: 'scale(1.1) rotate(3deg)', offset: 0.6 }, { transform: 'none' }], { duration: x.T(620), easing: 'ease-in-out' });
    burst(art, x.T, 1.1);
    await x.wait(640);
  },
  async counter(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const cards = b.units.map((u) => $hero(u.to)).filter(Boolean);
    const back = foeLunge(x, cards);
    await x.wait(170);
    for (const u of b.units) await hitHero(x, u);
    back();
    await x.wait(120);
  },
  async missed(x, b) {
    return BEATS.counter(x, b);
  },
  async cue(x) {
    const art = $art();
    x.view.acting = true;
    paint();
    if (art) {
      const r = art.getBoundingClientRect();
      x.r.cue?.remove();
      const el = fxEl('camp-cue', { left: r.left + r.width / 2, top: r.bottom - 6 }, '<b>Tour de l’ennemi</b>');
      el?.animate([{ transform: 'translate(-50%, -20%) scale(.85)', opacity: 0 }, { transform: 'translate(-50%, -50%)', opacity: 1 }], { duration: x.T(200), easing: OUT, fill: 'forwards' });
      x.r.cue = el;
      animate(art, [{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.06)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(380), easing: OUT });
    }
    animate($intent(), [{ transform: 'none' }, { transform: 'scale(1.035)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(320), easing: OUT });
    await x.wait(400);
  },
  async cueEnd(x) {
    const el = x.r.cue;
    x.r.cue = null;
    x.view.acting = false;
    paint();
    $intent()?.classList.remove('is-acting');
    if (el) {
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: x.T(160), easing: 'ease-in', fill: 'forwards' });
      const done = () => el.remove();
      a.finished.then(done, done);
      setTimeout(done, 600);
    }
    await x.wait(140);
  },
  async assault(x, b) {
    const cards = b.units.map((u) => $hero(u.to)).filter(Boolean);
    const back = foeLunge(x, cards);
    await x.wait(160);
    const k = b.units.length > 2 ? 0.7 : 1; // toute la compagnie : coups plus serrés
    for (const u of b.units) {
      if (!x.live()) break;
      await hitHero(x, u, k);
    }
    back();
    await x.wait(140);
  },
  async heal(x, { e }) {
    const art = $art();
    floatText(art, `+${x.core.fmt(e.n)}`, 'heal');
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'none' }], { duration: x.T(360), easing: OUT });
    x.view.fight.hp += e.n;
    paint();
    await x.wait(420);
  },
  async break(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const art = $art();
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(360), easing: IMPACT });
    let n = 0;
    x.view.heroes.forEach((hv, i) => {
      const card = $hero(i);
      card?.querySelectorAll('.hearts .sh').forEach((sh) => {
        setTimeout(() => shard(sh, x.T, 'sh'), x.T(40 * n++));
      });
      hv.shields = 0;
    });
    await x.wait(60 + 40 * n);
    paint();
    await x.wait(380);
  },
  async enrage(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    const art = $art();
    animate(art, [{ transform: 'none' }, { transform: 'scale(1.14) rotate(-2deg)', offset: 0.4 }, { transform: 'none' }], { duration: x.T(440), easing: IMPACT });
    burst(art, x.T, 1);
    x.view.fight.enrage = b.e.n;
    paint();
    await x.wait(480);
  },
  async gold(x, b) {
    x.say(lineOf(x.core.getGame(), b));
    if (b.e.k === 'gold') floatText($art(), `−${-b.e.n} or`, 'gold');
    await x.wait(420);
  },
  async reveal(x, b) {
    const post = x.lot.post.fight;
    if (b.guard) {
      x.view.fight.guard = b.guard.n;
      floatText($bar(), `garde ${x.core.fmt(b.guard.n)}`, 'muted', { dy: 14 });
    }
    x.view.fight.intent = post.intent;
    x.view.fight.stance = post.stance;
    x.view.fight.enrage = post.enrage;
    x.view.acting = false;
    paint();
    const it = $intent();
    animate(it, [{ transform: 'translateY(-10px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: x.T(320), easing: OUT });
    animate(it?.querySelector('.int-ico'), [{ transform: 'scale(1.7) rotate(-12deg)' }, { transform: 'none' }], { duration: x.T(380), delay: x.T(80), easing: IMPACT, fill: 'backwards' });
    if (it) {
      const r = it.getBoundingClientRect();
      fxEl('camp-int-flash', r, '', [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: x.T(900), delay: x.T(120), easing: 'ease-out' });
    }
    await x.wait(380);
  },
};

/** Joue les lots reçus, l'un après l'autre. */
async function pump(r) {
  try {
    while (run === r && r.queue.length) {
      const lot = r.queue[0];
      const x = ctxOf(r, lot);
      r.view = viewOf(lot.pre);
      paint();
      for (const b of lot.beats) {
        if (run !== r) return;
        if (!x.live()) return stop();
        await BEATS[b.t]?.(x, b);
      }
      if (run !== r) return;
      // fin du lot : l'état d'après, et ce qui a été gagné sans évènement (bouclier de mana, refrain…) apparaît
      const before = r.view;
      r.view = viewOf(lot.post);
      r.cue?.remove();
      r.cue = null;
      paint();
      $intent()?.classList.remove('is-acting');
      r.view.heroes.forEach((h, i) => {
        const box = $hero(i)?.querySelector('.hearts');
        const b0 = before.heroes[i];
        if (!box || reduced() || h.down) return;
        if (h.hearts > b0.hearts && !b0.down) grow([...box.querySelectorAll('.ht.on')], b0.hearts);
        if (h.shields > b0.shields) grow([...box.querySelectorAll('.sh')], b0.shields);
      });
      r.queue.shift();
    }
  } catch (err) {
    if (err === ABORT) return;
    console.warn('[combat]', err);
  }
  if (run === r) stop({ clean: false });
}

/** Nouveaux évènements : un lot de plus. Ceux qui attendent (et celui qui joue) passent en accéléré. */
function enqueue(core, g, pre, events) {
  const lot = { pre, post: snapOf(g), beats: beatsOf(events, g), fast: false };
  if (run && run.key === lot.post.key) {
    run.queue.forEach((l) => (l.fast = true));
    run.queue.push(lot);
    paint(); // le rendu vient de remettre l'état final : la vue en cours revient
    return;
  }
  stop();
  run = { key: lot.post.key, core, view: viewOf(pre), queue: [lot], held: [], cue: null };
  paint(); // avant toute image : l'état d'avant le coup
  pumping = pump(run);
}

/* ---------- Annonce du tour ---------- */

let pumping = null; // fin de la séquence en cours (pump)
let turnSeen = null; // dernier tour vu : combat, manche, joueur

/** Changement de tour à un appareil partagé (plusieurs joueurs, personne assis ailleurs) : « À Tom », une fois la
 *  séquence jouée (la cause avant l'effet). `quiet` : entrée en combat ou annulation, le tour est noté sans annonce. */
function turnCue(g, core, quiet) {
  const k = `${fightKey(g)}|${g.round}|${g.current}`;
  if (k === turnSeen) return;
  turnSeen = k;
  const shared = core.mySeat() == null && !(core.live?.takenByOthers?.().size > 0);
  if (quiet || g.players.length < 2 || !shared) return;
  const i = g.current;
  const say = () => {
    const now = core.getGame();
    if (document.body.dataset.screen !== 'game' || !now?.campaign?.fight || `${fightKey(now)}|${now.round}|${now.current}` !== k) return;
    core.toast(`À ${now.players[i].name}`, { sub: 'Passez-lui l’appareil.', ms: 1800 });
  };
  if (run && pumping) pumping.then(say);
  else say();
}

/** Mouvement réduit : pas de séquence, l'état final tout de suite, les annonces à la file. */
function announceOnly(core, g, events) {
  const say = (line) => line && core.toast(line[0], line[1]);
  for (const b of beatsOf(events, g)) {
    say(lineOf(g, b));
    for (const u of b.units ?? []) if (u.down) say(downLine(g, u.to));
  }
}

/** Après chaque rendu de l'écran de combat : rejoue les nouveaux évènements (coups, dégâts, boucliers…), puis
 *  annonce le tour s'il a changé. */
export function afterFight(g, core) {
  const f = g?.campaign?.fight;
  const quiet = !f || !last || last.key !== fightKey(g) || (f.seq ?? 0) < last.seq;
  playFight(g, core);
  if (f) turnCue(g, core, quiet);
}

function playFight(g, core) {
  const f = g?.campaign?.fight;
  if (!f) {
    stop();
    last = null;
    pulseGains(g);
    return;
  }
  const snap = snapOf(g);
  if (!last || last.key !== snap.key) {
    // entrée en combat : l'ennemi surgit, son intention se pose
    stop();
    last = snap;
    pulseGains(g);
    const art = $art();
    animate(art, [{ transform: 'scale(.4) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    animate($intent(), [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 400, fill: 'backwards' });
    return;
  }
  if (snap.seq < last.seq) {
    // annulé : retour à l'état d'avant, sans rejouer
    stop();
    last = snap;
    pulseGains(g, true);
    return;
  }
  const fresh = f.fx.filter((e) => e.id > last.seq);
  const pre = last;
  last = snap;
  if (!fresh.length) {
    pulseGains(g, !!run);
    if (run) paint();
    return;
  }
  if (reduced()) {
    stop();
    pulseGains(g, true);
    announceOnly(core, g, fresh);
    return;
  }
  pulseGains(g, true);
  enqueue(core, g, pre, fresh);
}

export { pulseGains };
