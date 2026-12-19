# Décors de biome : choix de Romain (2026-12-19)

La référence visuelle exacte est `docs/ossuaire/labo-biomes.html`, servie par `http://127.0.0.1:<port>/docs/ossuaire/labo-biomes.html`. Il faut reprendre le placement, les proportions, les halos et les fondus de la variante choisie, en code de production : composants du kit, langue de l'hôte, cibles d'au moins 44 px.

Principe : le décor a un centre calme, et c'est là que vit le contenu. Fini les bandeaux « juste posés ».

| Cas d'usage | Variante retenue | Précision de Romain |
|---|---|---|
| Entrée dans un biome (écran nouveau) | **A** : plein cadre, nom, palier et devise dans le centre libre, sur un halo sombre ; bouton « Descendre » | **Mettre aussi en avant le gardien** du biome : son portrait détouré avec une **bordure blanche** qui suit sa silhouette, façon autocollant. Exemple : des `drop-shadow` blancs empilés, puis une ombre portée sombre. |
| Carte | **0**, la version en prod (bandeau et plaque), retouchée | **La carte du titre se pose dans le décor**, et non plus à cheval sur son bord. Le décor **se fond dans le crème** du papier, par un dégradé du bas de l'image vers la couleur du fond. |
| Combat | **A** : l'ennemi debout dans la scène | Décor entier en haut, l'ennemi debout dans son centre, sa plaque (nom, PV, intention, pastilles d'état) sur le sol du décor. Fondu vers le fond. Ligne du tour, puis tapis dessous. |
| Passeur | **B** : côte à côte, dans l'autre sens | Précision de Romain : « garde côte à côte mais dans l'autre sens, pour que ça aille avec le format des images ». Deux **bandes pleine largeur, l'une au-dessus de l'autre**, chacune sur à peu près la moitié de la hauteur disponible, bord à bord. Le décor est en paysage (3:2) : chaque bande en montre presque toute la largeur. Nom et palier dans le centre libre de chaque bande, sur un halo. La bande choisie s'entoure de rouille. Portrait du Passeur et dépôt des cendres en tête. |
| Autel (évènement) | **A** : tableau dans la salle | Le décor du biome couvre l'écran ; la scène de l'évènement y est accrochée dans un cadre ; texte et choix dans une feuille du bas. |
| Accueil (descente en cours) | **A** : la carte est le décor | Toute la carte « Descente en cours » est le décor, avec le texte dans son centre. |
| Fin de descente | **A** : strates | Les biomes traversés, empilés en bandes, chacun nommé dans son centre ; « Tombé ici » ou « Traversé ». |

## Contraintes qui restent
- **Téléphone d'abord** : 320×568, 375×667, 393×852, et le combat en paysage 667×375.
  - Le combat tient **sans défilement**.
  - Le bouton principal reste dans la barre du bas.
  - Aucun débordement.
  - Les textes ne se chevauchent pas.
- **Lisibilité** : un texte posé sur un décor a un halo, un voile ou une plaque. Le contraste doit être d'au moins 4,5 sur les 9 biomes, y compris la Forteresse (claire) et le Puits (noir).
- **Images** : chargées à la demande (hors précache), avec un **repli** si elles échouent (l'écouteur `error` d'`art.js`).
- **Interdit de style** : **aucune barre ou bordure d'accent sur le flanc** d'une carte ou d'une ligne (banni par Romain).
- **Ce qui ne change pas** : le bouton « Lancer », les relances instantanées, la séquence d'encaissement et la règle « aucun effet avant l'atterrissage ».
