// Onglet Table : tables ouvertes à rejoindre, table en direct (code, QR, partage, rejoindre, quitter).
// On n'est jamais à une table sans l'avoir ouverte ou rejointe ici (ou par un lien d'invitation).
import qrcode from '../vendor/qrcode.mjs';
import { inviteUrl } from '../live.js';
import { headHtml, isHead, defaultHead } from '../heads.js';
import { stopSearch, inDuel } from './online.js';

export const title = 'Table';

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code du lien d'invitation"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#ffffff"/><path d="${d}" fill="#0d060b"/></svg>`;
}

export function statusHtml(core) {
  return `<p id="invite-status" class="live-status s-${core.live.status}"><i></i>${core.liveLabel()}</p>`;
}

function joinForm() {
  return `<form class="join-form" data-form="table-join">
      <label class="join-label" for="join-code">Rejoindre avec un code</label>
      <div class="cluster join-row" style="flex-wrap:nowrap">
        <input id="join-code" class="input code-input" name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"
          enterkeyhint="go" placeholder="ABCDE" aria-label="Code de la table" style="flex:1;min-width:0">
        <button class="btn btn-primary table-join" type="submit">Rejoindre</button>
      </div>
      <p class="join-err" role="alert"></p>
    </form>`;
}

/* ---------- Tables ouvertes (GET /api/tables), rafraîchies tant que l'onglet est ouvert ---------- */

let openTables = null; // null : pas encore chargé ; [] : aucune ; 'off' : serveur injoignable
let poll = 0;

const MODES = { classic: 'Classique', powers: 'Pouvoirs', adventure: 'Campagne' };

function tableRow(t, core) {
  const players = (Array.isArray(t.players) ? t.players : []).filter((p) => p && typeof p === 'object');
  const heads = players
    .slice(0, 6)
    .map((p) => headHtml(isHead(p.head) ? p.head : defaultHead(p.name), 'ot-head'))
    .join('');
  const names = players.length ? players.map((p) => core.esc(p.name)).join(', ') : 'En attente de joueurs';
  const state = t.phase === 'waiting' || !players.length ? 'Partie pas encore lancée' : `${MODES[t.mode] ?? 'Partie'} · manche ${core.num(t.round) || 1}`;
  return `<li class="ot-row">
      <span class="ot-heads">${heads}</span>
      <span class="ot-main"><b class="ot-names">${names}</b><span class="ot-sub">${state} · ${core.plural(t.peers, 'appareil')}</span></span>
      <button class="btn btn-primary ot-join" type="button" data-act="table-join-open" data-code="${core.esc(t.code)}" aria-label="Rejoindre la table ${core.esc(t.code)}">Rejoindre</button>
    </li>`;
}

function openListHtml(core) {
  let body;
  if (openTables === null) body = `<p class="pane-text muted">Recherche des tables…</p>`;
  else if (openTables === 'off') body = `<p class="pane-text muted">Liste indisponible hors ligne. Entre le code de la table.</p>`;
  else if (!openTables.length) body = `<p class="pane-text muted">Aucune table ouverte pour l’instant.</p>`;
  else body = `<ul class="list ot-list">${openTables.map((t) => tableRow(t, core)).join('')}</ul>`;
  return `<section id="open-tables" class="open-tables"><h3 class="ot-title">Tables en cours</h3>${body}</section>`;
}

async function loadTables(core) {
  try {
    const r = await fetch('/api/tables', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const data = await r.json();
    openTables = Array.isArray(data?.tables) ? data.tables.filter((t) => t && t.code !== core.live.code) : [];
  } catch {
    openTables = 'off';
  }
  const el = document.querySelector('#open-tables');
  if (el && core.paneName() === 'table' && !core.live.active) el.outerHTML = openListHtml(core);
}

function startPolling(core) {
  if (poll) return;
  loadTables(core);
  poll = setInterval(() => {
    if (core.paneName() !== 'table' || core.live.active || document.visibilityState !== 'visible') {
      if (core.paneName() !== 'table') stopPolling();
      return;
    }
    loadTables(core);
  }, 8000);
}

function stopPolling() {
  clearInterval(poll);
  poll = 0;
}

export function render(_game, core) {
  const { live } = core;
  // duel en ligne en cours : pas de table (elle recevrait la partie du duel)
  if (!live.active && inDuel(core)) return `<h2 class="pane-title">Table</h2><p class="pane-text">Un duel en ligne est en cours : la table attendra la fin du duel.</p>`;
  if (!live.active) {
    return `<h2 class="pane-title">Table</h2>
    <p class="pane-text">Joue la même partie sur plusieurs appareils : chacun voit les coups en direct et peut jouer.</p>
    ${core.getGame() ? '<p class="pane-text muted ol-refer-txt">Pour affronter un joueur que tu ne connais pas : Jouer, puis En ligne.</p>' : `<button class="row card ol-refer" type="button" data-act="online-open"><span class="row-main">Pour affronter un joueur que tu ne connais pas : Jouer, puis En ligne</span>${core.ico('chevron', 'ol-refer-go')}</button>`}
    ${openListHtml(core)}
    ${joinForm()}
    <div class="table-open-wrap">
      <p class="pane-text">Ou ouvre une table depuis cet appareil :</p>
      <button class="btn btn-secondary btn-block table-open" type="button" data-act="table-open">Ouvrir une table</button>
    </div>`;
  }
  const url = inviteUrl(live.code);
  return `<h2 class="pane-title">Table ${live.code}</h2>
    <div class="invite">
      ${qrSvg(url)}
      <div class="invite-info">
        <p class="pane-text">Les autres scannent ce code ou ouvrent le lien : tout le monde voit la partie en direct et peut jouer.</p>
        <p class="invite-code" aria-label="Code de la table">${live.code}</p>
        ${statusHtml(core)}
        <div class="table-share">
          ${navigator.share ? `<button class="btn btn-primary table-share-btn" type="button" data-act="table-share">Partager</button>` : ''}
          <button class="btn btn-secondary table-copy" type="button" data-act="table-copy">Copier le lien</button>
        </div>
        <button class="btn btn-ghost table-leave" type="button" data-act="table-leave">Quitter la table (jouer seul ici)</button>
      </div>
    </div>`;
}

let shownCode = null;
export function after(_root, core) {
  shownCode = core.live.code;
  if (!core.live.active) startPolling(core);
  else stopPolling();
}

/** La table a changé : on redessine si elle s'est ouverte ou fermée (ou a changé de code), sinon on met le statut à jour. */
export function sync(core) {
  if (core.paneName() !== 'table') return;
  if (shownCode !== core.live.code) return core.refreshPane('table');
  const st = document.querySelector('#invite-status');
  if (st) st.outerHTML = statusHtml(core);
}

/** Une table et une recherche d'adversaire en ligne ne vont pas ensemble : rejoindre ou ouvrir une table l'arrête. */
const NO_SEARCH = 'Tu rejoins une table : la recherche en ligne s’arrête.';

export function submit(form, core) {
  stopSearch(core, NO_SEARCH);
  const err = core.joinTable(form.elements.code.value);
  if (err) {
    const el = form.querySelector('.join-err');
    if (el) el.textContent = err;
  }
}

export const actions = {
  'table-join-open': (el, core) => {
    stopSearch(core, NO_SEARCH);
    core.joinTable(el.dataset.code);
  },
  'table-open': (_el, core) => {
    stopSearch(core, 'Tu ouvres une table : la recherche en ligne s’arrête.');
    core.openTable();
    core.refreshPane('table');
  },
  'table-leave': (_el, core) => core.leaveTable(),
  'table-share': (_el, core) => {
    const code = core.live.code;
    navigator.share?.({ title: 'Farkle', text: `Rejoins la table ${code}`, url: inviteUrl(code) }).catch(() => {});
  },
  'table-copy': (_el, core) => {
    const url = inviteUrl(core.live.code);
    navigator.clipboard?.writeText(url).then(
      () => core.toast('Lien copié', { now: true }),
      () => core.toast(url, { ms: 4000, now: true })
    );
  },
};
