# Nouveaux dés de pouvoir à synergies — proposition

Relancer les tests (depuis ce dossier, rien n'est écrit dans le projet) :

```sh
cd /private/tmp/claude-503/s/766124109821/scratchpad/synergies
node verify-engine.mjs && node validate-real.mjs 1500     # fidélité du barème et du simulateur (1 min)
./launch.sh singles 30000 0 v4 && ./launch.sh pairs 8000 0 v4 && ./launch.sh triples 3000 0 v4   # 2 processus, nice, ~15 min, ~1 Go chacun
node report.mjs v4 all 22                                 # tous les tableaux
node extras.mjs 20000 && node draft-odds.mjs 60000        # synergies phares, Fion, chances au tirage
```

Le dossier est un espace temporaire : à copier ailleurs si on veut le garder.

## Résumé (à montrer tel quel)

1. Huit dés conçus et simulés, **six recommandés** : le Parieur, le Complice (obsidienne), le Page, le Pèlerin, le Braillard (marbre), le Funambule (ambre). Deux en réserve, faute de synergie marquée : le Tavernier et le Flambeur.
2. Tous sont automatiques, tiennent en une phrase et marchent aussi avec de vrais dés.
3. Synergies phares, mesurées en main de 3 contre des mains actuelles : Trèfle + Funambule (+5,8 points de victoire au-delà de la force des deux dés), Mage + Complice (+4,6), Trèfle + Parieur (+4,4), Seigneur + Pèlerin (+2,4), Parieur + Braillard (+2,0).
4. Cible retenue : une bonne paire apporte au plus 5 à 8 points de plus que ce que valent ses deux dés. Maximum mesuré : +5,8. La meilleure synergie actuelle (Trèfle + Fou) est à +2,9.
5. Rien ne dépasse l'existant : la meilleure main avec un nouveau dé gagne 79 % (Dragon + Pèlerin + Mage), contre 84 % pour Dragon + Jumeau + Mage. Les 18 mains 100 % nouvelles plafonnent à 47 %.
6. Trois premières versions écartées parce qu'elles échouaient en simulation : Page qui copie n'importe quelle face (aussi fort que le Jumeau), Pèlerin joker sur toutes ses faces (81 % seul), Complice payé à chaque relance (gain gratuit avant d'encaisser).
7. Méthode : barème réel du projet, simulateur recoupé avec le vrai moteur et le vrai bot, environ 7,7 millions de parties pour les chiffres finaux. Limites : 2 joueurs, 6 dés, objectif 4 000.
8. Points à trancher par Romain : le Braillard ne sert à rien là où le lanceur a toujours son Fion (campagne, table où personne ne le souffle) ; la campagne recevrait ces dés automatiquement ; une table où un appareil n'est pas à jour planterait.
9. Constat annexe sur l'existant : bien joué, le Trèfle (peu commun) vaut un légendaire faible (74 % seul), alors que le bot de l'app le joue à 58 %.
10. Rien n'est implémenté. Le plan (fichiers, tests, bot) est à la fin.

## 1. L'existant, mesuré

Mode Pouvoirs : 21 pouvoirs, 7 par dé (obsidienne, marbre, ambre). On en tire 5, on en garde 3, **un par matière**. Deux pouvoirs de la même matière ne se rencontrent donc jamais dans une main (Dragon et Seigneur, Jumeau et Chevalier, Mage et Sorcière…). Une synergie n'existe qu'entre deux matières différentes.

Deux mesures par dé :
- **seul** : un joueur avec ce seul dé contre un joueur sans pouvoir (30 000 parties, intervalle à 95 % ±0,6 point) ;
- **en main** : victoire moyenne des mains de 3 qui le contiennent, les deux autres dés étant tous les dés actuels possibles, contre un panel de 24 mains actuelles gardées comme le fait le bot (les 3 plus rares). Au moins 49 mains de 3 000 parties par dé, ±0,3 point. Une main actuelle prise au hasard fait 49,1 %.

Sans pouvoir : 538 points par tour, « rien ne marque » 23,7 % des tours.

| Dé | Matière | Rareté | Ce qu'il fait | Seul : victoire | Pts/tour | Rien ne marque | En main |
|---|---|---|---|---|---|---|---|
| Mage | ambre | légendaire | face ±1 au mieux | 81,5 % | 833 | 5,8 % | 65,5 % |
| Dragon | obsidienne | légendaire | double la mise de côté | 80,4 % | 872 | 14,7 % | 64,5 % |
| Jumeau | marbre | légendaire | compte pour deux dés | 81,9 % | 857 | 7,4 % | 60,0 % |
| Seigneur | obsidienne | légendaire | double sa combinaison | 74,5 % | 793 | 20,2 % | 59,0 % |
| Trèfle | marbre | peu commun | marque toujours (50) | 74,3 % | 739 | 12,9 % | 56,6 % |
| Sorcière | ambre | rare | relance tout si rien ne marque, 1× par tour | 72,5 % | 702 | 10,3 % | 53,7 % |
| Plombé | marbre | rare | face au choix, 1× par partie | 67,3 % | 683 | 17,7 % | 51,8 % |
| Héraut | marbre | rare | face opposée, 1× par tour | 71,8 % | 707 | 11,1 % | 51,5 % |
| Fou | obsidienne | rare | joker sur un 6 | 66,1 % | 659 | 15,7 % | 49,6 % |
| Tricheur | ambre | peu commun | se relance, 1× par tour | 63,6 % | 636 | 17,3 % | 49,2 % |
| Usurier | obsidienne | peu commun | +20 % à l'encaissement | 61,7 % | 623 | 22,3 % | 46,9 % |
| Alchimiste | ambre | peu commun | 2 → 1 | 59,6 % | 605 | 18,7 % | 46,5 % |
| Voleur | obsidienne | peu commun | vole 300 au meneur | 61,3 % | 541 | 21,9 % | 45,3 % |
| Chevalier | marbre | peu commun | +200 sur sa combinaison | 61,3 % | 619 | 21,3 % | 44,0 % |
| Fortune | ambre | commun | relance le lancer, 1× par partie | 54,7 % | 565 | 19,7 % | 43,9 % |
| Ménestrel | ambre | commun | +250 sur sa suite | 54,2 % | 565 | 23,1 % | 43,3 % |
| Prieur | ambre | commun | seul : 1 = 200, 5 = 100 | 54,4 % | 562 | 20,8 % | 41,7 % |
| Forgeron | marbre | commun | 4 → 5 | 57,3 % | 584 | 19,1 % | 41,1 % |
| Percepteur | obsidienne | commun | +50 quand il marque | 55,0 % | 569 | 21,2 % | 39,9 % |
| Ange | marbre | commun | sauve le tour, 1× par partie | 54,1 % | 569 | 19,3 % | 38,7 % |
| Mendiant | obsidienne | commun | 300 de consolation, 1× par partie | 54,6 % | 573 | 11,5 % | 38,6 % |

Synergies déjà présentes. En points par tour, à deux dés contre un joueur sans pouvoir, la synergie est ce que la paire marque de plus que la somme des deux dés (8 000 parties par paire, ±10 à 15). Sur les 147 paires actuelles : médiane +2, 90e centile +45.

| Paire actuelle | Pts/tour | Synergie | Pourquoi |
|---|---|---|---|
| Dragon + Mage | 1 343 | +176 | le Mage fabrique des combinaisons, le Dragon les double |
| Seigneur + Mage | 1 263 | +175 | idem avec les brelans |
| Dragon + Plombé | 1 179 | +161 | une face choisie, doublée |
| Trèfle + Mage | 1 192 | +159 | deux dés qui marquent presque toujours : mains chaudes en série |
| Dragon + Jumeau | 1 341 | +150 | brelans faciles, doublés |
| Seigneur + Plombé | 1 080 | +141 | |
| Fou + Trèfle | 935 | +75 | |

Anti-synergies : Héraut + Sorcière (−26), Mendiant + Mage (−22), Jumeau + Sorcière (−21), Mendiant + Jumeau (−19), Trèfle + Sorcière (−15), Héraut + Tricheur (−11). Ce sont des filets de sécurité posés sur des mains qui ne perdent presque jamais, ou deux outils qui corrigent le même lancer.

En taux de victoire contre des mains actuelles, ces synergies pèsent peu : les légendaires saturent. La plus forte interaction actuelle est Trèfle + Fou, +2,9 points.

Constats annexes :
- Le Trèfle est sous-classé. Tant qu'il est en main, le lancer suivant marque forcément, donc relancer ne coûte rien. Joué ainsi, il fait 74 % seul. Le bot de l'app ne le sait pas et le joue à 58 % (mesuré sur le vrai moteur).
- Les mains à deux légendaires dominent déjà : Dragon + Jumeau + Mage gagne 84 % contre des mains gardées par le bot et 98 % contre un joueur sans pouvoir, à 1 900 points par tour.
- Mendiant et Ange sont les dés les plus faibles en main.

## 2. Les nouveaux dés

Tous sont de type `auto` : rien à cocher, rien à déclencher. Chiffres « seul » et « en main » mesurés comme au tableau précédent.

### Recommandés

| Dé | Matière, rareté | Règle (une phrase) | Icône | Seul | En main |
|---|---|---|---|---|---|
| **Le Parieur** | obsidienne, peu commun | À chaque main chaude (tous vos dés ont marqué) : +300. | gobelet à dés renversé | 56,2 %, 576 pts/tour | 44,3 % |
| **Le Complice** | obsidienne, commun | Chaque dé pipé mis de côté après qu'un pouvoir a changé sa face : +150. | loup (masque de bal) | 49,9 % (sans effet seul) | 39,7 % |
| **Le Page** | marbre, rare | Mis de côté avec un autre de vos dés pipés qui montre 1 ou 5, le Page prend cette face. | bonnet à plume | 49,9 % (sans effet seul) | 51,7 % |
| **Le Pèlerin** | marbre, peu commun | Sur un 2 ou un 3, il prend la face qui manque à une suite. | coquille Saint-Jacques | 63,2 %, 635 pts/tour | 47,3 % |
| **Le Braillard** | marbre, rare | S'il est parmi vos 3 derniers dés et qu'ils font une paire : Fion d'office, pour vous seul. | cloche à main | 70,2 %, 697 pts/tour | 53,1 % |
| **Le Funambule** | ambre, peu commun | Chaque lancer de 3 dés ou moins qui marque : +200. | corde tendue et balancier | 57,4 %, 581 pts/tour | 44,8 % |

Précisions de règle :
- **Parieur** : le bonus tombe au moment où le dernier dé est mis de côté, que l'on relance ou que l'on encaisse. Un Fion réussi est une main chaude.
- **Complice** : comptent les transformations déjà annoncées par le jeu (Forgeron 4 → 5, Alchimiste 2 → 1, Mage, Fou, Page, Pèlerin) et un dé retourné, relancé ou posé par le Héraut, le Tricheur ou le Plombé. Le dé doit ensuite être mis de côté. Dame Fortune et la Sorcière ne comptent pas (elles relancent, elles ne changent pas un dé pipé).
- **Page** : il lit la face montrée par l'autre dé, pas sa face transformée. Il lui faut un partenaire pipé dans la même mise de côté ; un dé ordinaire ne compte pas.
- **Pèlerin** : seulement à l'intérieur d'une suite (1 à 5, 2 à 6, 1 à 6), et c'est lui qui occupe la place manquante.
- **Braillard** : le brelan et la main chaude sont ceux du Fion habituel. Personne d'autre ne peut le crier. Aucun bonus chiffré.
- **Funambule** : il n'a pas besoin d'être dans le lancer. Un Fion compte comme un lancer de 3 dés qui marque.

Chacun reste dans la fourchette de sa rareté en main : communs actuels 38,6 à 43,9 %, peu communs 44,0 à 49,2 % (Trèfle à part), rares 49,6 à 53,7 %.

### En réserve (synergie trop faible)

| Dé | Matière, rareté | Règle | Icône | Seul | En main | Verdict |
|---|---|---|---|---|---|---|
| **Le Tavernier** | obsidienne, commun | Chaque autre dé pipé mis de côté avec lui : +100. | chope | 50,0 % (sans effet seul) | 43,8 % | Bon commun, mais il va avec tout : meilleure interaction +1,9 (Mage). C'est la piste « famille » ; elle ne crée pas de choix. |
| **Le Flambeur** | ambre, commun | S'il a marqué pendant le tour : encaisser 1 000 ou plus rapporte +300. | torche | 56,7 %, 583 pts/tour | 46,0 % | Un peu au-dessus des communs, meilleure interaction +1,1 (Jumeau). Pousse à relancer, sans partenaire désigné. |

Je les garderais hors du premier lot. À 8 dés, la réserve passerait à 10 obsidienne, 10 marbre, 9 ambre ; à 6 dés, 9, 10 et 8.

### Idées écartées après simulation

| Idée | Résultat | Décision |
|---|---|---|
| Page qui copie n'importe quelle face d'un autre dé pipé | Seigneur + Page 1 238 pts/tour, Dragon + Page 1 310 : il fait un brelan dès qu'un dé ordinaire suit, comme le Jumeau | Limité aux 1 et aux 5 |
| Pèlerin joker de suite sur toutes ses faces | 80,7 % seul, 834 pts/tour : niveau légendaire | Limité aux faces 2 et 3 (63 %) |
| Complice : +100 à chaque relance ou retournement par un pouvoir | Gain gratuit : on retourne le Héraut « pour rien » juste avant d'encaisser | Le dé changé doit être mis de côté |
| Funambule : +200 si le Funambule est lancé parmi les 2 derniers dés | +2 pts/tour, et 5 points de « rien ne marque » en plus : sans effet | Règle élargie à tout lancer de 3 dés ou moins |
| Marieuse : poser un autre dé sur sa face, 1× par tour | Non simulée : 60 % de brelan au premier lancer, sur le papier | Écartée |

## 3. Les synergies phares

« Synergie » ci-dessous : victoire de la paire, avec un troisième dé actuel au hasard, contre le panel de mains actuelles, moins ce que prédisent les forces des deux dés (7 troisièmes dés × 3 000 parties, ±0,7 point sur la paire, environ ±0,9 sur la synergie).

**Trèfle + Funambule : +5,8 points (58,3 %).** Si tu prends le Trèfle et le Funambule, garde le Trèfle pour la fin. Tant qu'il est dans tes trois derniers dés, le lancer marque forcément et le Funambule paie 200 à chaque fois. À deux dés contre un joueur sans pouvoir : 905 pts/tour (Trèfle seul 739, Funambule seul 581).

**Mage + Complice : +4,6 points (60,8 %).** Si tu prends le Complice avec le Mage, chaque fois que le Mage change de face pour marquer, c'est 150 de plus. Même idée avec le Héraut (+2,1), l'Alchimiste (+0,9), le Tricheur (+0,5). À trois, Complice + Héraut + Mage fait 1 211 pts/tour et 66,4 % contre le panel. Sans dé qui se transforme, le Complice ne fait rien : Complice + Ange + Fortune est la plus faible des 900 mains (19,9 %, à peine sous la pire main actuelle, Percepteur + Ange + Prieur, 21,3 %).

**Trèfle + Parieur : +4,4 points (56,7 %).** Le Trèfle marque toujours, donc ton dernier dé passe : main chaude, +300, et tu relances les six. 869 pts/tour à deux (Parieur seul 576).

**Seigneur + Pèlerin : +2,4 points (59,6 %).** Une suite compte comme une combinaison pour le Seigneur. Le Pèlerin la complète sur un 2 ou un 3, le Seigneur la double. Avec le Ménestrel en plus : 1 036 pts/tour, 53,9 % contre le panel. Le duo Pèlerin + Ménestrel seul est décevant : +33 pts/tour, +0,6 point de victoire.

**Parieur + Braillard : +2,0 points (50,4 %).** Le Fion d'office fait un brelan avec tes trois derniers dés : main chaude, donc +300. 785 pts/tour à deux.

Mention : **Seigneur + Page**, « le Page et son Seigneur ». Quand le Seigneur montre un 1, le Page en devient un aussi, et un troisième 1 fait 1 000, doublé. À deux : 1 063 pts/tour (Seigneur seul 793). En taux de victoire l'interaction n'est que de +1,5, parce que le Page est bon avec n'importe quel partenaire (environ +120 pts/tour).

Anti-synergies à connaître : Trèfle + Tavernier (−1,5 : garder le Trèfle avec le Tavernier fait perdre sa protection), Mage + Page (−2,7), Mage ou Dragon + Braillard (−2,7 et −3,1), Funambule + Pèlerin (−2,1), Fortune ou Plombé + Complice (−2,2 et −2,1).

## 4. Tableaux des tests

### Méthode

- **Barème** : `engine-next.mjs` importe le vrai `js/rules.js` et recopie `readings`, `evaluate` et `scorePowered` de `js/powers.js`, qui ne sont pas extensibles de l'extérieur, puis ajoute les nouveaux dés. `verify-engine.mjs` compare les deux sur 200 000 sélections aléatoires de dés actuels : 0 différence.
- **Parties** : `sim-core.mjs`, 2 joueurs, 6 dés, objectif 4 000. Le vrai moteur clone l'état à chaque geste et serait trop lent ; le tour est donc réécrit. Les seuils d'encaissement, l'urgence et le dernier tour sont ceux de `js/bot.js` (tempérament « rusé »).
- **Recoupement avec le vrai moteur et le vrai bot** (`validate-real.mjs`) : sans pouvoir, 534,5 pts/tour et 23,6 % de « rien ne marque » pour le vrai, 537,8 et 23,7 % pour le simulateur. Avec un dé automatique : Dragon 83,6 % ±3,1 contre 80,7 %, Jumeau 80,5 contre 82,5, Seigneur 72,8 contre 74,8, Mage 81,7 contre 81,3, Percepteur 54,0 contre 55,1, Chevalier 61,0 contre 61,1.
- **Ce qui diffère du vrai jeu** :
  - les joueurs simulés jouent les pouvoirs mieux que le bot de l'app : Héraut, Tricheur et Plombé à l'espérance (logique de `scripts/simulate-powers.mjs`), Trèfle gardé en main, Braillard gardé pour les trois derniers dés ;
  - le « Trou de bite » n'est pas simulé ;
  - le Fion est un réglage : personne ne le crie (réglage principal, celui des parties contre les bots), le lanceur l'a toujours, ou il est soufflé une fois sur deux ;
  - le Complice est compté après le choix des dés, pas dans l'optimisation : sa force est légèrement sous-estimée ;
  - pas de partie à 3 joueurs ou plus, pas de partie à 5 dés.
- **Adversaires « aux pouvoirs actuels »** : 24 mains tirées avec la réplique de `drawHand` et gardées comme `draftMove` (les 3 plus rares, une par matière), fixées par une graine.
- **Volume des chiffres finaux** : dés seuls 30 × 30 000 ; paires 280 × 8 000 ; mains de 3, 900 × 3 000 ; mesures fines (synergies phares et Fion) 1,9 million. Environ 7,7 millions de parties, plus une dizaine de millions pendant les réglages.
- **Boucles** : chaque tour est borné à 500 lancers et s'arrêterait sur une erreur. Aucune sur l'ensemble des parties.

### Paires avec un nouveau dé (troisième dé actuel au hasard, contre le panel)

| Meilleures synergies | Victoire | Synergie | | Pires | Victoire | Synergie |
|---|---|---|---|---|---|---|
| Trèfle + Funambule | 58,3 % | +5,8 | | Dragon + Braillard | 65,4 % | −3,1 |
| Mage + Complice | 60,8 % | +4,6 | | Mage + Braillard | 67,1 % | −2,7 |
| Trèfle + Parieur | 56,7 % | +4,4 | | Mage + Page | 65,6 % | −2,7 |
| Fortune + Braillard | 50,7 % | +2,6 | | Fortune + Complice | 32,3 % | −2,2 |
| Complice + Page | 44,8 % | +2,4 | | Plombé + Complice | 39,9 % | −2,1 |
| Seigneur + Pèlerin | 59,6 % | +2,4 | | Pèlerin + Funambule | 40,4 % | −2,1 |
| Héraut + Complice | 44,3 % | +2,1 | | Chevalier + Parieur | 37,0 % | −1,9 |
| Parieur + Braillard | 50,4 % | +2,0 | | Fou + Page | 50,3 % | −1,7 |
| Mage + Tavernier | 62,2 % | +1,9 | | Prieur + Complice | 30,5 % | −1,6 |
| Seigneur + Page | 63,3 % | +1,5 | | Trèfle + Tavernier | 50,3 % | −1,5 |

Comparaison avec l'existant, même mesure : Trèfle + Fou +2,9 ; Plombé + Seigneur +2,5 ; Plombé + Dragon +1,9. Paires les plus fortes en victoire brute : Mage + Dragon 78,4 %, Seigneur + Mage 75,3 %, Trèfle + Mage 74,1 %. La plus forte avec un nouveau dé : Dragon + Page 67,6 %. Les plus faibles sont des paires actuelles ou avec le Complice : Mendiant + Ange 28,5 %, Ange + Complice 28,7 %.

### Paires à deux dés contre un joueur sans pouvoir (points par tour)

| Paire | Victoire | Pts/tour | Rien ne marque |
|---|---|---|---|
| Dragon + Page | 90,2 % | 1 131 | 11,9 % |
| Seigneur + Page | 86,6 % | 1 056 | 15,7 % |
| Dragon + Pèlerin | 87,3 % | 1 051 | 11,6 % |
| Pèlerin + Mage | 89,4 % | 1 007 | 4,1 % |
| Seigneur + Braillard | 85,4 % | 1 002 | 19,8 % |
| Seigneur + Pèlerin | 85,0 % | 976 | 15,7 % |
| Trèfle + Funambule | 85,7 % | 901 | 9,5 % |
| Complice + Mage | 85,9 % | 905 | 4,9 % |
| Trèfle + Parieur | 82,1 % | 867 | 19,7 % |
| Parieur + Braillard | 76,7 % | 785 | 26,8 % |
| Tavernier + Page | 70,5 % | 709 | 16,1 % |
| Pèlerin + Ménestrel | 69,1 % | 695 | 18,3 % |

Référence actuelle : Dragon + Mage 1 343, Dragon + Jumeau 1 341, Seigneur + Mage 1 263.

### Mains de 3

| Main | Contre sans pouvoir | Pts/tour | Contre le panel |
|---|---|---|---|
| Dragon + Jumeau + Mage (actuelle) | 98,1 % | 1 904 | 83,1 % ±0,5 |
| Seigneur + Jumeau + Mage (actuelle) | 97,2 % | 1 675 | 78,6 % |
| Fou + Trèfle + Mage (actuelle) | 96,7 % | 1 505 | 77,4 % |
| Usurier + Chevalier + Tricheur (actuelle, moyenne) | 80,0 % | 831 | 41,0 % |
| Percepteur + Forgeron + Prieur (actuelle, faible) | 64,3 % | 638 | 23,7 % |
| Dragon + Pèlerin + Mage | — | 1 647 | 79,4 % ±1,4 |
| Dragon + Page + Mage | — | 1 718 | 79,2 % ±1,5 |
| Complice + Héraut + Mage | 94,7 % | 1 211 | 66,4 % |
| Dragon + Page + Prieur | 91,3 % | 1 189 | 61,9 % |
| Fou + Trèfle + Funambule | 91,8 % | 1 076 | 61,2 % |
| Seigneur + Page + Prieur | 88,6 % | 1 107 | 58,1 % |
| Parieur + Trèfle + Funambule | 88,8 % | 993 | 56,1 % |
| Seigneur + Pèlerin + Ménestrel | 85,9 % | 1 036 | 53,9 % |
| Complice + Héraut + Tricheur | 83,8 % | 868 | 43,4 % |
| Tavernier + Trèfle + Prieur | 81,4 % | 844 | 43,7 % |
| Parieur + Braillard + Flambeur (meilleure main 100 % nouvelle) | — | 866 | 47,2 % ±1,8 |
| Complice + Pèlerin + Funambule (pire main 100 % nouvelle) | — | 674 | 30,1 % |

Moyennes sur les 900 mains possibles : 100 % actuelles 49,1 % ; un nouveau dé 46,3 % ; deux 43,3 % ; trois 39,9 %. Les nouveaux dés ne relèvent pas le niveau de puissance, ils sont en moyenne un peu sous la réserve actuelle, qui compte quatre légendaires.

### Le Fion

Victoire d'un dé seul contre un joueur sans pouvoir, selon la façon dont la table joue le Fion (20 000 parties, ±0,7). Dans les deux dernières colonnes, l'adversaire profite du Fion lui aussi.

| Dé | Personne ne le crie | Le lanceur l'a toujours | Soufflé une fois sur deux |
|---|---|---|---|
| Braillard | 70,0 % | 63,4 % | 68,0 % |
| Funambule | 57,1 % | 68,0 % | 60,5 % |
| Parieur | 56,7 % | 57,7 % | 57,2 % |
| Pèlerin | 63,4 % | 61,3 % | 61,9 % |
| Flambeur | 56,1 % | 58,0 % | 57,2 % |
| Trèfle (actuel) | 74,4 % | 80,1 % | 72,7 % |
| Seigneur (actuel) | 75,3 % | 74,5 % | 74,5 % |
| Parieur + Braillard | 76,6 % | 71,8 % | 74,2 % |

Lecture franche :
- Quand le lanceur a toujours son Fion, la règle du Braillard n'apporte rien de plus. Les 63 % viennent seulement de ce que le joueur simulé du Braillard garde ses dés pour le Fion et pas l'adversaire.
- Le Funambule monte à 68 % dans ce cas, niveau rare : chaque Fion lui paie 200.

### Chances au tirage

Ordre de grandeur, avec une stratégie simple : on garde la carte cherchée et on relance le reste deux fois.

| Synergie | Dans la première main | En la cherchant |
|---|---|---|
| Seigneur + Mage (21 dés actuels) | 1,7 % | 13 % |
| Trèfle + Fou (21 dés actuels) | 7,3 % | 46 % |
| Trèfle + Funambule | 2,7 % | 22 % |
| Trèfle + Parieur | 2,7 % | 23 % |
| Mage + Complice | 2,5 % | 19 % |
| Seigneur + Pèlerin | 1,5 % | 13 % |
| Parieur + Braillard | 1,9 % | 17 % |
| Parieur + Trèfle + Funambule | 0,4 % | 10 % |

## 5. Risques

**Lisibilité à table**
- Complice : « après qu'un pouvoir a changé sa face » demande de savoir quels dés se transforment. L'app l'annonce déjà (« Mage : 6 → 1 ») ; avec de vrais dés, c'est le dé le plus délicat à arbitrer.
- Page : « montre 1 ou 5 » veut dire la face réelle. Avec l'Alchimiste qui montre un 2 compté 1, le Page ne suit pas. À écrire dans les règles.
- Funambule et Parieur poussent à relancer : 26 % et 29 % de « rien ne marque » seuls, contre 24 % sans pouvoir. C'est voulu, mais ce sont des dés à frustration.
- Trèfle + Funambule est un gain sans risque à chaque lancer de 3 dés ou moins où le Trèfle est encore en main. Mesuré, pas dominant, mais le duo plaira peu à l'adversaire.

**Bots**
- Le bot actuel jouerait mal les six dés. Il ne garde pas un dé en main exprès (Trèfle, Braillard), ne pousse pas vers une main chaude et ne sort le Héraut ou le Tricheur que si rien ne marque. Sans retouche, Parieur, Funambule, Braillard et Complice seraient plus faibles chez les bots que dans ces tableaux.
- Le bot ne crie jamais le Fion. Le Braillard le lui donnerait d'office : c'est le dé qui change le plus son jeu.

**Mode à distance et synchronisation**
- Un appareil non mis à jour à la même table ne connaît pas les nouveaux identifiants. `POWERS[p.id].kind` y vaut `undefined` et l'ancien moteur lève une erreur (`rescues`, `powerSpent`). Il faut que toute la table soit à jour, ou refuser l'entrée d'une version plus ancienne. `tests/compat.test.js` couvre aujourd'hui le sens inverse.
- Le Complice a besoin d'un champ de plus dans le tour (le dé qu'un pouvoir vient de changer). Les autres dés se calculent avec l'état actuel.
- Parieur et Funambule ajoutent des points hors de `scorePowered`, comme l'Usurier. L'annonce doit voyager dans `game.last` pour être affichée sur tous les appareils.

**Campagne**
- La campagne est touchée sans rien faire : `js/campaign/engine.js` tire ses dés pipés dans `POWER_IDS` (boutiques, récompenses), en excluant seulement le Voleur. Les nouveaux dés y apparaîtraient avec leur prix par rareté.
- En campagne avec les dés de l'app, deux dés de la même matière peuvent cohabiter. Combinaisons impossibles en partie normale, mesurées à deux dés : Page + Jumeau 1 078 pts/tour (Jumeau seul 856), Braillard + Jumeau 1 100, Page + Jumeau + Seigneur 1 570. Fort, sous Dragon + Jumeau + Mage (1 904).
- En campagne le lanceur profite toujours du Fion : le Braillard n'y sert à rien. À exclure du tirage de campagne, comme le Voleur.
- L'équilibrage de la campagne (`scripts/simulate-campaign.mjs`) n'a pas été relancé. Le plus sûr : exclure les nouveaux dés de la campagne au premier lot.

**Limites des chiffres**
- 2 joueurs, 6 dés, objectif 4 000 seulement. À 5 dés, Funambule et Parieur se déclenchent plus souvent ; non mesuré.
- Les politiques de jeu sont des heuristiques. Une paire peut être un peu meilleure avec un joueur plus fin (le Trèfle est passé de 58 % à 74 % rien qu'en le jouant bien).
- La « synergie » en points de victoire dépend du panel d'adversaires ; les écarts de moins de 1 point ne sont pas significatifs.

## 6. Plan d'implémentation (non réalisé)

**Fichiers à toucher**
1. `js/powers.js`
   - entrées dans `POWERS` et `POWER_DIE` ;
   - `readings` : cas `page` (il lui faut les faces des autres dés pipés de la sélection, donc un paramètre de plus) et `pelerin` ;
   - `evaluate` : validité du Pèlerin (dans une suite, face unique) ;
   - `scorePowered` : un troisième paramètre optionnel pour le Complice (+150 par étiquette « → »), afin que le meilleur choix en tienne compte ;
   - constantes exportées : `HOT_BONUS`, `TIGHTROPE`, `ACCOMPLICE`.
   - Le code de référence est dans `engine-next.mjs`.
2. `js/game.js`
   - `bankGain` et `keepAndReroll` : +200 du Funambule quand `turn.diceLeft <= 3`, +300 du Parieur quand la sélection vide la main (à côté du bonus de l'Usurier) ;
   - `playPower` et `togglePower` : noter `turn.changed` (couleur du dé changé), remis à zéro au lancer suivant ;
   - Fion : si le Braillard est en main, `fion` et `fionWrong` refusent un autre joueur que le lanceur ; avec les dés de l'app, le Fion du lanceur peut être proposé d'office.
3. `js/power-events.js` : entrées `AUTO` pour Page et Pèlerin (étiquettes), Complice (ligne de score), et notes pour Parieur, Funambule, Braillard à partir de `game.last`.
4. `js/ui/power-icons.js` : six icônes (gobelet, loup, bonnet à plume, coquille, cloche, corde). `js/ui/rules.js`, `js/ui/draft.js` et `js/dice-styles.js` lisent `POWERS` et `POWER_DIE` : rien à changer.
5. `js/bot.js` : voir plus bas.
6. `js/campaign/engine.js` : filtre des dés exclus de la campagne, aux deux appels de `drawPowers`.
7. `sw.js` et numéro de version, pour forcer la mise à jour avant une table à distance.

**Tests à ajouter ou à mettre à jour**
- `tests/powers.test.js` : un test par dé (les cas d'école sont déjà écrits en bas de `verify-engine.mjs`), Parieur et Funambule sur `bankGain`, Complice avec le Héraut puis avec le Mage.
- `tests/fion.test.js` : Braillard en main, un autre joueur ne peut pas crier ; Braillard déjà mis de côté, règle normale.
- `tests/draft-die.test.js` : il affirme « 7 par matière ». `tests/power-events.test.js` : il affirme « les 21 pouvoirs » et exige une note par pouvoir automatique.
- `tests/bot.test.js` : des bots finissent une partie avec chaque nouveau dé ; le bot garde le Trèfle ou le Braillard en main quand c'est mieux.
- `tests/compat.test.js` : un état portant un nouveau pouvoir, vu par l'ancien moteur.
- `tests/campaign.test.js` : les dés exclus ne sortent pas.
- `scripts/simulate-powers.mjs` : y porter les nouveaux dés pour que `npm run simulate` reste la référence.

**Comment le bot apprend les synergies**
- En jeu, `plan()` note déjà chaque choix avec `scorePowered` : Page, Pèlerin et Complice sont donc vus sans rien faire. Il manque une valeur pour les dés qui restent en main. Ajouter à `REROLL_WORTH[next]` un terme `handBonus(state, reste)`, repris de `adjOf` dans `sim-core.mjs` : Parieur (+300 si la main se vide, +100 à un dé), Funambule (+200 × chance de marquer à 3 dés ou moins), Braillard (+300 s'il reste dans les 3 derniers dés).
- Seuils : relancer toujours si le Trèfle reste en main ; relancer à 3 dés avec le Braillard ; Funambule et Parieur relèvent le seuil d'encaissement comme dans `playTurn`.
- Pouvoirs à jouer : avec le Complice, sortir le Héraut ou le Tricheur dès que le dé changé sera gardé.
- Au tirage, `draftMove` garde les 3 plus rares. Ajouter une petite table de paires (les 8 à 10 synergies de la section 4, avec leur valeur) et noter une carte par son rang de rareté plus le bonus des paires qu'elle forme avec les cartes déjà gardées. Les bots formeront alors Trèfle + Funambule ou Mage + Complice quand le tirage les offre.

**Ordre conseillé** : Pèlerin et Page (barème pur, aucun état nouveau), puis Parieur et Funambule (encaissement), puis Braillard (Fion), enfin Complice (champ de tour, le plus délicat). Relancer `./launch.sh` après chaque réglage de chiffre.

## Fichiers du dossier

- `engine-next.mjs` : barème étendu et chiffres des nouveaux dés (`PARAMS`, surchargeable par `SYN_PARAMS='{"FUN":150}'`).
- `sim-core.mjs` : simulateur (tour, partie, tirage, panel).
- `verify-engine.mjs`, `validate-real.mjs` : contrôles de fidélité.
- `batch.mjs`, `launch.sh`, `report.mjs` : campagnes et tableaux ; `lab.mjs` : essai rapide d'une main ; `extras.mjs`, `draft-odds.mjs` : mesures fines.
- `results/` : sorties brutes (`report-v4.txt`, `report-v4-long.txt`, `extras.txt`, `draft-odds.txt`, fichiers JSON). Les fichiers `v3` sont le passage précédent, avec le Page limité aux 1.
