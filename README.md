# Farkle

Une app de Farkle à la médiévale : elle compte les points d'une partie jouée avec de vrais dés, ou lance les dés elle-même. C'est une PWA, installable sur le téléphone et jouable hors ligne. JavaScript pur côté app, Worker Cloudflare côté serveur.

En ligne : <https://dicekdc.romain-vadillo.workers.dev>

| Accueil | Partie |
| --- | --- |
| ![Accueil en portrait](docs/accueil-portrait.png) | ![Partie en portrait](docs/partie-portrait.png) |

## Les modes

- **Classique** : de 2 à 10 joueurs, bots compris (Prudent, Rusé, Téméraire). Vrais dés ou dés de l'app en 3D, 5 ou 6 dés, objectif de 1 500 à 10 000.
- **Pouvoirs** : chacun tire 5 pouvoirs parmi 21 et en garde 3, liés à des dés de couleur.
- **Campagne** : une aventure en coopération, seul ou jusqu'à 4, gardée d'une soirée à l'autre.
- **L'Ossuaire** : une descente en solo, de combat en combat ([règles et équilibrage](docs/ossuaire/)).
- **En ligne** : un duel classé en 3 000 points contre un joueur de son niveau. Le serveur tire les dés et arbitre.

Une partie peut aussi se suivre et se jouer sur plusieurs téléphones : c'est une **table**, avec un code de 5 caractères et un QR code. Les profils, trophées et exploits sont partagés entre appareils.

| Combinaison (dans un même lancer) | Points |
| --- | --- |
| Un 1, un 5 | 100, 50 |
| Trois 1 | 1 000 |
| Trois 2, 3, 4, 5 ou 6 | valeur × 100 |
| Chaque dé identique en plus | double le total |
| Suite 1 à 5, 2 à 6, 1 à 6 | 500, 750, 1 500 |

## Commandes

`npm install` d'abord (esbuild et wrangler ; l'app elle-même n'a aucune dépendance).

| Commande | Ce qu'elle fait |
| --- | --- |
| `npm start` | sert les sources sur <http://localhost:8080>, sans construction ni API |
| `npm test` | tests des règles, des modes, du serveur, du service worker et de la construction |
| `npm run build` | construit `dist/` et `worker/` |
| `npm run preview` | construit, puis lance l'app et son API sur <http://localhost:8799> (wrangler, données locales) |
| `npm run check` | contrôles dans Chrome sans fenêtre, l'un après l'autre ; `npm run check flows 3` pour un seul (voir `tools/check/run.mjs`) |
| `npm run verify` | tests, construction et contrôle de `dist/` ; lancé aussi par GitHub à chaque poussée |
| `npm run deploy:preprod` | `verify`, puis publie la préprod (Worker et données à part) |
| `npm run deploy` | `verify`, puis publie la prod |

Un déploiement s'arrête au premier échec de `verify`. Il faut un jeton Cloudflare dans `CLOUDFLARE_API_TOKEN` (modèle « Edit Cloudflare Workers ») ou un `wrangler login`. `npm run deploy:embed` publie la même app avec ses fichiers dans le Worker, quand l'envoi des fichiers statiques échoue derrière un proxy.

Sauvegarder, réparer, revenir en arrière, surveiller : [docs/EXPLOITATION.md](docs/EXPLOITATION.md).

## Structure

```
index.html          page unique ; l'écran de chargement y est en ligne
css/                app.css (jetons, composants), puis une feuille par groupe d'écrans
js/app.js           démarrage, rendu, évènements, mise à jour de l'app
js/core.js          état partagé par les écrans : coups, annulation, table, fenêtres
js/game.js rules.js powers.js bot.js elo.js unlocks.js valid.js    règles, sans DOM
js/ui/              écrans et composants
js/campaign/        moteur de la Campagne (écrans : js/ui/camp/)
js/ossuaire/        moteur et contenu de L'Ossuaire (écrans : js/ui/ossuaire/)
js/online/          duel : protocole, arbitre, appariement (partagés avec le Worker)
js/vendor/          bibliothèques figées : dés 3D (three, cannon-es), QR code
sw.js               service worker
scripts/worker.js   API : tables, profils, résultats ; online.js : duels (Durable Objects)
scripts/build.mjs   construction
tests/              node --test
tools/              contrôles (check/), dessins et images (art/), adversaire d'entraînement (dev/)
docs/               exploitation, plans, règles de L'Ossuaire, laboratoires
```

## Construction et mises à jour

Les sources sont servies telles quelles en développement. `npm run build` regroupe et minifie scripts et styles, sous des noms tirés de leur contenu. L'Ossuaire est à part : `js/ui/ossuaire-porte.js` le charge au repos, ou à l'ouverture. Le Worker reçoit les modules qu'il importe, trouvés tout seuls.

`sw.js` reçoit la liste des fichiers et leurs empreintes. Il n'y a **aucun numéro de version à changer** : le nom du cache en découle. À une mise à jour, le téléphone recopie ce qui n'a pas changé et ne télécharge que le reste. S'il manque un script ou un style, l'ancienne version continue de servir et l'installation reprendra plus tard.

La page n'accepte aucun script en ligne sauf celui de l'écran de chargement (`Content-Security-Policy`, écrite dans `dist/_headers`). Si l'app change d'adresse, ajoute la nouvelle à `HOSTS` dans `scripts/build.mjs`, pour les anciens Safari.

Si l'écran de chargement change, relance `tools/art/lancement.cjs` : il refait les images de lancement des iPhone.

## Images et polices

Illustrations faites pour ce projet ; aucun visuel n'est repris d'un jeu existant. Polices sous licence SIL OFL (`fonts/`) : Alegreya, Alegreya SC, et Taverne Fraktur, tirée d'UnifrakturCook.
