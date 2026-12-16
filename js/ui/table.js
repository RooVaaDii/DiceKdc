// Onglet Table : table en direct (code, QR, partage, rejoindre, quitter).
import qrcode from '../vendor/qrcode.mjs';
import { inviteUrl } from '../live.js';

export const title = 'Table';

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code du lien d'invitation"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fffaf0"/><path d="${d}" fill="#2b1a0e"/></svg>`;
}

export function statusHtml(core) {
  return `<p id="invite-status" class="live-status s-${core.live.status}"><i></i>${core.liveLabel()}</p>`;
}

function joinForm() {
  return `<form class="join-form" data-form="table-join">
      <label class="join-label" for="join-code">Rejoindre avec un code</label>
      <div class="join-row">
        <input id="join-code" class="code-input" name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false"
          enterkeyhint="go" placeholder="ABCDE" aria-label="Code de la table">
        <button class="plate blue table-join" type="submit"><span class="ink">Rejoindre</span></button>
      </div>
      <p class="join-err" role="alert"></p>
    </form>`;
}

export function render(_game, core) {
  const { live } = core;
  if (!live.active) {
    return `<h2 class="pane-title">Table</h2>
    <p class="pane-text">Jouez la même partie sur plusieurs appareils : chacun voit les coups en direct et peut jouer.</p>
    ${joinForm()}
    <div class="table-open-wrap">
      <p class="pane-text">Ou lancez une table depuis cet appareil :</p>
      <button class="plate brown long table-open" data-act="table-open"><span class="ink">Ouvrir une table</span></button>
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
          ${navigator.share ? `<button class="plate blue table-share-btn" data-act="table-share"><span class="ink">Partager</span></button>` : ''}
          <button class="plate brown table-copy" data-act="table-copy"><span class="ink">Copier le lien</span></button>
        </div>
        <button class="link-btn table-leave" data-act="table-leave">Quitter la table (jouer seul ici)</button>
      </div>
    </div>`;
}

let shownActive = null;
export function after(_root, core) {
  shownActive = core.live.active;
}

/** La table a changé : on redessine si elle s'est ouverte ou fermée, sinon on met le statut à jour. */
export function sync(core) {
  if (core.paneName() !== 'table') return;
  if (shownActive !== core.live.active) return core.refreshPane('table');
  const st = document.querySelector('#invite-status');
  if (st) st.outerHTML = statusHtml(core);
}

export function submit(form, core) {
  const err = core.joinTable(form.elements.code.value);
  if (err) {
    const el = form.querySelector('.join-err');
    if (el) el.textContent = err;
  }
}

export const actions = {
  'table-open': (_el, core) => {
    core.openTable();
    core.refreshPane('table');
  },
  'table-leave': (_el, core) => core.leaveTable(),
  'table-share': (_el, core) => {
    const code = core.live.code;
    navigator.share?.({ title: 'Dés de Taverne', text: `Rejoins la table ${code}`, url: inviteUrl(code) }).catch(() => {});
  },
  'table-copy': (_el, core) => {
    const url = inviteUrl(core.live.code);
    navigator.clipboard?.writeText(url).then(
      () => core.toast(`<p class="t-main">Lien copié</p>`, 'info', 1200),
      () => core.toast(`<p class="t-main">${core.esc(url)}</p>`, 'info', 4000)
    );
  },
};
