# L'Ossuaire, passe UX n° 2 : retours de Romain (2026-12-19)

Ce contrat s'ajoute à `CONTRAT.md`. Ses §1 (moteur gelé : aucune règle ni aucun chiffre), §3 (racine d'écran), §4 (API session) et §6 (préfixes `oss-*`) restent valables. Le worktree est `DiceKdc-ossuaire`, sur la branche `ossuaire`. Aucun commit, push ni déploiement : c'est l'orchestrateur qui commite.

## Les retours à traiter (mot pour mot, résumés)
1. **Règles peu claires.** Beaucoup de règles sur les dés, les reliques, etc. On ne comprend pas les effets. Exemple : le poison, on ne le voit nulle part et on ne sait pas ce qu'il fait.
2. **Carte.** Son design ne va pas : les icônes ne font pas médiévales, les cartes des salles non plus.
3. **Boutons de combat.** Inverser les boutons Encaisser et Relancer.
4. **Tapis.** Reprendre le même tapis que le reste du jeu, ou au moins le même style. Le tapis doit correspondre au biome.
5. **Mult.** Le système n'est pas clair : vaut-il par encaissement, par tour, par partie, pour toute la descente ? L'expliquer mieux.
6. **Tutos.** Des cartes tuto à la première ouverture de l'Ossuaire et à chaque nouvelle découverte (premier combat, chapelle…), avec une option pour les passer et une pour les revoir.
7. **Lancer.** Les dés ne doivent plus être lancés automatiquement. Il faut un bouton « Lancer ».
8. **Rythme et forme des effets.** Les effets s'enchaînent trop vite, ce qui nuit à la compréhension. Les pop-ups d'effet ne font pas médiévaux : s'inspirer de ce qui est fait ailleurs dans le jeu.
9. **Effets trop tôt.** Certains effets s'affichent avant la fin du lancer.

## Ce que dit le moteur (référence, ne pas modifier)
- **Un tour** est la suite de lancers qui va du premier lancer jusqu'à l'encaissement ou au Farkle.
- **Début du tour :** `turn.points = 0` et `turn.mult = 1 + 0,5 × Brutalité` (Brutalité vient des parchemins).
- **Chaque combinaison mise de côté** ajoute ses points et son mult de base, plus les niveaux de la combinaison, puis les effets des traits de dés.
- **À l'encaissement :** les reliques (`onBank`) s'appliquent, puis les multiplicateurs ×. Les dégâts valent `round(points × mult)`, et le bouclier ennemi absorbe d'abord.
- **Mult** : il vaut pour **le tour seulement** et repart de 1 au tour suivant.
- **Ce qui dure toute la descente :** les niveaux des combinaisons, les reliques, les traits gravés et les parchemins.
- **Farkle** : les points et le mult du tour sont perdus.
- **Poison** : en début de tour ennemi, l'ennemi perd `POISON_PCT` (1,5 %) de ses PV max par charge. Voir `js/ossuaire/core/combat.js` pour la décroissance exacte des charges.
- **Le lancer au début du tour** est déjà tiré dans l'état du moteur, par `startCombat`, `runEnemyTurn` ou `acknowledgeBust`. Le bouton « Lancer » est donc **un verrou d'interface** : tant que le joueur n'a pas touché « Lancer », les valeurs ne sont ni montrées ni animées. Le moteur ne change pas, et la simulation doit rester identique.

## Partition des fichiers (aucun chevauchement)
| Rôle | Fichiers possédés |
|---|---|
| **combat** | `js/ui/ossuaire/combat.js`, `combat-dice.js`, `combat-info.js`, `css/ossuaire-combat.css` |
| **ambiance** | nouveaux `js/ui/ossuaire/mat.js`, `css/ossuaire-mat.css`, `js/ui/ossuaire/fx.js`, `css/ossuaire-fx.css` |
| **regles** | `js/ui/ossuaire/kit.js`, `css/ossuaire-kit.css`, nouveau `js/ui/ossuaire/glossary.js` |
| **tuto** | nouveaux `js/ui/ossuaire/tuto.js`, `css/ossuaire-tuto.css` ; façade `js/ui/ossuaire.js` |
| **carte** | `js/ui/ossuaire/map.js`, `js/ui/ossuaire/art.js`, `css/ossuaire-route.css` |
| **integration** (après les autres) | `index.html` (liens CSS des nouvelles feuilles, après `ossuaire-route.css`), `sw.js` (précache), `tools/check/*.cjs` de l'Ossuaire, retouches d'accord entre rôles |

Les autres écrans de route (`reward`, `shop`, `forge`, `event`, `treasure`, `cursed`, `sanctuary`, `gamble`, `passeur`, `prerun`, `chapel`, `home`, `end`) n'ont pas de propriétaire. Seul l'intégrateur les touche, et uniquement pour brancher `kwText` ou un tuto.

**Ne pas toucher :** `js/ossuaire/**` (moteur), les fichiers de l'hôte hors `index.html` et `sw.js`, et en particulier `js/ui/dice3d.js`, `game.js`, `art.js` (hôte) et `plate.js`. Ces fichiers se **lisent** et leurs exports s'**importent**.

## API figées entre rôles
Chaque rôle code contre ces signatures, même si l'autre côté n'est pas encore écrit. On importe par chemin relatif depuis `js/ui/ossuaire/`.

### `mat.js` (ambiance)
- `matHtml(biomeId, { motto?: string, cls?: string, inner: string }) → string`
  - Produit le **plateau du jeu principal** : `frameHtml('cartouche', 'tray-frame')` de `../art.js`, avec le cuir et le cadre tels que les dessine l'hôte (voir `css/game.css` §Plateau et `js/ui/plate.js`).
  - La teinte du cuir, les ornements et la devise sont **propres au biome** (9 biomes, `BIOMES` du contenu).
  - `inner` est posé dans l'équivalent de `.tray-in`. Le combat y met la zone `[data-dice-zone]`, inchangée pour `dice3d.js`.
- `mattoHtml(biomeId) → string` : la devise gravée dans le cuir avant le lancer, à la manière de `.mat-motto` de l'hôte (exemples : « Tentez le sort », ou une devise par biome).
- `MAT_TONES[biomeId] → { leather, edge, ink, motto }` : les couleurs exposées.
- Dans `css/ossuaire-mat.css`, sélecteurs préfixés `.oss-mat`. Il faut que `drawFrames` (de `../art.js`) dessine le cadre : l'appeler dans `after` est le travail du combat, ou `mat.js` exporte `mountMat(root)` qui le fait.

### `fx.js` (ambiance)
Ces annonces sont médiévales, dans la langue de l'hôte : `bank-fx.js` (médaillon posé sur le tapis), `intro.js` (bannière, fanions, lys), `pennant()` et `lys()` de `../art.js`, et `js/ui/camp/fight-fx.js` pour le rythme coup par coup. On ne fait **pas** de pilule arrondie générique ni de toast moderne. Les annonces ne bloquent pas (`pointer-events: none`), sauf un toucher qui les abrège. Avec `prefers-reduced-motion`, ce sont des fondus courts.

Chaque fonction rend une `Promise` résolue à la fin de l'annonce, ou plus tôt si elle est abrégée :
- `fxCombo({ name, points, mult, anchor })` : une combinaison mise de côté, sous forme de ruban avec son nom et « +N points, +M mult ».
- `fxStep({ label, value, kind: 'points'|'mult'|'xmult'|'relic'|'trait', anchor })` : une étape du calcul à l'encaissement (relique, trait…).
- `fxDamage({ amount, crit?, anchor })` : les dégâts infligés, avec un sceau ou un médaillon.
- `fxBank({ points, mult, total })` : le médaillon d'encaissement (« Points × Mult = Dégâts »).
- `fxFarkle({ lost })` : « Rien ne marque », les points et le mult perdus.
- `fxEnemy({ intent, amount })` : le coup de l'ennemi.
- `fxStatus({ kind: 'poison'|'regen'|'shield'|'thorns'|…, amount, anchor })` : un effet d'état, par exemple le poison qui ronge.
- `fxBanner({ title, sub, tone: 'phase'|'victory'|'defeat'|'info' })` : une grande bannière (seconde phase, victoire, défaite).
- `fxBusy() → boolean`, `fxSkip()` (abrège tout) et `fxClear()`.
- `FX_PACE` : les durées de référence en ms. Viser une lecture confortable : une combinaison dure au moins 900 ms, une étape de calcul au moins 700 ms, une bannière environ 1 600 ms. Toucher accélère.

### `glossary.js` (regles)
- `TERMS` : `{ id: { name, short, long, scope?, icon? } }`. Il couvre **tous** les termes de règle visibles par le joueur :
  - le calcul : points, mult, multiplicateur ×, tour, lancer, encaisser, relancer, Farkle, dés brûlants, combinaisons et leurs niveaux ;
  - les ressources : Garde, Grâce, fiole, PV, or, intérêts, cendres ;
  - les effets d'état : poison, bouclier, épines, régénération, cuirasse et tous les passifs ennemis du contenu ;
  - le déroulement : intention, seconde phase, affixes d'élite, malédictions ;
  - les objets : runes, reliques, parchemins, les traits (les 10), Joker et dé scellé.

  Les textes sont en français simple et viennent des règles réelles du moteur, sans invention. `scope` dit **quand et combien de temps** un effet vaut : « une fois par combinaison », « à l'encaissement », « ce tour », « ce combat » ou « toute la descente ».
- `kwText(text) → html` : il échappe le texte, puis entoure les mots-clés connus d'un `<button class="oss-kw" type="button" data-act="oss-kw" data-k="<id>">`, avec un soulignement pointillé discret. Les accords sont gérés : « poison », « empoisonné », « charges de poison »…
- `termSheet(id)`, plus l'action `oss-kw` qui ouvre la feuille d'un terme. La feuille d'un terme ouverte depuis une autre feuille propose un retour.
- `statusChips(entity) → html` : les pastilles d'état d'un ennemi ou du joueur (poison N, bouclier N, épines…). Chacune porte une icône, un nombre et un mot, et ouvre son terme au toucher.
- `scopeOf(relicOrDieOrTrait) → string | null` : la portée lisible, déduite des hooks ou du type d'effet.

### `tuto.js` (tuto)
- Les données se rangent dans `localStorage['des-de-taverne.ossuaire.tuto.v1'] = { off: bool, seen: { [key]: true } }`, avec un repli mémoire si `localStorage` manque.
- `maybe(core, key) → boolean` : montre le tuto `key` s'il n'a pas été vu et si les tutos ne sont pas coupés, puis le marque vu.
- `show(core, key)` : le montre de force. Sert à « revoir ».
- `reset()`, `setOff(bool)` et `isOff()`.
- `KEYS` : la liste des tutos et leur titre, pour un menu « Revoir un tuto ».
- **Clés d'écran**, déclenchées par la façade après le rendu du premier passage sur l'écran : `home`, `prerun`, `map`, `reward`, `shop`, `forge`, `event`, `treasure`, `cursed`, `sanctuary`, `gamble`, `passeur`, `chapel`, `codex`, `end`.
- **Clés de combat**, déclenchées par le combat à un moment calme (aucun dé en vol, aucune annonce en cours) :
  - `combat` : le premier combat, avant le premier « Lancer ». C'est une série de cartes : lancer, garder les dés qui marquent, combinaisons, points × mult, Relancer ou Encaisser, Farkle, intention ennemie ;
  - `farkle`, `hot` (dés brûlants), `poison` (premier poison posé ou subi), `elite`, `boss`, `phase2`, `rune` et `curse`.
- **Forme :** une feuille de cartes (une à quatre) qui se feuillette. Chaque carte a un petit dessin (dés `ossDie` du kit, icônes `art.js`) et un texte court. Les boutons sont « Suivant » ou « Compris » (un seul `.btn-primary`), « Passer », et un lien « Ne plus afficher les tutos ».
- En `testMode`, les tutos sont **coupés par défaut**, sauf avec `?tuto=1` dans l'URL, pour que les contrôles existants restent valides. L'intégrateur ajoute un passage avec les tutos.

### `kit.js` (regles)
- Toutes les feuilles d'info (dé, trait, relique, rune, ennemi, passif, affixe, malédiction, fiole, combinaison, règles) passent leurs descriptions par `kwText`. Elles affichent la **portée** (`scopeOf`) sur une ligne lisible.
- La feuille **Règles** est réécrite. Elle commence par « Comment on fait des dégâts » : tour, lancer, garder, points × mult, encaisser ou relancer, Farkle. Puis viennent « Ce qui repart à zéro à chaque tour » et « Ce qui dure toute la descente ». On y trouve le tableau des combinaisons, avec leurs points, leur mult et leur niveau actuel.
- Le **Menu** reçoit deux entrées, « Revoir les tutos » (liste `KEYS`) et « Tutos : activés / coupés ». Elles importent `tuto.js`.

## Exigences par rôle

### combat
1. **Bouton Lancer.**
   - **Quand :** au début de chaque tour (début de combat, après le tour ennemi, après un Farkle acquitté) et au début d'une partie de tripot.
   - **Affichage :** le tapis est vide, avec la devise du biome (`mattoHtml`) et un seul bouton principal **« Lancer »** (sous-ligne : « N dés »), comme `game-roll` dans `js/ui/game.js`.
   - **Effet du toucher :** le lancer 3D part, avec les valeurs déjà tirées. Avant ce toucher, aucune valeur n'est visible, même dans le DOM.
   - **Rechargement :** après un rechargement de page en attente de lancer, on revient au tapis avec « Lancer ».
2. **Ordre des boutons.** Après un lancer, la barre se lit **[Garder le meilleur] [Encaisser] [Relancer]** : on échange de place Encaisser et Relancer. Encaisser reste le `.btn-primary`, avec ses sous-lignes inchangées. Le pouce garde la même portée.
3. **Tapis.** Il vient de `matHtml(biomeId, …)`, au lieu du tapis de suie actuel. La zone `[data-dice-zone]` et le cadrage 3D restent justes : les cubes ne sortent pas du cadre.
4. **Aucun effet avant l'arrêt des dés.**
   - **Ce qui attend :** le Farkle, le chiffre de dégâts, la ligne de calcul, les annonces et les tutos attendent que **tous** les cubes soient posés. Cela vaut aussi au tout premier chargement de la librairie 3D : corriger `landed()`, qui répond trop tôt.
   - **Comment :** prévoir une vraie promesse d'atterrissage, avec un repli 2D.
   - **Test :** exposer `window.__oss.combat.debug()` en `testMode`. Elle renvoie l'horodatage de l'atterrissage et celui du premier effet, pour que l'intégrateur vérifie que le second suit le premier.
5. **Rythme.**
   - **Ordre :** la séquence d'encaissement se joue étape par étape avec `fx.js`. On voit chaque combinaison, puis chaque relique ou trait qui agit (nom et effet), puis « Points × Mult = Dégâts », puis les dégâts sur l'ennemi, puis le tour ennemi (intention, coup, poison qui ronge en début de son tour) et enfin le retour au joueur.
   - **Durées :** elles suivent `FX_PACE`. Un toucher accélère. Rien ne se superpose.
6. **États visibles.**
   - **Plaque de l'ennemi :** elle montre `statusChips` (poison et son nombre, bouclier, passifs, affixe). Au toucher, le terme s'explique.
   - **Poison :** il est visible dès qu'il est posé, et son tic en début de tour ennemi s'annonce avec `fxStatus`.
7. **Mult lisible.**
   - **Ligne du tour :** elle dit « Points du tour » et « Mult du tour » et se lit « Points × Mult du tour ». Au toucher, elle ouvre les termes `mult` et `tour`.
   - **Encaisser :** sa sous-ligne garde l'estimation des dégâts.
8. **Tutos.** Appeler les clés de combat de `tuto.js` aux moments calmes.

### ambiance
- **Avant de dessiner :** étudier le plateau de l'hôte (`css/game.css` §Plateau, `js/ui/plate.js`, `frameHtml`/`drawFrames` de `js/ui/art.js`, `.mat-motto`) et reproduire **le même objet** : cartouche crème cerné d'encre, tapis de cuir, lys.
- **Déclinaisons :** une par biome (couleur du cuir, ornement d'angle, devise). Le lien avec `BIOMES` et `biomeTint` passe par l'id.
- **Annonces `fx.js` :** dans la langue graphique de l'hôte (rubans, médaillons, fanions, encre et rouille, Taverne Fraktur et Alegreya SC), par-dessus les cubes 3D (z-index au-dessus du calque `#dice-layer`).

### carte
- **Refaire la carte et les cartes de salles dans un esprit médiéval.**
  - **La carte :** un parchemin ou une page de manuscrit enluminé, avec un chemin tracé à l'encre, des nœuds en sceaux de cire ou en médaillons gravés, et le biome en lettrine ou en cartouche.
  - **Les icônes :** des icônes gravées (style gravure sur bois ou héraldique, comme `js/ui/icons.js` et `js/ui/camp-art.js` de l'hôte) pour combat, élite, boss, marchand, forge, autel/évènement, trésor, coffre maudit, sanctuaire, tripot et Passeur.
- **La fiche de la salle choisie :** un cartouche encadré (`frameHtml` de l'hôte si c'est pertinent), avec son nom, l'ennemi, l'affixe en clair (`kwText`) et « Entrer ».
- **Dans `art.js` :** refaire `nodeIcon` dans ce style. Les autres dessins (sceaux d'ennemis, reliques…) restent, sauf incohérence évidente. Les signatures de `art.js` (CONTRAT.md §5) ne changent pas.
- **Règles qui restent :** cibles ≥ 44 px, téléphone d'abord, lisibilité aux paliers sombres.

### tuto
- Écrire les textes des tutos : courts, concrets, à la deuxième personne du pluriel comme le reste du mode, sans jargon, avec les vrais chiffres du moteur.
- Façade `js/ui/ossuaire.js` : appeler `maybe` pour la clé d'écran à l'arrivée sur un écran, jamais pendant une animation d'entrée.

## Vérifications attendues de chaque rôle
- `node --check` sur ses fichiers et `node --test tests/*.test.js` vert.
- Les contrôles headless sur un port libre entre 8870 et 8899, qu'on vérifie avec `lsof` puis qu'on libère. Ne jamais prendre 8080, 8081 ni 5173.
- Aucune capture ni jugement visuel : on liste ce que Romain doit regarder.
- Le rapport final donne les fichiers, ce qui est fait, les écarts et les points à regarder.

## Bug signalé par Romain pendant la passe (capture) : chevauchements de texte
- **Feuille d'info d'un dé** (exemple : « Dé de braise », dé commun, trait Ardent). La rangée des 6 faces (`ossDie` en petit) sort de la colonne du gros dé. Elle passe **sous** le texte de description (« Faces 1 à 6. Ardent : +50… »), qui la recouvre.
  - **Correction attendue :** la rangée des faces sur sa propre ligne, en pleine largeur sous l'en-tête (gros dé + nom), ou bien une colonne de dé assez large. Aucune superposition, à 320, 375 et 393 px.
  - **Responsable :** l'intégrateur, si le rôle regles ne l'a pas déjà corrigé dans `kit.js`. C'est à vérifier dans tous les cas.
- **Règle générale**, ajoutée aux contrôles headless (`tools/check/ossuaire.cjs`) par l'intégrateur et exercée par le contrôle adverse : dans chaque écran et chaque feuille, deux éléments **feuilles** qui portent du texte ou un dé ne se recouvrent pas (intersection des `getBoundingClientRect` > 2 px). Le contrôle signale tout cas, avec le sélecteur des deux éléments. Il doit tourner sur toutes les feuilles d'info : dé, relique, rune, trait, ennemi, terme, règles, sac, tutos.
