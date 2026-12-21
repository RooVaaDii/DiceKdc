// Labo « Classement et profil » : maquettes dans des écrans de téléphone (375 × 740, et 320 pour le classement),
// avec les vraies pièces du jeu (plateHtml, headHtml, statsHtml, catalogue de js/unlocks.js) et les styles réels
// chargés par la coquille. Les propositions sont des surcharges CSS préfixées lp-, prêtes à être portées dans
// css/profile.css (bannière fine du classement) et dans js/ui/profile.js (page profil, fenêtre « Ma bannière »).
import { plateHtml, partPreview } from '../../js/ui/plate.js';
import { headHtml, headGridHtml, HEADS } from '../../js/heads.js';
import * as U from '../../js/unlocks.js';
import { medalSvg } from '../../js/ui/arms.js';
import { icon } from '../../js/ui/icons.js';
import { statsHtml } from '../../js/ui/ranking.js';
import { FX_LIST, fxOverlay, fxThumb } from './labo-cadres.js';

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const IMG = new URL('../../img/', import.meta.url).href;
/** Les images du jeu sont en chemin relatif à la racine : depuis docs/profil, on les rattache. */
const fixImg = (html) => html.replace(/src="img\//g, `src="${IMG}`);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
const plural = (n, w) => `${fmt(n)} ${w}${Math.abs(n) > 1 ? 's' : ''}`;
const r1 = (x) => Math.round(x * 10) / 10;
const pct = (x) => `${x > 0 ? '+' : ''}${Math.round(x * 100)} %`;
const chevron = '<svg class="lp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Limite de pseudo proposée (caractères), justifiée par les mesures de measure() (tableau affiché dans la page). */
const NAME_MAX = 14;

/* ------------------------------------------------------------------ */
/* Données d'exemple                                                   */
/* ------------------------------------------------------------------ */

const look = (o) => ({ ...U.DEFAULT_LOOK, medals: [], ...o });
/** Joueurs du classement : noms courts, moyens et longs ; le premier est le pire cas (24 caractères, 3 médailles, 4 chiffres). */
const PLAYERS = [
  { name: 'Marguerite de Montfaucon', head: 'eveque', trophies: 1248, games: 212, wins: 118, unlocks: U.RULES.map((r) => r.id),
    look: look({ shape: 'echancre', field: 'firmament', t1: 'azur', t2: 'or', charge: 'couronne', frame: 'royal', crown: 'couronne', fx: 'eclairs', medals: ['tr1000', 'x-turn3000', 'c-heroic'] }) },
  { name: 'Bertrand-Guillaume', head: 'barbare', trophies: 1036, games: 164, wins: 80, unlocks: [],
    look: look({ field: 'vitrail', t1: 'pourpre', t2: 'or', charge: 'croissant', frame: 'runique', fx: 'arcane', medals: ['c-won', 'w50', 'x-powers5'] }) },
  { name: 'Aliénor', head: 'roi', trophies: 987, games: 140, wins: 71, unlocks: [],
    look: look({ field: 'dore', t1: 'or', t2: 'gueules', charge: 'lys', ct: 'gueules', frame: 'or', crown: 'lauriers', fx: 'sceaux', medals: ['tr800', 'w50'] }) },
  { name: 'Perceval', head: 'viking', trophies: 842, games: 120, wins: 58, unlocks: [],
    look: look({ field: 'gironne', t1: 'sable', t2: 'gueules', charge: 'hache', frame: 'braise', decor: 'dragon', fx: 'braises', medals: ['c-boss', 'x-hot', 'tr700'] }) },
  { name: 'Mathilde', head: 'mage', trophies: 760, games: 98, wins: 41, unlocks: [],
    look: look({ field: 'etoiles', t1: 'azur', t2: 'argent', charge: 'etoile', ct: 'argent', frame: 'givre', decor: 'lune', medals: ['c-act'] }) },
  { name: 'Zoé', head: 'pirate', trophies: 655, games: 77, wins: 30, unlocks: [],
    look: look({ field: 'echiquete', t1: 'sinople', t2: 'or', charge: 'cle', frame: 'fer', medals: ['x-streak3', 'b1'] }) },
  { name: 'Enguerrand', head: 'chevalier', trophies: 590, games: 61, wins: 25, unlocks: [],
    look: look({ field: 'tranche', t1: 'gueules', t2: 'argent', charge: 'epee', ct: 'argent', frame: 'bronze', decor: 'chateau', medals: ['g25'] }) },
  { name: 'Hugo', head: 'cuisinier', trophies: 412, games: 34, wins: 12, unlocks: [],
    look: look({ field: 'cercle', t1: 'azur', t2: 'or', charge: 'chope', frame: 'cuir', medals: ['w1'] }) },
  { name: 'Jeanne-Marie', head: 'chaperon', trophies: 338, games: 15, wins: 4, unlocks: [], look: look({ frame: 'chene', field: 'parti' }) },
  { name: 'Lou', head: 'moine', trophies: 300, games: 3, wins: 0, unlocks: [], look: look({}) },
];
const HEAD_OF = Object.fromEntries(PLAYERS.map((p) => [p.name, p.head]));

/** Le joueur de l'appareil (« moi ») : paliers calculés d'après des chiffres plausibles, apparence faite de pièces débloquées. */
const ME_FACTS = { peak: 760, games: 96, wins: 44, botWins: 12, botsBeaten: 2, powersWins: 3, bestTurn: 1350, hot: 11, cleanWins: 0, streak: 3, bigWins: 0, crushWins: 0, tdb: 2, fion: 1, 'c-fight': 1 };
const ME = {
  id: 'me', name: 'Gauvain', head: 'roi', trophies: 742, games: 96, wins: 44, unlocks: U.unlockedOf(ME_FACTS),
  look: look({ shape: 'francais', field: 'damas', t1: 'azur', t2: 'or', charge: 'epee', ct: 'or', frame: 'braise', decor: 'cathedrale', fx: 'poussiere', medals: ['x-streak3', 'w10', 'tr700'] }),
};
HEAD_OF[ME.name] = ME.head;
const OTHER = PLAYERS[2];

/** Fiche de statistiques d'exemple (même forme que GET /api/profiles/:id/stats). */
function statsData(seed) {
  let x = seed;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  let t = 480;
  const history = Array.from({ length: 34 }, () => ({ after: (t = Math.max(300, Math.round(t + (rnd() - 0.38) * 46))) }));
  return {
    games: 96, wins: 44, avgRank: 1.8, avgScore: 7420, bestScore: 12850, history,
    form: ['V', 'D', 'V', 'V', 'D', 'V', 'V', 'V', 'D', 'V'], streak: { n: 1, win: true },
    style: {
      style: { label: 'Téméraire', line: 'Relance tant que la main est chaude, quitte à tout perdre.', tags: ['Chasseur de mains pleines', 'Rarement à vide'] },
      leftAtBank: 1.8, perTurn: 412, avgBank: 655, bestTurn: 2350, farkleRate: 0.21, rerollsPerTurn: 2.4, games: 88, turns: 1630, hotPerGame: 0.8,
      oral: { tdb: 7, tdbHit: 3, fion: 4, fionHit: 5, fionWrong: 1 },
    },
    rivals: [
      { name: 'Perceval', games: 34, won: 18, lost: 16 },
      { name: 'Mathilde', games: 21, won: 9, lost: 12 },
      { name: 'Hector', bot: true, games: 20, won: 14, lost: 6 },
    ],
    modes: { classic: 74, powers: 22 },
  };
}
const core = { esc, fmt, plural, ico: icon, headOf: (n) => HEAD_OF[n] ?? 'chevalier' };

/* ------------------------------------------------------------------ */
/* Cadres de présentation                                              */
/* ------------------------------------------------------------------ */

/** Téléphone : écran de w × h (logique), mis à l'échelle s'il manque de place (fit). */
const phone = (inner, { w = 375, h = 740, cls = '' } = {}) =>
  `<div class="lp-fit" data-w="${w + 16}"><div class="lp-fit-in"><div class="lp-phone ${cls}" style="--sw:${w}px;--sh:${h}px"><div class="lp-screen">${inner}</div></div></div></div>`;
const figure = (body, title, text, { tag = '', wide = false } = {}) =>
  `<figure class="lp-fig${wide ? ' lp-fig-wide' : ''}">${body}<figcaption>${tag ? `<span class="lp-tag lp-tag-${tag}">${tag === 'now' ? 'Aujourd’hui' : 'Proposé'}</span>` : ''}<b>${title}</b><p>${text}</p></figcaption></figure>`;

/* ------------------------------------------------------------------ */
/* Classement                                                          */
/* ------------------------------------------------------------------ */

const rankTabs = () =>
  `<div class="seg rank-tabs" role="tablist">${[['Trophées', true], ['Parties'], ['En cours'], ['Habitués']]
    .map(([l, on]) => `<button type="button" role="tab" aria-selected="${!!on}" tabindex="-1">${l}</button>`)
    .join('')}</div>`;
/** Bannière du jeu, mais avec les effets proposés (partie Cadres et effets) : les anciens tournaient en boules autour du cadre. */
const plateOf = (p, o = {}) => {
  const fx = p.look.fx;
  let html = plateHtml({ ...p, head: p.head }, { ...p.look, fx: 'aucun' }, { ...o, fx: false });
  if (fx && fx !== 'aucun' && o.fx !== false && !o.mini) html = html.replace(/<\/div>\s*$/, `${fxOverlay(fx, !!o.slim)}</div>`);
  return fixImg(html);
};

/** Rangées d'aujourd'hui (js/ui/ranking.js : trophies). */
function nowRows(list) {
  return `<ol class="rk-list troph-list">${list
    .map((p, k) => `<li class="troph-row is-plate"><div class="tr-slide"><span class="tr-pos">${k + 1}</span>
      <button class="tr-plate" type="button" aria-label="Fiche de ${esc(p.name)} : ${fmt(p.trophies)} trophées">${plateOf(p, { slim: true, cls: 'rank-plate' })}</button></div></li>`)
    .join('')}</ol>`;
}
/** Rangées proposées : liste pleine largeur, marge de l'effet prise dans la rangée, rang posé dans cette marge. */
function newRows(list, v) {
  return `<ol class="rk-list lp-rk-list">${list
    .map((p, k) => `<li class="lp-row"><button class="tr-plate" type="button" aria-label="Fiche de ${esc(p.name)} : ${fmt(p.trophies)} trophées">${plateOf(p, { slim: true, cls: `rank-plate lp-slim lp-slim-${v}` })}</button><span class="lp-pos" aria-hidden="true">${k + 1}</span></li>`)
    .join('')}</ol>`;
}
const rankScreen = (rows) => `<div class="lp-scroll"><div class="pane"><h2 class="pane-title">Classement</h2>${rankTabs()}${rows}</div></div>`;

function rankingSection() {
  const list = PLAYERS;
  return `<section class="lp-sec" aria-labelledby="lp-h-rank">
    <h3 class="lp-h" id="lp-h-rank">Classement</h3>
    <p class="lp-lead">Les dix mêmes joueurs, dans le même ordre. En tête, le pire cas : un nom de 24 caractères (permis aujourd’hui par le renommage), trois médailles et 1&nbsp;248 trophées.</p>
    <div class="lp-gal">
      ${figure(phone(rankScreen(nowRows(list))), 'Classement actuel, à 375 px', 'Bannière de 300 px sur 52. Les médailles finissent à 94 % de la largeur, sous le ruban du niveau. Un nom long rétrécit jusqu’à devenir illisible (mesures plus bas).', { tag: 'now' })}
      ${figure(phone(rankScreen(newRows(list, 'a'))), 'Variante A : plus large, médailles dans un plateau', '<span data-lp-gain="a375">Bannière plus large</span>. Le rang passe dans la marge de l’effet, la liste prend toute la largeur. Les médailles sont posées dans un plateau creusé, avec 8 % d’air à droite. Le nom ne descend plus sous 4,8 % de la bannière : au-delà, il est coupé, d’où la limite de pseudo.', { tag: 'new' })}
      ${figure(phone(rankScreen(newRows(list, 'b'))), 'Variante B : plus large et plus haute', 'Même rangée que A, avec un gabarit de 300 × 57 au lieu de 300 × 52. <span data-lp-gain="b375">Plus large et plus haute</span>. Le buste grandit un peu. À porter dans plate.js : la bannière fine passe de H = 52 à H = 57 (ici, le cadre de 52 est étiré).', { tag: 'new' })}
      ${figure(phone(rankScreen(newRows(list, 'a')), { w: 320 }), 'Variante A sur un écran de 320 px', 'Le plus petit écran visé. <span data-lp-gain="a320">Même gain en proportion</span>. La bannière est proportionnelle : la limite de pseudo tient ici comme à 375 px.', { tag: 'new' })}
    </div>
    <div class="lp-measures" aria-live="polite"><h4 class="lp-h4">Place du nom, mesurée</h4><p class="lp-wait">Mesure en cours…</p></div>
    <div class="lp-measure" aria-hidden="true"></div>
  </section>`;
}

/** Mesures réelles (polices chargées) : place du nom, taille du nom, longueur qui tient, air à droite des médailles. */
const SAMPLES = {
  // vrais noms longs, avec traits d'union, espaces et lettres larges (m, w, M, W)
  names: ['Marguerite-Anne de Valois', 'Wolfgang Mommsen', 'Maximilien-Wolfram', 'Guillaume-Henri', 'Marie-Madeleine', 'Jean-Christophe', 'Enguerrand de Montfaucon', 'Wilhelmine Moor', 'Bertrand-Guillaume', 'Mathilde-Amélie', 'Morwenna Wimmer', 'Barthélemy-Jean'],
  caps: 'MARGUERITE DE MONTFAUCON',
};
/** Longueur N la plus grande telle que chaque nom, coupé à N caractères, tient dans width (police à px). */
function fits(names, px, family, width) {
  const ctx = fits.ctx ?? (fits.ctx = document.createElement('canvas').getContext('2d'));
  ctx.font = `800 ${px}px ${family}`;
  let n = 0;
  for (let k = 1; k <= 30; k++) {
    if (names.every((s) => ctx.measureText(s.slice(0, k)).width <= width)) n = k;
    else break;
  }
  return n;
}
async function measure(root) {
  const box = root.querySelector('.lp-measure');
  const out = root.querySelector('.lp-measures');
  if (!box || !out) return;
  try {
    await document.fonts.load('800 20px "Taverne Fraktur"');
  } catch {}
  await document.fonts.ready;
  const worst = PLAYERS[0];
  const rows = [];
  for (const S of [320, 375, 393]) {
    const row = { S };
    for (const lay of ['now', 'a', 'b']) {
      const scr = document.createElement('div');
      scr.className = 'lp-screen lp-mscreen';
      scr.style.width = `${S}px`;
      scr.innerHTML = rankScreen(lay === 'now' ? nowRows([worst]) : newRows([worst], lay));
      box.append(scr);
      const pl = scr.querySelector('.plate');
      const nm = scr.querySelector('.plate-name');
      const md = scr.querySelector('.plate-medals');
      const lv = scr.querySelector('.plate-lvl');
      const pr = pl.getBoundingClientRect();
      const mr = md.getBoundingClientRect();
      const lr = lv.getBoundingClientRect();
      const cs = getComputedStyle(nm);
      const W = pr.width;
      const fam = cs.fontFamily;
      const m = { W: r1(W), H: r1(pr.height), name: r1(nm.clientWidth), font: r1(parseFloat(cs.fontSize)), cut: nm.scrollWidth > nm.clientWidth + 0.5, air: r1(pr.right - mr.right), airPct: r1(((pr.right - mr.right) / W) * 100), overlap: r1(Math.max(0, lr.bottom - mr.top)) };
      if (lay === 'now') {
        // aujourd'hui : pas de plancher, le nom rétrécit (min(5,6cqw, 52cqw / n)) ; taille à 18 et à 24 caractères
        m.f18 = r1(Math.min(0.056 * W, (0.52 * W) / 18));
        m.f24 = r1(Math.min(0.056 * W, (0.52 * W) / 24));
      } else {
        const floor = 0.048 * W;
        m.floor = r1(floor);
        m.all = fits(SAMPLES.names, floor, fam, nm.clientWidth);
        m.caps = fits([SAMPLES.caps], floor, fam, nm.clientWidth);
        // à la limite proposée : les noms qui tiennent, et ceux qui perdent leur dernière lettre
        m.miss = SAMPLES.names.filter((n) => fits([n.slice(0, NAME_MAX)], floor, fam, nm.clientWidth) < Math.min(n.length, NAME_MAX));
        m.ok = SAMPLES.names.length - m.miss.length;
      }
      row[lay] = m;
      scr.remove();
    }
    rows.push(row);
  }
  const gain = (r, v) => `${fmt(r1(r[v].W - r.now.W))} px de plus en largeur (${pct(r[v].W / r.now.W - 1)}) et ${fmt(r1(r[v].H - r.now.H))} px de plus en hauteur (${pct(r[v].H / r.now.H - 1)})`;
  const by = Object.fromEntries(rows.map((r) => [r.S, r]));
  const put = (k, txt) => root.querySelectorAll(`[data-lp-gain="${k}"]`).forEach((e) => (e.textContent = txt));
  put('a375', `À 375 px : ${gain(by[375], 'a')}, soit ${fmt(by[375].a.W)} × ${fmt(by[375].a.H)} au lieu de ${fmt(by[375].now.W)} × ${fmt(by[375].now.H)}`);
  put('b375', `À 375 px : ${gain(by[375], 'b')}, soit ${fmt(by[375].b.W)} × ${fmt(by[375].b.H)}`);
  put('a320', `${gain(by[320], 'a')}, soit ${fmt(by[320].a.W)} × ${fmt(by[320].a.H)} au lieu de ${fmt(by[320].now.W)} × ${fmt(by[320].now.H)}`);
  out.dataset.limit = String(NAME_MAX);
  out.dataset.json = JSON.stringify(rows);
  out.innerHTML = `<h4 class="lp-h4">Place du nom, mesurée</h4>
    <p class="lp-lead">Mesuré dans cette page avec la vraie police (Taverne Fraktur, à la plus petite taille permise), sur la rangée du pire cas : nom de 24 caractères, trois médailles, 1&nbsp;248 trophées. Le trophée et ses quatre chiffres sont sous le nom : ils ne lui prennent pas de place.</p>
    <div class="lp-tablewrap"><table class="lp-table">
      <thead><tr><th scope="col">Écran</th><th scope="col">Bannière</th><th scope="col">Place du nom</th><th scope="col">Taille du nom</th><th scope="col">Air à droite des médailles</th><th scope="col">Longueur sans coupure</th></tr></thead>
      <tbody>${rows
        .map((r) => `<tr><th scope="row" rowspan="3">${r.S} px</th>
          <td>Aujourd’hui : ${fmt(r.now.W)} × ${fmt(r.now.H)}</td><td>${fmt(r.now.name)} px</td><td>${fmt(r.now.f18)} px à 18 caractères, ${fmt(r.now.f24)} px à 24</td><td>${fmt(r.now.air)} px (${fmt(r.now.airPct)} %)</td><td>Jamais coupé : il rétrécit</td></tr>
          <tr><td>A : ${fmt(r.a.W)} × ${fmt(r.a.H)}</td><td>${fmt(r.a.name)} px</td><td>${fmt(r.a.floor)} px au plus petit</td><td>${fmt(r.a.air)} px (${fmt(r.a.airPct)} %)</td><td>${r.a.all} pour tous les noms ; à ${NAME_MAX}, ${r.a.ok} sur ${SAMPLES.names.length} ; ${r.a.caps} en capitales</td></tr>
          <tr><td>B : ${fmt(r.b.W)} × ${fmt(r.b.H)}</td><td>${fmt(r.b.name)} px</td><td>${fmt(r.b.floor)} px au plus petit</td><td>${fmt(r.b.air)} px (${fmt(r.b.airPct)} %)</td><td>${r.b.all} pour tous les noms ; à ${NAME_MAX}, ${r.b.ok} sur ${SAMPLES.names.length} ; ${r.b.caps} en capitales</td></tr>`)
        .join('')}</tbody></table></div>
    <p class="lp-limit"><b>Limite proposée : ${NAME_MAX} caractères</b>, à la création comme au renommage (aujourd’hui 18 et 24). La bannière est proportionnelle : la place du nom et sa taille minimale grandissent ensemble avec l’écran, donc la même longueur tient à 320, 375 et 393 px. Sur douze vrais noms longs (« Jean-Christophe », « Marguerite-Anne de Valois », « Maximilien-Wolfram »…), ${by[320].a.ok} tiennent entiers à ${NAME_MAX} caractères ; ${by[320].a.miss.map((n) => `« ${esc(n)} »`).join(' et ') || 'aucun'} ${by[320].a.miss.length > 1 ? 'perdent' : 'perd'} leur dernière lettre (beaucoup de M et de W). Aucune coupure possible : ${by[320].a.all} caractères. Tout en capitales : ${by[320].a.caps}.</p>`;
}

/* ------------------------------------------------------------------ */
/* Page profil                                                         */
/* ------------------------------------------------------------------ */

const PROFILES = new Map();
const KIND_LABEL = { head: 'Tête', shape: 'Écu', field: 'Fond', tincture: 'Couleur', charge: 'Meuble', frame: 'Cadre', decor: 'Décor', crown: 'Ornement', fx: 'Effet' };

function rewardChips(ruleId, lk) {
  // Effets : ceux du catalogue proposé pour ce palier, jamais les anciens (boules et flammes qui tournent).
  const r = [...U.rewardsOf(ruleId).filter((x) => x.kind !== 'fx'), ...FX_LIST.filter((c) => c.need === ruleId).map((c) => ({ kind: 'fx', id: c.id, label: c.label }))];
  if (!r.length) return '';
  return `<ol class="pro-rewards">${r
    .map((x) => `<li class="pro-reward" title="${esc(`${KIND_LABEL[x.kind]} : ${x.label}`)}">${x.kind === 'head' ? headHtml(x.id, 'pro-reward-head') : (x.kind === 'fx' ? fxThumb(x.id) : partPreview(x.kind, x.id, lk))}<small>${esc(x.label)}</small></li>`)
    .join('')}</ol>`;
}
/** Exploits (même rendu que js/ui/profile.js : route des trophées puis rubriques), réservés à son propre profil. */
function exploitsHtml(p, facts, { compact = false } = {}) {
  const unlocked = new Set(p.unlocks);
  const peak = facts.peak;
  if (compact) {
    // résumé : les trois paliers les plus proches, puis « Tous mes exploits »
    const near = U.RULES.filter((r) => !unlocked.has(r.id) && r.goal > 1)
      .map((r) => ({ r, pr: U.progressOf(r, facts) }))
      .sort((a, b) => b.pr.cur / b.pr.goal - a.pr.cur / a.pr.goal)
      .slice(0, 3);
    return `<p class="pro-got"><span class="pro-got-bar" style="--at:${unlocked.size / U.RULES.length}"></span><small>${unlocked.size} / ${U.RULES.length} paliers atteints</small></p>
      <h4 class="lp-sub">Les plus proches</h4>
      <ol class="list pro-rules">${near
        .map(({ r, pr }) => `<li class="row pro-rule"><button type="button" class="pro-rule-btn">${medalSvg(r.id, 'pro-rule-medal')}<span class="row-main"><b>${esc(r.label)}</b><small>${esc(r.desc)}</small><span class="pro-bar" style="--at:${pr.cur / pr.goal}"><small class="num">${fmt(pr.cur)} / ${fmt(r.goal)}</small></span></span>${rewardChips(r.id, p.look)}</button></li>`)
        .join('')}</ol>
      <button class="btn btn-secondary btn-block" type="button">Tous mes exploits</button>`;
  }
  const steps = U.RULES.filter((r) => r.group === 'trophees');
  const marks = [300, ...steps.map((r) => r.goal)];
  let at = 0;
  for (let i = 0; i < marks.length - 1; i++) {
    if (peak >= marks[i + 1]) at = i + 1;
    else {
      at = i + Math.max(0, (peak - marks[i]) / (marks[i + 1] - marks[i]));
      break;
    }
  }
  const pos = at / (marks.length - 1);
  const road = `<section class="pro-road" aria-label="Route des trophées"><div class="pro-track" style="--n:${steps.length};--at:${pos}">
      <i class="pro-rail"></i><i class="pro-fill"></i>
      <span class="pro-me" style="--at:${pos}">${headHtml(p.head, 'pro-me-head')}<b class="num">${fmt(peak)}</b></span>
      ${steps.map((r, i) => `<button type="button" class="pro-node${peak >= r.goal ? ' is-done' : ''}" style="--k:${(i + 1) / steps.length};--i:${i}">${medalSvg(r.id, 'pro-node-medal')}<small class="num">${fmt(r.goal)}</small>${rewardChips(r.id, p.look)}</button>`).join('')}
    </div></section>`;
  const groups = U.GROUPS.filter(([g]) => g !== 'trophees')
    .map(([g, label]) => {
      const rules = U.RULES.filter((r) => r.group === g);
      const n = rules.filter((r) => unlocked.has(r.id)).length;
      return `<section class="pf-sec pro-group"><h3 class="pf-h">${label}<small class="pro-n">${n} / ${rules.length}</small></h3><ol class="list pro-rules">${rules
        .map((r) => {
          const own = unlocked.has(r.id);
          const pr = U.progressOf(r, facts);
          const bar = r.goal > 1 ? `<span class="pro-bar" style="--at:${own ? 1 : pr.cur / pr.goal}"><small class="num">${own ? r.goal : pr.cur} / ${r.goal}</small></span>` : '';
          return `<li class="row pro-rule${own ? ' is-done' : ''}"><button type="button" class="pro-rule-btn">${medalSvg(r.id, 'pro-rule-medal')}<span class="row-main"><b>${esc(r.label)}</b><small>${esc(r.desc)}</small>${bar}</span>${rewardChips(r.id, p.look)}</button></li>`;
        })
        .join('')}</ol></section>`;
    })
    .join('');
  return `${road}${groups}`;
}
function campaignsHtml() {
  return `<div class="pro-camps"><h3 class="hint">En cours</h3><ol class="list pro-camp-list">
      <li class="row pro-camp"><span class="row-main"><b>La Crypte des Hérétiques</b><small class="muted">Acte II · Les Catacombes · avec Perceval · niv. 6/5</small></span><button class="btn btn-primary btn-sm" type="button">Reprendre</button></li></ol>
    <h3 class="hint">Terminées</h3><ol class="list pro-camp-list">
      <li class="row pro-camp is-won"><span class="row-main"><b>Le Barde Maudit</b><small class="muted">Terminée en 3 actes · avec Mathilde · niv. 9/8</small></span><button class="btn btn-secondary btn-sm" type="button">Revoir</button></li></ol>
    <p class="hint pro-camp-note">Tes campagnes te suivent sur tous tes appareils.</p></div>`;
}
const statsBody = (seed) => fixImg(`${statsHtml(core, statsData(seed))}`);

function profileHtml(inst) {
  const mine = inst.who === 'me';
  const p = mine ? ME : OTHER;
  const top = mine
    ? `<div class="pro-top"><i></i><span class="pro-top-r"><button class="btn btn-ghost pro-try" type="button">${icon('people', 'pro-top-ico')}Changer de joueur</button></span></div>`
    : `<div class="pro-top"><button class="btn btn-ghost pf-back" type="button">${icon('back')}Retour</button><span class="pro-top-r"><button class="btn btn-ghost pro-try" type="button">C’est moi</button><button class="btn btn-ghost pro-try" type="button">Tout essayer</button></span></div>`;
  const show = `<header class="pro-show lp-show">${plateOf(p, { cls: 'pro-plate' })}
    ${mine ? `<a class="btn btn-secondary btn-block lp-edit-btn" href="#lp-h-edit">${icon('edit')}Modifier ma bannière</a>` : ''}</header>`;
  let body;
  if (!mine) {
    // un autre joueur : sa bannière et ses statistiques, rien d'autre
    body = `<h3 class="lp-pro-h">Statistiques</h3><div class="pro-body">${statsBody(7)}</div>`;
  } else if (inst.v === 'tabs') {
    const tabs = [['stats', 'Statistiques'], ['exploits', 'Exploits'], ['camps', 'Campagnes']];
    const inner = inst.tab === 'exploits' ? exploitsHtml(ME, ME_FACTS) : inst.tab === 'camps' ? campaignsHtml() : statsBody(3);
    body = `<div class="seg pro-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-lp="pro-tab" data-t="${k}" aria-selected="${k === inst.tab}">${l}</button>`).join('')}</div>
      <div class="pro-body">${inner}</div>`;
  } else {
    body = `<h3 class="lp-pro-h">Statistiques</h3><div class="pro-body">${statsBody(3)}</div>
      <h3 class="lp-pro-h">Mes exploits</h3><div class="pro-body">${exploitsHtml(ME, ME_FACTS, { compact: true })}</div>
      <h3 class="lp-pro-h">Mes campagnes</h3>${campaignsHtml()}`;
  }
  return `<div class="lp-scroll"><div class="pane"><div class="pro lp-pro">${top}${show}${body}</div></div></div>`;
}
function renderProfile(inst) {
  const sc = inst.host.querySelector('.lp-scroll');
  const y = sc?.scrollTop ?? 0;
  inst.host.innerHTML = fixImg(profileHtml(inst));
  const sc2 = inst.host.querySelector('.lp-scroll');
  if (sc2) sc2.scrollTop = Math.min(y, inst.tabY ?? y);
}
const profileSlot = (key, who, v, tab = 'stats') => {
  PROFILES.set(key, { key, who, v, tab, host: null });
  return `<div class="lp-host" data-lp-pro="${key}"></div>`;
};

function profileSection() {
  return `<section class="lp-sec" aria-labelledby="lp-h-pro">
    <h3 class="lp-h" id="lp-h-pro">Page profil</h3>
    <p class="lp-lead">Les statistiques passent en premier. Les exploits ne se voient que sur son propre profil : un joueur ouvert depuis le classement montre sa bannière et ses statistiques. Le bouton « Modifier ma bannière » ouvre la fenêtre décrite plus bas ; l’onglet Armoiries disparaît.</p>
    <div class="lp-gal">
      ${figure(phone(profileSlot('other', 'other', 'tabs')), 'Un autre joueur, ouvert depuis le classement', 'Pareil dans les deux variantes : sa bannière, puis ses statistiques. Plus d’onglets, plus d’exploits, plus de barre de paliers.', { tag: 'new' })}
      ${figure(phone(profileSlot('me-tabs', 'me', 'tabs')), 'Moi, variante A : onglets', 'Bouton « Modifier ma bannière » sous la bannière. Onglets Statistiques, Exploits, Campagnes : Statistiques est ouvert d’office (aujourd’hui : Exploits). Les onglets marchent dans la maquette.', { tag: 'new' })}
      ${figure(phone(profileSlot('me-page', 'me', 'page')), 'Moi, variante B : une seule page', 'Tout se lit en descendant : statistiques, puis un résumé des exploits (les trois paliers les plus proches et « Tous mes exploits »), puis les campagnes.', { tag: 'new' })}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Fenêtre « Ma bannière »                                             */
/* ------------------------------------------------------------------ */

const EDITORS = new Map();
/** Rubriques, rangées en quatre onglets : ce qu'on change du personnage, de la bannière, de l'écu, puis les médailles. */
const RUBRICS = { head: 'Personnage', crown: 'Ornement', frame: 'Cadre', field: 'Fond', decor: 'Décor', fx: 'Effet', tincture: 'Couleurs', shape: 'Écu', charge: 'Meuble', medals: 'Médailles' };
const TABS = [
  ['perso', 'Personnage', ['head', 'crown']],
  ['banniere', 'Bannière', ['frame', 'field', 'decor', 'fx']],
  ['ecu', 'Écu', ['tincture', 'shape', 'charge']],
  ['medailles', 'Médailles', ['medals']],
];
const ORDER = TABS.flatMap((t) => t[2]);
const TARGETS = [['t1', 'Couleur 1'], ['t2', 'Couleur 2'], ['ct', 'Meuble']];

/** Chaque fenêtre garde sa bannière « enregistrée » (base) : Annuler y revient, Enregistrer la remplace. */
const fresh = (inst) => {
  inst.base ??= { look: structuredClone(ME.look), head: ME.head, name: ME.name };
  return Object.assign(inst, { look: structuredClone(inst.base.look), head: inst.base.head, name: inst.base.name, target: 't1', note: '', saved: false });
};
const dirty = (inst) => JSON.stringify([inst.look, inst.head, inst.name]) !== JSON.stringify([inst.base.look, inst.base.head, inst.base.name]);
const needLabel = (rule) => (rule && U.RULE[rule] ? U.RULE[rule].label : '');

function nameField(inst) {
  return `<label class="lp-name"><span>Nom affiché</span><input class="input" data-lp="name" maxlength="${NAME_MAX}" value="${esc(inst.name.slice(0, NAME_MAX))}" autocomplete="off" spellcheck="false" enterkeyhint="done"><small class="lp-count num"><b data-lp-n>${[...inst.name.slice(0, NAME_MAX)].length}</b> / <span data-lp-max>${NAME_MAX}</span></small></label>`;
}
function rubricBody(inst, kind) {
  const unlocked = new Set(ME.unlocks);
  const lk = inst.look;
  if (kind === 'head') {
    const grid = headGridHtml({ cur: inst.head, unlocked, act: 'lp-head' }).replace(/\sdisabled>/g, ' aria-disabled="true">');
    return `${nameField(inst)}<div class="head-grid lp-head-grid">${grid}</div>`;
  }
  if (kind === 'medals') {
    return `<p class="hint">Jusqu’à ${U.MEDALS_MAX} médailles, épinglées à droite de la bannière.</p><div class="pro-grid pro-grid-medals">${U.RULES.map((r) => {
      const own = unlocked.has(r.id);
      return `<button type="button" class="sw sw-medal${own ? '' : ' is-locked'}" data-lp="${own ? 'medal' : 'lock'}" data-rule="${r.id}" aria-pressed="${lk.medals.includes(r.id)}">${medalSvg(r.id, 'sw-m')}<span>${esc(r.label)}</span>${own ? '' : `<i class="sw-lock">${icon('lock')}</i><small class="lp-need">${esc(r.desc)}</small>`}</button>`;
    }).join('')}</div>`;
  }
  const key = kind === 'tincture' ? inst.target : kind;
  const targets = kind === 'tincture'
    ? `<div class="seg pro-targets" role="tablist">${TARGETS.map(([t, l]) => `<button type="button" role="tab" data-lp="target" data-t="${t}" aria-selected="${t === inst.target}"><i class="pro-dot t-${lk[t]}"></i>${l}</button>`).join('')}</div>`
    : '';
  // Effets : ceux proposés dans la partie Cadres et effets (les anciens, avec leurs boules qui tournent, sont retirés).
  const parts = kind === 'fx' ? [{ id: 'aucun', label: 'Aucun' }, ...FX_LIST.map((c) => ({ id: c.id, label: c.label, need: c.need }))] : U.PARTS[kind];
  return `${targets}<div class="pro-grid pro-grid-${kind}">${parts
    .map((part) => {
      const own = kind === 'fx' ? !part.need || unlocked.has(part.need) : U.owns(kind, part.id, unlocked);
      const prev = kind === 'fx' && part.id !== 'aucun' ? fxThumb(part.id) : partPreview(kind, part.id, lk);
      return `<button type="button" class="sw${own ? '' : ' is-locked'}" data-lp="${own ? 'part' : 'lock'}" data-kind="${kind}" data-id="${part.id}"${part.need ? ` data-rule="${part.need}"` : ''} aria-pressed="${lk[key] === part.id}">${prev}<span>${esc(part.label)}</span>${own ? '' : `<i class="sw-lock">${icon('lock')}</i><small class="lp-need">${esc(needLabel(part.need))}</small>`}</button>`;
    })
    .join('')}</div>`;
}
/** Valeur courante d'une rubrique, pour l'en-tête de l'accordéon. */
function rubricValue(inst, kind) {
  const lk = inst.look;
  if (kind === 'head') return `${headHtml(inst.head, 'lp-acc-head')}<span>${esc(HEADS.find((h) => h.id === inst.head)?.label ?? '')}</span>`;
  if (kind === 'medals') return `<span>${lk.medals.length ? lk.medals.map((m) => medalSvg(m, 'lp-acc-medal')).join('') : 'Aucune'}</span>`;
  if (kind === 'tincture') return `<span class="lp-acc-dots">${TARGETS.map(([t]) => `<i class="pro-dot t-${lk[t]}"></i>`).join('')}</span>`;
  return `<span>${esc(U.partOf(kind, lk[kind])?.label ?? '')}</span>`;
}
const sectionOf = (inst, kind) => `<section class="lp-rub"><h4 class="lp-rub-h">${RUBRICS[kind]}</h4>${rubricBody(inst, kind)}</section>`;

function editorHtml(inst) {
  const p = { ...ME, name: inst.name, head: inst.head };
  const preview = `<div class="lp-ed-prev">${plateOf({ ...p, look: inst.look }, { cls: 'lp-ed-plate' })}
      ${inst.wide ? `<p class="lp-ed-cap">Dans le classement</p>${plateOf({ ...p, look: inst.look }, { slim: true, cls: 'rank-plate lp-slim lp-slim-a lp-ed-slim' })}` : ''}
      <p class="lp-ed-note${inst.note ? ' is-on' : ''}" role="status">${esc(inst.note)}</p></div>`;
  let content;
  if (inst.v === 'tabs') {
    const tab = TABS.find((t) => t[0] === inst.tab) ?? TABS[0];
    content = tab[2].map((k) => sectionOf(inst, k)).join('');
  } else {
    content = `<div class="lp-acc">${ORDER.map((k) => {
      const open = inst.open === k;
      return `<section class="lp-acc-i${open ? ' is-open' : ''}"><h4 class="lp-acc-t"><button type="button" class="lp-acc-h" data-lp="acc" data-r="${k}" aria-expanded="${open}"><b>${RUBRICS[k]}</b><span class="lp-acc-v">${rubricValue(inst, k)}</span>${chevron}</button></h4>${open ? `<div class="lp-acc-b">${rubricBody(inst, k)}</div>` : ''}</section>`;
    }).join('')}</div>`;
  }
  const tabs = inst.v === 'tabs'
    ? `<div class="seg lp-ed-tabs" role="tablist" aria-label="Rubriques">${TABS.map(([k, l]) => `<button type="button" role="tab" data-lp="ed-tab" data-t="${k}" aria-selected="${k === inst.tab}">${l}</button>`).join('')}</div>`
    : '';
  const d = dirty(inst);
  const actions = `<div class="lp-ed-actions"><button class="btn btn-secondary" type="button" data-lp="cancel">Annuler</button><button class="btn btn-primary" type="button" data-lp="save"${d ? '' : ' disabled'}>${inst.saved && !d ? 'Enregistré' : 'Enregistrer'}</button></div>`;
  const head = `<div class="lp-ed-top">${inst.wide ? '' : '<i class="sheet-grab"></i>'}<h2 class="lp-ed-title">Ma bannière</h2></div>`;
  if (inst.wide) {
    return `<div class="lp-desk lp-ed lp-v-${inst.v}" data-lp-ed="${inst.key}">${head}
      <div class="lp-desk-body"><aside class="lp-desk-side">${preview}</aside>
        <div class="lp-desk-main">${inst.v === 'tabs' ? tabs : ''}<div class="lp-ed-scroll">${content}</div></div></div>
      <div class="lp-ed-foot">${actions}</div></div>`;
  }
  return `<div class="lp-sheetback" aria-hidden="true"></div><div class="lp-ed lp-ed-phone lp-v-${inst.v}" data-lp-ed="${inst.key}">${head}${preview}<div class="lp-ed-scroll">${content}</div><div class="lp-ed-foot">${tabs}${actions}</div></div>`;
}
function renderEditor(inst) {
  if (!inst.host) return;
  const sc = inst.host.querySelector('.lp-ed-scroll');
  const y = sc?.scrollTop ?? 0;
  inst.host.innerHTML = fixImg(editorHtml(inst));
  const sc2 = inst.host.querySelector('.lp-ed-scroll');
  if (sc2) sc2.scrollTop = inst.resetScroll ? 0 : y;
  inst.resetScroll = false;
}
/** Ne redessine que l'aperçu (frappe du nom : le champ garde le focus). */
function renderPreview(inst) {
  const box = inst.host.querySelector('.lp-ed-prev');
  if (!box) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = fixImg(editorHtml(inst));
  box.replaceWith(tmp.querySelector('.lp-ed-prev'));
  const save = inst.host.querySelector('[data-lp="save"]');
  if (save) {
    save.disabled = !dirty(inst);
    save.textContent = 'Enregistrer';
  }
}
const editorSlot = (key, v, wide) => {
  EDITORS.set(key, fresh({ key, v, wide, tab: 'perso', open: 'head', host: null }));
  return `<div class="lp-host${wide ? ' lp-host-desk' : ' lp-host-phone'}" data-lp-edhost="${key}"></div>`;
};
const desk = (inner) => `<div class="lp-fit" data-w="900"><div class="lp-fit-in"><div class="lp-deskframe">${inner}</div></div></div>`;

function editorSection() {
  return `<section class="lp-sec" aria-labelledby="lp-h-edit">
    <h3 class="lp-h" id="lp-h-edit">Fenêtre « Ma bannière »</h3>
    <p class="lp-lead">Une fenêtre qui ne sert qu’à la bannière, personnage compris, avec le nom (limité à <span data-lp-max>${NAME_MAX}</span> caractères). L’aperçu reste en haut pendant tous les choix. Les pièces verrouillées disent ce qui les débloque. Les maquettes marchent : touchez une pièce, l’aperçu suit ; « Annuler » revient à la bannière enregistrée.</p>
    <div class="lp-gal">
      ${figure(phone(editorSlot('ph-tabs', 'tabs', false)), 'Variante A : onglets en bas, au pouce', 'Quatre onglets regroupent les dix rubriques : Personnage (tête, ornement, nom), Bannière (cadre, fond, décor, effet), Écu (couleurs, forme, meuble) et Médailles. Ils sont en bas, juste au-dessus d’« Annuler » et « Enregistrer ».', { tag: 'new' })}
      ${figure(phone(editorSlot('ph-acc', 'acc', false)), 'Variante B : accordéon', 'Les dix rubriques en liste ; chaque ligne montre le choix en cours (la tête, le nom du cadre, les trois couleurs). Une seule rubrique ouverte à la fois.', { tag: 'new' })}
    </div>
    <div class="lp-gal lp-gal-wide">
      ${figure(desk(editorSlot('dk-tabs', 'tabs', true)), 'Variante A sur ordinateur (fenêtre de 900 px)', 'L’aperçu à gauche, avec la bannière telle qu’elle paraîtra au classement ; les onglets et les pièces à droite.', { tag: 'new', wide: true })}
      ${figure(desk(editorSlot('dk-acc', 'acc', true)), 'Variante B sur ordinateur (fenêtre de 900 px)', 'Même aperçu à gauche ; l’accordéon à droite.', { tag: 'new', wide: true })}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Événements                                                          */
/* ------------------------------------------------------------------ */

function onClick(e) {
  const t = e.target.closest('[data-lp], [data-act="lp-head"]');
  if (!t) return;
  const proHost = t.closest('[data-lp-pro]');
  if (proHost) {
    const inst = PROFILES.get(proHost.dataset.lpPro);
    if (t.dataset.lp === 'pro-tab' && inst) {
      inst.tab = t.dataset.t;
      inst.tabY = proHost.querySelector('.pro-tabs')?.offsetTop ?? 0;
      renderProfile(inst);
    }
    return;
  }
  const edHost = t.closest('[data-lp-edhost]');
  const inst = edHost && EDITORS.get(edHost.dataset.lpEdhost);
  if (!inst) return;
  const act = t.dataset.lp ?? 'head';
  inst.note = '';
  if (act === 'head') {
    if (t.getAttribute('aria-disabled') === 'true') {
      const need = U.headNeed(t.dataset.h);
      inst.note = `${HEADS.find((h) => h.id === t.dataset.h)?.label} : se débloque avec « ${needLabel(need)} ».`;
    } else inst.head = t.dataset.h;
  } else if (act === 'part') {
    const kind = t.dataset.kind;
    inst.look[kind === 'tincture' ? inst.target : kind] = t.dataset.id;
  } else if (act === 'lock') {
    const r = U.RULE[t.dataset.rule];
    inst.note = r ? `Se débloque avec « ${r.label} » : ${r.desc}` : '';
  } else if (act === 'medal') {
    const m = inst.look.medals;
    const id = t.dataset.rule;
    if (m.includes(id)) inst.look.medals = m.filter((x) => x !== id);
    else if (m.length >= U.MEDALS_MAX) inst.note = `Trois médailles au plus : retirez-en une d’abord.`;
    else inst.look.medals = [...m, id];
  } else if (act === 'target') inst.target = t.dataset.t;
  else if (act === 'ed-tab') {
    inst.tab = t.dataset.t;
    inst.resetScroll = true;
  } else if (act === 'acc') {
    inst.open = inst.open === t.dataset.r ? null : t.dataset.r;
  } else if (act === 'cancel') {
    fresh(inst);
    inst.note = 'Modifications annulées.';
  } else if (act === 'save') {
    // maquette : rien ne part, la bannière « enregistrée » devient celle-ci pour cette fenêtre
    inst.base = { look: structuredClone(inst.look), head: inst.head, name: inst.name };
    inst.note = 'Bannière enregistrée (dans la maquette seulement).';
  } else return;
  inst.saved = act === 'save';
  renderEditor(inst);
  if (act === 'acc' && inst.open) inst.host.querySelector('.lp-acc-i.is-open')?.scrollIntoView({ block: 'nearest' });
}
function onInput(e) {
  const t = e.target;
  if (t.dataset?.lp !== 'name') return;
  const inst = EDITORS.get(t.closest('[data-lp-edhost]')?.dataset.lpEdhost);
  if (!inst) return;
  inst.name = t.value.replace(/\s+/g, ' ').slice(0, NAME_MAX) || ' ';
  const n = t.closest('.lp-name')?.querySelector('[data-lp-n]');
  if (n) n.textContent = String([...t.value].length);
  renderPreview(inst);
}

/* ------------------------------------------------------------------ */
/* Mise à l'échelle des cadres (écrans étroits)                         */
/* ------------------------------------------------------------------ */

function fit(root) {
  const all = [...root.querySelectorAll('.lp-fit')];
  const apply = () => {
    for (const el of all) {
      const w = Number(el.dataset.w);
      const inner = el.firstElementChild;
      const k = Math.min(1, el.clientWidth / w);
      inner.style.transform = k < 1 ? `scale(${k})` : '';
      el.style.height = `${Math.ceil(inner.offsetHeight * k)}px`;
    }
  };
  apply();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(apply);
    all.forEach((el) => ro.observe(el));
  }
}

/* ------------------------------------------------------------------ */
/* Montage                                                             */
/* ------------------------------------------------------------------ */

export function mount(el) {
  let cssReady = Promise.resolve();
  if (!document.querySelector('link[data-lp-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./labo-pages.css', import.meta.url).href;
    link.dataset.lpCss = '';
    cssReady = new Promise((res) => {
      link.onload = res;
      link.onerror = res;
    });
    document.head.append(link);
  }
  el.innerHTML = `<div class="lp">
    <header class="lp-intro"><h2 class="lp-title">Classement et profil</h2>
      <p>Maquettes à taille réelle d’un téléphone (375 × 740), faites avec les vraies bannières du jeu. Chaque légende dit ce qui change par rapport à aujourd’hui.</p></header>
    ${rankingSection()}${profileSection()}${editorSection()}
  </div>`;
  const root = el.querySelector('.lp');
  for (const [key, inst] of PROFILES) {
    inst.host = root.querySelector(`[data-lp-pro="${key}"]`);
    renderProfile(inst);
  }
  for (const [key, inst] of EDITORS) {
    inst.host = root.querySelector(`[data-lp-edhost="${key}"]`);
    renderEditor(inst);
  }
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  // mise à l'échelle et mesures : une fois la feuille du labo chargée (sans elle, les rangées proposées n'ont pas leur gabarit)
  cssReady.then(() => {
    fit(root);
    return measure(root);
  }).catch((e) => {
    const out = root.querySelector('.lp-measures');
    if (out) out.innerHTML = `<p class="lp-wait">Mesure impossible : ${esc(e.message)}</p>`;
    console.error(e);
  });
}
