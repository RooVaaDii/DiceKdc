# Farkle

Compteur de points pour le Farkle, à jouer **avec de vrais dés**.
L'app suit la partie et calcule les points ; c'est une PWA installable et jouable hors ligne.

| Accueil | Partie |
| --- | --- |
| ![Accueil en paysage](docs/accueil-paysage.png) | ![Partie en paysage](docs/partie-paysage.png) |
| ![Accueil en portrait](docs/accueil-portrait.png) | ![Partie en portrait](docs/partie-portrait.png) |

## Jouer

- **Préparation** : de 2 à 10 joueurs (noms modifiables), la couronne désigne qui commence,
  objectif 1 500 / 2 000 / 3 000 / 4 000 / 6 000 / 10 000, 5 ou 6 dés.
- **Un tour** : on lance ses vrais dés, puis on touche dans l'app les dés qu'on garde.
  L'app affiche les points de la sélection et refuse un dé qui ne marque pas.
  - **Relancer** : met la sélection de côté (elle reste affichée sur le tapis) et relance le reste.
  - **Tout relancer** : tous les dés ont marqué, on peut tous les relancer.
  - **Encaisser** : ajoute les points du tour au score.
  - **Rien ne marque** : les points du tour sont perdus.
- **Dés dans l'app** (« Les dés : Dans l'app » à la préparation) : sans dés physiques, l'app lance les dés ;
  ils roulent sur le tapis de cuir (simulation physique : rebonds, chocs entre dés et contre les bords) et y
  restent éparpillés ; on touche ceux qu'on garde, « Rien ne marque » n'est possible que si c'est vrai, et les pouvoirs (Tricheur,
  Héraut, Plombé, Dame Fortune) agissent directement sur le lancer. Le hasard est gardé dans la partie :
  « Annuler » ne permet pas de relancer autrement.
- **Bots** (« Un bot » à la préparation) : des joueurs de l'app, au tempérament Prudent, Rusé ou Téméraire
  (toucher l'étiquette pour changer). Ils jouent avec les dés de l'app (imposés à toute la table), tirent leurs
  pouvoirs et s'en servent, et jouent leur tour seuls, à un rythme qui laisse tout voir. Au dernier tour, ils
  visent le meneur. « Annuler » revient au dernier geste d'un humain. À une table en direct, c'est l'appareil qui a
  lancé la partie qui les fait jouer (un autre prend le relais s'il se tait).
- **Mode Pouvoirs** (« Jeu : Pouvoirs » à la préparation) : chaque joueur tire 5 pouvoirs et en
  garde 3 ; deux fois, il peut en verrouiller 1 ou 2 et relancer les autres. Chaque pouvoir gardé est
  attaché à un vrai dé de couleur (son dé pipé). En jeu, on touche le dé de la bonne couleur puis
  sa face, et l'app applique le pouvoir. 21 pouvoirs originaux, en 4 raretés (commun 38 %,
  peu commun 30 %, rare 22 %, légendaire 10 % des tirages) ; l'apparition des cartes est de plus en
  plus spectaculaire selon la rareté. Liste complète dans « Règles ».
  Les raretés sont équilibrées par simulation (20 000 parties à 4 000 points par pouvoir, contre un
  joueur sans pouvoir) : un commun gagne environ 53–56 % des parties, un peu commun 58–63 %, un rare
  64–69 %, un légendaire 74–80 %.
- **Annuler** : 4ᵉ bouton de la barre du bas, revient d'une action en arrière (même après la fin de partie).
- **Animations** : avec les dés de l'app, le lancer est en 3D (les dés jetés de côté roulent, rebondissent sur
  le tapis et s'arrêtent sur leur face) ; chaque combinaison mise de côté frappe son médaillon d'or (épées croisées pour un
  brelan, heaume pour un carré, couronne pour cinq ou six identiques, roue de Fortune pour une suite,
  calice en flammes pour la main chaude) ; l'encaissement a 5 paliers, du calice (moins de 300) à la
  couronne aux épées « Légendaire » (3 000 et plus) ; « Rien ne marque » brise l'épée. Les dés gardés
  volent jusqu'au plateau, les boutons jettent un éclat d'or au toucher, les scores défilent, la
  bannière passe au joueur suivant, et la victoire fait tomber des feuilles d'or sous les gonfanons.
  Tout est réduit si le système demande moins d'animations.
- **Style « Livre d'heures »** : vieille boiserie sombre à panneaux en ogive filetés d'or, éclairée à la chandelle,
  pages de vélin aux bords irréguliers avec bandeau de treillis d'or, plateau de cuir vieilli cousu,
  boutons peints en forme de bannière, d'arche, d'écu, de sceau de cire et de phylactère.
  Une seule police : EB Garamond (toutes graisses, licence SIL OFL, incluse). Icônes en blasons peints (écu d'or, champ émaillé, meuble d'or ou d'argent).
  En-tête des joueurs : registre encadré de bois sculpté et d'or ; chaque joueur a son écu à initiale,
  le joueur du tour est éclairé et porte la flamme. Progression : la même jauge encadrée pour tous
  (vermillon gagné, or du tour en cours, broche d'or).
- **En direct à plusieurs appareils** : chaque partie ouvre une « table » (code de 5 caractères).
  Le blason au heaume affiche le QR code et le lien d'invitation ; « Rejoindre une table » permet aussi de
  taper le code. Tous les appareils voient les coups, les animations et les annulations en direct, et
  chacun peut jouer. Sans réseau, la partie continue sur l'appareil et se resynchronise ensuite
  (si un autre appareil a joué entre-temps, c'est sa version qui est gardée, avec un avertissement).
- **Historique** : journal des tours de la partie en cours, parties terminées (scores, gagnant),
  et joueurs habitués avec leurs victoires. Les habitués sont proposés en un toucher à la préparation.
- **Fin** : dès qu'un joueur atteint l'objectif, ceux qui n'ont pas joué dans la manche ont un
  dernier tour. Le meilleur score gagne ; l'égalité est possible. *Revanche* relance la même
  table, le joueur suivant commence.

### Barème

| Combinaison | Points |
| --- | --- |
| Un 1 / un 5 | 100 / 50 |
| Trois 1 | 1 000 |
| Trois 2, 3, 4, 5, 6 | valeur × 100 |
| Chaque dé identique en plus | double le total (quatre 2 = 400, cinq 2 = 800…) |
| Suite 1-5 / 2-6 / 1-6 | 500 / 750 / 1 500 |

Les combinaisons se font dans un même lancer. Quand plusieurs lectures sont possibles,
l'app retient la meilleure (ex. 2-3-4-5-6 + 1 = suite 1-6 = 1 500).

## Lancer en local

Aucune dépendance, aucun outil de build : ce sont des fichiers statiques.

```sh
npm start          # sert le dossier sur http://localhost:8080
npm test           # tests des règles et de la logique de partie (node --test)
```

### Déployer sur Cloudflare

En ligne : **https://dicekdc.romain-vadillo.workers.dev**

`npm run deploy` construit `dist/` (les fichiers de l'app, servis par Workers Static Assets, plus
`dist/_headers` : cache long pour `/img/*`, `/fonts/*`, `/icons/*`, `/js/vendor/*`) et `worker/`
(le Worker, copié de `scripts/worker.js`, avec `js/elo.js`), puis publie avec wrangler
(`wrangler.jsonc`, Worker « dicekdc »). Le Worker ne s'exécute d'abord que pour `/api/*` ; un chemin
inconnu renvoie `index.html`. Il faut un jeton d'API Cloudflare (modèle « Edit Cloudflare Workers »)
dans `CLOUDFLARE_API_TOKEN`.

`npm run deploy:embed` publie la même app sans Static Assets : `scripts/embed.mjs` embarque `dist/`
dans le Worker (`worker/embed.js`, mêmes en-têtes, `index.html` pour un chemin inconnu) et wrangler
utilise `wrangler.embed.jsonc`. À utiliser quand l'envoi des fichiers statiques échoue (401 sur
`assets/upload`, par exemple derrière un proxy qui réécrit l'en-tête Authorization).

`npm run deploy:preprod` publie la même app sur un Worker séparé, « dicekdc-preprod » (environnement `preprod`
de `wrangler.jsonc`, ses propres Durable Objects et ses propres profils) : à utiliser avant toute migration.

Pour tester en local : `npm run build && npx --yes wrangler@4 dev --port 8799`, puis
`node tools/check/api.cjs http://127.0.0.1:8799` (écrit des profils de test : jamais contre la production).

API (JSON, même origine, sans CORS) :

| Route | Rôle |
|---|---|
| `GET /api/health` | `{ok:true, v:2}` |
| `/api/table/CODE` | table en direct (Durable Object `Table` + WebSocket) ; 426 sans WebSocket, 400 si le code est invalide |
| `GET /api/profiles[?rev=N]` | profils partagés `{v:1, rev, profiles}` (ou `{unchanged:true}` si `rev` est à jour) |
| `POST /api/profiles` | `{names:[…]}` ou `{name, crest?}` : crée ou relie par nom (sans accents ni casse) |
| `PATCH /api/profiles/:id` | `{name?, crest?}` ; 409 `name_taken` si le nom est pris |
| `POST /api/results[?dry=1]` | résultat d'une partie : trophées recalculés par le serveur (Elo, `js/elo.js`), une seule fois par `gameId` ; `dry=1` calcule sans rien écrire |
| `GET /api/results?limit=50` | dernières parties enregistrées |
| `/api/lobby` | duel en ligne, file d'attente (Durable Object `Lobby`, un seul, + WebSocket) ; 426 sans WebSocket |
| `/api/match/ID` | duel en ligne, un arbitre par duel (Durable Object `Match` + WebSocket) : le serveur tire les dés et poste le résultat ; 400 si l'identifiant est invalide |
| `GET /api/online` | `{queue, playing}` : joueurs en file et en duel |

Profils et résultats vivent dans un Durable Object SQLite `Profiles` (une seule instance, migration `v2`).
Duel en ligne du Classique (2 joueurs, 3 000 points, sans TDB ni Fion) : contrat dans `js/online/proto.js`, plan dans
`docs/plan-matchmaking.md`, serveur dans `scripts/online.js` (migration `v3`). `POST /api/results` refuse les
identifiants `online:…` et le mode `online` : seul l'arbitre du duel écrit ces résultats. Fumée locale :
`node tools/check/online-smoke.mjs` contre `wrangler dev` (jamais contre la production).
Trophées : départ 300, K = 32, moyenne des duels entre joueurs notés, plancher 0 ; bots et invités
(nom laissé vide) ne sont pas notés ; il faut au moins deux joueurs notés.

Pour l'installer sur un téléphone, il faut le servir en HTTPS (GitHub Pages, Netlify…),
l'ouvrir puis « Ajouter à l'écran d'accueil ».
Après une modification des fichiers, changer `CACHE` dans `sw.js` pour que les appareils
récupèrent la nouvelle version.

## Organisation

```
index.html              coquille minimale : #app (écran), #pane (panneaux), #tabs, #sheet (feuille), #toast
css/app.css             jetons (couleurs, texte, formes, mouvement) et composants partagés (en-tête = index)
css/game.css            écran de jeu
css/setup.css           préparation, tirage des pouvoirs, fin de partie
css/panes.css           panneaux Table, Classement, Règles
js/app.js               démarrage, rendu de #app (mis à jour sur place), bots, annonces, évènements, écran allumé
js/core.js              cœur partagé par les vues : état, coups, annulation, table en direct, fenêtres, profils
js/ui/morph.js          mise à jour du DOM sur place (nœuds inchangés gardés)
js/ui/die.js            dé dessiné en CSS (dieHtml, setFace, PIPS)
js/ui/icons.js          icônes SVG en ligne
js/ui/feedback.js       toasts en file d'attente (toast, clearToasts)
js/ui/shell.js          barre d'onglets, pastille de la table, glisser pour fermer la feuille
js/ui/game.js           écran de jeu : scores, dés, dés gardés, pouvoirs, actions, relance tenue
js/ui/setup.js, draft.js, over.js       préparation, tirage des pouvoirs, fin de partie
js/ui/table.js, ranking.js, rules.js    panneaux Table, Classement, Règles
js/ui/modals.js         menu, pouvoirs, sauvetages, pouvoirs de la table
js/rules.js             calcul des points (module pur)
js/game.js              déroulé de la partie : tours, dernier tour, vainqueurs, pouvoirs (module pur)
js/powers.js            les 21 pouvoirs, raretés, tirage (module pur)
js/bot.js               joueurs de l'app (module pur)
js/elo.js               trophées (Elo, module pur partagé avec le Worker)
js/profiles.js          profils partagés et trophées : cache, file d'envoi hors ligne, synchronisation
js/dice-styles.js       dés à pouvoir de chaque joueur (marksFor) (module pur)
js/power-events.js      textes des pouvoirs déclenchés par le dernier coup (module pur)
js/store.js             sauvegarde locale (partie, historique, joueurs, réglages, table)
js/live.js              connexion en direct à une table (WebSocket, file d'attente hors ligne)
js/vendor/qrcode.mjs    générateur de QR code (qrcode-generator, licence MIT)
scripts/worker.js       Worker Cloudflare : API (tables en direct, profils et trophées : Durable Objects)
scripts/build.mjs       prépare dist/ (fichiers servis par Workers Static Assets, _headers) et worker/
sw.js                   service worker (hors ligne ; précache généré par tools/assets/gen-precache.cjs)
manifest.webmanifest    PWA
tests/                  tests node:test
tools/assets/           gen-precache.cjs (liste de précache, --check)
tools/check/            contrôles sans fenêtre : api, flows, refs
```

Les illustrations sont dessinées pour ce projet en SVG ; aucun visuel n'est repris d'un jeu existant.
Les six dés reprennent les vrais dés de la table : noir à point doré, marbre gris, ivoire à points dorés,
violet, jaune, et verre vert translucide.
