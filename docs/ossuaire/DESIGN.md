# OSSUAIRE — prototype de rogue-lite de dés

Un jeu de Farkle (le jeu de dés traditionnel) transformé en campagne rogue-lite.
Trois inspirations, prises pour leurs mécaniques, jamais pour leurs noms/personnages/visuels :

- **Dungeon crawl rogue-lite (genre Dead Cells)** : biomes enchaînés avec embranchements,
  parchemins de stats (Brutalité / Tactique / Survie), monnaie de méta-progression (les
  **Cendres**) qu'on perd si on meurt avant de l'avoir déposée chez **le Passeur** entre deux biomes.
- **Deck-builder de combos (genre Balatro)** : chaque combinaison rapporte des **Points** et du
  **Mult** ; dégâts = Points × Mult. Des **Reliques** (jokers) modifient le calcul, certaines
  grandissent au fil du run. Des **Pages de grimoire** montent le niveau d'une combinaison.
  Boutique avec relance, intérêts sur l'or.
- **Farkle à dés spéciaux (genre KCD2)** : dés aux faces truquées (ex. `[1,1,2,3,5,6]`),
  traits spéciaux, dés achetables/forgeables. Noms et dés 100 % originaux.

Langue de l'interface : **français**.

---

## 1. Règles de Farkle (score de base)

On lance 6 dés. Après chaque lancer il faut mettre de côté **au moins un dé qui marque** ;
**tous** les dés mis de côté dans un même lancer doivent appartenir à une combinaison.
Ensuite : **Relancer** les dés restants, ou **Encaisser**. Si un lancer ne contient aucune
combinaison possible → **Farkle** (bust) : le tour est perdu (points et mult du tour à zéro).
Si les 6 dés ont été mis de côté → **Dés brûlants** : on relance les 6.

| Combinaison (`ComboKind`) | Nom FR            | Points de base            | Mult de base |
|---------------------------|-------------------|---------------------------|--------------|
| `one`                     | As                | 100                       | +0           |
| `five`                    | Cinq              | 50                        | +0           |
| `triple`                  | Brelan            | face×100 (brelan d'1 = 1000) | +1        |
| `quad`                    | Carré             | brelan ×2                 | +2           |
| `quint`                   | Cinq identiques   | brelan ×4                 | +3           |
| `sext`                    | Six identiques    | brelan ×8                 | +5           |
| `lowStraight`             | Petite suite 1-5  | 500                       | +2           |
| `highStraight`            | Grande suite 2-6  | 750                       | +2           |
| `fullStraight`            | Suite royale 1-6  | 1500                      | +4           |

- Face **0 = Joker (★)** : un dé dont la face est 0 vaut n'importe quelle valeur 1–6 ; le
  moteur choisit l'affectation qui maximise le score de la sélection.
- **Niveaux** (pages de grimoire) : chaque niveau au-delà de 1 ajoute `perLevelPoints` et
  `perLevelMult` à **chaque** occurrence de la combinaison (table `COMBOS` dans le contenu).

## 2. Couche combo (Balatro)

Pendant un tour, on accumule `turn.points` et `turn.mult`.
- Au début du tour : `turn.mult = 1 + brutalité` et `turn.points = 200 × tactique` (parchemins).
- Chaque combinaison mise de côté : `+points`, `+mult` (base + niveaux), puis traits des dés
  qui la composent, puis hooks `onCombo` des reliques (dans l'ordre des emplacements).
- À l'encaissement : hooks `onBank` des reliques, puis multiplicateurs `xmult` (multiplicatifs).
  **Dégâts = round(points × mult)**. Le bouclier de l'ennemi absorbe d'abord.
- Farkle : hooks `onBust`, le tour est perdu, l'ennemi joue.

Traits de dés (`DieTrait`), appliqués quand le dé fait partie d'une combinaison mise de côté :
- `ardent` : +50 points.
- `vitrail` : ×1.5 mult à l'encaissement (une fois par dé vitrail ayant marqué ce tour) ;
  1 chance sur 6 de se briser à la fin du combat s'il a marqué (remplacé par un Dé d'os).
- `dore` : +2 or.
- `sanglant` : soigne 2 PV.
- `pierre` : +3 Garde.

## 3. Combat

Tour par tour, l'ennemi joue après chaque tour du joueur (encaissement ou Farkle).
L'**intention** de l'ennemi est visible à l'avance (attaque X, garde, malédiction, soin, rage).
- Le joueur a des **PV** (60 au départ) et de la **Garde** (absorbe les dégâts, retombe à 0 au
  début du tour du joueur).
- **Fioles** (2 charges au départ) : soignent 40 % des PV max, utilisables à tout moment en
  combat ou sur la carte ; rechargées chez le Passeur.
- **Runes** (2 emplacements) : consommables tactiques en combat.
- **Malédictions** (`CurseId`) posées par l'ennemi, actives pendant le **prochain** tour du
  joueur : `noFives` (les 5 isolés ne marquent pas), `sealedDie` (un dé est scellé, on joue à 5),
  `brittle` (un Farkle coûte 6 PV), `halfMult` (mult du tour ÷2 à l'encaissement),
  `noHotDice` (pas de dés brûlants : après 6 dés mis de côté, le tour s'encaisse de force).
- **Règle de biome** : chaque biome peut appliquer une malédiction permanente douce ou un bonus.
- **Grâce** (parchemin Tactique) : chaque point de Tactique donne 1 Grâce par combat ; au
  premier Farkle d'un tour, une Grâce est consommée automatiquement pour relancer les dés de la table.

## 4. Campagne (Dead Cells)

Une run = **3 biomes**. Le biome 1 est fixe ; à la fin de chaque biome, le Passeur propose de
déposer les cendres puis de choisir **le biome suivant parmi 2**.

```
Tier 1 : Catacombes
Tier 2 : Égouts de la Lèpre  |  Scriptorium noyé
Tier 3 : Clocher des Pendus  |  Forteresse de Sel
```

Chaque biome = une carte de **6 rangées** + boss. Nœuds : `combat`, `elite`, `shop`
(Marchand), `forge`, `event` (Autel), `treasure` (Coffre), `boss`. On choisit le chemin
(2–3 nœuds par rangée, arêtes vers la rangée suivante).

Récompenses :
- Combat : or (+ intérêts : +1 par tranche de 5 or détenus, max +5), choix 1 parmi 3
  (relique / dé / page de grimoire / rune), passable.
- Élite : comme un combat + 1 **parchemin** (choix Brutalité / Tactique / Survie) + cendres.
- Boss : relique rare + cendres + soin complet.
- Coffre : une relique. Autel : un événement à choix.

Parchemins : Brutalité (+1 mult de base par tour), Tactique (+200 points de départ par tour et +1 Grâce par combat),
Survie (+15 PV max et soigne 15).

## 5. Méta-progression (rogue-lite)

Les **Cendres** gagnées (élites, boss) sont portées sur soi. Chez le Passeur on les **dépose**
(banque permanente) ; si on meurt avant, elles sont perdues. Avec la banque, à **la Chapelle**
(écran titre), on achète des **déblocages** permanents : nouvelles reliques et nouveaux dés
dans les tirages, fiole supplémentaire, dé de départ, or de départ… Stocké en `localStorage`.

## 6. Contenu cible du prototype

- ~12 dés spéciaux, ~24 reliques, ~6 runes, 5 malédictions, ~5 ennemis normaux par biome
  (dont certains partagés), 1–2 élites par biome, 1 boss par biome, ~6 événements,
  ~10 déblocages.

## 7. Architecture

```
src/core/types.ts      contrat partagé (état sérialisable JSON, défs de contenu)
src/core/rng.ts        RNG déterministe (seed stockée dans l'état)
src/core/scoring.ts    détection de combinaisons Farkle            (moteur)
src/core/combat.ts     machine à états du combat                    (moteur)
src/core/run.ts        run : carte, nœuds, récompenses, boutique…   (campagne)
src/core/meta.ts       méta-progression + sauvegarde localStorage   (campagne)
src/content/*.ts       registres de contenu                         (contenu)
src/ui/…               rendu DOM, un écran par phase                (UI)
```

Tout l'état (`RunState`, `MetaState`) est **sérialisable en JSON** : les défs de contenu
(qui contiennent des fonctions) sont référencées par **id** et résolues via les registres.
L'UI n'a aucune logique de jeu : elle appelle les fonctions de `core/` puis re-rend.

---

## 9. Version 2 : plus de profondeur

Objectif : plus de rejouabilité (héritages, cercles), plus de construction (traits, combinaisons,
forge), plus de variété (biomes, ennemis, salles), et une progression lisible (codex, déblocages).
Le contrat est dans src/core/types.ts (blocs marqués v2).

### 9.1 Héritages (kits de départ)
Choisi sur l'écran de préparation (shell `prerun`). Un héritage fixe : les 6 dés de départ, des
reliques et runes de départ, des écarts de PV/or/fioles, et des `RunMods`. 6 héritages, 2 jouables
d'office (dont `fossoyeur`, l'héritage par défaut = l'ancien départ : 6 Dés d'os, rien d'autre),
4 à débloquer à la Chapelle. Chacun oriente un style : sûreté, risque (dés du parieur), poison,
économie (intérêts plus hauts), forge (remise + Joker), sang (PV bas mais soin à l'encaissement).
`meta.heritageWins` compte les victoires par héritage.

### 9.2 Cercles (difficulté croissante)
`CERCLES[0]` = aucun, puis 8 cercles cumulatifs. Gagner une run au cercle n débloque n + 1
(`meta.cercleMax`). Chaque cercle ajoute UNE contrainte lisible (ex. 1 : +1 élite par carte ;
2 : ennemis +15 % PV ; 3 : prix +20 % ; 4 : −1 fiole ; 5 : attaques ennemies +2 ;
6 : chaque Farkle coûte 3 PV ; 7 : malédiction permanente « Cinq maudits » ; 8 : ennemis +25 % PV),
et les cendres gagnées montent (+15 % par cercle).

### 9.3 Nouvelles combinaisons
- `threePairs` (Trois paires) : 3 paires sur 6 dés, 750 points, +3 mult. Un carré + une paire compte comme trois paires ; six dés identiques restent « Six identiques », jamais trois paires ni deux brelans.
- `twoTriples` (Deux brelans) : 2 brelans sur 6 dés, 2500 points, +5 mult.
findCombos garde la partition qui maximise les points : quatre 2 + deux 5 = carré de 2 (400) + 2 cinq
(100) = 500 < trois paires (750) → trois paires. Les deux brelans battent brelan + brelan séparés.

### 9.4 Traits de dés (10)
Anciens : ardent (+50 pts), vitrail (×1.5 xmult, bris 1/6), dore (+2 or), sanglant (soin 2),
pierre (+3 garde). Nouveaux :
- `echo` : la combinaison qui le contient rapporte +1 mult.
- `lunaire` : +3 mult si sa mise de côté déclenche des dés brûlants.
- `givre` : l'ennemi perd 2 de force (min 0) ; s'il n'en a pas, +2 Garde.
- `venin` : +1 poison sur l'ennemi, une fois par tour et par dé.
- `ecorche` : sa combinaison rapporte ×1,5 points (cumulatif), mais vous perdez 3 PV (jamais sous 1 PV).
Registre `TRAITS` (nom, desc exacte, prix d'incrustation). Forge v2 : en plus de retailler une
face, on peut **incruster** l'un des 3 traits proposés (`forge.traitOffers`) sur un dé. Deux gravures par visite, face ou
trait (`FORGE_USES`).

### 9.5 Combat v2
- **Poison** : au début du tour de l'ennemi, il perd 1,5 % de ses PV max par poison (min 1 PV par
  poison), puis poison − 1. Le poison peut tuer (→ 'won').
- **Passifs d'ennemis** (`EnemyPassive`) : thorns, regen, armored, vampiric, hexer, evasive
  (sémantique exacte dans types.ts). ~1 ennemi sur 3 en a un, plus souvent aux tiers élevés.
- **Affixes d'élite** (`AFFIXES`) : blinde (×1.4 PV), vampire (vampiric 50), epineux (thorns 3),
  enrage (+1 force par tour), maudit (malédiction aléatoire chaque tour). Tiré à la génération de
  carte (MapNode.affix), affiché sur la carte.
- **Boss à deux phases** (`phase2`) : sous le seuil, annonce (combat.phaseShift), nouveau pattern,
  malédiction/passif/bouclier éventuels. Tous les boss ont une phase 2.
- **Mods de run** appliqués : enemyHpMult, enemyAttackBonus, bustDamage, permanentCurse,
  graceBonus, baseMult, healOnBank ; malédictions de run (bustDamage, enemyStrength, sealed).
- Hook de relique `onHotDice`.

### 9.6 Biomes (9 sur 4 tiers)
```
Tier 1 : Catacombes            | Carrières de craie (à débloquer, choisi au départ)
Tier 2 : Égouts | Scriptorium | Jardin des gisants
Tier 3 : Clocher | Forteresse de sel | Cathédrale engloutie
Tier 4 : Le Puits (final, carte courte : 3 rangées + boss final)
```
Liens : catacombes → égouts | scriptorium ; carrières → scriptorium | jardins ;
égouts → clocher | forteresse ; scriptorium → forteresse | cathédrale ; jardins → cathédrale | clocher ;
tier 3 → puits. Chaque biome a une règle (sauf catacombes) et ses ennemis (4–5 normaux, 2 élites,
1 boss). La victoire = battre le boss du Puits. `meta.bestDepth` : 0..3 = biome atteint, 4 = victoire.

### 9.7 Nouvelles salles
- **Coffre maudit** (`cursed`) : une relique (rare favorisée) contre une malédiction de run
  (`RUN_CURSES`, active N combats gagnés : bustDamage, enemyStrength, noFiole, halfGold, sealed).
  On peut refuser.
- **Sanctuaire** (`sanctuary`) : un choix : soin 30 % PV max, ou purifier toutes les
  malédictions de run, ou +1 fiole max (et une charge).
- **Tripot** (`gamble`) : on mise de l'or (3 mises proposées selon l'or détenu) ; partie de
  taverne contre le Tenancier : un seul tour, encaisser au moins la cible (en points × mult) double
  la mise ; Farkle ou encaissement trop faible = mise perdue. Pas de dégâts subis.
Répartition indicative par carte : 0–1 coffre maudit, 0–1 sanctuaire, 0–1 tripot.

### 9.8 Codex et méta
`run.seen` note reliques, dés et ennemis rencontrés ; fusionné dans `meta.seen` (fin de run,
Passeur). La Chapelle affiche le codex (vu / inconnu). Déblocages v2 : héritages, Carrières,
nouveaux dés/reliques/runes, bonus de départ. Les cendres gagnées sont multipliées par
`mods.cendresMult`.

### 9.9 Cibles de contenu v2
Dés ~30 · reliques ~45 · runes ~10 · ennemis ~60 · évènements ~12 · héritages 6 · cercles 8 ·
malédictions de run ~6 · déblocages ~35.
