# Prompts ChatGPT : illustrations des provocations en ligne

Les 8 provocations du duel en ligne s'affichent en petit : environ 64 px dans la bulle et 48 px dans le choix. Chaque image est donc un **gros plan expressif** : un buste, un geste, une émotion lisible au premier coup d'œil.

Les personnages sont ceux de la taverne, déjà présents dans le jeu (`img/heads/`). Les provocations restent ainsi dans l'univers des joueurs.

## Mode d'emploi
1. Ouvre une conversation ChatGPT neuve.
2. Envoie le **message de style**. Joins-y trois portraits existants comme référence : `img/heads/chevalier.webp`, `img/heads/troubadour.webp` et `img/heads/cuisinier.webp`.
3. Envoie ensuite la **planche**. Si une case rate, redemande en précisant « refais seulement la case N ».
4. Enregistre l'image sous `planche-provocations.png` et dépose-la dans `art-source/taunts/`.
5. Je découpe les cases. L'ordre de lecture donne l'id de chaque image : de gauche à droite, puis de haut en bas. Je les range ensuite dans `img/taunts/<id>.webp` et j'active l'image de chaque provocation. Jusque-là, les bulles affichent la phrase seule.

## Message de style (à envoyer une fois, avec les portraits joints)

```
Je vais te demander une planche d'illustrations pour « Dés de taverne », un jeu de dés médiéval et bon enfant, joué entre amis dans une taverne. Ces images servent de « provocations » que les joueurs s'envoient pendant une partie en ligne : elles s'affichent TRÈS PETIT (64 pixels), donc chaque case doit se lire instantanément.
Style : EXACTEMENT celui des portraits joints.
- illustration de livre de jeu médiéval, contours à l'encre brune épaisse et irrégulière, aplats peints façon gouache, légère texture de papier ;
- palette chaude et restreinte : encre brun-noir #3b1a12, rouille #a8341f, or #e3a43b, crème #fcf6ec, os #eadfc6, suie #2a1d18 ;
- lumière de chandelle, humour de taverne, expressions exagérées comme dans une bande dessinée, jamais méchant ni vulgaire ;
- cadrage serré : tête et mains, ou buste ; une seule émotion par case, un seul geste, un accessoire au plus ; silhouette forte, peu de détails fins.
Règles pour la planche :
- image paysage 1536×1024, grille de 4 colonnes × 2 rangées, 8 cases de même taille ;
- un seul sujet par case, entier, centré, qui ne touche ni ne déborde sur les cases voisines (marge vide d'au moins 40 px autour de chaque sujet) ;
- fond TRANSPARENT (sinon blanc pur uni #FFFFFF), sans décor, sans sol, sans ombre portée, sans cadre, sans quadrillage visible ;
- AUCUN texte, chiffre, lettre, bulle de dialogue ni onomatopée écrite dans l'image ;
- l'ordre des cases suit exactement ma liste : de gauche à droite, rangée du haut puis rangée du bas.
Réponds juste « prêt » ; je t'envoie la planche.
```

## Planche : provocations

Fichier : `planche-provocations.png`.

Cases, dans l'ordre : `tremble`, `rire`, `sante`, `salut`, `bailler`, `poule`, `veine`, `vielle`.

```
Planche des provocations, 8 cases. Gros plans en buste, de face ou de trois quarts, regard vers le spectateur (sauf mention).
1. « Tremble, manant ! » : le chevalier, casque relevé, sourcils froncés, pointe son épée droit vers le spectateur d'un air menaçant et théâtral.
2. « Ha ! Ha ! Ha ! » : un bouffon à grelots plié de rire, tête renversée en arrière, bouche grande ouverte, une main sur le ventre, des larmes de rire au coin des yeux.
3. « À ta santé ! » : un gros buveur jovial lève bien haut une chope en bois débordante de mousse vers le spectateur, joues rouges, grand sourire.
4. « Bien joué. » : le mousquetaire retire son chapeau à plume et s'incline dans une révérence élégante et sincère, petit sourire beau joueur.
5. « Tu joues ou tu dors ? » : le moine bâille à s'en décrocher la mâchoire, yeux mi-clos, une main devant la bouche, une chandelle presque consumée à côté de lui.
6. « Cot cot ! » : le cuisinier hilare brandit à bout de bras une poule ébouriffée et affolée vers le spectateur, pour le traiter de poule mouillée.
7. « Quelle veine… » : un joueur blasé et jaloux, regard de côté plein de sous-entendus, bras croisés, un dé posé sur l'épaule ou tenu du bout des doigts, moue sceptique.
8. « Pleure pas, va. » : le troubadour, faussement compatissant, joue un air triste sur une minuscule vielle à roue, yeux plissés, lèvre inférieure avancée en moue moqueuse.
```

## Si une case manque de lisibilité en petit
Redemande la case seule avec : « Refais seulement la case N : cadrage plus serré, l'émotion doit se lire à 64 pixels, contours plus épais, moins de détails. »
