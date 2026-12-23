// L'Ossuaire, écran de combat : lectures et feuilles d'info (aucune règle appliquée ici).
//
// Helpers d'affichage qui recopient la sémantique du moteur (js/ossuaire/core/combat.js) sans la changer :
//   dieStyle(inst)                 matière du dé (3D et repli 2D) : 'bone' | 'marble' | 'obsidian' | 'amber'
//   dieName(run, slot)             nom du type de dé
//   safeEnemy(c)                   déf de l'ennemi, ou null si l'id est inconnu
//   passiveInfo(p, banks, turns)   nom et effet chiffré d'un passif d'ennemi
//   poisonLoss(maxHp, poison, hp)  PV que le poison retirera au prochain tour ennemi
//   damageFactor(passive, banks)   réduction du prochain encaissement (cuirasse, esquive)
//   rerollInfo(dice)               { count, hot } : dés relancés si l'on valide la sélection
//   bankEstimate(run, c, preview)  dégâts estimés de l'encaissement (hors reliques et traits de la sélection)
//   applyEvent(v, ev)              rejoue un ScoreEvent sur le décompte { points, mult, xmult }
//   intentGlyph(intent)            { icon, big, small } : badge d'intention
//   relicDesc(inst)                description d'une relique, {counter} remplacé
//   sourceInfo(ev, run)            explication d'une source de score (combo, relique, trait, règle…)
//
// Feuilles (HTML pour core.openModal, tout texte passé par core.esc) :
//   foeSheet(core, run, c)         ennemi : PV, intention et suite, passif, affixe, phase 2, malédictions, règle, journal
//   tallySheet(core, run, c, list) détail du tour : chaque source de score et son effet
//   runeSheet(core, run, c, i)     une rune : effet, quand l'utiliser, bouton « Utiliser » (oss-cb-rune-use)
//   fioleSheet(core, run)          fiole : soin, charges, bouton « Boire » (oss-cb-fiole-use)
//   noteSheet(core, run, c, k)     Garde ou Grâce : ce que c'est, combien
//
// Modules des autres rôles (docs/ossuaire/CONTRAT-V2-UX.md, API figées), réunis pour les écrans du combat :
//   EXT.mat   ./mat.js       matHtml, mattoHtml, mountMat
//   EXT.fx    ./fx.js        fxCombo, fxStep, fxBank, fxDamage, fxFarkle, fxEnemy, fxStatus, fxBanner, fxSkip, FX_PACE
//   EXT.gl    ./glossary.js  kwText, statusChips, TERMS
//   EXT.tuto  ./tuto.js      maybe(core, key)
//   kw(core, text)           texte échappé, mots-clés de règle cliquables (kwText) ; échappé seul sans glossaire
//   baseMult(run)            mult de départ d'un tour (1 + la Brutalité + bonus de run)
import { AFFIXES, BIOMES, COMBOS, CURSES, DICE, RELICS, RUNES, RUN_CURSES, TRAITS, getEnemy } from '../../ossuaire/content/index.js';
import { BRUTALITE_MULT, POISON_PCT, TACTIQUE_POINTS, currentIntent, intentLabel } from '../../ossuaire/core/combat.js';
import { fioleHeal, fiolesBlocked } from '../../ossuaire/core/run.js';
import { enemyPortrait, rankBanner } from './art.js';
import * as mat from './mat.js';
import * as fx from './fx.js';
import * as gl from './glossary.js';
import * as tuto from './tuto.js';

export const EXT = { mat, fx, gl, tuto };

/** Texte de règle : échappé, mots-clés cliquables (feuille du terme) quand le glossaire est là. */
export const kw = (core, text) => (gl?.kwText ? gl.kwText(String(text ?? '')) : core.esc(text));

/** Un terme du glossaire existe (sinon on ne pose pas de lien vers sa feuille). */
export const hasTerm = (id) => !!gl?.TERMS?.[id];

/** Mult de départ d'un tour (lecture de freshTurn du moteur : 1 + Brutalité + bonus de la run). */
export const baseMult = (run) => 1 + BRUTALITE_MULT * (run.scrolls?.brutalite ?? 0) + (run.mods?.baseMult ?? 0);
/** Points de départ d'un tour (parchemins de Tactique). */
export const basePoints = (run) => TACTIQUE_POINTS * (run.scrolls?.tactique ?? 0);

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

const PASSIVE_NAMES = { thorns: 'Épines', regen: 'Régénération', armored: 'Cuirasse', vampiric: 'Vampirisme', hexer: 'Envoûteur', evasive: 'Esquive' };

/** Nom et effet exact d'un passif (même sémantique que le moteur). */
export function passiveInfo(p, banks = 0, turnsPlayed) {
  const v = p.value;
  let desc;
  switch (p.kind) {
    case 'thorns': desc = `Chaque encaissement vous coûte ${v} PV. La Garde absorbe d’abord.`; break;
    case 'regen': desc = `Récupère ${v} % de ses PV max au début de son tour.`; break;
    case 'armored': desc = `Réduit de ${v} % les dégâts de chaque encaissement.`; break;
    case 'vampiric': desc = `Récupère en PV ${v} % des dégâts qu’il vous inflige.`; break;
    case 'hexer': {
      desc = v <= 1 ? 'À chaque tour, pose une malédiction au hasard en plus de son intention.' : `Tous les ${v} tours, pose une malédiction au hasard en plus de son intention.`;
      if (turnsPlayed !== undefined && v > 1) {
        const left = v - (turnsPlayed % v);
        desc += left <= 1 ? ' La prochaine tombe à son prochain tour.' : ` La prochaine tombe dans ${left} tours.`;
      }
      break;
    }
    case 'evasive': desc = banks > 0 ? `Réduisait de ${v} % le premier encaissement du combat. C’est passé.` : `Réduit de ${v} % votre premier encaissement du combat.`; break;
    default: desc = '';
  }
  return { name: PASSIVE_NAMES[p.kind] ?? p.kind, desc };
}

/** PV retirés par le poison au début du prochain tour ennemi (même calcul que runEnemyTurn). */
export function poisonLoss(maxHp, poison, hp = Infinity) {
  if (poison <= 0) return 0;
  const per = Math.max(1, Math.round(maxHp * POISON_PCT));
  return Math.max(0, Math.min(hp, per * poison));
}

/** Facteur du prochain encaissement : cuirasse (toujours), esquive (premier encaissement seulement). */
export function damageFactor(passive, banks) {
  if (!passive) return 1;
  const pct = Math.max(0, Math.min(100, passive.value)) / 100;
  if (passive.kind === 'armored') return 1 - pct;
  if (passive.kind === 'evasive' && banks === 0) return 1 - pct;
  return 1;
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
    case 'guard': return { icon, big: String(intent.value), small: 'Garde' };
    case 'heal': return { icon, big: `+${intent.value}`, small: 'Soin' };
    case 'enrage': return { icon, big: `+${intent.value}`, small: 'Rage' };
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

/**
 * Estimation de l'encaissement si l'on validait maintenant : tour + sélection valide, ×1,5 par dé vitrail
 * ayant marqué, mult ÷2 (Mult brisé), cuirasse / esquive de l'ennemi. Hors reliques et traits de la sélection :
 * le chiffre réel peut être plus haut. Au tripot, aucune réduction.
 */
export function bankEstimate(run, c, p) {
  const vitrail = new Set(c.turn.vitrailScored);
  if (p.valid) for (const cb of p.combos) for (const slot of cb.dice) if (run.dice[slot]?.trait === 'vitrail') vitrail.add(slot);
  const points = c.turn.points + (p.valid ? p.points : 0);
  let mult = c.turn.mult + (p.valid ? p.mult : 0);
  if (c.activeCurses.includes('halfMult')) mult /= 2;
  const xmult = c.turn.xmult * 1.5 ** vitrail.size;
  const factor = c.wager ? 1 : damageFactor(c.enemy.passive, c.banks ?? 0);
  return Math.max(0, Math.round(points * mult * xmult * factor));
}

/** Rejoue un évènement de score sur le décompte ; l'évènement 'bank' est un récapitulatif (il remplace). */
export function applyEvent(v, ev) {
  if (ev.kind === 'bank') return { points: ev.points ?? v.points, mult: ev.mult ?? v.mult, xmult: ev.xmult ?? v.xmult };
  return { points: v.points + (ev.points ?? 0), mult: v.mult + (ev.mult ?? 0), xmult: v.xmult * (ev.xmult ?? 1) };
}

export const product = (v) => Math.max(0, Math.round(v.points * v.mult * v.xmult));

/** Ligne d'un évènement : « Brelan de 4 : +400 pts, +1 mult ». */
export const eventLine = (ev) => (ev.text ? `${ev.source} : ${ev.text}` : ev.source);

/* ------------------------------------------------------------------ */
/* Sources                                                             */
/* ------------------------------------------------------------------ */

export function relicDesc(inst) {
  const def = RELICS[inst?.defId];
  return def ? def.desc.replace('{counter}', String(inst.counter ?? 0)) : '';
}

const COMBO_BY_LABEL = [
  [/^As$/, 'one'], [/^Cinq$/, 'five'], [/^Brelan/, 'triple'], [/^Carré/, 'quad'], [/^Cinq identiques/, 'quint'], [/^Six identiques/, 'sext'],
  [/^Petite suite/, 'lowStraight'], [/^Grande suite/, 'highStraight'], [/^Suite royale/, 'fullStraight'], [/^Trois paires/, 'threePairs'], [/^Deux brelans/, 'twoTriples'],
];

/** Explication d'une source de score : { title, kind, desc }. */
export function sourceInfo(ev, run) {
  switch (ev.kind) {
    case 'combo': {
      const kind = COMBO_BY_LABEL.find(([re]) => re.test(ev.source))?.[1];
      const def = kind ? COMBOS[kind] : null;
      const lvl = kind ? run.comboLevels?.[kind] ?? 1 : 1;
      return { kind: 'Combinaison', desc: def ? `${def.desc}${lvl > 1 ? ` Niveau ${lvl} (grimoire).` : ''}` : '' };
    }
    case 'relic': {
      const inst = run.relics.find((r) => r.uid === ev.ref);
      return { kind: 'Relique', desc: relicDesc(inst) };
    }
    case 'trait': {
      const inst = run.dice.find((d) => d.uid === ev.ref);
      const t = inst?.trait ? TRAITS[inst.trait] : null;
      return { kind: t ? `Trait ${t.name.toLowerCase()}` : 'Trait', desc: t?.desc ?? '' };
    }
    case 'rule': {
      const rule = BIOMES[run.map?.biome]?.rule;
      if (rule && ev.source === rule.name) return { kind: 'Règle du biome', desc: rule.desc };
      if (ev.source === 'Dés brûlants') return { kind: 'Règle', desc: 'Les six dés ont marqué : ils reviennent tous sur la table, le tour continue.' };
      return { kind: 'Règle', desc: '' };
    }
    case 'curse': {
      const curse = Object.values(CURSES).find((cd) => cd.name === ev.source);
      return { kind: 'Malédiction', desc: curse?.desc ?? '' };
    }
    case 'rune': {
      const rune = Object.values(RUNES).find((r) => r.name === ev.source);
      return { kind: 'Rune', desc: rune?.desc ?? '' };
    }
    default:
      return { kind: '', desc: '' };
  }
}

/* ------------------------------------------------------------------ */
/* Feuilles                                                            */
/* ------------------------------------------------------------------ */

/** Ligne de feuille ; `sub` est un texte de règle (passé par kw). */
const row = (core, k, v, sub = '') =>
  `<div class="oss-cb-dl-row"><dt>${core.esc(k)}</dt><dd>${v}${sub ? `<small>${kw(core, sub)}</small>` : ''}</dd></div>`;

function intentNext(def, c, run) {
  const pattern = c.enemy.phase === 2 && def.phase2 ? def.phase2.pattern : def.pattern;
  if (!pattern || pattern.length < 2) return [];
  const out = [];
  for (let k = 1; k <= Math.min(2, pattern.length - 1); k++) {
    const base = { ...pattern[(c.enemy.intentIndex + k) % pattern.length] };
    if (base.kind === 'attack' || base.kind === 'multiAttack') base.value += c.enemy.strength + (run.mods?.enemyAttackBonus ?? 0);
    out.push(intentLabel(base));
  }
  return out;
}

function intentExplain(intent, c) {
  const guard = c.playerGuard > 0 ? ` Votre Garde (${c.playerGuard}) absorbe d’abord.` : ' La Garde absorbe d’abord.';
  switch (intent.kind) {
    case 'attack': return `Il frappe une fois pour ${intent.value}.${guard}`;
    case 'multiAttack': return `Il frappe ${intent.hits ?? 1} fois pour ${intent.value}.${guard}`;
    case 'guard': return `Il se couvre d’un bouclier de ${intent.value} : vos dégâts l’entament d’abord.`;
    case 'heal': return `Il récupère ${intent.value} PV.`;
    case 'enrage': return `Il gagne ${intent.value} de force : ses attaques frappent plus fort.`;
    case 'curse': return intent.curse ? `Votre prochain tour subira : ${CURSES[intent.curse]?.desc ?? intent.curse}` : 'Il vous maudit pour le prochain tour.';
    default: return '';
  }
}

/** Feuille de l'ennemi (ou de la table du Tenancier). */
export function foeSheet(core, run, c) {
  const e = c.enemy;
  const def = safeEnemy(c);
  const name = def?.name ?? 'L’ennemi';
  const esc = core.esc;
  const fmt = (n) => core.fmt(Math.round(n));
  // en tête : le grand portrait sur son médaillon de rang, le titre dessous (styles .oss-info-head du kit)
  const rank = def?.tier === 'boss' ? 'boss' : def?.tier === 'elite' ? 'elite' : 'normal';
  const head = (sub) => `<div class="oss-info-head is-portrait is-${rank}">
      <span class="oss-info-art" aria-hidden="true">${enemyPortrait(e.defId, { size: 112, rank, ribbon: rank === 'elite' ? (AFFIXES[e.affix]?.name ?? 'Élite') : false })}</span>
      <div class="oss-info-titles">
        <h2 class="sheet-title oss-info-title">${rankBanner(esc(name), rank)}</h2>
        ${sub ? `<p class="oss-cb-sub">${esc(sub)}</p>` : ''}
      </div>
    </div>`;
  if (c.wager) {
    return `${head('')}
      <p class="sheet-text">${esc(def?.desc ?? 'Une partie de taverne, un seul tour.')}</p>
      <dl class="oss-cb-dl">
        ${row(core, 'Mise', `${fmt(c.wager.stake)} or`)}
        ${row(core, 'Si vous gagnez', `${fmt(c.wager.stake * 2)} or`)}
        ${row(core, 'Cible', fmt(c.wager.target), 'Encaissez au moins ce total (points × mult) en un seul tour.')}
      </dl>
      <p class="oss-cb-note">Un Farkle ou un encaissement sous la cible : la mise reste au Tenancier. Vous ne perdez pas de PV.</p>`;
  }
  const intent = currentIntent(c, run);
  const tier = def?.tier === 'boss' ? (e.phase === 2 ? 'Gardien du biome, seconde phase' : 'Gardien du biome') : def?.tier === 'elite' ? 'Élite' : 'Ennemi';
  const mark = phaseMark(def, e.phase ?? 1);
  const next = def ? intentNext(def, c, run) : [];
  const rows = [
    row(core, 'PV', `${fmt(e.hp)} / ${fmt(e.maxHp)}`, mark !== null ? `Change de phase sous ${Math.round(mark * 100)} % de ses PV.` : ''),
    e.shield > 0 ? row(core, 'Bouclier', fmt(e.shield), 'Absorbe vos dégâts, tombe au début de son tour.') : '',
    e.strength > 0 ? row(core, 'Force', `+${fmt(e.strength)}`, 'Ajoutée à chacun de ses coups.') : '',
    e.poison > 0 ? row(core, 'Poison', `${fmt(e.poison)} ${e.poison > 1 ? 'charges' : 'charge'}`, `Au début de son tour, il perd ${String(POISON_PCT * 100).replace('.', ',')} % de ses PV max par charge : −${fmt(poisonLoss(e.maxHp, e.poison, e.hp))} PV au prochain tour. Puis le poison perd une charge.`) : '',
    row(core, 'Intention', esc(intentLabel(intent)), intentExplain(intent, c)),
    next.length ? row(core, 'Ensuite', esc(next.join(', puis '))) : '',
  ].join('');
  const traits = [];
  if (e.affix) {
    const a = AFFIXES[e.affix];
    traits.push(`<li><b>${esc(a?.name ?? e.affix)}</b> <span class="oss-cb-kind">affixe d’élite</span><p>${kw(core, a?.desc ?? '')}</p></li>`);
  }
  if (e.passive) {
    const p = passiveInfo(e.passive, c.banks ?? 0, e.turnsPlayed ?? 0);
    traits.push(`<li><b>${esc(p.name)}</b> <span class="oss-cb-kind">passif</span><p>${kw(core, p.desc)}</p></li>`);
  }
  if (def?.phase2 && e.phase === 2) traits.push(`<li><b>Seconde phase</b><p>${kw(core, def.phase2.text)}</p></li>`);
  const curses = [];
  const rule = BIOMES[run.map?.biome]?.rule;
  for (const id of c.activeCurses) curses.push(`<li><b>${esc(CURSES[id]?.name ?? id)}</b> <span class="oss-cb-kind">${id === rule?.curse ? 'règle du biome' : 'ce tour'}</span><p>${kw(core, CURSES[id]?.desc ?? '')}</p></li>`);
  for (const id of c.pendingCurses) curses.push(`<li class="is-pending"><b>${esc(CURSES[id]?.name ?? id)}</b> <span class="oss-cb-kind">au prochain tour</span><p>${kw(core, CURSES[id]?.desc ?? '')}</p></li>`);
  if (rule && !rule.curse) curses.push(`<li><b>${esc(rule.name)}</b> <span class="oss-cb-kind">règle du biome</span><p>${kw(core, rule.desc)}</p></li>`);
  for (const rc of run.runCurses ?? []) {
    if (rc.combatsLeft <= 0) continue;
    const d = RUN_CURSES[rc.defId];
    curses.push(`<li><b>${esc(d?.name ?? 'Malédiction de descente')}</b> <span class="oss-cb-kind">malédiction de descente</span><p>${kw(core, `${d?.desc ?? ''} ${rc.combatsLeft > 1 ? `Encore ${rc.combatsLeft} combats gagnés.` : 'Se lève au prochain combat gagné.'}`)}</p></li>`);
  }
  const log = c.log.slice(-6).reverse();
  return `${head(tier)}
    ${def?.desc ? `<p class="sheet-text">${kw(core, def.desc)}</p>` : ''}
    <dl class="oss-cb-dl">${rows}</dl>
    ${traits.length ? `<h3 class="oss-cb-h">Ce qui le rend dangereux</h3><ul class="oss-cb-list">${traits.join('')}</ul>` : ''}
    ${curses.length ? `<h3 class="oss-cb-h">Malédictions et règles</h3><ul class="oss-cb-list">${curses.join('')}</ul>` : ''}
    ${log.length ? `<h3 class="oss-cb-h">Derniers coups</h3><ol class="oss-cb-log">${log.map((l) => `<li class="t-${esc(l.tone)}">${esc(l.text)}</li>`).join('')}</ol>` : ''}`;
}

/** Détail du tour : formule, puis chaque source et son effet. */
export function tallySheet(core, run, c, list) {
  const esc = core.esc;
  const t = c.turn;
  const num = (n) => core.fmt(Math.round(n * 100) / 100);
  const formula = `${num(t.points)} × ${num(t.mult)}${Math.abs(t.xmult - 1) > 1e-9 ? ` × ${num(t.xmult)}` : ''} = ${num(product(t))}`;
  const items = list.map((ev) => {
    const info = sourceInfo(ev, run);
    return `<li><b>${esc(ev.source)}</b>${info.kind ? ` <span class="oss-cb-kind">${esc(info.kind)}</span>` : ''}<span class="oss-cb-gain">${esc(ev.text)}</span>${info.desc ? `<p>${kw(core, info.desc)}</p>` : ''}</li>`;
  });
  const later = [];
  const vitrail = t.vitrailScored.length;
  if (vitrail) later.push(`Dés vitrail : ×${num(1.5 ** vitrail)} mult.`);
  if (c.activeCurses.includes('halfMult')) later.push('Mult brisé : le mult est divisé par deux.');
  const f = c.wager ? 1 : damageFactor(c.enemy.passive, c.banks ?? 0);
  if (f < 1) later.push(`${c.enemy.passive?.kind === 'evasive' ? 'Esquive' : 'Cuirasse'} de l’ennemi : −${Math.round((1 - f) * 100)} % de dégâts.`);
  if (run.relics.length) later.push('Vos reliques peuvent encore ajouter des bonus.');
  const base = num(baseMult(run));
  return `<h2 class="sheet-title">Ce tour</h2>
    <p class="oss-cb-formula num" aria-label="${esc(`Points du tour ${formula.replace('=', 'égale')}`)}">${esc(formula)}</p>
    <p class="oss-cb-formula-k"><span>Points du tour</span><span>Mult du tour</span><span>Dégâts</span></p>
    <p class="sheet-text">${kw(core, `Les dégâts d’un encaissement valent points × mult. Chaque combinaison mise de côté ajoute ses points et son mult, puis les traits des dés et les reliques ajoutent les leurs.`)}</p>
    <h3 class="oss-cb-h">Combien de temps ça compte</h3>
    <ul class="oss-cb-scope">
      <li><b>Ce tour seulement</b><span>${kw(core, `Les points et le mult. Un tour va du lancer à l’encaissement ou au Farkle. Au tour suivant, les points repartent de ${num(basePoints(run))} et le mult de ${base}.`)}</span></li>
      <li><b>Perdu sur un Farkle</b><span>${kw(core, 'Si aucun dé ne marque, les points et le mult du tour sont perdus, sans dégâts.')}</span></li>
      <li><b>Toute la descente</b><span>${kw(core, `Les niveaux des combinaisons (grimoires), les reliques, les traits gravés sur les dés et les parchemins. À chaque tour, un parchemin de Brutalité ajoute ${num(BRUTALITE_MULT)} au mult de départ, un parchemin de Tactique ${TACTIQUE_POINTS} aux points de départ.`)}</span></li>
    </ul>
    <h3 class="oss-cb-h">Ce tour, déjà compté</h3>
    ${items.length ? `<ul class="oss-cb-list">${items.join('')}</ul>` : '<p class="oss-cb-note">Rien de mis de côté pour l’instant. Touchez les dés qui marquent.</p>'}
    ${later.length ? `<h3 class="oss-cb-h">À l’encaissement</h3><ul class="oss-cb-plain">${later.map((l) => `<li>${kw(core, l)}</li>`).join('')}</ul>` : ''}`;
}

/** Une rune : effet et bouton d'usage (actif seulement si la phase le permet et les dés sont lancés). */
export function runeSheet(core, run, c, i, { locked = false } = {}) {
  const esc = core.esc;
  const def = RUNES[run.runes[i]];
  if (!def) return '<h2 class="sheet-title">Rune</h2><p class="sheet-text">Cette rune n’est plus là.</p>';
  const ok = def.usableIn.includes(c.phase) && !locked;
  const when = def.usableIn.includes('busted') && !def.usableIn.includes('selecting') ? 'Seulement juste après un Farkle.' : def.usableIn.includes('busted') ? 'Pendant votre tour, ou juste après un Farkle.' : 'Pendant votre tour, avant d’encaisser.';
  return `<h2 class="sheet-title">${esc(def.name)}</h2>
    <p class="sheet-text">${kw(core, def.desc)}</p>
    <p class="oss-cb-note">${kw(core, `${when} Elle disparaît une fois utilisée.`)}${locked ? ' Lancez d’abord les dés.' : ''}</p>
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="oss-cb-rune-use" data-i="${i}"${ok ? '' : ' disabled'}>${ok ? 'Utiliser la rune' : 'Pas maintenant'}</button>
    </div>`;
}

export function fioleSheet(core, run) {
  const heal = fioleHeal(run);
  const blocked = fiolesBlocked(run);
  const full = run.hp >= run.maxHp;
  const none = run.fioles.charges <= 0;
  const why = blocked ? 'Une malédiction de descente vous empêche de boire.' : none ? 'Plus de charge : le Passeur les remplit entre deux biomes.' : full ? 'Vos PV sont déjà au maximum.' : '';
  return `<h2 class="sheet-title">Fiole</h2>
    <p class="sheet-text">Rend ${core.fmt(heal)} PV (40 % de vos PV max), à tout moment. Ne compte pas comme un tour.</p>
    <dl class="oss-cb-dl">${row(core, 'Charges', `${run.fioles.charges} / ${run.fioles.max}`)}${row(core, 'PV', `${core.fmt(run.hp)} / ${core.fmt(run.maxHp)}`)}</dl>
    ${why ? `<p class="oss-cb-note">${core.esc(why)}</p>` : ''}
    <div class="sheet-actions">
      <button class="btn btn-primary btn-block" type="button" data-act="oss-cb-fiole-use"${why ? ' disabled' : ''}>Boire · +${core.fmt(Math.min(heal, run.maxHp - run.hp))} PV</button>
    </div>`;
}

export function noteSheet(core, run, c, k) {
  if (k === 'grace') {
    return `<h2 class="sheet-title">Grâce</h2>
      <p class="sheet-text">${kw(core, 'Au premier Farkle d’un tour, une Grâce est dépensée d’office : les dés de la table sont relancés au lieu de perdre le tour.')}</p>
      <dl class="oss-cb-dl">${row(core, 'Restantes', String(c.grace), 'Pour ce combat. Chaque parchemin de Tactique en donne une.')}</dl>`;
  }
  return `<h2 class="sheet-title">Garde</h2>
    <p class="sheet-text">${kw(core, 'La Garde absorbe les coups de l’ennemi avant vos PV. Elle retombe à zéro au début de votre tour.')}</p>
    <dl class="oss-cb-dl">${row(core, 'Garde', String(c.playerGuard))}</dl>`;
}
