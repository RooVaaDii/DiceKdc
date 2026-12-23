// L'Ossuaire, le récit d'un tour : ce que le moteur vient de faire, découpé en temps, un par source, dans SON ordre.
//
// Module pur (ni DOM ni core.js) : il se teste sous Node (tests/ossuaire-recit.test.js le compare au moteur sur des
// centaines de tours, avec toutes les reliques et tous les traits). Aucune règle appliquée : le moteur a déjà joué, on
// rejoue ses évènements sur une copie des chiffres d'avant, et le dernier temps doit retomber sur l'état du moteur.
//
// Vue (ce que l'écran montre à un instant) :
//   { points, mult, xmult, foe, hp, maxHp, guard, gold, grace, banks, active, pending }
//   foe : copie de combat.enemy ; active / pending : malédictions de ce tour / du suivant.
// Temps :
//   { type, name, src, parts, note, quiet, after, … }
//   type   'gain'    une source change un chiffre (parts), ou dit seulement quelque chose (note)
//          'join'    Points × Mult = Dégâts (damage)
//          'strike'  le coup part : absorbed (bouclier), rest (PV), afterShield (vue entre les deux)
//          'phase'   seconde phase d'un gardien (note : son annonce)
//          'turn'    la main revient au joueur
//   parts  [{ q, text }] ; q = la grandeur changée : 'points' | 'mult' | 'damage' | 'foe' (PV de l'ennemi) | 'shield' |
//          'poison' | 'force' | 'curse' | 'hp' (vos PV) | 'guard' | 'gold' | 'grace' ; n : la variation exacte
//   src    { kind, ref?, slots? } : ce qui s'allume (kind : 'combo' | 'relic' | 'trait' | 'rule' | 'curse' | 'rune' |
//          'fiole' | 'poison' | 'regen' | 'intent' | 'passive' | 'affix' | 'shield' | 'hp' | 'guard')
//   quiet  aucun chiffre ne bouge : rien ne s'affiche (soin à PV pleins, dé vitrail avant l'encaissement)
//   after  la vue une fois ce temps passé
//
//   viewOf(run, c)                         vue de l'état du moteur
//   maskBust(view, run, c)                 vue sans les effets d'un Farkle que l'écran n'a pas encore annoncé
//   scoreStory(from, run, c)               mise de côté, et encaissement s'il a eu lieu ; { steps, bust }
//   bustStory(from, run, c, events)        effets d'un Farkle (reliques, PV perdus)
//   lostStep(view)                         la ligne « Rien ne marque » du détail : le compteur à zéro
//   enemyStory(from, run, c, opts)         tour ennemi puis début du tour suivant
//   diffStory(from, to, name, src, note)   rune, fiole : un seul temps, tout ce qui a changé
//   forecast(run)                          la sélection jouée sur une copie : gains, bonus d'encaissement, dégâts exacts
//   turnOf(name)                           « Au tour du Rat des charniers »
//   foeWords(steps)                        ce que l'ennemi a fait, en quelques mots (la ligne qui reste)
import { AFFIXES, BIOMES, CURSES, DICE, ENEMIES, RELICS, TRAITS } from '../../ossuaire/content/index.js';
import { BRUTALITE_MULT, POISON_PCT, TACTIQUE_POINTS, bank, currentIntent, fmtNum } from '../../ossuaire/core/combat.js';

export const product = (v) => Math.max(0, Math.round(v.points * v.mult * v.xmult));

/** Mult de départ d'un tour (lecture de freshTurn du moteur : 1 + Brutalité + bonus de la run). */
export const baseMult = (run) => 1 + BRUTALITE_MULT * (run.scrolls?.brutalite ?? 0) + (run.mods?.baseMult ?? 0);
/** Points de départ d'un tour (parchemins de Tactique). */
export const basePoints = (run) => TACTIQUE_POINTS * (run.scrolls?.tactique ?? 0);

const minus = '−';
const signed = (n) => `${n < 0 ? minus : '+'}${fmtNum(Math.abs(n))}`;
const same = (a, b) => Math.abs(a - b) < 1e-6;
const foeCopy = (e) => ({ ...e, passive: e.passive ? { ...e.passive } : null });
const copy = (v) => ({ ...v, foe: foeCopy(v.foe), active: [...v.active], pending: [...v.pending] });

export function viewOf(run, c) {
  return {
    points: c.turn.points,
    mult: c.turn.mult,
    xmult: c.turn.xmult,
    foe: foeCopy(c.enemy),
    hp: run.hp,
    maxHp: run.maxHp,
    guard: c.playerGuard,
    gold: run.gold,
    grace: c.grace,
    banks: c.banks ?? 0,
    active: [...c.activeCurses],
    pending: [...c.pendingCurses],
  };
}

/* ------------------------------------------------------------------ */
/* Évènements du moteur → grandeurs                                    */
/* ------------------------------------------------------------------ */

const NUM = '(\\d[\\d\\u202f\\u00a0]*(?:,\\d+)?)';
const read = (text, re) => {
  const m = String(text ?? '').match(new RegExp(re.replace('#', NUM), 'i'));
  return m ? Number(m[1].replace(/[\u202f\u00a0]/g, '').replace(',', '.')) : 0;
};
/** « -6 PV » : prix en PV d'un Farkle, d'épines ou d'un dé écorché. */
const pvLoss = (ev) => read(ev.text, '-# PV');
const HP_COST = (ev) => ev.kind === 'curse' && /^-[\d\u202f]+ PV$/.test(ev.text);

/** Passif qui réduit le coup : le moteur l'écrit « Golem (cuirasse) ». */
const DEFENSE = / \((cuirasse|esquive)\)$/;

/** Nom à montrer : le trait gravé se dit quand le nom du dé ne le dit pas. */
function nameOf(ev, run) {
  if (DEFENSE.test(ev.source)) return /cuirasse/.test(ev.source) ? 'Cuirasse' : 'Esquive';
  if (ev.kind !== 'trait') return ev.source;
  const inst = run.dice.find((d) => d.uid === ev.ref);
  if (!inst?.trait || DICE[inst.defId]?.trait === inst.trait) return ev.source;
  return `${ev.source}, ${(TRAITS[inst.trait]?.name ?? '').toLowerCase()}`;
}

/** Applique un évènement à la vue ; rend les grandeurs changées. */
function applyTo(v, ev) {
  const parts = [];
  const put = (q, n, text = signed(n)) => !same(n, 0) && parts.push({ q, n, text });
  if (ev.points) {
    v.points += ev.points;
    put('points', ev.points);
  }
  if (ev.mult) {
    v.mult += ev.mult;
    put('mult', ev.mult);
  }
  if (ev.xmult !== undefined && ev.xmult !== 1) {
    v.xmult *= ev.xmult;
    parts.push({ q: 'mult', x: ev.xmult, text: ev.xmult < 1 ? `${minus}${fmtNum((1 - ev.xmult) * 100)} %` : `×${fmtNum(ev.xmult)}` });
  }
  if (ev.kind === 'curse' && /^Mult ÷2$/.test(ev.text)) {
    v.mult /= 2;
    parts.push({ q: 'mult', x: 0.5, text: '÷2' });
  }
  const heal = ev.kind === 'curse' ? 0 : read(ev.text, '\\+# PV');
  if (heal) {
    const n = Math.min(v.maxHp - v.hp, heal);
    v.hp += n;
    put('hp', n, `${signed(n)} PV`);
  }
  const cost = ev.kind === 'curse' ? 0 : pvLoss(ev);
  if (cost) {
    v.hp -= cost;
    put('hp', -cost, `${signed(-cost)} PV`);
  }
  const guard = read(ev.text, '\\+# garde');
  if (guard) {
    v.guard += guard;
    put('guard', guard);
  }
  const gold = read(ev.text, '\\+# or(?![a-zà-ÿ])');
  if (gold) {
    v.gold += gold;
    put('gold', gold);
  }
  const poison = read(ev.text, '\\+# poison');
  if (poison) {
    v.foe.poison = (v.foe.poison ?? 0) + poison;
    put('poison', poison);
  }
  const force = read(ev.text, '-# force ennemie');
  if (force) {
    v.foe.strength -= force;
    put('force', -force);
  }
  return parts;
}

const LATER = /à l’encaissement$/;

/** Un temps par évènement ; les dés du même trait qui se suivent n'en font qu'un, deux as aussi. */
function gains(v, events, run, combos = []) {
  const steps = [];
  let k = 0;
  for (const ev of events) {
    const src = { kind: ev.kind, ref: ev.ref ? [ev.ref] : [] };
    if (DEFENSE.test(ev.source)) Object.assign(src, { kind: 'passive', passive: /cuirasse/.test(ev.source) ? 'armored' : 'evasive' });
    else if (ev.kind === 'curse') src.curse = curseId(ev.source);
    if (ev.kind === 'combo') src.slots = [...(combos[k++]?.dice ?? [])];
    const parts = applyTo(v, ev);
    const name = nameOf(ev, run);
    // sans chiffre : le mot du moteur (« Tous les dés reviennent ») ; le dé vitrail parle à l'encaissement, pas avant
    const word = !parts.length && !/\d/.test(ev.text) ? ev.text : '';
    const prev = steps[steps.length - 1];
    if (prev && prev.name0 === name && prev.src.kind === ev.kind && (ev.kind === 'trait' || ev.kind === 'combo') && parts.length && mergeable(prev, parts)) {
      prev.count += 1;
      prev.parts.forEach((p, i) => {
        p.n += parts[i].n;
        p.text = p.q === 'hp' ? `${signed(p.n)} PV` : signed(p.n);
      });
      prev.src.ref.push(...src.ref);
      if (src.slots) prev.src.slots.push(...src.slots);
      prev.name = ev.kind === 'combo' ? `${prev.count} ${name.toLowerCase()}` : `${prev.count} × ${name}`;
      prev.after = copy(v);
      continue;
    }
    steps.push({ type: 'gain', name, name0: name, count: 1, src, parts, note: LATER.test(ev.text) ? '' : word, quiet: !parts.length && (!word || LATER.test(ev.text)), after: copy(v) });
  }
  return steps;
}

/** Même grandeurs, toutes additives : on peut les compter ensemble. */
const mergeable = (prev, parts) => prev.parts.length === parts.length && parts.every((p, i) => p.x === undefined && prev.parts[i].x === undefined && prev.parts[i].q === p.q);

/* ------------------------------------------------------------------ */
/* Farkle                                                              */
/* ------------------------------------------------------------------ */

const bustRelic = (ev, run) => {
  if (ev.kind !== 'relic') return false;
  const def = RELICS[run.relics.find((r) => r.uid === ev.ref)?.defId];
  return !!def?.onBust && !def.onCombo && !def.onHotDice && !def.onTurnStart;
};

/** Les évènements d'un Farkle : à la fin de la liste du moteur (reliques qui y répondent, puis PV perdus). */
export function splitBust(events, run, c) {
  if (c.phase !== 'busted' && c.phase !== 'lost') return { before: events, bust: [] };
  let i = events.length;
  const isBust = (ev) => (HP_COST(ev) && !ev.source.endsWith('(épines)')) || bustRelic(ev, run);
  while (i > 0 && isBust(events[i - 1])) i--;
  return { before: events.slice(0, i), bust: events.slice(i) };
}

/** Vrai si le combat a été perdu sur un Farkle (et non sous un coup). */
export const lostOnBust = (run, c) => c.phase === 'lost' && c.lastDamage === null && splitBust(c.lastEvents, run, c).bust.some(HP_COST);

/** Retire d'une vue ce qu'un Farkle pas encore annoncé a déjà fait : Garde gagnée, PV perdus. */
export function maskBust(v, run, c) {
  for (const ev of splitBust(c.lastEvents, run, c).bust) {
    if (HP_COST(ev)) v.hp = Math.min(v.maxHp, v.hp + pvLoss(ev));
    else v.guard = Math.max(0, v.guard - read(ev.text, '\\+# garde'));
  }
  return v;
}

export function bustStory(from, run, c, events = splitBust(c.lastEvents, run, c).bust) {
  const v = copy(from);
  const steps = [];
  for (const ev of events) {
    if (!HP_COST(ev)) {
      steps.push(...gains(v, [ev], run));
      continue;
    }
    const n = Math.min(v.hp, pvLoss(ev));
    v.hp -= n;
    steps.push({ type: 'gain', name: ev.source, src: { kind: 'curse', curse: curseId(ev.source) }, parts: [{ q: 'hp', n: -n, text: `${signed(-n)} PV` }], note: '', quiet: n === 0, after: copy(v) });
  }
  return steps;
}

/** Ce que le Farkle emporte, pour le détail du tour : la dernière ligne, le compteur à zéro. */
export const lostStep = (v) => ({ type: 'gain', name: 'Rien ne marque', src: { kind: 'turn' }, parts: [], note: 'tout est perdu', quiet: false, after: { ...copy(v), points: 0, mult: 0, xmult: 1 } });

const curseId = (name) => Object.keys(CURSES).find((id) => CURSES[id].name === name) ?? null;

/* ------------------------------------------------------------------ */
/* Mise de côté, encaissement                                          */
/* ------------------------------------------------------------------ */

/**
 * Temps d'une relance ou d'un encaissement. `from` : la vue juste avant ; `combos0` : nombre de combinaisons du tour
 * avant l'action. bust : effets du Farkle que cette relance vient peut-être de causer (à taire tant que les dés roulent).
 */
export function scoreStory(from, run, c, combos0 = 0) {
  const v = copy(from);
  const { before, bust } = splitBust(c.lastEvents, run, c);
  const at = before.findIndex((e) => e.kind === 'bank');
  const steps = gains(v, at < 0 ? before : before.slice(0, at), run, c.turn.combos.slice(combos0));
  if (at >= 0) steps.push(...bankSteps(v, before.slice(at), run, c));
  return { steps, bust };
}

function bankSteps(v, events, run, c) {
  const damage = c.lastDamage ?? product(v);
  const steps = [{ type: 'join', name: 'Dégâts', src: { kind: 'turn' }, parts: [], note: '', damage, after: copy(v) }];
  v.banks += 1;
  if (c.wager) {
    // tripot : pas de coup porté, le total se compare à la cible (le moteur tient la cible comme des PV)
    v.foe.hp = Math.max(0, v.foe.hp - damage);
    steps[0].after = copy(v);
    return steps;
  }
  const absorbed = Math.min(v.foe.shield, damage);
  v.foe.shield -= absorbed;
  const afterShield = copy(v);
  v.foe.hp = Math.max(0, v.foe.hp - (damage - absorbed));
  steps.push({ type: 'strike', name: 'Vous', src: { kind: 'turn' }, parts: [], note: '', damage, absorbed, rest: damage - absorbed, afterShield, after: copy(v) });
  for (const ev of events.slice(1)) {
    if (!HP_COST(ev)) {
      steps.push(...gains(v, [ev], run));
      continue;
    }
    // épines : la Garde absorbe d'abord
    const taken = pvLoss(ev);
    const parried = Math.min(v.guard, Math.max(0, (v.foe.passive?.value ?? taken) - taken));
    steps.push(hitStep(v, { name: 'Épines', src: { kind: 'passive', passive: 'thorns' }, taken, parried }));
  }
  if (c.phaseShift) steps.push(phaseStep(v, run, c));
  return steps;
}

/** Un coup sur le joueur : Garde d'abord, puis PV. */
function hitStep(v, { name, src, taken, parried, note = '' }) {
  v.guard -= parried;
  v.hp = Math.max(0, v.hp - taken);
  const parts = [];
  if (parried > 0) parts.push({ q: 'guard', n: -parried, text: signed(-parried) });
  if (taken > 0) parts.push({ q: 'hp', n: -taken, text: `${signed(-taken)} PV` });
  if (!parts.length) note = note || 'aucun dégât';
  return { type: 'gain', name, src, parts, note, taken, parried, quiet: false, after: copy(v) };
}

/** Bascule de phase : pattern remis à zéro, passif et bouclier de la seconde phase (checkPhaseShift du moteur). */
function phaseStep(v, run, c) {
  const p2 = ENEMIES[v.foe.defId]?.phase2;
  v.foe.phase = 2;
  v.foe.intentIndex = 0;
  if (p2?.passive) v.foe.passive = { ...p2.passive };
  if (p2?.shield > 0) v.foe.shield += p2.shield;
  return { type: 'phase', name: 'Seconde phase', src: { kind: 'foe' }, parts: [], note: c.phaseShift ?? '', after: copy(v) };
}

/* ------------------------------------------------------------------ */
/* Tour de l'ennemi                                                    */
/* ------------------------------------------------------------------ */

const INTENT_NAME = { attack: 'Attaque', multiAttack: 'Attaque', guard: 'Bouclier', heal: 'Soin', enrage: 'Rage', curse: 'Malédiction' };

/**
 * Le tour ennemi dans l'ordre de runEnemyTurn : bouclier du tour d'avant, poison, régénération, intention, vampirisme,
 * malédictions et force en plus ; puis le tour du joueur commence (Garde à zéro, malédictions actives, reliques).
 * `shifted` : la seconde phase vient d'être annoncée à l'encaissement (son bouclier tient).
 */
export function enemyStory(from, run, c, { shifted = false } = {}) {
  const v = copy(from);
  const steps = [];
  const { before } = splitBust(c.lastEvents, run, c);
  const add = (s) => {
    s.quiet ??= false;
    s.after = copy(v);
    steps.push(s);
    return s;
  };
  const gain = (name, src, parts, note = '', more = {}) => add({ type: 'gain', name, src, parts, note, ...more });
  const e = () => v.foe;

  if (!shifted && e().shield > 0) {
    const n = e().shield;
    e().shield = 0;
    gain('Son bouclier tombe', { kind: 'shield' }, [{ q: 'shield', n: -n, text: signed(-n) }]);
  }
  if (e().poison > 0) {
    const charges = e().poison;
    const loss = Math.min(e().hp, Math.max(1, Math.round(e().maxHp * POISON_PCT)) * charges);
    e().hp -= loss;
    e().poison -= 1;
    gain('Poison', { kind: 'poison' }, [{ q: 'foe', n: -loss, text: `${signed(-loss)} PV` }], `${charges} → ${charges - 1}`, { poison: [charges, charges - 1] });
    if (e().hp <= 0) return steps;
    if (c.phaseShift) add(phaseStep(v, run, c));
  }
  const p = e().passive;
  if (p?.kind === 'regen' && p.value > 0 && e().hp < e().maxHp) {
    const n = Math.min(e().maxHp, e().hp + Math.max(1, Math.round((e().maxHp * p.value) / 100))) - e().hp;
    e().hp += n;
    gain('Régénération', { kind: 'passive', passive: 'regen' }, [{ q: 'foe', n, text: `${signed(n)} PV` }]);
  }

  const intent = currentIntent({ enemy: e() }, run);
  const src = { kind: 'intent', intent: intent.kind };
  const name = INTENT_NAME[intent.kind] ?? 'Attaque';
  const mark = { intent };
  let taken = 0;
  switch (intent.kind) {
    case 'attack':
    case 'multiAttack': {
      const hits = intent.kind === 'multiAttack' ? Math.max(1, intent.hits ?? 1) : 1;
      const total = hits * Math.max(0, intent.value);
      const parried = Math.min(v.guard, total);
      taken = total - parried;
      add(Object.assign(hitStep(v, { name: `${name} ${hits > 1 ? `${hits} × ` : ''}${fmtNum(intent.value)}`, src, taken, parried, note: parried > 0 && taken === 0 ? 'votre Garde absorbe tout' : '' }), mark));
      break;
    }
    case 'guard':
      e().shield += intent.value;
      gain(name, src, [{ q: 'shield', n: intent.value, text: signed(intent.value) }], '', mark);
      break;
    case 'heal': {
      const n = Math.min(e().maxHp, e().hp + intent.value) - e().hp;
      e().hp += n;
      gain(name, src, n ? [{ q: 'foe', n, text: `${signed(n)} PV` }] : [], n ? '' : 'déjà au maximum', mark);
      break;
    }
    case 'enrage':
      e().strength += intent.value;
      gain(name, src, [{ q: 'force', n: intent.value, text: `${signed(intent.value)} force` }], '', mark);
      break;
    case 'curse':
      if (intent.curse && !v.pending.includes(intent.curse)) v.pending.push(intent.curse);
      gain(name, src, [{ q: 'curse', n: 1, text: CURSES[intent.curse]?.name ?? 'Malédiction' }], '', mark);
      break;
    default:
  }
  const p2 = e().passive;
  if (p2?.kind === 'vampiric' && p2.value > 0 && taken > 0) {
    const n = Math.min(e().maxHp, e().hp + Math.round((taken * p2.value) / 100)) - e().hp;
    e().hp += n;
    if (n > 0) gain('Vampirisme', { kind: 'passive', passive: 'vampiric' }, [{ q: 'foe', n, text: `${signed(n)} PV` }]);
  }
  e().turnsPlayed += 1;
  // malédictions en plus de l'intention : tirées par le moteur, lues dans ses évènements
  const said = before.filter((ev) => ev.kind === 'curse' && /^Malédiction : /.test(ev.text));
  for (const ev of said) {
    const id = curseId(ev.text.replace(/^Malédiction : /, ''));
    if (id) v.pending.push(id);
    const affix = /\)$/.test(ev.source);
    gain(affix ? 'Affixe maudit' : 'Envoûteur', affix ? { kind: 'affix' } : { kind: 'passive', passive: 'hexer' }, [{ q: 'curse', n: 1, text: CURSES[id]?.name ?? 'Malédiction' }]);
  }
  const per = AFFIXES[e().affix]?.strengthPerTurn ?? 0;
  if (per > 0) {
    e().strength += per;
    gain('Affixe enragé', { kind: 'affix' }, [{ q: 'force', n: per, text: `${signed(per)} force` }]);
  }
  e().intentIndex = c.enemy.intentIndex;
  if (v.hp <= 0) return steps;

  // la main revient au joueur
  Object.assign(v, { points: basePoints(run), mult: baseMult(run), xmult: 1, guard: 0, active: [...c.activeCurses], pending: [...c.pendingCurses] });
  add({ type: 'turn', name: 'À vous', src: { kind: 'turn' }, parts: [], note: '' });
  steps.push(...gains(v, before.filter((ev) => ev.kind === 'relic'), run));
  return steps;
}

/* ------------------------------------------------------------------ */
/* Rune, fiole : un seul temps                                         */
/* ------------------------------------------------------------------ */

/** Tout ce qui sépare deux vues, en un temps. */
export function diffStory(from, to, name, src, note = '') {
  const parts = [];
  const put = (q, n, text = signed(n)) => !same(n, 0) && parts.push({ q, n, text });
  put('points', to.points - from.points);
  put('mult', to.mult - from.mult);
  if (!same(to.xmult, from.xmult)) parts.push({ q: 'mult', x: to.xmult / from.xmult, text: `×${fmtNum(to.xmult / from.xmult)}` });
  put('hp', to.hp - from.hp, `${signed(to.hp - from.hp)} PV`);
  put('guard', to.guard - from.guard);
  put('gold', to.gold - from.gold);
  put('poison', (to.foe.poison ?? 0) - (from.foe.poison ?? 0));
  put('shield', to.foe.shield - from.foe.shield);
  put('force', to.foe.strength - from.foe.strength, `${signed(to.foe.strength - from.foe.strength)} force`);
  put('foe', to.foe.hp - from.foe.hp, `${signed(to.foe.hp - from.foe.hp)} PV`);
  return [{ type: 'gain', name, src, parts, note: parts.length ? '' : note, quiet: false, after: to }];
}

/* ------------------------------------------------------------------ */
/* Aperçu de la sélection                                              */
/* ------------------------------------------------------------------ */

/** Relique, trait ou règle qui ne parle qu'à l'encaissement (après la mise de côté). */
function atBank(ev, run) {
  if (ev.kind === 'relic') return !!RELICS[run.relics.find((r) => r.uid === ev.ref)?.defId]?.onBank;
  if (ev.kind === 'trait') return ev.xmult !== undefined;
  if (ev.kind === 'rule') return ev.source !== BIOMES[run.map?.biome]?.rule?.name;
  return ev.kind === 'curse' || ev.kind === 'bank';
}

/**
 * La sélection encaissée sur une copie de la descente (le moteur lui-même, sans hasard à cet endroit) :
 *   set      { points, mult, xmult } du tour une fois les dés mis de côté (relance ou encaissement)
 *   bonus    [{ q, text }] : ce qu'encaisser ajoute encore (reliques, dés vitrail, malédiction, cuirasse)
 *   damage   les dégâts exacts du coup
 * null si la sélection ne se joue pas.
 */
export function forecast(run) {
  const sim = structuredClone(run);
  const c = sim.combat;
  const from = viewOf(sim, c);
  bank(sim);
  const at = c.lastEvents.findIndex((e) => e.kind === 'bank');
  if (at < 0) return null;
  const events = c.lastEvents.slice(0, at);
  let cut = events.findIndex((e) => atBank(e, sim));
  if (cut < 0) cut = events.length;
  const v = copy(from);
  gains(v, events.slice(0, cut), sim);
  const set = { points: v.points, mult: v.mult, xmult: v.xmult };
  gains(v, events.slice(cut), sim);
  const bonus = [];
  if (!same(v.points, set.points)) bonus.push({ q: 'points', text: signed(v.points - set.points) });
  const halved = events.some((e) => e.text === 'Mult ÷2');
  const added = (halved ? v.mult * 2 : v.mult) - set.mult;
  if (!same(added, 0)) bonus.push({ q: 'mult', text: signed(added) });
  const x = v.xmult / set.xmult;
  if (!same(x, 1)) bonus.push({ q: 'mult', text: `×${fmtNum(x)}` });
  if (halved) bonus.push({ q: 'mult', text: '÷2' });
  return { set, bonus, damage: c.lastDamage ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Résumé de l'échange                                                 */
/* ------------------------------------------------------------------ */

/** Ce que l'ennemi a fait, en quelques mots : « vous perdez 6 PV (3 parés), poison 3 → 2 ». */
export function foeWords(steps) {
  const out = [];
  for (const s of steps) {
    if (s.type !== 'gain' || s.quiet) continue;
    const text = s.parts.map((p) => p.text).join(', ');
    switch (s.src.kind) {
      case 'poison': out.push(`poison ${s.poison.join(' → ')} (${text})`); break;
      case 'intent':
        if (s.intent.kind === 'attack' || s.intent.kind === 'multiAttack') {
          out.unshift(s.taken > 0 ? `vous perdez ${fmtNum(s.taken)} PV${s.parried > 0 ? ` (${fmtNum(s.parried)} parés)` : ''}` : s.parried > 0 ? 'coup paré par votre Garde' : 'aucun dégât');
        } else if (s.intent.kind === 'curse') out.unshift(`malédiction « ${text} »`);
        else if (s.intent.kind === 'guard') out.unshift(`bouclier ${text}`);
        else out.unshift(s.parts.length ? text : 'soin sans effet');
        break;
      case 'passive': case 'affix': out.push(s.parts[0]?.q === 'curse' ? `malédiction « ${text} »` : `${s.name.replace(/^Affixe /, '').toLowerCase()} ${text}`); break;
      default:
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* L'en-tête du tour ennemi                                            */
/* ------------------------------------------------------------------ */

// noms d'ennemis écrits sans article : le genre se lit sur le premier mot (masculin par défaut)
const FEMININE = /^(Goule|Pleureuse|Sangsue|Reliure|Gargouille|Nuée|Statue|Ombre)\b/;
const PLURAL = /^(Ronces|Jumeaux)\b/;

/** « Au tour du Rat des charniers », « de la Reine de sel », « de l’Abbé des eaux », « des Mains d’en bas ». */
export function turnOf(name) {
  if (/^Le /.test(name)) return `Au tour du ${name.slice(3)}`;
  if (/^Les /.test(name)) return `Au tour des ${name.slice(4)}`;
  if (/^(La |L’)/.test(name)) return `Au tour de ${name[0].toLowerCase()}${name.slice(1)}`;
  if (/^(Celui|Celle)/.test(name)) return `Au tour de ${name}`;
  if (PLURAL.test(name)) return `Au tour des ${name}`;
  if (/^[AEIOUHÉÈÊÂÎÔ]/i.test(name)) return `Au tour de l’${name}`;
  return `Au tour ${FEMININE.test(name) ? 'de la' : 'du'} ${name}`;
}
