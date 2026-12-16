// Onglet Règles : le tour, la fin, le barème, puis les pouvoirs par rareté (avec leur part des tirages).
import { SCORE_TABLE } from '../rules.js';
import { POWERS, RARITIES, RARITY_ORDER } from '../powers.js';
import { powerIcon } from './power-icons.js';

export const title = 'Règles';

export function powersRulesHtml(core) {
  const total = RARITY_ORDER.reduce((s, x) => s + RARITIES[x].weight, 0);
  return `<h3>Mode Pouvoirs</h3>
    <ul>
      <li>En début de partie, chaque joueur tire 5 pouvoirs et en garde 3. Plus un pouvoir est rare, moins il sort.</li>
      <li>Deux fois, il peut verrouiller 1 ou 2 pouvoirs et relancer les autres.</li>
      <li>Chaque pouvoir gardé est attaché à un vrai dé de couleur : c'est votre dé pipé.</li>
      <li>En jeu, touchez le dé de la bonne couleur, puis sa face : l'app applique le pouvoir.</li>
    </ul>
    ${RARITY_ORDER.map((r) => {
      const ids = Object.keys(POWERS).filter((id) => POWERS[id].rarity === r);
      return `<h4 class="pw-tier r-${r}">${RARITIES[r].label} <small class="muted">(${Math.round((RARITIES[r].weight / total) * 100)} % des tirages)</small></h4>
      <ul class="pw-rules">${ids.map((id) => `<li>${powerIcon(id)}<span><b>${core.esc(POWERS[id].name)}</b> : ${core.esc(POWERS[id].desc)}</span></li>`).join('')}</ul>`;
    }).join('')}`;
}

export function render(_game, core) {
  const rows = SCORE_TABLE.map((r) => `<tr><td>${r.what}</td><td>${r.points}</td></tr>`).join('');
  return `<h2 class="pane-title">Règles de la taverne</h2>
    <div class="rules-cols">
      <section>
        <h3>Le tour</h3>
        <ul>
          <li>Lancez les dés, puis mettez de côté au moins un dé qui marque.</li>
          <li>Relancez le reste… ou encaissez vos points.</li>
          <li>Rien ne marque : les points du tour sont perdus.</li>
          <li>Tous les dés ont marqué : relancez-les tous !</li>
          <li>Les combinaisons comptent dans un même lancer.</li>
          <li><b>Trou de bite</b> : 2, 2, 4, 4, 6, 6 au premier lancer des six dés. Le premier qui le crie gagne : le lanceur rejoue, un autre joueur prend 250 points.</li>
        </ul>
        <h3>La fin</h3>
        <ul>
          <li>Dès qu'un joueur atteint l'objectif, ceux qui n'ont pas joué dans la manche ont un dernier tour.</li>
          <li>Le meilleur score gagne ; l'égalité est possible.</li>
        </ul>
      </section>
      <section>
        <h3>Le barème</h3>
        <table class="score-table"><tbody>${rows}</tbody></table>
        <p class="ex">Ex. : quatre 2 = 400, cinq 2 = 800, six 2 = 1 600.</p>
      </section>
    </div>
    <section class="rules-powers" id="rules-powers">${powersRulesHtml(core)}</section>`;
}

/** Ouvert depuis « Les pouvoirs » : on descend jusqu'à la liste des pouvoirs. */
export function after(root, _core, arg) {
  if (arg?.powers) root.querySelector('#rules-powers')?.scrollIntoView({ block: 'start' });
}

export const actions = {};
