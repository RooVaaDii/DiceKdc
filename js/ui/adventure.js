// Mode Aventure (prototype, pré-prod) : bandeau du boss dans l'écran de jeu, écran des récompenses
// (dés pipés) entre deux boss, et fin d'aventure. La logique est dans js/adventure.js.
import * as ADV from '../adventure.js';
import { POWERS, RARITIES, POWER_DIE } from '../powers.js';
import { STYLE_WORD, dieLook } from '../dice-styles.js';
import { powerBadge } from './power-icons.js';
import { dieHtml } from './die.js';

const STYLE_NAME = { obsidian: 'noir (obsidienne)', marble: 'gris (marbre)', amber: 'jaune (ambre)' };
const rarityTag = (id) => `<span class="pill pw-rarity r-${POWERS[id].rarity}">${RARITIES[POWERS[id].rarity].label}</span>`;

/** Haut de l'écran de jeu, à la place de l'objectif : « Boss 2/6 · Niv. 2 ». */
export function goalHtml(g) {
  const a = g.adventure;
  return `<span class="goal-k">Boss</span> <span class="goal-v num">${a.stage + 1}/${ADV.BOSSES.length}</span> <span class="goal-k">· Niv.</span> <span class="goal-v num">${a.level}</span>`;
}

/* ---------- Explication du mode, au début de l'aventure (chaque appareil, une fois) ---------- */

const RULE_HELP = {
  armor: (n) => `<b>Armure</b> : chaque encaissement lui fait ${n} de moins.`,
  shield: (n) => `<b>Bouclier</b> : un encaissement de moins de ${n} ne le blesse pas.`,
  rage: (n) => `<b>Rage</b> : chaque « rien ne marque » le soigne de ${n}.`,
  regen: (n) => `<b>Régénération</b> : il regagne ${n} PV au début de chaque manche.`,
};

/** Contenu de la fenêtre « Le mode Aventure ». */
export function introHtml(g, core) {
  const n = g.players.length;
  const bosses = ADV.BOSSES.map((b, i) => {
    const hp = Math.round((b.hp * n) / 2 / 50) * 50;
    const rules = b.rules.map((r) => RULE_HELP[r.type](r.n)).join(' ');
    return `<li><span class="advi-k num">${i + 1}</span><span><b>${core.esc(b.name)}</b> · ${core.fmt(hp)} PV · ${b.rounds} manches${rules ? `<br><small>${rules}</small>` : ''}</span></li>`;
  }).join('');
  return `<h2 class="sheet-title">Le mode Aventure</h2>
  <div class="advi">
    <p class="advi-lead">Vous jouez <b>ensemble</b>, contre une suite de 6 boss. Vous gagnez ou perdez tous ensemble.</p>
    <h3>Comment jouer</h3>
    <ul>
      <li>Les tours se jouent comme d'habitude : on lance, on garde ce qui marque, on relance ou on encaisse.</li>
      <li><b>Chaque point encaissé blesse le boss</b>, quel que soit le joueur. Sa barre rouge descend.</li>
      <li>« Rien ne marque » ne le blesse pas. Les pouvoirs et les règles orales comptent comme d'habitude.</li>
    </ul>
    <h3>Le temps</h3>
    <ul>
      <li>Chaque boss doit tomber en un nombre de <b>manches</b> (une manche = un tour de chacun).</li>
      <li>S'il tient encore après sa dernière manche : <b>défaite</b>, l'aventure est finie.</li>
    </ul>
    <h3>Avancer</h3>
    <ul>
      <li>Boss vaincu : l'équipe monte d'un <b>niveau</b>.</li>
      <li>Chacun à son tour choisit <b>un dé pipé parmi 3</b>, puis touche celui de ses 6 dés qu'il remplace (ou garde ses dés).${g.virtual ? '' : ' Avec vos vrais dés, chaque pouvoir va sur le dé de sa couleur : noir, gris ou jaune.'}</li>
      <li>Les dés pipés restent toute l'aventure. À chaque boss, les scores repartent à zéro et les pouvoirs « 1× par partie » sont de nouveau disponibles.</li>
      <li>Les 6 boss vaincus : <b>victoire</b>.</li>
    </ul>
    <h3>Les boss (à ${n})</h3>
    <ol class="advi-boss">${bosses}</ol>
  </div>
  <div class="sheet-actions"><button class="btn btn-primary btn-block" type="button" data-act="close">En route !</button></div>`;
}

const SEEN_KEY = 'dk-adv-intro';
function seen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
  } catch {
    return [];
  }
}

/** Au début d'une aventure, sur chaque appareil : la fenêtre d'explication (une fois par aventure). */
export function maybeIntro(g, core) {
  if (!g?.adventure || g.phase !== 'playing' || g.adventure.stage !== 0 || core.windowOpen()) return;
  const list = seen();
  if (list.includes(g.id)) return;
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([g.id, ...list].slice(0, 20)));
  } catch {
    /* stockage plein ou bloqué */
  }
  core.openModal(introHtml(g, core), 'adv-intro');
}

/** Bandeau du boss : nom, manche, barre de vie, règles. */
export function bannerHtml(g, core) {
  const f = ADV.fightOf(g);
  if (!f) return '';
  const { boss } = f;
  const pct = Math.max(0, Math.round((f.hp / boss.maxHp) * 100));
  const last = f.roundsLeft <= 1;
  const rules = boss.rules.map((r) => `<span class="boss-rule">${core.esc(ADV.ruleText(r))}</span>`).join('');
  return `<section class="boss" data-key="boss" aria-label="${core.esc(boss.name)}, ${core.fmt(f.hp)} points de vie sur ${core.fmt(boss.maxHp)}">
    <div class="boss-top"><span class="boss-name">${core.esc(boss.name)}</span><button class="boss-help" type="button" data-act="adv-help" aria-label="Le mode Aventure : explications">?</button><span class="boss-round${last ? ' is-last' : ''}">${last ? 'Dernière manche' : `Manche ${f.round}/${boss.rounds}`}</span></div>
    <div class="boss-bar" style="--hp:${pct}%"><span class="boss-fill"></span><span class="boss-hp num">${core.fmt(f.hp)} / ${core.fmt(boss.maxHp)}</span></div>
    ${rules ? `<div class="boss-rules">${rules}</div>` : ''}
  </section>`;
}

/** Les 6 dés d'un joueur, ses dés pipés dans leur matière, emblème en filigrane. */
function diceRow(g, i, core, { pick = null } = {}) {
  const p = g.players[i];
  const forced = pick ? ADV.slotFor(g, pick) : null; // vrais dés : le dé de sa matière
  const n = g.diceCount;
  const marks = Array.from({ length: n }, (_, c) => (p.powers ?? []).find((x) => x.c === c)?.id ?? null);
  return Array.from({ length: n }, (_, c) => {
    const id = marks[c];
    const look = dieLook(g, c, i);
    const label = id ? `Remplacer ${POWERS[id].name}` : `Remplacer un dé ordinaire`;
    const die = dieHtml(id ? 6 : 1, { color: look, mark: id, size: '46px', key: `rw${c}` });
    if (!pick || (forced != null && c !== forced)) return `<span class="rw-die${pick ? ' is-off' : ''}">${die}<small>${id ? core.esc(POWERS[id].short) : 'ordinaire'}</small></span>`;
    return `<button class="rw-die is-slot" type="button" data-act="adv-place" data-c="${c}" aria-label="${core.esc(label)}">${die}<small>${id ? core.esc(POWERS[id].short) : 'ordinaire'}</small></button>`;
  }).join('');
}

/** Écran entre deux boss : chaque joueur choisit un dé pipé parmi 3 et le dé qu'il remplace. */
export function render(g, core) {
  const a = g.adventure;
  const r = a.reward;
  const p = g.players[r.player];
  const slain = ADV.BOSSES[a.stage];
  const nextBoss = ADV.BOSSES[a.stage + 1];
  const away = !core.isLocalTurn();
  const k = r.done.length + 1;
  const cards = r.offers
    .map((id) => {
      const P = POWERS[id];
      const on = r.pick === id;
      return `<div class="card row pw-card r-${P.rarity} ${on ? 'on' : ''}" data-key="${id}" data-act="adv-pick" data-id="${id}" role="button" tabindex="0" aria-pressed="${on}">
        <span class="pw-art">${powerBadge(id, POWER_DIE[id], '44px', 'card-die')}</span>
        <span class="row-main stack pw-body" style="--gap:4px">
          <span class="cluster pw-top"><span class="t-17 pw-name">${core.esc(P.name)}</span>${rarityTag(id)}</span>
          <span class="pw-desc muted">${core.esc(P.desc)}</span>
          <span class="pw-state hint pw-die-of">Dé ${STYLE_WORD[POWER_DIE[id]] ?? ''}</span>
        </span>
      </div>`;
    })
    .join('');
  const hint = away
    ? `${core.esc(p.name)} choisit son dé pipé sur son appareil.`
    : r.pick
      ? ADV.slotFor(g, r.pick) != null
        ? `${core.esc(POWERS[r.pick].name)} va sur votre dé ${STYLE_NAME[POWER_DIE[r.pick]]} : touchez-le pour confirmer.`
        : `Touchez le dé à remplacer par ${core.esc(POWERS[r.pick].name)}.`
      : 'Choisissez un dé pipé, ou gardez vos dés.';
  return `
  <main class="screen draft adventure-reward ${away ? 'bot-turn' : ''}">
    <header class="stack draft-head" style="--gap:4px">
      <p class="hint draft-step">${core.esc(slain.name)} est vaincu · Niveau ${a.level} · joueur ${k} sur ${g.players.length}</p>
      <h1 class="t-32 draft-who">${core.esc(p.name)}</h1>
      <p class="muted draft-hint">${hint}</p>
    </header>
    <section class="stack draft-cards pw-cards" aria-label="Dés pipés proposés" style="margin-top:16px">${cards}</section>
    <section class="rw-dice${r.pick && !away ? ' is-picking' : ''}" aria-label="Dés de ${core.esc(p.name)}">${diceRow(g, r.player, core, { pick: away ? null : r.pick })}</section>
    <p class="hint rw-next">Prochain boss : ${core.esc(nextBoss?.name ?? '')}</p>
    <div class="action-bar draft-actions">
      <button class="icon-btn draft-undo" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} aria-label="Annuler la dernière action">${core.ico('undo')}</button>
      <button class="btn btn-secondary" type="button" data-act="adv-skip" ${away ? 'disabled' : ''}>Garder mes dés</button>
    </div>
  </main>`;
}

/** Fin d'aventure : victoire (tous les boss) ou défaite (manches épuisées). */
export function overHtml(g, core) {
  const a = g.adventure;
  const won = a.phase === 'done';
  const f = ADV.fightOf(g);
  const boss = ADV.BOSSES[a.stage];
  const party = g.players
    .map((p, i) => {
      const dice = diceRow(g, i, core);
      return `<li class="row rk adv-player"><span class="row-main"><span class="rk-name">${core.esc(p.name)}</span><span class="rw-dice is-small">${dice}</span></span></li>`;
    })
    .join('');
  const beaten = a.won.length;
  return `
  <main class="screen over adventure-over players-${g.players.length}">
    <header class="stack over-head" style="--gap:4px">
      <h1 class="t-32 over-title">${won ? 'Victoire !' : 'Défaite'}</h1>
      <p class="muted over-sub">${
        won
          ? `Les ${ADV.BOSSES.length} boss sont tombés.`
          : `${core.esc(boss?.name ?? '')} tient encore (${core.fmt(f?.hp ?? 0)} PV). ${beaten ? `${beaten} boss vaincu${beaten > 1 ? 's' : ''}` : 'Aucun boss vaincu'}, niveau ${a.level}.`
      }</p>
    </header>
    <ol class="list rk-list" style="margin-top:16px">${party}</ol>
    <button class="btn btn-ghost over-undo" type="button" data-act="undo" ${core.canUndo() ? '' : 'disabled'} style="margin-top:8px">${core.ico('undo')}Annuler le dernier coup</button>
    <div class="action-bar over-actions">
      <button class="btn btn-secondary over-new" type="button" data-act="over-new">Menu</button>
      <button class="btn btn-primary over-rematch" type="button" data-act="over-rematch">Nouvelle aventure</button>
    </div>
  </main>`;
}

export const actions = {
  'adv-help': (_el, core) => core.openModal(introHtml(core.getGame(), core), 'adv-intro'),
  'adv-pick': (el, core) => core.act((s) => ADV.rewardPick(s, el.dataset.id)),
  'adv-place': (el, core) => core.act((s) => ADV.rewardPlace(s, Number(el.dataset.c))),
  'adv-skip': (_el, core) => core.act((s) => ADV.rewardSkip(s)),
};
