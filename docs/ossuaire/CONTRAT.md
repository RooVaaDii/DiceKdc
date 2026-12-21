# L'Ossuaire : contrat du mode (DiceKdc, branche `ossuaire`)

Nouveau mode de jeu solo de DiceKdc : un rogue-lite de dés (Farkle) où l'on descend de biome en biome
dans un ossuaire, combat après combat, en construisant un jeu de dés, de reliques et de runes.
Règles et contenu : `docs/ossuaire/DESIGN.md` (§1–8 v1, §9 v2). Équilibrage : `docs/ossuaire/BALANCE.md`.
Contrat des données (TypeScript d'origine, pour référence) : `docs/ossuaire/types-reference.ts`.
Carte de l'application hôte : `docs/ossuaire/ARCHI-DICEKDC.md` (écrite à v93 ; v94 a ajouté
`js/ui/wide.js`, `js/ui/keys.js`, `css/wide-*.css`, `css/keys.css`, `css/pointer.css`).

**Rien n'est repris de la Campagne existante** (`js/campaign/*`, `js/ui/camp/*`, `powers.js`) : ni ses
dés pipés, ni ses pouvoirs, ni ses règles, ni ses écrans. On réutilise seulement le socle de l'app :
lancer 3D (`js/ui/dice3d.js`), dé HTML (`js/ui/die.js`), jetons de DA (`css/app.css`), composants
(`.btn`, `.card`, `.pill`, `.chip`, `.seg`, `#sheet` via `core.openModal`, `core.toast`), icônes
(`core.ico`), ornements (`js/ui/art.js` : `lys`, `frameHtml`, `drawFrames`).

## 1. Moteur (déjà en place, NE PAS MODIFIER les règles)

`js/ossuaire/core/*.js` et `js/ossuaire/content/*.js` sont une transpilation mécanique du prototype
TypeScript équilibré. Fidélité vérifiée : `node scripts/simulate-ossuaire.mjs 300` sort exactement les
mêmes chiffres que le prototype sur les mêmes graines. Toute modification de règle ou de chiffre casse
cet équilibrage : **interdit** (sauf bug avéré, signalé dans le rapport).

- API : mêmes noms que le prototype. `core/run.js` (newRun, reachableNodes, enterNode, leaveNode,
  finishCombat, pickReward, chooseDieReplacement, skipReward, pickScroll, leaveReward, buyOffer,
  rerollShop, sellRelic, discardRelic, forgePrice, forgeSetFace, forgeTraitPrice, forgeApplyTrait,
  resolveEvent, takeTreasure, depositCendres, chooseNextBiome, useFiole, fioleHeal, fiolesBlocked,
  offerInfo, resolveCursed, sanctuaryChoose, startGamble, gambleStakes, gambleTarget, grimoirePrice,
  currentNode, isFinalBiome, SCROLL_INFO…), `core/combat.js` (toggleHold, previewHeld, canCommit,
  rollAgain, bank, acknowledgeBust, runEnemyTurn, useRune, holdBest, currentIntent(c, run),
  intentLabel, enemyDef, deltaText, fmtNum, POISON_PCT…), `core/meta.js` (defaultMeta, loadMeta,
  saveMeta, loadRun, saveRun, buyUnlock, canBuyUnlock, isUnlocked, recordRunEnd, recordSeen,
  availableHeritages, availableStartBiomes…), `core/scoring.js`, `core/mods.js`, `core/rng.js`,
  `content/index.js` (registres DICE, RELICS, RUNES, ENEMIES, BIOMES, EVENTS, TRAITS, HERITAGES,
  CERCLES, UNLOCKS, AFFIXES, CURSES, RUN_CURSES, COMBOS + getters).
- Les fonctions **mutent** `run` (et `meta`) sur place. L'état est sérialisable en JSON.
- Stockage : `saveRun/loadRun/saveMeta/loadMeta` (clés `des-de-taverne.ossuaire.run.v1` et
  `des-de-taverne.ossuaire.meta.v1`). Rien d'autre dans localStorage.
- Les dés : `run.dice[slot] = {uid, defId, faces[6], trait?}` ; face `0` = Joker (★).
  En combat : `run.combat.dice[] = {slot, value, state: 'table'|'held'|'set'|'sealed', rollId}`.
  `rollId` change à chaque relance d'un dé : c'est la clé du lancer 3D.

## 2. Partition des fichiers (zéro chevauchement)

| Propriétaire | Fichiers |
|---|---|
| **moteur** | `js/ossuaire/**` (en-têtes, index.js), `tests/ossuaire-*.test.js`, `scripts/simulate-ossuaire.mjs` |
| **socle** | `js/ui/ossuaire.js` (façade), `js/ui/ossuaire/session.js`, `js/ui/ossuaire/kit.js`, `js/ui/ossuaire/home.js`, `prerun.js`, `chapel.js`, `end.js`, `passeur.js`, `css/ossuaire-kit.css`, `css/ossuaire-home.css` ; **modifs minimales** de `js/app.js`, `js/ui/setup.js`, `index.html` |
| **combat** | `js/ui/ossuaire/combat.js` (+ `combat-*.js` si besoin), `css/ossuaire-combat.css` ; **modif minimale** de `js/ui/dice3d.js` (face Joker) |
| **route** | `js/ui/ossuaire/map.js`, `reward.js`, `shop.js`, `forge.js`, `event.js`, `treasure.js`, `cursed.js`, `sanctuary.js`, `gamble.js`, `css/ossuaire-route.css` |
| **art** | `js/ui/ossuaire/art.js`, `img/modes/ossuaire.webp` |
| intégration (après) | tout, pour recoller ; `sw.js` (CACHE + gen-precache), `tools/check/ossuaire.cjs` |

Interdit à tous : `js/rules.js`, `js/unlocks.js`, `js/core.js`, `js/campaign/**`, `js/ui/camp/**`,
`js/ui/campaign.js`, `css/app.css` et les autres CSS existantes, `scripts/worker.js`, tout déploiement,
tout `git push`, tout commit (l'intégrateur et l'orchestrateur commitent).

## 3. Écrans et routage

Façade `js/ui/ossuaire.js` (socle) : exporte `active()`, `render(_g, core)`, `after(_g, core)`,
`before(_g, core)`, `actions` (fusion de toutes les actions des écrans), `bannerMeta()`.
Chaque module d'écran exporte `render(ctx)`, `after?(ctx)`, `before?(ctx)`, `actions` (objet).
`ctx = { core, s }` où `s = session.state()` → `{ meta, run, view, ui }`.

Choix de l'écran (façade) : si `s.view` ∈ `home | prerun | chapel | end` → ce module ;
sinon selon `s.run.phase` :

| phase | module |
|---|---|
| `map` | `map.js` |
| `combat` | `combat.js` (combat normal ET tripot : `run.combat.wager` non nul) |
| `reward` | `reward.js` |
| `shop` | `shop.js` |
| `forge` | `forge.js` |
| `event` | `event.js` |
| `treasure` | `treasure.js` |
| `cursed` | `cursed.js` |
| `sanctuary` | `sanctuary.js` |
| `gamble` | `gamble.js` (choix de la mise, retour de partie) |
| `passeur` | `passeur.js` |
| `victory`, `defeat` | `end.js` |

Le Codex est un onglet de `chapel.js`.

Racine HTML de chaque écran : `<main class="screen oss oss-<nom>" data-oss-screen="<nom>">…</main>`.
Préfixe CSS : `.oss-*` uniquement (aucun sélecteur nu). Variables propres : `--oss-*`.

## 4. Session (`js/ui/ossuaire/session.js`, socle) — API figée

```js
export function active()                    // vrai quand le mode est ouvert
export function open(core)                  // entre dans le mode : charge meta/run, view = 'home', core.render()
export function close(core)                 // sort vers l'écran Jouer (run sauvegardée), core.render()
export function state()                     // { meta, run, view, ui } (objets vivants)
export function act(core, fn, ...args)      // fn(run, ...args) ; puis sauvegarde (run + meta) et core.render() ; retourne le résultat de fn
export function actMeta(core, fn, ...args)  // fn(meta, ...args) ; sauvegarde ; core.render()
export function go(core, view)              // 'home' | 'prerun' | 'chapel' | 'end' | null (null = écran de la run)
export function startRun(core, opts)        // newRun(meta, opts) ; view = null ; render
export function abandon(core)               // recordRunEnd(meta, run, false) ; run = null ; view = 'end' (ou 'home')
export function finish(core)                // appelé quand run.phase devient victory/defeat : recordRunEnd une seule fois
```

- `act` est le SEUL chemin qui mute la run depuis l'UI. Il appelle `finishCombat(run, meta)` quand
  un combat passe en `won` ou `lost` **seulement si l'écran de combat le demande** (le combat garde la
  main pour animer : il appelle lui-même `act(core, finishCombat, meta)` quand l'animation est finie).
- `ui` : objet libre pour l'état d'interface non sauvegardé (onglet ouvert, dé choisi à la forge…),
  par écran : `ui.map`, `ui.forge`, `ui.combat`…
- En mode test (`testMode` de `js/core.js`, `?test=1`) : `window.__oss = { session, run, combat, meta, content }`
  (modules) pour les contrôles headless.

## 5. Kit partagé (`js/ui/ossuaire/kit.js`, socle) — API figée

```js
export function ossDie(die, opts)   // HTML d'un dé Ossuaire.
//   die = { defId, trait?, value }  (value 0 = Joker ★ ; value null = dé montré par son type, face « ★/6 »)
//   opts = { size: 'sm'|'md'|'lg', tag: 'span'|'button', act, attrs, key, state: 'table'|'held'|'set'|'sealed', faces: bool }
//   faces: true → affiche en plus la bande des 6 faces sous le dé (boutique, forge, sac).
//   Repose sur dieHtml (js/ui/die.js) pour le corps et les points ; ajoute la marque du trait et la teinte du type.
export function hud(ctx, opts)       // barre du haut de la run : PV (barre), or, fioles, cendres, biome/étape, bouton Sac, bouton menu (≡)
//   opts = { compact: bool } (combat : compact)
export function screenHead(title, sub, opts) // en-tête d'écran (Taverne Fraktur), opts = { back: action }
export function offerCard(offer, opts)       // carte d'offre (dé, relique, rune, grimoire, trait) : nom, rareté, prix, description
//   opts = { act, attrs, price, disabled, badge, key }
export function relicChip(inst, opts)        // pastille de relique (icône art.js + compteur), tag button → oss-info
export function runeChip(inst, index, opts)  // pastille de rune ; opts.act pour l'utiliser en combat
export function infoAttrs(kind, id)          // 'data-act="oss-info" data-kind=… data-id=…' : ouvre la feuille d'info
export function rarityLabel(r)               // 'Commune' | 'Peu commune' | 'Rare'
export const actions                          // 'oss-info', 'oss-bag' (feuille Sac), 'oss-menu' (feuille menu : Reprendre plus tard, Abandonner, Règles)
```

Art (`js/ui/ossuaire/art.js`, art) — API figée :

```js
export function enemySigil(enemyId, opts)    // SVG inline (blason/sceau) de l'ennemi ; opts = { size, boss, elite }
export function biomeEmblem(biomeId, opts)   // SVG inline du biome
export function biomeTint(biomeId)           // couleur du biome (hex)
export function nodeIcon(kind, opts)         // SVG inline d'un type de nœud de carte (combat, elite, boss, shop, forge, event, treasure, rest, cursed, sanctuary, gamble)
export function relicIcon(relicId, opts)     // SVG inline (par famille de relique)
export function runeIcon(runeId, opts)
export function traitMark(traitId, opts)     // petit SVG de la marque du trait (pour ossDie et les cartes)
export function heritageCrest(heritageId, opts)
export const BANNER_URL                      // new URL('../../../img/modes/ossuaire.svg', import.meta.url).href
```

## 6. Actions

Noms globaux préfixés `oss-` puis le module : `oss-home-*`, `oss-pre-*`, `oss-chap-*`, `oss-end-*`,
`oss-pass-*`, `oss-cb-*` (combat), `oss-map-*`, `oss-rew-*`, `oss-shop-*`, `oss-forge-*`, `oss-ev-*`,
`oss-tr-*`, `oss-cur-*`, `oss-san-*`, `oss-gam-*`, et pour le kit : `oss-info`, `oss-bag`, `oss-menu`,
`oss-quit`, `oss-abandon`. Arguments par `data-*`. Handler : `(el, core) => …`.

## 7. Intégration dans l'hôte (socle, au plus près de ces lignes)

- `index.html` : après `css/keys.css`, trois liens `css/ossuaire-kit.css`, `css/ossuaire-combat.css`,
  `css/ossuaire-route.css` (+ `css/ossuaire-home.css`).
- `js/app.js` : `import * as ossView from './ui/ossuaire.js';` ; ajouter `ossView` à la liste de
  `mergeActions` ; dans `render()` : `const oss = ossView.active(); const screen = oss ? 'ossuaire' : screenOf(g); const view = oss ? ossView : viewOf(screen);`.
  Rien d'autre.
- `js/ui/setup.js` : `ART.ossuaire = BANNER_URL` (import depuis `./ossuaire/art.js`), `MODES.ossuaire`
  (title « L'Ossuaire », short « Descendre seul, de combat en combat. », meta « Seul » ou
  `bannerMeta()` si une descente est en cours), `MODE_IDS` + `'ossuaire'`, et en tête de l'action
  `setup-opt` : `if (el.dataset.key === 'mode' && el.dataset.v === 'ossuaire') return OSS.open(core);`.
- CSS : `body[data-screen="ossuaire"] #dice-layer, body[data-screen="ossuaire"] #die-ghosts { display: block }`
  seulement pendant le combat (`body[data-screen="ossuaire"][data-oss="combat"]`, le socle pose
  `document.body.dataset.oss = <nom d'écran>` dans `after`), et `#tabs` masqué sur tout le mode.

## 8. Direction UX et DA (commune aux trois agents d'UI)

**DA : celle de l'app**, jetons de `css/app.css` (crème `--bg`, encre `--ink`, rouille `--accent`, or
`--gold`, Taverne Fraktur pour titres et chiffres, Alegreya pour le texte, Alegreya SC pour boutons et
petites étiquettes). Le mode y ajoute UNE idée : **la descente**. Plus on descend, plus le papier
s'assombrit vers la suie. Jetons propres (dans `ossuaire-kit.css`, sur `.oss`) :
`--oss-os #eadfc6` (os, dés), `--oss-suie #2a1d18` (fond des profondeurs, tapis de combat),
`--oss-cendre #8c7f72`, `--oss-venin #4f6b5e` (poison), `--oss-givre #5b7a8c`, `--oss-sang` = `--bad`,
`--oss-depth` 0→1 (posé par le socle selon le tier du biome) qui mélange `--bg` vers `--oss-suie`
(`color-mix`). La couleur du biome (`biomeTint`) ne sert qu'aux accents (liseré, emblème).

**UX : téléphone d'abord, une main.**
- Toutes les actions principales dans la zone du pouce : `.action-bar` collée en bas, **un seul
  `.btn-primary` visible**. Cibles ≥ 44 px. Zones sûres : `--safe-t`, `--safe-b`.
- Tout ce qui est touché et porte une règle (dé, relique, rune, trait, ennemi, nœud) ouvre une
  **feuille d'info** (`oss-info` → `core.openModal`) : nom, effet, état. Jamais d'info-bulle au survol seule.
- Le **Sac** (feuille) est accessible partout dans la run depuis le HUD : 6 dés avec leurs faces,
  reliques (emplacements), runes, niveaux de combinaisons (grimoires), malédictions de run.
- Pas d'écran sans issue : chaque écran a une sortie évidente (continuer, quitter la salle).
- Textes : français, phrases courtes, verbes d'action sur les boutons (« Encaisser », « Relancer »,
  « Descendre », « Quitter la boutique »). Pas de majuscules forcées, pas d'emoji couleur.
- Mouvement : transform/opacity, 120–250 ms, `prefers-reduced-motion` respecté. Un seul moment
  orchestré par écran au plus (ex. la bascule de phase d'un boss, le coup encaissé).
- Grand écran (`js/ui/wide.js`) : colonne centrée de 560–640 px ; le combat peut passer en deux
  colonnes au palier ordinateur. Pas obligatoire au-delà d'un rendu propre.

**Combat (combat)** : de haut en bas, ennemi compact (sceau, nom, barre de PV avec cran de phase 2,
intention, pastilles affixe/passif/poison/garde), **tapis de dés 3D** au centre (`[data-dice-zone]`,
fond suie), rangée des dés mis de côté, ligne de calcul « points × mult (× xmult) = dégâts » en grand
chiffre, bande runes/fioles, puis barre d'action : « Relancer » (secondaire) et « Encaisser · N »
(principal). Toucher un dé de la table le garde/libère. Farkle, Grâce, phase 2, victoire, défaite :
surimpressions courtes puis retour au flux. Le tour ennemi se lit (intention qui frappe, PV perdus).

**Carte (route)** : la descente se lit de haut en bas ; rangées de nœuds reliées, nœuds atteignables
en boutons ; toucher un nœud ouvre sa fiche avec « Entrer » ; fond qui s'assombrit avec la profondeur.

## 9. Vérifications attendues de chacun

- `node --check` sur chaque fichier JS écrit ; `node --test tests/*.test.js` vert (170 tests de l'app
  + ceux d'Ossuaire) ; aucun `console.error` attendu.
- Aucun navigateur avec fenêtre, aucun `open`. Headless uniquement (Chromium headless shell :
  `/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell`,
  `NODE_PATH=/Users/vadillo_r/Documents/Perso/Dev/DostoMap/node_modules` pour `playwright-core`).
  Serveur statique : `python3 -m http.server <port>` sur un port libre entre 8870 et 8899
  (`lsof -ti :<port>` d'abord), arrêté à la fin. Jamais 5173 ni 8080.
- Pas de capture d'écran pour juger l'apparence : Romain juge à l'œil. Lister ce qu'il doit regarder.
