# Équilibrage des modes solo : l’Ossuaire et la Campagne

Tout vient de simulations (bots) : aucune partie jouée à la main. À relire si une règle ou un chiffre change.

## Relancer les mesures

```
node scripts/balance-ossuaire.mjs                                    malin, moyen, forges et naïf, cercle 0, 400 descentes
node scripts/balance-ossuaire.mjs moyen n=2000 graine=990000         un joueur, plus de descentes
node scripts/balance-ossuaire.mjs malin moyen n=1000 graine=990000 cercles=0-8
node scripts/balance-ossuaire.mjs malin moyen n=1000 parchemin=survie (ou brutalite, tactique)
node scripts/balance-ossuaire.mjs malin moyen n=600 heritage=forgeron
node scripts/balance-ossuaire.mjs carriere bot=moyen n=20 max=40     rythme de la Chapelle
node scripts/simulate-campaign.mjs runs=160 n=1 bot=debutant graine=5001   la Campagne (options en tête du script)
```

Compter 15 à 20 s pour 1000 descentes sur un processus. Mêmes graines, mêmes résultats. Marges à 95 %.

## L’Ossuaire (décembre 2026)

**Joueurs simulés** (`scripts/ossuaire-bots.mjs`) :

- **malin** : calcule chaque relance, choisit ses achats et sa route ;
- **moyen** : mêmes achats, mais joue ses dés comme un humain (seuil d’encaissement, pas de calcul exact) ; il
  alterne les parchemins ;
- **forges** : le moyen, qui vise les forges et n’y grave que des 1 ;
- **naïf** : garde tout, encaisse au même seuil, achète au hasard.

**Avant / après** (2000 descentes par case, cercle 0 ; avant : graines 950000 ; après : graines 990000, jamais vues
pendant le réglage) :

| Joueur | Avant | Après | Cible |
|---|---|---|---|
| malin | 40,4 ± 2,2 % | **47,9 ± 2,2 %** | 35 à 50 % |
| moyen | 16,1 ± 1,6 % | **19,4 ± 1,7 %** | 20 à 28 % (au bord ; 21,6 % sur les graines de réglage) |
| forges | 58,7 ± 2,2 % | **24,2 ± 1,9 %** | dix points au plus au-dessus du moyen (+4,8) |
| moyen qui vise les forges sans n’y graver que des 1 | 44,4 ± 2,2 % | **30,6 ± 2,0 %** | idem (+11,2, un peu au-dessus) |

**Cercles** (1000 descentes par case, 2000 au cercle 0, graines 990000) :

| Cercle | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| malin | 47,9 | 38,3 | 28,3 | 24,5 | 20,6 | 18,6 | 14,3 | 12,9 | 4,8 |
| moyen | 19,4 | 17,4 | 12,8 | 8,9 | 7,4 | 8,4 | 6,0 | 4,4 | 0,8 |

Le malin baisse à chaque cercle. Pour le moyen, les cercles 4 et 5 ne se distinguent pas (marge ± 1,7).

**Parchemins**, un seul type lu pendant toute la descente (1000 descentes, malin / moyen) :

| Parchemin | Avant | Après |
|---|---|---|
| Survie | 37,9 / 14,4 | 34,1 / 14,3 |
| Brutalité | 12,9 / 3,0 | 24,2 / 7,8 |
| Tactique | 5,2 / 1,4 | 28,6 / 10,4 |

Les mélanger reste le meilleur choix, Survie le plus sûr des trois.

**Héritages** (600 descentes, malin / moyen, marges de 2 à 4 points) :

| Héritage | Avant | Après |
|---|---|---|
| Fossoyeur | 39,2 / 17,8 | 47,9 / 19,4 |
| Apothicaire | 34,3 / 15,3 | 36,7 / 16,3 |
| Parieur | 46,2 / 20,2 | 52,5 / 23,0 |
| Usurier | 46,8 / 22,7 | 51,5 / 21,2 |
| Forgeron | 46,5 / 20,8 | 51,2 / 26,0 |
| Flagellant | 29,3 / 9,8 | 25,0 / 6,7 |

Le Flagellant était déjà le plus faible ; il n’a pas été retouché.

**Chapelle** (20 carrières de 40 descentes, en descentes jouées, médiane) : premier déblocage après 1, première
victoire après 2 (malin) ou 3 (moyen), la moitié des déblocages après 12 ou 16.

### Réglages et pourquoi

- **Forge : 2 gravures par visite**, face ou trait (`FORGE_USES`, core/run.js). Sans limite, un joueur moyen
  regravait tous ses dés en 1. Écart au joueur moyen selon le budget : +9 points à 2, +17 à 3. Limiter les seules
  faces à 2 donnait aussi un bon écart, mais deux compteurs à l’écran ; un seul budget se lit mieux.
- **Brutalité : +1 mult** au lieu de +0,5 (`BRUTALITE_MULT`). **Tactique : +200 points de départ à chaque tour**, en
  plus de sa Grâce (`TACTIQUE_POINTS`). Ces deux parchemins étaient des pièges.
- **L’Abbé des eaux** : 66 250 → 46 000 PV, garde 3850 → 2700, attaque 17 → 14, rage 4 → 3. **L’Organiste** :
  80 600 → 62 000 PV, bouclier 6100 → 4000, attaque 18 → 15, rage 3 → 2. C’étaient les deux murs du joueur moyen.
- Autres boss, un peu moins de PV : tier 1 autour de 19 300, tier 2 de 52 000 à 59 000, tier 3 de 72 000 à 79 000.
- Presque toutes les attaques des tiers 2 à 4 perdent 1 : sans les forges, tout le monde avait perdu de la marge.
- **Celui-d’en-bas** : 86 000 → 89 000 PV, pour garder le malin sous 50 %.

Une descente commencée avant ces réglages continue : ses ennemis à venir prennent les nouvelles valeurs, et une
forge où l’on a déjà gravé garde son compte : après deux gravures ou plus, elle est épuisée.

## La Campagne (décembre 2026)

**Le défaut** : seul, l’héritier repartait au niveau 1 devant le même boss, et n’en sortait plus. **Les réglages** :

- l’héritier reprend au niveau du mort moins 1 (au moins 1), et choisit les talents de ses niveaux ;
- une défaite contre un boss rapporte 60 XP à chacun (`HALT.xp`, campaign/data.js) et ouvre une **halte** : la
  taverne, où la première cicatrice est recousue sans payer.

`simulate-campaign.mjs` ; « bloquée » : plus de 40 défaites. Avant : 160 campagnes, graine 2001. Après : graines 11001,
22001 et 33001, jamais vues pendant le réglage, 400 campagnes chacune seul, 300 à deux (rusé : 160, graine 5001).

| Compagnie | | Avant | Après |
|---|---|---|---|
| Seul, débutant | bloquées | 22 sur 160 (14 %) | **1 sur 1200** (0,1 %) |
| | défaites par campagne | 8,9 | 2,5 |
| | combats perdus | 48,6 % | 20,7 ± 0,7 % |
| | morts par campagne | 2,56 | 0,07 |
| Seul, rusé | bloquées / défaites | 0 / 0,59 | 0 / 0,7 |
| À deux, débutants | bloquées / défaites | 5 sur 40 (graine 1) | 1 sur 900 / 0,8 |

- Le mode n’est pas devenu trivial : seul, un débutant perd encore contre la sorcière 38 % de ses combats, contre le
  dragon 35 %, contre le roi mort 40 %.
- Un débutant qui ne va jamais à la taverne (`route=combat`) reste bloqué 3 à 4 fois sur 160.
- **Contrepartie** : la mort définitive devient rare quand on joue seul.
- **Accepté** : perdre exprès, encore et encore, contre un boss rapporte de l’expérience sans limite (seul, une vingtaine
  de défaites mènent au niveau 7). C’est long, environ 200 tours sans rien marquer, et la campagne se finit déjà presque
  toujours sans cela ; plafonner cette expérience renverrait dans l’impasse les campagnes enlisées qu’elle débloque.
- Variantes écartées (80 campagnes, bloquées) : niveau moins 1 seul 8 ; 60 XP sans cicatrice offerte 1 ; cicatrice
  offerte sans XP 1 ; 30 XP et cicatrice offerte 4. Le réglage retenu est aussi le seul qui sort les campagnes déjà
  enlisées (héros de niveau 1 devant le Dragon : 75 à 83 % finies, 0 % avant ; `depart=3`).

---

# Historique : équilibrage du prototype (TypeScript)

Ce qui suit décrit la mise au point du prototype, avant le portage dans DiceKdc. Les commandes `npm run balance`,
`npm run simulate`, les fichiers `.ts` et `docs/balance-data` n’existent pas dans ce dépôt, et les chiffres ne sont
plus ceux du jeu.

## Résumé : cibles et résultat

Mesure finale : 2000 runs par point, graines fixes. AVANT = contenu d’origine mesuré avec les mêmes bots
et les mêmes graines.

| Cible | AVANT | APRÈS | Tenue ? |
|---|---|---|---|
| Malin, cercle 0 : 35–50 % de victoires | 85.7 % | **41.1 %** | oui |
| Malin : baisse régulière jusqu’à 3–8 % au cercle 8 | 85.7 → 26.3 % (le cercle 1 est plus facile que le 0, les cercles 2 et 3 presque égaux) | **41.1 → 3.8 %**, chaque cercle plus dur que le précédent | oui |
| Naïf, cercle 0 : 5–15 % | 0.1 % | **0.0 %** | **non** (voir « Écarts restants ») |
| Héritages à ±7 points de la moyenne du malin | écart max à la moyenne 12.8 points | **5.2 points** | oui |
| Aucun dé au-dessus de +12 points | vipère +12.7 | **Dé du devin +14.3** (non modifié) | **non, de peu** |
| Aucun trait au-dessus de +12 points | venin +8.9 (avec un contenu bien plus facile) | **venin +23.3, écorché +16.6** | **non** (règle du moteur) |
| Aucune relique au-dessus de +15 points | aucune (max +13.5) | **aucune** (max +13.9) | oui |
| Aucune relique sous +1 point | 8 reliques | **9 reliques** (5 entre 0 et +1, 4 négatives dans le bruit) | **non** |
| 100 % des déblocages en 25–40 runs | 7 runs | **31 runs** (médiane, carrières de 24 à 40) | oui |
| Combats normaux 2–4 tours | 2.0–2.3 | **2.2–3.5** | oui |
| Élites 4–6 tours | 2.9–4.0 | **5.1–6.4** (tiers 3 et 4 : 6.1 et 6.4) | presque |
| Boss 6–9 tours | 3.5–6.4 | **6.7–8.6** | oui |

## Retouches après la mesure (moteur et contenu, 600 runs par point)

Faites après la mesure à 2000 runs ci-dessous : la zone « Mesures » ne les reflète pas tant que
`npm run balance -- --runs=2000` n'a pas été relancé.

- **Poison** : 2 % → **1,5 %** des PV max par charge (`POISON_PCT`, exporté et repris par l'UI et le bot).
- **Trait venin** : une fois par tour et par dé.
- **Calice noir** : ×1,5 / ×2 à 6 poison → **×1,3 / ×1,6 à 8 poison**. C'est lui qui faisait du venin
  un moteur de mult permanent.
- **Trait écorché** : ×2 points et −2 PV → **×1,5 points et −3 PV** (cumulatif, jamais sous 1 PV).
- **Dé du devin** : faces ★,1,2,3,4,5 → **★,1,2,3,4,4**, prix 16.
- **Dé du supplicié** : faces 2,3,4,5,6,6 → **1,3,4,5,6,6**. **Dé écorché** : prix 8 → 6.

Résultats (600 runs, bruit d'environ ±4 points) :

| | Avant retouches | Après |
|---|---|---|
| Trait venin | +26.5 | **+16.0** (toujours au-dessus de +12 : c'est l'archétype poison, le plus cher à la forge) |
| Trait écorché | +16.6 | **+1.5** |
| Dé du devin | +16.5 | **+8.3** |
| Dé du supplicié | −4.0 | **+2.0** |
| Malin, cercles 0 → 8 | 38.0 … 2.8 | **38.5 … 2.7** (inchangé) |
| Naïf, cercle 0 | 0.0 | **0.0** (inchangé, voir « Écarts restants ») |


## Méthode

**Deux bots** (`scripts/bots.ts`) jouent la run complète avec le vrai moteur (`src/core`) :

- **naïf** : la politique de `scripts/simulate.ts`, recopiée telle quelle. Elle garde tout ce qui marque,
  encaisse dès un seuil fixe, achète au hasard et suit le premier chemin. Contrôle : sur 300 runs, mêmes
  chiffres que `npm run simulate`. Dans `balance`, il choisit le biome suivant selon la graine, comme
  `simulate --varie`.
- **malin** : à chaque lancer, il passe en revue tous les ensembles de dés gardables. Il estime les dégâts
  de l’encaissement : traits, règle du biome, reliques (sur des copies), vitrail, armure et esquive. Il
  compare avec l’espérance d’une relance : probabilité de Farkle, exacte jusqu’à 4 dés, sinon par
  Monte-Carlo à graine fixe. Il tient compte de la grâce, du coup mortel au tour ennemi et du coût d’un
  Farkle en PV. Hors combat, il gère les runes, les fioles, le chemin (estimation PV et or), le biome, la
  boutique, la forge et les grimoires (valeur estimée de chaque offre), les évènements (copies de la run
  évaluées), les coffres maudits et le tripot (mise jouée sur 10 copies). Parchemins : il prend toujours
  Survie quand elle est proposée. Mesure faite en cours d’équilibrage : Survie donne 75 % au cercle 0,
  Brutalité 47 %, Tactique 24 %.

**Mesures** :

- *a. Difficulté* : victoires et progression par cercle, Fossoyeur. Durée des combats et lieux de mort au
  cercle 0.
- *b. Progression* : 8 carrières du malin depuis une méta vierge. Il achète les déblocages du moins cher
  au plus cher dès que possible, alterne les héritages et joue au plus haut cercle ouvert.
- *c. Dés* :
  - Un tour isolé : 5 Dés d’os plus le dé testé, politique malin, sans ennemi ; mesure les dégâts, le
    Farkle au premier lancer et les combinaisons.
  - Une run complète où le dé remplace un Dé d’os au départ.
  - Les traits sont mesurés de la même façon, incrustés sur un Dé d’os.
- *d. Reliques* : la relique est donnée au départ dans un emplacement **en plus**, et le bot ne la vend
  jamais. On mesure donc sa valeur propre, pas le coût d’un emplacement.
- *e. Héritages* : victoires au cercle 0, malin et naïf.

**Graines et bruit** :

- Chaque section a ses graines fixes, identiques pour toutes les variantes (nombres aléatoires communs).
- Le rapport annonce ±2.2 points (95 %) sur un écart à 2000 runs.
- En pratique, entre trois mesures successives séparées par de petits changements ailleurs, un même dé
  a bougé de ±3 points (devin : +8.8, +11.9, +14.3), parce que le bot s’adapte au reste du contenu.
- Il faut donc lire un écart à ±3 points près.

**AVANT** : copie de `src/content/` prise avant toute modification, mesurée à la fin avec la version
finale des bots, 2000 runs. Les deux colonnes viennent du même bot. Ses premières mesures (bot qui
préférait Brutalité) donnaient 57 % au cercle 0 au lieu de 85.7 %.

## Mesures

<!-- AUTO:DEBUT (généré par npm run balance, ne pas éditer à la main) -->

_Mesure du 2026-12-18 20:34 : 2000 runs par point, 12000 tours isolés par dé ; colonnes « avant → après » : référence du 2026-12-18 19:38._

### a. Difficulté par cercle

| Cercle | Malin : victoires | Malin : atteint le Puits | Naïf : victoires | Naïf : atteint le biome 2 |
|---|---|---|---|---|
| 0 | 85.7 → **41.1** % | 96.5 → **80.6** % | 0.1 → **0.0** % | 64.3 → **51.5** % |
| 1 | 89.9 → **36.9** % | 97.3 → **77.3** % | 0.3 → **0.0** % | 64.2 → **51.5** % |
| 2 | 85.5 → **29.8** % | 95.5 → **68.0** % | 0.3 → **0.0** % | 52.3 → **41.0** % |
| 3 | 83.8 → **26.1** % | 94.5 → **63.6** % | 0.3 → **0.0** % | 52.3 → **30.8** % |
| 4 | 67.5 → **19.4** % | 85.8 → **48.1** % | 0.1 → **0.0** % | 38.2 → **26.2** % |
| 5 | 55.6 → **15.0** % | 75.0 → **28.6** % | 0.0 → **0.0** % | 25.4 → **14.6** % |
| 6 | 49.3 → **12.2** % | 65.3 → **23.1** % | 0.0 → **0.0** % | 22.3 → **10.7** % |
| 7 | 41.0 → **9.4** % | 49.1 → **18.8** % | 0.0 → **0.0** % | 12.6 → **9.6** % |
| 8 | 26.3 → **3.8** % | 33.0 → **8.8** % | 0.0 → **0.0** % | 6.3 → **5.5** % |

**Durée des combats, bot malin, cercle 0** (tours moyens · PV perdus moyens · taux de mort) :

| Tier | Normal | Élite | Boss |
|---|---|---|---|
| 1 | 2.0 t → **2.2 t · 2.5 PV · 0.0 %** | 3.7 t → **5.1 t · 10.4 PV · 0.0 %** | 3.5 t → **6.7 t · 24.8 PV · 1.6 %** |
| 2 | 2.0 t → **2.7 t · 8.7 PV · 0.0 %** | 2.9 t → **5.7 t · 26.4 PV · 0.9 %** | 3.5 t → **7.6 t · 46.8 PV · 8.7 %** |
| 3 | 2.1 t → **3.2 t · 15.8 PV · 0.0 %** | 3.6 t → **6.1 t · 44.2 PV · 4.0 %** | 5.0 t → **8.0 t · 58.6 PV · 8.8 %** |
| 4 | 2.3 t → **3.5 t · 36.9 PV · 0.0 %** | 4.0 t → **6.4 t · 71.3 PV · 3.9 %** | 6.4 t → **8.6 t · 117.9 PV · 45.6 %** |

**Où meurt le bot malin (cercle 0)** :

| Biome | Arrivées | Morts | Taux |
|---|---|---|---|
| Catacombes | 2000 | 33 | 1.1 % → 1.6 % |
| Égouts de la Lèpre | 758 | 10 | 0.6 % → 1.3 % |
| Scriptorium noyé | 1209 | 167 | 0.9 % → 13.8 % |
| Clocher des Pendus | 41 | 4 | 0.0 % → 9.8 % |
| Forteresse de Sel | 1381 | 78 | 0.7 % → 5.6 % |
| Cathédrale engloutie | 368 | 96 | 5.0 % → 26.1 % |
| Le Puits | 1612 | 789 | 11.2 % → 48.9 % |

Tueurs principaux (malin, cercle 0) : Celui-d’en-bas 689, L’Abbé des eaux 166, L’Organiste des profondeurs 85, La Reine de sel 67, La Sentinelle du fond 60, La Mère des eaux mortes 40, Le Roi des os 33, Le Maître saunier 10.

Crashs et blocages sur toutes les runs mesurées : 0.

### e. Héritages (cercle 0)

| Héritage | Malin : victoires | Naïf : victoires |
|---|---|---|
| Le Fossoyeur | 85.7 → **41.1** % | 0.1 → **0.0** % |
| L’Apothicaire | 98.1 → **42.9** % | 2.1 → **0.0** % |
| Le Parieur | 96.5 → **49.1** % | 4.7 → **0.0** % |
| L’Usurier | 77.3 → **51.5** % | 0.1 → **0.1** % |
| Le Forgeron | 88.2 → **50.4** % | 0.8 → **0.0** % |
| Le Flagellant | 95.0 → **43.2** % | 0.9 → **0.0** % |

Écart max entre héritages (malin) : 10.4 points ; plus grand écart à la moyenne : 5.2 points.

### c. Dés

Tour isolé de référence (6 Dés d’os, politique du bot malin, sans ennemi) : 1 968 dégâts moyens, Farkle au premier lancer 2.3 %, tour perdu 18.7 %.

Run de référence (bot malin, Fossoyeur, cercle 0) : 45.9 % de victoires. Marge d’erreur d’un écart (95 %) : environ ±2.2 points.

| Dé | Rareté | Prix | Dégâts / tour (5 os + ce dé) | Écart vs 6 os | Farkle 1er lancer | Tour perdu | Combinaison la plus fréquente | Victoires (malin) | Écart | Écart / or |
|---|---|---|---|---|---|---|---|---|---|---|
| Dé du devin | rare | 15 | 3 197 | +62.5 % | 1.7 % | 14.6 % | one (106.8 %) | 60.1 % | +3.3 → **+14.3** | 0.95 |
| Dé du parieur | uncommon | 10 | 2 170 | +10.2 % | 1.8 % | 18.3 % | one (137.0 %) | 55.0 % | +2.1 → **+9.2** | 0.92 |
| Dé de vipère | rare | 15 | 1 823 | -7.4 % | 2.9 % | 20.3 % | one (87.2 %) | 52.2 % | +12.7 → **+6.4** | 0.42 |
| Dé du supplicié | rare | 15 | 3 015 | +53.2 % | 2.9 % | 19.0 % | one (85.8 %) | 50.4 % | +8.7 → **+4.5** | 0.30 |
| Dé écorché | uncommon | 8 | 2 759 | +40.2 % | 3.5 % | 19.0 % | one (87.5 %) | 50.3 % | +6.8 → **+4.4** | 0.56 |
| Dé de pierre tombale | uncommon | 8 | 2 152 | +9.3 % | 1.6 % | 16.7 % | one (127.5 %) | 50.1 % | +3.1 → **+4.3** | 0.54 |
| Dé du bouffon | rare | 14 | 3 082 | +56.6 % | 2.3 % | 16.9 % | one (93.0 %) | 49.1 % | +3.6 → **+3.3** | 0.23 |
| Dé plombé | common | 5 | 2 262 | +14.9 % | 1.1 % | 15.7 % | one (134.5 %) | 48.9 % | -0.4 → **+3.0** | 0.60 |
| Dé de ciguë | uncommon | 10 | 1 739 | -11.6 % | 3.4 % | 19.5 % | one (89.6 %) | 48.4 % | +9.0 → **+2.5** | 0.25 |
| Dé de givre | common | 7 | 1 968 | +0.0 % | 2.3 % | 18.7 % | one (109.3 %) | 48.3 % | +2.3 → **+2.4** | 0.35 |
| Dé de cloche | common | 7 | 2 704 | +37.4 % | 2.3 % | 17.9 % | one (104.0 %) | 47.4 % | +0.3 → **+1.5** | 0.22 |
| Dé du fou | rare | 14 | 2 861 | +45.4 % | 2.9 % | 18.5 % | one (88.0 %) | 46.8 % | +7.1 → **+0.9** | 0.06 |
| Dé du bourreau | uncommon | 8 | 1 798 | -8.7 % | 3.1 % | 20.9 % | one (90.4 %) | 46.7 % | +0.7 → **+0.9** | 0.11 |
| Dé des jumeaux | uncommon | 8 | 2 250 | +14.3 % | 1.0 % | 16.4 % | one (129.9 %) | 46.3 % | +0.8 → **+0.4** | 0.06 |
| Dé du charognard | uncommon | 7 | 1 750 | -11.1 % | 3.6 % | 19.5 % | one (88.1 %) | 46.2 % | +0.1 → **+0.4** | 0.05 |
| Dé saignant | common | 6 | 1 968 | +0.0 % | 2.3 % | 18.7 % | one (109.3 %) | 45.7 % | +1.2 → **-0.1** | -0.02 |
| Dé de reliquaire | uncommon | 9 | 2 071 | +5.3 % | 1.7 % | 16.3 % | one (128.7 %) | 45.6 % | -0.4 → **-0.2** | -0.02 |
| Dé des deux tours | uncommon | 10 | 1 642 | -16.6 % | 3.6 % | 18.7 % | one (88.2 %) | 45.6 % | -0.4 → **-0.3** | -0.03 |
| Dé de rosace | rare | 14 | 3 268 | +66.1 % | 1.1 % | 16.8 % | one (114.6 %) | 45.5 % | +0.8 → **-0.3** | -0.02 |
| Dé de bouclier | common | 6 | 1 968 | +0.0 % | 2.3 % | 18.7 % | one (109.3 %) | 45.0 % | +0.7 → **-0.8** | -0.13 |
| Dé de vitrail | uncommon | 10 | 2 854 | +45.0 % | 2.3 % | 18.7 % | one (103.9 %) | 45.0 % | -0.5 → **-0.8** | -0.08 |
| Dé de dîme | common | 6 | 2 152 | +9.3 % | 1.6 % | 16.7 % | one (127.5 %) | 44.9 % | -1.2 → **-1.0** | -0.16 |
| Dé de lune | uncommon | 9 | 3 243 | +64.8 % | 1.0 % | 16.6 % | one (130.0 %) | 44.9 % | -1.7 → **-1.0** | -0.11 |
| Dé de l’usurier | uncommon | 9 | 2 171 | +10.3 % | 1.6 % | 16.7 % | one (127.5 %) | 44.6 % | -0.0 → **-1.2** | -0.13 |
| Dé de l’arpenteur | common | 5 | 1 928 | -2.1 % | 2.3 % | 17.9 % | one (98.3 %) | 43.5 % | +2.4 → **-2.3** | -0.46 |
| Dé du chanoine | uncommon | 11 | 2 525 | +28.3 % | 0.6 % | 12.8 % | one (139.1 %) | 43.5 % | +0.2 → **-2.4** | -0.21 |
| Dé de braise | common | 5 | 2 071 | +5.2 % | 2.3 % | 17.8 % | one (102.8 %) | 43.4 % | -1.7 → **-2.5** | -0.49 |
| Dé du changeur | common | 5 | 2 029 | +3.1 % | 1.8 % | 17.6 % | one (104.8 %) | 42.5 % | +0.7 → **-3.4** | -0.68 |
| Dé de l’échelle | common | 5 | 1 851 | -5.9 % | 2.9 % | 20.4 % | one (102.4 %) | 42.1 % | -1.0 → **-3.7** | -0.74 |

**Traits** (incrusté sur un Dé d’os de départ) :

| Trait | Prix forge | Dégâts / tour | Écart vs 6 os | Victoires (malin) | Écart | Écart / or |
|---|---|---|---|---|---|---|
| Ardent | 8 | 2 071 | +5.2 % | 43.4 % | -1.8 → **-2.5** | -0.31 |
| Vitrail | 14 | 2 854 | +45.0 % | 45.0 % | -0.3 → **-0.8** | -0.06 |
| Doré | 9 | 1 968 | +0.0 % | 43.8 % | -1.3 → **-2.1** | -0.23 |
| Sanglant | 9 | 1 968 | +0.0 % | 45.7 % | +1.3 → **-0.1** | -0.02 |
| Pierre | 8 | 1 968 | +0.0 % | 44.9 % | +0.5 → **-1.0** | -0.13 |
| Écho | 12 | 2 704 | +37.4 % | 47.3 % | +0.4 → **+1.4** | 0.12 |
| Lunaire | 11 | 2 751 | +39.8 % | 41.9 % | -0.5 → **-4.0** | -0.36 |
| Givre | 10 | 1 968 | +0.0 % | 48.0 % | +2.2 → **+2.1** | 0.21 |
| Venin | 30 | 1 968 | +0.0 % | 69.2 % | +8.9 → **+23.3** | 0.78 |
| Écorché | 22 | 3 261 | +65.7 % | 62.5 % | +6.6 → **+16.6** | 0.75 |

### d. Reliques (données au départ, bot malin, cercle 0)

Repères : trop forte si l’écart dépasse +15 points, inutile sous +1 point (marge d’erreur ±2.2).

| Relique | Rareté | Prix | Victoires | Écart | Verdict |
|---|---|---|---|---|---|
| Glas | rare | 13 | 59.7 % | +6.3 → **+13.9** | ok |
| Balance du changeur | uncommon | 9 | 58.7 % | +12.9 → **+12.9** | ok |
| Lancette de saignée | uncommon | 8 | 58.7 % | +13.0 → **+12.9** | ok |
| Ostensoir | rare | 15 | 58.7 % | +12.2 → **+12.9** | ok |
| Crâne fêlé | common | 6 | 58.5 % | +7.8 → **+12.7** | ok |
| Rondache de chêne | common | 6 | 58.5 % | +6.4 → **+12.6** | ok |
| Tambour de peau | uncommon | 9 | 57.9 % | +13.5 → **+12.0** | ok |
| Soufflet de forge | uncommon | 9 | 57.8 % | +13.2 → **+11.9** | ok |
| Couronne d’or fondu | rare | 13 | 57.1 % | +9.7 → **+11.3** | ok |
| Herbier noir | common | 5 | 56.5 % | +5.5 → **+10.6** | ok |
| Sablier de cave | common | 6 | 56.4 % | +5.1 → **+10.5** | ok |
| Clochette de lépreux | uncommon | 9 | 56.3 % | +5.3 → **+10.4** | ok |
| Fiole de venin | common | 6 | 56.0 % | +11.6 → **+10.2** | ok |
| Tison éternel | uncommon | 9 | 55.1 % | +8.4 → **+9.3** | ok |
| Corde de puits | common | 6 | 54.9 % | +5.3 → **+9.0** | ok |
| Écu cabossé | common | 6 | 54.6 % | +5.2 → **+8.8** | ok |
| Registre des morts | uncommon | 8 | 54.1 % | +8.3 → **+8.3** | ok |
| Grimoire rongé | uncommon | 10 | 54.0 % | +9.5 → **+8.1** | ok |
| Chapelet de phalanges | uncommon | 8 | 53.0 % | +12.2 → **+7.1** | ok |
| Clou de cercueil | common | 6 | 51.5 % | +3.6 → **+5.7** | ok |
| Pain noir | common | 5 | 50.9 % | +3.1 → **+5.0** | ok |
| Cotte trouée | uncommon | 8 | 50.8 % | +5.0 → **+4.9** | ok |
| Œil du borgne | rare | 14 | 50.8 % | +6.9 → **+4.9** | ok |
| Calice noir | rare | 13 | 50.7 % | +6.1 → **+4.9** | ok |
| Crâne bicéphale | rare | 13 | 50.7 % | +1.1 → **+4.9** | ok |
| Sac d’osselets | common | 5 | 49.8 % | +3.6 → **+3.9** | ok |
| Couronne du pendu | rare | 13 | 49.8 % | +2.5 → **+3.9** | ok |
| Main à cinq doigts | common | 5 | 49.5 % | +3.7 → **+3.6** | ok |
| Braise de l’âtre | uncommon | 9 | 49.5 % | +3.9 → **+3.6** | ok |
| Dent de rat | common | 5 | 48.6 % | +2.9 → **+2.8** | ok |
| Linceul propre | common | 5 | 48.6 % | +1.5 → **+2.8** | ok |
| Gants dépareillés | common | 6 | 48.0 % | +1.1 → **+2.1** | ok |
| Lanterne sourde | common | 6 | 47.3 % | -1.4 → **+1.4** | ok |
| Chandelier à deux branches | uncommon | 9 | 47.1 % | +0.2 → **+1.3** | ok |
| Bourse percée | common | 5 | 47.0 % | +1.9 → **+1.2** | ok |
| Suaire du saint | rare | 12 | 47.0 % | +2.5 → **+1.2** | ok |
| Stigmate | uncommon | 8 | 46.8 % | +0.5 → **+0.9** | faible |
| Mortier d’apothicaire | uncommon | 8 | 46.7 % | +2.4 → **+0.9** | faible |
| Chope ébréchée | common | 5 | 46.5 % | +2.0 → **+0.7** | faible |
| Sceau du marchand | uncommon | 8 | 46.5 % | +0.1 → **+0.7** | faible |
| Masque de bouffon | rare | 12 | 46.4 % | +0.3 → **+0.5** | faible |
| Escarcelle | common | 5 | 45.5 % | +1.9 → **-0.4** | faible |
| Compas de maçon | common | 5 | 44.7 % | -3.9 → **-1.1** | faible |
| Mèche courte | common | 5 | 43.4 % | -0.8 → **-2.5** | nuisible |
| Cœur de fournaise | rare | 14 | 43.3 % | -2.0 → **-2.6** | nuisible |

### b. Progression (carrières du bot malin, méta vierge)

8 carrières, 39 déblocages, achats du moins cher au plus cher dès que possible. Héritages joués à tour de rôle, au plus haut cercle ouvert.

| Mesure | Valeur (médiane des carrières) |
|---|---|
| Runs pour 25 % des déblocages | 2 → **7** |
| Runs pour 50 % des déblocages | 3 → **14** |
| Runs pour 75 % des déblocages | 6 → **23** |
| Runs pour 100 % des déblocages | 7 → **31** |
| Cendres déposées par run (moyenne) | 665.9 → **102.5** |
| Cercle ouvert après 50 runs (moyenne) | 8.0 → **8.0** |
| Victoires sur les 50 premières runs (moyenne) | 46.9 → **15.3** |
| Déblocages après 50 runs (moyenne) | 39.0 → **39.0** / 39 |


<!-- AUTO:FIN -->

## Ajustements et pourquoi

Tous les changements sont dans `src/content/`, rien dans `src/core/`.

**Ennemis (`enemies.ts`)**. AVANT, le malin gagnait 86 % des runs et les boss tombaient en 3–6 tours.
Les PV et les dégâts ont été multipliés par tier, à partir des valeurs d’origine. Gardes, soins et
boucliers de phase 2 suivent PV^0.75. Les PV sont arrondis à 50, les attaques à l’unité (minimum 1).

| Tier | PV normal | PV élite | PV boss | Dégâts |
|---|---|---|---|---|
| 1 | ×1.2 | ×1.5 | ×2.0 | ×0.4 |
| 2 | ×1.5 | ×1.9 | ×2.4 | ×0.65 |
| 3 | ×1.44 | ×1.46 | ×1.53 | ×0.88 |
| 4 (Puits) | ×1.19 | ×0.95 | ×0.86 | ×0.95 |

- Les PV montent et les dégâts baissent : les combats durent assez longtemps pour que le choix
  encaisser / relancer pèse, sans tuer plus vite.
- Cas particuliers :
  - Reine de sel : PV ×1.3, garde et soins ×0.42.
  - Lèpre-Mère : PV ×1.9, soins ×0.8, régénération 2 → 1.
  - Ces deux boss bloquaient des combats à plus de 60 tours.
  - Organiste ×1.3 et Père des pendus ×1.41 : le boss du Puits reste le plus coriace (test
    `world.test.ts`).
- Cendres ×0.35 (minimum 1) : 100 % des déblocages en 31 runs au lieu de 7.
- Ces multiplicateurs ont été appliqués par un script jetable, hors du dépôt. Ce tableau suffit à les
  refaire.

**Cercles (`cercles.ts`)**. AVANT, les cercles 1 à 3 étaient *plus faciles* que le cercle 0. Coût de
chaque contrainte seule, mesuré au cercle 0 (référence 46 %) :

| Contrainte | Victoires |
|---|---|
| Une élite de plus | +11 |
| 5 isolés interdits | +4 (bruit ou effet de bot) |
| +1 dégât | −3 |
| Boutique +20 % | −5 |
| Farkle 2 PV | −5 |
| PV +10 % | −7 |
| Farkle 4 PV | −11 |
| Une fiole de moins | −14 |

- « Une élite de plus » est retirée : plus d’élites veut dire plus de récompenses.
- Ordre retenu :
  1. Boutique +20 %
  2. PV +10 %
  3. +1 dégât
  4. Farkle 3 PV
  5. 5 isolés interdits
  6. +1 dégât (+2 au total)
  7. PV +5 %
  8. Une fiole de moins
- Un plafond d’intérêts a été essayé puis écarté. Il écraserait celui de l’Usurier, ce que
  `run.test.ts` interdit.

**Dés (`dice.ts`)**. La valeur d’un dé à effet vient surtout d’un as ou d’un 5, qui marquent seuls :
l’effet se déclenche alors presque à chaque tour.

- Ciguë : faces 1–6 → 2, 3, 4, 4, 6, 6. Commun 7 → peu commun 10.
- Vipère : 1, 1, 2, 5, 5, 6 → 2, 3, 4, 5, 6, 6. Peu commun 10 → rare 15.
- Supplicié : 1, 1, 1, 4, 6, 6 → 2, 3, 4, 5, 6, 6. Prix 14 → 15.
- Écorché : 1–6 → 2, 2, 3, 4, 6, 6.
- Fou : deux Jokers → un Joker (★, 2, 2, 4, 4, 6). Prix 16 → 14.
- Dés faibles : Plombé (1, 1, 2, 3, 5, 5), Dîme (1, 1, 3, 4, 5, 6), Braise 6 → 5 or.
- Parieur : prix 8 → 10.

**Traits (`traits.ts`)**. Incrustation venin 10 → 30, écorché 16 → 22. Leur force vient du moteur
(voir plus bas). Seul le prix restait réglable dans le contenu.

**Reliques (`relics.ts`)**. Les reliques de +mult valaient +12 à +25 points. Un +1 mult pèse lourd, car
le mult de base d’un encaissement est petit.

| Relique | AVANT | APRÈS |
|---|---|---|
| Tambour | +2 mult par encaissement | +0,5, max +1 |
| Tison | +1 mult par dés brûlants | +0,5, max +1 |
| Soufflet | +1 par dé à trait, sans plafond | +0,5, max +1 |
| Balance | +1 par 10 or, max +5 | +0,5 par 40 or, max +1 |
| Lancette | +1 par 10 PV manquants | +1 par 35 PV manquants |
| Chapelet | +1 par Farkle | +1 par 8 Farkles |
| Grimoire rongé | +2 par niveau | +0,5 par niveau |
| Sablier | +3 | +2 |
| Crâne fêlé | +3 | +2 |
| Registre | +30 points par combat | +10 |
| Ostensoir | ×1,2 par trait | ×1,05 par trait |
| Couronne d’or | ×1,5 dès 40 or | ×1,15 dès 50 or |
| Fiole de venin | +1 poison par encaissement | 1er encaissement, puis 1 sur 4 |

Reliques de niche relevées :

| Relique | AVANT | APRÈS |
|---|---|---|
| Compas | +250 | +500 |
| Lanterne | +4 mult | +6 mult |
| Suaire | ×1,5 | ×2 |
| Masque | ×1,5 | ×1,75 |
| Chandelier | +500 / +6 | +800 / +8 |
| Sceau | +2 or | +3 or |
| Stigmate | +4 | +5 |
| Bourse | +4 or | +6 or |
| Escarcelle | +1 or | +2 or |

Les descriptions affichent le compteur réel (« Encaissements : N », « Dés brûlants comptés : N ») et non
plus un mult calculé.

**Héritages (`heritages.ts`, descriptions dans `unlocks.ts`)**. AVANT, l’écart à la moyenne atteignait
11 points.

| Héritage | AVANT | APRÈS |
|---|---|---|
| Apothicaire | 2 Ciguës, −5 PV | 1 Ciguë, −10 PV |
| Parieur | 2 Dés du parieur + charognard, +1 mult de base, Farkle 3 PV | 1 Dé du parieur, Farkle 5 PV, pas de mult de base |
| Usurier | −10 PV, +12 or | 0 PV, +35 or |
| Forgeron | forge −30 % | forge −20 % |
| Flagellant | 2 saignants, −20 PV, +3 PV par encaissement | 1 saignant, −25 PV, +1 PV |

**Tests adaptés**, uniquement là où ils figeaient un chiffre modifié :

- `content.test.ts` :
  - Prix d’incrustation 8–16 → 8–30.
  - Valeurs attendues de Tison, Soufflet, Ostensoir, Stigmate et Sceau.
- `run.test.ts` :
  - « cercle 1 : une élite de plus » : le test injecte un cercle de test, puisque `extraElites`
    n’est plus utilisé par aucun cercle livré.
  - La fiole en moins passe du cercle 4 au cercle 8.
  - L’héritage Parieur est vérifié sur `bustDamage` au lieu de `baseMult`.

## Écarts restants (ce qui ne tient pas)

1. **Le naïf ne gagne jamais.** C’est une impossibilité de structure, pas un réglage manqué.
   - Le malin meurt surtout contre le boss du Puits (45 % des runs qui l’affrontent).
   - Tout Puits qui tue environ la moitié des runs du malin tue presque toutes celles du naïf.
   - Exemple mesuré sur un état intermédiaire du contenu : dégâts ennemis ×0.5 à PV égaux → naïf 11 %,
     malin 91 %.
   - Le naïf atteint le biome 2 dans 52 % des runs (`npm run simulate`) et meurt surtout au premier boss.
   - Un humain se situe entre les deux : seules les parties de Romain diront où.
2. **Venin et écorché, en trait, restent trop forts** (+23 et +17 points). Leur force vient de deux règles
   du moteur dans `src/core/combat.ts` :
   - le poison retire **2 % des PV max** par charge (`POISON_PCT`), ce qui croît avec les PV des boss ;
   - l’écorché **double** les points de la combinaison (`ECORCHE_COST` = 2 PV seulement).

   Les dés à venin ont été corrigés par leurs faces (vipère +6.4, ciguë +2.5). Un trait se pose sur
   n’importe quel dé, donc seules ces règles peuvent le corriger. Pistes, hors du périmètre « contenu
   seulement » :
   - poison à 1 % par charge, ou en points fixes par tier ;
   - écorché à ×1,5 ou 3 PV.
3. **Dé du devin à +14.3** (rare, 15 or), non modifié. Trois mesures successives : +8.8, +11.9, +14.3.
   Il prend de la valeur à mesure que le jeu durcit. Piste : 18 or, ou une face 5 → 4.
4. **9 reliques sous +1 point**. Ce sont des reliques conditionnelles :
   - suites (Compas, Suaire, Lanterne à +1.4) ;
   - Joker (Masque) ;
   - malédictions de run (Stigmate) ;
   - dés dorés (Sceau) ;
   - dés brûlants (Mèche, Fournaise) ;
   - Mortier, Chope, Escarcelle.

   Le bot rencontre rarement leur condition ou ne la cherche pas : il ne vise pas les suites ni les dés
   brûlants. Mèche et Fournaise, à −2.5, sont dans le bruit. Ces reliques ne peuvent pas faire perdre de
   dégâts : l’écart négatif vient sans doute de ce que le bot achète ensuite. Elles servent dans un build,
   ce que la mesure « une relique seule » ne voit pas.
5. **Élites des tiers 3–4 à 6.1–6.4 tours**, un peu au-dessus de 4–6.

## Limites : ce que les bots ne mesurent pas

- **Le ressenti** : tension d’un lancer, frustration d’un boss à 9 tours, lisibilité des effets, rythme.
- **Le joueur humain** :
  - le malin calcule mieux qu’un humain sur un lancer ;
  - il ne construit pas de build ciblé (suites, Jokers, dés brûlants) ;
  - il choisit toujours Survie.
  - Les valeurs des reliques et des dés reflètent *sa* façon de jouer.
- **Le tour isolé** ne voit ni le poison, ni les PV, ni l’or, ni la garde : la colonne « Dégâts / tour »
  vaut +0 % pour les dés venin, doré, saignant et pierre.
- **La progression** suppose un joueur qui achète les déblocages du moins cher au plus cher et ne fait
  que jouer au plus haut cercle.
- **Le bruit** : environ ±3 points sur tout écart. Un classement entre deux dés proches ne veut rien dire.

## À tester à la main (Romain)

Les points qui demandent l’œil ou la main ; aucun n’a été vérifié visuellement ici.

1. **Boss du Puits (Celui-d’en-bas)**, cercle 0, Fossoyeur :
   - environ 8–9 tours, et il tue 45 % des runs du malin qui l’atteignent ;
   - à vérifier : est-ce long ou tendu ? la phase 2 se lit-elle ?
2. **Premier boss de chaque biome du tier 2** (Lèpre-Mère, Abbé des eaux) : 7–8 tours. Est-ce trop long
   pour un deuxième biome ?
3. **Affichage des demi-mult** (« +0,5 mult ») dans le décompte d’encaissement, les infobulles de
   reliques et la boutique.
4. **Compteurs de reliques** : Fiole de venin, Tambour et Tison affichent un nombre d’encaissements ou de
   dés brûlants, plus un mult. La formulation est-elle claire ?
5. **Forge à 30 or pour le venin** : le prix se sent-il juste, ou est-il punitif face aux autres traits
   (8–14) ?
6. **Rythme de la Chapelle** : au cercle 0, environ 14 cendres pour une mort au biome 2, 85 pour une
   victoire (mesure intermédiaire, cendres inchangées depuis). Les
   premiers achats (15–40) restent-ils accessibles assez tôt ?
7. **Cercles 1 → 8** : chaque palier se sent-il comme une marche, en particulier la fiole en moins au
   cercle 8 ?
8. **Héritages** : Usurier (+35 or) et Parieur (1 seul Dé du parieur) gardent-ils leur identité ?
