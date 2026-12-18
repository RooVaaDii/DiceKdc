// L'Ossuaire, le Marchand (phase 'shop').
//
//   render(ctx)   ctx = { core, s }
//   actions       oss-shop-sel (choisir une offre), oss-shop-buy (acheter l'offre choisie),
//                 oss-shop-replace (dé acheté : le dé qu'il remplace), oss-shop-cancel, oss-shop-reroll,
//                 oss-shop-sell (vendre une relique : deux touchers), oss-shop-leave
//
// Toucher une offre la choisit ; la barre du bas devient « Acheter » (prix en second ligne) à côté de
// « Quitter ». Rien ne s'achète d'un seul toucher. Un dé demande ensuite le dé qu'il remplace (buyOffer avec
// replaceSlot). Relancer l'étal (rerollShop) re-tire les offres non vendues. Reliques revendues à moitié prix.
// État d'interface : s.ui.shop = { key, sel, pickDie, arm } (routeUi).
import * as session from './session.js';
import { screenHead, offerCard } from './kit.js';
import { routeScreen, routeUi, offerBlocker, diePicker, relicRows, dieName } from './reward.js';
import { run as R } from '../../ossuaire/index.js';

const st = () => session.state();

/** Pourquoi l'offre i ne peut pas être achetée (null : elle peut l'être). */
function why(run, o) {
  if (o.sold) return 'Vendu';
  const b = offerBlocker(run, o);
  if (b) return b;
  if (run.gold < o.price) return `Il manque ${o.price - run.gold} or`;
  return null;
}

function stall(ctx, ui) {
  const { core, s } = ctx;
  const run = s.run;
  const shop = run.shop;
  if (shop.offers.length === 0) return '<p class="oss-rt-done">L’étal est vide.</p>';
  const cards = shop.offers
    .map((o, i) => {
      const reason = why(run, o);
      const sel = ui.sel === i;
      return `<li class="oss-rt-slot${sel ? ' is-sel' : ''}${o.sold ? ' is-sold' : ''}">${offerCard(o, {
        act: 'oss-shop-sel',
        attrs: `data-i="${i}" aria-pressed="${sel ? 'true' : 'false'}"`,
        price: o.price,
        disabled: !!o.sold,
        note: o.sold ? null : reason,
        key: `shop-${i}-${o.kind}-${o.refId}`,
      })}</li>`;
    })
    .join('');
  const open = shop.offers.some((o) => !o.sold && o.kind !== 'fiole' && o.kind !== 'scroll');
  const canReroll = open && run.gold >= shop.rerollCost;
  return `<section class="oss-rt-sec" aria-labelledby="oss-shop-stall">
    <div class="oss-rt-sec-head">
      <h2 class="oss-rt-sec-title" id="oss-shop-stall">L’étal</h2>
      <button type="button" class="btn btn-secondary oss-rt-reroll" data-act="oss-shop-reroll"${canReroll ? '' : ' disabled'}>
        ${core.ico('reroll')}<span>Relancer <small class="num">${core.fmt(shop.rerollCost)} or</small></span>
      </button>
    </div>
    <ul class="oss-rt-offers">${cards}</ul>
  </section>`;
}

function sell(ctx, ui) {
  const { core, s } = ctx;
  const run = s.run;
  if (run.relics.length === 0) return '';
  return `<section class="oss-rt-sec" aria-labelledby="oss-shop-sell">
    <h2 class="oss-rt-sec-title" id="oss-shop-sell">Vendre une relique</h2>
    <p class="oss-rt-sec-hint">Le Marchand rachète à moitié prix.</p>
    ${relicRows(ctx, {
      act: 'oss-shop-sell',
      armed: ui.arm,
      confirm: 'Vendre pour de bon',
      label: (r) => `Vendre <small class="num">${core.fmt(R.relicSellPrice(run, r.uid))} or</small>`,
    })}
  </section>`;
}

export function render(ctx) {
  const { core, s } = ctx;
  const run = s.run;
  const shop = run.shop;
  const ui = routeUi(s, 'shop');
  const leave = (cls, label = 'Quitter la boutique') => `<button type="button" class="btn ${cls} btn-lg" data-act="oss-shop-leave">${label}</button>`;
  if (!shop) return routeScreen(ctx, 'shop', screenHead('Le Marchand', ''), leave('btn-primary'));

  const head = screenHead('Le Marchand', 'Il vend ce qu’il a ramassé plus bas, et rachète vos reliques.');
  if (ui.pickDie != null && shop.offers[ui.pickDie] && !shop.offers[ui.pickDie].sold) {
    const o = shop.offers[ui.pickDie];
    const body = `${head}${diePicker(ctx, {
      title: `Quel dé remplacer par ${R.offerInfo(o).name} ?`,
      hint: `Prix : ${o.price} or. Le dé remplacé est perdu.`,
      act: 'oss-shop-replace',
    })}`;
    return routeScreen(ctx, 'shop', body, '<button type="button" class="btn btn-secondary btn-lg" data-act="oss-shop-cancel">Revenir à l’étal</button>');
  }
  ui.pickDie = null;

  const o = ui.sel != null ? shop.offers[ui.sel] : null;
  if (!o || o.sold) ui.sel = null;
  let bar = leave('btn-primary');
  if (ui.sel != null) {
    const reason = why(run, o);
    const name = R.offerInfo(o).name;
    const label = o.kind === 'die' ? 'Choisir le dé à remplacer' : `Acheter ${name}`;
    bar = `${leave('btn-ghost oss-bar-side', 'Quitter')}
      <button type="button" class="btn btn-primary btn-lg" data-act="oss-shop-buy"${reason ? ' disabled' : ''}>
        ${core.esc(label)}<small class="num">${core.esc(reason ?? `${o.price} or`)}</small>
      </button>`;
  }
  return routeScreen(ctx, 'shop', `${head}${stall(ctx, ui)}${sell(ctx, ui)}`, bar);
}

export const actions = {
  'oss-shop-sel': (el, core) => {
    const ui = routeUi(st(), 'shop');
    const i = Number(el.dataset.i);
    ui.sel = ui.sel === i ? null : i;
    ui.arm = null;
    core.render();
  },
  'oss-shop-buy': (_el, core) => {
    const s = st();
    const ui = routeUi(s, 'shop');
    const o = s.run.shop?.offers[ui.sel];
    if (!o) return;
    if (o.kind === 'die') {
      ui.pickDie = ui.sel;
      core.render();
      return;
    }
    const name = R.offerInfo(o).name;
    const i = ui.sel;
    ui.sel = null;
    const ok = session.act(core, R.buyOffer, i);
    core.toast(ok ? `Achat : ${name}.` : 'Achat impossible.', { tone: ok ? 'good' : 'bad' });
  },
  'oss-shop-replace': (el, core) => {
    const s = st();
    const ui = routeUi(s, 'shop');
    const i = ui.pickDie;
    const o = s.run.shop?.offers[i];
    if (!o) return;
    const slot = Number(el.dataset.slot);
    const old = dieName(s.run.dice[slot]);
    const name = R.offerInfo(o).name;
    ui.pickDie = null;
    ui.sel = null;
    const ok = session.act(core, R.buyOffer, i, slot);
    core.toast(ok ? `${name} remplace ${old}.` : 'Achat impossible.', { tone: ok ? 'good' : 'bad' });
  },
  'oss-shop-cancel': (_el, core) => {
    routeUi(st(), 'shop').pickDie = null;
    core.render();
  },
  'oss-shop-reroll': (_el, core) => {
    const ui = routeUi(st(), 'shop');
    ui.sel = null;
    ui.arm = null;
    session.act(core, R.rerollShop);
  },
  'oss-shop-sell': (el, core) => {
    const s = st();
    const ui = routeUi(s, 'shop');
    const uid = el.dataset.uid;
    if (ui.arm !== uid) {
      ui.arm = uid;
      ui.sel = null;
      core.render();
      return;
    }
    ui.arm = null;
    const price = R.relicSellPrice(s.run, uid);
    session.act(core, R.sellRelic, uid);
    core.toast(`Relique vendue : +${core.fmt(price)} or.`);
  },
  'oss-shop-leave': (_el, core) => session.act(core, R.leaveNode),
};
