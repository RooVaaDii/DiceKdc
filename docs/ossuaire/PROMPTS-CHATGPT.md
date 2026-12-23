# Prompts ChatGPT : planches d’illustrations de l’Ossuaire

## Mode d’emploi
1. Ouvre **une seule conversation** ChatGPT pour toutes les planches, afin que le style reste constant.
2. Envoie d’abord le **message de style**, en y joignant deux ou trois illustrations existantes de DiceKdc comme référence (par exemple `img/camp/roi_mort.webp`, `img/camp/liche.webp`, `img/heads/chevalier.webp`).
3. Envoie ensuite les planches **une par une**, dans l’ordre. Si une case rate, redemande la planche en précisant « refais seulement la case N ».
4. Enregistre chaque planche sous le nom indiqué (`planche-01.png`…) et dépose-les dans `art-source/ossuaire/`. Je découpe les cases : l’ordre de lecture, de gauche à droite puis de haut en bas, donne l’id de chaque image.

## Message de style (à envoyer une fois, avec les images de référence)

```
Je vais te demander une série de planches d'illustrations pour un jeu de dés médiéval sombre, « L'Ossuaire » : une descente dans des souterrains (catacombes, égouts, clocher, puits...) peuplés de morts, de bêtes et de cultistes. Toutes les planches doivent avoir EXACTEMENT le même style, celui des images jointes :
- illustration de livre de jeu médiéval, contours à l'encre brune épaisse et irrégulière, aplats peints façon gouache, légère texture de papier ;
- palette chaude et restreinte : encre brun-noir #3b1a12, rouille #a8341f, or #e3a43b, crème #fcf6ec, os #eadfc6, suie #2a1d18 ; les teintes de biome viennent en touches ;
- lumière de chandelle, ombres chaudes, un peu d'humour noir mais jamais gore ;
- lisible en petit : silhouette forte, peu de détails fins, sujet centré.
Règles pour CHAQUE planche :
- image paysage 1536×1024, grille de 4 colonnes × 2 rangées, 8 cases de même taille ;
- un seul sujet par case, entier, centré, qui ne touche ni ne déborde sur les cases voisines (marge vide d'au moins 40 px autour de chaque sujet) ;
- fond TRANSPARENT (sinon blanc pur uni #FFFFFF), sans décor, sans sol, sans ombre portée, sans cadre, sans quadrillage visible ;
- AUCUN texte, chiffre, lettre ou signature dans l'image ;
- l'ordre des cases suit exactement ma liste : de gauche à droite, rangée du haut puis rangée du bas.
Réponds juste « prêt » ; je t'envoie la première planche.
```

## Planche 01 : portraits 1/9

Fichier : `planche-01.png` ; cases : `roi_os`, `lepre_mere`, `abbe_eaux`, `pere_pendus`, `reine_sel`, `dame_craie`, `gisante_roses`, `organiste`

```
Planche 01, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Le Roi des os, BOSS, le plus imposant et le plus orné, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Assis sur un trône de crânes, il en réclame un de plus.
2. La Lèpre-Mère, BOSS, le plus imposant et le plus orné, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). La maladie a fini par se donner un corps. Il n’est pas beau.
3. L’Abbé des eaux, BOSS, le plus imposant et le plus orné, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Il a béni la crue. La crue ne l’a pas remercié.
4. Le Père des pendus, BOSS, le plus imposant et le plus orné, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Il a noué chaque corde du clocher. Il en a gardé une pour vous.
5. La Reine de sel, BOSS, le plus imposant et le plus orné, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Sa couronne pèse un quintal de sel. Elle ne la pose jamais.
6. La Dame de craie, BOSS, le plus imposant et le plus orné, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Une statue sans visage au bout de la dernière galerie. Elle a sculpté les autres.
7. La Gisante aux roses, BOSS, le plus imposant et le plus orné, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). On l’a couchée sous un lit de roses. Les racines ont fini par la relever.
8. L’Organiste des profondeurs, BOSS, le plus imposant et le plus orné, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Il joue sur un orgue rempli d’eau. Chaque note fait trembler la voûte.
```

## Planche 02 : portraits 2/9

Fichier : `planche-02.png` ; cases : `celui_den_bas`, `gardien_ossuaire`, `pretre_cendre`, `mere_boues`, `archiviste`, `bourdon`, `connetable`, `grand_vidangeur`

```
Planche 02, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Celui-d’en-bas, BOSS, le plus imposant et le plus orné, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Il était là avant le puits. On a creusé le puits pour l’enfermer.
2. Gardien de l’ossuaire, monstre d’élite, plus imposant, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Une armure pleine de tibias. Il compte les vôtres.
3. Prêtre des cendres, monstre d’élite, plus imposant, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Récite la messe des morts en boucle. Les morts ont fini par partir.
4. La Mère des boues, monstre d’élite, plus imposant, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Tout ce qui tombe dans les égouts finit par lui appartenir.
5. Archiviste sans yeux, monstre d’élite, plus imposant, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Connaît chaque registre par cœur. Le vôtre est presque fini.
6. Le Bourdon, monstre d’élite, plus imposant, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). La grande cloche s’est décrochée. Elle roule vers vous.
7. Connétable de sel, monstre d’élite, plus imposant, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Commande une garnison morte depuis cent ans. Elle obéit toujours.
8. Le Grand Vidangeur, monstre d’élite, plus imposant, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Il cure les égouts depuis toujours. Sa cotte est hérissée de dents de rats.
```

## Planche 03 : portraits 3/9

Fichier : `planche-03.png` ; cases : `censeur`, `carillonneur`, `saunier`, `contremaitre`, `colosse_craie`, `veuve_lierre`, `ange_tombes`, `eveque_noye`

```
Planche 03, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Le Censeur, monstre d’élite, plus imposant, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Il raye ce qui dépasse. Dans vos comptes, il trouve toujours quelque chose.
2. Le Carillonneur, monstre d’élite, plus imposant, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Douze cloches, douze cordes, deux mains. Il s’est fait pousser le reste.
3. Le Maître saunier, monstre d’élite, plus imposant, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Il récolte le sel des larmes. Il a besoin des vôtres.
4. Le Contremaître, monstre d’élite, plus imposant, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Il tient le registre des journées. La vôtre ne sera pas payée.
5. Colosse de craie, monstre d’élite, plus imposant, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Taillé dans un seul bloc pour garder la galerie. Il s’effrite, lentement.
6. La Veuve au lierre, monstre d’élite, plus imposant, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Le lierre la tient debout. Coupez-le, il repousse pendant la nuit.
7. L’Ange des tombes, monstre d’élite, plus imposant, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Il pleurait de pierre sur un caveau. Il a fini ses larmes.
8. L’Évêque noyé, monstre d’élite, plus imposant, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Sa crosse est un harpon. Ses bénédictions, des avertissements.
```

## Planche 04 : portraits 4/9

Fichier : `planche-04.png` ; cases : `chose_benitier`, `sentinelle_fond`, `mere_eaux_mortes`, `rat_charnier`, `squelette`, `goule`, `fossoyeur`, `feu_follet`

```
Planche 04, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. La Chose du bénitier, monstre d’élite, plus imposant, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Le bénitier était profond. Bien plus profond que la cathédrale.
2. La Sentinelle du fond, monstre d’élite, plus imposant, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Elle garde la dernière marche. Personne ne l’a jamais descendue dans l’autre sens.
3. La Mère des eaux mortes, monstre d’élite, plus imposant, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Toute l’eau du puits a coulé dans ses veines. Elle en reprend un peu chaque jour.
4. Rat des charniers, monstre ordinaire, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Gros comme un chat, et moins aimable.
5. Squelette de garde, monstre ordinaire, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Monte la garde depuis trois siècles. Personne n’est venu le relever.
6. Goule affamée, monstre ordinaire, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Se recoud avec ce qu’elle trouve. Elle trouve beaucoup.
7. Fossoyeur égaré, monstre ordinaire, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Creuse encore. Il a oublié pour qui.
8. Feu follet, monstre ordinaire, vit dans : Catacombes (Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici). Une flamme bleue qui ricane. Ne la suivez pas.
```

## Planche 05 : portraits 5/9

Fichier : `planche-05.png` ; cases : `chien_noir`, `pleureuse`, `roi_rats`, `lepreux`, `sangsue`, `copiste_noye`, `enlumineur`, `reliure`

```
Planche 05, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Chien noir, monstre ordinaire, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Il suit les cortèges funèbres. Aujourd’hui, c’est le vôtre.
2. Pleureuse, monstre ordinaire, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Payée pour pleurer aux enterrements. Elle fait des heures sup.
3. Roi-de-rats, monstre ordinaire, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Douze rats noués par la queue. Ils ne sont pas d’accord sur la direction.
4. Lépreux à la crécelle, monstre ordinaire, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). La crécelle prévient de son approche. Trop tard, en général.
5. Sangsue des cuves, monstre ordinaire, vit dans : Égouts de la Lèpre (L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher). Longue comme un bras. Elle aime les bras.
6. Copiste noyé, monstre ordinaire, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Recopie sa dernière page depuis l’inondation. L’encre coule.
7. Enlumineur fou, monstre ordinaire, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Il peint à la feuille d’or. La feuille, c’est la vôtre.
8. Reliure vivante, monstre ordinaire, vit dans : Scriptorium noyé (Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré). Un in-folio relié en peau. La peau n’était pas d’accord.
```

## Planche 06 : portraits 6/9

Fichier : `planche-06.png` ; cases : `gargouille`, `heretique`, `pendu`, `sonneur`, `corbeaux`, `statue_sel`, `arbaletrier`, `garde_saumure`

```
Planche 06, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Gargouille, monstre ordinaire, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Crache la pluie depuis des siècles. Elle a décidé de descendre.
2. Hérétique mal brûlé, monstre ordinaire, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Le bûcher a manqué de bois. Il est resté fâché.
3. Pendu qui grince, monstre ordinaire, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). La corde a cédé. Lui, non.
4. Sonneur sourd, monstre ordinaire, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Il sonne l’heure toutes les heures. Et entre les heures.
5. Nuée de corbeaux, monstre ordinaire, vit dans : Clocher des Pendus (Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix). Ils ont fini les pendus. Ils cherchent la suite.
6. Statue de sel, monstre ordinaire, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Elle s’est retournée pour regarder. Elle regarde encore.
7. Arbalétrier momifié, monstre ordinaire, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Le sel l’a gardé intact. L’arbalète aussi.
8. Garde de saumure, monstre ordinaire, vit dans : Forteresse de Sel (Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours). Conservé dans le sel, comme un hareng. Il en a l’odeur et l’humeur.
```

## Planche 07 : portraits 7/9

Fichier : `planche-07.png` ; cases : `tailleur_craie`, `mineur_aveugle`, `fossile`, `pipistrelles`, `gisant`, `ronces`, `jardinier`, `jumeaux`

```
Planche 07, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Tailleur de craie, monstre ordinaire, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Il taille des marches vers le bas. Il n’est jamais remonté.
2. Mineur aveugle, monstre ordinaire, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). La poussière lui a pris les yeux. Il a gardé l’oreille, et la pioche.
3. Fossile remuant, monstre ordinaire, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Une bête d’avant les hommes, prise dans la roche. La roche a lâché.
4. Nuée de pipistrelles, monstre ordinaire, vit dans : Carrières de craie (Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres). Mille ailes dans le noir. Une seule morsure, mille fois.
5. Gisant éveillé, monstre ordinaire, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Couché sur sa tombe depuis deux cents ans. Il s’est assis.
6. Ronces funéraires, monstre ordinaire, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Elles poussent sur les tombes oubliées. Elles n’aiment pas qu’on s’en souvienne.
7. Jardinier des morts, monstre ordinaire, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Il taille les rosiers à la cisaille. Il ne fait pas la différence avec vous.
8. Jumeaux de pierre, monstre ordinaire, vit dans : Jardin des gisants (Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul). Deux frères sculptés sur le même socle. Ils frappent toujours ensemble.
```

## Planche 08 : portraits 8/9

Fichier : `planche-08.png` ; cases : `choriste_noye`, `brochet_nef`, `vitrail_vivant`, `diacre_algues`, `ombre_fond`, `echo_puits`, `mains_den_bas`, `remonteur`

```
Planche 08, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Choriste noyé, monstre ordinaire, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Il chante encore sous l’eau. Ce sont des bulles qui sortent, et pas des notes.
2. Brochet de la nef, monstre ordinaire, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Il chasse entre les bancs. On ne le voit qu’au moment où il mord.
3. Vitrail vivant, monstre ordinaire, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Un saint de verre descendu de sa fenêtre. Chaque éclat est une lame.
4. Diacre aux algues, monstre ordinaire, vit dans : Cathédrale engloutie (La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place). Il sert encore la messe. L’autel est couvert de moules.
5. Ombre du fond, monstre ordinaire, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). La forme de quelqu’un qui est tombé avant vous. Elle a gardé votre taille.
6. L’Écho, monstre ordinaire, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Il répète vos derniers mots. Puis vos derniers cris.
7. Les Mains d’en bas, monstre ordinaire, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Des centaines de mains sortent de la vase. Elles veulent seulement remonter.
8. Le Remonteur, monstre ordinaire, vit dans : Le Puits (Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond). Il tourne le treuil du puits depuis le fond. La chaîne ne remonte jamais rien.
```

## Planche 09 : portraits 9/9

Fichier : `planche-09.png` ; cases : `tenancier`, `fossoyeur`, `apothicaire`, `parieur`, `usurier`, `forgeron`, `flagellant`, `passeur`

```
Planche 09, 8 cases. Portraits en buste ou en pied, de face ou de trois quarts, regard vers le spectateur.
1. Le Tenancier, monstre ordinaire. Il tient la table et la caisse. Il ne perd jamais longtemps.
2. Le Fossoyeur, personnage de départ jouable, buste. Il a enterré plus de joueurs qu’il n’en a vu gagner.
3. L’Apothicaire, personnage de départ jouable, buste. Elle ne frappe pas fort, elle frappe longtemps.
4. Le Parieur, personnage de départ jouable, buste. Il a misé sa chemise, puis sa peau, et il rejoue.
5. L’Usurier, personnage de départ jouable, buste. Chaque pièce prêtée aux morts lui revient avec les intérêts.
6. Le Forgeron, personnage de départ jouable, buste. Il ne joue pas les dés qu’on lui donne, il les refait.
7. Le Flagellant, personnage de départ jouable, buste. Sa douleur lui sert de prière, et ses prières frappent.
8. Le Passeur, vieux batelier encapuchonné avec une lanterne, qui fait traverser d’un biome à l’autre contre des cendres.
```

## Planche 10 : objets 1/8

Fichier : `planche-10.png` ; cases : `crane_fele`, `chope`, `main_cinq`, `lanterne`, `dent_rat`, `sablier`, `corde`, `osselets`

```
Planche 10, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Crâne fêlé (objet modeste). Relique ; son pouvoir : « +2 mult si la combinaison est un brelan. » — l’objet doit l’évoquer, sans texte.
2. Chope ébréchée (objet modeste). Relique ; son pouvoir : « +100 points par as isolé. » — l’objet doit l’évoquer, sans texte.
3. Main à cinq doigts (objet modeste). Relique ; son pouvoir : « +50 points et +1 mult par 5 isolé. » — l’objet doit l’évoquer, sans texte.
4. Lanterne sourde (objet modeste). Relique ; son pouvoir : « +6 mult si la combinaison est une suite. » — l’objet doit l’évoquer, sans texte.
5. Dent de rat (objet modeste). Relique ; son pouvoir : « +200 points pour un brelan de 2 ou de 3. » — l’objet doit l’évoquer, sans texte.
6. Sablier de cave (objet modeste). Relique ; son pouvoir : « +2 mult si vous encaissez dès le premier lancer du tour. » — l’objet doit l’évoquer, sans texte.
7. Corde de puits (objet modeste). Relique ; son pouvoir : « +1 mult par relance effectuée ce tour. » — l’objet doit l’évoquer, sans texte.
8. Sac d’osselets (objet modeste). Relique ; son pouvoir : « +40 points par combinaison mise de côté ce tour. » — l’objet doit l’évoquer, sans texte.
```

## Planche 11 : objets 2/8

Fichier : `planche-11.png` ; cases : `ecu`, `bourse`, `linceul`, `gants`, `compas`, `clou`, `escarcelle`, `herbier`

```
Planche 11, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Écu cabossé (objet modeste). Relique ; son pouvoir : « +3 Garde au début de chaque tour. » — l’objet doit l’évoquer, sans texte.
2. Bourse percée (objet modeste). Relique ; son pouvoir : « +6 or à chaque combat gagné. » — l’objet doit l’évoquer, sans texte.
3. Linceul propre (objet modeste). Relique ; son pouvoir : « Soigne 4 PV à chaque combat gagné. » — l’objet doit l’évoquer, sans texte.
4. Gants dépareillés (objet modeste). Relique ; son pouvoir : « +4 mult pour trois paires. » — l’objet doit l’évoquer, sans texte.
5. Compas de maçon (objet modeste). Relique ; son pouvoir : « +500 points si la combinaison est une suite. » — l’objet doit l’évoquer, sans texte.
6. Clou de cercueil (objet modeste). Relique ; son pouvoir : « +2 mult pour un brelan, un carré, cinq identiques ou six identiques, de 5 ou de 6. » — l’objet doit l’évoquer, sans texte.
7. Escarcelle (objet modeste). Relique ; son pouvoir : « +2 or par as isolé. » — l’objet doit l’évoquer, sans texte.
8. Herbier noir (objet modeste). Relique ; son pouvoir : « +2 poison sur l’ennemi au début de chaque combat. » — l’objet doit l’évoquer, sans texte.
```

## Planche 12 : objets 3/8

Fichier : `planche-12.png` ; cases : `fiole_venin`, `meche`, `pain_noir`, `rondache`, `chapelet`, `braise_atre`, `clochette`, `registre`

```
Planche 12, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Fiole de venin (objet modeste). Relique ; son pouvoir : « +1 poison sur l’ennemi au premier encaissement, puis tous les quatre encaissements. Encaissements : {counter}. » — l’objet doit l’évoquer, sans texte.
2. Mèche courte (objet modeste). Relique ; son pouvoir : « +150 points à chaque dés brûlants. » — l’objet doit l’évoquer, sans texte.
3. Pain noir (objet modeste). Relique ; son pouvoir : « Soigne 3 PV si vous encaissez 1000 points ou plus. » — l’objet doit l’évoquer, sans texte.
4. Rondache de chêne (objet modeste). Relique ; son pouvoir : « +1 Garde par dé de la combinaison mise de côté. » — l’objet doit l’évoquer, sans texte.
5. Chapelet de phalanges (objet soigné). Relique ; son pouvoir : « +1 mult par tranche de huit Farkles subis pendant la descente. Farkles comptés : {counter}. » — l’objet doit l’évoquer, sans texte.
6. Braise de l’âtre (objet soigné). Relique ; son pouvoir : « +4 mult par dés brûlants obtenus ce tour. » — l’objet doit l’évoquer, sans texte.
7. Clochette de lépreux (objet soigné). Relique ; son pouvoir : « +5 mult pour un carré, cinq identiques ou six identiques. » — l’objet doit l’évoquer, sans texte.
8. Registre des morts (objet soigné). Relique ; son pouvoir : « Gagne +10 points à chaque combat gagné. Actuellement : +{counter} points à chaque encaissement. » — l’objet doit l’évoquer, sans texte.
```

## Planche 13 : objets 4/8

Fichier : `planche-13.png` ; cases : `cotte`, `tambour`, `balance`, `grimoire_ronge`, `tison`, `saignee`, `soufflet`, `mortier`

```
Planche 13, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Cotte trouée (objet soigné). Relique ; son pouvoir : « Un Farkle vous donne 10 Garde. » — l’objet doit l’évoquer, sans texte.
2. Tambour de peau (objet soigné). Relique ; son pouvoir : « +0,5 mult par encaissement déjà fait dans ce combat (max +1). Encaissements : {counter}. » — l’objet doit l’évoquer, sans texte.
3. Balance du changeur (objet soigné). Relique ; son pouvoir : « +0,5 mult par tranche de 40 or détenus (max +1). » — l’objet doit l’évoquer, sans texte.
4. Grimoire rongé (objet soigné). Relique ; son pouvoir : « +0,5 mult par niveau de la combinaison au-delà du premier. » — l’objet doit l’évoquer, sans texte.
5. Tison éternel (objet soigné). Relique ; son pouvoir : « Gagne +0,5 mult pour la descente à chaque dés brûlants (max +1). Dés brûlants comptés : {counter}. » — l’objet doit l’évoquer, sans texte.
6. Lancette de saignée (objet soigné). Relique ; son pouvoir : « +1 mult par tranche de 35 PV manquants. » — l’objet doit l’évoquer, sans texte.
7. Soufflet de forge (objet soigné). Relique ; son pouvoir : « +0,5 mult par dé à trait parmi vos dés (max +1). » — l’objet doit l’évoquer, sans texte.
8. Mortier d’apothicaire (objet soigné). Relique ; son pouvoir : « +2 poison sur l’ennemi au début de chaque combat par dé venin parmi vos dés. » — l’objet doit l’évoquer, sans texte.
```

## Planche 14 : objets 5/8

Fichier : `planche-14.png` ; cases : `chandelier`, `stigmate`, `sceau_marchand`, `suaire`, `oeil_borgne`, `couronne_pendu`, `masque_bouffon`, `glas`

```
Planche 14, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Chandelier à deux branches (objet soigné). Relique ; son pouvoir : « +800 points et +8 mult pour deux brelans. » — l’objet doit l’évoquer, sans texte.
2. Stigmate (objet soigné). Relique ; son pouvoir : « +5 mult par malédiction de descente active. » — l’objet doit l’évoquer, sans texte.
3. Sceau du marchand (objet soigné). Relique ; son pouvoir : « +3 or de plus pour chaque dé doré de la combinaison. » — l’objet doit l’évoquer, sans texte.
4. Suaire du saint (objet précieux). Relique ; son pouvoir : « ×2 mult pour chaque suite mise de côté. » — l’objet doit l’évoquer, sans texte.
5. Œil du borgne (objet précieux). Relique ; son pouvoir : « ×2 mult si aucun as ni 5 isolé n’a été mis de côté ce tour. » — l’objet doit l’évoquer, sans texte.
6. Couronne du pendu (objet précieux). Relique ; son pouvoir : « ×2 mult si vous encaissez au 4e lancer du tour ou plus tard. » — l’objet doit l’évoquer, sans texte.
7. Masque de bouffon (objet précieux). Relique ; son pouvoir : « ×1,75 mult si un Joker (★) fait partie de la combinaison. » — l’objet doit l’évoquer, sans texte.
8. Glas (objet précieux). Relique ; son pouvoir : « ×1,5 mult à l’encaissement si vos PV sont à la moitié ou moins. » — l’objet doit l’évoquer, sans texte.
```

## Planche 15 : objets 6/8

Fichier : `planche-15.png` ; cases : `calice_noir`, `crane_jumeau`, `fournaise`, `ostensoir`, `couronne_or`, `rune_fer`, `rune_sel`, `rune_taille`

```
Planche 15, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Calice noir (objet précieux). Relique ; son pouvoir : « ×1,3 mult si l’ennemi est empoisonné, ×1,6 s’il a 8 poison ou plus. » — l’objet doit l’évoquer, sans texte.
2. Crâne bicéphale (objet précieux). Relique ; son pouvoir : « ×1,5 mult pour trois paires, ×2 mult pour deux brelans. » — l’objet doit l’évoquer, sans texte.
3. Cœur de fournaise (objet précieux). Relique ; son pouvoir : « ×1,5 mult à chaque dés brûlants (cumulatif dans le tour). » — l’objet doit l’évoquer, sans texte.
4. Ostensoir (objet précieux). Relique ; son pouvoir : « ×1,05 mult par trait différent parmi vos dés (cumulatif : ×1,1 avec deux, ×1,16 avec trois…). » — l’objet doit l’évoquer, sans texte.
5. Couronne d’or fondu (objet précieux). Relique ; son pouvoir : « ×1,15 mult à l’encaissement si vous détenez 50 or ou plus. » — l’objet doit l’évoquer, sans texte.
6. Rune de fer : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Vous gagnez 12 Garde. ».
7. Rune de sel : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Détruit tout le bouclier de l’ennemi. ».
8. Rune du tailleur : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Le dé le moins utile de la table devient un 1. ».
```

## Planche 16 : objets 7/8

Fichier : `planche-16.png` ; cases : `rune_cuivre`, `rune_verre`, `rune_revenant`, `rune_braise`, `rune_cigue`, `rune_sang`, `rune_givre`, `rune_cendre`

```
Planche 16, 8 cases. Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Rune de cuivre : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Ajoute 1d6 × 50 points au tour. ».
2. Rune de verre : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « ×1,5 mult pour ce tour. ».
3. Rune du revenant : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Après un Farkle : un dé de la table devient un 1 et le tour continue. ».
4. Rune de braise : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « +3 mult pour ce tour. ».
5. Rune de ciguë : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « +4 poison sur l’ennemi. ».
6. Rune de sang : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Soigne 15 PV. ».
7. Rune de givre : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « L’ennemi perd toute sa force. S’il n’en avait pas, vous gagnez 8 Garde. ».
8. Rune de cendre : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Après un Farkle : vous gagnez 15 Garde et l’ennemi reçoit 3 poison. Le tour reste perdu. ».
```

## Planche 17 : objets 8/8

Fichier : `planche-17.png` ; cases : `rune_echo`, `coffre-maudit`, `marchand`, `forgeron`

```
Planche 17, 4 cases (les 4 dernières cases restent vides). Objets seuls, de trois quarts, comme posés devant le spectateur (sauf mention de buste).
1. Rune d’écho : pierre levée ou galet gravé d’un signe runique ; son pouvoir : « Double les points déjà accumulés ce tour. ».
2. Le coffre maudit : coffre ferré entrouvert, chaînes, lueur malsaine.
3. Le marchand des profondeurs, buste, sac et balance, sourire en coin.
4. Le forgeron des os, buste, tablier de cuir, marteau et enclume miniature.
```

## Planches de scènes (format portrait)

Ces deux planches changent de grille : image portrait 1024×1536, 2 colonnes × 4 rangées, et chaque case est une petite scène peinte. La demande le précise déjà à ChatGPT.

## Planche 18 : scènes 1/2

Fichier : `planche-18.png` ; cases : `event-autel_sang`, `event-copiste`, `event-forgeron_ivre`, `event-tripot`, `event-barque`, `event-mendiant`, `event-pacte_ombre`, `event-graveur`

```
Planche 18, 8 cases. Exception à la règle : image PORTRAIT 1024×1536, grille 2 colonnes × 4 rangées, chaque case est une petite scène paysage peinte jusqu’aux bords de sa case (décor autorisé), séparée des autres par une gouttière blanche de 24 px.
1. Autel de sang. Une pierre plate, tachée de brun. Une coupe vide attend qu’on la remplisse. Quelque chose brille derrière.
2. Le copiste aveugle. Un vieil homme écrit dans le noir. Contre quelques pièces, il ajoute une ligne à votre grimoire. Il ne demande pas laquelle.
3. Le forgeron ivre. Il tient à peine debout, mais son marteau tape juste. En principe.
4. La partie sur le cercueil. Trois squelettes jouent aux dés sur un cercueil. Il reste une place. Ils trichent, évidemment.
5. La barque vide. Une barque glisse seule sur l’eau noire. Sur le banc, une boîte à offrandes. Le Passeur n’est pas loin.
6. Le mendiant d’os. Un homme adossé au mur tend une sébile pleine de pièces. Il a l’air de dormir. Il a l’air.
7. Le pacte de l’homme gris. Un homme gris attend sous une voûte, un parchemin déroulé sur les genoux. Il a déjà écrit votre nom. Il ne manque que la signature.
8. Le graveur de dés. Un vieil homme grave des signes sur des dés avec la pointe d’un clou. Il vous tend la main, paume ouverte.
```

## Planche 19 : scènes 2/2

Fichier : `planche-19.png` ; cases : `event-chantre`, `event-fontaine_tiede`, `event-colporteur`, `event-cloche_engloutie`, `chapelle`, `sanctuaire`, `fin-victoire`, `fin-defaite`

```
Planche 19, 8 cases. Exception à la règle : image PORTRAIT 1024×1536, grille 2 colonnes × 4 rangées, chaque case est une petite scène paysage peinte jusqu’aux bords de sa case (décor autorisé), séparée des autres par une gouttière blanche de 24 px.
1. Le chantre des suites. Une voix monte d’une chapelle inondée. Le chantre compte ses notes sur ses doigts : un, deux, trois, quatre, cinq.
2. La fontaine tiède. Une fontaine coule dans la roche. L’eau est tiède, presque comme du sang. Elle n’en a pas le goût.
3. Le colporteur sans ombre. Un homme ouvre une malle pleine de reliques. La lanterne l’éclaire de face, et pourtant aucune ombre ne tombe derrière lui.
4. La cloche engloutie. Une cloche de bronze repose au fond d’un bassin noir. Quelque chose brille sous sa robe. Le battant bouge encore.
5. La chapelle hors descente, cierges et ex-voto en os, où l’on dépense les cendres.
6. Un sanctuaire souterrain, niche en ogive, eau bénite, où l’on prie pour être lavé d’une malédiction.
7. Remontée au jour : un escalier de pierre qui débouche sur l’aube.
8. Fin de descente : un dé d’os posé sur des ossements, une chandelle qui s’éteint.
```

## Décors de biome (une image chacun, pas de planche)

Une planche les rendrait trop petits : ils servent de fond plein écran. Envoie ces 9 demandes une par une, dans la même conversation.

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Catacombes » (palier 1 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #6b6252). Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-catacombes.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Carrières de craie » (palier 1 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #737a7a). Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-carrieres.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Égouts de la Lèpre » (palier 2 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #4f5a40). L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-egouts.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Scriptorium noyé » (palier 2 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #3f4f5a). Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-scriptorium.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Jardin des gisants » (palier 2 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #6e5c5a). Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-jardins.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Clocher des Pendus » (palier 3 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #584a5c). Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-clocher.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Forteresse de Sel » (palier 3 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #857f72). Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-forteresse.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Cathédrale engloutie » (palier 3 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #2f5250). La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-cathedrale.png`

```
Décor plein cadre, image paysage 1536×1024, même style. Biome « Le Puits » (palier 4 sur 4, plus le palier est haut, plus c'est sombre et profond ; teinte dominante #3b3633). Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond. Aucun personnage, aucun texte ; le centre de l'image reste calme et peu contrasté (du texte et des dés s'y poseront), les détails sont sur les bords.
```
Fichier : `biome-puits.png`

## Bannière du mode

```
Une seule illustration carrée 1024×1024, fond transparent, même style : l’emblème de « L’Ossuaire » — un crâne, deux os croisés et un dé d’os, dans un losange rouille. Lisible à 96 px. Aucun texte.
```
Fichier : `ossuaire-banniere.png`
