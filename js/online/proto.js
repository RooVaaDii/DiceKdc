// Duel en ligne du mode Classique : le contrat commun au serveur (scripts/online.js) et à l'app (js/online.js,
// js/ui/online.js). Plan : docs/plan-matchmaking.md (2.3 à 2.8). Toute évolution du protocole passe ici d'abord,
// et fait monter PROTO.
//
// Principe : le serveur fait autorité. Il garde l'état complet de la partie (graine comprise), tire les dés,
// applique le moteur pur (js/game.js) et n'envoie que la vue publique (l'état sans `seed`). L'app n'envoie que
// des intentions.

/** Version du protocole, envoyée dans `hello` et `join`. Un serveur qui ne la connaît plus répond error 'update'. */
export const PROTO = 3; // 2 : Fion en ligne, provocations ; 3 : clé d'appareil dans `hello`, fenêtre du Fion

/* ------------------------------------------------------------------ */
/* Format du duel (décisions D2, D6 : duel à 2, 6 dés, 3 000, sans TDB ; Fion depuis PROTO 2)                      */
/* ------------------------------------------------------------------ */

export const PLAYERS = 2;
export const TARGET = 3000;

/* ------------------------------------------------------------------ */
/* Délais (ms) : décisions D7, D8, D10, D11, D12                        */
/* ------------------------------------------------------------------ */

export const T = {
  /** Décision : l'horloge repart à chaque lancer et à chaque début de tour (pas au toucher d'un dé). */
  decide: 30_000,
  /** Délais dépassés de suite par le même joueur avant la défaite par abandon. */
  strikes: 2,
  /** Absence (connexion perdue) d'affilée avant la défaite par abandon. */
  gone: 60_000,
  /** Les deux doivent être prêts dans ce délai après la création du duel, sinon duel annulé (rien de compté). */
  ready: 15_000,
  /** Écran « adversaire trouvé » avant l'envoi automatique de `ready` par l'app. */
  foundScreen: 3_000,
  /** Revanche : les deux doivent la demander dans ce délai après la fin. */
  rematch: 30_000,
  /** Ménage : le duel efface son stockage ce délai après la dernière fin sans revanche. */
  sweep: 10 * 60_000,
  /** Résultat pas encore enregistré (Profiles en panne) : le duel est gardé tout ce temps, essais espacés. */
  keep: 24 * 3600_000,
  /** Nouvel essai d'enregistrement : premier délai, doublé à chaque échec jusqu'au plafond. */
  retry: 5_000,
  retryMax: 30 * 60_000,
  /** « Fion » (PROTO 3) : la fenêtre s'ouvre ce délai après un lancer de 3 dés (le temps qu'ils se posent)… */
  fionIn: 2_500,
  /** … et reste ouverte tout ce temps. */
  fionFor: 2_000,
  /** Recherche sans adversaire : au-delà, la page propose une table ou un bot (sans rien lancer). */
  lonely: 45_000,
  /** Provocations : écart minimal entre deux provocations d'une même place (le serveur ignore les autres). */
  taunt: 4_000,
};

/* ------------------------------------------------------------------ */
/* Appariement (2.3) : fenêtre de trophées qui s'élargit                */
/* ------------------------------------------------------------------ */

export const PAIR = {
  /** Fenêtre de départ (écart de trophées accepté). */
  base: 100,
  /** Élargissement à chaque palier. */
  step: 50,
  /** Durée d'un palier. */
  every: 5_000,
  /** Au-delà de cette attente (du plus ancien des deux), tout écart est accepté. */
  open: 30_000,
};

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */
//
// Lobby : WebSocket /api/lobby
//   C → S  { t: 'hello', proto, pid, key }          entrer en file (pid : profil de l'appareil, des-de-taverne.moi.v1 ;
//                                                   key : clé de l'appareil, KEY_RE ; profil sans clé : elle lui est liée)
//   C → S  { t: 'cancel' }                          quitter la file
//   S → C  { t: 'queued', since, online }           en file ; since : heure serveur d'entrée ; online : { queue, playing }
//   (partout dans ce protocole, `trophies` et `deltas` portent la COTE en ligne, profil.duel, pas les trophées à table)
//   S → C  { t: 'found', match, ticket, seat, target, foe: { name, head, look, trophies } }
//   S → C  { t: 'resume', match }                   ce profil a déjà un duel en cours : l'app y retourne
//   S → C  { t: 'error', code }                     code : ERR.*
//   les deux : {"type":"ping"} / {"type":"pong"}    même trame que la table (réponse automatique du serveur)
//
// Match : WebSocket /api/match/ID
//   C → S  { t: 'join', proto, ticket }             prendre ou reprendre sa place (le jeton n'est jamais dans l'URL)
//   C → S  { t: 'ready' }
//   C → S  { t: 'do', rev, a, c? }                  a : ACTIONS ; c : dé, pour 'toggle'
//   C → S  { t: 'resign' }
//   C → S  { t: 'rematch' }
//   C → S  { t: 'taunt', id }                       provocation (id : TAUNTS), en partie ou sur l'écran de fin
//   S → C  { t: 'state', rev, phase, game, you, players, deadline, now, gone, strikes, fion? }
//            phase : MATCH.* ; game : vue publique (sans seed) ; you : place de ce client (0 | 1) ;
//            players : [{ pid, name, head, look, trophies }] ; deadline : heure serveur de l'échéance de décision
//            (null hors partie) ; now : heure serveur à l'envoi (l'app corrige son écart d'horloge) ;
//            gone : [null | heure serveur de la coupure] par place ; strikes : [n, n] délais dépassés de suite ;
//            fion : { in, for } (ms, à partir de l'envoi) : la fenêtre du « Fion » s'ouvre dans `in` (0 : ouverte) et
//            reste ouverte `for` une fois ouverte ; absent s'il n'y a pas (ou plus) de fenêtre
//   S → C  { t: 'no', rev, why }                    intention refusée (why : texte court pour le journal), suivie d'un state
//   S → C  { t: 'over', game, reason, winner, deltas, rematchUntil }
//            reason : END.* ; winner : place gagnante, ou null (égalité, annulation) ; deltas : [Δtrophées, Δtrophées]
//   S → C  { t: 'rematch', by }                     une place demande la revanche
//   S → C  { t: 'taunt', seat, id }                 provocation d'une place, renvoyée aux DEUX places (l'émetteur
//            l'affiche à réception, pas avant) ; jamais stockée, jamais rejouée à la reconnexion
//   S → C  { t: 'error', code }

// Précisions du serveur (lot 1) :
//   - rev monte de 1 à chaque intention acceptée, toggle compris (l'app qui applique toggle sur place peut compter
//     rev + 1), au « prêt », au délai dépassé et à la fin ; la présence (gone) change sans faire monter rev.
//   - Une connexion au duel qui envoie autre chose que `join` avant d'avoir une place est ignorée, comme tout
//     message inconnu (dont le format de la table : { type: 'act', … }).
//   - Un `join` valide remplace l'ancienne connexion de la même place : celle-ci est fermée avec le code
//     CLOSE_REPLACED, et l'app ne doit pas s'y reconnecter d'elle-même (deux onglets se la renverraient).
//   - Après le `found`, le Lobby ferme la connexion de file (code 1000) ; après `resume` ou `error`, aussi.
//   - Un `join` dans un duel fini (phase over ou cancelled) reçoit `state` puis `over`.
//   - deltas de `over` : [0, 0] pour un duel annulé ; null si la note n'a pas encore pu être enregistrée (un
//     nouvel `over`, avec les écarts, suit dès qu'elle l'est).

export const LOBBY_PATH = '/api/lobby';
export const MATCH_PATH = '/api/match/'; // + identifiant du duel
export const ONLINE_PATH = '/api/online'; // GET : { queue, playing } (playing : joueurs en duel, 2 par duel)

/** Identifiant d'un duel (tiré par le Lobby) : 24 caractères hexadécimaux. */
export const MATCH_ID = /^[0-9a-f]{24}$/;

/** Clé d'un appareil : 32 octets en hexadécimal, créée par l'app (jamais affichée, jamais dans une URL). */
export const KEY_RE = /^[0-9a-f]{64}$/i;

/** Code de fermeture d'une connexion de duel remplacée par une autre connexion de la même place. */
export const CLOSE_REPLACED = 4001;

/** Intentions acceptées pendant une partie (tout le reste, dont tdb, undo, reset, est refusé). */
export const ACTIONS = ['roll', 'toggle', 'keep', 'bank', 'farkle', 'fion'];

/**
 * « Fion » (PROTO 3) : la seule intention permise aux DEUX places, quel que soit le tour. Tout lancer de 3 dés, paire
 * ou non, ouvre une fenêtre (T.fionIn après le lancer, pendant T.fionFor) ; avant et après, le cri est refusé (`no`,
 * why 'fion'). Le moteur tranche (G.fion : juste ou à tort, lanceur ou adversaire).
 *  - Choisir ou rendre un dé ne ferme rien : un cri envoyé avec le `rev` d'avant ce geste reste recevable.
 *  - Jusqu'à la fermeture, le lanceur peut choisir des dés, mais keep, bank et farkle sont refusés ('fion-wait').
 *  - Le premier cri reçu gagne : l'autre, envoyé avant d'en voir le résultat, est refusé ('rev' ou 'fion').
 *  - Qui a crié à tort ne peut plus crier sur ce lancer ('fion').
 */
export const ANYONE = ['fion'];

/** Provocations (PROTO 2) : ids acceptés par le serveur. Textes et images : js/ui/taunts.js. */
export const TAUNTS = ['tremble', 'rire', 'sante', 'salut', 'bailler', 'poule', 'veine', 'vielle'];

/** Phases d'un duel côté serveur (champ `phase` de `state`). */
export const MATCH = { ready: 'ready', playing: 'playing', over: 'over', cancelled: 'cancelled' };

/** Motifs de fin (champ `reason` de `over`). */
export const END = { score: 'score', resign: 'resign', timeout: 'timeout', gone: 'gone', cancel: 'cancel' };

/** Codes d'erreur. */
export const ERR = {
  update: 'update', // protocole trop ancien : mettre l'app à jour
  profile: 'profile', // profil inconnu du serveur
  name: 'name', // nom refusé en ligne (js/online/names.js)
  busy: 'busy', // ce profil est déjà en file ailleurs (l'ancienne connexion est remplacée : rare)
  key: 'key', // ce profil est lié à d'autres appareils : clé absente ou inconnue de lui (PROTO 3)
  ticket: 'ticket', // jeton de duel faux
  gone: 'gone', // duel effacé ou inconnu
  full: 'full', // les deux places du duel sont déjà tenues
};

/** Préfixe des identifiants de résultats des duels : POST /api/results les refuse (seul le serveur les écrit). */
export const RESULT_PREFIX = 'online:';
/** Identifiant de résultat d'une manche du duel `match` (n : 1 pour la première partie, puis revanches). */
export const resultId = (match, n) => `${RESULT_PREFIX}${match}:${n}`;

/* ------------------------------------------------------------------ */
/* Contrat de l'app (js/online.js, exposé en core.online) — lu par js/ui/online.js et js/ui/game.js         */
/* ------------------------------------------------------------------ */
//
// Phases côté app (core.online.phase) : CLIENT.*
//   idle → searching → found → playing → over → (revanche : playing) | (nouvelle recherche : searching) | idle
//   error : code dans core.online.error (ERR.*, ou 'offline')
//
// Lecture :
//   phase, error, since (heure locale d'entrée en file), count ({ queue, playing } ou null),
//   match, seat (0 | 1), foe ({ name, head, look, trophies }), players,
//   deadline (heure LOCALE de l'échéance de décision, écart d'horloge corrigé, ou null),
//   strikes ([n, n]), gone ([null | heure locale] par place),
//   over ({ reason, winner, deltas, rematchUntil (heure locale) } ou null), rematchBy (Set des places)
//   active : vrai de 'found' à 'over' compris (un duel occupe l'app)
// Actions :
//   search()   entrer en file (profil requis : l'UI ouvre « Qui es-tu ? » avant si besoin)
//   cancel()   quitter la file
//   resign()   abandonner le duel
//   rematch()  demander la revanche
//   leave()    quitter l'écran de fin (retour à idle)
//   refreshCount()  GET /api/online, met à jour count
// Pendant la partie, l'état de jeu est celui du serveur : core.getGame() rend la vue publique, avec
// game.online = { match, seat } ; core.act(fn, ...) envoie l'intention correspondante au lieu d'appliquer le moteur
// (toggle appliqué tout de suite sur place, les autres attendent le state) ; core.isLocalTurn() vrai seulement
// quand game.current === seat ; pas d'annulation ; aucun résultat envoyé par l'app (le serveur le poste).
// Rappel : core appelle hooks.onOnline() (ou un équivalent) à chaque changement, l'app redessine.

export const CLIENT = { idle: 'idle', searching: 'searching', found: 'found', playing: 'playing', over: 'over', error: 'error' };
