# Labo bannières, profil et classement : brief commun (2026-12-20)

## Demande de Romain (verbatim)
> Ok maintenant j'aimerais que tu règles plusieurs choses sur les cadres profil.
> Dans classement déjà ils sont pas assez [grands], agrandis-les légèrement.
> Ensuite les médailles sont trop collées à droite, donne-leur plus d'espace, quitte à limiter le nombre de caractères à la création d'un profil pour limiter la place d'un pseudo.
> J'aimerais que tu me fasses une refonte de la page profil avec une fenêtre d'édition que pour le cadre de profil, avec choix du personnage compris etc.
> Que tu mettes en premier les statistiques, et que les exploits soient seulement dans la page profil mais pas pour tout le monde dans le classement.
> Aussi j'aimerais que tu me fasses une refonte des cadres et des effets. Il y en a certains que j'aime bien en partie, par exemple les éclairs j'aime bien, les runes qui tournent autour j'aime bien, mais par contre les vieilles boules qui tournent sur presque tous les effets j'aime pas. Les vieilles flammes qui tournent non plus. Retravaille des cadres et effets plus qualis et stylés. Et ajoute-en plus, avec plus de différence entre les plus durs à obtenir et les plus faciles. D'ailleurs revois aussi leur obtention.
> Pareil pour les fonds, revois les différences : par exemple les 3 étoilés se ressemblent trop et sont trop proches.
> Fais-moi un html avec des propositions de cadres, fonds et autres.

## Ce que c'est aujourd'hui
- **La bannière** est rendue par `js/ui/plate.js` (`plateHtml(p, look, o)`) : une plaque de 300×80, ou 300×52 en version fine (`slim`) dans le classement.
  - Elle combine l'écu (`js/ui/arms.js`), la tête du capybara (`js/heads.js`), le nom, les trophées, le niveau, les médailles épinglées, le décor, le cadre (`FRAMES` dans `plate.js`) et l'effet animé (`js/ui/fx.js`).
  - Les fonds riches viennent de `js/ui/fields.js`.
  - Le catalogue et les déblocages sont dans `js/unlocks.js` (`PARTS`, `RULES`, `need`).
  - Les styles sont dans `css/profile.css`.
- **Ce qu'il n'aime pas dans les effets** : les **« boules qui tournent »**, ce sont les `rider(... <circle> ...)` et les têtes de comète de `trail` dans `halo`, `arcane` et `eclairs`. Les **« flammes qui tournent »**, ce sont les langues de feu qui suivent le contour dans `flammes`.
- **Ce qu'il aime** : les **décharges des éclairs** (les `spots` + `fx-bolt`) et le **cercle de runes qui tourne** (le `textPath` d'`arcane`).
- **Les 3 ciels étoilés** (`etoiles`, `constellations`, `firmament`, dans `SKIES` de `fields.js`) ne diffèrent que par des réglages de densité : trop proches.

## Échelle de rareté : la même pour toutes les parties du labo
Cinq rangs. Chaque proposition porte son rang, affiché par un petit sceau de couleur.

| Rang | Exemples d'obtention (`RULES`) | Budget visuel |
|---|---|---|
| **Ordinaire** | libre | Matière simple et plate, sans ornement saillant ni animation. |
| **Ouvragé** | 5 ou 10 parties, première victoire, premier bot battu | Ornements gravés, rivets, coins, rubans. Statique. |
| **Précieux** | 25 parties, 10 victoires, 400–450 trophées, premier combat de campagne | Matière précieuse, sertissage, un **reflet lent** au plus. |
| **Glorieux** | 600–700 trophées, boss de campagne, 3 d'affilée, 1 500 en un tour, écrasant | Pièces qui **débordent** du cadre (cimier, ailes, flèches). Animation **discrète** (lueur, reflet, battement). |
| **Légendaire** | 1 000 trophées, 3 000 en un tour, campagne héroïque ou finie, 100 parties, 50 victoires | Matière **vivante**, animation complète, silhouette qu'on reconnaît de loin, même en vignette dans le classement. |

- Les **effets** (calque animé autour du cadre) ne commencent qu'au rang **Précieux**, et les vrais spectacles sont réservés à Glorieux et Légendaire.
- **Entre deux rangs voisins, la différence doit se voir au premier coup d'œil**, en vignette de classement (300×52 réduite à environ 340 px de large). C'est la demande centrale : « plus de différence entre les plus durs à obtenir et les plus faciles ».
- **Obtention** : on peut réaffecter les `need` sur les `RULES` existants. On peut aussi proposer quelques **nouveaux** paliers, marqués « nouveau palier » ; c'est plus lourd, car il faut toucher le Worker (`worker/unlocks.js`). Le rang doit refléter la difficulté réelle du palier.

## Règles pour tout le labo
- **Fichiers** : chaque agent n'écrit **que** ses fichiers `docs/profil/labo-<partie>.js` (module ES qui exporte `mount(el)`) et `docs/profil/labo-<partie>.css`. Il charge sa feuille lui-même depuis `mount`, avec `<link>` et `new URL('./labo-x.css', import.meta.url)`.
  - La coquille `docs/profil/labo-profil.html` est déjà écrite. Elle charge `css/app.css`, `panes.css` et `profile.css`, et appelle `mount`. Ne pas la modifier.
  - Aucun fichier du jeu (`js/`, `css/`, `worker/`) n'est modifié : c'est un labo.
  - On peut **importer** les modules du jeu (`../../js/ui/plate.js`, `fx.js`, `fields.js`, `arms.js`, `../../js/heads.js`, `../../js/unlocks.js`) pour montrer la **version actuelle** en face des propositions. Les propositions sont du code propre au module du labo, assez net pour être porté ensuite dans `plate.js`, `fx.js` et `fields.js`.
  - **Préfixer** toutes les classes et tous les `id` SVG de la partie (`lc-`, `lf-`, `lp-`) pour ne pas collisionner avec le jeu ni avec les autres parties.
- **Catalogue** : les modules `labo-cadres.js` et `labo-fonds.js` exportent aussi `CATALOG` : `[{ kind: 'frame'|'fx'|'field', id, label, tier: 1..5, need: '<ruleId>'|null, newRule?: { id, label, desc, metric, goal }, status: 'garde'|'retravaille'|'nouveau'|'retire', note }]`. La partie Obtention en fait le tableau d'ensemble.
- **Direction artistique** : celle de l'hôte DiceKdc (taverne médiévale, parchemin, encre `#3b1a12`, rouille `#a8341f`, or `#b07d22`, polices « Taverne Fraktur », « Alegreya », « Alegreya SC »).
  - Pas de rendu « jeu mobile générique » (néons, glassmorphism, dégradés arc-en-ciel).
  - On vise de l'**enluminure**, de l'**orfèvrerie** et de la **ferronnerie**.
- **INTERDIT** (banni par Romain) : toute barre ou bordure d'accent collée sur le **flanc** gauche ou droit d'une carte ou d'une ligne (`border-left`, `box-shadow: inset Npx 0 0`, `::before` étroit collé au bord). Les contours complets, fonds teintés et pastilles sont permis.
- **Performances** : le classement peut afficher une trentaine de bannières.
  - Les animations sont en CSS (transform, opacity), pas en SMIL, sauf un `animateMotion` ou `startOffset` déjà justifié.
  - On n'anime jamais un dégradé partagé (voir le commentaire de `liveShine` dans `plate.js`).
  - `prefers-reduced-motion` fige tout.
- **Vérifications** : mécaniques seulement, en headless.
  - Chrome à `/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell`, avec `NODE_PATH=/Users/vadillo_r/Documents/Perso/Dev/DostoMap/node_modules`.
  - Aucune erreur de console, aucune image cassée, aucun `id` dupliqué dans le document, aucun débordement horizontal de la page.
  - **Aucune capture, aucun jugement esthétique** : c'est Romain qui regarde.
  - Serveur `python3 -m http.server` sur **ton** port, vérifié avec `lsof` avant et libéré après. Ne jamais prendre 5173, 8081, 8830 ou 8831.
- **Aucun commit, push ni déploiement.** Ne pas toucher au dossier principal `/Users/vadillo_r/Documents/Perso/Dev/DiceKdc`.
- **Textes** : en français, simples et concrets. Chaque proposition a une légende courte qui dit ce qu'elle est et pourquoi.
