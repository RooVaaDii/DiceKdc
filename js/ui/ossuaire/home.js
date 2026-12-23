// L'Ossuaire, accueil du mode : le titre, la coupe de la descente (quatre strates, du papier à la suie) avec la
// descente en cours et le record, la descente en cours résumée, la Chapelle, et la sortie vers l'écran Jouer.
// Barre du bas : « Reprendre la descente » (principal) s'il y en a une, sinon « Nouvelle descente ».
// Actions : oss-home-resume, oss-home-new, oss-home-chapel (la sortie est oss-quit, du kit).
// Le seul moment orchestré : les strates qui se posent de haut en bas à l'entrée (css/ossuaire-home.css).
// La descente en cours : la carte est le décor peint de son biome (art.js biomeArt), le texte dans son centre libre,
// sur un halo (css/ossuaire-decor.css).
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon, hpBar, ossDie, roman, whereText } from './kit.js';
import { BIOMES, HERITAGES, UNLOCKS } from '../../ossuaire/content/index.js';
import * as ART from './art.js';
import { availableStartBiomes, firstDescent, unlockGoal } from '../../ossuaire/core/meta.js';

/** Noms des biomes d'un palier (les entrées verrouillées du palier 1 sont tues). */
function tierBiomes(meta, tier) {
  const open = tier === 1 ? new Set(availableStartBiomes(meta)) : null;
  return Object.values(BIOMES).filter((b) => b.tier === tier && (!open || open.has(b.id))).map((b) => b.name);
}

function strata(core, s, live) {
  const { meta, run } = s;
  const here = live ? run.biomeIndex + 1 : 0;
  const best = meta.runs > 0 ? Math.min(BIOME_COUNT, (meta.bestDepth ?? 0) + 1) : 0;
  const won = (meta.bestDepth ?? 0) >= BIOME_COUNT;
  return `<ol class="oss-strata" aria-label="La descente, en ${BIOME_COUNT} biomes">
    ${[1, 2, 3, 4].map((t) => {
      const marks = [
        here === t ? `<span class="oss-mark is-here">${ossDie({ defId: 'os', value: 1 }, { size: 'sm' })}Vous êtes ici</span>` : '',
        best === t && here !== t ? `<span class="oss-mark is-best">${won ? 'Puits vaincu' : 'Le plus bas atteint'}</span>` : '',
      ].join('');
      return `<li class="oss-stratum t-${t}${here === t ? ' is-here' : ''}" style="--k:${t - 1}" data-key="st${t}">
        <span class="oss-stratum-n" aria-hidden="true">${roman(t)}</span>
        <span class="oss-stratum-txt">
          <span class="sr-only">Biome ${t} sur ${BIOME_COUNT} : </span>
          <b>${core.esc(tierBiomes(meta, t).join(', '))}</b>
          ${t === BIOME_COUNT ? '<span class="oss-stratum-sub">Son gardien vaincu, la descente est gagnée.</span>' : ''}
        </span>
        ${marks}
      </li>`;
    }).join('')}
  </ol>`;
}

/** La descente en cours (DECISIONS-DECORS.md, variante A) : la carte est le décor de son biome, le texte dans son centre. */
function runCard(core, run) {
  const { biome, step } = whereText(run);
  const her = HERITAGES[run.heritage]?.name ?? 'Sans héritage';
  let pic = '';
  try {
    pic = ART.biomeArt(run.map.biome, { size: 'lg' });
  } catch {
    pic = '';
  }
  return `<section class="oss-run-card oss-dc" data-oss-decor data-biome="${core.esc(run.map.biome)}" aria-labelledby="oss-run-title">
    <span class="oss-dc-bg" aria-hidden="true">${pic}</span>
    <div class="oss-dc-ctr">
      <span class="oss-dc-halo" data-oss-veil="halo" aria-hidden="true"></span>
      <p class="oss-dc-k">Descente en cours</p>
      <h2 id="oss-run-title" class="oss-dc-t">${core.esc(biome)}</h2>
      <p class="oss-run-step">${core.esc(step)}</p>
      <div class="oss-run-hp">${hpBar(run.hp, run.maxHp)}<span class="num"><b>${run.hp}</b> / ${run.maxHp} PV</span></div>
      <p class="oss-run-stats">
        <span>${core.ico('coin')}<b class="num">${core.fmt(run.gold)}</b> or</span>
        <span>${core.ico('potion')}<b class="num">${run.fioles.charges}/${run.fioles.max}</b> fioles</span>
        <span>${cendreIcon()}<b class="num">${core.fmt(run.cendres)}</b> cendres</span>
      </p>
      <p class="oss-run-who">${core.esc(her)}, ${run.cercle > 0 ? `cercle ${run.cercle}` : 'sans cercle'}</p>
    </div>
  </section>`;
}

export function render({ core, s }) {
  const { meta, run } = s;
  const live = !!run && !session.ended(run);
  const unlocks = Object.keys(UNLOCKS).length;
  const owned = meta.unlocked.filter((id) => UNLOCKS[id]).length;
  const stats = meta.runs > 0
    ? `${core.plural(meta.runs, 'descente')}, ${core.plural(meta.wins, 'victoire')}${meta.bestHit ? `, plus gros coup ${core.fmt(meta.bestHit)}` : ''}.`
    : 'Aucune descente pour l’instant.';
  const { buyable } = unlockGoal(meta);
  const buy = buyable.length
    ? `<span class="oss-home-link-buy">${buyable.length > 1 ? `${buyable.length} déblocages à votre portée` : `À votre portée : ${core.esc(buyable[0].name)}`}</span>`
    : '';
  const bar = live
    ? `<button class="btn btn-secondary" type="button" data-act="oss-home-new">Nouvelle descente</button>
       <button class="btn btn-primary btn-lg" type="button" data-act="oss-home-resume">Reprendre la descente</button>`
    : '<button class="btn btn-primary btn-lg" type="button" data-act="oss-home-new">Nouvelle descente</button>';
  return `<main class="screen oss oss-home" data-oss-screen="home" data-key="oss-home">
    <div class="oss-home-top">
      <button class="btn btn-ghost oss-home-out" type="button" data-act="oss-quit">${core.ico('back')}Jouer</button>
      <button class="btn btn-ghost oss-home-rules" type="button" data-act="oss-rules">${core.ico('book')}Règles</button>
    </div>
    <header class="oss-home-head">
      <h1 class="oss-home-title">L’Ossuaire</h1>
      <p class="oss-home-lead">Six dés d’os, quatre biomes de crypte. Gardez ce qui marque, frappez, descendez.</p>
    </header>
    ${strata(core, s, live)}
    ${live ? runCard(core, run) : ''}
    <button class="oss-home-link" type="button" data-act="oss-home-chapel">
      <span class="oss-home-link-ico" aria-hidden="true">${cendreIcon()}</span>
      <span class="oss-home-link-txt"><b>La Chapelle</b><span><span class="num">${core.fmt(meta.cendresBank)}</span> cendres en banque, ${owned} déblocage${owned > 1 ? 's' : ''} sur ${unlocks}, le codex</span>${buy}</span>
      ${core.ico('chevron', 'oss-home-link-go')}
    </button>
    <p class="oss-home-stats">${core.esc(stats)}</p>
    <div class="action-bar oss-foot">${bar}</div>
  </main>`;
}

export const actions = {
  'oss-home-resume': (_el, core) => session.go(core, null),
  'oss-home-new': (_el, core) => {
    const { meta, run } = session.state();
    // toute première descente : la préparation est sautée (Fossoyeur, sans cercle, première entrée)
    if (!run && firstDescent(meta)) session.startRun(core);
    else session.go(core, 'prerun');
  },
  'oss-home-chapel': (_el, core) => session.go(core, 'chapel'),
};
