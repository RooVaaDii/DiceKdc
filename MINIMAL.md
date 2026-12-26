# DiceKdc: minimal branch (coordinator's spec, shared by all agents)

Repo `/Users/vadillo_r/Documents/Perso/Dev/DiceKdc`, branch **`minimal`** (cut from preprod ca55fd3, tagged `da-medievale`). Never touch `main`/`preprod`, never deploy, never push (the coordinator pushes the branch).

## Romain's request (verbatim, French)
« Oublie toute la DA médiévale, pars sur un truc beaucoup plus minimaliste […] Je veux mettre de côté l'aspect DA pour me concentrer sur le côté gameplay. Oublie les sprites, fais tout le plus simple possible. Je veux surtout que l'expérience et l'UX soient fluides. Et qu'on puisse itérer sur les fonctionnalités plus vite. »

## Goals, in priority order
1. **Every gameplay feature still works.** Same engine, untouched:
   - `js/game.js`, `powers.js`, `bot.js`, `core.js`, `live.js`, `profiles.js`, `elo.js`, `rules.js`, `store.js`, `scripts/worker.js`;
   - all modes: classic, powers, real dice, app dice;
   - bots, live tables, shared profiles with trophies, history, undo, revanche, migration of old saves, offline PWA.
2. **Fluid UX.**
   - Every tap answers within one frame.
   - Motion is short: 120–250 ms for UI, about 600 ms for a roll.
   - No flash, no layout jump, no blocking overlay.
   - The bot's turn is visible and paced.
   - One-handed play on a phone: actions in the thumb zone.
3. **Fast iteration.** Little code, no sprites, no image assets, one design-token file, plain DOM and CSS. A new feature should mean editing one view and one CSS block.

## What goes away on this branch
- All sprites and images: `img/v2`, `img/ref`.
- `js/sprites.js`, `js/art.js` (SVG defs and glyphs), `js/ui/panel.js` (bays).
- The old 3D dice (replaced in v73 by `js/vendor/dice3d-lib.js`): `js/vendor/dice3d.bundle.js`, `js/dice-view.js`, `js/dice2d.js`.
- The medieval effects: `js/fx.js`, `js/anim.js`, `js/notify.js`, plus `css/anim.css`, `notify.css`, `dice.css`.
- The three layouts: `css/game-wide.css`, `game-portrait.css`, `game-low.css`, plus `base.css` and `screens.css`.
- The fonts EB Garamond and Grenze Gotisch.
- The SVG `<defs>` in `index.html`.
- Checks tied to the old look: `scale-report`, `game-fit`, `home-fit`, `notes-fit`, `layout`, `dice.cjs`.
- Keep `js/power-events.js` (texts of power notes) and `js/dice-styles.js` (marksFor/stylesFor data); reinterpret `stylesFor` as colours if useful.

## Design system
- **Palette** (dealt by taste-skill for a game; the plum-black ground stays tinted, never neutral grey):
  - `--bg` #0d060b
  - `--surface` #1b0e17
  - `--surface-2`: slightly lighter, for raised rows
  - `--ink` #ffffff
  - `--muted`: ink at about 62 %
  - `--line`: ink at about 10 %
  - `--accent` #ff488b, only for the ONE primary action on screen and for points at stake
  - `--good` (banked, valid): a calm green
  - `--bad` (farkle, invalid): a desaturated red
  - **Player and die colours** (`COLOR_NAMES` in powers.js: noir, gris, …): flat swatches, used for power dice and player identity.
- **Type**: the system stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif`) for running text. Numbers use `font-variant-numeric: tabular-nums lining-nums`.
  - Light medieval touch (second session, Romain's request): two self-hosted woff2 files in `fonts/` (SIL OFL), nothing else.
    - `--font-display` Grenze Gotisch 600: screen, sheet and section titles, scores, points at stake, the goal.
    - `--font-label` Alegreya SC 500: button labels, tab labels, small field labels (small caps, sentence case in the source).
  - Scale: 13 / 15 / 17 / 22 / 32 / 48 (titles 26 px in the display face).
  - Sentence case in the markup. No all-caps strings.
- **Medieval accents, kept rare**: `--gold` #c9a45c and `--gold-line` (gold at 28 %) for a thin inner rule on the dice tray, the current player's case, the starter's banner, small lozenges before section titles and list items. Icons stay 1.75-stroke but use tavern motifs: tankard (Table), crown (Classement), scroll (Règles), banner (first player).
- **Radius**: round. 12 px for cards and sheets, 999 px for pills and buttons, 18 % of the die size for dice.
- **Dice are the memorable element**: large ivory dice (#f4efe6) with near-black pips, flat with one soft shadow, sized from the tray. A power die is tinted in its die colour, with pips in contrast, and a small dot mark in a corner. Everything else stays quiet.
- **No** gradients as decoration, glows, glass, textures, emojis as icons, middle-dot meta strings, or "→" in buttons. Icons, where needed, are a handful of inline 1.75-stroke SVG paths in one small module.
- **Motion**: transform and opacity only.
  - Tap feedback: scale 0.97 on press.
  - Kept dice move with FLIP (180 ms).
  - Roll: the dice tumble with a rotation plus jitter, faces cycle, then settle (≈600 ms).
  - Toasts slide 8 px and fade.
  - `prefers-reduced-motion` gives instant states.
- **Feedback**: one small toast line at the top of the dice area. Examples: "Brelan de 5 · +500" (use a colon, not a dot), "Rien ne marque", "Le Dragon : mise doublée +500", "Gaspard encaisse 450".
  - Toasts never cover the dice or the buttons, and never block input.
  - They queue, with about 1.4 s each.

## Screens
- **Shell, outside a game**: a bottom tab bar with Jouer, Table, Classement, Règles (native mobile pattern, safe-area aware), content above it. On wide screens the same content sits in a centred column (max about 560 px). The tab bar becomes a left rail or stays at the bottom: keep it simple.
- **Game, portrait**:
  ```
  [≡]  Romain 1 250   Gaspard 900        → 4 000
  ┌──────────────────────────────────────────┐
  │  toast line                              │
  │                                          │
  │        6 big dice, tap to keep           │  ~55–60 % of the height
  │                                          │
  │  kept: ▢▢▢               this turn +350  │
  └──────────────────────────────────────────┘
  [● Tricheur] [● Héraut] [● Ménestrel]          (powers mode only, tap = details)
  [  Encaisser +350  ]  [   Relancer 3 dés   ]   (thumb zone, ≥ 52 px, primary = accent)
  ```
  - The scoreboard is one compact row, with the current player highlighted; 3+ players scroll or condense.
  - No tab bar in a game: the ≡ button opens a sheet (resume, rules, scores, undo, quit…).
  - Hint text only when it adds something ("Choisissez au moins un dé qui marque").
  - **Hold-to-roll stays, simplified**: holding Relancer/Lancer makes the dice in hand shake (with vibration where available), and releasing rolls them. No 3D hand and no direction.
  - **Bot turn**: the same tray, its dice roll visibly, actions are disabled, and the line reads "Gaspard réfléchit…". It waits until the dice have settled.
  - **Real-dice mode**: the keypad of faces in the tray, same structure.
- **Game, landscape and wide**: the same components. The tray on the left, the scoreboard plus actions on the right. One media query, not three layouts.
- **Sheets** (power detail, menu, barème, rescue choices): a bottom sheet on phones, a centred dialog on wide. Swipe or tap the backdrop to close; Escape closes.
- **Setup** (Jouer tab, no game): a plain list.
  - Players: name inputs, add player, add bot.
  - The table invite.
  - Mode (Classique / Pouvoirs), dice (App / Vrais dés), objective, number of dice. Use segmented controls.
  - One accent "Jouer" button, sticky at the bottom.
- **Draft**: a simple list of power cards (name, rarity as text, full description, die colour swatch). Tap to keep or lock; "Relancer" and "Valider" in a sticky bar.
- **End screen**: winner, scores, trophy deltas, Revanche / Nouvelle partie.
- **Panes**: Table (live table code / join), Classement (profiles with trophies, history), Règles (rules plus the 21 powers by rarity).

## Engineering rules
- **No full re-render flash**: `setApp` morphs the DOM (move `panel.morph`/`morphHtml` from G's work into `js/ui/morph.js` and use it for every screen).
- **Keep contracts**: keep the `data-act` names and `window.__dk` (`?test=1`), so that `tools/check/flows.cjs` keeps working. Adapt flows.cjs selectors where the DOM changed; never weaken what a scenario asserts. S10 becomes "hold to roll: hold → dice in hand shake → release → roll = state; Escape cancels".
- **The iOS PWA bottom-gap fix in `css/base.css` and `js/app.js` must survive into the new CSS**: `html, body { height: 100%; height: 100dvh }`, and `@media (display-mode: standalone), (display-mode: fullscreen) { html, body { height: 100vh; height: 100lvh } }`, plus the same for the full-height variable. Never pin a height from innerHeight in installed mode. Apply each safe-area inset exactly once.
- **Service worker**: CACHE is `des-de-taverne-v83-min` (bump on every release), regenerate the precache (`tools/assets/gen-precache.cjs` may need its sprite checks loosened since sprites are gone), `--check` green. HTML is never cached under asset names.
- `localStorage` keys are unchanged.
- **Romain's global rules for sub-agents**: headless only, never `open`, never a visible window. Serve with `python3 -m http.server <port> --bind 127.0.0.1` (record the PID, kill it, confirm the port is free). No `npm run build`, no wrangler, no git commit: the coordinator builds, deploys and commits. playwright-core via `NODE_PATH=<dossier node_modules contenant playwright-core>`, Chromium `<chrome-headless-shell>`.
- **Checks**:
  - `node --test tests/*.test.js` stays green (engine tests). Delete tests only for deleted modules.
  - `tools/check/ui.cjs` (written in the second session; add new states to it) at 393×852, 375×667, 430×932, 844×390, 1440×900. It checks:
    - no horizontal scroll and no element off-screen;
    - no text overflow or clipping;
    - tap targets ≥ 44 px (40 px tolerated for the real-dice pad), no two targets overlapping;
    - nothing under the safe areas or the tab bar;
    - node survival across actions (no re-created nodes on dice selection);
    - time from tap to DOM update < 16 ms median.
- **Viewports**: the five above, mobile emulation with DPR 3 for the phones.

## Status (end of the first session, 2026-12-16)
Done (foundation):
- Sprites, images, fonts, Dice3D and medieval effects are removed.
- `css/app.css` holds the tokens and shared components; its header comment indexes them.
- Added `js/ui/morph.js` (every screen is morphed: no flash), `die.js` (CSS dice), `icons.js` and `feedback.js` (toasts).
- Every view renders on the new base and every `data-act` is kept.
- CACHE is `des-de-taverne-v40-min`; the precache is regenerated.
- The iOS PWA bottom-gap fix is kept.
- Checks: `node --test` 128/128; flows S1–S5 pass on a static server; a headless smoke test reported 0 console errors.

Contracts:
- `dieHtml(value, {color, mark, size, cls, attrs, tag, key})`, `setFace(el, v)`, `PIPS`, `DIE_COLORS` (js/ui/die.js).
- `toast(text, {tone, sub, ms, now})` and `clearToasts()` (js/ui/feedback.js).
- Game screen: `[data-dice-zone]` (gets `.is-rolling` and `.is-shaking`), `.die.in-hand`, `#btn-roll`, `#btn-bank`, `#btn-undo`, `#btn-farkle`, `#game-burger`.

Done in the second session (2026-12-16):
- Game screen re-laid out after Romain's iPhone report (six controls crushed into one row, scores clipped):
  - top bar: menu, goal (centred), rules, undo;
  - scores: one case per player (name above points); 5–6 players get two rows of three in portrait; a grid in landscape;
  - tray with a thin gold rule; dice in a balanced grid (4 = 2 × 2, 5–6 = rows of 3) sized from the tray; kept dice and "Ce tour" in its footer;
  - help line with the clear-selection button at its end;
  - actions: [Encaisser] [Relancer] at 56 px, then [Rien ne marque] full width below (real dice only).
- `--die` is now inherited (it was pinned to 48 px on every die, so tray sizes never applied).
- Motion: FLIP of kept dice (220 ms, `before()` hook called by app.js before each re-render of the same screen), faces cycling during a roll (pips only, `data-v` stays the real face: `showFace` in die.js), score and turn-points count-up, current player's case scrolled into view.
- Setup, draft (card reveal by rarity), end screen and panes styled; pane close button hidden in tab mode; QR capped at 220 px; the target picker wraps 3 × 2 on phones.
- New PWA icons (`icons/*-v4`): ivory die with an accent centre pip on plum, thin gold frame.
- flows S4 (power note in `#toast`) and S10 (hold to roll on the 2D dice) rewritten; `tools/check/ui.cjs` added and run on the five viewports (it flags the old crushed bar).
- Stale comments fixed (`js/powers.js`, `js/dice-styles.js`).

Done in the third session (2026-12-16):
- Ranking: the in-game tab is "En cours" (the four tabs fit on a 375 px phone); averages are a styled list. `ui.cjs` now checks the in-game ranking.
- End screen: the trophy change is its own "Trophées" block (before › after, ±delta), no longer next to the score.
- A worn look (wood background, grain, torn/worn SVG masks on buttons and cards) and filled gothic icons were tried (56319b3), then removed at Romain's request: back to the plain minimal look of 6129775. The power emblems were kept (js/ui/power-icons.js: `powerIcon(id)`, `powerBadge(id, c, size)`; draft cards, power sheet, table powers, game chips, rules). Romain saw no card reveal in the draft on iPhone with that look; Chromium played it normally, so the likely cause is the masks (`-webkit-mask-box-image` / `mask-border`) on the animated 3D cards in Safari (not verifiable here, no WebKit); do not put masks on animated elements, and check animations on a real iPhone.
- CACHE `des-de-taverne-v83-min`.

Done in the fourth session (2026-12-16):
- Power dice of the app (Powers mode): the three loaded dice of the player show their material instead of a flat tint: obsidian (black, gold pips), marble (veined grey), amber (yellow, black pips), from `dice-styles.js` (`stylesFor`, new `dieLook` / `dieWord`). `dieHtml` and `powerBadge` take a material name in `color` (classes `.m-obsidian`, `.m-marble`, `.m-amber`). Real dice keep the colour tints.
- (v69 : remplacé par les 5 illustrations « Belle bourse ! » fournies, img/bank, paliers 50 / 200 / 400 / 600 / 800 pts.) Bank animation by tier (js/ui/bank-fx.js, art in js/ui/bank-art.js, taken from the first manuscript DA): < 250 « Quelques piécettes », 250 « Petite bourse », 500 « Belle bourse », 750 « Grosse bourse », 1 000 « Beau butin ! » (chest), 1 500 « Un trésor ! » (glowing chest), 3 000 « Légendaire ! » (crown). A card over the tray, count-up, coins thrown (more per tier), never blocks taps; bots wait for it (`bankBusyUntil`). It replaces the bank toast.

Done in the fifth session (2026-12-16):
- Power dice: always a face (dice not yet rolled show 1–6, never a blank square); the power emblem is inlaid over the whole face at low opacity, pips on top (`dieHtml(v, { mark: id })`, `.die-logo`). In Powers mode, real dice too: only the 3 loaded dice differ (obsidian, marble, amber), the 3 others are plain ivory; labels say « dé d’obsidienne », « dé ordinaire » (`dieWord`).
- Set-aside: kept dice fly in an arc from the throw to the kept row (a fixed copy, the row clips), the remaining dice slide to their new place keeping their old face, then only they roll (`SET_MS` 460 ms, then `ROLL_MS`). While holding to roll, the selection already sits in the kept row.
- Tray: Romain's leather tray illustration (img/tray-top|mid|bot-v1.webp, cut from his image with the outside made transparent): top (crest) and bottom (fleur-de-lis) keep their proportions, the middle stretches; content sits on the leather (`.tray-in`, margins in cqw, the tray is an inline-size container); in landscape the tray keeps the picture's proportions. Toasts and the bank card anchor on the leather. No CSS mask.
- `img/` is built, long-cached (versioned names) and precached again. CACHE `des-de-taverne-v83-min`.

### Sixième passe (cache v48)
- Tapis : l'image entière (bougie, chope, plateau, bourse, dés) sert de fond ; les dés se posent dans le cuir (`.tray-skin`, `img/table-v1.webp`).
- Sélection (dés de l'app) : un dé touché quitte aussitôt le lancer et vole dans la rangée « mis de côté » (bouton `.kept-pick`, retoucher = reprendre) ; seuls les dés restants roulent.
- Règle « Trou de bite » : 2-2-4-4-6-6 au premier lancer des 6 dés ; bouton dans la ligne d'aide ; le lanceur rejoue, un autre joueur prend 250 (`G.canTdb`, `G.tdb`, tests/tdb.test.js) ; les bots attendent ~4 s.

### Septième passe (cache v49)
- Table partagée : chaque appareil choisit son joueur (« Qui êtes-vous ? », menu « Mon joueur ») ; place annoncée au Worker (`{type:'seat'}`, attachement de la WebSocket, `seats` dans `peers`/`state`). `core.isLocalTurn()` : seul l'appareil du joueur joue son tour (et son tirage) ; les autres suivent en direct, voient leurs propres pouvoirs (`powerChips`), et « Trou de bite » se crie d'un toucher (`G.tdb(mySeat)`).
- Vrais dés à pouvoirs : un dé gardé sort du pavé.

### Huitième passe (cache v50)
- Fond : `img/table-v2.webp` (887 × 1774) en plein écran (`.table-bg`, fixe) ; `fitTable()` (js/ui/game.js) cale le cuir sous `.table-area` et y pose le plateau (variables `--tb-*`, `--tray-*` sur `<html>`). Paysage : le plateau entier, l'image assombrie autour. Boutons éteints opaques.
- Serveur : la source est `scripts/worker.js` (`worker/index.js` est régénéré au build). Places à la table (`seat`) et `DELETE /api/profiles/:id`.
- Classement : supprimer un profil (corbeille, confirmation). Trophées : envoi 5 s après la fin, aussitôt si l'app passe en arrière-plan (`keepalive`).
- Tirage des pouvoirs : rythme régulier (plus d'attente de 2,9 s après une légendaire).
- Bas d'écran (v51) : pouvoirs sur une ligne en 3 colonnes égales ; vrais dés : « Trou de bite » à côté de « Rien ne marque ».

### Neuvième passe (cache v52)
- Pouvoirs : chacun toujours sur le même dé (`POWER_DIE` dans js/powers.js : 7 par matière, obsidienne noir 0, marbre gris 1, ambre jaune 4). Un pouvoir par dé : la main du tirage contient toujours les trois dés (`drawHand`), la relance aussi pour les dés manquants ; carte d'un dé déjà pris grisée (`G.draftClash`). Plus de « Changer de dé » (anciennes mains : gardé). Règles : pouvoirs rangés par dé. tests/draft-die.test.js.
- Fin de partie : les trophées arrivent ligne par ligne, le compteur défile de l'ancien au nouveau total (grand chiffre), puis l'écart apparaît (js/ui/over.js `after`).
- v53 : dés à pouvoir en haut du plateau, ordinaires en bas (dés de l'app et pavé des vrais dés) ; pouvoirs sous les scores, dans l'ordre des dés.

## v54 : Aventure (prototype, pré-prod) et règle orale « Fion »

- **Aventure** (`js/adventure.js`, `js/ui/adventure.js`) : 2 à 4 joueurs ensemble contre 6 boss enchaînés
  (PV, manches, règle propre : armure, bouclier, rage, régénération). Chaque point encaissé blesse le boss.
  Boss vaincu : chacun choisit un dé pipé parmi 3 et remplace l'un de ses 6 dés (ou garde les siens) ;
  le niveau monte. Disponible en prod (v55).
- **Fion** (`G.canFion`, `G.fion`) : il reste 3 dés et le lancer fait une paire. Le lanceur qui le dit
  le premier fait un brelan (main chaude) ; un autre joueur : le lanceur perd tout son tour.
  Bouton « Règles orales » (vrais dés) ou « Fion ! » (dés de l'app) ; section « Règles orales » dans les règles.
- v56 : fenêtre « Le mode Aventure » au début de chaque aventure, sur chaque appareil (une fois), et bouton « ? » dans le bandeau du boss pour la rouvrir.
- v57 : Aventure avec les vrais dés (choix « Dés » comme les autres modes). Le noir, le gris et le jaune
  gardent leur matière ; chaque dé pipé va sur le dé de sa couleur (`ADV.slotFor`). Pavé : les dés de couleur
  un par un, les ordinaires par leur face.
- v58 : drapeau du premier joueur à côté de son nom dans les scores.

## v59 : Campagne legacy « La Compagnie des Dés » (remplace l'Aventure)

- Données `js/campaign/data.js` (classes, talents, ennemis et leurs intentions, actes et routes, lieux,
  reliques, rencontres, prix, sceaux) ; moteur pur `js/campaign/engine.js` (tests/campaign.test.js) ;
  sauvegarde locale `js/campaign/store.js` (`dk-campaigns`, 8 au plus ; `dk-legacy` : sceaux de l'appareil).
- Hors combat, phase `camp` (écran `campaign.screen`) : héros, acte, carte, victoire/défaite, talent, dé pipé,
  relique, héritier, taverne, rencontre, trésor, fin (js/ui/campaign.js). En combat, phase `playing` :
  l'écran de jeu habituel, haut remplacé par `CUI.fightTop` (ennemi, barre de vie, intention, héros).
  `core.act` appelle `CAMP.advance` après chaque coup (dégâts, contre-attaques, fin de manche, victoire).
- Encaisser ouvre la répartition (frapper / boucliers / relever) si elle sert, sinon frappe tout de suite.
  Trou de bite et Fion deviennent des cris de guerre (bonus, jamais de malus entre joueurs) ; dés de l'app :
  un cri oublié, l'ennemi frappe le lanceur.
- Illustrations : `js/ui/camp-art.js` (médaillons d'enluminure en SVG, icônes). Styles : css/camp-kit.css (socle commun, kit), camp-start, camp-route, camp-fight, camp-rewards.css ; interface : js/ui/campaign.js (façade) et js/ui/camp/.
- Animations : nombres flottants, secousse et éclair sur l'ennemi et les héros, traînée de la barre de vie,
  entrée de l'ennemi, cascades d'écran, barres d'XP qui se remplissent (passage de niveau), sceaux brisés.
- v60 : équilibrage par simulation (`node scripts/simulate-campaign.mjs [campagnes] [joueurs]`, bots « rusé »).
  Coups de l'ennemi +1 ♥ à l'acte II, +2 à l'acte III, +1 dans la crypte (`dmg` des actes) ; Gautier plus solide ;
  PV ennemis × (joueurs / 2)^1,15 ; un coup « au hasard » vise 1 héros à 2, 2 à 3, 3 à 4. Correctif :
  prendre une relique dans un coffre ne faisait rien. Écrans bas (paysage) : illustrations réduites.
- v61 : campagne en solo (1 joueur : une seule ligne possible au réglage « Campagne », `minPlayers` dans core.js).
  La partie se crée à deux puis garde le seul joueur ; chaque tour est une manche. Le héros seul a
  `SOLO_HEARTS` (3) ♥ de plus et un « dernier souffle » par combat (reste à 1 ♥). Simulation : boss perdus
  ~4 %, 23 %, 22 %, 34 % (un peu plus dur qu'à deux).
- v62 : DA enluminure pour la campagne seulement (parchemin `img/camp/parchemin.webp`, encre, bande bleue,
  vermillon, or). Illustrations peintes : classes (chevalier, prêtre, mage, voleur) et ennemis de l'acte I,
  découpées depuis les planches `tools/art/src/camp/*.webp` par `python3 tools/art/camp-tiles.py`
  (`img/camp/<id>.webp` carré, `<id>-card.webp` carte avec nom, `cls-<id>.webp`). Les autres gardent le
  médaillon SVG (cadre carré enluminé). Pour en ajouter : nouvelle planche + `SHEETS` du script + `PAINTED`
  de camp-art.js. Styles : fin de css/campaign.css (variables redéfinies sur `.screen.camp`, `.camp-sheet`).
- v63 : jusqu'à 10 joueurs (`MAX_PLAYERS`, game.js ; résultats acceptés jusqu'à 10 par le worker). En jeu,
  de 7 à 10 joueurs, les scores passent en 4 (7–8) ou 5 (9–10) cases par rangée en portrait, 4 en paysage.
- v64 : « Fion » crié à tort (pas de paire sur les 3 dés) : le lanceur ne marque rien (tour perdu), un autre
  joueur perd 500 points (pas sous 0) et le lanceur continue. `G.canCallFion` (fenêtre : 3 dés lancés, rien
  de choisi), `G.fionWrong`, `G.fion` y renvoie seul pour les dés de l'app. Le bouton « Fion ! » paraît
  désormais à chaque fois qu'il reste 3 dés (il ne trahit plus la paire). Vrais dés : après « qui l'a dit »,
  « y avait-il une paire ? ». Hors campagne (les cris y restent sans malus).
- v65 : l'app s'appelle « Farkle ». DA crème et rouille partout, campagne comprise (fond crème, encre brune,
  rouille, titres Grenze Gotisch, texte Alegreya dont les chiffres sont forcés en « lining » par
  `tools/art/font-lining.py`). Dessins dans `js/ui/art.js` : fleur de lys (`LYS`), fanion « VS » suspendu
  entre deux joueurs, écussons, tapis en cartouche (`frameHtml` + `drawFrames`, peint à la taille réelle).
  `data-morph-keep` : morph garde les enfants d'un élément (le SVG du cadre). Icônes d'interface redessinées
  (icons.js). Icône d'app v5 (remplacée en v66). Le parchemin de la campagne (v62) est retiré.
- v66 : têtes de joueur. 18 capybaras costumés (`img/heads/*.webp`, détourés par `tools/art/heads.py` depuis
  `tools/art/src/heads/planche.png`). `js/heads.js` : liste, tête par défaut tirée du nom, choix local en
  attente ; `core.headOf(nom | joueur)` (partie, choix local, profil, défaut), `core.pickHead` (local + PATCH
  du profil, champ `head` ajouté au worker, colonne SQLite migrée au démarrage). La tête est fixée dans la
  partie (`players[].head`, revanche comprise) : la table la partage. Affichée à la préparation (toucher pour
  choisir), au tableau des scores (médaillon ; en duel, celle de droite regarde à gauche), au classement et à
  la fin. Icône d'app v6 : l'illustration fournie (`tools/art/app-icon.py`, le noir repeint en crème).
- v67 : têtes reprises telles quelles (la planche était déjà détourée : `tools/art/heads.py` lit l'alpha,
  256 px), posées sans cercle ni cadre ; en duel, plus de carte autour des joueurs (nom rouille au joueur actif).
  Titres en UnifrakturCook (au lieu de Grenze Gotisch). Plus de table ouverte d'office au lancement d'une
  partie : seulement celle ouverte ou rejointe (onglet Table, lien) ; `live` ne reprend au démarrage que ces
  tables (`v: 2`). Onglet Table : tables en cours à rejoindre (GET /api/tables ; chaque table s'annonce à
  l'objet Profiles par RPC `noteTable`, retirée sans appareil connecté ou après 6 h de silence ; rafraîchie
  toutes les 8 s). Fin de partie : « Fermer » (accueil) et « Revanche » ; l'onglet Jouer n'y ouvre plus le
  menu. Contrôles segmentés : contour fin, choix en cartouche rouille aux coins creusés. Lancer de dés
  refait (900 ms) : arc depuis un coin du tapis, rotation, écrasement au contact, deux rebonds, dés décalés.
- v68 : police des titres « Taverne Fraktur » (UnifrakturCook au k redessiné, qui se lisait f : `tools/art/fraktur-k.py`,
  renommée comme l'exige l'OFL) ; dés vus d'en haut (tranche, reflet, ombre portée en bas à droite, posés de travers
  par `scatter` dans js/ui/game.js) ; lancer refait (arrivée en l'air, contact, petit saut, glissé sans secousse finale,
  `--h` anime l'ombre) ; fanion VS redessiné (barre à boules, anneau, bannière carrée) ; icônes d'onglets bicolores
  (trait encre, aplats rouille à l'actif) ; « Ce tour » centré au bas du tapis.
- v69 : lancer en 3D (Dice3D three.js de l'ancienne branche, `js/vendor/dice3d.bundle.js` patché par
  `tools/art/dice3d-da.py` : dés crème façon dessin animé, ombrage en aplats, contour encre, coins plus ronds ;
  `js/ui/dice3d.js` pose les dés DOM là où les dés 3D s'arrêtent, repli CSS sans WebGL) ; résultat de tour
  illustré par les 5 « Belle bourse ! » (`tools/art/bank.py` → img/bank/tier-0..4.webp) ; écran « La partie
  commence ! » (js/ui/intro.js : bannière, trompettes, têtes des adversaires, ruban, château) ; bordures
  supprimées au profit de plaques à fond translucide aux coins creusés ; accueil : habitués limités aux 6 plus
  joués (« Tous »), ajout de joueur à la suite de la liste ; Classement en partie : croix de fermeture.
- v70 : lancer 3D depuis un coin bas du tapis (gauche / droite en alternance, dés en poignée), plus vif (gravité
  et frottement réduits, élan plus fort) : les dés traversent le tapis et rebondissent ; la zone 3D prend toute
  la largeur du tapis ; plus de dés 2D visibles pendant la mise de côté qui précède un lancer 3D.
- v71 : tapis vide avant le lancer (les dés « en main » n'apparaissent plus que pendant l'appui tenu, où ils tremblent).
- v72 : devise « Tentez le sort » gravée dans le tapis vide ; dés 3D nets (canvas jusqu'à ×3, faces en 512 px,
  points à bord franc sans grain) ; trophées : bonus d'expérience (+10 à la 1re partie, décroissant, 0 dès la 50e)
  et placement (K × 1,5 sur 10 parties), historique rejoué une fois côté serveur (Profiles.replayRatings,
  meta 'elo') ; écran de fin : « dont +N d'expérience » ; fiche d'un profil (Classement › nom) : courbe des
  trophées, bilan, forme, manière de jouer (js/stats.js, GET /api/profiles/:id/stats, d'après le détail des
  tours envoyé avec chaque résultat : relances, dés restants, mains pleines), adversaires ; sélecteur Objectif
  aligné sur les autres.
- v73 : dés 3D réécrits (js/ui/dice3d.js sur js/vendor/dice3d-lib.js : three.js + cannon-es, construit depuis
  tools/vendor/dice3d-lib.mjs ; l'ancien paquet Dice3D et tools/art/dice3d-da.py sont retirés) : lancer simulé
  d'avance puis rejoué, habillage tourné pour montrer les faces tirées, tirage refait si un dé finit penché ;
  jet fort depuis un coin bas, bandes du tapis rebondissantes ; faces dessinées en 512 px comme les dés HTML,
  matières et emblème du pouvoir en filigrane, contour encre, ombre portée ; un dé repris du côté retombe en 3D
  à sa place (V3.sync), une face changée par un pouvoir saute et se retourne (plus de dé 2D au milieu des cubes).
  Écran Jouer : trois bannières (Classique, Pouvoirs, Campagne ; icônes img/modes, tools/art/modes.py), puis la
  page du mode : détails, joueurs (ajout par nom avec filtre des habitués, bot), réglages. Animations : feuille
  qui se déroule, pont-levis sur grand écran, fermeture animée (copie inerte), sceau sur les choix, enseigne qui
  balance sur l'onglet, page de grimoire pour les panneaux, bannières qui se déploient. Coins des choix retenus
  et tige du fanion VS alignés au pixel. Statistiques : règles orales (Trou de bite, Fion : dit, subi, à tort).

## v74 (cache `v83-min`)

- Dés 3D lancés depuis le coin bas de l'écran, hors du tapis : les deux bords de ce coin se ferment une fois tous les dés entrés.
- Plus de lancer « appui tenu » : un clic sur Lancer / Relancer lance.
- Animations sobres : feuilles qui montent du bas et y redescendent (sans rebond), boîte en fondu sur grand écran, panneaux et écrans en fondu court ; sceau sur les choix, enseigne des onglets et bannières déroulées retirés.

## v75 (cache `v83-min`)

Mouvement revu selon les règles des skills taste-skill (Leonxlnx) et impeccable (pbakaus), pour une app « produit » :
- une seule courbe d'arrivée `--ease` = `cubic-bezier(0.16, 1, 0.3, 1)` (décélération franche) et une de sortie `--ease-exit` ; aucun rebond ni dépassement nulle part (CSS et WAAPI) ;
- durées : appui 120 ms (scale .97), changements d'état 150–250 ms, feuilles 280 ms, sorties plus courtes que les entrées ;
- boucles décoratives retirées (lueur de l'étape en cours, nœuds qui flottent, furie du boss, intention chargée, emplacements de butin) : l'état se lit en fixe ; seul le bouton « Trou de bite » garde un halo, parce qu'il faut le dire vite ;
- annonce de début de partie : même ordre, 2,4 s au lieu de 3,1 s, sans balancier ni clignotement ;
- entrées d'écran de la campagne : 260 ms, 8 px, cascade plafonnée.

## v76 — Profil, bannière de joueur, paliers

- Page profil (panneau `profil`, js/ui/profile.js) : bannière en tête (nom et tête modifiables), onglets Armoiries,
  Exploits (route des trophées, paliers par rubrique) et Statistiques (ex-fiche du classement).
- Bannière de joueur (js/ui/plate.js) : plaque à cadre (parchemin, chêne, fer, or, runique, royal ; reflets, runes,
  étincelles), fond aux couleurs et partitions des armoiries, écu, ornement de tête, niveau et XP, 3 médailles,
  décor (château, moulin, lune, dragon) et effet WebGL (js/ui/fx.js : halo, braises, flammes, arcanes, éclairs).
- Paliers (js/unlocks.js, partagé avec le Worker) : trophées, parties, victoires, bots, campagne (POST /api/feats),
  exploits de jeu ; ils débloquent pièces, cadres, décors, effets et médailles. Le Worker valide les armoiries (PATCH look).
- Révélation des nouveautés (js/ui/reveal.js) : rayons, médaille qui surgit, étincelles ; vu gardé par appareil.

- v77 : bannières refaites d'après la référence (buste sans médaillon, fanion d'armoiries, séparateurs, 3 emplacements de médailles, ruban de niveau), 10 cadres (parchemin, chêne, cuir clouté, fer forgé, bronze, givre, or, fer de braise, runique, royal), médailles distinctes par groupe et par métal, meubles redessinés, effets discrets qui tournent autour du cadre ; profil d'essai (tout débloqué, enregistré sur l'appareil) depuis le classement ou la page profil.
- v78 : bannière moins haute (15 : 4), écu des armoiries à gauche, buste qui dépasse en haut, barre d'XP discrète ; fonds riches (damassé, ciel étoilé, marbre veiné d'or, vitrail, feuille d'or, gemmes serties) sur l'écu et la bannière ; cadres rares plus ornés (rinceaux gravés, perles, volutes d'angle, cimier couronné) ; effets refaits en SVG (traînées vectorielles, sans WebGL) ; onglet Armoiries en dernier ; « Qui es-tu ? » à l'ouverture, le joueur de l'appareil est toujours premier ; bot plus rapide à choisir ses dés ; dés 3D recadrés (et non effacés) quand la fenêtre change de taille.
- v79 : décors replacés à droite, en trois plans estompés et animés (château, moulin, lune, dragon, forêt aux lucioles, tournoi, port et phare, cathédrale, cimes et aurore, cité d'or) ; effets nettement plus marqués, qui débordent du cadre ; classement en bannières fines, sans XP ; « Rien ne marque » joué tout seul après l'arrêt des dés (fenêtre de sauvetage si un pouvoir peut sauver), avec l'illustration du capybara en larmes ; encaissement : titre propre à chaque palier écrit le long du ruban (texte d'origine effacé, tools/art/bank.py), pièces, étincelles, tremblement, soleil de rayons qui tourne au palier légendaire.
- v80 : aventure refaite dans la langue de l'app (js/ui/camp-orn.js, css/adventure.css) : aplats sans dégradé, zones à coins creusés, titres en fraktur entre deux filets, choix en cartouche rouille ; carte de la route (sentiers en pointillés, chemin parcouru, fanion de la compagnie, pastilles des lieux, décor de l'acte en filigrane) ; rencontres à lettrine rouge ; ennemis des actes II à IV illustrés (planche fournie, tools/art/camp-flat.py) ; classes en têtes de capybara ; classement : bannières resserrées, poubelle découverte en glissant vers la gauche.
- v81 : plus de dés 2D quand les dés de l'app tournent en WebGL (lancer gardé si la bibliothèque 3D charge encore, relancé en 3D s'il a été manqué) ; victoire : tête de mort centrée sur l'ennemi vaincu ; classement par pages de 25 bannières, bannières hors écran non peintes ; effets des cadres en animations CSS (fin des animations SMIL, coût au repos divisé par cinq).
- v82 : plus aucun dé 2D avec WebGL : si le lancer animé échoue (ou mouvements réduits), les dés 3D sont posés d'un coup (dice3d.placeDice) ; rien ne marque : le dé Sorcière ou Ange gardien est cerclé sur le tapis et se touche pour agir (plus de fenêtre qui arrive en retard) ; campagne : l'intention montre les vrais dégâts (bonus de l'acte compris), la feuille d'encaissement montre le coup attendu par héros, les boucliers ajoutés et les cœurs rendus ; cri oublié (Fion) : un seul cœur par lancer ; boucliers et cœurs gagnés s'animent ; code et styles minifiés au build (esbuild), CSS morts retirés, icônes compressées.
- v83 : la 3D ne s'éteint plus après un échec de chargement (réseau, contexte WebGL refusé un instant) : 6 essais en ~5 s, puis un nouvel essai 20 s plus tard, dés cachés en attendant (avant : un seul échec = dés 2D jusqu'à la fermeture de l'app) ; le double d'un dé qui quitte le tapis 3D n'apparaît qu'en vol ; Sorcière et Ange gardien : aucun indice, toucher le dé propose le pouvoir ; ouverture d'acte refaite d'après la référence (paysage en aplats sous soleil rouille, route en losanges, progression en segments, récompenses de l'acte).
- Après v96 : trophées refaits (js/elo.js, règles 3). À table : 20 par victoire entre égaux, part de chance (résultat attendu borné entre 35 et 65 %), défaite amortie sous 1 000 (300 : −6, 600 : −12, 1 000 : −20) et plus chère au-dessus, +4 par joueur au-delà de deux pour le vainqueur, gains × 1,5 pendant 20 parties ; plus de bonus « expérience ». En ligne : cote Elo à part (départ 1 000, colonnes `duel` et `duels`), les trophées ne bougent plus. Au premier démarrage, le Worker rejoue tout l'historique ; l'ancien classement reste dans meta `elo:2`. Fiche : étiquettes de jeu à toucher (sens, chiffre, seuil), adversaires sans les bots, du plus rencontré au moins rencontré, qui ouvrent leur page ; « Toi contre… » sur la page d'un autre. « Fion » à tort : tous ceux qui l'ont crié sont punis. « Subi » : la partie du lanceur n'est plus perdue par les statistiques.
- Fiche : statistiques de toutes les parties, sans pouvoirs ou avec (`split` dans GET /api/profiles/:id/stats, si les deux existent). Joueur renommé : l'écran Jouer reprend le nom actuel, sans doublon (`syncRoster`, js/store.js). Onglet Habitués retiré du Classement : les fiches le remplacent ; un nom sans profil s'oublie par sa croix, dans l'ajout d'un joueur.
- Dernier tour annulé si plus personne n'est à l'objectif après une perte de points (« Fion » à tort, Voleur) : `recheckFinal`, js/game.js.
