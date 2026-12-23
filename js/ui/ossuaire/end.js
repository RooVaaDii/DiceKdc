// L'Ossuaire, fin de descente (phase victory ou defeat, view 'end') : l'issue, le chemin suivi biome par biome
// (et où l'on est tombé), héritage et cercle, cercle ouvert par la victoire, statistiques, bilan des cendres.
// La fin est déjà enregistrée dans la méta (finishCombat / session.finish) : cet écran ne fait que lire.
// Barre du bas : « Nouvelle descente » (principal, vers la préparation) et « Retour à l'accueil ».
// Les cendres disent ce qu'elles permettent (unlockGoal), avec un bouton vers la Chapelle.
// Actions : oss-end-new, oss-end-home, oss-end-chapel. Quitter l'écran oublie la run finie (session.go).
// En tête : l'issue (Mort ou Victoire) et sa phrase. Puis le chemin suivi en strates (DECISIONS-DECORS.md, variante A) :
// chaque biome traversé est une bande de son décor, nommée dans son centre, « Traversé » ou « Tombé ici » ; le tueur,
// en autocollant, se tient dans la dernière. La vignette peinte de fin n'est plus montrée ici : les strates en tiennent lieu.
import * as session from './session.js';
import { BIOME_COUNT, cendreIcon } from './kit.js';
import { kwText } from './glossary.js';
import { BIOMES, CERCLES, ENEMIES, HERITAGES, MAX_CERCLE } from '../../ossuaire/content/index.js';
import { currentNode } from '../../ossuaire/core/run.js';
import { unlockGoal } from '../../ossuaire/core/meta.js';
import * as ART from './art.js';

/** Dessin de ./art.js protégé : un dessin en erreur donne '', jamais un écran cassé. */
const portrait = (fn, ...args) => {
  try {
    return typeof fn === 'function' ? fn(...args) ?? '' : '';
  } catch {
    return '';
  }
};

/**
 * Les biomes traversés, empilés en strates (DECISIONS-DECORS.md, variante A) : chaque bande est le décor du biome,
 * son nom dans le centre libre, « Traversé » ou « Tombé ici ». Le tueur se tient dans la strate où l'on est tombé,
 * en autocollant (art.js, opts.sticker).
 */
function strata(core, run, won, killer) {
  const last = run.biomePath.length - 1;
  return `<ol class="oss-end-strata" aria-label="Chemin suivi">
    ${run.biomePath.map((id, i) => {
      const b = BIOMES[id];
      const fell = !won && i === last;
      const who = fell && killer ? `<span class="oss-end-killer" aria-hidden="true">${portrait(ART.enemyPortrait, killer.id, { sticker: true })}</span>` : '';
      return `<li class="oss-end-stratum oss-dc${fell ? ' is-fell' : ''}${who ? ' has-killer' : ''}" data-oss-decor data-biome="${core.esc(id)}" data-key="p${i}">
        <span class="oss-dc-bg" aria-hidden="true">${portrait(ART.biomeArt, id, { size: 'lg' })}</span>
        <span class="oss-dc-ctr">
          <span class="oss-dc-halo" data-oss-veil="halo" aria-hidden="true"></span>
          ${who}
          <span class="oss-dc-k">${fell ? `${core.ico('skull')}Tombé ici` : 'Traversé'}</span>
          <span class="oss-dc-t">${core.esc(b?.name ?? id)}</span>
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

/** « Vous pouvez débloquer X » ou « Encore N cendres pour X » ; rien quand tout est acquis. */
function goal(core, meta) {
  const { buyable, next } = unlockGoal(meta);
  if (!buyable.length && !next) return '';
  const more = buyable.length - 1;
  const text = buyable.length
    ? `Vous pouvez débloquer <b>${core.esc(buyable[0].name)}</b>${more > 0 ? `, ou ${more === 1 ? 'un autre déblocage' : `${more} autres`}` : ''}.`
    : `Encore <b class="num">${core.fmt(next.missing)}</b> cendre${next.missing > 1 ? 's' : ''} pour <b>${core.esc(next.def.name)}</b>.`;
  return `<p class="oss-end-goal">${text}</p>
    <button class="btn btn-secondary btn-block" type="button" data-act="oss-end-chapel">Aller à la Chapelle</button>`;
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
    ${goal(core, s.meta)}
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
  return `<main class="screen oss oss-end ${won ? 'is-victory' : 'is-defeat'}" data-oss-screen="end" data-key="oss-end">
    <header class="oss-end-head">
      <h1 class="oss-end-title">${won ? 'Victoire' : 'Mort'}</h1>
      <p class="oss-end-sub">${core.esc(sub)}</p>
    </header>
    ${strata(core, run, won, killer ? ENEMIES[killerId] : null)}
    <ul class="oss-end-record">${record.map((r) => `<li>${kwText(r)}</li>`).join('')}</ul>
    ${ashes(core, s, run, won)}
    ${stats(core, run)}
    <div class="action-bar oss-foot">
      <button class="btn btn-secondary" type="button" data-act="oss-end-home">Retour à l’accueil</button>
      <button class="btn btn-primary btn-lg" type="button" data-act="oss-end-new">Nouvelle descente</button>
    </div>
  </main>`;
}

export const actions = {
  'oss-end-new': (_el, core) => session.go(core, 'prerun'),
  'oss-end-home': (_el, core) => session.go(core, 'home'),
  'oss-end-chapel': (_el, core) => {
    const { ui } = session.state();
    ui.chapel = { ...ui.chapel, tab: 'unlocks' };
    session.go(core, 'chapel');
  },
};
