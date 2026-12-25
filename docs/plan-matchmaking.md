# Matchmaking en ligne du mode Classique : plan

## Résumé (à valider)

1. La table en direct actuelle ne peut pas servir contre un inconnu : l'appareil calcule le coup et envoie l'état entier, le serveur l'enregistre sans vérifier aucune règle (`scripts/worker.js:172-182`), et la graine des dés voyage dans l'état (`js/game.js:38`, `689-696`), donc chaque client peut prédire ses lancers.
2. Le moteur `js/game.js` tourne tel quel hors navigateur : 900 parties simulées sous Node sans le modifier, avec une graine tirée par `crypto` avant chaque lancer. Le serveur peut donc lancer les dés et faire autorité sans réécrire les règles.
3. Deux nouveaux Durable Objects : `Lobby` (un seul, la file d'attente) et `Match` (un par duel, arbitre). `Table` et son protocole ne bougent pas, les appareils pas à jour continuent de jouer entre amis.
4. Le client n'envoie plus des états mais des intentions (`roll`, `toggle`, `keep`, `bank`, `farkle`) ; le serveur valide, tire les dés, diffuse l'état public (sans graine) et tient l'horloge par alarme.
5. Format proposé pour la V1 : duel à 2, 6 dés, objectif fixe 3 000, une seule file. Appariement par trophées avec une fenêtre qui s'élargit (±100, puis +50 toutes les 5 s, tout le monde après 30 s), parce que la population est petite (500 profils au plus, `worker.js:222`).
6. Délais : 30 s par décision, délai dépassé = tour perdu, 2 dépassements de suite ou 60 s d'absence = défaite par abandon. Pas d'« Annuler », pas de TDB. Fion arbitré par le serveur depuis `PROTO = 2` (D6), avec des provocations.
7. Identité : profil obligatoire (« Qui es-tu ? » existe déjà), pas d'invité. Il n'y a aucune authentification dans l'app : n'importe qui peut jouer sous n'importe quel profil, le renommer ou le supprimer. C'est le vrai risque si l'app s'ouvre à des inconnus, avant la triche aux dés.
8. Présentation recommandée : une quatrième bannière « En ligne » sur l'écran Jouer, qui ouvre une page de mode (ton profil, le format, « Chercher un adversaire »). L'onglet Table reste la table privée entre amis. La fusion Table + En ligne est décrite en option B, je la garderais pour plus tard.
9. Coût : tout tient dans le plan gratuit à cette échelle. La limite la plus proche est la durée d'éveil des objets, de l'ordre de 200 duels par jour (estimation, une hypothèse de facturation non relue), loin devant les requêtes et les écritures.
10. Quatre lots : serveur et noyau pur, protocole client, interface, tests. Les lots client et interface touchent des fichiers aujourd'hui modifiés et non commités (livraison ordinateur) : ils partent après elle. Rien n'a été vu à l'écran, aucun fichier du projet n'a été modifié.

### Décisions à trancher

| # | Question | Ma recommandation |
|---|---|---|
| D1 | Où vit « En ligne » : bannière sur Jouer (A), fusion avec l'onglet Table (B), ou bascule dans la page Classique (C) ? | A. C'est là qu'on choisit sa partie, la barre garde 5 onglets, et l'écran Jouer n'existe que sans partie en cours, ce qui évite d'écraser une partie locale. |
| D2 | Format : objectif fixe ou choisi ? Combien de joueurs ? | Duel à 2, 6 dés, objectif fixe 3 000, une seule file. Deux files couperaient en deux une population déjà petite. À 2 000 les bots finissent en 3 tours chacun, trop court pour qu'un classement ait un sens. |
| D3 | Un classement en ligne séparé, ou les trophées actuels ? | Les trophées actuels en V1 (même calcul, `js/elo.js`), avec un bilan « En ligne : V-D » à part. Un classement séparé n'a d'intérêt que si on ferme aussi `POST /api/results`, que tout le monde peut appeler avec n'importe quels scores. **Depuis : cote en ligne à part** (`rateDuel`, `js/elo.js`). |
| D4 | Profil obligatoire ou invité accepté ? | Profil obligatoire. Sans profil il n'y a ni trophées pour apparier ni résultat à noter. |
| D5 | Verrouiller un profil à un appareil pour l'en-ligne (clé d'appareil) ? | Pas en V1 : ça casse « un profil utilisable partout sans compte », ta décision du 16 décembre. À revoir avant d'ouvrir l'app au-delà du cercle actuel. |
| D6 | TDB et Fion en ligne ? | TDB : non. Fion : oui depuis `PROTO = 2`, arbitré par le serveur. Règle « au premier qui crie » : dès qu'il reste 3 dés lancés (`canCallFion`), les deux places peuvent envoyer `fion` quel que soit le tour ; le premier message reçu gagne, l'autre arrive avec un `rev` dépassé (`no`, why `rev`). Le moteur tranche (`G.fion`) : lanceur juste → brelan, main chaude ; adversaire juste → tour du lanceur perdu ; lanceur à tort → tour perdu ; adversaire à tort → −500 sur son score (pas sous 0), le lanceur continue. Avec, des provocations (8 images + phrases, délai anti-spam imposé par le serveur), jamais stockées. |
| D7 | Délai dépassé : tour perdu, ou encaissement automatique de ce qui est acquis ? | Tour perdu. C'est la seule règle qui ne se discute pas quand rien n'est sélectionné, et elle décourage de faire traîner. |
| D8 | Délais : 30 s par décision, abandon après 2 dépassements de suite ou 60 s d'absence ? | Oui. À ajuster après les premières vraies parties. |
| D9 | « Rien ne marque » : le joueur appuie lui-même, comme aujourd'hui ? | Oui, le serveur vérifie seulement que c'est vrai. Il ne l'applique de lui-même qu'au délai dépassé. |
| D10 | File vide : que propose-t-on ? | La recherche continue pendant qu'on navigue (pastille sur l'onglet Jouer). Après 45 s, un texte propose d'ouvrir une table ou de jouer contre un bot, sans rien lancer tout seul. |
| D11 | Abandon volontaire : défaite complète pour les trophées ? | Oui, sauf si l'adversaire n'a jamais été « prêt » : duel annulé, rien n'est compté. |
| D12 | Revanche contre le même adversaire ? | Oui, si les deux la demandent dans les 30 s, dans le même objet `Match`, comptée normalement. |
| D13 | Émotes ou messages entre joueurs ? | Rien en V1. Pas de texte libre, donc rien à modérer à part le nom. |
| D14 | Nom affiché : liste de mots refusés côté serveur ? | Oui, courte, appliquée à l'entrée en file (pas à la création du profil, pour ne rien changer au jeu entre amis). |
| D15 | Illustration de la bannière « En ligne » (`img/modes/online.webp`) : qui la fait ? | Toi ou Figma. En attendant, le lot interface reprend l'art de Classique, signalé comme provisoire. |
| D16 | Déploiement : la migration ajoute deux classes de Durable Objects à la prod. D'accord pour la passer sur une préprod d'abord ? | Oui. Je n'ai pas trouvé de configuration de préprod dans `wrangler.jsonc` : à me dire comment tu la déploies. |

Fichier : `/private/tmp/claude-503/s/766124109821/scratchpad/matchmaking/PLAN.md`. Script de simulation : `/private/tmp/claude-503/s/766124109821/scratchpad/matchmaking/sim.mjs`.

---

## 0. Méthode et limites

- Lecture du code (fichiers et lignes cités), plus une simulation sous Node 25 du moteur piloté « comme un serveur » (`sim.mjs`). Aucun serveur lancé, aucun navigateur, aucun fichier du projet modifié.
- Documentation Cloudflare relue par Context7 (Durable Objects : API d'état, exemple d'hibernation, alarmes, tarifs). Ce qui a été relu et ce qui ne l'a pas été est listé en 1.5. Les points non relus sont marqués « à vérifier » là où ils servent.
- L'arbre de travail contient des modifications non commitées (`index.html`, `js/app.js`, `js/core.js`, `js/ui/game.js`, `js/ui/ranking.js`, `js/ui/shell.js`, entre autres) : c'est la livraison ordinateur en cours. Les lignes citées sont celles de l'arbre de travail du 18 décembre, branche `preprod`, après le commit `b77bb17` (v92).

---

## 1. L'existant, mesuré dans le code

### 1.1 Comment marche une table en direct

**Routage.** `GET /api/table/CODE` avec `Upgrade: websocket` : le Worker vérifie le code (5 caractères, `worker.js:14`, `30`) et passe la requête à l'objet `Table` nommé par ce code (`worker.js:34`). Un code = un objet.

**Protocole** (tout est du JSON texte) :

| Sens | Message | Rôle | Où |
|---|---|---|---|
| serveur → client | `{type:'state', rev, game, canUndo, peers, seats}` | état complet, envoyé à la connexion et après chaque modification (avec `by` et `op`) | `worker.js:67`, `108-111`, `200` |
| serveur → client | `{type:'state', …, rejected:true}` | modification refusée (mauvais `rev`), voici l'état à jour | `worker.js:168-171` |
| serveur → client | `{type:'peers', peers, seats}` | un appareil arrive, part ou choisit sa place | `worker.js:145-147` |
| client → serveur | `{type:'act', rev, by, game}` | « voici le nouvel état entier » | `worker.js:174-182`, `core.js:383` |
| client → serveur | `{type:'undo', rev, by}` | revenir d'un état en arrière (200 gardés) | `worker.js:183-190`, `15` |
| client → serveur | `{type:'reset', rev, by, game}` | nouvelle partie ou abandon (`game:null`) | `worker.js:191-197` |
| client → serveur | `{type:'seat', by, name}` | « je suis tel joueur », gardé dans l'attachement du WebSocket | `worker.js:157-164` |
| les deux | `{"type":"ping"}` / `{"type":"pong"}` | réponse automatique, sans réveiller l'objet | `worker.js:56`, `live.js:192` |

**Qui fait autorité.** L'appareil. `core.act` applique la fonction du moteur sur place, puis envoie l'état obtenu (`core.js:375-387`). Le serveur ne garde que l'ordre : un numéro de version `rev`, et le premier arrivé gagne (`worker.js:168`). Sa seule vérification du contenu est `g.v === 1` (`worker.js:172`). Il ne connaît aucune règle du Farkle : `worker.js` n'importe pas `game.js` (`worker.js:8-10`).

**Reprise après coupure.** Le client garde ses coups non confirmés dans une file persistée (`live.js:102-110`, `57-59`). Il se reconnecte avec un délai qui double de 1 à 15 s (`live.js:164-169`), envoie un ping toutes les 15 s et relance la connexion après 40 s de silence (`live.js:51`, `188-196`), ainsi qu'au retour du réseau ou de l'onglet (`live.js:52-53`). Au premier état reçu, si personne n'a joué entre-temps il rejoue sa file, sinon il la jette et prend l'état du serveur, avec le message « Un autre appareil a joué pendant la coupure » (`live.js:219-242`, `core.js:491-493`).

**Appareil en retard de version.** Le protocole ne négocie rien. Trois garde-fous existent autour :
- l'état porte `v: 1` et le serveur refuse le reste (`worker.js:172`) ;
- `tests/compat.test.js` vérifie qu'un ancien moteur (copie dans `tests/fixtures/v1`) accepte un état neuf, et l'inverse ;
- le service worker installe chaque version d'un bloc et l'app se recharge quand la nouvelle prend la main (`sw.js:192-194`, `app.js:600-604`).

Ce qui reste possible : un appareil ancien joue avec ses règles et renvoie un état entier, qui écrase celui des autres. Entre amis à une même table, c'est toléré. Contre un inconnu, non.

**Bots à une table.** L'appareil qui a lancé la partie fait jouer les bots (`core.js:409`, `app.js:148`), les autres prennent le relais après 8 s (`app.js:177`).

**Liste des tables.** Chaque table annonce son état à l'objet `Profiles` par un appel direct entre objets (`worker.js:77-102`, `98`, `616-627`). L'onglet Table la relit toutes les 8 s tant qu'il est ouvert (`table.js:79-89`).

### 1.2 Ce qui se réutilise pour un duel contre un inconnu

| Brique | État | Remarque |
|---|---|---|
| `js/game.js`, `js/rules.js`, `js/powers.js` | réutilisables tels quels côté serveur | aucun accès au DOM (`grep document/window/localStorage` : 0), le seul import de `game.js` est `rules.js` et `powers.js` (`game.js:2-3`) |
| Mode « dés de l'app » (`virtual`) | c'est exactement le format en ligne | `rollDice`, `toggleRolled`, `keepAndReroll`, `bank`, `farkle`, `rollScores` (`game.js:705-743`, `182-250`) |
| Forme de l'état `v: 1` | gardée | l'écran de jeu `js/ui/game.js` lit `g.turn.roll` et n'a pas besoin de la graine |
| `rate()` de `js/elo.js` | réutilisable | ne compare que les scores (`elo.js:69`) : un abandon se note avec des scores fictifs 1 et 0 |
| `Profiles.postResult` | réutilisable par appel entre objets | calcule déjà les trophées à partir de ses propres valeurs (`worker.js:722-738`) et ignore les doublons par identifiant de partie (`worker.js:697`) |
| Schéma « WebSocket + hibernation + réponse automatique au ping » | à recopier | `worker.js:56`, `66`, `114-127` (places relues dans les attachements après un réveil) |
| Reconnexion du client | logique à recopier, sans la file hors ligne | `live.js:137-196` |
| « Qui es-tu ? » | prêt | `js/ui/me.js:7`, `76-82`, `96-120` |
| Écran de fin, bloc Trophées | réutilisable | `js/ui/over.js:25-40` |
| Pastille sur un onglet | réutilisable | `shell.js:92-99` |

Ce qui ne se réutilise pas : la classe `Table` elle-même et `js/live.js`. Les modifier pour l'en-ligne casserait la table entre amis des appareils pas à jour.

### 1.3 Triche : ce qui est possible aujourd'hui

Vérifié par lecture, et pour les deux premiers points par `sim.mjs` :

1. **Dés prévisibles.** La graine est dans l'état (`game.js:38`), le générateur est déterministe (`game.js:689-696`). Deux lancers depuis le même état donnent les mêmes dés (simulation : `535463` deux fois). Un client peut calculer son prochain lancer avant de décider.
2. **« Rien ne marque » sans contrôle.** `farkle()` ne vérifie pas que le lancer ne marque rien (`game.js:241-250`). Sans intérêt pour tricher soi-même, mais le serveur devra le contrôler.
3. **État arbitraire.** Un client peut envoyer `{type:'act', game:{v:1, …}}` avec le score qu'il veut : accepté (`worker.js:174-182`).
4. **Annuler et remettre à zéro** sont ouverts à tout appareil connecté (`worker.js:183-197`).
5. **Résultats.** `POST /api/results` est public : n'importe qui peut envoyer une partie inventée avec les identifiants de profils qu'il veut, et ces identifiants sont publics (`GET /api/profiles`, `worker.js:581-587`). Les trophées sont donc déjà falsifiables.
6. **Profils.** `PATCH` et `DELETE /api/profiles/:id` sont ouverts à tous (`worker.js:501-506`). C'est ta décision « profils partagés, sans compte ». Contre des inconnus, c'est le risque numéro un : pas besoin de tricher aux dés quand on peut renommer ou supprimer l'adversaire.

Conséquence pour l'en-ligne : le serveur doit tenir l'état, tirer les dés, n'accepter que des intentions, et être le seul à pouvoir poster le résultat d'un duel (voir 2.7).

### 1.4 Coût, plan gratuit, nombre d'objets, hibernation

Chiffres du plan gratuit relus dans la doc tarifaire (Context7) :

| Ressource | Plan gratuit | Ce qui la consomme |
|---|---|---|
| Requêtes vers les objets | 100 000 par jour | requêtes HTTP, appels entre objets, déclenchements d'alarme, messages WebSocket entrants comptés à 1 pour 20 |
| Durée | 13 000 Go·s par jour | temps pendant lequel un objet est en mémoire |
| Lignes écrites (SQLite) | 100 000 par jour | chaque `put`/`delete` clé-valeur, chaque `setAlarm` (1 ligne) |
| Lignes lues | 5 millions par jour | chaque `get` |
| Stockage | 5 Go au total | facturé tant que les données ne sont pas supprimées |

Mesure d'un duel (300 parties de bots par objectif, `sim.mjs`) :

| Objectif | Coups du moteur (moyenne / max) | Lancers | Changements de tour | Taille max de l'état public |
|---|---|---|---|---|
| 2 000 | 56 / 147 | 17 | 6 | 1,9 Ko |
| 3 000 | 84 / 171 | 26 | 9 | 2,2 Ko |
| 4 000 | 108 / 208 | 33 | 12 | 2,5 Ko |

Ce sont des bots : des humains joueront plus de tours, compter le double par prudence.

Estimation par duel à 3 000, en doublant : environ 170 messages entrants, soit 9 requêtes facturées, plus 2 connexions, 3 ou 4 appels entre objets et quelques alarmes : une vingtaine de requêtes. Environ 170 écritures d'état et 60 `setAlarm` (une par lancer, pas par clic) : 230 lignes écrites.

| Limite | Duels par jour avant de la toucher |
|---|---|
| Requêtes (100 000) | environ 5 000 |
| Lignes écrites (100 000) | environ 430 |
| Durée (13 000 Go·s) | environ 200, si un objet éveillé est compté à 128 Mo et qu'un duel le tient éveillé 8 min (hypothèse de facturation à vérifier, non relue) |

À l'échelle actuelle (500 profils au plus), on est loin de toutes. Les mêmes quotas servent aussi aux tables et aux profils. À surveiller si l'usage décolle : sur le plan gratuit, les quotas sont journaliers (ce qui se passe exactement une fois le quota atteint n'a pas été relu). Le plan payant facture au-delà de l'inclus (1 million de requêtes et 400 000 Go·s par mois, puis 0,15 $ par million de requêtes et 12,50 $ par million de Go·s, chiffres relus). L'inclus mensuel du plan payant est du même ordre que le gratuit cumulé sur un mois : il n'apporte pas de marge, seulement l'absence de coupure.

**Hibernation.** Relu : `acceptWebSocket` permet de retirer l'objet de la mémoire en gardant les connexions ouvertes, et un message entrant le recrée (le constructeur repasse). La réponse automatique au ping ne le réveille pas. Donc un joueur seul dans la file ne coûte rien pendant qu'il attend, à condition de ne garder aucun `setTimeout` en cours dans l'objet : tout délai passe par une alarme. (Qu'un minuteur en attente empêche l'hibernation est à vérifier, non relu.) L'état en mémoire est perdu à chaque réveil : la file se reconstruit depuis les attachements des WebSockets, comme le fait déjà `Table.seats()` (`worker.js:114-127`).

**Nombre d'objets.** Un objet `Match` par duel. Je n'ai pas relu de plafond sur le nombre d'objets. Ce qui compte, c'est le stockage : un `Match` terminé doit effacer ses données (alarme de ménage 10 min après la fin), sinon elles restent facturées. À noter : la classe `Table` actuelle ne nettoie jamais rien (aucun `deleteAll` ni alarme dans `worker.js`), chaque code de table utilisé laisse son état et son historique.

**Limite par objet.** 32 768 WebSockets hibernables par objet : le `Lobby` unique suffit largement.

### 1.5 Ce qui a été relu dans la doc Cloudflare, et ce qui ne l'a pas été

Relu (Context7, `developers.cloudflare.com/durable-objects`) :
- `ctx.acceptWebSocket(ws, tags?)` : au plus 10 étiquettes de 256 caractères ; `ctx.getWebSockets(tag?)` filtre par étiquette.
- Gestionnaires `webSocketMessage(ws, message)`, `webSocketClose(ws, code, reason, wasClean)` ; `ws.serializeAttachment()` / `deserializeAttachment()` pour retrouver l'état d'une connexion après un réveil.
- Date de compatibilité à partir du 2026-04-07 : le runtime répond lui-même aux trames de fermeture, appeler `ws.close()` dans `webSocketClose` reste sans danger. Le projet est au `2026-11-01` (`wrangler.jsonc`).
- `ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(req, res))` : 2 048 caractères au plus de chaque côté, ne réveille pas l'objet.
- Alarmes : `ctx.storage.setAlarm(ms)`, `getAlarm()`, gestionnaire `alarm(alarmInfo)` avec `retryCount` et `isRetry` ; exécution au moins une fois, jusqu'à 6 nouvelles tentatives à partir de 2 s si le gestionnaire jette ; une seule exécution d'`alarm()` à la fois par objet ; une alarme ne se répète pas d'elle-même.
- Tarifs du tableau 1.4, ratio 20 pour 1, `setAlarm` = 1 ligne écrite, stockage facturé jusqu'à suppression.

Non relu, à vérifier par l'agent du lot serveur avant de coder :
- taille maximale d'un attachement de WebSocket (l'attachement de la file reste petit : moins de 300 octets) ;
- une seule alarme par objet, un nouveau `setAlarm` remplaçant le précédent (la doc relue le laisse entendre : « the most recent `setAlarm()` call ») ;
- `ctx.storage.deleteAll()` et `deleteAlarm()` pour le ménage ;
- facturation de la durée (128 Mo comptés, objet hiberné non facturé) ;
- plan gratuit limité aux classes SQLite (les deux classes actuelles le sont déjà, `wrangler.jsonc`, migrations v1 et v2) ;
- messages de ping traités par la réponse automatique : comptés ou non dans les requêtes.

---

## 2. Le matchmaking

### 2.1 Architecture

```
 appareil A ──ws──┐                               ┌──ws── appareil B
                  ▼                               ▼
            /api/lobby  ───────►  Lobby (1 objet, « global »)
                                    │  apparie, crée le duel par appel entre objets
                                    ▼
            /api/match/ID ─────►  Match (1 objet par duel)
                                    │  moteur js/game.js, dés, horloge (alarme)
                                    ▼
                                  Profiles.postOnline()  →  trophées, historique
```

- **`Lobby`** : un seul objet (`idFromName('global')`), classe SQLite sans table. Les joueurs en attente sont ses WebSockets ; leur fiche (`pid`, nom, tête, trophées, heure d'entrée) est dans l'attachement.
- **`Match`** : un objet par duel (`idFromName(matchId)`, identifiant tiré par le Lobby). Il garde l'état complet, tire les dés, valide les intentions, tient l'horloge, poste le résultat, puis s'efface.
- **`Table`** et **`Profiles`** : `Table` inchangée. `Profiles` reçoit une méthode appelée par `Match` et deux garde-fous (2.7).
- Routes ajoutées dans `scripts/worker.js` : `/api/lobby` (WebSocket), `/api/match/ID` (WebSocket), `/api/online` (GET : nombre de joueurs en file et en duel, pour la page En ligne).
- Configuration : liaisons `LOBBY` et `MATCHES`, migration `v3` avec `new_sqlite_classes: ["Lobby", "Match"]`, dans `wrangler.jsonc` et `wrangler.embed.jsonc`.
- Build : `scripts/build.mjs` copie aujourd'hui quatre fichiers vers `worker/` (`worker.js`, `elo.js`, `stats.js`, `unlocks.js`). Il faut y ajouter `game.js`, `rules.js`, `powers.js` et les nouveaux modules.

### 2.2 Le serveur lance les dés : faisable avec le moteur pur

Oui, sans modifier `js/game.js`. La méthode, vérifiée par `sim.mjs` (900 parties terminées sur 900, aucun coup refusé) :

1. Le `Match` garde l'état complet, graine comprise, dans son stockage.
2. Avant toute action qui lance des dés (`rollDice`, `keepAndReroll`, et `fion` : le lanceur qui a raison relance tous les dés), il remplace `state.seed` par 32 bits tirés avec `crypto.getRandomValues`. Le moteur tire ensuite ses dés de cette graine fraîche (`game.js:699-702`). Le hasard d'un lancer ne dépend donc d'aucune valeur connue du client.
3. Il n'envoie aux clients que la « vue publique » : l'état sans `seed`.
4. Il n'accepte que des intentions du joueur dont c'est le tour (sauf `fion`, permis aux deux places depuis `PROTO = 2`), et applique lui-même la fonction du moteur. Une fonction du moteur qui rend le même objet signifie « coup illégal » (convention déjà en place : `core.js:377`) : l'intention est refusée.
5. Contrôles ajoutés autour du moteur, parce qu'il ne les fait pas : `farkle` accepté seulement si `turn.roll` existe et `rollScores(state)` est faux ; `fion` accepté seulement si `canCallFion(state)` (sinon `no`, why `fion`) ; `tdb`, `undo`, `reset` inconnus du protocole.

Le moteur est pur et synchrone : une intention coûte un `clone` JSON d'un état de 2 Ko. Aucun souci de temps processeur.

### 2.3 La file d'attente

**Entrée.** Le client ouvre `/api/lobby` et envoie `hello` avec son `pid`. Le Lobby lit le profil chez `Profiles` (nom, tête, trophées : la valeur du serveur, jamais celle du client), refuse si le profil n'existe pas, si le nom est refusé (2.6), si le protocole est trop ancien, ou si ce `pid` est déjà en file ou en duel (l'ancienne connexion en file est fermée et remplacée ; un duel en cours est signalé au client pour qu'il le reprenne).

**Appariement.** À chaque entrée et à chaque alarme, pour chaque paire possible :

```
écart = |trophées A − trophées B|
fenêtre(t) = 100 + 50 × floor(t / 5 s)      t = attente du plus ancien des deux
fenêtre = illimitée dès que t ≥ 30 s
appariés si écart ≤ fenêtre
```

On sert d'abord le joueur qui attend depuis le plus longtemps, avec le candidat le plus proche en trophées. La fonction est pure (`pair(file, maintenant)`) et testée sous Node.

**Alarme.** Aucune tant qu'il y a moins de 2 joueurs (l'objet dort). À 2 joueurs ou plus sans appariement possible, une seule alarme à l'instant exact où la première fenêtre s'ouvre, calculé depuis la formule. Pas de boucle de sondage.

**Pourquoi une fenêtre si courte.** Les trophées démarrent à 300 et montent d'environ 280 avec la seule expérience (`elo.js:5-6`, `12`). Avec quelques dizaines de joueurs, attendre plus de 30 s pour un adversaire « de son niveau » n'a pas de sens : mieux vaut jouer.

**File vide.** Le cas le plus fréquent au début. La recherche reste ouverte tant que l'app est ouverte, on peut naviguer (pastille sur l'onglet Jouer). Après 45 s, la page de recherche ajoute : « Personne pour l'instant. Ouvre une table pour un ami, ou joue contre un bot en attendant. » Rien n'est lancé automatiquement. La page En ligne affiche avant de chercher « N joueurs en ligne » (`GET /api/online`).

**Sortie.** `cancel`, fermeture de la connexion ou de l'app : le joueur quitte la file. Pas de pénalité.

### 2.4 Le cycle complet

États du client (`online.phase`) :

```
 idle ──chercher──► searching ──found──► found ──les deux prêts──► playing ──fin──► over
   ▲                    │                  │                          │               │
   │◄──── annuler ──────┘                  │ l'autre pas prêt (15 s)  │ abandon,      │ revanche (les deux, 30 s)
   │◄───────── duel annulé, retour en file ┘                          │ délais        ├──► playing
   │◄──────────────────────────────────────────────── nouvelle recherche ◄────────────┘
```

| Étape | Ce qui se passe |
|---|---|
| Chercher | connexion au Lobby, `hello`, réponse `queued` (position, joueurs en ligne) |
| Trouvé | le Lobby crée le `Match` par appel entre objets (joueurs, trophées, un jeton secret par joueur), envoie `found` à chacun (identifiant du duel, son jeton, fiche de l'adversaire) et ferme leurs connexions de file |
| Prêt | chaque client ouvre `/api/match/ID`, envoie `join` avec son jeton. L'écran « adversaire trouvé » dure 3 s puis envoie `ready` tout seul (un bouton « Prêt » n'apporterait qu'une occasion d'attendre). Si l'un des deux n'est pas prêt 15 s après la création : duel annulé, rien n'est compté, celui qui était prêt retourne en file avec son ancienneté |
| Partie | le serveur tire au sort qui commence (`crypto`), crée la partie (`newGame` : 2 joueurs, `virtual`, 6 dés, objectif 3 000), diffuse `state`. Ensuite : intentions, états, horloge |
| Abandon | intention `resign` (menu de la partie, avec confirmation) : défaite immédiate |
| Déconnexion | voir 2.5 |
| Fin | `phase: 'over'` par le moteur (`game.js:412-416`), ou abandon, ou forfait. Le `Match` appelle `Profiles.postOnline`, reçoit les écarts de trophées, diffuse `over` |
| Revanche | chaque joueur peut envoyer `rematch` ; si les deux l'ont fait dans les 30 s, nouvelle partie dans le même objet, le gagnant commence (l'autre joueur en cas d'égalité ; `G.rematch`, `js/game.js`), nouveau résultat |
| Ménage | 10 min après la dernière fin de partie sans revanche, le `Match` efface son stockage |

Égalité de scores à la fin : le moteur rend deux vainqueurs (`game.js:424-427`), `rate()` compte un demi-point chacun (`elo.js:69`). Rien à ajouter.

### 2.5 Délais, inactivité, adversaire qui quitte

Une seule alarme par `Match`, posée sur la prochaine échéance parmi : délai de décision, délai d'absence, délai « prêt », délai de revanche, ménage.

| Situation | Règle proposée | Détail |
|---|---|---|
| Décision | 30 s | l'horloge repart à chaque lancer et à chaque début de tour. Cocher ou décocher un dé ne la relance pas |
| Délai dépassé | tour perdu | appliqué par le serveur comme un « rien ne marque », avec `last.type = 'timeout'` pour l'affichage. C'est le seul cas où le serveur met fin au tour de lui-même (D9) |
| 2 délais dépassés de suite par le même joueur | défaite par abandon | couvre l'app laissée ouverte sans joueur |
| Connexion perdue | la partie continue | l'adversaire voit « Connexion perdue, il a 60 s pour revenir ». L'horloge de décision continue de tourner |
| Absent 60 s d'affilée | défaite par abandon | le présent gagne tout de suite, sans attendre les délais de tour |
| Les deux absents | le premier délai d'absence échu perd | pas de match fantôme : l'objet se termine seul par ses alarmes |
| Retour après coupure | reprise | le client rouvre `/api/match/ID`, renvoie `join` avec son jeton (gardé sur l'appareil), reçoit l'état complet et l'échéance. Aucun coup en attente n'est rejoué, contrairement à la table (`live.js:226-233`) |
| App fermée puis rouverte | reprise proposée | l'identifiant du duel et le jeton sont persistés ; à l'ouverture, si le duel est encore en cours, on y retourne directement |
| Abandon volontaire | défaite complète | sauf avant que les deux soient prêts : annulation |

Le compte à rebours affiché vient du serveur : chaque `state` porte `deadline` et `now` (heure du serveur), le client corrige l'écart d'horloge. La page étant animée par CSS, pas besoin d'un message par seconde.

Trophées d'un abandon ou d'un forfait : `rate()` avec les scores fictifs 1 (présent) et 0 (parti), quels que soient les scores de la partie.

### 2.6 Identité et modération

**Identité.** Profil obligatoire. « Chercher un adversaire » sans profil ouvre « Qui es-tu ? » (`me.js:96`), puis lance la recherche. Le profil doit exister côté serveur avec un identifiant : `setMe` le crée déjà (`me.js:43-50`) ; hors ligne, la recherche est de toute façon impossible.

Ce que le serveur garantit en V1 : un `pid` n'est que dans une file ou un duel à la fois ; le nom, la tête et les trophées affichés viennent de `Profiles`, pas du client. Ce qu'il ne garantit pas : que la personne derrière l'appareil est bien « ce » profil. C'est la nature de l'app aujourd'hui (D5).

**Jeton de duel.** Tiré par le Lobby (128 bits), donné au seul joueur concerné, gardé par le `Match`. Il passe dans le premier message du WebSocket, pas dans l'URL. Il empêche un tiers de prendre une place dans un duel en cours, rien de plus.

**Modération minimale.**
- Le seul texte libre visible par un inconnu est le nom (18 caractères, `elo.js:14`, `26-28`). Une courte liste de mots refusés, comparée à `nameKey(nom)` (sans accents ni majuscules, `elo.js:31-38`), appliquée à l'entrée en file : message « Ce nom ne peut pas jouer en ligne, change-le dans Moi ». Module pur `js/online/names.js`, testé.
- Pas de message ni d'émote en V1 (D13).
- Les têtes et armoiries viennent de listes fermées (`worker.js:248`, `cleanLook`) : rien à modérer.
- Pas de signalement en V1 : il n'y a pas d'interface d'administration pour le lire. Si le besoin apparaît, une table `reports` et une lecture par requête suffiront.

### 2.7 Résultat, trophées, historique

- Le `Match` appelle `Profiles.postOnline(body)` (appel direct entre objets, comme `noteTable`, `worker.js:98`). La méthode réutilise le calcul de `postResult` (`worker.js:692-757`) avec `mode: 'online'`, les deux `pid`, les scores (ou 1 et 0 pour un forfait, avec un champ `forfeit`), et l'identifiant `online:<matchId>:<n>`.
- **Garde-fou indispensable** : `POST /api/results` doit refuser tout identifiant qui commence par `online:`. Sans ça, un client qui connaît l'identifiant du duel pourrait poster un faux résultat avant la fin, et celui du serveur serait rangé comme doublon (`worker.js:697` : « le premier envoi compte »). L'expression actuelle l'accepterait (`worker.js:266` autorise `:`).
- Le client ne doit pas envoyer le résultat lui-même : `core.commit` met en file toute partie terminée (`core.js:356-362`). Pour un duel en ligne, ce chemin est coupé, et les écarts de trophées arrivent dans le message `over`.
- `profileStats` compte aujourd'hui tout ce qui n'est pas « pouvoirs » comme classique (`worker.js:564`) : ajouter `online` (parties, victoires) pour le bilan affiché dans Moi.
- `replayRatings` rejoue toutes les parties notées dans l'ordre (`worker.js:395-423`) à partir de `body.players` et des scores : un forfait doit y garder ses scores fictifs, sinon un changement de règles des trophées inverserait son résultat. Le plus simple : enregistrer dans `body` les scores utilisés pour la note, et les vrais scores dans un champ à part pour l'affichage.

### 2.8 Protocole

Version du protocole : `PROTO = 2` (2 : Fion en ligne, provocations), envoyée dans `hello` et `join`. Un client `PROTO = 1` est refusé (`error: 'update'`) au `hello` comme au `join`. Un serveur qui ne la connaît plus répond `error: 'update'` ; le client affiche « Mets l'app à jour pour jouer en ligne » et déclenche la mise à jour du service worker. Comme le serveur tient les règles, un client en retard ne peut plus abîmer une partie : au pire il affiche mal.

**Lobby** (`/api/lobby`)

| Sens | Message | Sens du message |
|---|---|---|
| C → S | `{t:'hello', proto, pid}` | entrer en file |
| C → S | `{t:'cancel'}` | quitter la file |
| S → C | `{t:'queued', since, online}` | en file ; `online` : joueurs en file et en duel |
| S → C | `{t:'found', match, ticket, seat, target, foe:{name, head, look, trophies}}` | adversaire trouvé |
| S → C | `{t:'resume', match}` | ce profil a déjà un duel en cours |
| S → C | `{t:'error', code}` | `update`, `profile`, `name`, `busy` |
| les deux | `{"type":"ping"}` / `{"type":"pong"}` | même trame que la table, réponse automatique |

**Match** (`/api/match/ID`)

| Sens | Message | Sens du message |
|---|---|---|
| C → S | `{t:'join', proto, ticket}` | prendre (ou reprendre) sa place |
| C → S | `{t:'ready'}` | prêt à jouer |
| C → S | `{t:'do', rev, a:'roll'}` | lancer (`rollDice`) |
| C → S | `{t:'do', rev, a:'toggle', c}` | garder ou rendre le dé `c` (`toggleRolled`) |
| C → S | `{t:'do', rev, a:'keep'}` | mettre de côté et relancer (`keepAndReroll`) |
| C → S | `{t:'do', rev, a:'bank'}` | encaisser (`bank`) |
| C → S | `{t:'do', rev, a:'farkle'}` | rien ne marque (`farkle`, contrôlé) |
| C → S | `{t:'do', rev, a:'fion'}` | « Fion » (`fion`), des deux places, quel que soit le tour (PROTO 2) |
| C → S | `{t:'resign'}` | abandonner |
| C → S | `{t:'rematch'}` | demander la revanche |
| C → S | `{t:'taunt', id}` | provocation (`id` : `TAUNTS`), en partie ou sur l'écran de fin (PROTO 2) |
| S → C | `{t:'state', rev, phase, game, you, players, deadline, now, gone}` | état public complet ; `phase` : `ready`, `playing`, `over` ; `gone` : place absente et depuis quand |
| S → C | `{t:'no', rev, why}` | intention refusée, suivie d'un `state` à jour |
| S → C | `{t:'over', game, reason, winner, deltas, rematchUntil}` | fin ; `reason` : `score`, `resign`, `timeout`, `gone`, `cancel` |
| S → C | `{t:'rematch', by}` | l'adversaire demande la revanche |
| S → C | `{t:'taunt', seat, id}` | provocation d'une place, renvoyée aux deux places (émetteur compris) ; jamais stockée ni rejouée |
| S → C | `{t:'error', code}` | `update`, `ticket`, `gone` (duel effacé) |

Règles du serveur pour un `do` : la connexion porte une place (attachement posé par `join`) ; `rev` doit être le numéro courant ; la place doit être `game.current` (sauf `fion`, permis aux deux places : `ANYONE`) ; la phase doit être `playing` ; l'action doit être dans la liste ; le moteur doit rendre un nouvel état. Sinon `no`.

`fion` (PROTO 2) : recevable seulement si `canCallFion` (3 dés lancés, rien de choisi). Le contrôle de `rev` départage les deux places : le premier `fion` reçu passe et fait monter `rev`, le second reçoit `no` (why `rev`). Le serveur donne une graine fraîche, comme pour `roll` et `keep`. L'horloge de décision repart si des dés ont été relancés (lanceur juste) ou si le tour change ; un Fion à tort de l'adversaire (−500) ne la touche pas. La série de délais dépassés (`strikes`) n'est remise à 0 que pour le joueur dont c'est le tour quand c'est lui qui agit : un Fion de l'adversaire n'efface ni celle du lanceur, ni la sienne (sinon crier « Fion » entre deux tours laissés filer éviterait le forfait).

`taunt` (PROTO 2) : passe si l'`id` est connu (`TAUNTS`), si la phase est `playing` ou `over` (pas `ready` ni `cancelled`) et si `T.taunt` (4 s) s'est écoulé depuis la dernière provocation acceptée de la même place. Sinon ignorée en silence (pas de `no`). Rien dans le duel : ni `rev`, ni stockage ; l'heure de la dernière est dans l'attachement de la connexion (survit à l'hibernation), reprise par un `join` qui remplace une connexion encore ouverte, remise à zéro sinon. `T.taunt` n'est pas réduit par `ONLINE_DEV_SCALE`.

Côté client, `toggle` est appliqué tout de suite sur place (il n'a pas de hasard), les quatre autres attendent l'état du serveur : l'animation du lancer couvre l'aller-retour.

États du `Match` :

```
 created ──join×2 + ready×2──► playing ──over / resign / forfait──► over ──rematch×2──► playing
    │ 15 s sans les deux prêts                                        │ 30 s sans revanche, puis 10 min
    ▼                                                                 ▼
 cancelled (rien de compté) ─────────────────────────────────────► effacé
```

---

## 3. Présentation et réorganisation

### 3.1 Les contraintes de l'app actuelle

- Cinq onglets, dans cet ordre : Jouer, Table, Classement, Règles, Moi (`index.html:40-62`). La barre est masquée pendant une partie sur téléphone (`shell.js:4-6`).
- L'écran Jouer n'existe que sans partie en cours (`setup.js:1`) : il pose « Quelle partie ce soir ? » et trois bannières (`setup.js:164-185`), puis une page par mode.
- Une seule partie à la fois dans l'app (`core.js:97`).
- L'onglet Table sert à partager une partie de n'importe quel mode entre plusieurs appareils, souvent dans la même pièce (QR, `table.js:108-122`).
- Sur ordinateur : rail à gauche, Classement ouvert à droite de l'écran Jouer (plan ordinateur, 2.3 et D3).

### 3.2 Option A : une quatrième bannière sur Jouer (recommandée)

Téléphone, accueil :

```
┌──────────────────────────────┐
│        ⚜  Farkle  ⚜          │
│    Quelle partie ce soir ?   │
│ ┌──────────────────────────┐ │
│ │ [art] Classique        › │ │
│ │       Le Farkle de toujours│
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ [art] En ligne         › │ │
│ │       Un duel contre un  │ │
│ │       joueur de ton niveau│ │
│ │       3 joueurs en ligne │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ [art] Pouvoirs         › │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ [art] Campagne         › │ │
│ └──────────────────────────┘ │
│     ▢ Rejoindre une table    │
├──────────────────────────────┤
│ Jouer Table Class. Règles Moi│
└──────────────────────────────┘
```

Téléphone, page « En ligne » (même gabarit que les pages de mode, `setup.js:215-251`) :

```
┌──────────────────────────────┐
│ ‹ Les modes                  │
│ [art]  En ligne              │
│        Un duel de Farkle     │
│        classique             │
│                              │
│ ┌──────────────────────────┐ │
│ │ (tête) Romain     🏆 412 │ │
│ │ En ligne : 7 V · 5 D     │ │
│ │              Changer ›   │ │
│ └──────────────────────────┘ │
│ · Duel à 2, dés de l'app     │
│ · Objectif 3 000, 6 dés      │
│ · 30 s par décision          │
│ · Les trophées comptent      │
│                              │
│ 3 joueurs en ligne           │
├──────────────────────────────┤
│ [  Chercher un adversaire  ] │
└──────────────────────────────┘
```

Ordinateur, accueil (rail, colonne Jouer, Classement à droite) :

```
┌────┬───────────────────────────────────┬──────────────────────┐
│Jouer│        ⚜  Farkle  ⚜              │ Classement           │
│Table│   Quelle partie ce soir ?        │ [Trophées|Parties|…] │
│Class│ ┌─────────────────────────────┐  │ 1 Ana      🏆 612    │
│Règle│ │[art] Classique            › │  │ 2 Bert     🏆 540    │
│ Moi │ ├─────────────────────────────┤  │ 3 Romain   🏆 412    │
│     │ │[art] En ligne · 3 en ligne› │  │ …                    │
│     │ ├─────────────────────────────┤  │                      │
│     │ │[art] Pouvoirs             › │  │                      │
│     │ ├─────────────────────────────┤  │                      │
│     │ │[art] Campagne             › │  │                      │
│     │ └─────────────────────────────┘  │                      │
└────┴───────────────────────────────────┴──────────────────────┘
```

Pour : c'est l'endroit où l'on choisit quoi jouer ; la page réutilise le gabarit des modes ; l'écran n'existant que sans partie en cours, on ne peut pas écraser une partie locale ; sur ordinateur le Classement reste visible à côté, ce qui donne envie de se mesurer ; la barre ne change pas. Contre : quatre bannières au lieu de trois, à vérifier sur un petit téléphone (375×667) où l'accueil pourrait défiler ; « En ligne » n'est pas un mode au même titre que les autres (c'est du Classique).

### 3.3 Option B : l'onglet Table devient « En ligne »

L'onglet est renommé et accueille les deux façons de jouer à distance.

```
┌──────────────────────────────┐        Ordinateur : le même contenu dans
│ En ligne                     │        le panneau de droite (420 px)
│ ┌──────────────────────────┐ │        ┌────┬──────────────┬────────────────┐
│ │ Duel classé              │ │        │rail│ écran Jouer  │ En ligne       │
│ │ Contre un joueur de ton  │ │        │    │ (3 bannières)│ ┌────────────┐ │
│ │ niveau · 3 en ligne      │ │        │    │              │ │Duel classé │ │
│ │ [ Chercher un adversaire]│ │        │    │              │ │[Chercher]  │ │
│ └──────────────────────────┘ │        │    │              │ └────────────┘ │
│ Entre amis                   │        │    │              │ Entre amis     │
│ Tables en cours              │        │    │              │ Tables en cours│
│  (têtes) Ana, Bert  Rejoindre│        │    │              │ Code [ABCDE]   │
│ Rejoindre avec un code       │        │    │              │ [Ouvrir une    │
│ [ ABCDE ]        [Rejoindre] │        │    │              │  table]        │
│ [    Ouvrir une table      ] │        └────┴──────────────┴────────────────┘
├──────────────────────────────┤
│ Jouer EnLigne Class. Règl Moi│
└──────────────────────────────┘
```

Pour : un modèle simple à dire (« Jouer = sur cet appareil, En ligne = à distance ») ; l'accueil garde trois bannières. Contre : la table sert surtout dans la même pièce, « En ligne » la décrit mal ; l'onglet est accessible pendant une partie locale, il faut donc gérer « tu as une partie en cours » ; le panneau de 420 px sur ordinateur est étroit pour l'écran de recherche ; on renomme un onglet que les joueurs connaissent.

### 3.4 Option C : une bascule dans la page Classique

```
┌──────────────────────────────┐        Ordinateur : identique dans la
│ ‹ Les modes                  │        colonne Jouer, Classement à droite
│ [art]  Classique             │
│ [ Sur cet appareil | En ligne]│
│                              │
│ (En ligne choisi :)          │
│ (tête) Romain       🏆 412   │
│ Objectif 3 000 · 6 dés       │
│ 3 joueurs en ligne           │
├──────────────────────────────┤
│ [  Chercher un adversaire  ] │
└──────────────────────────────┘
```

Pour : dit exactement ce que c'est (du Classique, en ligne) ; aucune bannière en plus. Contre : caché à un deuxième niveau, personne ne le trouvera sans le savoir ; la page Classique change de nature selon la bascule (joueurs et réglages disparaissent).

### 3.5 Recommandation

**Option A**, avec deux compléments :

1. Dans l'onglet Table, une ligne sous le titre : « Pour affronter un joueur que tu ne connais pas : Jouer, puis En ligne. » Et dans la page En ligne : « Pour jouer avec un ami : ouvre une table. » Les deux portes se connaissent sans fusionner.
2. La recherche est un état de l'app, pas d'une page : pastille sur l'onglet Jouer pendant qu'on cherche (même mécanisme que la pastille de la Table, `shell.js:92-99`), et bandeau « Recherche en cours · Annuler » sur l'accueil.

Pourquoi pas B tout de suite : c'est la bonne cible si l'en-ligne prend, mais elle renomme un onglet et impose de traiter la partie locale en cours. A s'ajoute sans rien déplacer, et se transforme en B plus tard sans rien jeter (la page En ligne devient le haut de l'onglet).

Exclusions à gérer, quelle que soit l'option : une table ouverte et une recherche ne coexistent pas. « Chercher » à une table demande de la quitter d'abord ; rejoindre une table pendant une recherche l'annule.

### 3.6 Écran de recherche

Il remplace la page En ligne dans `#app`. La barre d'onglets reste visible : on peut aller lire les Règles, la pastille de Jouer rappelle la recherche.

```
Téléphone                               Ordinateur
┌──────────────────────────────┐        ┌────┬─────────────────────────┬──────────────┐
│                              │        │rail│                         │ Classement   │
│        (tête) Romain         │        │    │     (tête) Romain       │ (inchangé)   │
│           🏆 412             │        │    │        🏆 412           │              │
│                              │        │    │                         │              │
│   Recherche d'un adversaire  │        │    │ Recherche d'un adversaire│             │
│           0:12               │        │    │          0:12           │              │
│   entre 262 et 562 trophées  │        │    │ entre 262 et 562 trophées│             │
│                              │        │    │                         │              │
│   3 joueurs en ligne         │        │    │   [    Annuler    ]     │              │
│                              │        │    │                         │              │
├──────────────────────────────┤        └────┴─────────────────────────┴──────────────┘
│ [         Annuler          ] │
├──────────────────────────────┤
│ Jouer• Table Class. Règl. Moi│
└──────────────────────────────┘
```

- La ligne « entre 262 et 562 trophées » suit la fenêtre (2.3) et devient « tous les joueurs » à 30 s : on voit que la recherche s'élargit.
- À 45 s : le texte de file vide (D10) avec deux boutons discrets, « Ouvrir une table » et « Jouer contre un bot ».
- Hors ligne ou serveur injoignable : « Pas de connexion », bouton « Réessayer ». La reconnexion suit la logique de `live.js`.
- Animation d'attente : à dessiner dans le lot interface (compétence frontend-design), jugée par toi.

### 3.7 Écran « adversaire trouvé »

Trois secondes, sans bouton, puis la partie. Il reprend l'idée de l'intro de partie existante (`js/ui/intro.js`).

```
Téléphone                               Ordinateur
┌──────────────────────────────┐        ┌────┬────────────────────────────────────────┐
│      Adversaire trouvé       │        │rail│          Adversaire trouvé             │
│                              │        │    │                                        │
│  (bannière) Romain   🏆 412  │        │    │ (bannière)              (bannière)     │
│                              │        │    │  Romain 🏆 412    ⚔    Mathurin 🏆 455 │
│             ⚔                │        │    │                                        │
│                              │        │    │        Objectif 3 000 · 6 dés          │
│  (bannière) Mathurin 🏆 455  │        │    │        Mathurin commence               │
│                              │        │    │                                        │
│   Objectif 3 000 · 6 dés     │        │    │                                        │
│   Mathurin commence          │        │    │                                        │
└──────────────────────────────┘        └────┴────────────────────────────────────────┘
```

Les bannières sont celles du Classement (armoiries du profil). Sur ordinateur l'écran prend toute la largeur à droite du rail, Classement refermé le temps du duel.

### 3.8 Pendant le duel

L'écran de jeu actuel, en mode dés de l'app, avec quatre différences :
- un compte à rebours sur le joueur dont c'est le tour (les 10 dernières secondes mises en avant) ;
- pas d'« Annuler », pas de bouton TDB ; le bouton Fion (PROTO 2) apparaît chez les deux joueurs dès qu'il reste 3 dés lancés ;
- quand ce n'est pas mon tour, les commandes sont inertes (`isLocalTurn`, `core.js:142-150`, déjà prévu pour les tables) ;
- un bandeau « Connexion perdue, Mathurin a 0:47 pour revenir » si l'adversaire est absent, et « Reconnexion… » si c'est moi.

Le menu de la partie propose « Abandonner (défaite) » à la place de « Quitter ».

Écran de fin : celui d'aujourd'hui (`over.js:62-72`), sans « Annuler le dernier coup », avec le motif quand ce n'est pas le score (« Mathurin a abandonné », « Délai dépassé »), le bloc Trophées alimenté par le message `over`, et trois boutons : « Revanche » (devient « En attente de Mathurin… » ou « Mathurin veut sa revanche »), « Nouvel adversaire », « Fermer ».

### 3.9 Classement et Moi

**Classement.** Un seul classement, celui des trophées (D3). Deux ajouts légers :
- dans l'onglet « Parties », les duels en ligne portent une étiquette « En ligne » (et « Abandon » le cas échéant) ;
- sur la ligne de chaque joueur, rien de plus : on évite une deuxième colonne de chiffres.

**Moi.** Une ligne « En ligne : 7 victoires, 5 défaites » sous le bilan, tirée de `profileStats` (2.7). Les duels entrent déjà dans la courbe des trophées, la forme, la série et les adversaires fréquents (`worker.js:531-574`), sans rien changer. Un raccourci « Chercher un adversaire » dans Moi serait possible ; je ne le mettrais pas en V1.

Si tu choisis un classement en ligne séparé (D3, autre branche) : deux colonnes de plus dans `profiles`, un quatrième onglet « En ligne » dans le Classement, une deuxième courbe dans le profil, et `replayRatings` à dédoubler. C'est à peu près un lot de plus.

---

## 4. Découpage en lots

Préalable : la livraison ordinateur doit être commitée avant les lots 2 et 3, qui touchent des fichiers modifiés dans l'arbre de travail (`js/core.js`, `js/app.js`, `js/ui/game.js`, `js/ui/ranking.js`, `index.html`). Les lots 1 et 4a ne touchent aucun de ces fichiers et peuvent partir tout de suite.

Le contrat entre lots est la section 2.8 (messages) et la forme de l'état public (l'état `v: 1` sans `seed`). Le lot 1 le fige en premier dans `js/online/proto.js` (constantes, noms de messages, délais), en une heure, avant que les autres ne démarrent.

### 4.1 Partition des fichiers

| Lot | Modèle | Fichiers créés | Fichiers modifiés |
|---|---|---|---|
| **1. Serveur et noyau pur** | Opus | `js/online/proto.js`, `js/online/referee.js` (pur : appliquer une intention, vue publique, échéances, forfait), `js/online/pairing.js` (pur), `js/online/names.js` (pur), `scripts/online.js` (classes `Lobby` et `Match`) | `scripts/worker.js` (routes, export des classes, `Profiles.postOnline`, refus des identifiants `online:`, `profileStats`), `scripts/build.mjs`, `scripts/embed.mjs` si besoin, `wrangler.jsonc`, `wrangler.embed.jsonc` |
| **2. Protocole client** | Opus | `js/online.js` (connexions Lobby et Match, reconnexion, jeton persisté, écart d'horloge, états du 2.4) | `js/core.js` (état `online`, `act` qui envoie une intention, `isLocalTurn`, `canUndo`, `commit` sans envoi de résultat, crochet `onOnline`), `js/store.js` (clé `des-de-taverne.online.v1`), `js/profiles.js` (résultat reçu du serveur rangé dans le cache) |
| **3. Interface** | Opus, compétence frontend-design d'abord | `js/ui/online.js` (page En ligne, recherche, adversaire trouvé, bandeaux), `css/online.css`, `css/wide-online.css` | `js/ui/setup.js` (bannière), `js/app.js` (vue, actions, pastille), `js/ui/game.js` (compte à rebours, boutons retirés), `js/ui/over.js`, `js/ui/modals.js` (abandon), `js/ui/ranking.js` (étiquette), `js/ui/profile.js` ou `js/ui/mine.js` (bilan), `js/ui/table.js` (ligne de renvoi), `js/ui/shell.js` (pastille de Jouer), `index.html` (deux liens CSS) |
| **4. Tests** | Sonnet | 4a : `tests/online-referee.test.js`, `tests/online-pairing.test.js`, `tests/online-names.test.js` ; 4b : `tools/check/online-smoke.mjs` (deux clients WebSocket Node contre `wrangler dev`) ; 4c : `tools/check/online-ui.cjs` (Chromium headless) | aucun |
| **Clôture** | orchestrateur | | `sw.js` (liste des fichiers, `CACHE`), `README.md`, `tests/compat.test.js` si l'état gagne un champ |

`worker/` est produit par le build : personne ne l'édite à la main. Aucun fichier n'apparaît dans deux lots.

Dépendances : 1 (contrat) → 2, 3 et 4a en parallèle → 4b après le lot 1, 4c après les lots 2 et 3 → clôture. Le lot 3 peut avancer sur un faux `online` (états du 2.4 joués à la main) tant que le lot 2 n'est pas fini.

### 4.2 Vérifications mécaniques par lot

**Lot 1**
- `npm test` : les suites existantes passent toujours, plus celles du lot 4a.
- `npm run build`, puis `ls worker/` contient `game.js`, `rules.js`, `powers.js`, `online.js` et les modules de `js/online/`.
- `npx wrangler deploy --dry-run` (ou `wrangler dev` sur un port libre) : le Worker se charge, les trois classes nouvelles et anciennes sont exportées.
- Codes HTTP réels sur `wrangler dev` (port autre que 8080, vérifié libre avec `lsof -ti`, libéré ensuite, état dans le scratchpad) : `/api/lobby` sans `Upgrade` → 426 ; `/api/match/xxx` invalide → 400 ; `/api/online` → 200 ; `POST /api/results` avec `gameId: "online:x"` → 400 ; `/api/health` → 200 ; `/api/table/ABCDE` répond comme avant.
- `grep -n "seed" ` sur la fonction de vue publique et sur tout `send` de `scripts/online.js` : la graine ne sort jamais.
- `grep -n "setTimeout\|setInterval" scripts/online.js` : 0.

**Lot 4a** (écrit depuis le contrat, en même temps que le lot 1)
- Arbitre : intention hors tour refusée ; `rev` périmé refusé ; `farkle` refusé quand le lancer marque ; `toggle` d'un dé absent refusé ; action inconnue (`tdb`, `undo`) refusée ; `fion` (PROTO 2) : juste ou à tort, du lanceur ou de l'adversaire hors de son tour, refusé sans 3 dés lancés, course départagée par `rev`, fin de partie sur un Fion ; provocations (id, délai, phase) ; la vue publique n'a pas de `seed` ; 500 parties jouées par intentions aléatoires légales se terminent ; délai dépassé = tour perdu ; deux de suite = forfait ; forfait noté 1 contre 0.
- Appariement : écart 80 apparié tout de suite ; écart 180 apparié à 10 s et pas avant ; tout écart à 30 s ; trois joueurs : le plus ancien servi d'abord ; même `pid` jamais apparié avec lui-même ; instant de la prochaine alarme exact.
- Noms : quelques noms refusés avec et sans accents, majuscules, espaces.

**Lot 4b** (après le lot 1)
- Script Node, deux connexions WebSocket contre `wrangler dev` : file, `found`, `join`, `ready`, partie complète par intentions, `over` avec écarts de trophées ; `GET /api/profiles` montre les trophées changés ; `GET /api/results` montre un résultat `online:` ; deuxième `postOnline` du même duel : doublon.
- Triche : `do` hors tour → `no` ; `join` avec un mauvais jeton → `error` ; troisième connexion au duel → refusée ; message `act` au format de la table → ignoré.
- Coupure : fermer une connexion, la rouvrir avant 60 s → `state` complet et partie poursuivie ; ne pas la rouvrir → `over` avec `reason: 'gone'`. Pour ne pas attendre 60 s, les délais sont réductibles par une variable d'environnement réservée à `wrangler dev`.
- Comptage : nombre de messages entrants et d'écritures par duel, à comparer à l'estimation du 1.4.

**Lot 2**
- `npm test` passe.
- Test Node de `js/online.js` avec un faux WebSocket : suite d'états du 2.4, reconnexion, jeton relu après « redémarrage ».
- `grep -n "queueResult" js/core.js` : l'appel est sous une condition qui exclut un duel en ligne.
- Table en direct inchangée : `git diff js/live.js` vide ; le script 4b rejoue aussi un échange `act` / `state` sur `/api/table/CODE`.

**Lot 3**
- `npm test`, `npm run build`.
- Chromium headless, sans fenêtre, fichiers locaux (méthode du plan ordinateur, section 0) : la bannière « En ligne » existe et mène à la page ; « Chercher » sans profil ouvre « Qui es-tu ? » ; avec un faux serveur, les écrans recherche, trouvé, partie et fin s'enchaînent ; aucun débordement horizontal (`scrollWidth` = `clientWidth`) à 375×667, 390×844, 820×1180, 1280×800, 1440×900 ; hauteur de l'accueil à 375×667 avec quatre bannières (défile ou non, chiffre à te donner).
- Téléphone identique hors En ligne : boîtes de l'accueil, d'une page de mode et de l'écran de jeu local comparées avant et après à 390×844 (seule différence attendue : la quatrième bannière).
- `grep -c "online" sw.js` après la clôture : les nouveaux fichiers sont dans la liste du cache.

**Clôture**
- `npm test`, `npm run build`, `CACHE` de `sw.js` incrémenté, `README.md` (routes, fichiers).
- Aucun déploiement sans ton accord. La migration `v3` ajoute deux classes à la prod : elle s'annule mal (il faut une migration de suppression), d'où D16.

### 4.3 Ce qui demande ton œil

Rien de ce qui suit ne sera déclaré validé par les agents.

| Quoi | Où regarder |
|---|---|
| Accueil à quatre bannières : tient-il sans défiler, l'ordre est-il le bon (En ligne en 2e ou en 4e) ? | écran Jouer, sur ton iPhone et à 1280×800 |
| Illustration de la bannière En ligne (provisoire) | idem |
| Page En ligne : carte du profil, lisibilité du format | Jouer, En ligne |
| Écran de recherche : l'animation d'attente, le chrono, la pastille sur l'onglet | pendant une recherche (un deuxième appareil ou un onglet privé pour faire l'adversaire) |
| Écran « adversaire trouvé » : les deux bannières, la durée de 3 s | début d'un duel |
| Compte à rebours en partie : assez visible sans stresser, les 10 dernières secondes | pendant ton tour et celui de l'autre |
| Lancer des dés 3D quand le résultat vient du serveur : le délai se sent-il ? | sur réseau mobile de préférence |
| Bandeaux de connexion perdue | couper le wifi d'un des deux appareils |
| Écran de fin : motif, trophées, les trois boutons, l'attente de revanche | fin d'un duel, puis après un abandon |
| Version ordinateur de tout ça | 1280×800 et 1440×900 |

Les URL exactes dépendront de l'endroit où la préprod est servie (D16) : elles seront listées lot par lot à la livraison.

---

## 5. Risques et points ouverts

1. **Pas d'authentification.** Détaillé en 1.3 et 2.6. Le plan rend les dés et le résultat d'un duel infalsifiables, pas l'identité ni le reste du classement. À dire clairement avant d'inviter des inconnus.
2. **File vide.** Avec peu de joueurs, la recherche échouera souvent. Le plan le traite honnêtement (D10) mais ne le résout pas : pas de notification quand quelqu'un arrive. Une notification web serait un chantier à part.
3. **Latence du lancer.** Le lancer attend désormais le serveur. Estimation 50 à 150 ms, non mesurée. À juger à l'œil (4.3).
4. **Règles de la maison en ligne** : le Fion est arbitré par le serveur depuis `PROTO = 2` ; le TDB reste absent (D6). La course au Fion dépend de la latence de chacun : le premier message reçu par le serveur gagne.
5. **Migration de production** irréversible sans migration de suppression (D16).
6. **Hypothèses Cloudflare non relues** (1.5) : à vérifier par le lot 1 avant d'écrire le code qui en dépend, en particulier l'alarme unique et la facturation de la durée.
7. **Trouvaille annexe** : les objets `Table` ne nettoient jamais leur stockage. Hors périmètre, à traiter un jour.
