# Sélection et consignes de Romain (2026-12-21) : vers la nouvelle bannière

## Prestige et classement (labo-prestige.html)
- Classement, **Rang dans la marge (V1)** : « Va chercher un peu plus les bords de l'écran. Et réduis légèrement la hauteur. De plus, si t'as la place, agrandis la taille des médailles, quitte à n'en mettre que 2. »
- Rangs de prestige, **tous retenus** : Écuyer (niv. 5), Chevalier (10), Banneret (20), Baron (30), Comte (40), Duc (50).

## Décisions effets (labo-effets-decision.html)
- Lueur dorée, l'étoile animée, **C · L'étoile scintille en vagues** : « Un peu plus fort, le scintillement de l'étoile. »
- Givre, Aiguilles et fougères : « Non, ça me va toujours pas, faut que ça parte des coins. »

## Effets déjà validés (SELECTION-EFFETS-FINAL.md)
Brume (Volutes) ; Éclairs niv. 1 et 2 ; Braises (Moins fortes) ; Arcanes Classique puis Supérieur ; Arcanes autre veine, Couronne puis Couronne complète ; Lueur dorée : niv. 1 et 2 du tour 3 + l'étoile C (niv. 3).

## Réorganisation de la bannière (verbatim)
« Pour les cadres, j'aimerais que tu réorganises.
Déjà, je veux qu'on oublie les décors. Qu'on fusionne les fonds et les ornements.
Ensuite, je veux que tu déplaces le prestige à gauche, à la place du blason. Et que du blason tu ne gardes que le meuble, qui lui serait à la place de la fleur de lys au milieu, en haut des cadres.
Fais tout dans le même html pour le prochain. »

Lecture retenue (à montrer, il corrigera) :
- **Décors** (`PARTS.decor`) : supprimés.
- **Fonds + ornements** (`PARTS.field` + `PARTS.crown`, l'ornement de la tête) : une seule rubrique dans l'éditeur, « Fond et ornement ».
- **Écu** (blason) : supprimé de la bannière, avec sa forme. À sa place, à gauche : le **médaillon de prestige**.
- **Meuble** (`PARTS.charge`, avec sa couleur `ct`) : seul reste du blason, posé **en haut au milieu du cadre**, à la place de la fleur de lys.
