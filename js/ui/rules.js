// Onglet Règles : le barème, le tour, la fin, les règles orales, puis les pouvoirs par rareté (avec leur part des tirages).
import { SCORE_TABLE } from '../rules.js';
import { POWERS, RARITIES, RARITY_ORDER, POWER_DIE, DIE_STYLES } from '../powers.js';
import { powerBadge } from './power-icons.js';
import { isDesk } from './wide.js';

const DIE_TITLE = { obsidian: 'Dé d’obsidienne (noir)', marble: 'Dé de marbre (gris)', amber: 'Dé d’ambre (jaune)' };

export const title = 'Règles';

export function powersRulesHtml(core) {
  const total = RARITY_ORDER.reduce((s, x) => s + RARITIES[x].weight, 0);
  return `<h3>Mode Pouvoirs</h3>
    <ul>
      <li>En début de partie, chaque joueur tire 5 pouvoirs et en garde 3. Plus un pouvoir est rare, moins il sort.</li>
      <li>Deux fois, il peut verrouiller 1 ou 2 pouvoirs et relancer les autres.</li>
      <li>Chaque pouvoir va toujours sur le même dé : obsidienne (noir), marbre (gris) ou ambre (jaune). On garde un pouvoir par dé.</li>
      <li>En jeu, touche le dé de la bonne couleur, puis sa face : l'app applique le pouvoir.</li>
    </ul>
    <p class="muted pw-odds">Tirages : ${RARITY_ORDER.map((r) => `${RARITIES[r].label} ${Math.round((RARITIES[r].weight / total) * 100)} %`).join(' · ')}</p>
    ${DIE_STYLES.map((st) => {
      const ids = Object.keys(POWERS)
        .filter((id) => POWER_DIE[id] === st)
        .sort((a, b) => RARITY_ORDER.indexOf(POWERS[b].rarity) - RARITY_ORDER.indexOf(POWERS[a].rarity));
      return `<h4 class="pw-tier">${DIE_TITLE[st]}</h4>
      <ul class="pw-rules">${ids
        .map((id) => `<li>${powerBadge(id, st, '28px')}<span><b>${core.esc(POWERS[id].name)}</b> <small class="r-${POWERS[id].rarity} pw-rarity-t">${RARITIES[POWERS[id].rarity].label}</small> : ${core.esc(POWERS[id].desc)}</span></li>`)
        .join('')}</ul>`;
    }).join('')}`;
}

export function render(_game, core) {
  const rows = SCORE_TABLE.map((r) => `<tr><td>${r.what}</td><td>${r.points}</td></tr>`).join('');
  const turn = `
        <h3>Le tour</h3>
        <ul>
          <li>Lance les dés, puis mets de côté au moins un dé qui marque.</li>
          <li>Relance le reste… ou encaisse tes points.</li>
          <li>Rien ne marque : les points du tour sont perdus.</li>
          <li>Tous les dés ont marqué : relance-les tous !</li>
          <li>Les combinaisons comptent dans un même lancer.</li>
        </ul>
        <h3>La fin</h3>
        <ul>
          <li>Dès qu'un joueur atteint l'objectif, ceux qui n'ont pas joué dans la manche ont un dernier tour.</li>
          <li>Le meilleur score gagne ; l'égalité est possible.</li>
          <li>À la revanche, le gagnant commence ; après une égalité, c'est au joueur suivant.</li>
        </ul>
        <h3>Règles orales</h3>
        <p>Le premier qui crie le nom de la règle l'emporte (bouton « Règles orales » en jeu).</p>
        <ul>
          <li><b>Trou de bite</b> : 2, 2, 4, 4, 6, 6 au premier lancer des six dés. Le premier qui le crie gagne : le lanceur rejoue, un autre joueur prend 250 points.</li>
          <li><b>Fion</b> : il reste 3 dés et le lancer fait une paire. Le premier qui le crie gagne : le lanceur change le 3e dé pour faire un brelan (main chaude, il relance tout) ; si c'est un autre joueur, le lanceur perd tout son tour. Crié sans paire : le lanceur ne marque rien (tour perdu), un autre joueur perd 500 points. Si plusieurs joueurs le crient à tort, chacun perd 500 points.</li>
          <li><b>Duel en ligne</b> : pas de Trou de bite. Fion, mêmes règles : un bouton « Fion ! » paraît chez les deux joueurs, le même temps, après chaque lancer de 3 dés, paire ou non ; le premier qui le touche l'emporte. Le lanceur attend qu'il disparaisse pour jouer.</li>
          <li><b>Contre un bot</b> : les bots crient « Fion » eux aussi, plus ou moins vite selon leur tempérament. Sois plus rapide qu'eux.</li>
        </ul>
      `;
  const scale = `
        <h3>Le barème</h3>
        <table class="score-table"><tbody>${rows}</tbody></table>
        <p class="ex">Ex. : quatre 2 = 400, cinq 2 = 800, six 2 = 1 600.</p>
      `;
  // Agrandi sur ordinateur (bouton Agrandir) : trois colonnes équilibrées, le barème en tête de la première
  // (css/wide-panes.css). Ailleurs : le gabarit d'origine.
  if (isDesk() && core.paneIsPage?.()) {
    return `<h2 class="pane-title">Règles du Farkle</h2>
    <div class="rules-page">
      <section class="rules-scale">${scale}</section>
      <section class="rules-turn">${turn}</section>
      <section class="rules-powers" id="rules-powers">${powersRulesHtml(core)}</section>
    </div>`;
  }
  return `<h2 class="pane-title">Règles du Farkle</h2>
    <div class="rules-cols">
      <section>${scale}</section>
      <section>${turn}</section>
    </div>
    <section class="rules-powers" id="rules-powers">${powersRulesHtml(core)}</section>`;
}

/** Ouvert depuis « Les pouvoirs » : on descend jusqu'à la liste des pouvoirs. */
export function after(root, _core, arg) {
  if (arg?.powers) root.querySelector('#rules-powers')?.scrollIntoView({ block: 'start' });
}

export const actions = {};
