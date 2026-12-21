// Catalogue de la bannière (préfixe cb-) : tout ce qui compose la bannière validée (labo-banniere.html, tour 4),
// sur une page, avec le nom, la rareté et la condition d'obtention de chaque élément.
//
// Rien n'est redessiné ici : les bannières viennent de bannerHtml (labo-banniere.js : cadres retouchés, médaillon de
// prestige, meuble en haut, sans écu, décor ni ornement), les effets de labo-effets-retenus.js (RETENUS, lus tels
// quels), les pièces et paliers de js/unlocks.js (PARTS, RULES, HEAD_UNLOCKS). La rareté suit l'échelle du BRIEF
// (Ordinaire à Légendaire) d'après la difficulté du palier (même table que labo-fonds.js) ; le prestige garde le
// rang donné à chaque habit dans labo-prestige.js.
//
// Animations : seules les bannières à l'écran (ou presque) bougent (IntersectionObserver : classe cb-still et
// setMotion du module des effets) ; prefers-reduced-motion fige tout. La page sert aussi d'écran de téléphone
// pour l'éditeur (?ecran=editeur, en iframe) ; le classement est l'écran de labo-banniere.html (?ecran=m2).
import { liveShine } from '../../js/ui/plate.js';
import { HEADS, headHtml } from '../../js/heads.js';
import { PARTS, RULES, RULE, GROUPS, HEAD_UNLOCKS } from '../../js/unlocks.js';
import { DEFS as LPR_DEFS, RANKS, statsFor, esc, f1, fixSrc } from './labo-prestige.js';
import { bannerHtml, LB_DEFS, EFX, loadEffects, primeFrames, meubleInner, ED, editorHtml, stickUnder, NOVICE } from './labo-banniere.js';
import { RULE_TIER, tierOf, RARITY, lbMedalSvg, REMOVED_FIELDS, FIELDS, tinctSwatch, loadMeubles } from './labo-banniere.js';

/* ------------------------------------------------------------------ */
/* Rareté et obtention                                                 */
/* ------------------------------------------------------------------ */

const TIERS = [null,
  { name: 'Ordinaire', roman: 'I', who: 'libre' },
  { name: 'Ouvragé', roman: 'II', who: 'les premières parties' },
  { name: 'Précieux', roman: 'III', who: 'un joueur régulier' },
  { name: 'Glorieux', roman: 'IV', who: 'un bon joueur, avec de l’effort' },
  { name: 'Légendaire', roman: 'V', who: 'une poignée de joueurs' },
];
// RULE_TIER, tierOf : table commune, dans labo-banniere.js (elle règle aussi la matière des médailles).
const RULE_AT = Object.fromEntries(RULES.map((r, i) => [r.id, i]));
/** Condition en clair, tirée du palier (« Gagner 10 parties », « Atteindre 1 000 trophées »). */
const condOf = (need) => (need ? (RULE[need]?.desc ?? need).replace(/\.$/, '') : 'Libre');
const seal = (t) => `<span class="cb-r cb-r${t}"><b>${TIERS[t].roman}</b>${TIERS[t].name}</span>`;

/** Tout ce que la page montre, pour le tableau d'obtention et les contrôles. */
const CATALOG = [];
const KINDS = {
  cadre: 'Cadre', fond: 'Fond', couleur: 'Couleur', meuble: 'Meuble', perso: 'Personnage', effet: 'Effet', prestige: 'Prestige', medaille: 'Médaille',
};

/* ------------------------------------------------------------------ */
/* Sélection : J'aime et une note                                      */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'catalogue-banniere.choix.v2';
const ITEMS = new Map();
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key, label) {
  ITEMS.set(key, label);
  const p = picks[key] ?? {};
  const open = p.like || p.note?.trim();
  return `<div class="cb-pick${open ? ' is-open' : ''}">
      <button type="button" class="cb-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(label)}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <button type="button" class="cb-notebtn" data-noteopen="${key}" aria-label="Ajouter une note : ${esc(label)}">Note</button>
      <textarea class="cb-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(label)}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
function pickText() {
  const lines = [];
  const loose = [];
  for (const [key, label] of ITEMS) {
    const p = picks[key];
    if (!p) continue;
    const line = `${label}${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Catalogue de la bannière, ce que j’aime :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#cb-tally');
  if (t) t.textContent = n ? `${n} élément${n > 1 ? 's' : ''} gardé${n > 1 ? 's' : ''}` : 'Rien de gardé pour l’instant';
  for (const b of root.querySelectorAll('.cb-pickbar .cb-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const o = e.target.closest('[data-noteopen]');
  if (o) {
    const box = o.closest('.cb-pick');
    box.classList.add('is-open');
    box.querySelector('textarea').focus();
    return;
  }
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.cb-fig')?.classList.toggle('is-liked', p.like);
  if (p.like) b.closest('.cb-pick').classList.add('is-open');
  savePicks();
  syncTally();
}
function onNote(e) {
  const t = e.target.closest('[data-note]');
  if (!t) return;
  (picks[t.dataset.note] ??= {}).note = t.value;
  savePicks();
  syncTally();
}
async function copyPicks(btn) {
  const text = pickText();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  btn.textContent = 'Copié : colle-le dans la conversation';
  setTimeout(() => (btn.textContent = 'Copier ma sélection'), 2600);
}
function downloadPicks() {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-catalogue.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Cartes                                                              */
/* ------------------------------------------------------------------ */

const look = (o) => ({ v: 1, shape: 'classique', field: 'plein', t1: 'gueules', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['tr700', 'w25', 'c-boss'], ...o });
const player = (name, head, lvl, trophies = 800) => ({ name, head, trophies, ...statsFor(lvl) });

/**
 * Une carte : le rendu, le nom, la rareté, la condition, et la sélection.
 * it : { kind, id, name, tier, cond, need, note }
 */
function card(it, media, { ban = false } = {}) {
  const key = `${it.kind}-${it.id}`;
  CATALOG.push({ ...it, key });
  const label = `${KINDS[it.kind]} ${it.name}`;
  const lk = picks[key]?.like ? ' is-liked' : '';
  return `<figure class="cb-fig${ban ? ' cb-fig-ban' : ' cb-fig-v'}${lk}" id="cb-${key}">
      <div class="cb-media${ban ? ' cb-ban' : ''}">${media}</div>
      <figcaption class="cb-cap"><h4>${esc(it.name)}</h4><p class="cb-meta">${seal(it.tier)}<span class="cb-cond">${esc(it.cond)}</span></p>${it.note ? `<p class="cb-note-t">${esc(it.note)}</p>` : ''}</figcaption>
      ${pickHtml(key, label)}
    </figure>`;
}

/* 1. La bannière annotée */
const ANNO = {
  P: player('Ysolde', 'druide', 34, 905),
  lk: look({ frame: 'bronze', field: 'damas', t1: 'gueules', t2: 'or', charge: 'soleil', ct: 'or', medals: ['tr800', 'x-hot', 'x-turn1500'] }),
};
/** Zones nommées : [nom, ce que c'est, où poser le repère (élément et point relatif)]. */
const ZONES = [
  ['Médaillon de prestige', 'L’habit du rang atteint (niveau 5 à 50), avec le niveau du joueur au centre.', '.lb-medal', [0.5, 0.5]],
  ['Personnage', 'La tête choisie, devant le fond.', '.plate-head', [0.5, 0.42]],
  ['Nom', 'Le nom du joueur, ses trophées dessous.', '.plate-name', [0.5, 0.5]],
  ['Meuble', 'Le meuble de l’ancien écu, à sa couleur, posé en haut au milieu du cadre.', '.lb-meuble > g', [0.5, 0.5]],
  ['Médailles', 'Jusqu’à 3 paliers épinglés (2 au classement).', '.plate-medals', [0.5, 0.5]],
  ['Cadre', 'Matière et ornements ; plus il est dur à obtenir, plus il est riche.', 'frame', [0.3, 0]],
  ['Fond', 'Le champ, à ses deux couleurs ; certains bougent.', '.plate-in', [0.15, 0.86]],
  ['Effet', 'Calque animé, par-dessus ou autour du cadre (ici, Lueur dorée, niveau 1).', '.plate', [0.62, 0.13]],
];
function annoHtml() {
  const fx = EFX.list.find((E) => E.id === 'lueur') ? ['lueur', 'un'] : null;
  return `<div class="cb-anno"><div class="cb-anno-ban cb-ban">${bannerHtml(ANNO.P, ANNO.lk, { fx })}</div>
      ${ZONES.map((z, i) => `<span class="cb-pin" data-zone="${i}" aria-hidden="true">${i + 1}</span>`).join('')}</div>
    <ol class="cb-legend">${ZONES.map(([n, d]) => `<li><b>${esc(n)}</b> ${esc(d)}</li>`).join('')}</ol>`;
}
function placePins() {
  const box = root?.querySelector('.cb-anno');
  if (!box) return;
  const br = box.getBoundingClientRect();
  const plate = box.querySelector('.lb-plate');
  const pr = plate.getBoundingClientRect();
  for (const pin of box.querySelectorAll('.cb-pin')) {
    const [, , sel, [fx, fy]] = ZONES[+pin.dataset.zone];
    let x;
    let y;
    if (sel === 'frame') {
      const bw = (parseFloat(getComputedStyle(plate).getPropertyValue('--bw')) * pr.width) / 100;
      x = pr.left + pr.width * fx;
      y = pr.bottom - bw / 2;
    } else {
      const el = sel === '.plate' ? plate : plate.querySelector(sel);
      if (!el) { pin.hidden = true; continue; }
      const r = el.getBoundingClientRect();
      x = r.left + r.width * fx;
      y = r.top + r.height * fy;
    }
    pin.style.left = `${f1(x - br.left)}px`;
    pin.style.top = `${f1(y - br.top)}px`;
  }
}

/* 2. Cadres */
/** Ordre dans un même rang : les cadres de même matière se suivent (Fer de braise puis Fer forgé, Or puis Royal). */
const FRAME_ORDER = ['parchemin', 'chene', 'cuir', 'bronze', 'givre', 'braise', 'fer', 'or', 'royal', 'runique'];
const FRAME_KIN = { braise: 'Fer', fer: 'Fer', or: 'Or', royal: 'Or' };
const FRAME_SAMPLES = [
  ['parchemin', 'de', 'gueules', 'plein', 'argent', 'Bertille', 'cuisinier', 6],
  ['chene', 'chope', 'or', 'tranche', 'sinople', 'Hugues', 'moine', 9],
  ['cuir', 'coeur', 'gueules', 'fasce', 'or', 'Clothilde', 'chaperon', 12],
  ['fer', 'hache', 'argent', 'pale', 'sable', 'Enguerrand', 'viking', 16],
  ['bronze', 'tour', 'or', 'ecartele', 'sinople', 'Mahaut', 'eveque', 22],
  ['givre', 'cle', 'azur', 'losange', 'argent', 'Perceval', 'archer', 27],
  ['or', 'lys', 'or', 'dore', 'gueules', 'Guenièvre', 'mage', 44],
  ['braise', 'soleil', 'or', 'damas', 'gueules', 'Ysolde', 'druide', 33],
  ['runique', 'epee', 'argent', 'etoiles', 'azur', 'Godefroy-Léon', 'chevalier', 38],
  ['royal', 'couronne', 'or', 'plein', 'pourpre', 'Aldebert', 'roi', 52],
];
const FRAME_NOTE = {
  givre: 'Nettoyé : couronne d’éclats symétrique sous la bande, pics en miroir, gemme sur la bande.',
  or: 'Retouché pour se distinguer de Royal : or mat, filet d’azur, meuble sur une rondelle d’azur.',
};
const frameTier = (id) => tierOf(PARTS.frame.find((x) => x.id === id)?.need);
function framesHtml() {
  const list = [...FRAME_SAMPLES].sort((a, b) => frameTier(a[0]) - frameTier(b[0]) || FRAME_ORDER.indexOf(a[0]) - FRAME_ORDER.indexOf(b[0]));
  return list.map(([frame, charge, ct, field, t1, name, head, lvl]) => {
    const f = PARTS.frame.find((x) => x.id === frame);
    const lk = look({ frame, charge, ct, field, t1, t2: t1 === 'or' ? 'gueules' : 'or' });
    return card({ kind: 'cadre', id: frame, name: f.label, need: f.need ?? null, tier: tierOf(f.need), cond: condOf(f.need), note: [FRAME_KIN[frame] ? `Famille ${FRAME_KIN[frame]}.` : '', FRAME_NOTE[frame] ?? ''].filter(Boolean).join(' '), fam: FRAME_KIN[frame] ?? null }, bannerHtml(player(name, head, lvl, 300 + lvl * 18), lk), { ban: true });
  }).join('');
}

/* 3. Fonds */
const FIELD_P = player('Bertille', 'cuisinier', 12, 520);
function fieldsHtml() {
  return FIELDS.map((f) => {
    const note = f.id === 'rayons' ? 'Reprend Gloire, l’ancien ornement de tête (100 parties), retiré. Les rayons tournent lentement.'
      : f.id === 'etoiles' ? 'Retravaillé, même famille que Constellations : ciel de nuit, étoiles fines, quelques-unes scintillent doucement.'
        : f.id === 'constellations' ? 'Retravaillé : le même ciel que Ciel étoilé, enrichi. Plus d’étoiles, voie lactée discrète, cinq figures reliées par des traits fins, éclat doré sur les étoiles principales, scintillement plus présent.' : '';
    return card({ kind: 'fond', id: f.id, name: f.label, need: f.need ?? null, tier: tierOf(f.need), cond: condOf(f.need), note }, bannerHtml(FIELD_P, look({ field: f.id, t1: 'azur', t2: 'or', charge: 'de', ct: 'or', medals: ['g10', 'w1', 'b1'] })), { ban: true });
  }).join('');
}

/* 4. Couleurs */
function tincturesHtml() {
  const lk = look({});
  return PARTS.tincture.map((t) => card({ kind: 'couleur', id: t.id, name: t.label, need: t.need ?? null, tier: tierOf(t.need), cond: condOf(t.need), note: t.id === 'hermine' || t.id === 'vair' ? 'Corrigé : le motif de fourrure s’affiche, en vignette comme sur la bannière.' : '' }, `<span class="cb-tinct">${tinctSwatch(t.id, lk)}</span>`)).join('');
}
/** Fourrures sur la bannière : plein et parti, pour vérifier le motif (bannières de contrôle, hors catalogue). */
const FUR_P = player('Mahaut', 'eveque', 18, 640);
function furHtml() {
  const rows = [['hermine', 'plein', 'gueules', 'Hermine, plein'], ['hermine', 'parti', 'gueules', 'Hermine parti de gueules'], ['vair', 'plein', 'or', 'Vair, plein'], ['vair', 'parti', 'gueules', 'Vair parti de gueules']];
  return `<h3 class="cb-h3">Fourrures sur la bannière <small>contrôle</small></h3><div class="cb-grid cb-grid-ban">${rows.map(([t1, field, t2, name]) => `<figure class="cb-fig cb-fig-ctl"><figcaption class="cb-cap"><h4>${esc(name)}</h4></figcaption><div class="cb-ban">${bannerHtml(FUR_P, look({ frame: 'bronze', field, t1, t2, charge: 'tour', ct: t1 === 'vair' ? 'or' : 'sable', medals: ['g25', 'b10', 'w10'] }))}</div></figure>`).join('')}</div>`;
}

/* 5. Meubles */
function chargesHtml() {
  return PARTS.charge.map((c) => {
    const inner = meubleInner(c.id, 'or');
    const media = `<span class="cb-disc">${inner ? `<svg class="cb-meuble" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>` : '<span class="cb-none">sans meuble</span>'}</span>`;
    return card({ kind: 'meuble', id: c.id, name: c.label, need: c.need ?? null, tier: tierOf(c.need), cond: condOf(c.need) }, media);
  }).join('');
}

/* 6. Personnages */
function headsHtml() {
  return HEAD_UNLOCKS.map((h) => {
    const art = HEADS.find((x) => x.id === h.id);
    return card({ kind: 'perso', id: h.id, name: h.label, need: h.need ?? null, tier: tierOf(h.need), cond: condOf(h.need) }, `<span class="cb-head">${art ? fixSrc(headHtml(h.id)) : ''}</span>`);
  }).join('');
}

/* 7. Effets, du plus facile au plus dur */
const FX_P = player('Perceval', 'archer', 26, 820);
const FX_LK = look({ frame: 'fer', field: 'plein', t1: 'sable', charge: 'cle', ct: 'argent', medals: ['tr700', 'b10', 'g50'] });
const levelsOf = (E) => E.levels ?? E.variants ?? E.items ?? [];
/** Familles d'effets, chacune avec ses niveaux dans leur ordre ; familles rangées par la rareté de leur premier niveau. */
function fxFamilies() {
  const fams = EFX.list.map((E, at) => ({ E, at, levels: levelsOf(E).map((lv, i) => ({ lv, key: String(lv.key ?? lv.id ?? i), need: lv.need ?? E.need ?? null })) }))
    .filter((F) => F.levels.length);
  const first = (F) => F.levels[0].need;
  return fams.sort((a, b) => tierOf(first(a)) - tierOf(first(b)) || (RULE_AT[first(a)] ?? 99) - (RULE_AT[first(b)] ?? 99) || a.at - b.at);
}
function effectsHtml() {
  if (!EFX.mod) return `<p class="cb-wait">Effets indisponibles : le module labo-effets-retenus.js n’a pas pu être chargé${EFX.err ? ` (${esc(EFX.err.message ?? EFX.err)})` : ''}.</p>`;
  return fxFamilies().map(({ E, levels }) => {
    const fam = E.label ?? E.name ?? E.id;
    return `<h3 class="cb-h3 cb-fam">${esc(fam)} <small>${levels.length} niveau${levels.length > 1 ? 'x' : ''}</small></h3><div class="cb-grid cb-grid-ban">${levels.map(({ lv, key, need }) => {
      const name = `${fam} · ${lv.label ?? lv.title ?? key}`;
      const where = lv.where === 'autour' ? 'Autour du cadre. ' : lv.where === 'dessus' ? 'Par-dessus la bannière. ' : '';
      return card({ kind: 'effet', id: `${E.id}-${key}`, name, need, tier: tierOf(need), cond: condOf(need), note: `${where}${lv.note ?? ''}`, fam }, bannerHtml(FX_P, FX_LK, { fx: [E.id, key] }), { ban: true });
    }).join('')}</div>`;
  }).join('');
}

/* 8. Prestige */
function prestigeHtml() {
  return [NOVICE, ...RANKS].map((R) => {
    const novice = R === NOVICE;
    const lvl = novice ? 3 : R.lvl + 2;
    const lk = look({ frame: 'bronze', field: 'plein', t1: 'azur', charge: 'lys', ct: 'or' });
    return card({ kind: 'prestige', id: R.id, name: R.name, need: null, level: novice ? 0 : R.lvl, tier: novice ? 1 : R.tier, cond: novice ? 'Avant le niveau 5' : `Niveau ${R.lvl}`, note: `Montré au niveau ${lvl}.` }, bannerHtml(player('Aldebert', 'chevalier', lvl, 400 + lvl * 16), lk), { ban: true });
  }).join('');
}

/* 9. Médailles */
/** Un exemple de palier par rang (pour la légende). */
const SAMPLE_OF = [null, null, 'g5', 'w10', 'x-crush', 'tr1000'];
const ORN = ['', 'aucun ornement', 'bord perlé, aucun ornement', 'huit lobes, ruban d’azur', 'seize pointes, ruban de gueules, un éclat', 'grande étoile, couronne, ruban pourpre, deux éclats'];
function medalLegend() {
  return `<div class="cb-mlegend" role="list">${[1, 2, 3, 4, 5].map((t) => {
    const R = RARITY[t];
    const id = SAMPLE_OF[t] ?? RULES.find((r) => tierOf(r.id) === t)?.id;
    const m = id ? lbMedalSvg(id, 'cb-medal-svg') : '<span class="cb-none">aucune médaille</span>';
    const n = RULES.filter((r) => tierOf(r.id) === t).length;
    return `<div class="cb-ml" role="listitem">${m}<p>${seal(t)}</p><p><b>${esc(R.mat)}</b><br>${esc(ORN[t])}</p><p class="cb-ml-n">${n} médaille${n > 1 ? 's' : ''}</p></div>`;
  }).join('')}</div>`;
}
/** Planche « Médailles sur la bannière » : une bannière de profil et une ligne de classement par rang, 2 médailles du rang. */
const PLANCHE_P = player('Godefroy-Léon', 'chevalier', 24, 760);
function plancheHtml() {
  const two = (t) => RULES.filter((r) => tierOf(r.id) === t).slice(-2).map((r) => r.id);
  const prof = [1, 2, 3, 4, 5].map((t) => `<figure class="cb-fig cb-fig-ctl" data-planche="${t}"><figcaption class="cb-cap"><h4>${seal(t)}</h4></figcaption><div class="cb-ban">${bannerHtml(PLANCHE_P, look({ frame: 'chene', field: 'plein', t1: 'sinople', charge: 'lys', ct: 'or', medals: two(t) }))}</div></figure>`).join('');
  const rows = [5, 4, 3, 2, 1].map((t, i) => `<li class="cb-prow" data-planche="${t}">${bannerHtml(player(['Aldebert', 'Ysolde', 'Hugues', 'Clothilde', 'Bertille'][i], ['roi', 'druide', 'moine', 'chaperon', 'cuisinier'][i], 40 - i * 7, 990 - i * 90), look({ frame: ['royal', 'or', 'givre', 'cuir', 'parchemin'][i], field: 'plein', t1: ['pourpre', 'gueules', 'azur', 'sinople', 'sable'][i], charge: 'de', ct: 'or', medals: two(t) }), { h: 68, medals: 2, rankN: i + 1, cls: 'rank-plate' })}</li>`).join('');
  return `<h3 class="cb-h3" id="cb-planche">Médailles sur la bannière <small>taille réelle</small></h3>
    <p class="cb-intro">Bannière de profil (3 emplacements, 2 médailles du rang) puis lignes de classement (2 médailles agrandies), à la largeur d’un téléphone.</p>
    <div class="cb-planche"><div class="cb-planche-prof">${prof}</div><ol class="cb-planche-rank">${rows}</ol></div>`;
}
function medalsHtml() {
  return `${medalLegend()}${plancheHtml()}${GROUPS.map(([g, title]) => {
    const list = RULES.filter((r) => r.group === g);
    return `<h3 class="cb-h3">${esc(title)} <small>${list.length}</small></h3><div class="cb-grid cb-grid-v">${list.map((r) => card({ kind: 'medaille', id: r.id, name: r.label, need: r.id, tier: tierOf(r.id), cond: condOf(r.id) }, `<span class="cb-medal">${lbMedalSvg(r.id, 'cb-medal-svg')}</span>`)).join('')}</div>`;
  }).join('')}`;
}

/* 10. Écrans */
const BEZEL = 10;
function phoneHtml(src, title, w = 375, h = 740) {
  return `<div class="lb-phone-box" data-w="${w + BEZEL * 2}" data-h="${h + BEZEL * 2}"><div class="lb-phone" style="width:${w + BEZEL * 2}px;height:${h + BEZEL * 2}px">
      <iframe src="${src}" width="${w}" height="${h}" title="${esc(title)}" loading="lazy"></iframe></div></div>`;
}
function screensHtml() {
  const fig = (key, name, line, src) => {
    ITEMS.set(key, name);
    return `<figure class="cb-fig cb-fig-scr${picks[key]?.like ? ' is-liked' : ''}"><figcaption class="cb-cap"><h4>${esc(name)}</h4><p class="cb-note-t">${esc(line)}</p></figcaption>${phoneHtml(src, name)}${pickHtml(key, name)}</figure>`;
  };
  return `<div class="cb-screens">
    ${fig('ecran-editeur', 'Éditeur « Ma bannière »', 'Téléphone de 375 × 740. L’aperçu et la barre des rubriques (le .seg du jeu) restent collés en haut ; huit rubriques, sans ornement.', './catalogue-banniere.html?ecran=editeur')}
    ${fig('ecran-classement', 'Classement', 'Téléphone de 375 × 740. Bannières de 300 × 68, 2 médailles agrandies, numéro de rang par-dessus le cadre.', './labo-banniere.html?ecran=m2')}
  </div>`;
}

/* 11. Tableau d'obtention */
function tableHtml() {
  const blocks = [1, 2, 3, 4, 5].map((t) => {
    const KO = Object.keys(KINDS);
    const list = CATALOG.filter((x) => x.tier === t).sort((a, b) => KO.indexOf(a.kind) - KO.indexOf(b.kind) || CATALOG.indexOf(a) - CATALOG.indexOf(b));
    const rows = list.map((x) => `<tr data-kind="${x.kind}"><td>${esc(KINDS[x.kind])}${x.fam ? ` <small>${esc(x.fam)}</small>` : ''}</td><td><a href="#cb-${x.key}">${esc(x.name)}</a></td><td>${esc(x.cond)}</td></tr>`).join('');
    return `<section class="cb-tier"><h3 class="cb-h3">${seal(t)} <small>${list.length} élément${list.length > 1 ? 's' : ''}, ${esc(TIERS[t].who)}</small></h3>
      <div class="cb-tablewrap"><table class="cb-table"><thead><tr><th scope="col">Sorte</th><th scope="col">Élément</th><th scope="col">Condition</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }).join('');
  // paliers qui débloquent des éléments de sortes différentes (la médaille du palier mise à part : chaque palier est
  // aussi sa propre médaille ; le prestige dépend du niveau, pas d'un palier)
  const by = new Map();
  for (const x of CATALOG) if (x.need && x.kind !== 'medaille') (by.get(x.need) ?? by.set(x.need, []).get(x.need)).push(x);
  const reused = [...by].filter(([, xs]) => new Set(xs.map((x) => x.kind)).size > 1).sort((a, b) => tierOf(b[0]) - tierOf(a[0]) || RULE_AT[a[0]] - RULE_AT[b[0]]);
  const reuse = reused.length
    ? `<div class="cb-tablewrap"><table class="cb-table cb-reuse"><thead><tr><th scope="col">Palier</th><th scope="col">Rareté</th><th scope="col">Débloque</th></tr></thead><tbody>${reused.map(([need, xs]) => `<tr><td>${esc(condOf(need))}</td><td>${seal(tierOf(need))}</td><td>${xs.map((x) => `${esc(KINDS[x.kind])} ${esc(x.name)}`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="cb-intro">Aucun palier n’est partagé entre deux sortes d’éléments.</p>';
  // fonds retirés : paliers que plus rien ne débloque (la médaille du palier mise à part)
  const removed = PARTS.field.filter((f) => REMOVED_FIELDS.has(f.id));
  const freed = removed.filter((f) => f.need && !CATALOG.some((x) => x.need === f.need && x.kind !== 'medaille'));
  const kept = removed.filter((f) => f.need && !freed.includes(f));
  const gone = `<h3 class="cb-h3" id="cb-freed">Fonds retirés <small>${removed.length}</small></h3>
    <p class="cb-intro">${removed.map((f) => esc(f.label)).join(', ')} : retirés du catalogue, de l’éditeur et de ce tableau. <b>${freed.length} palier${freed.length > 1 ? 's' : ''} libéré${freed.length > 1 ? 's' : ''}</b> (plus rien d’autre que leur médaille) : ${freed.map((f) => `${esc(condOf(f.need))} (ancien ${esc(f.label)})`).join(', ')}. ${kept.length ? `Toujours pris : ${kept.map((f) => `${esc(condOf(f.need))} (${CATALOG.filter((x) => x.need === f.need && x.kind !== 'medaille').map((x) => `${esc(KINDS[x.kind])} ${esc(x.name)}`).join(', ')})`).join(' ; ')}.` : ''}</p>`;
  window.cbFreed = { removed: removed.map((f) => f.id), freed: freed.map((f) => f.need), kept: kept.map((f) => f.need) };
  return `${blocks}${gone}<h3 class="cb-h3" id="cb-reuse">Paliers réutilisés par plusieurs sortes d’éléments <small>${reused.length}</small></h3>
    <p class="cb-intro">Un même palier débloque à la fois des éléments de sortes différentes. Ce n’est pas corrigé ici, seulement signalé. La médaille du palier n’est pas comptée : chaque palier est aussi sa propre médaille.</p>${reuse}`;
}

/* 12. Encore à trancher */
const norm = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
function openHtml() {
  // doublons de noms entre sortes, calculés sur ce que la page montre (les médailles comprises)
  const names = new Map();
  for (const x of CATALOG) {
    const n = norm(x.kind === 'effet' ? x.name.split(' · ')[0] : x.name);
    (names.get(n) ?? names.set(n, []).get(n)).push(x);
  }
  const dups = [...names].filter(([, xs]) => new Set(xs.map((x) => x.kind)).size > 1)
    .map(([, xs]) => [...new Map(xs.map((x) => [x.kind, x])).values()].map((x) => `${KINDS[x.kind]} « ${x.kind === 'effet' ? x.name.split(' · ')[0] : x.name} »`).join(' et '));
  return `<ul class="cb-open">
    <li><b>La limite du pseudo</b> (14 caractères proposés dans le premier labo). <span>Toujours ouverte : le jeu garde 18 caractères à la création (js/elo.js, js/ui/me.js, js/ui/setup.js) et 24 au renommage (js/ui/profile.js) ; aucune décision dans les fichiers de sélection.</span></li>
    <li><b>La mise en page du profil</b> : statistiques en premier, exploits seulement sur son propre profil. <span>Toujours ouverte : js/ui/profile.js ouvre encore sur Exploits (Exploits, Statistiques, Armoiries), pour tous les profils ; aucune décision notée.</span></li>
    <li><b>Les trois fonds étoilés</b> trop semblables : Ciel étoilé, Constellations, Firmament. <span>Réglée dans le labo : Firmament retiré ; Ciel étoilé et Constellations retravaillés en une même famille (copie locale), Constellations étant le degré le plus riche. Reste à reporter dans js/ui/fields.js.</span></li>
    <li><b>Les doublons de noms</b>. <span>${dups.length ? `Toujours ouverte, ${dups.length} doublon${dups.length > 1 ? 's' : ''} entre sortes d’éléments : ${dups.map(esc).join(' ; ')}.` : 'Réglée : aucun nom n’est porté par deux sortes d’éléments.'}</span></li>
  </ul>`;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const SECTIONS = [
  ['annotee', 'La bannière'], ['cadres', 'Cadres'], ['fonds', 'Fonds'], ['couleurs', 'Couleurs'], ['meubles', 'Meubles'],
  ['personnages', 'Personnages'], ['effets', 'Effets'], ['prestige', 'Prestige'], ['medailles', 'Médailles'], ['ecrans', 'Écrans'],
  ['obtention', 'Obtention'], ['a-trancher', 'À trancher'],
];
function sec(id, title, intro, body) {
  return `<section class="cb-sec" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${title}</h2>${intro ? `<p class="cb-intro">${intro}</p>` : ''}${body}</section>`;
}
function pageHtml() {
  CATALOG.length = 0;
  const frames = framesHtml();
  const fields = fieldsHtml();
  const tinct = tincturesHtml();
  const charges = chargesHtml();
  const heads = headsHtml();
  const fx = effectsHtml();
  const prest = prestigeHtml();
  const medals = medalsHtml();
  const count = (k) => CATALOG.filter((x) => x.kind === k).length;
  return `${LPR_DEFS}${LB_DEFS}
  <header class="cb-head">
    <h1>Catalogue de la bannière</h1>
    <p>Tout ce qui compose la bannière validée, tel qu’elle sera dans le jeu : chaque élément avec son nom, sa rareté et sa condition d’obtention, tirée des paliers du jeu. Plus d’écu, de décor ni d’ornement de tête.</p>
    <p class="cb-scale">${[1, 2, 3, 4, 5].map(seal).join('')}</p>
  </header>
  <nav class="cb-nav" aria-label="Sections">${SECTIONS.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>

  ${sec('annotee', 'La bannière annotée', 'Une bannière de 300 × 80 et ses zones.', annoHtml())}
  ${sec('cadres', `Cadres <small>${count('cadre')}</small>`, 'Rangés par rareté, de l’Ordinaire au Légendaire ; les cadres de même matière se suivent (Fer de braise et Fer forgé, Or et Royal). Le meuble est posé en haut, sur le support propre au cadre.', `<div class="cb-grid cb-grid-ban">${frames}</div>`)}
  ${sec('fonds', `Fonds <small>${count('fond')}</small>`, 'Les champs retenus, sur la même bannière (azur et or, cadre de parchemin). Chevron, Bordure, Ondé, Croix et Firmament sont retirés. Gloire est fondu dans le fond Rayonnant, qui tourne.', `<div class="cb-grid cb-grid-ban">${fields}</div>`)}
  ${sec('couleurs', `Couleurs <small>${count('couleur')}</small>`, 'Les émaux : métaux, couleurs et fourrures. Ils servent au fond et au meuble.', `<div class="cb-grid cb-grid-v">${tinct}</div>${furHtml()}`)}
  ${sec('meubles', `Meubles <small>${count('meuble')}</small>`, 'Montrés en or ; le joueur choisit leur couleur.', `<div class="cb-grid cb-grid-v">${charges}</div>`)}
  ${sec('personnages', `Personnages <small>${count('perso')}</small>`, '', `<div class="cb-grid cb-grid-v">${heads}</div>`)}
  ${sec('effets', `Effets <small>${count('effet')}</small>`, 'Une famille par bloc, ses niveaux dans l’ordre ; les familles vont de la plus facile à la plus dure, d’après leur premier niveau. Seules les bannières à l’écran s’animent.', fx)}
  ${sec('prestige', `Prestige <small>${count('prestige')}</small>`, 'Le médaillon de gauche suit le niveau du joueur ; il porte le niveau au centre. Même joueur, même cadre : seul le niveau change.', `<div class="cb-grid cb-grid-ban">${prest}</div>`)}
  ${sec('medailles', `Médailles <small>${count('medaille')}</small>`, 'Chaque palier est une médaille, qu’on peut épingler sous sa bannière (3 au plus, 2 au classement). Sa rareté décide de tout : matière, forme, ornements, éclat ; les sceaux de rareté de la page reprennent les mêmes couleurs. Seule l’icône dit le palier. Rien n’est animé.', medals)}
  ${sec('ecrans', 'Écrans', '', screensHtml())}
  ${sec('obtention', 'Tableau d’obtention', `${CATALOG.length} éléments, rangés par rareté.`, tableHtml())}
  ${sec('a-trancher', 'Encore à trancher', 'Questions restées ouvertes depuis le premier labo, vérifiées dans les fichiers.', openHtml())}

  <div class="cb-pickbar" role="region" aria-label="Ma sélection">
    <span id="cb-tally" class="cb-tally" aria-live="polite"></span>
    <button class="cb-btn cb-btn-main" type="button" id="cb-copy">Copier ma sélection</button>
    <button class="cb-btn" type="button" id="cb-dl">Télécharger</button>
  </div>`;
}

function fitPhones() {
  for (const box of root.querySelectorAll('.lb-phone-box')) {
    const w = +box.dataset.w;
    const h = +box.dataset.h;
    const k = Math.min(1, box.parentElement.clientWidth / w);
    box.style.width = `${f1(w * k)}px`;
    box.style.height = `${f1(h * k)}px`;
    box.firstElementChild.style.transform = `scale(${k})`;
  }
}

/** Seules les bannières visibles (à 100 px près) s'animent ; en mouvement réduit, rien ne bouge. */
function watchMotion(el, reduce) {
  const bans = [...el.querySelectorAll('.cb-ban')];
  const set = (b, on) => {
    b.classList.toggle('cb-still', !on);
    EFX.mod?.setMotion?.(b, on);
  };
  for (const b of bans) set(b, false);
  if (!('IntersectionObserver' in window)) { for (const b of bans) set(b, !reduce?.matches); return; }
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      seen.set(en.target, en.isIntersecting);
      set(en.target, en.isIntersecting && !reduce?.matches);
    }
  }, { rootMargin: '100px 0px' });
  for (const b of bans) io.observe(b);
  reduce?.addEventListener?.('change', () => { for (const b of bans) set(b, !!seen.get(b) && !reduce.matches); });
}

export async function mount(el) {
  const mode = new URLSearchParams(location.search).get('ecran');
  if (mode === 'editeur') return mountEditor(el);
  root = el;
  await loadEffects();
  await loadMeubles();
  primeFrames();
  el.innerHTML = pageHtml();
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  liveShine(!reduce?.matches);
  reduce?.addEventListener?.('change', () => liveShine(!reduce.matches));
  watchMotion(el, reduce);
  fitPhones();
  placePins();
  document.fonts?.ready.then(placePins);
  if ('ResizeObserver' in window) {
    new ResizeObserver(fitPhones).observe(el);
    new ResizeObserver(placePins).observe(el.querySelector('.cb-anno'));
  }
  el.addEventListener('click', onPick);
  el.addEventListener('input', onNote);
  el.querySelector('#cb-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#cb-dl').addEventListener('click', downloadPicks);
  syncTally();
  window.cbCatalog = CATALOG;
}

/* ------------------------------------------------------------------ */
/* Écran de téléphone : l'éditeur validé (iframe, ?ecran=editeur)      */
/* ------------------------------------------------------------------ */

function renderEditor(box) {
  const sc = box.querySelector('.lb-ed-scroll');
  const y = sc.scrollTop;
  const navX = box.querySelector('.lb-ed-nav')?.scrollLeft ?? 0;
  box.querySelector('.lb-ed-in').innerHTML = editorHtml('phone');
  sc.scrollTop = y;
  const nav = box.querySelector('.lb-ed-nav');
  if (nav) nav.scrollLeft = navX;
  stickUnder(box);
}
/** Même logique que l'éditeur de labo-banniere.js (onEditor), sur l'état partagé ED. */
function onEditor(e, box) {
  const tb = e.target.closest('[data-edtab]');
  if (tb) {
    ED.tabs.phone = tb.dataset.edtab;
    renderEditor(box);
    return;
  }
  const b = e.target.closest('[data-ed]');
  if (!b || b.disabled) return;
  const { ed: kind, v } = b.dataset;
  if (kind === 'head') ED.head = v;
  else if (kind === 'rank') ED.rank = v;
  else if (kind === 'fx') ED.fx = v ? v.split('|') : null;
  else if (kind === 'medal') {
    const m = ED.look.medals.filter((x) => x !== v);
    ED.look = { ...ED.look, medals: m.length === ED.look.medals.length ? [...m, v].slice(-3) : m };
  } else ED.look = { ...ED.look, [kind]: v };
  renderEditor(box);
}
async function mountEditor(el) {
  document.body.classList.add('cb-scr-body');
  document.documentElement.classList.add('cb-scr-html');
  el.className = 'cb-scr-root';
  await loadEffects();
  await loadMeubles();
  primeFrames();
  el.innerHTML = `${LPR_DEFS}${LB_DEFS}<div class="lb-edwin cb-edwin" data-editor="phone"><div class="lb-ed-head"><h3>Ma bannière</h3></div><div class="lb-ed-scroll"><div class="lb-ed-in"></div></div></div>`;
  const box = el.querySelector('[data-editor]');
  renderEditor(box);
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motion = () => {
    liveShine(!reduce?.matches);
    EFX.mod?.setMotion?.(el, !reduce?.matches);
  };
  motion();
  reduce?.addEventListener?.('change', motion);
  box.addEventListener('click', (e) => onEditor(e, box));
}
