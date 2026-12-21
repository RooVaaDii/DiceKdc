// Labo, partie « Obtention » : tableau d'ensemble des cadres, effets et fonds proposés, rang par rang,
// d'après les CATALOG exportés par labo-cadres.js et labo-fonds.js, face aux paliers de js/unlocks.js.
import { RULE, PARTS } from '../../js/unlocks.js';

const TIERS = [
  [1, 'Ordinaire', 'libre'],
  [2, 'Ouvragé', 'les premières parties'],
  [3, 'Précieux', 'un joueur régulier'],
  [4, 'Glorieux', 'un bon joueur, avec de l’effort'],
  [5, 'Légendaire', 'une poignée de joueurs'],
];
const KIND = { frame: 'Cadre', fx: 'Effet', field: 'Fond' };
const STATUS = { garde: 'gardé', retravaille: 'retravaillé', nouveau: 'nouveau', retire: 'retiré' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Palier actuel d'une pièce du jeu (avant la refonte), s'il existe. */
const nowNeed = (kind, id) => PARTS[kind]?.find((p) => p.id === id);

function need(x) {
  if (x.newRule) return `<b>${esc(x.newRule.label)}</b> <span class="lo-new">nouveau palier</span><small>${esc(x.newRule.desc)}</small>`;
  if (!x.need) return '<b>Libre</b>';
  const r = RULE[x.need];
  return r ? `<b>${esc(r.label)}</b><small>${esc(r.desc)}</small>` : `<b>${esc(x.need)}</b> <span class="lo-new">palier inconnu</span>`;
}
function before(x) {
  const p = nowNeed(x.kind, x.id);
  if (!p) return '<span class="lo-dim">n’existait pas</span>';
  return p.need ? esc(RULE[p.need]?.label ?? p.need) : 'libre';
}

const CSS = `
.lo h2 { margin: 28px 0 4px; font: 700 34px/1.1 var(--font-display); }
.lo > p { max-width: 70ch; margin: 0 0 18px; color: var(--muted); }
.lo-tier { margin-top: 26px; }
.lo-tier h3 { display: flex; align-items: baseline; gap: 10px; margin: 0 0 8px; font: 700 24px/1.1 var(--font-display); }
.lo-tier h3 small { font: 400 15px/1.3 var(--font); color: var(--muted); }
.lo-seal { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font: 700 13px/1 var(--font-label); color: #fdf6ea; box-shadow: 0 0 0 1.5px var(--ink); flex: none; align-self: center; }
.lo-t1 { background: #8b7b66; } .lo-t2 { background: #6e4a2c; } .lo-t3 { background: #2f6f8f; } .lo-t4 { background: #7b2f8a; } .lo-t5 { background: linear-gradient(135deg, #f3d27a, #b07d22 55%, #7a4f0c); color: var(--ink); }
.lo table { width: 100%; border-collapse: collapse; background: var(--surface); border-radius: 12px; overflow: hidden; box-shadow: 0 0 0 1px var(--line); }
.lo th, .lo td { padding: 9px 12px; text-align: left; vertical-align: top; font-size: 15px; line-height: 1.35; }
.lo th { font: 600 13px/1.2 var(--font-label); color: var(--muted); background: rgba(59, 26, 18, 0.05); }
.lo tr + tr td { border-top: 1px solid var(--line); }
.lo td small { display: block; color: var(--muted); font-size: 13px; }
.lo-new { display: inline-block; padding: 0 7px; border-radius: 99px; background: rgba(168, 52, 31, 0.12); color: var(--accent); font: 600 11px/1.7 var(--font-label); }
.lo-dim { color: var(--muted); font-style: italic; }
.lo-st { font: 600 12px/1.4 var(--font-label); color: var(--muted); }
.lo-st.is-nouveau { color: var(--good); } .lo-st.is-retire { color: var(--bad); }
.lo-gone { margin-top: 22px; color: var(--muted); }
.lo-wrap { overflow-x: auto; }
`;

export async function mount(el) {
  const cats = await Promise.all(['./labo-cadres.js', './labo-fonds.js'].map((src) => import(src).then((m) => m.CATALOG ?? [], () => [])));
  const all = cats.flat();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  if (!all.length) {
    el.innerHTML = '<div class="lo"><h2>Obtention</h2><p>Les catalogues des cadres et des fonds ne sont pas encore prêts.</p></div>';
    return;
  }
  const live = all.filter((x) => x.status !== 'retire');
  const gone = all.filter((x) => x.status === 'retire');
  const count = (k) => live.filter((x) => x.kind === k).length;
  el.innerHTML = `<div class="lo">
    <h2>Obtention</h2>
    <p>Tout ce qui se débloque, rangé du plus facile au plus dur : ${count('frame')} cadres, ${count('fx')} effets et ${count('field')} fonds. La colonne « Avant » donne le palier d’aujourd’hui, pour voir ce qui monte ou descend.</p>
    ${TIERS.map(([t, name, who]) => {
      const rows = live.filter((x) => x.tier === t).sort((a, b) => a.kind.localeCompare(b.kind));
      if (!rows.length) return '';
      return `<div class="lo-tier"><h3><span class="lo-seal lo-t${t}">${t}</span>${name}<small>${who} · ${rows.length} pièces</small></h3>
        <div class="lo-wrap"><table><thead><tr><th>Pièce</th><th>Sorte</th><th>S’obtient avec</th><th>Avant</th><th>Pourquoi</th></tr></thead><tbody>
        ${rows.map((x) => `<tr><td><b>${esc(x.label)}</b><br><span class="lo-st is-${esc(x.status)}">${STATUS[x.status] ?? esc(x.status)}</span></td><td>${KIND[x.kind] ?? esc(x.kind)}</td><td>${need(x)}</td><td>${before(x)}</td><td>${esc(x.note)}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    }).join('')}
    ${gone.length ? `<p class="lo-gone"><b>Retirés :</b> ${gone.map((x) => `${esc(x.label)} (${KIND[x.kind] ?? x.kind})`).join(', ')}. À décider : soit un joueur qui les porte les garde jusqu’à ce qu’il en change, soit sa bannière bascule sur l’équivalent proposé.</p>` : ''}
  </div>`;
}
