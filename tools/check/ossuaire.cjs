#!/usr/bin/env node
// L'Ossuaire, sans fenêtre (Chromium headless) : chaque écran du mode préparé par le moteur, à deux tailles de
// téléphone, puis une descente jouée de bout en bout par les gestes de l'interface.
//
//   NODE_PATH=…/node_modules PW_CHROME=…/chrome-headless-shell node tools/check/ossuaire.cjs http://127.0.0.1:8871 [--json=sortie.json]
//     [--sans-descente | --descente-seule] [--320] [--sans-tutos] [--sans-flux] [--sans-repli] [--contraste-detail]
//     [--section=ecrans,salles,decors,tutos,cartes,feuilles,combats,flux,repli,descente] [--taille=375x667] [--minutes=9]
//   --section : seulement ces parties, chacune se lance seule ; --taille : seulement cette taille (parties ecrans,
//   salles, decors, tutos, cartes et feuilles). « ecrans » va de l'accueil au Passeur, « salles » du tripot aux écrans de fin ; « tutos » joue une première descente ;
//   « cartes » mesure toutes les cartes d'aide, « feuilles » toutes les feuilles d'explication (volets ouverts). --minutes : durée de la descente jouée avant de la mener à sa fin.
//
// Entrée : ?test=1, écran Jouer, toucher de la bannière « L’Ossuaire » (setup-opt). Les états sont ensuite préparés
// par window.__oss (session, run, combat, meta, content) et par des touchers réels (data-act) : accueil, préparation,
// carte, combat (dés lancés et posés), Farkle, tour ennemi, seconde phase d'un boss, tripot (mise puis partie),
// butin, marchand, forge, autel, coffre, coffre maudit, sanctuaire, Passeur, chapelle, codex, fin (victoire,
// défaite), feuilles Sac, Info et Menu. Tailles : 393 × 852 (zones sûres 59 / 34) et 375 × 667 (20 / 0), zones
// sûres simulées par --safe-t / --safe-b.
// Contrôles, sur #app et la feuille ouverte :
//   défilement  rien ne déborde en largeur (page, .screen, .sheet), et aucun texte ni élément touchable ne sort de
//               l'écran en largeur (même rogné par un overflow: hidden), hors bande qui défile en largeur ;
//   cibles      chaque élément touchable rendu fait au moins 44 × 44 px, y compris plus bas dans un écran qui défile ;
//               les mesures attendent la fin des entrées (feuille qui monte, fondu) ;
//   zones sûres aucun élément touchable ni texte sous la zone du haut ou du bas (hors voile de la feuille et
//               contenu d'une feuille qui défile) ;
//   principal   au plus un .btn-primary visible (0 est signalé, pas compté en défaut) ; feuille ouverte : ceux de
//               la feuille seulement (elle est modale) ; hors feuille, il est dans la barre du bas (.action-bar) ;
//   texte       ni identifiant brut (snake_case, camelCase), ni undefined / NaN / null / [object…], ni gabarit {x}
//               dans le texte affiché ni dans les aria-label ;
//   actions     chaque data-act affiché a un gestionnaire (actions du mode, ou close) ;
//   combat      l'écran de combat tient sans défilement vertical ;
//   recouvrement deux éléments feuilles qui portent du texte (ses propres nœuds texte, mesurés glyphe par ligne) ou un
//               dé ne se recouvrent pas (intersection > 2 px, et > 30 % de la hauteur du plus petit) ; on compare dans
//               la feuille ouverte (sinon #app), au sein d'un même calque (barre fixe ou collante à part) ;
//   console     aucune erreur ni avertissement « [ossuaire] » (API bloquée : 503 ignorés) ;
//   portraits   chaque portrait peint à l'écran (img[data-oss-portrait]) est chargé (naturalWidth > 0) et aucun n'est
//               retombé sur son sceau SVG (.oss-pt.is-fallback) ; le nombre de portraits vus suit la ligne.
// Combat (passe UX 2, CONTRAT-V2-UX.md) :
//   Lancer      au début de chaque tour, le tapis attend « Lancer » : aucune valeur de dé dans le DOM (#app et
//               #die-ghosts) et la barre ne porte que ce bouton ; le contrôle le touche ensuite ;
//   boutons     après un lancer, la barre se lit [Garder le meilleur] [Encaisser*] [Relancer] ;
//   atterrissage aucun effet (annonce, Farkle, tuto) pendant qu'un lancer roule, et le premier effet après un lancer
//               suit son atterrissage (window.__oss.combat.debug()) : relevé sur tout le passage et sur la descente ;
//   annonces    fx.js joue une annonce à la fois ; le contrôle attend la fin d'une séquence, ou la raccourcit par un
//               toucher (pointerdown) là où il n'a rien à mesurer.
// Tutos (sauf --sans-tutos), à chaque taille : ?test=1&tuto=1, première descente d'un joueur neuf. Une carte à
//   l'accueil, la préparation sautée, une carte sur la route, aucune avant le premier « Lancer » ; puis une à la fois :
//   dés posés, premier encaissement (l'ennemi attend), début du deuxième tour. La préparation et sa carte viennent à la
//   deuxième descente. Chaque carte de tous les tutos (tuto.show) est ensuite mesurée comme une feuille ; la descente
//   jouée l'est avec les tutos (le joueur les feuillette par leur bouton principal).
// Descente (393 × 852) : un joueur automatique ne touche que des boutons (data-act) jusqu'à la fin de la run ;
// défaut si un écran reste sans geste utile (« sans issue »), si la run n'atteint pas sa fin en 12 minutes ou si la
// console sort une erreur. Ses PV sont relevés à 1500 au départ (triche de test) pour qu'il traverse plusieurs
// biomes ; au bout de 9 minutes, ils tombent à 1 (le coup suivant de l'ennemi achève la run, écran de fin compris).
// Sur la carte, il préfère une salle d'un type pas encore vu.
// Décors de biome (DECISIONS-DECORS.md), à chaque taille : l'entrée d'un biome (écran « entry ») mesurée sur les 9
//   biomes, l'accueil avec la descente en cours, le Passeur (deux suites, une seule, choisie), la fin en 9 strates ;
//   contraste du texte posé sur le décor (decorContrast, sans capture) d'au moins 4,5 partout (--contraste-detail : le
//   relevé par cas). Les décors et lieux peints à l'écran (img[data-oss-picimg]) sont chargés comme les portraits.
// États rares du combat (sauf --sans-combats, 320 × 568) : Farkle mortel (PV tus jusqu'à la bannière), écran quitté pendant
//   une relance qui dépense la Grâce, feuille ouverte pendant l'échange (l'ennemi et le butin attendent), fiole bue
//   devant le choix d'une rune, reprise pendant le tour ennemi (le résumé revient), détail du tour après un Farkle,
//   légendes entières, Garde, Grâce et légende lisibles (contraste d'au moins 4,5) dans les 9 biomes.
// Flux (sauf --sans-flux, 393 × 852) : préparation, entrée, carte, combat, butin, gardien, Passeur, entrée du biome 2,
//   carte, avec un rechargement après chaque étape (la reprise doit retrouver l'écran : l'entrée tant qu'elle n'est pas
//   validée, la carte ensuite).
// Repli (sauf --sans-repli, 375 × 667) : img/ossuaire/** bloqué ; chaque image laisse place à son dessin, aucune erreur
//   de script, écrans conformes.
// Code de sortie 1 si un contrôle échoue.
'use strict';
const fs = require('node:fs');

const BASE = (process.argv[2] || 'http://127.0.0.1:8871').replace(/\/?$/, '/');
const JSON_OUT = (process.argv.find((a) => a.startsWith('--json=')) ?? '').slice(7) || null;
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const SIZES = [
  { name: '393x852', width: 393, height: 852, safeT: 59, safeB: 34 },
  { name: '375x667', width: 375, height: 667, safeT: 20, safeB: 0 },
];
// --320 : en plus, le plus petit téléphone courant (iPhone SE 1re génération)
if (process.argv.includes('--320')) SIZES.push({ name: '320x568', width: 320, height: 568, safeT: 20, safeB: 0 });
const MIN = 44;
const has = (flag) => process.argv.includes(flag);
const TUTOS = !has('--sans-tutos');
const SECTIONS = ['ecrans', 'salles', 'decors', 'tutos', 'cartes', 'feuilles', 'combats', 'flux', 'repli', 'descente'];
const only = (process.argv.find((a) => a.startsWith('--section=')) ?? '').slice(10).split(',').filter(Boolean);
const MINUTES = Number((process.argv.find((a) => a.startsWith('--minutes=')) ?? '').slice(10)) || 9;
const TAILLE = (process.argv.find((a) => a.startsWith('--taille=')) ?? '').slice(9);
if (only.some((x) => !SECTIONS.includes(x)) || (TAILLE && !SIZES.some((z) => z.name === TAILLE))) {
  console.error(`--section : ${SECTIONS.join(', ')} ; --taille : ${SIZES.map((z) => z.name).join(', ')}`);
  process.exit(2);
}
/** Cette partie est-elle demandée ? */
const want = (x) => {
  if (only.length) return only.includes(x);
  if (x === 'descente') return !has('--sans-descente');
  if (has('--descente-seule')) return false;
  return !((x === 'tutos' || x === 'cartes') && !TUTOS) && !has(`--sans-${x}`);
};

/** Dans la page : contrôles de l'écran affiché. */
function measure({ min, safeT, safeB, known }) {
  const W = innerWidth;
  const H = innerHeight;
  // volet replié (« Détails », Règles) : Chrome garde ses rectangles, mais rien n'est à l'écran
  const folded = (el) => {
    const d = el.closest('details:not([open])');
    return !!d && !el.closest('summary');
  };
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return null;
    if (el.closest('[aria-hidden="true"], [hidden], .sheet-ghost') || folded(el)) return null;
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) return null;
    return r;
  };
  // rendu, même hors de la fenêtre (contenu qui défile) : pour les tailles de cible et le texte
  const rendered = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return null;
    if (el.closest('[aria-hidden="true"], [hidden], .sheet-ghost') || folded(el)) return null;
    return r;
  };
  const sheet = document.querySelector('#sheet:not([hidden]) .sheet');
  const roots = [document.querySelector('#app'), sheet].filter(Boolean);
  const name = (el) => `${el.tagName.toLowerCase()}${el.dataset.act ? `[${el.dataset.act}]` : ''}.${[...el.classList].slice(0, 3).join('.')}`;
  const TOUCH = 'button, a[href], input, select, textarea, [role="button"], [data-act]';
  const hscroll = [];
  if (document.documentElement.scrollWidth > W) hscroll.push(`page ${document.documentElement.scrollWidth}px`);
  // overflow: clip ne défile pas : le décor de la carte, plus grand que l'écran, y est rogné exprès
  for (const s of document.querySelectorAll('#app .screen, #sheet .sheet')) if (s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).overflowX !== 'clip') hscroll.push(`${name(s)} ${s.scrollWidth}/${s.clientWidth}px`);
  // hors cadre : un élément touchable ou un texte qui sort de l'écran en largeur (rogné par un overflow: hidden, il
  // échappe au contrôle de défilement), hors bande qui défile en largeur
  const scroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
    return false;
  };
  for (const root of roots)
    for (const el of root.querySelectorAll('*')) {
      const textual = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!textual && !el.matches(TOUCH)) continue;
      const r = rendered(el);
      if (!r || (r.right <= W + 1 && r.left >= -1) || scroller(el)) continue;
      hscroll.push(`hors cadre ${name(el)} ${Math.round(r.left)}→${Math.round(r.right)}px`);
      if (hscroll.length > 8) break;
    }
  const small = [];
  const seen = new Set();
  for (const root of roots)
    for (const el of root.querySelectorAll(TOUCH)) {
      const t = el.closest(TOUCH) === el ? el : el.closest(TOUCH);
      if (seen.has(t)) continue;
      seen.add(t);
      const r = rendered(t);
      if (!r) continue;
      // mot-clé de règle dans une phrase (.oss-kw en ligne, haut d'une ligne) : exception des cibles en ligne ; une
      // cible plus haute recouvrirait le mot-clé de la ligne voisine (contrôle « mots-clés » ci-dessous)
      if (t.matches('.oss-kw:not(.oss-kw-name)')) continue;
      if (r.width < min - 0.5 || r.height < min - 0.5) small.push(`${name(t)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  // texte affiché : ni identifiant brut (snake_case, camelCase), ni valeur perdue (undefined, NaN, null, [object…]),
  // ni gabarit non rempli ({counter}) ; libellés accessibles compris
  const rawText = new Set();
  const RAW = /\b(undefined|NaN|null)\b|\[object|\{[a-zA-Z]+\}|\b[a-z]+_[a-z_]+\b|\b[a-z]+[A-Z][a-zA-Z]*\b/;
  for (const root of roots) {
    const texts = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.parentElement && rendered(n.parentElement) && n.parentElement.closest('svg, style, script') === null) texts.push(n.textContent);
    for (const el of root.querySelectorAll('[aria-label], [title]')) texts.push(el.getAttribute('aria-label') ?? '', el.getAttribute('title') ?? '');
    for (const t of texts) {
      const m = t.match(RAW);
      if (m) rawText.add(`« ${m[0]} » dans « ${t.trim().replace(/\s+/g, ' ').slice(0, 70)} »`);
    }
  }
  const safe = new Set();
  const textual = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const bands = [];
  if (safeT) bands.push([1, safeT - 1]);
  if (safeB) bands.push([H - safeB + 1, H - 1]);
  for (const [y0, y1] of bands)
    for (let y = y0; y <= y1; y += Math.max(1, Math.floor((y1 - y0) / 3)))
      for (let x = 2; x < W; x += 8) {
        const el = document.elementFromPoint(x, y);
        if (!el || el === document.body || el === document.documentElement) continue;
        if (el.closest('#tabs') && !el.closest('.tab')) continue;
        if (el.classList.contains('sheet-back')) continue; // voile de la feuille : il couvre tout l'écran, c'est voulu
        const box = el.closest('#sheet .sheet');
        if (box && box.scrollHeight > box.clientHeight + 1) continue; // feuille qui défile : son contenu passe sous le bas
        const t = el.closest(TOUCH);
        if (t) safe.add(`touchable ${name(t)} (y=${y})`);
        else if (textual(el)) safe.add(`texte ${name(el)} (y=${y})`);
      }
  // feuille ouverte : elle est modale (voile sur l'écran), seul son propre bouton principal compte
  const prim = [...(sheet ? sheet.querySelectorAll('.btn-primary') : document.querySelectorAll('#app .btn-primary'))].filter((b) => vis(b));
  // zone du pouce : hors feuille, le bouton principal vit dans la barre du bas (.action-bar)
  const offBar = sheet ? [] : prim.filter((b) => !b.closest('.action-bar')).map(name);
  // gestionnaires : chaque data-act affiché doit être connu
  const unknown = new Set();
  for (const root of roots) for (const el of root.querySelectorAll('[data-act]')) if (!known.includes(el.dataset.act)) unknown.add(el.dataset.act);
  // mots-clés : le centre de chaque fragment de ligne d'un .oss-kw touchable se touche lui-même (pas un voisin)
  for (const el of (sheet ?? document.querySelector('#app')).querySelectorAll('button.oss-kw')) {
    if (folded(el)) continue;
    for (const r of el.getClientRects()) {
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (r.width < 1 || cy < 0 || cy > H || cx < 0 || cx > W) continue;
      const hit = document.elementFromPoint(cx, cy);
      const other = hit && hit !== el && !el.contains(hit) ? hit.closest('button.oss-kw') : null;
      if (other && small.length < 12) small.push(`mot-clé « ${el.textContent.trim()} » couvert par « ${other.textContent.trim()} »`);
    }
  }
  // recouvrement : deux éléments feuilles qui portent du texte ou un dé ne se recouvrent pas
  const overlap = [];
  {
    const drawn = (el) => {
      if (folded(el)) return false;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.display === 'none' || Number(cs.opacity) === 0) return false;
        if (p === el && cs.visibility === 'hidden') return false;
      }
      return !el.closest('[hidden]');
    };
    const DIE = '.die, .oss-die';
    const layerOf = (el) => {
      for (let p = el; p; p = p.parentElement) {
        const pos = getComputedStyle(p).position;
        // le puits de la carte défile sous ses barres (fond opaque à 90 % et plus), comme un écran sous une barre collante
        if (pos === 'fixed' || pos === 'sticky' || p.matches('.oss-mp-scroll')) return p;
      }
      return null;
    };
    const root = sheet ?? document.querySelector('#app');
    const items = [];
    for (const el of root.querySelectorAll('*')) {
      if (el.closest('svg, style, script, .sheet-ghost')) continue;
      const isDie = el.matches(DIE);
      if (!isDie && el.parentElement?.closest(DIE)) continue; // le contenu d'un dé (points, marque) fait corps avec lui
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (!isDie && !own.length) continue;
      if (!drawn(el)) continue;
      let rects = [];
      if (isDie) rects = [el.getBoundingClientRect()];
      else {
        // la boîte d'un glyphe (zone de contenu de la police) déborde de sa ligne quand l'interligne est serré (chiffre
        // en Fraktur sur son étiquette) : on la ramène à la hauteur de ligne, ce que la mise en page réserve vraiment
        const lh = parseFloat(getComputedStyle(el).lineHeight);
        for (const n of own) {
          const r = document.createRange();
          r.selectNodeContents(n);
          for (const b of r.getClientRects()) {
            const cut = Number.isFinite(lh) && b.height > lh ? (b.height - lh) / 2 : 0;
            rects.push({ left: b.left, right: b.right, top: b.top + cut, bottom: b.bottom - cut, width: b.width, height: b.height - 2 * cut });
          }
        }
      }
      // texte rogné (overflow hidden, points de suspension) : seule la partie visible compte
      for (let p = el.parentElement === root ? null : el; p && p !== root; p = p.parentElement) {
        const cs = getComputedStyle(p);
        // seul ce qui rogne pour de bon (hidden, clip) ; une zone qui défile garde tout son contenu mesuré
        if (!/hidden|clip/.test(`${cs.overflowX} ${cs.overflowY}`)) continue;
        const c = p.getBoundingClientRect();
        rects = rects.map((r) => {
          const left = Math.max(r.left, c.left);
          const right = Math.min(r.right, c.right);
          const top = Math.max(r.top, c.top);
          const bottom = Math.min(r.bottom, c.bottom);
          return { left, right, top, bottom, width: right - left, height: bottom - top };
        });
      }
      rects = rects.filter((r) => r.width > 2 && r.height > 2);
      if (rects.length) items.push({ el, rects, layer: layerOf(el) });
    }
    const label = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')}${el.matches(DIE) ? '' : ` « ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)} »`}`;
    for (let i = 0; i < items.length && overlap.length < 8; i++)
      for (let j = i + 1; j < items.length && overlap.length < 8; j++) {
        const a = items[i];
        const b = items[j];
        if (a.layer !== b.layer || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        let hit = null;
        for (const ra of a.rects) {
          for (const rb of b.rects) {
            const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
            const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
            if (w > 2 && h > 2 && h > 0.3 * Math.min(ra.height, rb.height)) hit = `${Math.round(w)}×${Math.round(h)}`;
            if (hit) break;
          }
          if (hit) break;
        }
        if (hit) overlap.push(`${label(a.el)} / ${label(b.el)} (${hit} px)`);
      }
  }
  // portraits peints (art.js) : chacun de ceux qui sont à l'écran est chargé (naturalWidth > 0) ; un repli SVG
  // (.oss-pt.is-fallback) veut dire qu'une image a échoué. Les portraits vivent dans des blocs aria-hidden : on
  // mesure leur boîte, pas leur accessibilité.
  const portraits = { n: 0, broken: [], fb: 0 };
  const pics = { n: 0, broken: [], fb: 0 };
  {
    const onScreen = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) return false;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      }
      return !el.closest('[hidden], .sheet-ghost');
    };
    const root = sheet ?? document.querySelector('#app');
    for (const img of root.querySelectorAll('img[data-oss-portrait]')) {
      if (!onScreen(img)) continue;
      portraits.n++;
      if (!img.complete || img.naturalWidth === 0) portraits.broken.push(`${img.dataset.ossPortrait}:${img.dataset.id}${img.complete ? '' : ' (en attente)'}`);
    }
    for (const el of root.querySelectorAll('.oss-pt.is-fallback')) if (onScreen(el)) portraits.fb++;
    // décors et lieux peints (art.js biomeArt, sceneArt) : même contrôle, repli .oss-pic.is-fallback
    for (const img of root.querySelectorAll('img[data-oss-picimg]')) {
      if (!onScreen(img)) continue;
      pics.n++;
      if (!img.complete || img.naturalWidth === 0) pics.broken.push(`${img.dataset.ossPicimg}:${(img.getAttribute('src') ?? '').split('/').pop()}${img.complete ? '' : ' (en attente)'}`);
    }
    for (const el of root.querySelectorAll('.oss-pic.is-fallback')) if (onScreen(el)) pics.fb++;
  }
  // combat : l'écran tient sans défilement vertical
  let vscroll = null;
  const cb = document.querySelector('#app .oss-combat');
  if (cb) {
    const page = document.scrollingElement.scrollHeight - innerHeight;
    const own = cb.scrollHeight - cb.clientHeight;
    if (page > 1 || own > 1) vscroll = `page +${page}px, écran +${own}px`;
  }
  return {
    screen: document.body.dataset.screen,
    oss: document.body.dataset.oss ?? null,
    phase: window.__oss?.session.state().run?.phase ?? null,
    sheet: !!sheet,
    hscroll,
    small,
    safe: [...safe].slice(0, 12),
    safeN: safe.size,
    primary: prim.length,
    primaryList: prim.map(name),
    offBar,
    rawText: [...rawText].slice(0, 8),
    unknown: [...unknown],
    vscroll,
    overlap,
    portraits,
    pics,
  };
}

/**
 * Dans la page : contraste du texte posé sur un décor de biome ([data-oss-decor], css/ossuaire-decor.css), sans capture.
 * Le fond est recomposé dans un canevas : l'image du décor telle que l'écran la cadre (object-fit cover,
 * object-position), puis chaque voile [data-oss-veil] dans l'ordre du document (halo : ellipse --h-*, plein au cœur
 * jusqu'à --h-s, nul au bord ; fade : dégradé vertical --f-from → --f-a). Sous chaque ligne de texte (Range, glyphes),
 * on lit les pixels tous les 2 px ; le contraste retenu pour une ligne est le 5e centile (95 % des pixels font au moins
 * autant). Ombres portées du texte ignorées : la mesure est prudente. Un texte sur une plaque opaque (fond ≥ 0,9) se
 * mesure contre sa plaque. Rend [{ where, biome, text, ratio }] du pire au meilleur, et les décors non mesurables.
 */
async function decorContrast() {
  const lum = ([r, g, b]) => {
    const f = (c) => {
      c /= 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const parse = (c) => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  };
  const num = (el, v, d) => {
    const x = parseFloat(getComputedStyle(el).getPropertyValue(v));
    return Number.isFinite(x) ? x : d;
  };
  const out = [];
  const skipped = [];
  for (const dc of document.querySelectorAll('#app [data-oss-decor]')) {
    // chaque décor est amené à l'écran (il peut être plus bas dans un écran qui défile) et son image attendue
    dc.scrollIntoView({ block: 'center' });
    const img = dc.querySelector('.oss-dc-bg img.oss-pic-img');
    for (let k = 0; k < 60 && img && !(img.complete && img.naturalWidth); k++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 30));
    const box = dc.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) continue;
    const where = dc.closest('[data-oss-screen]')?.dataset.ossScreen ?? '?';
    const biome = dc.dataset.biome ?? '?';
    if (!img || !img.complete || !img.naturalWidth) {
      skipped.push(`${where}/${biome} (image absente)`);
      continue;
    }
    const W = Math.round(box.width);
    const H = Math.round(box.height);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const ib = img.getBoundingClientRect();
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const sc = Math.max(ib.width / img.naturalWidth, ib.height / img.naturalHeight);
    const dw = img.naturalWidth * sc;
    const dh = img.naturalHeight * sc;
    g.drawImage(img, ib.left - box.left + (ib.width - dw) * (Number.isFinite(px) ? px : 0.5), ib.top - box.top + (ib.height - dh) * (Number.isFinite(py) ? py : 0.5), dw, dh);
    for (const v of dc.querySelectorAll('[data-oss-veil]')) {
      const r = v.getBoundingClientRect();
      const x0 = r.left - box.left;
      const y0 = r.top - box.top;
      if (v.dataset.ossVeil === 'halo') {
        const a = num(v, '--h-a', 0.66);
        const st = Math.min(0.999, Math.max(0, num(v, '--h-s', 0.42)));
        const cx = x0 + (num(v, '--h-cx', 50) / 100) * r.width;
        const cy = y0 + (num(v, '--h-cy', 50) / 100) * r.height;
        const rx = (num(v, '--h-rx', 50) / 100) * r.width;
        const ry = (num(v, '--h-ry', 50) / 100) * r.height;
        g.save();
        g.translate(cx, cy);
        g.scale(rx, ry);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(22,12,8,${a})`);
        gr.addColorStop(st, `rgba(22,12,8,${a})`);
        gr.addColorStop(1, 'rgba(22,12,8,0)');
        g.fillStyle = gr;
        g.fillRect((x0 - cx) / rx, (y0 - cy) / ry, r.width / rx, r.height / ry);
        g.restore();
      } else if (v.dataset.ossVeil === 'fade') {
        const a = num(v, '--f-a', 0.82);
        const from = Math.min(0.999, num(v, '--f-from', 50) / 100);
        const gr = g.createLinearGradient(0, y0, 0, y0 + r.height);
        gr.addColorStop(0, 'rgba(22,12,8,0)');
        gr.addColorStop(from, 'rgba(22,12,8,0)');
        gr.addColorStop(1, `rgba(22,12,8,${a})`);
        g.fillStyle = gr;
        g.fillRect(x0, y0, r.width, r.height);
      }
    }
    const data = g.getImageData(0, 0, W, H).data;
    const px3 = (x, y) => {
      const i = (Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    };
    const walker = document.createTreeWalker(dc, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.textContent.trim()) continue;
      const el = t.parentElement;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || el.closest('.sr-only')) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      // une plaque opaque entre le texte et le décor : on mesure contre elle
      let plate = null;
      for (let p = el; p && p !== dc; p = p.parentElement) {
        const bg = parse(getComputedStyle(p).backgroundColor);
        if (bg && bg[3] >= 0.9) {
          plate = bg;
          break;
        }
      }
      const range = document.createRange();
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.height < 2) continue;
        let worst;
        if (plate) worst = ratio(fg, plate);
        else {
          const vals = [];
          for (let y = Math.round(r.top - box.top); y < r.bottom - box.top; y += 2)
            for (let x = Math.round(r.left - box.left); x < r.right - box.left; x += 2) vals.push(ratio(fg, px3(x, y)));
          if (!vals.length) continue;
          vals.sort((p, q) => p - q);
          worst = vals[Math.floor(vals.length * 0.05)];
        }
        out.push({ where, biome, text: t.textContent.trim().slice(0, 28), ratio: Math.round(worst * 100) / 100 });
      }
    }
  }
  out.sort((a, b) => a.ratio - b.ratio);
  return { lines: out, skipped };
}

/** Verdict d'une mesure : conforme, et la liste lisible de ce qui ne l'est pas. */
function verdict(m, expect, blocked = false) {
  const wrong = expect && expect !== `${m.oss}${m.sheet ? '+feuille' : ''}`;
  const errors = m.errors ?? [];
  const pt0 = m.portraits ?? { n: 0, broken: [], fb: 0 };
  const pc = m.pics ?? { n: 0, broken: [], fb: 0 };
  // images bloquées (--images-bloquees) : chaque image doit avoir laissé place à son repli, aucune ne reste cassée
  const pt = blocked ? { n: 0, broken: [...pt0.broken, ...pc.broken], fb: 0 } : pt0;
  const pcb = blocked ? [] : pc.broken;
  const pcf = blocked ? 0 : pc.fb;
  const ok = !m.hscroll.length && !m.small.length && !m.safeN && m.primary <= 1 && !m.offBar.length && !m.rawText.length && !m.unknown.length && !m.vscroll && !m.overlap.length && !m.combat.length && !errors.length && !wrong && !pt.broken.length && !pt.fb && !pcb.length && !pcf;
  const flags = [
    wrong ? `écran attendu ${expect}` : '',
    m.hscroll.length ? `défilement ${m.hscroll.join(', ')}` : '',
    m.small.length ? `cibles < 44 : ${m.small.join(', ')}` : '',
    m.safeN ? `zones sûres : ${m.safe.join(', ')}` : '',
    m.primary > 1 ? `principal : ${m.primaryList.join(', ')}` : '',
    m.offBar.length ? `principal hors de la barre du bas : ${m.offBar.join(', ')}` : '',
    m.rawText.length ? `texte brut : ${m.rawText.join(' ; ')}` : '',
    m.unknown.length ? `actions inconnues : ${m.unknown.join(', ')}` : '',
    m.vscroll ? `combat défile : ${m.vscroll}` : '',
    m.overlap.length ? `recouvrement : ${m.overlap.join(' ; ')}` : '',
    m.combat.length ? `combat : ${m.combat.join(' ; ')}` : '',
    pt.broken.length ? `portraits non chargés : ${pt.broken.join(', ')}` : '',
    pt.fb ? `portraits en repli SVG : ${pt.fb}` : '',
    pcb.length ? `décors non chargés : ${pcb.join(', ')}` : '',
    pcf ? `décors en repli : ${pcf}` : '',
    errors.length ? `console : ${errors.join(' | ')}` : '',
  ].filter(Boolean);
  return { ok, flags };
}

/** Dans la page : aides de préparation (window.__ok). */
function installHelpers() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__ok = {
    get core() {
      return window.__dk.core;
    },
    get o() {
      return window.__oss;
    },
    s() {
      return window.__oss.session.state();
    },
    act(fn, ...a) {
      return window.__oss.session.act(window.__dk.core, fn, ...a);
    },
    sleep,
    async until(fn, ms = 8000, step = 50) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        try {
          if (fn()) return true;
        } catch {
          /* on réessaie */
        }
        await sleep(step);
      }
      return false;
    },
    click(sel) {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`absent : ${sel}`);
      el.click();
      return el;
    },
    async d3() {
      return import(new URL('js/ui/dice3d.js', document.baseURI).href);
    },
    /** fx.js (annonces), même instance que celle de l'écran de combat. */
    fxm: null,
    async fx() {
      return (this.fxm ??= await import(new URL('js/ui/ossuaire/fx.js', document.baseURI).href));
    },
    /** Relevé de l'écran de combat (window.__oss.combat.debug, mode test). */
    dbg() {
      return window.__oss.combat.debug?.() ?? null;
    },
    /** Relevés de la passe UX 2 : valeurs avant Lancer, effet avant l'atterrissage, ordre des boutons. */
    viol: [],
    note(msg) {
      if (!this.viol.includes(msg)) this.viol.push(msg);
    },
    /** Valeurs de dés présentes dans le DOM (#app et doubles de dés). Un dé scellé (malédiction) ne montre que son
     *  type sous le cadenas, pas une valeur tirée : il n'est pas compté. */
    diceInDom() {
      return [...document.querySelectorAll('#app .oss-combat [data-v], #app .oss-combat .die[data-slot], #die-ghosts [data-v]')].filter((e) => !e.closest('.is-sealed')).length;
    },
    bar() {
      return [...document.querySelectorAll('#app .oss-cb-actions [data-act]')].map((b) => `${b.dataset.act}${b.classList.contains('btn-primary') ? '*' : ''}`);
    },
    /** Aucun effet pendant un lancer, et le premier effet d'un lancer après son atterrissage. */
    checkEffects(where) {
      const d = this.dbg();
      if (!d) return;
      if (d.early.length) this.note(`${where} : effet pendant le lancer (${d.early.join(', ')})`);
      if (d.landed && d.firstEffectAt != null && d.landedAt > 0 && d.firstEffectAt < d.landedAt) this.note(`${where} : ${d.firstEffect} ${d.landedAt - d.firstEffectAt} ms avant l'atterrissage`);
    },
    /** Le tour attend « Lancer » : rien dans le DOM, un seul bouton. */
    checkGate(where) {
      const d = this.dbg();
      if (!d?.gated) return false;
      const n = this.diceInDom();
      if (n) this.note(`${where} : ${n} valeur(s) de dé dans le DOM avant Lancer`);
      const bar = this.bar();
      if (bar.join() !== 'oss-cb-roll*') this.note(`${where} : barre avant Lancer ${bar.join(',') || '(vide)'}`);
      return true;
    },
    /** Un toucher sur l'écran : abrège l'annonce en cours et accélère la suite (fx.js et combat l'écoutent). */
    tapSkip() {
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }));
    },
    /** Attend la fin des séquences du combat (annonces comprises), en les abrégeant si `skip`. */
    async settle(ms = 30000, skip = true) {
      const F = await this.fx();
      return this.until(() => {
        const d = this.dbg();
        const busy = (d && (d.busy || !d.landed)) || F.fxBusy();
        if (busy && skip) this.tapSkip();
        return !busy;
      }, ms, 120);
    },
    /** Les dés du combat sont posés (promesse d'atterrissage du combat ; repli : le moteur 3D). */
    async landed(ms = 12000) {
      const D = await this.d3();
      await sleep(120);
      const ok = await this.until(() => {
        const d = this.dbg();
        return d ? d.landed : !D.rolling();
      }, ms);
      this.checkEffects('atterrissage');
      return ok;
    },
    /** Début de tour : attend « Lancer », relève l'état du verrou, touche « Lancer », attend l'atterrissage. */
    async roll(where = 'combat', ms = 30000) {
      await this.until(() => {
        const d = this.dbg();
        const c = this.s().run?.combat;
        return !c || (d && !d.busy && (d.gated || (d.landed && c.phase === 'selecting')));
      }, ms, 80);
      await sleep(80);
      if (this.checkGate(where)) {
        // le lancer déjà tiré du début de tour peut être un Farkle (règle du moteur, Grâce épuisée) : le tour finirait
        // seul après « Lancer » (Farkle, tour ennemi, nouveau « Lancer ») et ce relevé, comme la préparation qui suit
        // (bankOne, farkle), porterait sur le tour suivant. Le Farkle a son propre contrôle : ici, table qui marque.
        if (this.s().run.combat.phase === 'busted')
          this.act((run) => {
            let k = 0;
            for (const d of run.combat.dice) if (d.state === 'table') {
              d.value = [1, 5, 2, 2, 3, 4][k++ % 6];
              d.rollId++;
            }
            run.combat.phase = 'selecting';
          });
        this.click('#app [data-act="oss-cb-roll"]');
        await this.landed();
        await this.until(() => !this.dbg()?.busy, 8000);
        const c = this.s().run?.combat;
        if (c?.phase === 'selecting') {
          const bar = this.bar();
          if (bar.join() !== 'oss-cb-best,oss-cb-bank*,oss-cb-reroll') this.note(`${where} : barre après le lancer ${bar.join(',')}`);
        }
      }
    },
    /** Run remise sur la carte, première rangée atteignable. */
    toMap() {
      this.core.closeModal();
      this.act((run) => {
        Object.assign(run, { phase: 'map', combat: null, reward: null, shop: null, forge: null, event: null, treasure: null, cursed: null, sanctuary: null, gamble: null, currentNodeId: null });
        if (run.hp <= 0) run.hp = run.maxHp;
      });
      // à l'entrée d'un biome pas encore validée, l'écran d'entrée précède la carte : « Descendre »
      document.querySelector('#app [data-act="oss-entry-go"]')?.click();
    },
    /** Entre dans une salle du type voulu, par l'interface (fiche du nœud, puis Entrer). */
    async enter(kind) {
      this.toMap();
      const run = this.s().run;
      const n = this.o.run.reachableNodes(run)[0];
      n.kind = kind;
      if (kind !== 'elite') delete n.enemyId;
      delete n.eventId;
      if (kind !== 'elite') delete n.affix;
      this.core.render();
      this.click(`[data-act="oss-map-sel"][data-id="${n.id}"]`);
      await sleep(60);
      this.click('[data-act="oss-map-enter"]');
      await sleep(60);
      if (this.s().run.phase === 'map') throw new Error(`salle ${kind} : on est resté sur la carte`);
    },
    /** Combat en cours : les dés de table prennent ces valeurs (nouveau lancer à l'écran). */
    setTable(values) {
      this.act((run) => {
        const c = run.combat;
        let k = 0;
        for (const d of c.dice) if (d.state === 'table' || d.state === 'held') {
          d.state = 'table';
          d.value = values[k++ % values.length];
          d.rollId++;
        }
      });
    },
    /** Combat en cours : garde un 1 et encaisse par l'interface (ennemi à `hp` PV, sans bouclier). */
    async bankOne(hp) {
      await this.roll('encaissement');
      await this.landed();
      await this.until(() => document.querySelector('[data-act="oss-cb-bank"]') && this.s().run.combat.phase === 'selecting' && !this.dbg()?.busy, 8000);
      if (hp != null) this.act((run) => Object.assign(run.combat.enemy, { hp, shield: 0 }));
      this.setTable([1, 2, 3, 4, 6, 2]);
      await this.landed();
      await sleep(250);
      const slot = this.s().run.combat.dice.find((d) => d.state === 'table' && d.value === 1).slot;
      this.act(this.o.combat.toggleHold, slot);
      await sleep(80);
      this.click('[data-act="oss-cb-bank"]');
      return Date.now();
    },
    /** Un effet de ce genre (fxFarkle, fxEnemy, fxBanner…) s'est montré depuis `t`. */
    async effect(kind, t, ms = 15000) {
      return this.until(() => (this.dbg()?.effects ?? []).some((e) => e.kind === kind && e.t >= t), ms, 60);
    },
    /** Combat en cours : Farkle (aucune grâce, table sans combinaison). */
    async farkle() {
      await this.roll('Farkle');
      await this.landed();
      await this.until(() => this.s().run.combat.phase === 'selecting' && !this.dbg()?.busy, 8000);
      this.act((run) => (run.combat.grace = 0));
      this.setTable([2, 3, 4, 6, 2, 3]);
      this.act(this.o.combat.checkFarkle);
      return Date.now();
    },
  };
}

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  let fails = 0;

  async function openPage(size, query = '', opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
    // --repli : les images du mode ne se chargent pas (hors ligne, fichier absent) ; leurs échecs de chargement sont attendus
    if (opts.block) await ctx.route('**/img/ossuaire/**', (r) => r.abort());
    await ctx.addInitScript(({ t, b }) => {
      const st = document.createElement('style');
      st.textContent = `:root { --safe-t: ${t}px !important; --safe-b: ${b}px !important; }`;
      document.addEventListener('DOMContentLoaded', () => document.head.append(st));
    }, { t: size.safeT, b: size.safeB });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => {
      // une feuille d'info qui échoue ne s'ouvre pas et le dit en avertissement « [ossuaire] » : compté comme erreur
      if (m.type() === 'warning' && /\[ossuaire\]/.test(m.text())) return errors.push(`warn: ${m.text()}`);
      if (m.type() !== 'error') return;
      if (opts.block && /Failed to load resource/.test(m.text())) return;
      if (/status of 503/.test(m.text()) || /\/api\//.test(m.location()?.url ?? '')) return;
      errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(`${BASE}?test=1${query}`);
    await page.waitForFunction(() => window.__dk && window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(installHelpers);
    await page.evaluate(() => window.__ok.fx());
    // entrée par la bannière de l'écran Jouer
    await page.click('[data-act="setup-opt"][data-v="ossuaire"]');
    await page.waitForFunction(() => document.body.dataset.screen === 'ossuaire' && document.body.dataset.oss === 'home', null, { timeout: 5000 });
    // la toute première descente saute la préparation : sauf opts.neuf, le joueur en a déjà fait une
    if (!opts.neuf) await page.evaluate(() => (window.__oss.session.state().meta.runs = 1));
    const known = await page.evaluate(async () => [...Object.keys((await import(new URL('js/ui/ossuaire.js', document.baseURI).href)).actions), 'close']);
    return { ctx, page, errors, known };
  }

  for (const size of ['ecrans', 'salles', 'decors', 'tutos', 'cartes', 'feuilles'].some(want) ? SIZES.filter((z) => !TAILLE || z.name === TAILLE) : []) {
    let ctx, page, errors, known;
    const check = async (label, prep, wait = 500, opts = {}) => {
      const before = errors.length;
      let prepErr = null;
      try {
        await page.evaluate(prep, opts.arg ?? null);
      } catch (e) {
        prepErr = String(e.message).split('\n')[0];
      }
      await page.waitForTimeout(wait);
      await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => ((i.onload = i.onerror = r), setTimeout(r, 2000))))));
      // entrées finies (feuille qui monte, fondu d'écran) : sinon un bouton encore en route échappe aux mesures
      await page.evaluate(() => Promise.race([
        Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
        new Promise((r) => setTimeout(r, 1500)),
      ]));
      const m = await page.evaluate(measure, { min: MIN, safeT: size.safeT, safeB: size.safeB, known });
      m.errors = errors.slice(before);
      if (prepErr) m.errors.unshift(`préparation : ${prepErr}`);
      // relevés du combat (verrou Lancer, ordre des boutons, effets avant l'atterrissage) faits pendant la préparation
      m.combat = await page.evaluate(() => {
        window.__ok.checkEffects('mesure');
        return window.__ok.viol.splice(0);
      });
      const { ok, flags } = verdict(m, opts.expect);
      if (!ok) fails++;
      report.push({ size: size.name, label, ok, ...m });
      const note = `${m.primary === 0 ? ' (aucun principal)' : ''}${m.portraits?.n ? ` (portraits ${m.portraits.n})` : ''}`;
      console.log(`${size.name}  ${label.padEnd(24)} [${m.oss}/${m.phase}${m.sheet ? '+feuille' : ''}]  ${flags.length ? flags.join(' · ') : 'ok'}${note}`);
    };
    /** Mesure de l'écran courant (entrées finies), sans préparation : pour les boucles (cartes de tuto). */
    const measureNow = async () => {
      await page.evaluate(() => Promise.race([
        Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
        new Promise((r) => setTimeout(r, 1500)),
      ]));
      const m = await page.evaluate(measure, { min: MIN, safeT: size.safeT, safeB: size.safeB, known });
      m.combat = await page.evaluate(() => window.__ok.viol.splice(0));
      return m;
    };
    const closeSheet = () => page.evaluate(() => window.__dk.core.closeModal());

    if (['ecrans', 'salles', 'decors'].some(want)) ({ ctx, page, errors, known } = await openPage(size));
    if (want('ecrans')) {
      await check('accueil', () => {}, 400, { expect: 'home' });
      await check('préparation', () => window.__ok.click('[data-act="oss-home-new"]'), 400, { expect: 'prerun' });
      await check('entrée (biome 1)', async () => {
        window.__ok.click('[data-act="oss-pre-go"]');
        await new Promise((r) => setTimeout(r, 50));
        document.querySelector('#sheet [data-act="oss-pre-go-yes"]')?.click();
      }, 700, { expect: 'entry' });
      await check('carte', () => window.__ok.click('#app [data-act="oss-entry-go"]'), 700, { expect: 'map' });
      await check('feuille Sac', () => window.__ok.click('#app [data-act="oss-bag"]'), 450, { expect: 'map+feuille' });
      await check('feuille Info (dé)', () => window.__ok.click('#sheet [data-act="oss-info"][data-kind="die"]'), 450, { expect: 'map+feuille' });
      await closeSheet();
      // feuilles d'info ouvertes par l'action du kit (recouvrements : le Dé de braise du retour de Romain compris)
      const info = (kind, id) => () => import(new URL('js/ui/ossuaire/kit.js', document.baseURI).href).then((k) => k.actions['oss-info']({ dataset: { kind: window.__ok.arg[0], id: window.__ok.arg[1] } }, window.__dk.core));
      for (const [label, kind, id] of [
        ['feuille Info (Dé de braise)', 'die', 'braise'],
        ['feuille Info (relique)', 'relic', null],
        ['feuille Info (trait)', 'trait', 'ardent'],
        ['feuille Info (rune, carte)', 'rune', null],
        ['feuille Info (combinaison)', 'combo', 'fullStraight'],
      ]) {
        await page.evaluate(({ kind, id }) => {
          const C = window.__oss.content;
          const pick = id ?? Object.keys(kind === 'relic' ? C.RELICS : C.RUNES)[0];
          window.__ok.arg = [kind, pick];
        }, { kind, id });
        await check(label, info(), 450, { expect: 'map+feuille' });
        await closeSheet();
      }
      await check('feuille terme (poison)', () => import(new URL('js/ui/ossuaire/glossary.js', document.baseURI).href).then((g) => g.actions['oss-kw']({ dataset: { k: 'poison' } }, window.__dk.core)), 450, { expect: 'map+feuille' });
      await check('feuille terme (mult)', () => window.__ok.click('#sheet [data-act="oss-kw"][data-k="mult"], #sheet [data-act="oss-kw"]'), 450, { expect: 'map+feuille' });
      await closeSheet();
      await check('feuille Menu', () => window.__ok.click('#app [data-act="oss-menu"]'), 450, { expect: 'map+feuille' });
      await check('feuille Règles', () => window.__ok.click('#sheet [data-act="oss-rules"]'), 450, { expect: 'map+feuille' });
      await closeSheet();
      await check('feuille Info (nœud)', async () => {
        const el = document.querySelector('#app [data-act="oss-info"]');
        if (!el) throw new Error('aucune info sur la carte');
        el.click();
      }, 450);
      await closeSheet();
      await check('carte (salle choisie)', async () => {
        const ok = window.__ok;
        ok.toMap();
        ok.click('#app [data-act="oss-map-sel"][data-state="reachable"]');
      }, 450, { expect: 'map' });

      // combat : le tapis attend « Lancer » (aucune valeur dans le DOM), puis dés lancés et posés
      await check('combat (avant Lancer)', async () => {
        const ok = window.__ok;
        ok.act((run) => (run.hp = run.maxHp));
        await ok.enter('combat');
        if (!(await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 8000))) throw new Error('pas de verrou « Lancer » au début du combat');
        ok.checkGate('début de combat');
      }, 400, { expect: 'combat' });
      await check('combat (dés posés)', () => window.__ok.roll('premier lancer'), 600, { expect: 'combat' });
      await check('feuille Info (ennemi)', () => window.__ok.click('#app [data-act="oss-cb-foe"]'), 450, { expect: 'combat+feuille' });
      await closeSheet();
      await check('feuille Ce tour', () => window.__ok.click('#app [data-act="oss-cb-tally"]'), 450, { expect: 'combat+feuille' });
      await closeSheet();
      await check('combat Farkle', async () => {
        const ok = window.__ok;
        const t = await ok.farkle();
        if (!(await ok.effect('fxFarkle', t, 10000))) throw new Error('pas d’annonce de Farkle');
      }, 200, { expect: 'combat' });
      await check('tour ennemi', async () => {
        const ok = window.__ok;
        const t = Date.now() - 4000;
        if (!(await ok.effect('fxEnemy', t, 20000))) throw new Error('pas de tour ennemi annoncé');
      }, 200, { expect: 'combat' });
      await check('combat (nouveau tour)', async () => {
        const ok = window.__ok;
        if (!(await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 20000))) throw new Error('le nouveau tour n’attend pas « Lancer »');
        ok.checkGate('nouveau tour');
        await ok.roll('nouveau tour');
      }, 1200, { expect: 'combat' });
      await check('feuille Info (rune)', async () => {
        const el = document.querySelector('#app [data-act="oss-cb-rune"], #app [data-act="oss-cb-fiole"]');
        if (!el) throw new Error('ni rune ni fiole dans la bande');
        el.click();
      }, 450, { expect: 'combat+feuille' });
      await closeSheet();
      await check('combat encaissement', async () => {
        const ok = window.__ok;
        // un ennemi solide : la séquence va jusqu'au tour ennemi ; mesure pendant les annonces (combinaison, calcul)
        const t = await ok.bankOne(1e6);
        if (!(await ok.effect('fxBank', t, 15000))) throw new Error('pas d’annonce « points × mult »');
      }, 100, { expect: 'combat' });
      await check('combat victoire', async () => {
        const ok = window.__ok;
        await ok.settle(40000);
        const t = await ok.bankOne(1);
        if (!(await ok.effect('fxBanner', t, 15000))) throw new Error('pas de bannière de victoire');
      }, 200, { expect: 'combat' });
      await check('butin', async () => {
        const ok = window.__ok;
        await ok.until(() => ok.s().run.phase === 'reward', 12000);
      }, 500, { expect: 'reward' });
      await check('butin (élite)', async () => {
        const ok = window.__ok;
        await ok.enter('elite');
        await ok.bankOne(1);
        await ok.until(() => ok.s().run.phase === 'reward', 15000);
      }, 500, { expect: 'reward' });

      // boss : seconde phase
      await check('boss seconde phase', async () => {
        const ok = window.__ok;
        await ok.enter('boss');
        const e = ok.s().run.combat.enemy;
        const def = ok.o.content.ENEMIES[e.defId];
        if (!def.phase2) throw new Error(`boss sans phase 2 : ${e.defId}`);
        const t = await ok.bankOne(Math.floor(e.maxHp * def.phase2.atHpPct) + 1);
        if (!(await ok.until(() => ok.s().run.combat?.enemy.phase === 2, 15000))) throw new Error('pas de seconde phase');
        if (!(await ok.effect('fxBanner', t, 15000))) throw new Error('pas de bannière de seconde phase');
      }, 200, { expect: 'combat' });
      await check('Passeur', async () => {
        const ok = window.__ok;
        await ok.settle(40000);
        await ok.bankOne(1);
        await ok.until(() => ok.s().run.phase === 'reward', 15000);
        ok.click('[data-act="oss-rew-leave"]');
        // butin laissé : la confirmation « Partir sans rien prendre ? »
        await ok.until(() => document.querySelector('#sheet:not([hidden]) [data-act="oss-rew-leave"][data-sure]'), 2000);
        ok.click('#sheet [data-act="oss-rew-leave"][data-sure]');
        await ok.until(() => ok.s().run.phase === 'passeur', 2000);
      }, 500, { expect: 'passeur' });
    }
    if (want('salles')) {
      if (!want('ecrans')) await page.evaluate(() => window.__oss.session.startRun(window.__dk.core));
      // tripot : la mise, puis la partie (elle commence aussi par « Lancer »)
      await check('tripot (mise)', async () => {
        const ok = window.__ok;
        ok.act((run) => (run.gold = 80));
        await ok.enter('gamble');
        ok.click('[data-act="oss-gam-stake"]');
      }, 400, { expect: 'gamble' });
      await check('tripot (avant Lancer)', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-gam-play"]');
        await ok.until(() => ok.s().run.phase === 'combat', 2000);
        if (!(await ok.until(() => ok.dbg()?.gated, 6000))) throw new Error('la partie de tripot n’attend pas « Lancer »');
        ok.checkGate('tripot');
      }, 400, { expect: 'combat' });
      await check('tripot (partie)', () => window.__ok.roll('tripot'), 800, { expect: 'combat' });

      for (const [label, kind] of [
        ['marchand', 'shop'],
        ['forge', 'forge'],
        ['autel', 'event'],
        ['coffre', 'treasure'],
        ['coffre maudit', 'cursed'],
        ['sanctuaire', 'sanctuary'],
      ])
        await check(label, async (kind) => {
          const ok = window.__ok;
          await ok.settle(20000);
          ok.act((run) => (run.gold = 300));
          await ok.enter(kind);
        }, 450, { expect: kind, arg: kind });
      await check('marchand (offre choisie)', async () => {
        const ok = window.__ok;
        ok.act((run) => (run.gold = 300));
        await ok.enter('shop');
        ok.click('[data-act="oss-shop-sel"]:not([disabled])');
      }, 400, { expect: 'shop' });
      await check('forge (face choisie)', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-shop-leave"]');
        ok.act((run) => (run.gold = 300));
        await ok.enter('forge');
        ok.click('[data-act="oss-forge-face"]');
      }, 400, { expect: 'forge' });
      await check('forge (incrustation)', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-forge-tab"][data-tab="trait"], [data-act="oss-forge-tab"]:not([aria-selected="true"])');
      }, 400, { expect: 'forge' });

      // défaite (un vrai coup de l'ennemi à 1 PV), puis fin
      await check('fin défaite', async () => {
        const ok = window.__ok;
        await ok.enter('combat');
        ok.act((run) => {
          run.hp = 1;
          run.combat.playerGuard = 0;
        });
        // Farkle puis tour ennemi, jusqu'à ce qu'une intention frappe (une intention peut ne pas attaquer)
        for (let k = 0; k < 6 && ok.s().view !== 'end'; k++) {
          await ok.until(() => ok.s().view === 'end' || (ok.dbg()?.gated && !ok.dbg()?.busy), 20000);
          if (ok.s().view === 'end') break;
          ok.act((run) => {
            run.hp = 1;
            run.combat.playerGuard = 0;
          });
          await ok.farkle();
          await ok.until(() => {
            ok.tapSkip();
            return ok.s().view === 'end' || (ok.dbg()?.gated && !ok.dbg()?.busy);
          }, 25000, 150);
        }
      }, 500, { expect: 'end' });
      await check('chapelle', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-end-home"]');
        await ok.sleep(50);
        ok.click('[data-act="oss-home-chapel"]');
      }, 400, { expect: 'chapel' });
      await check('codex', () => window.__ok.click('[data-act="oss-chap-tab"][data-v="codex"]'), 400, { expect: 'chapel' });
      // victoire : boss du Puits (biome final)
      await check('fin victoire', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-chap-back"]');
        await ok.sleep(50);
        ok.click('[data-act="oss-home-new"]');
        await ok.sleep(50);
        ok.click('[data-act="oss-pre-go"]');
        await ok.sleep(50);
        document.querySelector('#sheet [data-act="oss-pre-go-yes"]')?.click();
        ok.act((run) => {
          run.map = ok.o.run.generateMap(run, 'puits');
          run.biomePath.push('puits');
          run.biomeIndex = 3;
          run.currentNodeId = null;
        });
        await ok.enter('boss');
        ok.act((run) => (run.combat.enemy.phase = 2));
        await ok.bankOne(1);
        await ok.until(() => ok.s().view === 'end', 20000);
      }, 500, { expect: 'end' });
    }

    /* ---------------- Décors de biome : entrée sur les 9 biomes, accueil, Passeur, strates ; contraste ---------------- */
    if (want('decors')) {
      const ALL = await page.evaluate(() => Object.keys(window.__oss.content.BIOMES));
      await page.evaluate(async () => {
        const ok = window.__ok;
        ok.click('#app [data-act="oss-end-new"], #app [data-act="oss-home-new"]');
        await ok.sleep(60);
        ok.click('[data-act="oss-pre-go"]');
        await ok.sleep(60);
        document.querySelector('#sheet [data-act="oss-pre-go-yes"]')?.click();
        await ok.until(() => document.body.dataset.oss === 'entry', 3000);
      });
      const worst = [];
      const contrast = async (label) => {
        await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => ((i.onload = i.onerror = r), setTimeout(r, 3000))))));
        const c = await page.evaluate(decorContrast);
        for (const k of c.skipped) worst.push({ label, text: k, ratio: 0 });
        for (const l of c.lines) if (l.ratio < 4.5) worst.push({ label, ...l });
        return c;
      };
      const tally = {};
      const note = (k, c) => {
        const min = c.lines.length ? c.lines[0].ratio : null;
        if (min != null) tally[k] = Math.min(tally[k] ?? Infinity, min);
      };
      // entrée : chaque biome (Forteresse claire et Puits sombre compris), mesurée comme un écran et en contraste
      for (const b of ALL) {
        await check(`entrée (${b})`, async (b) => {
          const ok = window.__ok;
          ok.core.closeModal();
          ok.act((run) => {
            run.map = ok.o.run.generateMap(run, b);
            run.biomeIndex = (ok.o.content.BIOMES[b].tier ?? 1) - 1;
            Object.assign(run, { phase: 'map', combat: null, reward: null, shop: null, forge: null, event: null, treasure: null, cursed: null, sanctuary: null, gamble: null, currentNodeId: null });
          });
          ok.o.entry.reset();
          ok.core.render();
        }, 450, { expect: 'entry', arg: b });
        note(`entrée/${b}`, await contrast(`entrée ${b}`));
      }
      await check('carte (Puits)', () => window.__ok.click('#app [data-act="oss-entry-go"]'), 1700, { expect: 'map' });
      // carte : chaque biome, chaque étape d'une descente ; aucun anneau coupé par un bord, une barre ou un voisin,
      // les portes entières, l'écran jusqu'au bord physique du bas
      {
        const m = await page.evaluate((all) => {
          const ok = window.__ok;
          const R = ok.o.run;
          const bad = new Set();
          let views = 0;
          const box = (sel) => document.querySelector(`#app ${sel}`).getBoundingClientRect();
          for (const b of all) {
            ok.act((run) => {
              run.map = R.generateMap(run, b);
              run.biomeIndex = (ok.o.content.BIOMES[b].tier ?? 1) - 1;
              Object.assign(run, { phase: 'map', combat: null, currentNodeId: null });
              ok.o.entry.markSeen(run);
            });
            for (let step = 0; ; step++) {
              const run = ok.s().run;
              const open = R.reachableNodes(run);
              if (!open.length) break;
              views++;
              for (const x of document.getAnimations()) if (x.effect?.getTiming?.().iterations !== Infinity) x.finish(); // vue de repos
              const top = box('.oss-mp-head').bottom;
              const foot = box('.oss-mp-foot');
              const rings = [...document.querySelectorAll('#app .oss-mp-room')].map((e) => {
                const q = e.getBoundingClientRect();
                return { x: q.left + q.width / 2, y: q.top + q.height / 2, r: parseFloat(getComputedStyle(e, '::after').width) / 2, open: e.dataset.state === 'reachable' };
              });
              rings.forEach((n, i) => {
                if (n.x - n.r < 0 || n.x + n.r > innerWidth) bad.add(`${b} ${step} : anneau coupé au bord`);
                if (n.open && (n.y - n.r < top || n.y + n.r > foot.top)) bad.add(`${b} ${step} : porte ouverte coupée`);
                for (const o of rings.slice(i + 1)) if (Math.hypot(o.x - n.x, o.y - n.y) < o.r + n.r) bad.add(`${b} ${step} : anneaux superposés`);
              });
              if (document.querySelectorAll('#app .oss-mp-door').length !== open.length) bad.add(`${b} ${step} : portes manquantes`);
              if (Math.round(foot.bottom) < innerHeight) bad.add(`${b} : bande sous la barre`);
              // au bout du défilement, le gardien et sa légende tiennent entre les barres (rien ne défile au-delà) ;
              // à 320 × 568 la fenêtre est trop basse pour les deux : on les voit l'un après l'autre
              const sc = document.querySelector('#app .oss-mp-scroll');
              const rest = sc.scrollTop;
              sc.scrollTop = 1e6;
              const bossBox = box('.oss-mp-room[data-kind="boss"]');
              if (foot.top - top >= bossBox.height + 124 && (bossBox.top < top || box('.oss-mp-end').bottom > foot.top)) bad.add(`${b} ${step} : gardien caché au bout du chemin`);
              sc.scrollTop = rest;
              ok.act((r) => {
                const n = r.map.nodes.find((x) => x.id === open[step % open.length].id);
                n.visited = true;
                r.currentNodeId = n.id;
              });
            }
          }
          return { views, bad: [...bad] };
        }, ALL);
        if (m.bad.length) fails++;
        report.push({ size: size.name, label: 'carte (géométrie)', ok: !m.bad.length, ...m });
        console.log(`${size.name}  ${'carte (géométrie)'.padEnd(24)} ${m.views} vues  ${m.bad.length ? `DÉFAUT : ${m.bad.slice(0, 6).join(' ; ')}` : 'ok'}`);
      }
      // accueil avec la descente en cours, sur chaque biome
      for (const b of ALL) {
        await page.evaluate((b) => {
          const ok = window.__ok;
          ok.act((run) => {
            run.map = ok.o.run.generateMap(run, b);
          });
          ok.o.session.go(ok.core, 'home');
        }, b);
        await page.waitForTimeout(150);
        note(`accueil/${b}`, await contrast(`accueil ${b}`));
        // plein écran jusqu'aux bords physiques (zones sûres comprises), et rien à faire défiler
        const fit = await page.evaluate(() => {
          const r = document.querySelector('#app .oss-home-bg').getBoundingClientRect();
          const box = document.querySelector('#app .oss-home-in');
          return { edge: r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, over: box.scrollHeight - box.clientHeight };
        });
        if (!fit.edge || fit.over > 0) worst.push({ label: `accueil ${b}`, text: fit.edge ? `défile de ${fit.over} px` : 'décor pas bord à bord', ratio: 0 });
      }
      await check('accueil (descente en cours)', () => {}, 400, { expect: 'home' });
      // Passeur : chaque biome qui en mène à d'autres (les bandes des biomes suivants)
      for (const b of ALL) {
        const has = await page.evaluate((b) => {
          const ok = window.__ok;
          if (!(ok.o.content.BIOMES[b].next ?? []).length) return false;
          ok.act((run) => {
            run.map = ok.o.run.generateMap(run, b);
            run.phase = 'passeur';
            run.cendres = 12;
          });
          ok.o.session.go(ok.core, null);
          return true;
        }, b);
        if (!has) continue;
        await page.waitForTimeout(150);
        const c = await contrast(`Passeur ${b}`);
        for (const l of c.lines) note(`Passeur/${l.biome}`, { lines: [l] });
      }
      await check('Passeur (une seule suite)', async () => {
        const ok = window.__ok;
        const one = Object.values(ok.o.content.BIOMES).find((x) => (x.next ?? []).length === 1);
        ok.act((run) => {
          run.map = ok.o.run.generateMap(run, one.id);
          run.phase = 'passeur';
        });
      }, 400, { expect: 'passeur' });
      await check('Passeur (choisi)', () => window.__ok.click('#app [data-act="oss-pass-pick"]'), 400, { expect: 'passeur' });
      // fin : les neuf biomes en strates, le tueur dans la dernière
      await check('fin (9 strates)', async (all) => {
        const ok = window.__ok;
        ok.act((run) => {
          run.biomePath = all.slice();
          run.phase = 'map';
          run.currentNodeId = run.map.nodes.find((n) => n.kind === 'boss')?.id ?? null;
        });
        ok.o.session.go(ok.core, 'end');
      }, 500, { expect: 'end', arg: ALL });
      {
        const c = await contrast('fin');
        for (const l of c.lines) note(`fin/${l.biome}`, { lines: [l] });
      }
      await page.evaluate(() => window.__ok.o.session.go(window.__ok.core, null));
      const bad = worst.length;
      if (bad) fails++;
      report.push({ size: size.name, label: 'contraste des décors', ok: !bad, tally, worst: worst.slice(0, 20) });
      const min = Object.entries(tally).sort((a, b) => a[1] - b[1]);
      console.log(`${size.name}  ${'contraste des décors'.padEnd(24)} ${Object.keys(tally).length} cas, pire ${min[0]?.[0]} ${min[0]?.[1]}  ${bad ? `DÉFAUT : ${worst.slice(0, 6).map((w) => `${w.label} « ${w.text} » ${w.ratio}`).join(' ; ')}` : 'ok (≥ 4,5)'}`);
      if (process.argv.includes('--contraste-detail')) console.log(min.map(([k, v]) => `    ${k} ${v}`).join('\n'));
    }

    if (ctx) {
      report.push({ size: size.name, label: '(console, tout le passage)', errors });
      await ctx.close();
    }

    /* ---------------- Tutos (?tuto=1) : ils apparaissent, se passent, ne bloquent rien ---------------- */
    if (want('tutos')) {
      ({ ctx, page, errors, known } = await openPage(size, '&tuto=1', { neuf: true }));
      await page.evaluate(() => {
        const ok = window.__ok;
        const CARD = '#sheet:not([hidden]) .oss-tuto-sheet';
        Object.assign(ok, {
          card: () => document.querySelector(CARD),
          /** Une carte s'ouvre, celle-là, et seule (pas de suite à feuilleter) ; `ms` : combien l'attendre. */
          async waitCard(key, ms = 8000) {
            if (!(await ok.until(() => ok.card(), ms))) throw new Error(`carte ${key} : pas venue`);
            const got = ok.card().querySelector('[data-tuto]')?.dataset.tuto;
            if (got !== key) throw new Error(`carte ${got} au lieu de ${key}`);
            if (document.querySelector('#sheet [data-act="oss-tuto-next"]')) throw new Error(`carte ${key} : plusieurs à la suite`);
          },
          async shut(key) {
            ok.click('#sheet [data-act="oss-tuto-done"]');
            await ok.sleep(400);
            const T = await import(new URL('js/ui/ossuaire/tuto.js', document.baseURI).href);
            if (!T.isSeen(key)) throw new Error(`carte ${key} : passée, mais pas marquée vue`);
          },
          noCard(where) {
            if (ok.card()) throw new Error(`une carte ${where}`);
          },
        });
      });
      await check('tuto accueil', () => window.__ok.waitCard('home:0'), 300, { expect: 'home+feuille' });
      await check('tuto accueil passé', async () => {
        await window.__ok.shut('home:0');
        window.__ok.noCard('de plus à l’accueil');
      }, 300, { expect: 'home' });
      await check('préparation sautée', async () => {
        const ok = window.__ok;
        ok.click('[data-act="oss-home-new"]');
        if (!(await ok.until(() => document.body.dataset.oss === 'entry', 3000))) throw new Error('pas d’écran d’entrée au premier départ');
        await ok.sleep(400);
        ok.noCard('sur l’écran d’entrée');
      }, 300, { expect: 'entry' });
      await check('tuto carte', async () => {
        window.__ok.click('#app [data-act="oss-entry-go"]');
        await window.__ok.waitCard('map:0');
      }, 300, { expect: 'map+feuille' });
      // premier combat : rien à lire avant « Lancer » (deux cartes en tout depuis l'accueil)
      await check('combat avant Lancer', async () => {
        const ok = window.__ok;
        await ok.shut('map:0');
        await ok.enter('combat');
        ok.act((run) => (run.combat.enemy.hp = run.combat.enemy.maxHp = 99999));
        await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 8000);
        await ok.sleep(900);
        ok.noCard('avant le premier « Lancer »');
        ok.checkGate('premier combat');
      }, 300, { expect: 'combat' });
      await check('tuto dés posés', async () => {
        const ok = window.__ok;
        await ok.roll('premier lancer');
        await ok.waitCard('combat:1');
        if (ok.dbg()?.gated || !ok.dbg()?.landed) throw new Error('la carte vient avant que les dés soient posés');
      }, 300, { expect: 'combat+feuille' });
      await check('tuto encaissement', async () => {
        const ok = window.__ok;
        await ok.shut('combat:1');
        ok.click('#app [data-act="oss-cb-best"]');
        await ok.sleep(150);
        const t = Date.now();
        ok.click('#app [data-act="oss-cb-bank"]');
        await ok.waitCard('combat:2', 15000);
        await ok.sleep(1200);
        if ((ok.dbg()?.effects ?? []).some((e) => e.kind === 'fxEnemy' && e.t >= t)) throw new Error('l’ennemi joue sous la carte');
      }, 300, { expect: 'combat+feuille' });
      await check('tuto deuxième tour', async () => {
        const ok = window.__ok;
        await ok.shut('combat:2');
        await ok.waitCard('combat:5', 20000);
        if (!ok.dbg()?.gated) throw new Error('la carte vient après « Lancer »');
        if (ok.diceInDom()) throw new Error('valeurs de dés dans le DOM sous la carte');
      }, 300, { expect: 'combat+feuille' });
      await check('combat après la carte', async () => {
        const ok = window.__ok;
        await ok.shut('combat:5');
        if (!ok.dbg()?.gated) throw new Error('après la carte, le tapis n’attend plus « Lancer »');
        await ok.roll('après la carte');
        await ok.until(() => ok.card(), 1500); // une autre leçon peut suivre l'atterrissage : elle se ferme
        if (ok.card()) ok.click('#sheet [data-act="oss-tuto-done"]');
        await ok.sleep(400);
        if (ok.s().run.combat?.phase !== 'selecting') throw new Error(`après Lancer : phase ${ok.s().run.combat?.phase}`);
      }, 600, { expect: 'combat' });
      await check('tuto préparation', async () => {
        const ok = window.__ok;
        ok.o.session.abandon(ok.core);
        await ok.sleep(300);
        ok.click('[data-act="oss-home-new"]');
        await ok.waitCard('prerun:0');
      }, 300, { expect: 'prerun+feuille' });
      report.push({ size: size.name, label: '(console, passage tutos)', errors });
      await ctx.close();
    }
    if (want('cartes')) {
      ({ ctx, page, errors, known } = await openPage(size));
      await page.evaluate(async () => {
        window.__oss.session.startRun(window.__dk.core);
        await window.__ok.enter('combat');
      });
      // chacune des cartes des tutos (tuto.show), mesurée comme une feuille, sur l'écran de combat
      const keys = await page.evaluate(async () => (await import(new URL('js/ui/ossuaire/tuto.js', document.baseURI).href)).KEYS.map((k) => k.key));
      let cards = 0;
      const bad = [];
      for (const key of keys) {
        const before = errors.length;
        await page.evaluate(async (key) => {
          const T = await import(new URL('js/ui/ossuaire/tuto.js', document.baseURI).href);
          await window.__ok.settle(20000);
          T.show(window.__dk.core, key);
        }, key);
        for (let n = 1; n <= 8; n++) {
          await page.waitForTimeout(260);
          const m = await measureNow();
          m.errors = errors.slice(before);
          if (!m.sheet) {
            bad.push(`${key} : pas de feuille`);
            break;
          }
          cards++;
          const v = verdict(m, null);
          if (!v.ok) bad.push(`${key} carte ${n} : ${v.flags.join(' · ')}`);
          const next = await page.evaluate(() => {
            const b = document.querySelector('#sheet [data-act="oss-tuto-next"]');
            if (b) b.click();
            return !!b;
          });
          if (!next) break;
        }
        await page.evaluate(() => (document.querySelector('#sheet [data-act="oss-tuto-done"]') ?? document.querySelector('#sheet [data-act="close"]'))?.click());
      }
      if (bad.length) fails++;
      report.push({ size: size.name, label: 'tutos (toutes les cartes)', ok: !bad.length, cards, bad });
      console.log(`${size.name}  ${'cartes des tutos'.padEnd(24)} ${keys.length} tutos, ${cards} cartes  ${bad.length ? bad.join(' | ') : 'ok'}`);
      report.push({ size: size.name, label: '(console, cartes)', errors });
      await ctx.close();
    }
    // feuilles d'explication : chaque terme, chaque objet (un sur trois pour les longs registres), les Règles et les
    // fiches du combat ; repliées, elles tiennent sans défiler (hors ennemis et Règles) ; volets ouverts, elles sont mesurées
    if (want('feuilles')) {
      ({ ctx, page, errors, known } = await openPage(size));
      await page.evaluate(async () => {
        window.__oss.session.startRun(window.__dk.core);
        await window.__ok.enter('combat');
        await window.__ok.settle(20000);
        const run = window.__oss.session.state().run;
        Object.assign(run.combat.enemy, { poison: 4, strength: 2, shield: 200 });
        run.combat.playerGuard = 5;
        run.hp = Math.max(1, run.hp - 20);
        run.runes = ['rune_revenant'];
      });
      const list = await page.evaluate(async () => {
        const at = (p) => import(new URL(p, document.baseURI).href);
        const [G, K, I] = await Promise.all([at('js/ui/ossuaire/glossary.js'), at('js/ui/ossuaire/kit.js'), at('js/ui/ossuaire/combat-info.js')]);
        const C = window.__oss.content;
        const core = window.__dk.core;
        const run = window.__oss.session.state().run;
        const jobs = Object.keys(G.TERMS).map((k) => [`terme ${k}`, () => G.actions['oss-kw']({ dataset: { k } }, core)]);
        const info = (kind, ids) => ids.forEach((id) => jobs.push([`${kind} ${id}`, () => K.actions['oss-info']({ dataset: { kind, id: String(id) } }, core)]));
        const third = (o) => Object.keys(o).filter((_, i) => i % 3 === 0);
        info('die', third(C.DICE)), info('relic', third(C.RELICS)), info('rune', third(C.RUNES));
        info('enemy', [...third(C.ENEMIES), 'celui_den_bas']), info('heritage', Object.keys(C.HERITAGES)), info('biome', Object.keys(C.BIOMES));
        info('cercle', [0, 4, 8]), info('fiole', ['fiole']), info('node', run.map.nodes.slice(0, 4).map((n) => n.id));
        const cb = (name, html) => jobs.push([name, () => core.openModal(html(), 'oss-cb-sheet')]);
        cb('combat ennemi', () => I.foeSheet(core, run, run.combat));
        cb('combat rune', () => I.runeSheet(core, run, run.combat, 0));
        cb('combat fiole', () => I.fioleSheet(core, run));
        cb('combat garde', () => I.noteSheet(core, run, run.combat, 'garde'));
        jobs.push(['règles', () => K.actions['oss-rules'](null, core)]);
        window.__sheets = jobs;
        return jobs.map(([n]) => n);
      });
      const bad = [];
      let tallest = [0, ''];
      for (let i = 0; i < list.length; i++) {
        const before = errors.length;
        const h = await page.evaluate((i) => {
          window.__dk.core.closeModal();
          window.__sheets[i][1]();
          const box = document.querySelector('#sheet:not([hidden]) .sheet');
          for (const a of document.getAnimations()) if (a.effect?.getTiming?.().iterations !== Infinity) a.finish();
          const over = box ? box.scrollHeight - box.clientHeight : -1;
          for (const d of box?.querySelectorAll('details') ?? []) d.open = true;
          return { over, h: box?.offsetHeight ?? 0 };
        }, i);
        await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => ((i.onload = i.onerror = r), setTimeout(r, 2000))))));
        const m = await measureNow();
        m.errors = errors.slice(before);
        const v = verdict(m, null);
        const flags = [...v.flags];
        if (h.over > 1 && !/^(enemy|règles|combat ennemi|cercle)/.test(list[i])) flags.push(`défile de ${h.over} px, volets fermés`);
        if (!v.ok || flags.length > v.flags.length) bad.push(`${list[i]} : ${flags.join(' · ')}`);
        if (/^terme/.test(list[i]) && h.h > tallest[0]) tallest = [h.h, list[i]];
      }
      if (bad.length) fails++;
      report.push({ size: size.name, label: 'feuilles (toutes)', ok: !bad.length, n: list.length, bad });
      console.log(`${size.name}  ${'feuilles'.padEnd(24)} ${list.length} feuilles, la plus haute « ${tallest[1]} » ${tallest[0]} px  ${bad.length ? bad.join(' | ') : 'ok'}`);
      report.push({ size: size.name, label: '(console, feuilles)', errors });
      await ctx.close();
    }
  }

  /* ---------------------------------------------------------------- */
  /* États rares du combat (320 × 568)                                  */
  /* ---------------------------------------------------------------- */
  if (want('combats')) {
    const size = { name: '320x568', width: 320, height: 568, safeT: 20, safeB: 0 };
    const { ctx, page, errors } = await openPage(size);
    await page.evaluate(() => {
      const ok = window.__ok;
      const C = window.__oss.combat;
      const txt = (q) => document.querySelector(`.oss-combat ${q}`)?.innerText.replace(/\s+/g, ' ').trim() ?? '';
      const T = (window.__cb = {
        C,
        txt,
        calm: () => ok.until(() => ok.dbg()?.landed && !ok.dbg()?.busy && (ok.dbg().gated || ok.s().run?.combat?.phase === 'selecting'), 20000),
        async fight(prep) {
          ok.o.session.startRun(ok.core, { seed: 7 });
          ok.act((run) => {
            run.currentNodeId = run.map.nodes[0].id;
            run.relics = [];
            C.startCombat(run, 'fossoyeur');
            const e = run.combat.enemy;
            e.hp = e.maxHp = 9000;
            run.combat.grace = 0;
            prep?.(run);
          });
          await T.calm();
        },
        /** Lance, pose ces valeurs, garde ces dés. */
        async hold(values, slots) {
          ok.act((run) => run.combat.dice.forEach((d, i) => Object.assign(d, { value: values[i], state: 'table' })) ?? (run.combat.phase = 'selecting'));
          if (ok.dbg()?.gated) ok.click('[data-act="oss-cb-roll"]');
          await T.calm();
          for (const s of slots) ok.act(C.toggleHold, s);
          await ok.sleep(60);
        },
        /** Règle le hasard pour que la relance finisse comme voulu. */
        rig(good) {
          const run = ok.s().run;
          for (let k = 1; k < 200000; k++) {
            const sim = structuredClone(run);
            sim.rngState = k;
            C.rollAgain(sim);
            if (good(sim.combat)) return void (run.rngState = k);
          }
          throw new Error('aucun lancer voulu');
        },
      });
    });
    const bad = [];
    const seen = [];
    const state = async (label, fn) => {
      let out;
      try {
        out = await page.evaluate(fn);
      } catch (e) {
        out = String(e.message).split('\n')[0];
      }
      seen.push(label);
      if (out) bad.push(`${label} : ${out}`);
    };
    await state('Farkle mortel', async () => {
      const { __ok: ok, __cb: T } = window;
      await T.fight((run) => ((run.hp = 4), (run.combat.activeCurses = ['brittle'])));
      await T.hold([1, 2, 3, 3, 4, 6], [0]);
      T.rig((c) => c.phase === 'lost');
      ok.click('[data-act="oss-cb-reroll"]');
      const hp = new Set();
      while (ok.s().run?.combat && !(ok.dbg()?.effects ?? []).some((e) => e.kind === 'fxFarkle' && e.t > ok.dbg().throwAt)) {
        hp.add(T.txt('.oss-hud-hpn'));
        await ok.sleep(40);
      }
      await ok.until(() => ok.s().run?.phase !== 'combat', 9000);
      return [...hp].every((x) => x.startsWith('4/')) ? '' : `PV montrés avant la bannière : ${[...hp].join(', ')}`;
    });
    await state('Grâce, écran quitté', async () => {
      const { __ok: ok, __cb: T } = window;
      await T.fight((run) => (run.combat.grace = 1));
      await T.hold([1, 2, 3, 3, 4, 6], [0]);
      ok.act((run) => ((run.combat.grace = 1), (run.combat.turn.graceUsed = false)));
      T.rig((c) => c.phase === 'selecting' && c.turn.graceUsed);
      ok.click('[data-act="oss-cb-reroll"]');
      await ok.sleep(120);
      ok.o.session.go(ok.core, 'home');
      await ok.sleep(3000);
      ok.o.session.go(ok.core, null);
      await T.calm();
      await ok.sleep(300);
      const shown = T.txt('.is-grace .num') || '0';
      return shown === String(ok.s().run.combat.grace) ? '' : `Grâce affichée ${shown}, moteur ${ok.s().run.combat.grace}`;
    });
    await state('fiche ouverte pendant l’échange', async () => {
      const { __ok: ok, __cb: T } = window;
      await T.fight();
      await T.hold([5, 5, 5, 2, 3, 6], [0, 1, 2]);
      ok.click('[data-act="oss-cb-bank"]');
      await ok.sleep(150);
      ok.click('.oss-combat .oss-cb-foe-hit');
      await ok.sleep(4500);
      if (ok.s().run.combat.phase !== 'enemyTurn') return 'l’ennemi a joué sous la feuille';
      ok.core.closeModal();
      await T.calm();
      ok.act((run) => ((run.combat.enemy.hp = 50), (run.combat.enemy.shield = 0), (run.combat.activeCurses = [])));
      await T.hold([5, 5, 5, 2, 3, 6], [0, 1, 2]);
      ok.click('[data-act="oss-cb-bank"]');
      await ok.sleep(150);
      ok.click('.oss-combat .oss-cb-foe-hit');
      await ok.sleep(4500);
      if (ok.s().run.phase !== 'combat') return 'la fiche de l’ennemi vaincu est restée sur le butin';
      ok.core.closeModal();
      await ok.until(() => document.querySelector('.oss-fx-banner'), 3000);
      const bar = T.txt('.oss-cb-actions');
      if (bar !== 'Prendre le butin') return `barre pendant la bannière de victoire : « ${bar} »`;
      return (await ok.until(() => ok.s().run.phase === 'reward', 6000)) ? '' : 'le butin ne vient pas';
    });
    await state('rune et fiole', async () => {
      const { __ok: ok, __cb: T } = window;
      // trois runes salvatrices, le plus que la bourse porte : le choix tient sans recouvrir la barre
      await T.fight((run) => ((run.runes = ['rune_revenant', 'rune_sang', 'rune_cendre']), (run.hp = 20)));
      await T.hold([5, 5, 5, 2, 3, 6], [0, 1, 2]);
      T.rig((c) => c.phase === 'busted');
      ok.click('[data-act="oss-cb-reroll"]');
      await ok.until(() => document.querySelector('.oss-cb-over'), 9000);
      await ok.sleep(300);
      const card = document.querySelector('.oss-cb-over-card');
      const low = card.getBoundingClientRect().bottom - document.querySelector('.oss-cb-actions').getBoundingClientRect().top;
      if (low > 0 || card.scrollHeight > card.clientHeight + 1) return `choix de rune : ${Math.round(low)} px sur la barre, contenu ${card.scrollHeight}/${card.clientHeight} px`;
      ok.click('[data-act="oss-cb-fiole"]');
      await ok.sleep(200);
      ok.click('[data-act="oss-cb-fiole-use"]');
      await ok.sleep(120);
      document.querySelector('.oss-cb-over [data-act="oss-cb-rune-use"]')?.click();
      await ok.until(() => !ok.dbg().busy, 5000);
      await ok.sleep(100);
      return document.querySelector('.oss-cb-over') ? '' : 'le choix de la rune a disparu';
    });
    await state('détail après un Farkle, reprise pendant le tour ennemi', async () => {
      const { __ok: ok, __cb: T } = window;
      await T.fight();
      await T.hold([5, 5, 5, 2, 3, 6], [0, 1, 2]);
      T.rig((c) => c.phase === 'busted');
      ok.click('[data-act="oss-cb-reroll"]');
      await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 15000);
      ok.click('.oss-cb-q.is-damage');
      await ok.sleep(200);
      const sum = document.querySelector('#sheet .oss-cb-tl-sum')?.innerText.replace(/\s+/g, ' ').trim();
      ok.core.closeModal();
      if (!/= 0 dégâts/.test(sum)) return `détail : ${sum}`;
      ok.act((run) => (run.combat.activeCurses = []));
      await T.hold([5, 5, 5, 2, 3, 6], [0, 1, 2]);
      ok.click('[data-act="oss-cb-bank"]');
      await ok.sleep(400);
      ok.o.session.close(ok.core);
      ok.o.session.open(ok.core);
      ok.o.session.go(ok.core, null);
      await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 15000);
      const recap = T.txt('.oss-cb-recap');
      return /1 000 dégâts/.test(recap.replace(/[\u202f\u00a0]/g, ' ')) ? '' : `résumé après reprise : « ${recap} »`;
    });
    await state('légendes et contrastes', async () => {
      const { __ok: ok, __cb: T } = window;
      const out = [];
      const cap = () => {
        const e = document.querySelector('.oss-cb-cap');
        if (e.scrollWidth > e.clientWidth + 1) out.push(`« ${e.innerText} » coupé (${e.scrollWidth}/${e.clientWidth} px)`);
      };
      await T.fight();
      cap();
      await T.hold([1, 5, 2, 3, 4, 6], []);
      cap();
      for (const s of [2, 3]) ok.act(T.C.toggleHold, s);
      await ok.sleep(60);
      cap();
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const flat = (...layers) => {
        cv.clearRect(0, 0, 1, 1);
        for (const l of layers) ((cv.fillStyle = l), cv.fillRect(0, 0, 1, 1));
        return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const lum = (m) => m.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => {
        const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };
      for (const biome of Object.keys(ok.o.content.BIOMES)) {
        await T.fight((run) => ((run.map.biome = biome), (run.combat.grace = 1), (run.combat.playerGuard = 5)));
        const paper = getComputedStyle(document.querySelector('.oss-cb-actions')).backgroundColor;
        const leather = getComputedStyle(document.querySelector('.oss-cb-mat')).getPropertyValue('--oss-mat-leather').trim();
        for (const [sel, under] of [['.oss-cb-tok.is-guard', paper], ['.oss-cb-tok.is-grace', paper], ['.oss-cb-cap', leather], ['.oss-cb-row-empty', leather]]) {
          const e = document.querySelector(`.oss-combat ${sel}`);
          const cs = getComputedStyle(e);
          const fill = sel.includes('tok') ? cs.getPropertyValue('--fill').trim() : cs.backgroundColor;
          const r = ratio(flat(under, fill, cs.color), flat(under, fill));
          if (r < 4.5) out.push(`${biome}, ${sel} : contraste ${r.toFixed(1)}`);
        }
      }
      return out.join(', ');
    });
    const okC = !bad.length && !errors.length;
    if (!okC) fails++;
    report.push({ size: size.name, label: 'états rares du combat', ok: okC, seen, bad, errors });
    console.log(`\n${size.name}  ${'états rares du combat'.padEnd(24)} ${okC ? 'ok' : `DÉFAUT : ${[...bad, ...errors].join(' ; ')}`}\n    ${seen.join(' → ')}`);
    await ctx.close();
  }

  /* ---------------------------------------------------------------- */
  /* Flux joué, rechargement à chaque étape (393 × 852)                 */
  /* ---------------------------------------------------------------- */
  // préparation → entrée → carte → combat → butin → (gardien) → Passeur → entrée du biome 2 → carte ; après chaque
  // étape, la page est rechargée, le mode rouvert par la bannière et la descente reprise : on doit retrouver l'écran.
  if (want('flux')) {
    const size = SIZES[0];
    const { ctx, page, errors } = await openPage(size);
    const bad = [];
    const steps = [];
    const here = () => page.evaluate(() => document.body.dataset.oss);
    const reload = async (want) => {
      await page.reload();
      await page.waitForFunction(() => window.__dk && window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
      await page.evaluate(installHelpers);
      await page.evaluate(() => window.__ok.fx());
      await page.click('[data-act="setup-opt"][data-v="ossuaire"]');
      await page.waitForFunction(() => document.body.dataset.oss === 'home', null, { timeout: 5000 });
      await page.click('[data-act="oss-home-resume"]');
      await page.waitForTimeout(300);
      const got = await here();
      steps.push(`${want}${got === want ? ' ↻ ok' : ` ↻ ${got}`}`);
      if (got !== want) bad.push(`après rechargement : ${got} au lieu de ${want}`);
    };
    const step = async (label, fn, want, wait = 300) => {
      try {
        await page.evaluate(fn);
      } catch (e) {
        bad.push(`${label} : ${String(e.message).split('\n')[0]}`);
      }
      await page.waitForTimeout(wait);
      const got = await here();
      if (got !== want) bad.push(`${label} : ${got} au lieu de ${want}`);
      await reload(want);
    };
    await page.evaluate(() => window.__ok.click('[data-act="oss-home-new"]'));
    await page.waitForTimeout(200);
    steps.push(`préparation (${await here()})`);
    await step('Descendre (préparation)', async () => {
      const ok = window.__ok;
      ok.click('[data-act="oss-pre-go"]');
      await ok.sleep(60);
      document.querySelector('#sheet [data-act="oss-pre-go-yes"]')?.click();
    }, 'entry');
    await step('Descendre (entrée)', () => window.__ok.click('#app [data-act="oss-entry-go"]'), 'map');
    await step('combat', async () => {
      const ok = window.__ok;
      ok.act((run) => (run.hp = run.maxHp));
      await ok.enter('combat');
      await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 8000);
    }, 'combat');
    await step('butin', async () => {
      const ok = window.__ok;
      await ok.bankOne(1);
      await ok.until(() => ok.s().run.phase === 'reward', 20000);
    }, 'reward', 500);
    await step('Passeur', async () => {
      const ok = window.__ok;
      ok.click('[data-act="oss-rew-leave"]');
      await ok.until(() => document.querySelector('#sheet:not([hidden]) [data-act="oss-rew-leave"][data-sure]'), 2000);
      document.querySelector('#sheet [data-act="oss-rew-leave"][data-sure]')?.click();
      await ok.sleep(200);
      await ok.enter('boss');
      await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 8000);
      ok.act((run) => (run.combat.enemy.phase = 2));
      await ok.bankOne(1);
      await ok.until(() => ok.s().run.phase === 'reward', 20000);
      ok.click('[data-act="oss-rew-leave"]');
      await ok.until(() => document.querySelector('#sheet:not([hidden]) [data-act="oss-rew-leave"][data-sure]'), 2000);
      document.querySelector('#sheet [data-act="oss-rew-leave"][data-sure]')?.click();
      await ok.until(() => ok.s().run.phase === 'passeur', 3000);
    }, 'passeur', 400);
    await step('Descendre (Passeur)', async () => {
      const ok = window.__ok;
      ok.click('#app [data-act="oss-pass-pick"]');
      await ok.sleep(80);
      ok.click('#app [data-act="oss-pass-go"]');
      await ok.sleep(120);
      document.querySelector('#sheet [data-act="oss-pass-go-yes"][data-deposit="1"]')?.click();
    }, 'entry', 400);
    const b2 = await page.evaluate(() => window.__oss.session.state().run?.biomeIndex);
    if (b2 !== 1) bad.push(`après le Passeur : biome n° ${b2 + 1}`);
    await step('Descendre (entrée du biome 2)', () => window.__ok.click('#app [data-act="oss-entry-go"]'), 'map');
    const okF = !bad.length && !errors.length;
    if (!okF) fails++;
    report.push({ size: size.name, label: 'flux et rechargements', ok: okF, steps, bad, errors });
    console.log(`\n${size.name}  ${'flux et rechargements'.padEnd(24)} ${okF ? 'ok' : `DÉFAUT : ${[...bad, ...errors].join(' ; ')}`}\n    ${steps.join(' → ')}`);
    await ctx.close();
  }

  /* ---------------------------------------------------------------- */
  /* Repli : images du mode bloquées (375 × 667)                        */
  /* ---------------------------------------------------------------- */
  // img/ossuaire/** refusé : chaque portrait, décor et lieu laisse place à son dessin de repli, sans erreur de script,
  // et les écrans restent conformes (débordement, cibles, recouvrements).
  if (want('repli')) {
    const size = SIZES[1];
    const { ctx, page, errors, known } = await openPage(size, '', { block: true });
    const rows = [];
    const probe = async (label, prep, expect, arg = null) => {
      const before = errors.length;
      let prepErr = null;
      try {
        await page.evaluate(prep, arg);
      } catch (e) {
        prepErr = String(e.message).split('\n')[0];
      }
      await page.waitForTimeout(700);
      // un refus met parfois plus longtemps à revenir : on juge le repli, pas l'attente
      await page.waitForFunction(() => [...document.querySelectorAll('#app img, #sheet img')].every((i) => i.complete), null, { timeout: 5000 }).catch(() => {});
      const m = await page.evaluate(measure, { min: MIN, safeT: size.safeT, safeB: size.safeB, known });
      m.errors = errors.slice(before);
      if (prepErr) m.errors.unshift(`préparation : ${prepErr}`);
      m.combat = await page.evaluate(() => window.__ok.viol.splice(0));
      const v = verdict(m, expect, true);
      const fb = (m.portraits?.fb ?? 0) + (m.pics?.fb ?? 0);
      if (!v.ok) fails++;
      rows.push({ label, ok: v.ok, flags: v.flags, fb });
      report.push({ size: `${size.name} repli`, label, ok: v.ok, ...m });
      console.log(`${size.name} repli  ${label.padEnd(22)} [${m.oss}]  ${v.ok ? 'ok' : v.flags.join(' · ')} (replis ${fb})`);
    };
    await probe('préparation', () => window.__ok.click('[data-act="oss-home-new"]'), 'prerun');
    await probe('entrée', async () => {
      const ok = window.__ok;
      ok.click('[data-act="oss-pre-go"]');
      await ok.sleep(60);
      document.querySelector('#sheet [data-act="oss-pre-go-yes"]')?.click();
    }, 'entry');
    await probe('carte', () => window.__ok.click('#app [data-act="oss-entry-go"]'), 'map');
    await probe('combat', async () => {
      const ok = window.__ok;
      await ok.enter('combat');
      await ok.until(() => ok.dbg()?.gated && !ok.dbg()?.busy, 8000);
    }, 'combat');
    await probe('autel', async () => {
      const ok = window.__ok;
      await ok.settle(20000);
      await ok.enter('event');
    }, 'event');
    await probe('autel (résultat)', () => window.__ok.click('#app [data-act="oss-ev-choose"]:not([disabled])'), 'event');
    await probe('Passeur', () => {
      const ok = window.__ok;
      ok.act((run) => {
        run.phase = 'passeur';
        run.cendres = 5;
      });
    }, 'passeur');
    await probe('accueil (descente)', () => window.__ok.o.session.go(window.__ok.core, 'home'), 'home');
    await probe('fin (strates)', () => {
      const ok = window.__ok;
      ok.act((run) => {
        run.biomePath = ['catacombes', 'egouts', 'clocher', 'puits'];
        run.phase = 'map';
        run.currentNodeId = run.map.nodes.find((n) => n.kind === 'boss')?.id ?? null;
      });
      ok.o.session.go(ok.core, 'end');
    }, 'end');
    report.push({ size: `${size.name} repli`, label: '(console, repli)', errors });
    await ctx.close();
  }

  /* ---------------------------------------------------------------- */
  /* Descente jouée par l'interface                                    */
  /* ---------------------------------------------------------------- */
  if (want('descente')) {
    const size = SIZES[0];
    // avec les tutos (sauf --sans-tutos) : le joueur les feuillette par leur bouton principal, ils ne bloquent rien
    const { ctx, page, errors, known } = await openPage(size, TUTOS ? '&tuto=1' : '', { neuf: TUTOS });
    const out = await page.evaluate(async ({ known, minutes }) => {
      const ok = window.__ok;
      const log = [];
      const seenScreens = {};
      const kinds = {};
      const visible = (el) => {
        if (!el || el.disabled) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      };
      const q = (sel) => [...document.querySelectorAll(sel)].filter(visible);
      const tap = (el) => {
        log.push(`${document.body.dataset.oss}: ${el.dataset.act}${el.dataset.id ? `#${el.dataset.id}` : ''}${el.dataset.i ? `#${el.dataset.i}` : ''}`);
        el.click();
        return true;
      };
      const first = (...sels) => {
        for (const s of sels) {
          const el = q(s)[0];
          if (el) return tap(el);
        }
        return false;
      };
      const unknown = new Set();
      // départ : Préparer, Descendre
      first('[data-act="oss-home-new"]');
      await ok.sleep(80);
      first('[data-act="oss-pre-go"]');
      await ok.sleep(80);
      first('#sheet [data-act="oss-pre-go-yes"]');
      await ok.sleep(80);
      // triche de test : 1500 PV, de quoi passer deux ou trois biomes avant de tomber (la run va jusqu'à sa fin)
      ok.act((run) => {
        run.maxHp = 1500;
        run.hp = 1500;
      });
      let stuck = 0;
      let waited = 0;
      let gates = 0;
      let lastSig = '';
      let combats = 0;
      let fullCombat = false;
      const t0 = Date.now();
      let lastStand = false;
      for (let step = 0; step < 20000 && Date.now() - t0 < (minutes + 3) * 60000; step++) {
        // au bout de `minutes`, la run est menée à sa fin : 1 PV, le prochain coup de l'ennemi l'achève
        if (!lastStand && Date.now() - t0 > minutes * 60000 && ok.s().run && !ok.s().run.combat?.wager) {
          lastStand = true;
          ok.act((run) => (run.hp = 1));
        }
        const s = ok.s();
        const screen = document.body.dataset.oss;
        for (const el of document.querySelectorAll('#app [data-act], #sheet [data-act]')) if (!known.includes(el.dataset.act)) unknown.add(el.dataset.act);
        seenScreens[screen] = (seenScreens[screen] ?? 0) + 1;
        if (screen === 'end') break;
        const run = s.run;
        const c = run?.combat;
        const sig = JSON.stringify([screen, run?.phase, run?.hp, run?.gold, run?.currentNodeId, c?.phase, c?.turnNumber, c?.enemy?.hp, c?.dice?.map((d) => d.state + d.rollId), document.querySelector('#sheet:not([hidden])') ? 1 : 0, document.querySelector('#app')?.innerHTML.length]);
        // une séquence du combat (dés en vol, annonces, tour ennemi) : on attend en touchant l'écran pour l'abréger,
        // sans compter ces relevés comme « sans issue » (au plus 60 s d'affilée)
        const dbg = screen === 'combat' ? ok.dbg() : null;
        if (dbg) ok.checkEffects('descente');
        if (dbg && (dbg.busy || !dbg.landed)) {
          if (++waited > 400) return { error: `séquence de combat sans fin : ${c?.phase ?? ''}`, log: log.slice(-25), seenScreens, kinds, combats, fullCombat, unknown: [...unknown], viol: ok.viol.slice() };
          ok.tapSkip();
          await ok.sleep(150);
          continue;
        }
        waited = 0;
        if (sig === lastSig) stuck++;
        else stuck = 0;
        lastSig = sig;
        if (stuck > 120) return { error: `sans issue : ${screen}/${run?.phase}/${c?.phase ?? ''}`, log: log.slice(-25), seenScreens, kinds, combats, fullCombat, unknown: [...unknown], viol: ok.viol.slice() };
        // une feuille ouverte (confirmation…) : son bouton principal, sinon on la ferme
        const sheet = document.querySelector('#sheet:not([hidden]) .sheet');
        if (sheet) {
          if (!first('#sheet .btn-primary[data-act]')) first('#sheet [data-act="close"]') || ok.core.closeModal();
          await ok.sleep(80);
          continue;
        }
        let acted = false;
        switch (screen) {
          case 'map': {
            const nodes = q('#app [data-act="oss-map-sel"][data-state="reachable"]');
            // une salle d'un type encore jamais vu d'abord
            const pick = nodes.find((n) => !kinds[n.dataset.kind]) ?? nodes[0];
            if (pick) {
              const enter = q('#app [data-act="oss-map-enter"]')[0];
              if (enter && enter.dataset.id === pick.dataset.id) {
                kinds[pick.dataset.kind] = (kinds[pick.dataset.kind] ?? 0) + 1;
                acted = tap(enter);
              } else acted = tap(pick);
            }
            break;
          }
          case 'combat': {
            // surimpression touchable (fin, phase), ou « Continuer » de la barre (Farkle avec une rune qui sauve :
            // pas d'enchaînement automatique, le joueur décide)
            if (first('#app .oss-cb-over[data-act="oss-cb-next"]', '#app .action-bar [data-act="oss-cb-next"]')) {
              acted = true;
              break;
            }
            // début de tour : le tapis attend « Lancer » (aucune valeur dans le DOM, un seul bouton)
            if (dbg?.gated) {
              ok.checkGate('descente');
              gates++;
              acted = first('#app [data-act="oss-cb-roll"]');
              break;
            }
            if (c?.phase !== 'selecting') break;
            const bar = ok.bar();
            if (bar.length === 3 && bar.join() !== 'oss-cb-best,oss-cb-bank*,oss-cb-reroll') ok.note(`descente : barre ${bar.join(',')}`);
            // on garde par le bouton « garder le meilleur », puis on encaisse ; au premier combat, on garde un dé
            // à la main et on relance une fois pour jouer chaque geste (premier lancer du tour : rolls vaut 1)
            const held = c.dice.some((d) => d.state === 'held');
            if (!held) {
              if (combats === 0 && c.turn.rolls === 1) {
                const die = q('#app [data-act="oss-cb-hold"]')[0];
                if (die) {
                  tap(die);
                  await ok.sleep(120);
                  if (!ok.s().run.combat.dice.some((d) => d.state === 'held')) first('#app [data-act="oss-cb-best"]');
                  acted = true;
                  break;
                }
              }
              acted = first('#app [data-act="oss-cb-best"]');
              break;
            }
            const table = c.dice.filter((d) => d.state === 'table').length;
            if (combats === 0 && c.turn.rolls === 1 && table >= 3) acted = first('#app [data-act="oss-cb-reroll"]:not([disabled])');
            if (!acted) acted = first('#app [data-act="oss-cb-bank"]:not([disabled])');
            if (!acted) acted = first('#app [data-act="oss-cb-best"]');
            break;
          }
          case 'reward': {
            acted = first('#app [data-act="oss-rew-replace"]', '#app [data-act="oss-rew-pick"]:not([disabled])', '#app [data-act="oss-rew-scroll"]', '#app [data-act="oss-rew-leave"]');
            break;
          }
          case 'shop': {
            const ui = s.ui.shop ?? {};
            if (ui.pickDie != null) acted = first('#app [data-act="oss-shop-replace"]');
            else if (!ui.bought) {
              ui.bought = true;
              acted = first('#app [data-act="oss-shop-sel"]:not([disabled])');
              await ok.sleep(60);
              first('#app [data-act="oss-shop-buy"]:not([disabled])');
            } else acted = first('#app [data-act="oss-shop-leave"]');
            break;
          }
          case 'forge': {
            const ui = s.ui.forge ?? {};
            if (!ui.done) {
              ui.done = true;
              first('#app [data-act="oss-forge-face"]');
              await ok.sleep(60);
              first('#app [data-act="oss-forge-value"]:not([disabled])');
              await ok.sleep(60);
              first('#app [data-act="oss-forge-do"]:not([disabled])');
              acted = true;
            } else acted = first('#app [data-act="oss-forge-leave"]');
            break;
          }
          case 'event':
            acted = first('#app [data-act="oss-ev-leave"]', '#app [data-act="oss-ev-choose"]:not([disabled])');
            break;
          case 'treasure':
            acted = first('#app [data-act="oss-tr-take"]:not([disabled])', '#app [data-act="oss-tr-leave"]');
            break;
          case 'cursed':
            acted = first('#app [data-act="oss-cur-leave"]', '#app [data-act="oss-cur-take"]:not([disabled])', '#app [data-act="oss-cur-refuse"]');
            break;
          case 'sanctuary':
            acted = first('#app [data-act="oss-san-leave"].btn-primary', '#app [data-act="oss-san-choose"]:not([disabled])', '#app [data-act="oss-san-leave"]');
            break;
          case 'gamble': {
            const g = run.gamble;
            if (g?.result) acted = first('#app [data-act="oss-gam-leave"]');
            else acted = first('#app [data-act="oss-gam-play"]:not([disabled])', '#app [data-act="oss-gam-stake"]:not([disabled])', '#app [data-act="oss-gam-leave"]');
            break;
          }
          case 'passeur':
            acted = first('#app [data-act="oss-pass-deposit"]', '#app [data-act="oss-pass-go"]:not([disabled])', '#app [data-act="oss-pass-pick"]');
            break;
          default:
            acted = first('#app .btn-primary[data-act]');
        }
        const after = ok.s().run;
        if (c && !after?.combat && !c.wager) {
          combats++;
          fullCombat = true;
        }
        await ok.sleep(acted ? 120 : 150);
      }
      const s = ok.s();
      let tutos = [];
      try {
        tutos = Object.keys(JSON.parse(localStorage.getItem('des-de-taverne.ossuaire.tuto.v1') ?? '{}').seen ?? {});
      } catch {
        /* stockage illisible : relevé vide */
      }
      return {
        viol: ok.viol.slice(),
        gates,
        tutos,
        error: document.body.dataset.oss === 'end' ? null : `pas de fin : ${document.body.dataset.oss}/${s.run?.phase}`,
        end: s.run?.phase ?? null,
        biomes: s.run?.biomePath ?? [],
        stats: s.run?.stats ?? null,
        seenScreens,
        kinds,
        combats,
        fullCombat,
        unknown: [...unknown],
        steps: log.length,
        lastStand,
        log: log.slice(-12),
      };
    }, { known, minutes: MINUTES });
    const okD = !out.error && !errors.length && !out.unknown.length && !(out.viol ?? []).length;
    if (!okD) fails++;
    report.push({ size: size.name, label: 'descente', ok: okD, ...out, errors });
    console.log(`\ndescente : ${okD ? 'ok' : 'DÉFAUT'}${out.error ? ` · ${out.error}` : ''}${errors.length ? ` · console : ${errors.join(' | ')}` : ''}${out.unknown.length ? ` · actions inconnues : ${out.unknown.join(', ')}` : ''}`);
    console.log(`  fin ${out.end}, biomes ${(out.biomes ?? []).join(' → ')}, ${out.steps} gestes${out.lastStand ? ` (menée à sa fin à ${MINUTES} min : 1 PV)` : ''}`);
    console.log(`  écrans vus : ${Object.entries(out.seenScreens).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    console.log(`  « Lancer » touché ${out.gates ?? 0} fois ; tutos vus : ${(out.tutos ?? []).join(', ') || 'aucun'}`);
    if ((out.viol ?? []).length) console.log(`  combat : ${out.viol.join(' ; ')}`);
    console.log(`  salles entrées : ${Object.entries(out.kinds).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    if (out.stats) console.log(`  stats : ${JSON.stringify(out.stats)}`);
    if (out.error) console.log(`  derniers gestes : ${out.log.join(' ; ')}`);
    await ctx.close();
  }

  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 1));
  console.log(fails ? `\n${fails} contrôle(s) en défaut` : '\ntout est conforme');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
