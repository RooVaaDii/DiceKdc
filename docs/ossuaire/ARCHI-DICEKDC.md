# Carte d'architecture, DiceKdc-ossuaire (v93, commit d94ada7)

Les chemins sont relatifs à `/Users/vadillo_r/Documents/Perso/Dev/DiceKdc-ossuaire`. Lecture seule : rien n'a été modifié ni lancé, hors `npm test` et `gen-precache --check`, qui ne font que lire. Résultat : 170 tests OK, précache conforme (134 entrées, 3,1 Mo sur 4,5 Mo de budget).

## 1. Shell, navigation, rendu

**index.html** (64 lignes) contient `#shell` > `main#app`, `#pane` (hidden) et `nav#tabs` (5 `.tab[data-tab]` : jouer, table, classement, regles, moi). Hors de `#shell` : `#sheet` (hidden), `#toast`, puis `<script type="module" src="js/app.js">`. Les feuilles CSS sont listées en dur aux lignes 18-27 (`app.css`, `game.css`, `setup.css`, `panes.css`, `camp-*.css`, `profile.css`). Il n'y a ni bundler ni framework.

**Rendu (js/app.js, 588 lignes).**
- Une vue est un module qui exporte `render(game, core) -> string HTML`, `after?(game, core)`, `before?`, `actions {}`.
- `screenOf(g)` (l.51) déduit l'écran de la partie : `!g → 'setup'`, `phase 'over'|'draft'|'camp'`, sinon `'game'`. `viewOf` (l.52) fait la table écran vers module.
- `render()` (l.74-90) pose `body.dataset.screen`, appelle `setApp(view.render(g, core), screen)`, puis `view.after`.
- `setApp` (l.58) fait un `innerHTML` + classe `.screen-in` si l'écran change. Sinon c'est un `morphHtml($app, html)` (js/ui/morph.js) qui patche le DOM sur place, avec réinjection du scroll des `.screen, [data-scroll]`.
- morph.js apparie les enfants par balise + id + `data-key`. Mettre un `data-key` stable sur les dés et les listes. `data-morph-keep` fige le contenu d'un nœud (cadres dessinés après coup).
- `render` est l'unique entonnoir : `onLive`, `onProfiles` et les actions passent tous par `core.render()` (core.js:370).

**Évènements.**
- Un seul `document.addEventListener('click')` (app.js:~255) fait `e.target.closest('[data-act]')` puis `ACTIONS[a]?.(el, core)`.
- `ACTIONS` est fusionné par `mergeActions()` (l.42-45) depuis la liste de vues `[gameView, setupView, draftView, campView, overView, tableView, rankingView, rulesView, profileView, meView, modals]` et leurs `.actions`. Les noms d'action sont globaux et préfixés (`game-`, `setup-`, `camp-`…), donc prendre un préfixe propre (`oss-`).
- Les arguments passent par `el.dataset` (`data-v`, `data-c`…). Les formulaires utilisent `data-form`. `data-act="close"` ferme la feuille ou le panneau.
- `LOCAL_ONLY` (l.~242) ne concerne que la table partagée, donc pas notre mode.

**Écran Jouer (js/ui/setup.js).**
- `home()` (l.~160) liste les bannières. Les modes sont définis par `ART` (images `img/modes/*.webp`, l.128-132), `MODES {title, short, tag, meta, details}` (l.133-156) et `MODE_IDS = ['classic','powers','adventure']` (l.157). Chaque bannière est un `button.mode-banner[data-act="setup-opt"][data-key="mode"][data-v=<id>]`.
- L'action `setup-opt` (l.~335) met `picked = true` puis `save()` du mode dans le setup. `render()` affiche alors la page du mode (`.setup-mode`, détails, joueurs, bouton `setup-start`).
- La Campagne y est intégrée à la main : `START.pageTab`, `START.setupHtml`, `START.openPage`, et `core.startGame()` branche `setup.mode === 'adventure'` (core.js:417-430).
- Le setup passe par `core.normaliseSetup` (core.js:74-93), qui rejette les modes inconnus (`G.MODES.includes(s.mode) || s.mode === 'adventure'`).

**État de jeu et routage.**
- `core.js` (779 lignes) garde `game` (`null` = écran Jouer), `history` (undo), `setup`.
- `act(fn, ...args)` (l.374) fait fn(game) puis `CAMP.advance`, `history.push`, `live.send`, `commit()` (sauvegarde `S.saveGame`, et `CSTORE.save`, `CLOUD.queue` si campagne), `render`, `announce`.
- Pas de routeur d'URL. Le seul état d'écran hors partie est `picked` dans setup.js.
- Les panneaux (`#pane`, `core.openPane(name)`) sont les onglets Table, Classement, Règles, Moi, Profil. Les feuilles (`core.openModal(html, cls)`, `core.closeModal`) servent aux dialogues.

**shell.js (96 lignes).**
- `initShell({onTab})` écoute `#tabs`. `syncJouer` ajoute `data-act="menu-open"` à l'onglet Jouer si une partie est en cours (`getGame()`). Avec notre mode indépendant (`getGame() === null`), l'onglet Jouer ne fera rien : le mode doit porter son propre bouton menu et sortie.
- Le glissé vers le bas de `#sheet` est géré ici.
- `css/app.css:202` et `camp-kit.css:341` masquent `#tabs` pour `body[data-screen="game"]` et `"camp"`.

## 2. Système de dés

**js/ui/die.js (77 lignes), dé HTML/CSS.**
- `dieHtml(value, {color, mark, size, cls, attrs, tag:'span'|'button', key})`.
- `color` : indice 0-5 (`DIE_COLORS`, classes `.c-N`) ou matière `'obsidian'|'marble'|'amber'` (`.m-*`).
- `mark` : id d'icône de pouvoir (`power-icons.js`, filigrane) ou `true` (anneau).
- `key` devient `data-key` pour morph. `setFace`, `showFace` et `PIPS` complètent le module.
- Le CSS `.die` est dans css/app.css.

**js/ui/dice3d.js (888 lignes) + js/vendor/dice3d-lib.js (three + cannon-es, 4235 lignes minifiées).**
- API documentée l.1-20 : `preload() -> Promise<bool>`, `ready()`, `usable()`.
- `throwDice(key, zoneEl, dice:[{c, v, style, mark}], size) -> Promise<bool>` : lancer physique, résolu à l'arrêt, `false` si remplacé ou raté. `v` est la valeur à faire sortir.
- `placeDice(key, zoneEl, dice, size)` pose sans animation (mouvement réduit, repli).
- `placed(key) -> Map c -> {x, y, rot}` (fractions de la zone, degrés). `flying(key)`, `shows(key, c, v)`, `landsAt()`, `timeLeft()`, `rolling()`.
- `sync(key, zoneEl, dice)` : un dé repris retombe, un dé dont la face a changé (pouvoir) saute et se retourne. `prune(key, keepSet)`, `clear()`, `onCleared(fn)`.

**Le résultat est décidé avant l'animation.**
- Le moteur tire les valeurs, par exemple `G.rollDice` (game.js:705) via `throwDice(s)` qui met `turn.roll=[{c,v}]` dans l'état.
- La 3D simule la physique d'avance (`simulate()`, pas de 1/120 s), repère la face du dessus de chaque cube, puis tourne seulement l'habillage (`skinFor(d.v, sim.up[i])`) pour que cette face porte `v`.
- Les valeurs imposées sont donc natives : on passe les `v` de notre moteur. Un lancer penché ou hors tapis est refait en interne (24 essais).

**Contraintes à respecter pour réutiliser dice3d.js hors de l'écran de jeu.**
1. Il faut un élément `[data-dice-zone]` dans le DOM. `refit()` (l.~379) fait `document.querySelector('[data-dice-zone]')` en dur, donc une seule zone à la fois.
2. Le calque `#dice-layer` (créé dans `<body>`, `position:fixed; z-index:1`) est masqué par `css/app.css:604` (`body:not([data-screen="game"]) #dice-layer{display:none}`). Même chose pour `#die-ghosts` (l.616). Un nouvel `data-screen` doit rouvrir ces règles : une règle `body[data-screen="ossuaire"] #dice-layer{display:block}` dans un CSS chargé après app.css suffit (spécificité égale, ordre gagnant).
3. `onCleared(fn)` n'a qu'un abonné, et ui/game.js l'occupe à l'import. Son callback fait `coreRef?.render()`, qui re-rend l'écran courant, donc ça marche pour nous aussi (à vérifier). Ne pas réassigner sans chaîner.
4. Matières 3D : seulement `bone`, `obsidian`, `marble`, `amber` (table `LOOK`, dice3d.js:~100). Les teintes 0-5 n'existent qu'en dé HTML. Une nouvelle matière touche dice3d.js (`LOOK`), die.js (`MATERIALS`) et app.css (`.m-*`). Les icônes de pouvoir en filigrane viennent de `power-icons.js` (`POWER_ICONS`, `powerIcon`). Un nouvel emblème exige d'y ajouter un tracé (fichier partagé).
5. Mouvement réduit : pas de réglage de l'app. Chaque module teste `matchMedia('(prefers-reduced-motion: reduce)')` (ui/game.js:29 `reduced()`, camp/motion.js:12). Si réduit, on appelle `placeDice` au lieu de `throwDice`.
6. Si WebGL manque (`V3.usable()` faux), les dés 2D de l'app roulent par CSS (`.is-rolling`, `showFace`).

**Séquence de référence (ui/game.js, l.80-129, 330-500).**
- La zone est `<div class="cluster dice-zone virtual gl is-placed is-3d" data-dice-zone data-throw style="--cols:N">`.
- Les dés sont des `dieHtml(v, {tag:'button', key:'d'+c, cls: V3.shows(...)?'in3d':'', attrs:'data-act=… data-c=… style="--x:..;--y:..;--rot:.."'})`. La position vient de `V3.placed(key)` : le dé HTML est posé, invisible, sur son cube, donc toucher le cube revient à toucher le dé.
- `showRoll()` / `throw3d(zone)` (l.~362-430) construit `dice[]` depuis les `.die[data-c][data-v]` du DOM, appelle `V3.throwDice`, puis `.then(() => core.render())` pour poser les dés HTML. `rescue3d` / `place3d` gèrent les replis.
- Sélection et garde : un dé touché passe dans `turn.selection`. Les dés gardés vont dans `.kept-row`, avec une animation FLIP (`before()` / `playFlip`).

**Couplage fort.** La Campagne n'a pas de dés propres : le combat réutilise l'écran de jeu entier (ui/game.js, `g.campaign` dans le rendu). Seul `dieHtml` est repris ailleurs, pour des dés décoratifs ou des choix de face (camp/fight.js:292, route.js:204/348, rewards.js:189). Pour notre mode il faut donc écrire son propre écran de dés, calqué sur `appDice` et `throw3d`, en réutilisant `dice3d.js` tel quel.

## 3. DA (à v93, réelle)

**MINIMAL.md ne décrit pas l'état réel.** Il parle d'un fond prune sombre, de mises en page minimalistes et de l'absence de sprites ou d'images. À v93 la DA en place est « taverne médiévale crème et rouille ». Le commentaire de `css/app.css:1-35` et ses jetons le prouvent, et le commit message est « v93-min ».

**Jetons (css/app.css:38-100, `:root`).**
- Couleurs : `--bg #f6ecdc`, `--surface #fcf6ec`, `--surface-2 #efe1c9`, `--ink #3b1a12`, `--muted #74513f`, `--line`/`--line-2`, `--accent #a8341f` (rouille), `--accent-deep #7e2313`, `--on-accent`, `--good #2e6a37`, `--bad #a3261a`, `--ivory #f4e5cb`, `--pip`, `--gold #b07d22`, `--gold-line`, `--sel #f3cf72`, `--die-0..5`.
- Ornements en data-URI : `--seg-*` (coins de segmentés) et `--lys-rust` / `--lys-ink` (fleur de lys).
- Typo : `--font` Alegreya (texte), `--font-display` Taverne Fraktur (titres, scores), `--font-label` Alegreya SC (petites capitales, boutons et onglets). Échelle 13/15/17/22/32/48. Fichiers dans `fonts/` : `alegreya-var.woff2`, `alegreya-sc-500.woff2`, `taverne-fraktur-700.woff2`.
- Formes et mouvement : `--radius 14px`, pilules 999px, dés 18 % de `--die`. `--fast 120ms`, `--ui 200ms`, `--roll 1000ms`, `--ease cubic-bezier(.16,1,.3,1)`, `--ease-exit`. Zones sûres : `--safe-t/r/b/l`, `--app-h`, `--tabs-h 56px`.

**Composants partagés (en-tête de app.css).**
- Boutons : `.btn` + `-primary | -secondary | -ghost | -danger`, `.btn-lg`, `.btn-block`, `.icon-btn`.
- Pilules et chips : `.pill`, `.chip`, `.swatch`. Segmentés : `.seg`. Saisie : `.input`. Listes : `.list > .row`. Cartes : `.card`.
- Feuille : `#sheet > .sheet-back + .sheet` (`.sheet-title .sheet-text .sheet-actions`). Toasts : `core.toast(text, {tone, sub, ms, now})`, géré par `ui/feedback.js`.
- Écran : `.screen`, `.action-bar` (collée en bas). Utilitaires : `.t-NN .muted .num .stack .cluster .hint`.

**Icônes et illustrations.**
- `ui/icons.js` : `icon(name, cls)`, tracés 24×24, 2,1 de trait, ajout d'un tracé dans `PATHS` (l.9-). Noms : menu, close, undo, back, dice, table, crown, book, trophy, star, plus, user, bot, check, chevron…
- `ui/art.js` : fleur de lys (`lys`), fanion (`pennant`), cadres dessinés (`frameHtml(kind)` + `drawFrames(root)` en `after`).
- Les héros sont des SVG héraldiques dans `ui/arms.js`. Les ennemis, classes, lieux et reliques de la Campagne : `ui/camp-art.js` (`enemyArt`, `classArt`, `placeIcon`, `relicIcon`, `heartIcon`, `shieldIcon`) et `camp-orn.js` (`mapHtml`, `actLandscape`).
- Images : `img/modes/*.webp` (bannières), `img/camp/*.webp` (ennemis et cartes), `img/heads/*.webp`, `img/bank/*.webp`. Les illustrations sont produites par `tools/art/*.py`. Ajouter une image impose de la précacher.

## 4. Mode Campagne (à contraster)

**Règles en 10 lignes (à éviter).**
1. 1 à 4 héros coopératifs, sans bot, qui jouent au Farkle normal (6 dés, mode `powers` forcé, objectif 1e9) contre un ennemi à PV.
2. Chaque point encaissé blesse l'ennemi. On peut en convertir une part en boucliers (300 points, 200 pour le Chevalier) ou en relever un allié (500).
3. L'ennemi annonce son intention (hit, drain, charge, armure, garde, soin, break) et la porte à la fin de la manche. Les cibles sont connues d'avance.
4. « Rien ne marque » coûte un cœur (contre-attaque). Les cris « Trou de bite » et « Fion » ont un effet (+250 de dégâts, bouclier).
5. 5 classes (cœurs, emplacements de dés pipés), talents proposés deux par deux à chaque niveau (XP, niveaux 1 à 7).
6. Dés pipés : les 21 pouvoirs de `powers.js` (matières obsidienne, marbre, ambre).
7. Actes avec carte de route (combat, taverne, rencontre, trésor, boss), or, potions, reliques.
8. 3 cicatrices tuent un héros, et un héritier lui succède.
9. 5 sceaux brisés sur les boss (méta-progression) : classes, reliques, mode héroïque, acte secret.
10. Sauvegarde automatique, reprise sur n'importe quel appareil, exploits `c-*` envoyés au profil.

**Structure.**
- `js/campaign/data.js` (539 lignes, pur) : `CLASSES`, `TALENTS`, `LEVELS`, `ENEMIES` (l.125), `ACTS` (362), `PLACES`, `RELICS` (430), `PRICES`, `EVENTS` (464), `SEALS` (530), `SEAL_OF_BOSS`.
- `js/campaign/engine.js` (1181 lignes, pur, sans DOM) : tout est `(state, …) -> nouvel état` (clone JSON), donc l'Annuler reste juste. Le jeu est un état de `game.js` avec un champ `campaign` et `phase:'camp'` hors combat. `advance(state, prev)` (l.625), appelé par `core.act`, applique les dégâts, contre-attaques et fins de manche. `newCampaign` (l.85) construit l'état.
- Sauvegarde : `campaign/store.js` (localStorage `dk-campaigns`, 8 campagnes max, et `dk-legacy` pour les sceaux), `campaign/cloud.js` (envoi différé vers `/api/campaigns`).
- UI : `ui/campaign.js` (69 lignes) est la façade : `render` selon `c.screen`, `after`, `actions`, `SEATED`. Il agrège `ui/camp/start.js`, `route.js`, `fight.js`, `fight-fx.js`, `rewards.js`, `kit.js`, `motion.js`. CSS : `camp-kit.css`, `camp-start.css`, `camp-route.css`, `camp-fight.css`, `camp-rewards.css`. Les classes utilisent des préfixes (`cs-`, `ck-`…).
- Tests : `tests/campaign.test.js` (helpers `party()` et `bankTurn()` avec dés forcés via `g.turn.roll = faces.map(...)`). Simulateur : `scripts/simulate-campaign.mjs [runs] [joueurs]`, des bots jouent toute la campagne et le script sort des stats d'équilibrage.

**Branchements (points d'entrée de la Campagne).**
- `js/app.js` : import `campView` (l.15), `screenOf` (`phase==='camp'`), `viewOf`, `mergeActions`, `LOCAL_ONLY` (`...campView.SEATED`), `campAnnounce` (stub).
- `js/core.js` : import `CAMP` (engine), `CSTORE`, `CLOUD` ; `normaliseSetup` (mode `adventure`), `minPlayers`, `turnSeat`, `startGame` (l.417-430), `commit` (l.348-355), `act` (appelle `CAMP.advance`), `resumeCampaign`, `campSeals`, `campaignFeats` (l.256), `syncCampaigns`, `initCampaignSync`.
- `js/ui/setup.js` : `START.*` partout (bannière, page, onglets Reprendre/Nouvelle).
- `js/ui/game.js` : branches `g.campaign` (`fightTop`, `strikeLabel`, `afterFight`).
- `js/unlocks.js:37-42,67-72` : exploits `c-fight|boss|act|won|heroic` + sceaux `s-*`. Ces ids sont validés côté serveur (`scripts/worker.js` embarque `unlocks.js` via `build.mjs`). Ne pas y ajouter d'exploit sans toucher au worker. Pour un mode indépendant, garder la progression en local (clé `localStorage` propre).
- Profil et Moi : `ui/profile.js`, `ui/me.js` lisent les sceaux ; `index.html` charge le CSS. `js/profiles.js` expose `queueFeat`.

## 5. js/rules.js (126 lignes)

Le module est pur, sans DOM. API : `ofAKindPoints(value, count)` (base 100×v, 1000 pour les 1, ×2 par dé en plus), `scoreDice(values) -> {points, valid, combos[{label,points,dice}], dead[]}`, `hasScoringDie(values)`, `SCORE_TABLE`. Le barème est codé en dur : constantes `STRAIGHTS` (1500/750/500), 1=100, 5=50, 3 dés identiques et plus. `best()` (l.31) maximise le nombre de dés utilisés puis les points, avec mémo.

**Réutilisable tel quel** pour détecter ce qui marque (`valid`, `dead`, `hasScoringDie`) et pour libeller les combinaisons. **Barème différent** : il n'y a aucun paramètre, il faut soit écrire un module frère (par exemple `js/ossuaire/score.js` qui appelle `scoreDice` et remappe les `combos`), soit y recompter. Ne pas modifier rules.js, car il est testé (`tests/rules.test.js`) et le worker en dépend indirectement.

## 6. Build, tests, PWA

**package.json.** Scripts : `test` (`node --test tests/*.test.js`), `simulate`, `start` (`python3 -m http.server 8080`), `build`, `deploy`, `deploy:embed`. Seule dépendance : `esbuild` en devDependencies, **`node_modules` absent du worktree** (`ls` vide). Le build y tourne donc sans minification.

**scripts/build.mjs.**
- `FILES = ['index.html','manifest.webmanifest','sw.js','css','js','icons','fonts','img']` copiés en bloc dans `dist/` (`cpSync` récursif). Tout nouveau fichier sous `css/` ou `js/` est donc inclus automatiquement, sans autre action. Un nouveau dossier racine ne le serait pas.
- Puis minification esbuild fichier par fichier (sauf `dice3d-lib`, sans bundle). Génère `dist/_headers`. Copie `scripts/worker.js`, `js/elo.js`, `js/stats.js`, `js/unlocks.js` vers `worker/`.

**Service worker (sw.js).**
- `const CACHE = 'des-de-taverne-v93-min'` (l.2) : à incrémenter à chaque version déployée.
- Le bloc `ASSETS` entre `// precache:start` et `// precache:end` est **généré**. Après avoir ajouté un fichier : `node tools/assets/gen-precache.cjs` (réécrit la liste) et `--check` (échoue si la liste diffère du disque, si le code cite un `img/`, `fonts/` ou `icons/` absent, ou si le précache dépasse 4,5 Mo). Il couvre `css/**.css`, `js/**.(m)js` hors `*.test.*`, `icons`, `fonts/*.woff2` et `img/*.{webp,svg,png}`.
- En local (`localhost` ou `127.0.0.1`), le SW est en réseau d'abord (DEV), donc les modifications se voient sans changer le CACHE.

**Tests node:test.**
- Fichiers `tests/*.test.js`, `import { test } from 'node:test'`, `assert/strict`, imports relatifs `../js/…`, modules purs sans DOM. Aucune dépendance. 170 tests en 0,7 s. Pour tester le moteur du nouveau mode : `tests/ossuaire.test.js` avec un `rng` injectable (`const rng = () => 0.3`), des états purs, des dés forcés.
- Convention du moteur : toute fonction prend `rng = Math.random` en dernier paramètre, ce qui rend les simulations (script `scripts/simulate-*.mjs`) et les tests déterministes.

**tools/check/** (Chromium headless via playwright-core ; `NODE_PATH=…/node_modules`, `PW_CHROME=…/chrome-headless-shell` ; ports par défaut dans l'en-tête de chaque script).
- `refs.cjs` (réseau seulement : références cassées, statique puis à l'exécution) : le plus utile ici, sûr en headless.
- `ui.cjs` : mise en page à 5 formats, sans débordement ni cibles de moins de 44 px, **limité aux écrans de l'app existante** (liste fixe d'écrans). Il faudrait l'étendre.
- `camp.cjs` : écrans de la Campagne préparés via `window.__dk.act` (`?test=1`), 2 tailles, zones sûres simulées. Modèle pour un `ossuaire.cjs`.
- `flows.cjs` : parcours F1-F28 de bout en bout, dépend de l'API.
- `api.cjs` : serveur wrangler local uniquement (écrit des profils de test) ; sans objet pour nous.
- À éviter dans cette session : tout ce qui nécessite une fenêtre. Les trois premiers sont headless (aucune fenêtre ne s'ouvre).
- Serveur local : `npm start` ouvre `python3 -m http.server 8080`. Vérifier `lsof -ti :<port>` d'abord, car Romain lance `npm run dev` lui-même ; prendre un autre port, puis libérer. `?test=1` active `testMode`, `window.__dk` (état, `act`, `core`, `fast`), et désactive l'intro.

## 7. Conventions de code

- Modules ES natifs, `import`/`export` nommés, chemins relatifs avec `.js`. Pas de TypeScript ; JSDoc ponctuel.
- Commentaires et textes en français (Romain), avec un en-tête de fichier qui décrit le contrat (voir `shell.js`, `die.js`). Identifiants en français pour le métier (`tirage`, `cartouche`) et en anglais pour le technique.
- 2 espaces, apostrophes simples, points-virgules. Fichiers plutôt de 100 à 800 lignes (engine.js 1181 est le plus gros) ; la Campagne a été découpée en lots (A à D).
- Pattern vue : `render(g, core)` retourne une chaîne HTML (template literals). `core.esc(...)` pour tout texte utilisateur, `core.ico(name)` pour les icônes, `core.fmt(n)` pour les nombres (espace insécable fr). `data-act` + `data-*` pour les gestes, `data-key` sur les listes et dés. `after(g, core)` pour les effets post-rendu (cadres, animations Web Animations `el.animate`).
- Mouvement : transform et opacité, durées 120-250 ms pour l'UI, `reduced()` testé avant toute animation JS. Cibles tactiles de 44 px minimum (contrôlé par `ui.cjs`).
- Moteur pur : état cloné (`JSON.parse(JSON.stringify(...))`) et rendu comme nouvel état, journal (`log`, `chronicle`) en tableau.
- Pièges notés dans les commentaires :
  - Ne jamais figer une hauteur sur `innerHeight` en PWA installée (bande vide iOS) : utiliser `--app-h` et `100lvh`.
  - Un chemin inconnu renvoie `index.html` en 200 (ne pas se fier au 404 pour trouver un fichier manquant, utiliser `refs.cjs`).
  - Les dés 3D de l'app ne doivent jamais s'afficher en 2D tant que la 3D marche (règle `html:not([data-dice3d="off"]) .dice-zone.virtual .die`).
  - `dice3d.onCleared` unique ; une seule zone `[data-dice-zone]`.
  - Préfixer les clés `localStorage` (`des-de-taverne.<nom>.v1`).

## 8. Fichiers partagés à toucher, et comment rester additif

**Nouveaux fichiers (zéro conflit).**
- `js/ossuaire/data.js`, `engine.js`, `store.js` (moteur pur, clé `des-de-taverne.ossuaire.v1`).
- `js/ui/ossuaire/*.js` (vues) et une façade `js/ui/ossuaire.js` qui exporte `render`, `after`, `actions`, `active()`.
- `css/ossuaire-*.css`.
- `img/modes/ossuaire.webp` (bannière).
- `tests/ossuaire.test.js`, `scripts/simulate-ossuaire.mjs`, `tools/check/ossuaire.cjs`.

**Fichiers partagés, modifications minimales (sauf mention).**
1. `index.html` : une ou deux lignes `<link rel="stylesheet" href="css/ossuaire-….css">` après `css/profile.css` (l.27). C'est aussi la place qui permet de surcharger `#dice-layer` et `#tabs` sans toucher `app.css`.
2. `js/app.js` : 4 points d'accroche, tous de une à quelques lignes :
   - `import * as ossView from './ui/ossuaire.js'` (près de l.15) ;
   - ajouter `ossView` à la liste de `mergeActions` (l.44) ;
   - dans `render()` (l.74), avant `screenOf`, si `ossView.active()` alors `view = ossView`, `screen = 'ossuaire'` (au lieu de `screenOf` et `viewOf`, ou en ajoutant une branche à ces deux fonctions l.51-52) ;
   - `keepAwake(!!g && …)` (l.87) : ajouter `|| ossView.active()` si l'écran doit rester allumé.
   Pour minimiser, une seule fonction « écrans supplémentaires » dans app.js vaut mieux que des modifications éparses.
3. `js/ui/setup.js` : ajouter `ossuaire` aux objets `ART`, `MODES`, `MODE_IDS` (l.128-157), et dans l'action `setup-opt` (l.~335) une branche `if (el.dataset.v === 'ossuaire') return OSS.open(core)` (au lieu de passer par le setup à joueurs, car notre mode est solo et sans table). Bannière et mode seront ainsi dans la liste Jouer.
4. `js/core.js` : normalement **rien** si le mode garde son état hors de `game` (donc pas de `commit`, pas d'Annuler global, pas de table). Seul point à vérifier : `core.getGame() === null` pendant le mode fait que `onProfiles` et `onLive` re-rendent via `render()` (ok), et que `meView.ensureMe` (app.js:81) se déclenche au retour à `setup` seulement.
5. `sw.js` : incrémenter `CACHE` et régénérer `ASSETS` avec `node tools/assets/gen-precache.cjs` (fichier généré, le moins sujet à conflit s'il est fait en dernier).
6. `css/app.css` : **ne pas toucher** si les surcharges sont dans `css/ossuaire-*.css`. Les règles de zone de dés (`.dice-zone`, `.die`, `.m-*`) sont réutilisables telles quelles ; les tailles `--die` et `--cols` sont à poser sur notre propre conteneur (les règles `.game .dice-zone` de game.css ne s'appliquent pas hors de `.game`).
7. `js/ui/campaign.js` : **ne pas toucher**.

**Pourquoi un état indépendant plutôt qu'une phase de `game`.** Mettre le mode dans `core.game` (comme la Campagne, `phase:'camp'`) l'accrocherait à `G.newGame` (2 à 10 joueurs), à `act`, `commit` (`S.saveGame`, `live.send`, historique), `turnSeat`, `LOCAL_ONLY`, `restore`, au bot et aux profils : beaucoup de fichiers partagés, et exactement ceux que l'autre session modifie. Un état propre (`js/ossuaire/store.js`) avec son `render()` appelé via `core.render()` évite tout cela. Contrepartie : pas d'Annuler global ni de table en direct (inutiles pour un solo) ; prévoir la reprise de sauvegarde et les fixtures de compatibilité dans notre propre store.

**À vérifier avant d'écrire du code.**
- Que `V3.throwDice` fonctionne bien quand `document.body.dataset.screen !== 'game'` (la surcharge CSS du calque suffit en théorie ; non testé ici car interdit).
- Que le toast (`core.toast`) s'ancre sur `[data-toast-anchor]` ; sinon il se place par défaut en haut.
- Que le pavé du menu (≡) de notre écran ouvre une feuille via `core.openModal`, puisque l'onglet Jouer ne le fera pas (`getGame()` nul).
- L'autre session modifie `js/app.js`, `js/core.js`, `index.html`, `sw.js`, `css/app.css` et `js/ui/campaign.js` : les seuls recouvrements de notre plan sont `index.html`, `app.js`, `setup.js` (peut-être) et `sw.js` (régénération finale).