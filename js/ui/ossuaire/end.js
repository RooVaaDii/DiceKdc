// L'Ossuaire, fin de descente (phase victory ou defeat, view 'end') : l'issue, le chemin suivi biome par biome
// (et où l'on est tombé), héritage et cercle, cercle ouvert par la victoire, statistiques, bilan des cendres.
// La fin est déjà enregistrée dans la méta (finishCombat / session.finish) : cet écran ne fait que lire.
// Barre du bas : « Nouvelle descente » (principal, vers la préparation) et « Retour à l'accueil ».
// Actions : oss-end-new, oss-end-home. Quitter l'écran oublie la run finie (session.go).
// En tête : la vignette peinte de l'issue (fin-victoire ou fin-defaite, kit scenePlate) ; à la défaite, le médaillon de
// qui vous a tué se pose à cheval sur son bas. Le chemin montre le décor de chaque biome en petite vignette.
// after() dessine le cadre de la vignette.
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon, roman, scenePlate } from './kit.js';
import { drawFrames } from '../art.js';
import { kwText } from './glossary.js';
import { BIOMES, CERCLES, ENEMIES, HERITAGES, MAX_CERCLE } from '../../ossuaire/content/index.js';
import { currentNode } from '../../ossuaire/core/run.js';
import * as ART from './art.js';

/** Dessin de ./art.js protégé : un dessin en erreur donne '', jamais un écran cassé. */
const portrait = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

function path(core, run, won) {
  const last = run.biomePath.length - 1;
  return `<ol class="oss-path" aria-label="Chemin suivi">
    ${run.biomePath.map((id, i) => {
      const b = BIOMES[id];
      const fell = !won && i === last;
      return `<li class="oss-path-step t-${b?.tier ?? i + 1}${fell ? ' is-fell' : ''}${won && i === last ? ' is-won' : ''}" data-key="p${i}">
        <span class="oss-path-n" aria-hidden="true">${roman(b?.tier ?? i + 1)}</span>
        <span class="oss-path-pic" aria-hidden="true">${portrait(ART.biomeArt, id, { size: 'sm' })}</span>
        <span class="oss-path-txt">
          <span class="oss-path-name">${core.esc(b?.name ?? id)}</span>
          ${fell ? `<span class="oss-path-tag">${core.ico('skull')}tombé ici</span>` : ''}
          ${won && i === last ? `<span class="oss-path-tag">${core.ico('crown')}vaincu</span>` : ''}
        </span>
      </li>`;
    }).join('')}
  </ol>`;
}

function stats(core, run) {
  const st = run.stats;
  const item = (k, v) => `<div><dt>${k}</dt><dd class="num">${core.fmt(v ?? 0)}</dd></div>`;
  return `<dl class="oss-end-stats">
    ${item('Combats gagnés', st.combatsWon)}
    ${item('Élites vaincues', st.elitesWon)}
    ${item('Gardiens vaincus', st.bossesWon)}
    ${item('Plus gros coup', st.bestHit)}
    ${item('Dégâts infligés', st.totalDamage)}
    ${item('Farkles', st.busts)}
    ${item('Dés brûlants', st.hotDice)}
  </dl>`;
}

function ashes(core, s, run, won) {
  const dep = run.stats.cendresDeposited ?? 0;
  const atEnd = run.stats.cendresAtEnd ?? 0;
  const lines = [];
  const n = (x) => `<span class="num">${core.fmt(x)}</span> cendre${x > 1 ? 's' : ''}`;
  if (dep > 0) lines.push(`${n(dep)} déposée${dep > 1 ? 's' : ''} chez le Passeur.`);
  if (atEnd > 0) lines.push(won ? `${n(atEnd)} portée${atEnd > 1 ? 's' : ''} sur vous, déposée${atEnd > 1 ? 's' : ''} à la sortie.` : `<span class="is-lost">${n(atEnd)} portée${atEnd > 1 ? 's' : ''} sur vous, perdue${atEnd > 1 ? 's' : ''} avec vous.</span>`);
  if (!lines.length) lines.push('Aucune cendre gagnée pendant cette descente.');
  return `<section class="oss-end-ashes" aria-labelledby="oss-end-ash">
    <h2 id="oss-end-ash" class="oss-sec-title">${cendreIcon()}Cendres</h2>
    <ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>
    <p class="oss-sec-hint">La Chapelle en garde <span class="num">${core.fmt(s.meta.cendresBank)}</span>.</p>
  </section>`;
}

export function render({ core, s }) {
  const run = s.run;
  if (!run) {
    return `<main class="screen oss oss-end" data-oss-screen="end" data-key="oss-end">
      <p class="oss-sec-hint">La descente est terminée.</p>
      <div class="action-bar oss-foot"><button class="btn btn-primary btn-lg" type="button" data-act="oss-end-home">Retour à l’accueil</button></div>
    </main>`;
  }
  const won = run.phase === 'victory';
  const biome = BIOMES[run.map.biome];
  const killerId = currentNode(run)?.enemyId;
  const killer = !won && killerId ? ENEMIES[killerId]?.name : null;
  // le portrait de qui vous a tué : seulement si la run le dit (salle de combat où l'on est tombé)
  const killerNode = killer ? currentNode(run) : null;
  const killerRank = killerNode?.kind === 'boss' ? 'boss' : killerNode?.kind === 'elite' ? 'elite' : 'normal';
  const killerPic = killer ? portrait(ART.enemyPortrait, killerId, { size: 96, rank: killerRank, ribbon: false }) : '';
  const cercle = run.cercle ?? 0;
  const her = HERITAGES[run.heritage]?.name ?? 'Sans héritage';
  const sub = won
    ? `Le gardien du Puits est tombé. Les ${BIOME_COUNT} biomes sont traversés.`
    : `${killer ? `${killer} vous a eu` : 'Vous êtes tombé'} dans ${biome?.name ?? 'la crypte'}, biome ${run.biomeIndex + 1} sur ${BIOME_COUNT}.`;
  const record = [`${her}, ${cercle > 0 ? `cercle ${cercle}` : 'sans cercle'}.`];
  if (won && cercle < MAX_CERCLE && (s.meta.cercleMax ?? 0) >= cercle + 1) record.push(`Le cercle ${cercle + 1} vous est ouvert : ${CERCLES[cercle + 1]?.desc ?? ''}`);
  else if (won && cercle >= MAX_CERCLE) record.push('Le dernier cercle est franchi.');
  if (won) {
    const wins = s.meta.heritageWins?.[run.heritage] ?? 0;
    if (wins > 0) record.push(wins === 1 ? `Première victoire avec ${her}.` : `${core.fmt(wins)} victoires avec ${her}.`);
  }
  const killerBox = killerPic ? `<span class="oss-end-killer is-${killerRank}" aria-hidden="true">${killerPic}</span>` : '';
  const scene = scenePlate(won ? 'fin-victoire' : 'fin-defaite', { cls: killerBox ? 'oss-end-scene has-killer' : 'oss-end-scene', after: killerBox });
  return `<main class="screen oss oss-end ${won ? 'is-victory' : 'is-defeat'}" data-oss-screen="end" data-key="oss-end">
    <header class="oss-end-head">
      ${scene || killerBox}
      <h1 class="oss-end-title">${won ? 'Victoire' : 'Mort'}</h1>
      <p class="oss-end-sub">${core.esc(sub)}</p>
    </header>
    ${path(core, run, won)}
    <ul class="oss-end-record">${record.map((r) => `<li>${kwText(r)}</li>`).join('')}</ul>
    ${stats(core, run)}
    ${ashes(core, s, run, won)}
    <div class="action-bar oss-foot">
      <button class="btn btn-secondary" type="button" data-act="oss-end-home">Retour à l’accueil</button>
      <button class="btn btn-primary btn-lg" type="button" data-act="oss-end-new">Nouvelle descente</button>
    </div>
  </main>`;
}

/** Dessine le cadre de la vignette à sa taille. */
export function after() {
  const root = document.querySelector('#app .oss-end');
  if (root) drawFrames(root);
}

export const actions = {
  'oss-end-new': (_el, core) => session.go(core, 'prerun'),
  'oss-end-home': (_el, core) => session.go(core, 'home'),
};
