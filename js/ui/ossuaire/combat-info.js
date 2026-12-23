// L'Ossuaire, écran de combat : lectures et feuilles d'info (aucune règle appliquée ici).
//
// Helpers d'affichage qui recopient la sémantique du moteur (js/ossuaire/core/combat.js) sans la changer :
//   dieStyle(inst)                 matière du dé (3D et repli 2D) : 'bone' | 'marble' | 'obsidian' | 'amber'
//   dieName(run, slot)             nom du type de dé
//   safeEnemy(c)                   déf de l'ennemi, ou null si l'id est inconnu
//   passiveInfo(p, banks, turns)   nom et effet chiffré d'un passif d'ennemi
//   poisonLoss(maxHp, poison, hp)  PV que le poison retirera au prochain tour ennemi
//   rerollInfo(dice)               { count, hot } : dés relancés si l'on valide la sélection
//   intentGlyph(intent)            { icon, big, small } : badge d'intention
//
// Feuilles (HTML pour core.openModal, tout texte passé par core.esc) :
//   foeSheet(core, run, c)         ennemi : son prochain tour, ses états, ses pouvoirs, ce qui pèse sur vous, journal replié
//   tallySheet(core, run, c, steps, { past }) détail du tour : les sources dans l'ordre, une ligne chacune, total courant
//   runeSheet(core, run, c, i)     une rune : effet, quand l'utiliser, bouton « Utiliser » (oss-cb-rune-use)
//   fioleSheet(core, run)          fiole : soin, charges, bouton « Boire » (oss-cb-fiole-use)
//   noteSheet(core, run, c, k)     Garde ou Grâce : la feuille du terme, avec le nombre du moment
//
// Modules des autres rôles (docs/ossuaire/CONTRAT-V2-UX.md, API figées), réunis pour les écrans du combat :
//   EXT.mat   ./mat.js       matHtml, mattoHtml, mountMat
//   EXT.fx    ./fx.js        fxLamp, fxGain, fxJoin, fxStrike, fxFall, fxStop, fxFarkle, fxBanner, fxSkip, FX_PACE
//   EXT.gl    ./glossary.js  kwText, statusChips, TERMS
//   EXT.tuto  ./tuto.js      maybe(core, key)
//   kw(core, text)           texte échappé, mots-clés de règle cliquables (kwText) ; échappé seul sans glossaire
import { AFFIXES, BIOMES, CURSES, DICE, RUNES, RUN_CURSES, getEnemy } from '../../ossuaire/content/index.js';
import { POISON_PCT, currentIntent, intentLabel } from '../../ossuaire/core/combat.js';
import { fioleHeal, fiolesBlocked } from '../../ossuaire/core/run.js';
import { comboLabel } from '../../ossuaire/core/scoring.js';
import { baseMult, basePoints, product } from './combat-story.js';
import { enemyPortrait, rankBanner, runeIcon } from './art.js';
import * as mat from './mat.js';
import * as fx from './fx.js';
import * as gl from './glossary.js';
import * as tuto from './tuto.js';

export const EXT = { mat, fx, gl, tuto };

/** Texte de règle : échappé, mots-clés cliquables (feuille du terme) quand le glossaire est là. */
export const kw = (core, text) => (gl?.kwText ? gl.kwText(String(text ?? '')) : core.esc(text));

/** Un terme du glossaire existe (sinon on ne pose pas de lien vers sa feuille). */
export const hasTerm = (id) => !!gl?.TERMS?.[id];

/* ------------------------------------------------------------------ */
/* Dés                                                                 */
/* ------------------------------------------------------------------ */

/** Matière d'un dé Ossuaire : os pour les communs, marbre peu commun, obsidienne rare, ambre s'il est doré. */
export function dieStyle(inst) {
  const def = inst ? DICE[inst.defId] : null;
  if ((inst?.trait ?? def?.trait) === 'dore') return 'amber';
  if (def?.rarity === 'rare') return 'obsidian';
  if (def?.rarity === 'uncommon') return 'marble';
  return 'bone';
}

export function dieName(run, slot) {
  const inst = run.dice[slot];
  return (inst && DICE[inst.defId]?.name) || 'Dé';
}

export const faceName = (v) => (v === 0 ? 'Joker' : String(v));

/* ------------------------------------------------------------------ */
/* Ennemi                                                              */
/* ------------------------------------------------------------------ */

export function safeEnemy(c) {
  try {
    return getEnemy(c.enemy.defId);
  } catch {
    return null;
  }
}

/** Nom et effet exact d'un passif : les mots du glossaire. */
export const passiveInfo = gl.passiveText;

/** PV retirés par le poison au début du prochain tour ennemi (même calcul que runEnemyTurn). */
export function poisonLoss(maxHp, poison, hp = Infinity) {
  if (poison <= 0) return 0;
  const per = Math.max(1, Math.round(maxHp * POISON_PCT));
  return Math.max(0, Math.min(hp, per * poison));
}

/** Seuil de phase 2 (0..1) tant que la bascule n'a pas eu lieu, sinon null. */
export function phaseMark(def, phase) {
  const at = def?.phase2?.atHpPct;
  if (at === undefined || phase !== 1 || !(at > 0 && at < 1)) return null;
  return at;
}

const INTENT_ICON = { attack: 'sword', multiAttack: 'sword', guard: 'shield', curse: 'skull', heal: 'heal', enrage: 'scar' };

/** Badge d'intention : icône, gros chiffre, petit libellé. */
export function intentGlyph(intent) {
  const icon = INTENT_ICON[intent.kind] ?? 'sword';
  switch (intent.kind) {
    case 'attack': return { icon, big: String(intent.value), small: 'Attaque' };
    case 'multiAttack': return { icon, big: `${intent.hits ?? 1}×${intent.value}`, small: 'Coups' };
    case 'guard': return { icon, big: String(intent.value), small: 'Bouclier' };
    case 'heal': return { icon, big: `+${intent.value}`, small: 'Soin' };
    case 'enrage': return { icon, big: `+${intent.value}`, small: 'Force' };
    case 'curse': return { icon, big: '', small: (intent.curse && CURSES[intent.curse]?.name) || 'Malédiction' };
    default: return { icon, big: '', small: intentLabel(intent) };
  }
}

/* ------------------------------------------------------------------ */
/* Décompte                                                            */
/* ------------------------------------------------------------------ */

/** Dés relancés si l'on valide : ceux de la table ; aucun → dés brûlants (tous sauf les scellés). */
export function rerollInfo(dice) {
  const remaining = dice.filter((d) => d.state === 'table').length;
  if (remaining > 0) return { count: remaining, hot: false };
  return { count: dice.filter((d) => d.state !== 'sealed').length, hot: true };
}

/* ------------------------------------------------------------------ */
/* Feuilles                                                            */
/* ------------------------------------------------------------------ */

function intentNext(def, c, run) {
  const pattern = c.enemy.phase === 2 && def.phase2 ? def.phase2.pattern : def.pattern;
  if (!pattern || pattern.length < 2) return [];
  const out = [];
  for (let k = 1; k <= Math.min(2, pattern.length - 1); k++) {
    const base = { ...pattern[(c.enemy.intentIndex + k) % pattern.length] };
    if (base.kind === 'attack' || base.kind === 'multiAttack') base.value += c.enemy.strength + (run.mods?.enemyAttackBonus ?? 0);
    out.push(gl.intentName(base));
  }
  return out;
}

/** Ce que son prochain tour vous coûtera, avec le poison et votre Garde du moment (HTML, chiffres en gras). */
function intentExplain(run, c) {
  return gl.figures(gl.intentOutlook(run, c));
}

/** Feuille de l'ennemi (ou de la table du Tenancier) : son prochain tour d'abord, ses états, ses pouvoirs, le reste replié. */
export function foeSheet(core, run, c) {
  const e = c.enemy;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const esc = core.esc;
  const fmt = (n) => core.fmt(Math.round(n));
  const n = (x) => `<b class="num">${esc(x)}</b>`;
  // en tête : le grand portrait sur son médaillon de rang, le titre dessous (styles .oss-info-head du kit)
  const rank = def?.tier === 'boss' ? 'boss' : def?.tier === 'elite' ? 'elite' : 'normal';
  const head = (sub) => `<div class="oss-info-head is-portrait is-${rank}">
      <span class="oss-info-art" aria-hidden="true">${enemyPortrait(e.defId, { size: 112, rank, ribbon: rank === 'elite' ? (AFFIXES[e.affix]?.name ?? 'Élite') : false })}</span>
      <div class="oss-info-titles">
        <h2 class="sheet-title oss-info-title">${rankBanner(esc(name), rank)}</h2>
        ${gl.tagHtml(sub, { plain: true })}
      </div>
    </div>`;
  if (c.wager) {
    return `${head('Un seul tour')}
      ${gl.lineHtml('Atteignez la cible en encaissant : vous doublez votre mise. Sinon, elle est perdue.')}
      <dl class="oss-facts">
        <div><dt>Cible</dt><dd>${n(fmt(c.wager.target))} dégâts</dd></div>
        <div><dt>Votre mise</dt><dd>${n(fmt(c.wager.stake))} or</dd></div>
        <div><dt>Si vous gagnez</dt><dd>${n(fmt(c.wager.stake * 2))} or</dd></div>
      </dl>`;
  }
  const intent = currentIntent(c, run);
  const tier = def?.tier === 'boss' ? 'Gardien' : def?.tier === 'elite' ? 'Élite' : 'Ennemi';
  const name1 = (id, label) => `<button class="oss-kw oss-kw-name" type="button" data-act="oss-kw" data-k="${esc(id)}">${esc(label)}</button>`;
  const next = def ? intentNext(def, c, run) : [];
  const state = (id, html) => `<div><dt>${name1(id, gl.TERMS[id].name)}</dt><dd>${html}</dd></div>`;
  const states = [
    e.poison > 0 ? state('poison', `${n(`−${fmt(poisonLoss(e.maxHp, e.poison, e.hp))} PV`)} à son tour`) : '',
    e.shield > 0 ? state('bouclier', `absorbe ${n(fmt(e.shield))}`) : '',
    e.strength > 0 ? state('force', `${n(`+${fmt(e.strength)}`)} par coup`) : '',
  ].join('');
  const pin = (id, label, text, when = '') => `<li>${name1(id, label)}<span class="oss-info-li">${when ? `${esc(when)} : ` : ''}${gl.richText(text, { skip: id })}</span></li>`;
  const powers = [];
  if (e.affix && AFFIXES[e.affix]) powers.push(pin(`affix-${e.affix}`, AFFIXES[e.affix].name, AFFIXES[e.affix].desc));
  if (e.passive && !gl.affixIsPassive(AFFIXES[e.affix], e.passive)) {
    const p = gl.passiveText(e.passive, c.banks ?? 0, e.turnsPlayed ?? 0);
    powers.push(pin(gl.PASSIVE_TERM[e.passive.kind] ?? 'affixe', p.name, p.desc));
  }
  if (def?.phase2) powers.push(pin('phase2', 'Seconde phase', gl.phase2Text(def, e)));
  const on = [];
  // une règle de biome qui maudit et donne autre chose (Cathédrale, Puits) dit les deux : elle remplace la malédiction
  const rule = BIOMES[run.map?.biome]?.rule;
  const whole = rule && (!rule.curse || rule.onCombo || rule.scoring) ? rule : null;
  if (whole) on.push(pin('regle-biome', whole.name, whole.desc, 'Tout le biome'));
  for (const id of c.activeCurses) if (CURSES[id] && id !== whole?.curse) on.push(pin(`curse-${id}`, CURSES[id].name, CURSES[id].desc, gl.isLasting(run, c, id) ? 'Tout le combat' : 'Ce tour'));
  for (const id of c.pendingCurses) if (CURSES[id] && !c.activeCurses.includes(id)) on.push(pin(`curse-${id}`, CURSES[id].name, CURSES[id].desc, 'Au prochain tour'));
  for (const rc of run.runCurses ?? []) {
    const d = RUN_CURSES[rc.defId];
    if (d && rc.combatsLeft > 0) on.push(pin(`runcurse-${rc.defId}`, d.name, gl.runCurseText(d)));
  }
  const log = c.log.slice(-6).reverse();
  return `${head(`${tier}${e.phase === 2 ? ', seconde phase' : ''}, ${fmt(e.hp)} PV sur ${fmt(e.maxHp)}`)}
    <div class="oss-foe-next">
      <p class="oss-foe-next-k">Après votre tour</p>
      <p class="oss-foe-next-n">${esc(gl.intentName(intent))}</p>
      <p class="oss-foe-next-v">${intentExplain(run, c)}</p>
      ${next.length ? `<p class="oss-foe-then">Puis ${esc(next.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', puis '))}.</p>` : ''}
    </div>
    ${states ? `<dl class="oss-facts">${states}</dl>` : ''}
    ${powers.length ? `<h3 class="oss-info-h">Ses pouvoirs</h3><ul class="oss-info-list">${powers.join('')}</ul>` : ''}
    ${on.length ? `<h3 class="oss-info-h">Ce qui pèse sur vous</h3><ul class="oss-info-list">${on.join('')}</ul>` : ''}
    ${log.length ? `<details class="oss-more"><summary>Derniers coups</summary><ol class="oss-cb-log">${log.map((l) => `<li class="t-${esc(l.tone)}">${esc(l.text)}</li>`).join('')}</ol></details>` : ''}`;
}

const KIND_OF = { combo: 'combinaison', relic: 'relique', trait: 'dé', rule: 'règle', curse: 'malédiction', rune: 'rune', passive: 'l’ennemi', fiole: 'fiole' };

/**
 * Détail du tour : les sources dans l'ordre où elles ont compté, une ligne chacune, avec le compteur juste après elles.
 * `steps` : les temps montrés (combat-story.js) ; `past` : le tour qui vient de finir. Après un rechargement, on n'a plus
 * que les combinaisons : le reste tient en une ligne, et le total tombe juste.
 */
export function tallySheet(core, run, c, steps, { past = false } = {}) {
  const esc = core.esc;
  const num = (n) => core.fmt(Math.round(n * 100) / 100);
  const minus = '−';
  const signed = (n) => `${n < 0 ? minus : '+'}${num(Math.abs(n))}`;
  const line = (name, kind, gains, v) => `<li><span class="oss-cb-tl-n">${esc(name)}${kind ? ` <small>${esc(kind)}</small>` : ''}</span><span class="oss-cb-tl-g">${gains}</span><span class="oss-cb-tl-v num">${v ? `${num(v.points)} × ${num(v.mult * v.xmult)}` : ''}</span></li>`;
  const pill = (q, text) => `<b class="is-${esc(q)}">${esc(text)}</b>`;
  const start = { points: basePoints(run), mult: baseMult(run), xmult: 1 };
  const rows = [line('Départ', '', '', start)];
  let last = start;
  if (steps.length) {
    for (const s of steps) {
      last = s.after;
      if (s.type === 'join') continue;
      rows.push(line(s.name, KIND_OF[s.src.kind] ?? '', s.parts.length ? s.parts.map((p) => pill(p.q, WITH[p.q] ? `${p.text} ${WITH[p.q]}` : p.text)).join(' ') : `<i>${esc(s.note)}</i>`, s.after));
    }
  } else {
    let v = { ...start };
    for (const cb of c.turn.combos) {
      v = { ...v, points: v.points + cb.points, mult: v.mult + cb.mult };
      rows.push(line(comboLabel(cb), 'combinaison', [cb.points ? pill('points', signed(cb.points)) : '', cb.mult ? pill('mult', signed(cb.mult)) : ''].join(' '), v));
    }
    const dp = c.turn.points - v.points;
    const dm = c.turn.mult - v.mult;
    last = c.turn;
    if (Math.abs(dp) + Math.abs(dm) + Math.abs(c.turn.xmult - 1) > 1e-9) rows.push(line('Reliques, dés et runes', '', [dp ? pill('points', signed(dp)) : '', dm ? pill('mult', signed(dm)) : '', Math.abs(c.turn.xmult - 1) > 1e-9 ? pill('mult', `×${num(c.turn.xmult)}`) : ''].join(' '), c.turn));
  }
  const damage = steps.find((s) => s.type === 'join')?.damage ?? product(last);
  return `<h2 class="sheet-title">${past ? 'Votre dernier tour' : 'Ce tour'}</h2>
    <ol class="oss-cb-tl">${rows.join('')}</ol>
    <p class="oss-cb-tl-sum num"><b class="is-points">${num(last.points)}</b> × <b class="is-mult">${num(last.mult * last.xmult)}</b> = <b class="is-damage">${num(damage)}</b> <small>${past ? 'dégâts' : 'dégâts pour l’instant'}</small></p>`;
}
const WITH = { poison: 'poison', guard: 'Garde', gold: 'or', shield: 'bouclier' };

/** Une rune : effet et bouton d'usage (actif seulement si la phase le permet et les dés sont lancés). */
export function runeSheet(core, run, c, i, { locked = false } = {}) {
  const def = RUNES[run.runes[i]];
  if (!def) return '<h2 class="sheet-title">Rune</h2><p class="sheet-text">Cette rune n’est plus là.</p>';
  const ok = def.usableIn.includes(c.phase) && !locked;
  const why = ok ? '' : locked ? 'Lancez d’abord les dés.' : def.usableIn.includes('selecting') ? 'Attendez votre tour.' : 'Elle attend votre prochain Farkle.';
  return `${gl.infoHead({ title: def.name, art: runeIcon(def.id, { size: 56 }), tag: gl.scopeOf(def) })}
    ${gl.lineHtml(def.desc)}
    ${why ? `<p class="oss-info-note">${core.esc(why)}</p>` : ''}
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="oss-cb-rune-use" data-i="${i}"${ok ? '' : ' disabled'}>Utiliser la rune</button>
    </div>`;
}

export function fioleSheet(core, run) {
  const heal = fioleHeal(run);
  const after = Math.min(run.maxHp, run.hp + heal);
  const n = (x) => `<b class="num">${core.fmt(x)}</b>`;
  const why = fiolesBlocked(run) ? 'Une malédiction de descente vous empêche de boire.' : run.fioles.charges <= 0 ? 'Plus de fiole : le Passeur les remplit.' : run.hp >= run.maxHp ? 'Vos PV sont au maximum.' : '';
  return `${gl.infoHead({ title: 'Fiole', art: core.ico('potion'), tag: `${run.fioles.charges} sur ${run.fioles.max}`, plain: true })}
    ${gl.lineHtml(gl.TERMS.fiole.short, { skip: 'fiole' })}
    ${after > run.hp ? gl.hereHtml(`<b class="num">+${core.fmt(after - run.hp)} PV</b> : vous passez de ${n(run.hp)} à ${n(after)}.`) : ''}
    ${why ? `<p class="oss-info-note">${core.esc(why)}</p>` : ''}
    ${gl.moreHtml(gl.TERMS.fiole.details, { skip: 'fiole' })}
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="oss-cb-fiole-use"${why ? ' disabled' : ''}>Boire une fiole</button>
    </div>`;
}

/** Garde ou Grâce : la feuille du terme, avec le nombre du moment. */
export function noteSheet(core, run, c, k) {
  // c est le combat tel que l'écran le montre, en retard sur le moteur pendant une séquence
  return gl.termSheet(k === 'grace' ? 'grace' : 'garde', { run: { ...run, combat: c } });
}
