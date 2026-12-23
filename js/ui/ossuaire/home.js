// L'Ossuaire, accueil du mode : un seul lieu plein écran. Le décor peint du biome de la descente en cours (sinon
// celui de l'entrée), « L'Ossuaire » en grand, l'héritage debout au centre en autocollant (sinon le Fossoyeur), la
// profondeur en quatre médaillons qui descendent, où on en est, la Chapelle en une ligne, et UNE action principale.
//
//   model(s)      ce que l'écran affiche, sans HTML (tests/ossuaire-accueil.test.js)
//   render(ctx)   ctx = { core, s }
//   actions       oss-home-resume, oss-home-new, oss-home-chapel (la sortie est oss-quit, les règles oss-rules, du kit)
//
// Barre du bas : « Reprendre la descente » (principal) et « Nouvelle descente » (secondaire), ou « Descendre » seul.
// Un biome pas encore choisi montre, en tranches dans son médaillon, tous ceux où l'on peut encore arriver.
// Seul moment orchestré, à l'ouverture du mode : le décor avance, le personnage se lève, la barre arrive (moins de
// 700 ms, css/ossuaire-home.css, .is-arriving). En revenant de la Chapelle ou de la préparation, il n'est pas rejoué :
// s.ui.home.seen, remis à zéro avec s.ui par session.open. Les boutons répondent dès la première image.
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon, hpBar, ossDie, whereText } from './kit.js';
import { BIOMES, DEFAULT_HERITAGE, FIRST_BIOME, HERITAGES } from '../../ossuaire/content/index.js';
import * as ART from './art.js';
import { availableStartBiomes, firstDescent, unlockGoal } from '../../ossuaire/core/meta.js';

const TIERS = Array.from({ length: BIOME_COUNT }, (_, i) => i + 1);

/** Biomes possibles à chaque palier : la route faite, le biome courant, puis tout ce où il peut encore mener. */
function route(meta, run) {
  const out = [];
  for (const t of TIERS) {
    const here = run ? run.biomeIndex + 1 : 0;
    let ids;
    if (run && t === here) ids = [run.map.biome];
    else if (run && t < here) ids = [run.biomePath?.[t - 1]];
    else if (t === 1) ids = availableStartBiomes(meta);
    else ids = out[t - 2].flatMap((id) => BIOMES[id]?.next ?? []);
    ids = [...new Set(ids)].filter((id) => BIOMES[id]);
    out.push(ids.length ? ids : Object.values(BIOMES).filter((b) => b.tier === t).map((b) => b.id));
  }
  return out;
}

/** L'article d'un nom, dans une phrase : « Le Fossoyeur » → « le Fossoyeur ». */
const inPhrase = (name) => name.replace(/^L(?=[e’'])/, 'l');

/** Tout ce que l'écran dit, sans HTML. */
export function model(s) {
  const { meta } = s;
  const run = s.run && !session.ended(s.run) ? s.run : null;
  const here = run ? run.biomeIndex + 1 : 0;
  const won = (meta.bestDepth ?? 0) >= BIOME_COUNT;
  // le record n'est écrit qu'à la fin d'une descente : plus bas que lui, c'est le palier courant qui le tient
  const best = meta.runs > 0 ? Math.max(here, Math.min(BIOME_COUNT, (meta.bestDepth ?? 0) + 1)) : 0;
  const { buyable, next } = unlockGoal(meta);
  const heritage = run && HERITAGES[run.heritage] ? run.heritage : DEFAULT_HERITAGE;
  return {
    live: !!run,
    biome: run && BIOMES[run.map.biome] ? run.map.biome : FIRST_BIOME,
    heritage,
    where: run
      ? {
        biome: whereText(run).biome,
        room: whereText(run).step.replace(/^Biome \d+ sur \d+, /, ''),
        who: `${inPhrase(HERITAGES[heritage].name)}${run.cercle > 0 ? `, cercle ${run.cercle}` : ''}`,
        hp: run.hp,
        maxHp: run.maxHp,
      }
      : null,
    depth: route(meta, run).map((ids, i) => ({
      tier: i + 1,
      ids,
      state: here === i + 1 ? 'here' : i + 1 < here ? 'done' : 'ahead',
      best: best === i + 1,
      won: won && i + 1 === BIOME_COUNT,
    })),
    chapel: {
      bank: meta.cendresBank,
      buy: buyable.length ? { name: buyable[0].name, more: buyable.length - 1 } : null,
      goal: next ? { name: next.def.name, missing: next.missing } : null,
      fresh: !(meta.runs > 0) && !(meta.cendresBank > 0),
    },
    stats: meta.runs > 0 ? { runs: meta.runs, wins: meta.wins, bestHit: meta.bestHit } : null,
  };
}

/* ------------------------------------------------------------------ */
/* Morceaux                                                             */
/* ------------------------------------------------------------------ */

const draw = (fn, ...args) => {
  try {
    return fn(...args) ?? '';
  } catch {
    return '';
  }
};

/** Le chemin d'un médaillon au suivant : une marche adoucie. Grille 400 × 90 : une colonne = 100, une marche = 30. */
const stepPath = (i) => `M${50 + i * 100} ${i * 30}c52 0 48 30 100 30`;

function depthHtml(core, m) {
  // l'escalier de la carte (js/ui/ossuaire/map.js), en petit : un lit d'encre, des marches d'os, la rouille où l'on est passé
  const line = (cls, i) => `<path class="${cls}" d="${stepPath(i)}" vector-effect="non-scaling-stroke"/>`;
  const edges = [0, 1, 2].map((i) => {
    const walked = m.depth[i + 1].state !== 'ahead';
    return line('oss-depth-ink', i) + line(`oss-depth-way ${walked ? 'is-walked' : 'is-ahead'}`, i) + (walked ? line('oss-depth-core', i) : '');
  }).join('');
  const steps = m.depth.map((d) => {
    const names = d.ids.map((id) => BIOMES[id].name).join(' ou ');
    const said = [d.state === 'here' ? 'vous êtes ici' : d.state === 'done' ? 'traversé' : '', d.won ? 'déjà vaincu' : d.best ? 'votre record' : ''].filter(Boolean).join(', ');
    // au Puits déjà vaincu, y être de nouveau se dit « Ici » seul : ce gardien-là est debout
    const tag = [d.state === 'here' ? 'Ici' : '', d.won ? (d.state === 'here' ? '' : 'Vaincu') : d.best ? 'Record' : ''].filter(Boolean);
    // le bord gauche de chaque décor porte ses objets (lanterne, bannière, bougies) ; son centre est vide
    const pics = d.ids.map((id) => draw(ART.biomeArt, id, { size: 'sm', lazy: false, pos: d.ids.length > 1 ? '14% 50%' : '4% 50%' })).join('');
    return `<li class="oss-depth-step is-${d.state}${d.best ? ' is-best' : ''}" style="--k:${d.tier - 1}" data-key="depth${d.tier}">
        <span class="sr-only">${core.esc(`Biome ${d.tier} : ${names}${said ? `, ${said}` : ''}`)}</span>
        <span class="oss-depth-med" aria-hidden="true"><span class="oss-depth-pics">${pics}</span>${d.state === 'here' ? ossDie({ defId: 'os', value: 5 }, { size: 'sm' }) : ''}</span>
        ${tag.length ? `<span class="oss-depth-tag${d.state === 'here' ? ' is-here' : ''}" aria-hidden="true">${tag.length > 1 ? `${tag[0]}, ${tag[1].toLowerCase()}` : tag[0]}</span>` : ''}
      </li>`;
  }).join('');
  return `<div class="oss-depth" data-key="depth">
    <svg class="oss-depth-path" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">${edges}</svg>
    <ol class="oss-depth-steps" aria-label="La descente, en ${BIOME_COUNT} biomes">${steps}</ol>
  </div>`;
}

/** Où on en est : biome, PV, salle et héritage. */
function whereHtml(core, w) {
  const room = w.room.charAt(0).toUpperCase() + w.room.slice(1);
  return `<section class="oss-home-run" aria-labelledby="oss-run-title" data-key="run">
    <h2 id="oss-run-title" class="oss-home-run-t"><span class="sr-only">Descente en cours : </span>${core.esc(w.biome)}</h2>
    <p class="oss-home-run-hp"><b class="num">${w.hp}</b> / <span class="num">${w.maxHp}</span> PV</p>
    ${hpBar(w.hp, w.maxHp)}
    <p class="oss-home-run-d">${core.esc(`${room}, ${w.who}`)}</p>
  </section>`;
}

/** La Chapelle en une ligne : les cendres, et ce qu'elles permettent. */
function chapelHtml(core, c) {
  const line = c.buy
    ? `<span class="oss-home-link-d is-buy">${core.esc(`À votre portée : ${c.buy.name}${c.buy.more ? `, et ${core.plural(c.buy.more, 'autre')}` : ''}`)}</span>`
    : `<span class="oss-home-link-d">${core.esc(
      c.fresh ? 'Vos cendres y achètent des dés et des reliques.'
        : c.goal ? `Encore ${core.plural(c.goal.missing, 'cendre')} : ${c.goal.name}`
          : 'Tout est débloqué.')}</span>`;
  return `<button class="oss-home-link${c.buy ? ' has-buy' : ''}" type="button" data-act="oss-home-chapel" data-key="chapel">
    <span class="oss-home-link-t">La Chapelle</span>
    <span class="oss-home-link-n">${cendreIcon()}<b class="num">${core.fmt(c.bank)}</b><span class="sr-only"> cendres en banque. </span></span>
    ${line}
    ${core.ico('chevron', 'oss-home-link-go')}
  </button>`;
}

/* ------------------------------------------------------------------ */
/* Écran                                                               */
/* ------------------------------------------------------------------ */

export function render({ core, s }) {
  const m = model(s);
  const lead = m.stats
    ? `${core.plural(m.stats.runs, 'descente')}, ${core.plural(m.stats.wins, 'victoire')}${m.stats.bestHit ? `, plus gros coup ${core.fmt(m.stats.bestHit)}` : ''}.`
    : 'Six dés d’os, quatre biomes de crypte. Gardez ce qui marque, frappez, descendez.';
  const bar = m.live
    ? `<button class="btn btn-secondary" type="button" data-act="oss-home-new">Nouvelle descente</button>
       <button class="btn btn-primary btn-lg" type="button" data-act="oss-home-resume">Reprendre la descente</button>`
    : '<button class="btn btn-primary btn-lg" type="button" data-act="oss-home-new">Descendre</button>';
  return `<main class="screen oss oss-home${s.ui?.home?.seen ? '' : ' is-arriving'}" data-oss-screen="home" data-key="oss-home">
    <section class="oss-dc oss-home-dc" data-oss-decor data-biome="${core.esc(m.biome)}" aria-labelledby="oss-home-title">
      <span class="oss-dc-bg oss-home-bg" aria-hidden="true">${draw(ART.biomeArt, m.biome, { size: 'lg', lazy: false })}</span>
      <span class="oss-dc-fade oss-home-fade" data-oss-veil="fade" aria-hidden="true"></span>
      <span class="oss-dc-halo oss-home-dusk" data-oss-veil="halo" aria-hidden="true"></span>
      <div class="oss-home-top">
        <button class="btn btn-ghost oss-home-out" type="button" data-act="oss-quit">${core.ico('back')}Jouer</button>
        <button class="btn btn-ghost oss-home-rules" type="button" data-act="oss-rules">${core.ico('book')}Règles</button>
      </div>
      <div class="oss-home-in" data-scroll>
        <div class="oss-home-hero">
          <header class="oss-home-head">
            <h1 id="oss-home-title" class="oss-home-title">L’Ossuaire</h1>
            <p class="oss-home-lead">${core.esc(lead)}</p>
          </header>
          <div class="oss-home-stage" aria-hidden="true">
            <span class="oss-home-glow"></span>
            <span class="oss-home-hero-pic">${draw(ART.heritagePortrait, m.heritage, { sticker: true, lazy: false })}</span>
          </div>
        </div>
        <div class="oss-home-info">
          ${depthHtml(core, m)}
          ${m.where ? whereHtml(core, m.where) : ''}
          ${chapelHtml(core, m.chapel)}
        </div>
      </div>
      <div class="action-bar oss-foot oss-home-bar">${bar}</div>
    </section>
  </main>`;
}

/** L'arrivée ne se joue qu'à l'ouverture du mode : on la note en quittant l'écran, pour ne pas la couper en route. */
const leave = () => {
  const s = session.state();
  s.ui.home = { ...s.ui.home, seen: true };
};

export const actions = {
  'oss-home-resume': (_el, core) => {
    // au retour de cette descente, l'arrivée se rejoue
    session.state().ui.home = {};
    session.go(core, null);
  },
  'oss-home-new': (_el, core) => {
    const { meta, run } = session.state();
    leave();
    // toute première descente : la préparation est sautée (Fossoyeur, sans cercle, première entrée)
    if (!run && firstDescent(meta)) session.startRun(core);
    else session.go(core, 'prerun');
  },
  'oss-home-chapel': (_el, core) => {
    leave();
    session.go(core, 'chapel');
  },
};
