# Intégration bannière v2 : contrat entre les lots (2026-12-21)

Ce document est le contrat que suivent les quatre lots d'implémentation (A données, B rendu, C effets, D écrans) et
l'intégrateur. Aucun lot ne touche un fichier qui n'est pas listé dans sa partition (section 4). En cas de doute ou
de besoin hors partition, le lot s'arrête et le signale à l'intégrateur. Il ne contourne pas la règle.

Sources validées par Romain, à reporter et pas à réinventer :
- `labo-banniere.js` / `.css` : bannière, médaillon, médailles, fourrures, ciels, cadres retouchés, éditeur, classement. État « tour 4 » validé, plus les ciels en cours de reprise (voir 2.4).
- `labo-effets-retenus.js` / `.css` : effets.
- `labo-prestige.js` : rangs et médaillons.
- `labo-meubles.js` : meubles dé, croissant et cor.
- `catalogue-banniere.js` : familles et raretés de départ.

Les lots relisent ces fichiers **au moment où ils commencent**. Le labo bouge encore (ciels), et c'est la version du
jour qui fait foi.

Interdits rappelés (BRIEF, mémoire) :
- ni boules ni flammes qui tournent autour du cadre ;
- aucune barre d'accent sur le flanc d'une carte ;
- aucun `animateMotion` ni `offset-path` ;
- ports 5173, 8081, 8830, 8831 interdits ;
- aucun `npm run deploy` ;
- pas de commit par les lots ;
- le dépôt `/Users/vadillo_r/Documents/Perso/Dev/DiceKdc` n'est pas touché.

---

## 1. Modèle de données : look v2

### 1.1 Forme et défauts

```js
// js/unlocks.js
export const LOOK_VERSION = 2;
export const DEFAULT_LOOK = Object.freeze({
  v: 2,
  field: 'plein',      // PARTS.field
  t1: 'gueules',       // PARTS.tincture : couleur du fond
  t2: 'or',            // PARTS.tincture : seconde couleur (partitions, motifs)
  charge: 'de',        // PARTS.charge : meuble posé en haut du cadre
  ct: 'or',            // PARTS.tincture : couleur du meuble
  frame: 'parchemin',  // PARTS.frame
  fx: 'aucun',         // PARTS.fx : un id par niveau d'effet
  prestige: 'auto',    // 'auto' | id de PRESTIGE
  medals: [],          // ids de RULES, au plus MEDALS_MAX, sans doublon, dans l'ordre choisi
});
export const LOOK_KEYS = { field: 'field', t1: 'tincture', t2: 'tincture', charge: 'charge', ct: 'tincture', frame: 'frame', fx: 'fx' };
```

Ce qui disparaît du look :
- `shape` : il n'y a plus d'écu sur la bannière ;
- `decor` ;
- `crown`.

`PARTS` ne garde que `field`, `tincture`, `charge`, `frame` et `fx`. Les clés `shape`, `decor` et `crown` sont
supprimées de `PARTS`. La tête n'entre pas dans le look : elle reste `profile.head`, enregistrée par `core.pickHead`.

### 1.2 Effets : un id par niveau

Ids retenus, avec leur clé dans le labo :

| Id | Clé `LEVELS` du labo |
|---|---|
| `lueur-1` | `lueur/un` |
| `lueur-2` | `lueur/deux` |
| `lueur-3` | `lueur/trois` |
| `eclairs-1` | `eclairs/ii` |
| `eclairs-2` | `eclairs/iv` |
| `braises-1` | `braises/douces` |
| `braises-2` | `braises/violentes` |
| `arcanes-1` | `arcanes/couronne` |
| `arcanes-2` | `arcanes/complete` |
| `brume-1` | `brume/volutes` |
| `givre-1` | `givre/fougeres` |

S'y ajoute `aucun`.

Pourquoi un id par niveau plutôt qu'un couple id + niveau :
- chaque niveau a son propre palier, et le reste du système (`PARTS[kind]` → `need`, `owns`, `rewardsOf`, `reveal`, tests « palier connu ») fonctionne déjà avec une paire `kind`/`id`. Un niveau séparé obligerait à doubler tout cela d'une sous-clé ;
- aucun id v1 ne collisionne : les anciens `halo`, `braises`, `flammes`, `arcane` et `eclairs` n'ont pas de suffixe, donc ils sont inconnus en v2 et ramenés à `aucun` ;
- la correspondance id → clé du labo est privée à `js/ui/fx.js` (lot C). Personne d'autre ne connaît les clés du labo.

Libellés de `PARTS.fx` (lot A) :

| Id | Libellé |
|---|---|
| `lueur-1` | Lueur dorée I |
| `lueur-2` | Lueur dorée II |
| `lueur-3` | Lueur dorée III |
| `eclairs-1` | Éclairs I |
| `eclairs-2` | Éclairs II |
| `braises-1` | Braises I |
| `braises-2` | Braises II |
| `arcanes-1` | Arcanes : couronne |
| `arcanes-2` | Arcanes : couronne complète |
| `brume-1` | Brume de lande |
| `givre-1` | Givre : fougères |

Chaque entrée porte `fam` (`'lueur'`, `'eclairs'`, `'braises'`, `'arcanes'`, `'brume'` ou `'givre'`) pour le
regroupement par famille demandé par Romain.

### 1.3 Prestige

Les données vivent dans `js/unlocks.js` et sont pures, donc importables par le Worker :

```js
export const PRESTIGE = [
  { id: 'ecuyer', label: 'Écuyer', lvl: 5, tier: 1 },
  { id: 'chevalier', label: 'Chevalier', lvl: 10, tier: 2 },
  { id: 'banneret', label: 'Banneret', lvl: 20, tier: 3 },
  { id: 'baron', label: 'Baron', lvl: 30, tier: 4 },
  { id: 'comte', label: 'Comte', lvl: 40, tier: 5 },
  { id: 'duc', label: 'Duc', lvl: 50, tier: 5 },
];
export function rankOfLevel(level)        // → le plus haut rang de PRESTIGE avec lvl <= level, ou null (Sans rang)
export function prestigeOf(look, level)   // → rang affiché : look.prestige s'il est atteint, sinon rankOfLevel(level) ; null sous le niveau 5
```

- `look.prestige` vaut `'auto'` ou l'id d'un rang. Le serveur vérifie seulement que l'id est connu.
- L'affichage borne le choix : un rang choisi mais pas atteint s'affiche comme `'auto'`. Le Worker ne calcule donc aucun niveau, et un profil qui perd des niveaux (cela n'arrive pas aujourd'hui) ne casse rien.
- Le dessin (médaillon, ornements, carte de l'éditeur) est dans `js/ui/prestige.js` (lot B, voir 3.4).

### 1.4 MEDALS_MAX = 2

Décision : `MEDALS_MAX = 2`.
- Une seule mise en page pour toutes les bannières (profil 300 × 80 et classement 300 × 68) : celle du labo `lb-m2`, avec des emplacements de `10.5cqw`. Cela fait environ 36 px à 375 px de large, contre 23,6 px pour 3 emplacements. C'est la taille agrandie que Romain a validée au tour 4 (« encore un peu plus grosses »).
- Romain l'avait proposé (« quitte à n'en mettre que 2 »). Le labo montrait déjà que le classement n'en affiche que 2.
- Le chiffre reste une constante unique. Remonter à 3 voudrait dire changer la constante et les règles `.plate-medals` de `css/plate.css`, rien d'autre. Ce n'est pas prévu.
- Les looks v1 qui portent 3 médailles sont coupés aux 2 premières, dans l'ordre choisi.

### 1.5 Validation et migration élément par élément

```js
export function cleanLook(look, unlocked = new Set())  // serveur et sauvegarde
export function fixLook(look, unlocked = null)         // affichage, ne rend jamais null
```

**`cleanLook`** :
1. Il rend `null` uniquement si `look` n'est pas un objet simple (null, tableau, chaîne…). Le Worker répond alors 400 `bad('look')`, comme aujourd'hui.
2. Pour chaque clé de `LOOK_KEYS`, si la valeur n'est pas une chaîne ou n'existe pas dans `PARTS[kind]`, la clé prend la valeur de `DEFAULT_LOOK`, **pour cette clé seulement**. C'est la migration v1 → v2 :
   - les fonds `chevron`, `bordure`, `onde`, `croix` et `firmament` deviennent `plein` ;
   - les effets `halo`, `braises`, `flammes`, `arcane` et `eclairs` deviennent `aucun` ;
   - un cadre inconnu devient `parchemin`.
3. `prestige` : `'auto'` ou un id de `PRESTIGE`, sinon `'auto'`.
4. `medals` :
   - si ce n'est pas un tableau, il devient `[]` ;
   - on garde les chaînes qui sont des ids de `RULES`, on retire les doublons et on coupe à `MEDALS_MAX` ;
   - un id inconnu est retiré sans erreur.
5. Les clés en trop (`shape`, `decor`, `crown`, `v`, ou n'importe quoi d'autre) sont ignorées. La sortie porte toujours `v: 2` et exactement les clés de `DEFAULT_LOOK`.
6. Une pièce connue mais pas débloquée, ou une médaille connue mais pas atteinte, rend `{ locked: ['kind:id' | 'medal:id', …] }`. Le Worker garde son 403 `locked`. Une pièce **ramenée au défaut** à l'étape 2 n'est jamais « verrouillée », parce que le défaut est libre.

**`fixLook`** suit les mêmes étapes, mais une pièce verrouillée revient au défaut au lieu de produire `{locked}`, et
une médaille non atteinte est retirée. Si `unlocked === null` (paliers inconnus, par exemple un adversaire en ligne
dont on n'a pas les paliers), le contrôle de déblocage est sauté : on fait confiance au look, qui a été validé par le
serveur quand il a été écrit.

`lookOf(name, profile)` devient :

```js
const u = Array.isArray(profile?.unlocks) ? new Set(profile.unlocks) : null;
return profile?.look ? fixLook(profile.look, u) : defaultLook(name);
```

Un seul élément inconnu ne fait donc plus tomber toute la bannière au défaut.

**`owns(kind, id, unlocked)`** et **`ownsHead(id, unlocked)`** acceptent aussi l'ancien palier (droits acquis, voir
2.3) :

```js
need == null || unlocked.has(need) || unlocked.has(LEGACY_NEED[`${kind}:${id}`])
```

### 1.6 Compatibilité client ⇄ Worker

Le Worker n'a pas besoin de nouveau code pour le look. `scripts/build.mjs` recopie `js/unlocks.js`, et
`patchProfile` appelle déjà `cleanLook(b.look, unlocks)` avec la même convention null / `{locked}` / objet.

| Cas | Ce qui se passe |
|---|---|
| Ancien client en cache envoie un look v1 au nouveau Worker | `cleanLook` v2 le migre élément par élément. Il n'y a ni 400 ni 403 pour une pièce retirée. Le look est stocké en v2. |
| Ancien client affiche un look v2 reçu du serveur | Son `cleanLook` v1 voit `shape` manquant, rend null, et il affiche la bannière par défaut. Il n'y a pas de plantage, et c'est corrigé à la mise à jour du service worker (le `CACHE` est relevé). Cas accepté. |
| Nouveau client affiche un look v1 encore stocké | `fixLook` le migre à la volée. La base n'est réécrite qu'à la prochaine sauvegarde. Aucune migration SQL. |
| Nouveau client contre un ancien Worker | Impossible dans un même déploiement (le Worker et la PWA partent ensemble). Si cela arrivait : 400 `look` à la sauvegarde, sans perte de données. |

- `UNLOCK_RULES` passe de 1 à 2, parce que la liste des règles change. Le constructeur du Durable Object recalcule alors les paliers de tous les profils.
- Il reste une seule modification du Worker, dans le lot A (`scripts/worker.js`). `profileFor` (Lobby) ajoute `wins` et `unlocks` à ce qu'il renvoie. Sans eux, le niveau et le rang affichés pour un adversaire en ligne sont faux : le médaillon porte maintenant le niveau en grand. La modification est compatible dans les deux sens, puisque ce sont des champs en plus.

### 1.7 Pseudo

- `js/elo.js` exporte `PSEUDO_MAX = 14`.
- `NAME_MAX` reste à 18. Il sert à `cleanProfileName`, aux rapprochements de résultats par `nameKey`, et à la tolérance envers les clients en cache.
- Aucune vérification supplémentaire côté serveur : c'est la décision de Romain, et les pseudos plus longs existants sont gardés.
- Saisie : `maxlength` vaut `PSEUDO_MAX`, et le texte est coupé à `PSEUDO_MAX` à la validation, à la création (`me.js`, `setup.js`) comme au renommage (`profile.js`).
- Affichage : `--n = min(14, max(6, longueur))`, avec l'ellipsis CSS déjà présente. Un pseudo de 18 caractères est coupé visuellement.

---

## 2. Table d'obtention finale

### 2.1 Principe

Rareté d'un élément = `tierOf(need)` :
- 1 si l'élément est libre ;
- sinon `RULE_TIER[need]`.

`RULE_TIER` sort de `labo-banniere.js`, gagne les nouvelles règles et devient la source unique dans `js/unlocks.js`
(export `RULE_TIER`, `tierOf`). Les médailles utilisent la même table : une médaille a la rareté de son palier.
Chaque palier débloque **exactement un** élément, et chaque élément verrouillé a **son** palier, sans aucun partage.
Il y a 49 règles, soit les 37 existantes plus 12 nouvelles, et 49 éléments verrouillés.

L'écart est marqué :
- T2, les plus faciles : 5 parties, 1 victoire, 1 victoire contre un bot, 350 trophées ;
- T5 : 100 victoires, 200 parties, 1 000 trophées, campagne héroïque, 3 000 en un tour, 5 victoires d'affilée.

Aucun palier T2 ne débloque d'effet ni de cadre animé. Tous les effets sont en T3 ou au-dessus.

### 2.2 Les éléments libres (T1, 35 éléments, prestige à part)

| Catégorie | Éléments libres |
|---|---|
| Cadres | parchemin, chene |
| Fonds | plein, parti, coupe, fasce, pale, cercle, echiquete, tranche, ecartele, losange |
| Couleurs | or, argent, gueules, azur, sinople, sable |
| Meubles | aucun, lys, etoile, de, coeur, chope, cle, hache, epee, croissant |
| Têtes | chevalier, chaperon, moine, cuisinier, archer, troubadour |
| Effets | aucun |
| Prestige | 'auto' (le rang suit le niveau, il n'est pas débloqué par un palier) |

### 2.3 Les éléments verrouillés (49), par rareté

Dans le tableau, « nouv. » marque une règle nouvelle et l'ancien palier est entre crochets quand il change.

**T2 (11)**

| Palier | Élément |
|---|---|
| tr350 | fond gironne [x-turn1500] |
| g5 | tête viking |
| g10 | tête medecin |
| w1 | cadre cuir |
| b1 | tête pirate |
| x-tdb5 | meuble cor |
| x-fion5 | tête mage [w1] |
| w5 nouv. | tête barbare [w10] |
| b5 nouv. | tête druide [c-fight] |
| x-powers1 nouv. | tête alchimiste [x-turn1000] |
| x-hot3 nouv. | couleur pourpre [tr400] |

**T3 (16)**

| Palier | Élément |
|---|---|
| tr400 | effet lueur-1 |
| tr450 | fond damas |
| tr500 | fond vitrail [x-powers5] |
| tr550 nouv. | meuble couronne [tr450] |
| g25 | cadre bronze |
| w10 | couleur hermine [g25] |
| b10 | cadre givre |
| b3 | meuble capybara |
| c-fight | cadre fer [x-streak3] |
| x-turn1000 | meuble soleil |
| x-hot | effet braises-1 |
| x-clean | effet givre-1 |
| x-table5 | fond etoiles [c-act] |
| x-powers5 | effet eclairs-1 |
| x-tdb20 nouv. | tête erudit [g25] |
| x-fion20 nouv. | tête ombre [x-clean] |

**T4 (13)**

| Palier | Élément |
|---|---|
| tr600 | effet lueur-2 |
| tr700 | fond dore |
| tr800 | tête roi [tr500] |
| g50 | cadre or |
| w25 | couleur vair [c-act] |
| b25 | couleur tenne |
| c-boss | effet brume-1 |
| c-act | effet arcanes-1 |
| x-turn1500 | tête mousquetaire [x-streak3] |
| x-streak3 | cadre braise [x-hot] |
| x-crush | meuble tour [g50] |
| x-turn2000 nouv. | fond marbre [x-clean] |
| x-clean3 nouv. | tête eveque [c-act] |

**T5 (9)**

| Palier | Élément |
|---|---|
| tr1000 | effet lueur-3 |
| g100 | fond gemmes [x-turn3000] |
| w50 | fond rayons [tr1000] |
| c-won | effet arcanes-2 |
| c-heroic | cadre runique [c-won] |
| x-turn3000 | effet eclairs-2 |
| x-streak5 nouv. | effet braises-2 (le catalogue l'avait sur c-heroic, partagé) |
| g200 nouv. | fond constellations [c-won] |
| w100 nouv. | cadre royal [tr1000] |

Ordre croissant à l'intérieur de chaque famille (la consigne de Romain, plus les regroupements du catalogue) :

| Famille | Ordre |
|---|---|
| Ciel | etoiles T3, puis constellations T5. Ciel étoilé est le plus commun, Constellations le plus rare et le plus riche. |
| Fer | fer T3, puis braise T4 |
| Or | or T4, puis royal T5 |
| Fourrures | hermine T3, puis vair T4 |
| Lueur | 1 en T3, 2 en T4, 3 en T5 |
| Éclairs | 1 en T3, 2 en T5 |
| Braises | 1 en T3, 2 en T5 |
| Arcanes | 1 en T4, 2 en T5 |
| Dorures | damas T3, puis dore T4 |

Écarts avec `catalogue-banniere.js` à signaler à Romain (la rareté en sort changée) :
- gironne passe de T4 à T2 ;
- pourpre passe de T3 à T2 ;
- fer passe de T4 à T3, et braise de T3 à T4 (ordre de la famille Fer) ;
- royal reste T5 (w100) ;
- runique reste T5 (c-heroic) ;
- etoiles passe de T4 à T3 ;
- marbre passe de T3 à T4 ;
- vitrail reste T3 ;
- constellations reste T5 (g200) ;
- gemmes reste T5 (g100) ;
- rayons reste T5 (w50) ;
- brume reste T4 (c-boss) ;
- les têtes changent de palier (voir les crochets) ;
- les cinq meubles chope, cle, hache, epee et croissant deviennent libres ;
- les cinq fonds cercle, echiquete, tranche, ecartele et losange deviennent libres.

Les effets gardent la rareté du catalogue (lueur 3/4/5, éclairs 3/5, braises 3/5, arcanes 4/5, brume 4, givre 3).

**Droits acquis.** `LEGACY_NEED` est une table figée des paliers v1 des éléments dont le palier change, pour les
pièces et les têtes. Personne ne perd une pièce qu'il possédait. Le comportement par défaut du contrat est de
garder ces droits (voir les questions ouvertes). Les effets v1 n'ont pas d'entrée : ils n'existent plus.

### 2.4 Nouvelles règles

Elles portent toutes sur des métriques `factsOf` existantes. Les libellés sont des propositions du lot A.

| id | groupe | metric | goal | rareté | libellé proposé | icône de médaille (série) |
|---|---|---|---|---|---|---|
| w5 | parties | wins | 5 | 2 | 5 victoires | celle de w1/w10 |
| w100 | parties | wins | 100 | 5 | 100 victoires | celle de w1/w10 |
| g200 | parties | games | 200 | 5 | 200 parties | celle de g5… |
| b5 | bots | botWins | 5 | 2 | Dresseur de bots | celle de b1/b10 |
| tr550 | trophees | peak | 550 | 3 | 550 trophées | celle de tr* |
| x-powers1 | exploits | powersWins | 1 | 2 | Premier sortilège | fiole (x-powers5) |
| x-hot3 | exploits | hot | 3 | 2 | Mains tièdes | celle de x-hot |
| x-tdb20 | exploits | tdb | 20 | 3 | Oreille absolue | cor (x-tdb5) |
| x-fion20 | exploits | fion | 20 | 3 | Héraut du fion | cloche (x-fion5) |
| x-turn2000 | exploits | bestTurn | 2000 | 4 | Deux mille d'un coup | celle de x-turn* |
| x-clean3 | exploits | cleanWins | 3 | 4 | Trois sans faute | celle de x-clean |
| x-streak5 | exploits | streak | 5 | 5 | Cinq d'affilée | étoiles (x-streak3) |

- Dans `RULES`, chaque nouvelle règle est insérée dans son groupe, par objectif croissant.
- Les rangs des règles existantes ne changent pas. Ils sont repris de `labo-banniere.js` :
  - tr350 2, tr400 à tr500 3, tr600 à tr800 4, tr1000 5 ;
  - g5 et g10 2, g25 3, g50 4, g100 5 ;
  - w1 2, w10 3, w25 4, w50 5 ;
  - b1 2, b3 3, b10 3, b25 4 ;
  - c-fight 3, c-boss 4, c-act 4, c-won 5, c-heroic 5 ;
  - x-turn1000 3, x-turn1500 4, x-turn3000 5 ;
  - x-hot 3, x-clean 3, x-streak3 4, x-table5 3, x-crush 4, x-powers5 3, x-tdb5 2, x-fion5 2.

`UNLOCK_RULES` passe à **2**. Ce relèvement a des effets visibles :
- tous les profils sont recalculés au démarrage du Durable Object ;
- les nouvelles règles déjà remplies apparaissent d'un coup dans `reveal` à la prochaine ouverture ;
- chaque palier vaut 200 XP (`xpOf`), donc les niveaux montent rétroactivement. Un vétéran qui remplit les 12 nouvelles règles gagne 2 400 XP, soit environ 3 à 5 niveaux selon son niveau.

### 2.5 Ciels (consigne de Romain, reçue en cours de rédaction)

« Ciel étoilé » (`etoiles`) et « Constellations » (`constellations`) forment **une même famille, de rareté
croissante**. Le dessin est celui du labo : `nightSky(lv, a, b, W, H, {mini})` avec `SKY_LV = { etoiles: 0,
constellations: 1 }` (labo-banniere.js, environ l. 283–375). Il remplace `SKIES`, `skyField` et les étoiles filantes
`rf-shoot` de `js/ui/fields.js` pour ces deux fonds. Le labo est encore en reprise sur ce point (cstSky / nouveau ciel
étoilé). Le lot B prend la version présente à son démarrage. Si `nightSky`/`SKY_LV` ont été renommés, le lot B suit
le nom du labo et le signale. `firmament` est supprimé (fait partie de `REMOVED_FIELDS`).

---

## 3. API publiques (signatures exactes)

### 3.1 `js/unlocks.js` (lot A), exports nouveaux ou changés

```js
export const UNLOCK_RULES = 2;
export const RULES /* 49 */, RULE, GROUPS, CAMP_FEATS, SEAL_*;  // forme inchangée
export const RULE_TIER;                       // { ruleId: 2..5 } pour les 49 règles
export const tierOf = (need) => (need ? RULE_TIER[need] ?? 3 : 1);
export const PARTS;                           // { field, tincture, charge, frame, fx } ; fx[i] = { id, label, need?, fam }
export const PART_KINDS;                      // ['field','tincture','charge','frame','fx']
export const LEGACY_NEED;                     // { 'kind:id' | 'head:id' : ancienPalier }
export const HEAD_UNLOCKS, FREE_HEADS, headNeed, ownsHead, owns, partOf, rewardsOf;  // mêmes signatures
export const MEDALS_MAX = 2;
export const LOOK_VERSION = 2, DEFAULT_LOOK, LOOK_KEYS;
export const PRESTIGE; export function rankOfLevel(level); export function prestigeOf(look, level);
export function defaultLook(name); export function cleanLook(look, unlocked); export function fixLook(look, unlocked = null);
export function lookOf(name, profile = null);
export const REMOVED = { field: ['chevron','bordure','onde','croix','firmament'], fx: ['halo','braises','flammes','arcane','eclairs'] };  // pour les tests et la doc
// factsOf, unlockedOf, progressOf, xpOf, levelOf : inchangés
```

`js/elo.js` exporte en plus `PSEUDO_MAX = 14`.

### 3.2 `js/ui/plate.js` (lot B)

```js
/**
 * @param p   { name, head, trophies, games, wins, unlocks? } (niveau = levelOf(p) sauf o.level)
 * @param look look v2 (passé par fixLook ; plateHtml rattrape quand même un id inconnu → défaut)
 * @param o   {
 *   h?: 80 | 68,          // hauteur de la boîte 300 × h ; 80 profil/éditeur/révélation, 68 classement et en ligne. Remplace `slim` (supprimé).
 *   cls?: string,
 *   edit?: boolean,       // tête et nom cliquables (data-act pro-head, pro-rename), comme aujourd'hui
 *   mini?: boolean,       // vignette fixe : rien d'animé, defs partagés (sharedSvg), pas de barre d'XP
 *   fx?: boolean,         // défaut true ; false = pas de calques d'effet (vignettes, aperçus de grille)
 *   level?: number,       // niveau déjà calculé (évite levelOf)
 *   rankN?: number,       // numéro de classement : pastille .plate-rkn à cheval sur le bord gauche du cadre (1–3 : or, argent, bronze)
 * }
 * @returns string : <div class="plate fr-<frame> …" data-fx="<id>" style="--lbh:<h>;…">…</div>
 */
export function plateHtml(p, look, o = {})
export function partPreview(kind, id, look, p?)   // kind ∈ frame | field | tincture | charge | fx | head? (head : non, reveal garde headHtml)
                                                  // frame/fx : petite bannière h 80, mini ; fx : mini SANS animation sauf si visible (lot C la gère comme les autres)
export function frameThumb(id, look)              // vignette de cadre de l'éditeur (frameThumb du labo : cadre sans lys + support + meuble)
export function liveShine(on)                     // inchangé (reflet SMIL des cadres brillants) ; appelé aussi par le contrôleur de mouvement du lot C
```

Ce que `plateHtml` dessine, dans l'ordre des calques :
1. le fond (`plate-in`), avec les fonds riches, `nightSky` pour les ciels, les rayons tournants pour `rayons` et le calque fourrure (`furLayer`/`furRegionB`) si `t1` ou `t2` est hermine ou vair ;
2. le cadre retouché (givre, or), sans lys (`frameNoLys`) ;
3. le reflet ;
4. le calque `over` (runique) ;
5. la tête (inchangée) ;
6. le nom, les trophées, l'XP (pas à h 68) ;
7. 2 emplacements de médaille ;
8. le médaillon de prestige, à gauche (`medallionSvg`, voir 3.4) ;
9. le support et le meuble en haut au centre (`SUPPORT` / `meubleInner`) ;
10. la pastille `rankN` ;
11. les calques d'effet, via `injectFx` du lot C, sauf si `o.fx === false` ou `look.fx === 'aucun'`.

Ce qui disparaît :
- `plate-arms` (l'écu) ;
- `plate-lvl` (le ruban « Niv. ») ;
- `plate-decor` ;
- `headOrn` (ornements de tête) ;
- `slim` et `plate-slim` ;
- `fxHtml` ;
- `DECORS` (déménagé, voir 4).

Les étincelles des cadres givre et royal (`plate-sparks`) restent : elles sont dans le rendu validé.

Le médaillon reçoit son niveau et son rang ainsi :

```js
L = o.level ?? levelOf(p).level;
R = prestigeOf(look, L);
```

Le libellé accessible devient « Bannière de X, niveau L, <rang ou Sans rang> ».

Le report du labo est **natif**. Il n'y a pas de post-traitement par expressions régulières comme `bannerHtml` dans
le labo : le résultat est le même, construit directement. Les classes du labo sont renommées dans l'espace du jeu :

| Labo | Jeu |
|---|---|
| `lb-lay` | `plate-lay` |
| `lb-rkn` | `plate-rkn` |
| `lb-sky*` | `plate-sky*` |
| `lb-spin` | `plate-rays` |
| `lb-m2` | (devient le défaut, plus de classe) |
| `lb-hx` | `plate-h68` |
| `lpr-` | `prs-` |

Aucune classe `lb-` ni `lpr-` n'entre dans le jeu.

### 3.3 `js/ui/arms.js` (lot B)

```js
export function medalSvg(ruleId, cls = '')       // rareté = tierOf(ruleId) (unlocks.js) ; dessin = RARITY[t] + M_ICN[M_ICON_OF[ruleId]] (report de lbMedalSvg)
export function medalSlotSvg(cls = '')           // inchangé
export function partSwatch(kind, id, look)       // kind ∈ field | tincture | charge
                                                 //   tincture : report de tinctSwatch (fourrure dessinée et cadrée dans la pastille : corrige le bug hermine/vair)
                                                 //   field    : écu classique fixe (forme interne, plus dans le look) ; etoiles/constellations via nightSky {mini}
                                                 //   charge   : meubleInner(id, look.ct) dans un <svg viewBox="0 0 100 100">
export { TINCTURES, sharedSvg, pruneShared, armsSvg /* interne aux vignettes */ };
export function furLayer(look, h) / furRegionB(field, W, H)   // si plate.js en a besoin hors arms.js
```

À supprimer :
- `TIERS` et `BADGES` par série ;
- le second élément de `MEDAL` (le palier dans la série) : la rareté vient de `RULE_TIER`, ce que demande le coordinateur ;
- la branche `crown` de `partSwatch` ;
- `SHAPES` en tant que choix du joueur. Un seul contour, `classique`, reste en interne pour les vignettes de fond.

`M_ICON_OF` reçoit les 12 nouvelles règles (colonne « icône » de 2.4).

### 3.4 `js/ui/prestige.js` (lot B, nouveau)

C'est le report de `labo-prestige.js` (RANKS orn/med, DEFS, cardHtml, shieldD, num) et de `NOVICE` / `MED`
(labo-banniere.js), sans les données de démonstration (`PLAYERS`, `statsFor`, `mount`).

```js
export function medallionSvg(rank /* objet PRESTIGE ou null */, level, { h = 80 } = {})  // <svg class="plate-lay plate-lay-med" viewBox="0 0 300 h">…
export function prestigeCard(rankId, state /* 'locked'|'open'|'worn' */, note = '')      // carte de l'éditeur (report de cardHtml)
export const PRESTIGE_ART;                                                                // { rankId: { orn(), med(n), tier } } + NOVICE
```

Les dégradés et motifs passent par `sharedSvg` d'arms.js, préfixés `prs-`.

### 3.5 `js/ui/fx.js` (lot C, réécrit)

Le fichier actuel est supprimé : `KINDS`, `fxHtml`, `fxMargin`, `FX_MARGIN_MAX`, `animateMotion`, keyframes `fx-*`.
Il est remplacé par le report de `labo-effets-retenus.js` (`LEVELS`, `injectEffect`, `setMotion`, defs).

```js
export const FX_BLEED;                       // débord maximal des calques hors du cadre, en cqw (max des L.m / 3) : sert aux marges des listes (lot D)
export function injectFx(html, fxId, { h = 80 } = {})   // fxId ∈ PARTS.fx ; 'aucun'/inconnu → html inchangé ; ajoute les calques .bfx-lay (back/around/over) et le calque de fond
export function ensureFx(doc = document)     // pose une fois <svg id="bfx-defs"> (dégradés) ; pas de <link> : la feuille est statique (index.html)
export function mountBanners(root, { scroller = null, max = 6 } = {})
  // Contrôleur de mouvement unique pour toutes les bannières sous root :
  //  - IntersectionObserver (root = scroller, rootMargin '0px') : .plate hors écran → classe .is-still
  //  - au plus `max` bannières animées à la fois (les premières dans l'ordre du document parmi les visibles), les autres .is-still
  //  - document.visibilitychange : html.bfx-hidden + liveShine(false) / reprise
  //  - prefers-reduced-motion (matchMedia, suivi en direct) : tout .is-still ; SMIL figé (pauseAnimations + setCurrentTime(0))
  //  - SMIL (anneaux de runes d'arcanes-2) : pauseAnimations / unpauseAnimations sur chaque <svg> qui en contient, en même temps que la classe
  //  - idempotent : un second appel sur le même root déconnecte l'ancien observateur
export function setMotion(root, on)          // report tel quel (fige/relance tout sous root)
```

`plateHtml` appelle `injectFx(html, look.fx, { h })` en dernier, et pose `data-fx` sur `.plate`. Les écrans
(lot D) appellent `ensureFx()` puis `mountBanners(el, …)` dans leur `after()`. C'est le seul contrôleur : il
remplace `idleOffscreen` (profile.js) et l'usage de `mountFx`.

Les classes `ler-` du labo deviennent `bfx-` (calques `bfx-lay`, keyframes `bfx-*`).

### 3.6 Où vit quoi

| Quoi | Où | Lot |
|---|---|---|
| Données de prestige, rangs, choix | `js/unlocks.js` | A |
| Dessin des médaillons | `js/ui/prestige.js` | B |
| Rareté des médailles et des pièces | `js/unlocks.js` (`RULE_TIER`, `tierOf`) | A |
| Dessin des médailles | `js/ui/arms.js` | B |
| Ciels, fourrures, rayons, cadres retouchés, meubles | `js/ui/plate.js`, `arms.js`, `fields.js` | B |
| Effets, contrôleur de mouvement | `js/ui/fx.js` | C |
| Écrans | `js/ui/*.js` des écrans | D |

---

## 4. Partition en 4 lots

Aucun fichier n'est commun à deux lots. Les fichiers marqués **[I]** sont réservés à l'intégrateur. Un lot ne lit
les exports d'un autre lot qu'à travers les signatures de la section 3. Pendant le travail en parallèle, il code
contre ces signatures sans attendre l'autre lot.

### Lot A : données et règles

**Fichiers** :
- `js/unlocks.js` ;
- `js/elo.js` (`PSEUDO_MAX`) ;
- `scripts/worker.js` (seulement `profileFor` : + `wins`, `unlocks`) ;
- `tests/unlocks.test.js` ;
- `tests/elo.test.js` ;
- `tests/profiles.test.js`.

**Produit** : tout 3.1 et la table de la section 2.

**Consomme** : rien.

**Tests** :
- adapter les tests v1 devenus faux. `cleanLook` d'un cadre inconnu donne `parchemin` (et non null). 4 médailles sont coupées à 2 (et non null).
- ajouter :
  - **aucun palier partagé** : chaque `need` apparaît au plus une fois dans PARTS + HEAD_UNLOCKS ;
  - **chaque règle débloque exactement un élément** ;
  - chaque `need` est connu de `RULE` ;
  - chaque `RULE` a un `RULE_TIER` ;
  - effectifs par rareté = 11/16/13/9 ;
  - aucun effet en T2 ;
  - ordre croissant des familles de 2.3 ;
  - migration v1 → v2 élément par élément : un look v1 complet avec `field:'chevron'`, `fx:'flammes'`, `shape`, `decor`, `crown` et 3 médailles donne un look v2 qui garde les autres pièces ;
  - `fixLook` avec `unlocked === null`, et avec des pièces verrouillées ;
  - `prestigeOf` : choix atteint, choix non atteint, sous le niveau 5 ;
  - `owns` avec `LEGACY_NEED` ;
  - `PSEUDO_MAX === 14` et `NAME_MAX === 18`.

### Lot B : rendu de la bannière

**Fichiers** :
- `js/ui/plate.js` ;
- `js/ui/arms.js` ;
- `js/ui/fields.js` ;
- `js/ui/prestige.js` (nouveau) ;
- `js/ui/camp-orn.js` ;
- `css/plate.css` (nouveau) ;
- `css/camp-route.css` ;
- `tests/plate.test.js` (nouveau).

**Produit** : 3.2, 3.3 et 3.4.

Ce que le lot B fait par ailleurs :
- `css/plate.css` reprend **toutes** les règles de bannière aujourd'hui dans `css/profile.css` : `.plate*`, `.rf-*`, `.plate-sparks`, `will-change`, mouvement réduit des bannières. Elle y ajoute les règles `lb-*` du labo renommées, et les médailles par rareté. Les keyframes y sont préfixées `pl-`, par exemple `twinkle`→`pl-twinkle` et `rays`→`pl-rays`. La keyframe `rays` de profile.css sert aussi à la révélation (`.rv-*`), donc pas de collision de nom.
- `DECORS` déménage tel quel dans `js/ui/camp-orn.js`, réduit aux 7 décors de `ACT_DECOR` : foret, chateau, lune, moulin, montagnes, dragon, cathedrale. Les dégradés `pl-moonglow`, `pl-beam`, `pl-aurora` et `pl-gold` qu'ils utilisent suivent, renommés `co-*`.
- Les règles `.dc-*` et les keyframes `dc-*`, `spin` et `drake` utiles à la carte vont dans `css/camp-route.css`. Il ne reste aucun décor dans la bannière.

**Consomme** :
- de A : `tierOf`, `RULE_TIER`, `prestigeOf`, `levelOf`, `MEDALS_MAX`, `PARTS` ;
- de C : `injectFx`. Tant que C n'a pas livré, plate.js l'importe quand même, la signature est fixée.

**Tests** (node) :
- `plateHtml` à h 80 et h 68 ne contient ni `plate-slim`, ni `plate-arms`, ni `plate-decor`, ni `plate-lvl` ;
- 2 `<li>` de médaille ;
- `plate-rkn` présent si et seulement si `rankN` est donné ;
- médaillon `Sans rang` sous le niveau 5 ;
- un look v2 avec `t1:'hermine'` contient le calque fourrure ;
- `partSwatch('tincture','vair')` contient le motif ;
- `medalSvg` porte la rareté de `tierOf`.

Si `plate.js` ne s'importe pas sous node (accès à `document` au chargement), le lot B rend l'accès paresseux. S'il
n'y arrive pas, il le dit, et ces contrôles passent dans les scénarios sans interface (section 6).

### Lot C : effets

**Fichiers** :
- `js/ui/fx.js` (réécrit) ;
- `css/banner-fx.css` (nouveau) ;
- `tests/fx.test.js` (nouveau).

**Produit** : 3.5.

`css/banner-fx.css` contient :
- les calques `.bfx-*` et les keyframes `bfx-*` (report de `labo-effets-retenus.css`) ;
- la règle de pause : `.plate.is-still *, html.bfx-hidden .plate * { animation-play-state: paused !important; }` ;
- le mouvement réduit.

**Consomme** :
- de A : `PARTS.fx` (ids) ;
- de B : `liveShine` et `sharedSvg` (s'il en a besoin pour les defs).

Le lot C ne touche pas `plate.js`. C'est plate.js qui appelle `injectFx`.

**Tests** (node, sur la chaîne rendue) :
- chaque id de `PARTS.fx` sauf `aucun` produit au moins un calque `bfx-lay` ;
- `injectFx(html,'aucun')` rend l'html à l'identique ;
- 0 `animateMotion`, 0 `offset-path` ;
- nombre d'éléments animés par id sous le budget de 5.1 (comptage des `animation` / classes animées dans la chaîne) ;
- taille de la chaîne par id sous le budget de 5.1 (givre-1 compris).

### Lot D : écrans

**Fichiers** :
- `js/ui/profile.js` ;
- `js/ui/ranking.js` ;
- `js/ui/online.js` ;
- `js/ui/reveal.js` ;
- `js/ui/me.js` ;
- `js/ui/setup.js` ;
- `js/ui/mine.js` (si besoin) ;
- `css/profile.css` ;
- `css/wide-profile.css` ;
- `css/wide-panes.css` ;
- `css/online.css`.

**Le profil** :
- Sur mon profil, deux onglets en `.seg` : **Statistiques** (ouvert par défaut) et **Exploits**, plus un bouton « Ma bannière » sous la bannière (la bannière en mode `edit` y mène aussi). Sur le profil de quelqu'un d'autre, les statistiques seules, sans onglets.
- L'onglet actuel « armes » et `MINE_TABS.armes` disparaissent.

**L'éditeur « Ma bannière »** : c'est une vue du panneau (`st.edit`), le report de `editorHtml` du labo.
- Aperçu collant en haut : `plateHtml` h 80, effets actifs.
- Barre `.seg` collante juste dessous, à `top: var(--edprev)` mesuré par `ResizeObserver`.
- 8 rubriques : Personnage, Cadre, Fond, Couleurs, Meuble, Prestige, Effet, Médailles.
- Les listes de cadres et d'effets sont regroupées par famille puis triées par rareté (`fam` et `tierOf`).
- La tête choisie entre dans le brouillon. À l'enregistrement : `core.pickHead` si elle a changé, puis `core.profiles.patch(p.id, { look })`. Le toast 403 existe déjà.
- Le texte de la rubrique Médailles devient « Jusqu'à 2 sur ta bannière. »
- Le renommage passe à `maxlength=PSEUDO_MAX`.

**Le classement** : `plateHtml(p, lookOf, { h: 68, rankN, cls: 'rank-plate', level })`.
- `.tr-pos` est vidé (le numéro est sur le cadre, comme `lb-pos-gap` dans le labo). Le `aria-label` de la ligne garde le rang.
- L'observateur `.is-off` (content-visibility) reste pour le coût de rendu.
- Le mouvement passe par `mountBanners(el, { scroller: scrollRoot(...), max: 6 })`.

**En ligne** :
- `{ h: 68 }` à la place de `slim` ;
- ne plus injecter `unlocks: []` quand les paliers sont inconnus (laisser `undefined`, pour que `fixLook` fasse confiance au look) ;
- utiliser `wins` et `unlocks` renvoyés par le Lobby.

**La révélation** :
- `KIND_LABEL` sans `shape`, `decor` ni `crown`, avec `fx: 'Effet'` ;
- `partPreview` est inchangé dans sa signature.

**Ailleurs** :
- `me.js` et `setup.js` : `maxlength=PSEUDO_MAX`, coupure à la validation.
- `css/profile.css` perd tout ce que B a repris dans `plate.css`, plus :
  - `.plate-slim` ;
  - `.plate-fx`, `.sw-fx`, `.fx-static` ;
  - keyframes `fx-*` ;
  - `dc-*`, `spin`, `drake`, `ember`, `flame`, `runes`, `spark` si elles ne servent qu'aux anciens effets ou décors (à vérifier par grep avant de supprimer) ;
  - `.pro-grid-decor`, `.pro-grid-crown`.
- Les règles d'éditeur `.lb-ed-*` du labo y sont reportées sous le nom `.pro-ed-*`.
- `css/wide-panes.css` : les marges de `.troph-row.is-plate` sont recalculées sur `FX_BLEED`, et le commentaire `.plate-fx` est mis à jour.

**Consomme** :
- de A : `PSEUDO_MAX`, `PRESTIGE`, `PARTS`, `tierOf`, `MEDALS_MAX`, `LOOK` ;
- de B : `plateHtml`, `partSwatch`, `partPreview`, `frameThumb`, `prestigeCard`, `medalSvg`, `pruneShared`, `liveShine` ;
- de C : `ensureFx`, `mountBanners`, `FX_BLEED`.

**Tests** : pas de test node pour les écrans. Le lot D fait les contrôles de la section 6.4 sur son travail, et
l'intégrateur les refait sur l'ensemble.

### Intégrateur [I]

- `index.html` : ajouter `<link rel="stylesheet" href="css/plate.css">` puis `css/banner-fx.css`, **avant** `css/profile.css`, pour que les écrans puissent surcharger.
- `sw.js` : relever `CACHE` (par exemple `des-de-taverne-v97-ossuaire-7`) et régénérer la liste par `node tools/assets/gen-precache.cjs`.
- `js/core.js`, `scripts/build.mjs` et tout fichier non listé : seulement sur demande d'un lot.
- L'intégrateur fait la vérification finale de la section 6.

Si un lot a absolument besoin d'un fichier d'un autre lot, il écrit sa demande dans son compte rendu. Il ne modifie
pas le fichier.

---

## 5. Performance et mobile

### 5.1 Budgets mesurés et plafonds

Mesures faites sur les labos (même nombre à h 68 et h 80) : animations CSS / SMIL / taille HTML.

| Effet | Mesure |
|---|---|
| brume-1 | 14 / 0 / 5 Ko |
| eclairs-1 | 4 |
| eclairs-2 | 41 / 0 / 14 Ko |
| braises-1 | 32 |
| braises-2 | 71 / 0 / 18 Ko |
| arcanes-1 | 7 / 0 / 13 Ko |
| arcanes-2 | 31 / 6 SMIL `startOffset` / 16 Ko |
| lueur-1 | 8 |
| lueur-2 | 22 |
| lueur-3 | 85 / 0 / 29 Ko |
| **givre-1** | 75 / 0 / **117 Ko** |

Médaillons :

| Rang | Animations |
|---|---|
| Écuyer, Chevalier | 0 |
| Banneret | 1 |
| Baron, Comte | 3 |
| Duc | 7 (15 Ko) |

Plafonds du contrat :

| Quoi | Plafond |
|---|---|
| Par bannière, effet | ≤ 90 animations |
| Par bannière, médaillon | ≤ 8 |
| Par bannière, fond et cadre (ciels, reflets, étincelles, rayons) | ≤ 16 |
| Par bannière, total | **≤ 110** |
| HTML d'une bannière complète | ≤ 45 Ko |
| HTML du seul effet | ≤ 32 Ko |

**givre-1 dépasse** : 117 Ko. Le lot C doit le ramener sous 32 Ko **sans changer le rendu**, en factorisant les
fougères (un motif en `<symbol>` + `<use>`, ou des chemins regroupés en un seul `d`). Rappel : « plus propre, pas
simplifié », dit Romain sur le cadre Givre. S'il n'y arrive pas, il le dit, et givre-1 est rendu figé au classement
seulement (question ouverte).

Par écran :
- Profil et éditeur : 1 bannière animée. Les vignettes de l'éditeur sont `mini` et figées (`fx: false`). La rubrique Effet montre l'effet sur l'aperçu, pas sur des vignettes.
- Classement : au plus **6** bannières animées à la fois (`max: 6`), soit 660 animations au pire, en pratique moins. Hors écran, tout est figé, et les lignes hors du panneau sont en `content-visibility: hidden`.
- En ligne : au plus 2 (moi et l'adversaire).
- Révélation : vignettes `mini`, une seule animée, celle qui est montrée.

### 5.2 Pauses

- **Hors écran** : `IntersectionObserver` par bannière (`mountBanners`), qui pose `.is-still` (CSS en pause) et appelle `pauseAnimations()` sur les SVG à SMIL.
- **Onglet caché** : `visibilitychange` pose `html.bfx-hidden`, appelle `liveShine(false)` et met en pause tous les SMIL. Tout reprend au retour.
- **`prefers-reduced-motion: reduce`** :
  - tout est figé (`.is-still`, SMIL `setCurrentTime(0)` puis pause), sans `animation: none`. Ce dernier ferait disparaître les éléments dont la première image vaut `opacity: 0` (`bfx-rise`, `bfx-tw`, `bfx-pop`…) ;
  - le lot C garantit, pour chaque effet, une image figée non vide (le halo ou la lueur fixe reste visible) et le vérifie dans son test ;
  - les rayons du fond Rayonnant et le scintillement des ciels sont figés eux aussi.

### 5.3 Composition (transform/opacity seulement)

Une animation sur un `<g>` ou un `<path>` **à l'intérieur** d'un `<svg>` n'est pas composée par le GPU : tout le
`<svg>` est repeint à chaque image. La règle du contrat : chaque groupe animé est **son propre calque** (`<svg>` ou
`<i>` HTML), et c'est ce calque qui bouge, en `transform`/`opacity`. `will-change: transform` (ou `opacity`) est posé
sur le calque, jamais sur des centaines de petits éléments (mémoire GPU sur iOS).

Sélecteurs et keyframes à risque, à traiter :

| Source | Risque | Traitement |
|---|---|---|
| `.lb-spin` (rayons, 150 s, rotation d'un `<g>` dans le SVG du fond) | repeint du fond entier | le lot B met les rayons dans leur propre `<svg class="plate-rays">`, découpé par `overflow:hidden` de `.plate-in`, et c'est lui qui tourne |
| `ler-lick` (`skewX`), `ler-billow` (`translate`+`scale`), `ler-pulse`/`ler-tw` (`scale`) | transform sur des `<g>` internes | tolérés à l'intérieur d'un calque `bfx-lay` déjà isolé, avec le plafond de 5.1 |
| calque `over` : `mask-image` dégradé + `mix-blend-mode: screen` | le mélange est recalculé à chaque image si son contenu bouge | masque et mélange sur un calque, contenu animé en opacité seulement. À mesurer sur iPhone (question ouverte si ça saccade) |
| `.lb-sky-tw` (scintillement des ciels, opacité de `<g>` dans un SVG) | repeint | déjà dans un `<svg>` à part (`lb-sky-twl`) : on le garde séparé du fond fixe |
| `lpr-a` du médaillon (flap `rotate`, wave `skewY`, pulse, sweep) | repeint du médaillon | le médaillon est son propre `<svg>` (`plate-lay-med`), petit : toléré |
| `.pl-ember` / `filter: drop-shadow` animé (existant) | filtre animé, très coûteux | **interdit** : supprimé, ou remplacé par un dégradé radial fixe |
| Reflet `pl-shine` (SMIL `gradientTransform`) | repeint du reflet | il est déjà sur sa propre couche `plate-shine`. Il est mis en pause par `liveShine(false)` quand l'onglet est caché |

Aucun `filter:` animé, aucun `backdrop-filter`, aucun `animateMotion`/`offset-path`, aucune animation de `width`,
`height`, `top`, `left`, `stroke-dashoffset` ou `d` dans la bannière. Le reflet du marbre (`stroke-dashoffset` SMIL,
mode `live`) n'existe qu'en mode écu, et l'écu n'est plus animé (vignettes `still`). En mode bannière, il passe déjà
par `.rf-vein`, en transform.

### 5.4 Safari iOS

| Risque | Correctif |
|---|---|
| SMIL (`<animate startOffset>` d'arcanes-2, `pl-shine`) | Fonctionne, mais n'obéit pas à `animation-play-state`. Pause explicite par `svg.pauseAnimations()` (5.2). |
| `mask-image` | Toujours en double avec `-webkit-mask-image`, plus `-webkit-mask-size`/`-repeat` (le labo le fait déjà ; la règle est à garder). |
| `clip-path` CSS en `polygon()` sur `<i>` (étincelles) | Sûr. |
| `clipPath` SVG sur un `<g>` qui contient des enfants animés (givre-1) | Le découpage peut sauter sur iOS. Les fougères animées sont posées dans un calque dont le contour vient du `viewBox` + `overflow:hidden`, ou d'un `clipPath` sur un élément **fixe**. Contrôle visuel par Romain (section 6.5). |
| `backdrop-filter` | Interdit dans la bannière et l'éditeur. La barre collante a un fond plein `var(--bg)`. |
| `content-visibility` | iOS récent seulement. Sans lui, la bannière reste visible : pas de régression. |
| Unités `cqw` | Déjà utilisées, iOS 16 et plus. |
| `transform-box: fill-box` sur les `<g>` | Supporté. Toujours poser `transform-origin` explicitement. |

### 5.5 Ergonomie mobile

- **Cibles de 44 px au moins** : boutons `.seg` de l'éditeur et des onglets, `.sw` (vignettes), cartes de prestige, médailles cochables, bouton « Ma bannière », « Enregistrer », boutons tête/nom de la bannière en mode `edit`.
- **Pas de défilement horizontal à 320 px** :
  - la `.seg` de l'éditeur défile **dans** sa barre (`overflow-x:auto` sur la barre, `width:max-content` sur la `.seg`, comme `.lb-ed-nav`) ;
  - le débord des effets (`FX_BLEED`) est rogné par la colonne, comme le fait déjà `css/wide-shell.css`.
- **`.seg` collante** : sous l'aperçu (`top: var(--edprev)`), avec un fond opaque et une ombre portée sous la barre seulement. Aucune bordure latérale d'accent.

---

## 6. Plan de vérification mécanique

### 6.1 Commandes

Elles sont lancées par l'intégrateur, et par chaque lot sur sa part.

```sh
cd /Users/vadillo_r/Documents/Perso/Dev/DiceKdc-ossuaire
npm test                                   # node --test tests/*.test.js : tout vert
npm run build                              # scripts/build.mjs : worker/ régénéré (unlocks.js v2 recopié)
node tools/assets/gen-precache.cjs         # [I] réécrit la liste de sw.js (plate.css, banner-fx.css, prestige.js)
node tools/assets/gen-precache.cjs --check # « liste conforme », références toutes précachées, budget ≤ 4,5 Mo
grep -n "const CACHE" sw.js                # [I] valeur relevée par rapport à des-de-taverne-v96-ossuaire-6
```

### 6.2 Recherches qui doivent rendre 0

Sur `js/`, `css/`, `index.html` et `sw.js`, en excluant `docs/` et `worker/` (généré).

```sh
grep -rnE "slim|plate-slim" js/ui css                    # 0
grep -rnE "decor|DECORS|plate-decor|pro-grid-decor" js/ui/plate.js js/ui/profile.js js/ui/arms.js js/ui/reveal.js js/unlocks.js css/plate.css css/profile.css   # 0 (camp-orn.js et camp-route.css gardent la carte de campagne)
grep -rnE "look\.crown|PARTS\.crown|'crown'|headOrn|pro-grid-crown" js/unlocks.js js/ui/plate.js js/ui/arms.js js/ui/profile.js js/ui/reveal.js css/plate.css css/profile.css   # 0 (le mot crown existe ailleurs : icônes, setup, ossuaire)
grep -rnE "\bshape\b|SHAPES\[look" js/unlocks.js js/ui/profile.js js/ui/plate.js   # 0 (SHAPES interne d'arms.js toléré pour l'écu des vignettes)
grep -rnE "fxHtml|fxMargin|FX_MARGIN_MAX|plate-fx|sw-fx|fx-static|@keyframes fx-|'halo'|'flammes'|'arcane'" js css   # 0
grep -rnE "animateMotion|offset-path|motion-path" js css # 0
grep -rnE "\blb-|\blpr-|\bler-" js css                   # 0 (aucune classe de labo dans le jeu)
grep -rnE "backdrop-filter" css/plate.css css/banner-fx.css css/profile.css   # 0
grep -rn "maxlength=\"18\"\|maxlength=\"24\"" js/ui      # 0 (champs de pseudo à PSEUDO_MAX)
grep -rnE "plate-arms|plate-lvl" js css                  # 0
```

Les recherches qui doivent trouver quelque chose :
- `grep -c "need:" js/unlocks.js` : vérifier à la main qu'il y a 49 éléments verrouillés. Le test A le prouve déjà.
- `grep -n "plate.css\|banner-fx.css" index.html sw.js` : 2 + 2.

### 6.3 Contrôles sur le Worker

- `npm run build` doit réussir.
- Un test de `tests/profiles.test.js` (lot A) passe un look v1 complet (`shape`, `decor`, `crown`, `fx:'flammes'`, 3 médailles) par le chemin `cleanLook` du Worker et attend un look v2 stocké, sans 400 ni 403.
- Il n'y a pas de `wrangler dev` à lancer pour ce contrôle.

### 6.4 Scénarios sans interface

- Lancés uniquement en Chrome sans interface (`chrome-headless-shell` de `/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/…`, `NODE_PATH=/Users/vadillo_r/Documents/Perso/Dev/DostoMap/node_modules`).
- Le script est écrit dans `/tmp` (pas dans le dépôt).
- Serveur statique sur un port libre, vérifié d'abord avec `lsof -ti :<port>`. Jamais 5173, 8081, 8830 ni 8831. Arrêté ensuite.
- L'API du Worker est simulée par `page.route` : profils, classement, Lobby.
- Chaque scénario tourne à **320 × 640** et **390 × 844**.

Contrôles communs, sur chaque écran :
- 0 erreur console ;
- `document.documentElement.scrollWidth <= innerWidth` ;
- chaque `button`, `[role=tab]` et `.sw` visible fait au moins 44 px en hauteur, et en largeur pour les boutons d'icône.

| Scénario | Contrôles |
|---|---|
| **Profil (le mien)** | Onglets « Statistiques » (sélectionné) puis « Exploits ». Une `.plate` sans `.plate-arms` ni `.plate-lvl`. 2 `.plate-medals li`. Médaillon présent. Bouton « Ma bannière ». |
| **Profil (quelqu'un d'autre)** | Pas de `.seg` d'onglets. Statistiques visibles. Pas de bouton d'édition. |
| **Éditeur** | 8 rubriques. Après un défilement de 2 000 px, la `.seg` reste en haut (`getBoundingClientRect().top` ≈ hauteur de l'aperçu) et l'aperçu aussi. Cadres et effets groupés par famille, puis triés par rareté. Une pièce verrouillée est `disabled` avec son palier. Choisir hermine, puis vair : le motif est présent dans l'aperçu et dans la pastille. Ciel étoilé, puis Constellations : la seconde a plus d'étoiles et des traits de figures. Enregistrer, puis vérifier que le corps PATCH est un look v2 à 10 clés exactement. |
| **Migration** | Un profil simulé avec un look v1 (`field:'chevron'`, `fx:'flammes'`, `decor:'dragon'`, `crown:'ailes'`, 3 médailles, frame `or`) s'affiche avec `f-plein`, sans effet, cadre `fr-or` gardé, 2 médailles. |
| **Classement** | 25 lignes. Les bannières font 300 × 68 (rapport de `getBoundingClientRect` ≈ 300/68). Pastille `.plate-rkn` avec le bon numéro. Au plus 6 `.plate:not(.is-still)`. Après défilement, les bannières sorties passent `.is-still`. `document.getAnimations().filter(a => a.playState === 'running').length` ≤ 6 × 110. |
| **Onglet caché** | Après `visibilitychange` simulé (`Object.defineProperty(document,'visibilityState',…)` + événement), `html.bfx-hidden` est posé, 0 animation `running` dans les `.plate`, et `pauseAnimations` a été appelé sur les SVG à SMIL (`svg.animationsPaused()`). |
| **Mouvement réduit** | `emulateMedia({ reducedMotion: 'reduce' })` : 0 animation `running` dans les `.plate`. Chaque effet garde au moins un élément d'opacité calculée > 0. |
| **En ligne et révélation** | Écran de duel avec 2 bannières h 68 et le niveau de l'adversaire calculé depuis `wins`/`unlocks`. Révélation après une partie simulée qui franchit `w5` : la carte montre la médaille T2 et « Tête Barbare ». |
| **Pseudo** | Saisie de 20 caractères à la création et au renommage : 14 retenus. Un profil existant de 18 caractères s'affiche coupé (ellipsis), sans débordement. |

En mode sans interface, `requestAnimationFrame` peut être bridé. Le rendu des animations n'est pas jugé ici, on ne
compte que des états.

### 6.5 Contrôles visuels (Romain)

Ils ne sont pas faits par les agents. L'intégrateur donne l'URL de son serveur de développement (Romain lance
`npm run dev` lui-même), et la liste de ce qu'il faut regarder :
- la bannière au profil et au classement, à 320 et 390 px ;
- givre-1 allégé, comparé au labo ;
- Ciel étoilé puis Constellations ;
- hermine et vair ;
- le médaillon pour chaque rang ;
- la fluidité sur iPhone du classement avec 6 effets (calque `over` en mode `screen`) ;
- l'image figée en mouvement réduit.

---

## 7. Questions ouvertes

Seulement ce qu'un humain doit trancher. Le contrat applique la valeur par défaut indiquée, pour que les lots
avancent.

1. **Droits acquis (`LEGACY_NEED`).** Un joueur garde-t-il une pièce ou une tête dont le palier devient plus dur ? Exemples : royal passe de 1 000 trophées à 100 victoires, constellations de « finir une campagne » à 200 parties. *Défaut : oui, rien n'est repris.* La version stricte reprend ces pièces, et `fixLook` les ramène au défaut à l'affichage.
2. **12 nouveaux paliers et `UNLOCK_RULES` 2.** Leur effet rétroactif est une cascade de révélations à la prochaine ouverture et +200 XP par palier, donc des niveaux et des rangs de prestige qui montent pour les anciens joueurs. *Défaut : accepté.* Les libellés proposés (Mains tièdes, Héraut du fion, Oreille absolue…) sont à valider.
3. **Réattribution des têtes et des fonds.** Elle sort de la proposition du catalogue (2.3, entre crochets), surtout :
   - gironne passe en T2 ;
   - braise et fer sont inversés pour l'ordre de la famille ;
   - etoiles passe en T3 et marbre en T4, pour la famille des ciels ;
   - cinq meubles et cinq fonds deviennent libres.

   *Défaut : la table 2.3.*
4. **Onglet « Campagnes » du panneau Moi.** Il n'est pas cité dans la décision « Statistiques + Exploits ». *Défaut : on le garde, en troisième onglet, sur mon profil seulement.* L'autre option est de le supprimer ou de le déplacer.
5. **givre-1 au classement**, si le lot C ne parvient pas à l'alléger sous 32 Ko sans changer le rendu. *Défaut : figé au classement seulement.*
6. **Calque `over` en `mix-blend-mode: screen`**, si Romain voit des saccades sur iPhone au classement. Faut-il retirer le mélange au classement seulement (le rendu change un peu) ?
