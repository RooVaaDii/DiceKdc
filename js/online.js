// Duel en ligne du mode Classique, côté app : file d'attente (Lobby), duel (Match), reconnexion, jeton de duel
// gardé sur l'appareil, écart d'horloge, phases CLIENT.*. Contrat : js/online/proto.js (« Contrat de l'app ») ;
// plan : docs/plan-matchmaking.md (2.4, 2.5, 2.8).
//
// Le serveur fait autorité : l'app n'envoie que des intentions et affiche la vue publique reçue. Seul `toggle`
// (sans hasard) est appliqué tout de suite sur place ; les autres attendent l'état du serveur. Aucun coup n'est
// rejoué après une coupure (contrairement à la table entre amis, js/live.js, qui n'est pas concernée ici).
//
// Exposé par js/core.js en `core.online`. Lecture : phase, error, since, count, match, seat, foe, players,
// deadline, strikes, gone, over, rematchBy, active (contrat), plus game, rev, link (alias status, connected),
// notice, target, busy, skew (ajouts, voir plus bas). Actions : search, cancel, resign, rematch, leave,
// refreshCount (contrat), plus intent, isMyTurn, resume, serverNow (ajouts).
//
// PROTO 2 :
//   Fion      intent('fion') part des DEUX places, quel que soit le tour (ANYONE), quand canFion() ;
//             rien n'est appliqué sur place, l'état du serveur tranche.
//             Course perdue (ou fenêtre refermée) : `no` -> changement 'fion-late' (late : heure locale), pas
//             d'erreur ; l'état qui suit fait foi.
//   PROTO 3   le serveur ouvre une fenêtre après chaque lancer de 3 dés : fion { in, for } (ms) dans `state` devient
//             game.online.fion = { openAt, closeAt } (heure locale) ; changements 'fion-open' et 'fion-close' aux deux
//             instants (redessin). Avant et après, canFion() est faux ; jusqu'à la fermeture, le lanceur choisit ses
//             dés mais rien d'autre ne part (fionWait()). Un cri à tort : plus de cri sur ce lancer.
//   Provoc.   taunt(id) (TAUNTS), en partie ou sur l'écran de fin, T.taunt entre deux (le serveur arbitre) ;
//             canTaunt(), tauntReadyAt ; changement 'taunt-sent' puis 'taunt-ready' à la fin du délai.
//             Reçue : taunted = { seat, id, at, n } et changement 'taunt' (info : { seat, id }).
//             mute : provocations de l'adversaire ignorées ; setMute(on). Remis à faux à chaque nouveau duel
//             (found, reprise, sortie), gardé pendant la revanche (même adversaire, même duel).
//
// Testable sous Node : WebSocket, fetch, horloge, minuteries et stockage s'injectent (tests/online-client.test.js).
import * as S from './store.js';
import { toggleRolled } from './game.js';
import { PROTO, T, TARGET, LOBBY_PATH, MATCH_PATH, ONLINE_PATH, MATCH_ID, CLOSE_REPLACED, ACTIONS, ANYONE, TAUNTS, MATCH, END, ERR, CLIENT } from './online/proto.js';

/** Même rythme que la table (js/live.js) : ping toutes les 15 s, connexion jugée morte après 40 s de silence. */
const PING_EVERY = 15_000;
const SILENT_MAX = 40_000;
const RETRY_MAX = 15_000;
/** Recherche lancée avant que le profil soit relié à l'appareil : attente au plus, puis on entre en file quand même. */
const CLAIM_MAX = 2500;
/** Échantillons d'écart d'horloge gardés (le plus grand est le plus juste : il a subi le moins de latence). */
const SKEW_SAMPLES = 8;
const OPEN = 1; // WebSocket.OPEN (sans dépendre de la classe globale)

/** Avis laissé à l'interface (core.online.notice) : le duel a été annulé avant de commencer. */
export const NOTICE = { cancelled: 'cancelled' };

function parse(raw) {
  try {
    const msg = JSON.parse(raw);
    return msg && typeof msg === 'object' ? msg : null;
  } catch {
    return null;
  }
}

/** Lancer en cours, pour reconnaître un nouveau lancer d'un état à l'autre (dés choisis compris : ils n'y changent rien). */
function rollKey(g) {
  const t = g?.turn;
  return t?.roll ? JSON.stringify([g.id, g.round, g.current, t.rolls, t.points, t.roll.map((d) => [d.c, d.v])]) : '';
}

function defaultEnv() {
  const g = globalThis;
  return {
    WebSocket: null, // null : globalThis.WebSocket au moment de la connexion
    fetch: (...a) => g.fetch(...a),
    now: () => Date.now(),
    setTimeout: (f, ms) => g.setTimeout(f, ms),
    clearTimeout: (t) => g.clearTimeout(t),
    setInterval: (f, ms) => g.setInterval(f, ms),
    load: () => S.loadOnline(),
    save: (v) => S.saveOnline(v),
    wsBase: () => `${g.location?.protocol === 'https:' ? 'wss' : 'ws'}://${g.location?.host ?? ''}`,
    httpBase: '',
    offline: () => g.navigator?.onLine === false,
    requestUpdate: () => {
      try {
        g.navigator?.serviceWorker
          ?.getRegistration?.()
          .then((r) => r?.update())
          .catch(() => {});
      } catch {
        /* pas de service worker */
      }
    },
    /** Écouteurs et minuteries du navigateur (réseau revenu, app au premier plan, ping) ; false dans les tests. */
    auto: typeof window !== 'undefined' && typeof document !== 'undefined',
  };
}

export class Online {
  /**
   * @param {object} o
   * @param {(kind: string, info?: object) => void} [o.onChange] à chaque changement (core.js : hooks.onOnline)
   * @param {() => string|null} [o.getPid] profil de l'appareil (des-de-taverne.moi.v1)
   * @param {() => string|null} [o.getKey] clé d'appareil (js/profiles.js), envoyée dans `hello` seulement
   * @param {() => Promise|null} [o.claim] profil pas encore relié à cet appareil : sa réclamation en cours (sinon null)
   * @param {(r: {id, match, seat, players, winner, reason, deltas, game}) => void} [o.onResult] écarts reçus dans `over`
   * Le reste de `o` remplace l'environnement (defaultEnv) : WebSocket, fetch, now, setTimeout, clearTimeout,
   * setInterval, load, save, wsBase, httpBase, offline, requestUpdate, auto.
   */
  constructor({ onChange = () => {}, getPid = () => null, getKey = () => null, claim = () => null, onResult = () => {}, ...env } = {}) {
    this.env = { ...defaultEnv(), ...env };
    this.onChange = onChange;
    this.getPid = getPid;
    this.getKey = getKey;
    this.claim = claim;
    this.onResult = onResult;

    this.phase = CLIENT.idle;
    this.error = null;
    this.notice = null;
    this.since = null;
    this.count = null;
    this.skews = [];
    this.clearDuel();

    this.pid = null;
    this.lobby = null;
    this.wantLobby = false;
    this.lobbyRetry = 0;
    this.lobbyTimer = 0;
    this.lobbySeen = 0;
    this.serverSince = null;

    this.mws = null;
    this.wantMatch = false;
    this.matchRetry = 0;
    this.matchTimer = 0;
    this.matchSeen = 0;
    this.link = 'off'; // connexion au duel : off | connecting | online | offline

    if (this.env.auto) {
      this.env.setInterval(() => this.heartbeat(), PING_EVERY);
      addEventListener('online', () => this.reconnectNow());
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.reconnectNow());
    }
    this.resume();
  }

  /* ---------------------------------------------------------------- */
  /* Lecture                                                           */
  /* ---------------------------------------------------------------- */

  /** Un duel occupe l'app : de « adversaire trouvé » à l'écran de fin compris. */
  get active() {
    return this.phase === CLIENT.found || this.phase === CLIENT.playing || this.phase === CLIENT.over;
  }

  /** Vue publique du duel (état du serveur, sans graine), avec game.online = { match, seat } ; ou null. */
  get game() {
    return this.view;
  }

  /** Une intention est partie ou attend son tour (un geste ne part qu'après l'état du précédent). */
  get busy() {
    return !!this.inflight || this.queue.length > 0;
  }

  /** Alias de link (connexion au duel : off | connecting | online | offline), lu par js/ui/online.js. */
  get status() {
    return this.link;
  }

  /** Connexion au duel ouverte et à jour (link === 'online'). */
  get connected() {
    return this.link === 'online';
  }

  /** Écart d'horloge estimé : heure du serveur − heure de l'appareil (ms). */
  get skew() {
    return this.skews.length ? Math.max(...this.skews) : 0;
  }

  serverNow() {
    return this.env.now() + this.skew;
  }

  /** Une intention à hasard (autre que toggle) est partie ou attend : un double appui ne part pas deux fois. */
  get gesturing() {
    return [this.inflight, ...this.queue].some((it) => it && it.a !== 'toggle');
  }

  /** « Fion » peut partir d'ici : fenêtre ouverte, connecté, pas déjà crié sur ce lancer, aucun geste à hasard en attente. */
  canFion() {
    const g = this.view;
    const w = g?.online?.fion;
    const now = this.env.now();
    return this.phase === CLIENT.playing && this.link === 'online' && !!w && now >= w.openAt && now < w.closeAt && !this.fionOut && !this.cried && !this.gesturing;
  }

  /** Fenêtre « Fion » pas encore refermée : jusque-là, le lanceur ne peut ni garder, ni relancer, ni encaisser. */
  fionWait() {
    const w = this.view?.online?.fion;
    return !!w && this.env.now() < w.closeAt;
  }

  /** Heure locale à partir de laquelle une provocation peut repartir (0 : tout de suite). */
  get tauntReadyAt() {
    return this.tauntAt == null ? 0 : this.tauntAt + T.taunt;
  }

  /** Une provocation peut partir : partie ou écran de fin, connexion ouverte, délai T.taunt écoulé. */
  canTaunt() {
    return (this.phase === CLIENT.playing || this.phase === CLIENT.over) && this.seat != null && this.mws?.readyState === OPEN && this.env.now() >= this.tauntReadyAt;
  }

  /** C'est à cet appareil de jouer : partie en cours, son tour, connexion au duel ouverte. */
  isMyTurn() {
    const g = this.view;
    return this.phase === CLIENT.playing && this.link === 'online' && !!g && g.phase === 'playing' && g.current === this.seat;
  }

  /* ---------------------------------------------------------------- */
  /* Actions                                                           */
  /* ---------------------------------------------------------------- */

  /** Entre en file (profil requis : sinon phase error, code 'profile'). Depuis l'écran de fin : nouvel adversaire. */
  search() {
    const pid = this.getPid();
    if (!pid) {
      this.setError(ERR.profile);
      return false;
    }
    if (this.phase === CLIENT.found || this.phase === CLIENT.playing) return false;
    // duel fini (« Nouvel adversaire ») : on le quitte ; reprise en cours à l'ouverture : le jeton reste gardé
    // (le Lobby répondra `resume` si le duel continue)
    if (this.match) this.dropMatch({ keepToken: this.resuming });
    this.pid = pid;
    this.phase = CLIENT.searching;
    this.error = null;
    this.notice = null;
    this.since = this.env.now();
    this.serverSince = null;
    this.stopLobby();
    this.wantLobby = true;
    this.lobbyRetry = 0;
    this.claimThenOpen();
    this.changed('phase');
    return true;
  }

  /** Entre en file ; profil pas encore relié à cet appareil (le serveur le refuserait) : après sa réclamation, CLAIM_MAX au plus. */
  claimThenOpen() {
    const wait = this.claim();
    if (!wait) return this.openLobby();
    let timer = 0;
    const go = () => {
      if (this.lobbyTimer !== timer) return; // annulée, relancée, ou déjà partie
      this.env.clearTimeout(timer);
      this.openLobby();
    };
    this.lobbyTimer = timer = this.env.setTimeout(go, CLAIM_MAX);
    Promise.resolve(wait).then(go, go);
  }

  /** Quitte la file. */
  cancel() {
    if (!this.wantLobby && this.phase !== CLIENT.searching) return false;
    if (this.lobby?.readyState === OPEN) this.transmit(this.lobby, { t: 'cancel' });
    this.stopLobby();
    this.phase = CLIENT.idle;
    this.error = null;
    this.since = null;
    this.changed('phase');
    return true;
  }

  /** Abandonne le duel (défaite ; annulation s'il n'avait pas commencé). Le serveur répond par `over`. */
  resign() {
    if (this.phase !== CLIENT.found && this.phase !== CLIENT.playing) return false;
    this.resigned = true; // annulation qui suit : pas de retour en file
    if (this.mws?.readyState === OPEN) this.transmit(this.mws, { t: 'resign' });
    else this.resignPending = true; // parti à la reconnexion, juste après `join`
    return true;
  }

  /** Demande la revanche (les deux doivent la demander avant over.rematchUntil). */
  rematch() {
    if (this.phase !== CLIENT.over || this.seat == null || this.mws?.readyState !== OPEN) return false;
    if (this.over?.reason === END.cancel) return false;
    if (!this.over?.deltas) return false; // note pas encore enregistrée : le serveur l'ignorerait (un second `over` suivra)
    if (this.over?.rematchUntil != null && this.env.now() > this.over.rematchUntil) return false;
    if (this.rematchBy.has(this.seat)) return true;
    this.transmit(this.mws, { t: 'rematch' });
    this.rematchBy.add(this.seat);
    this.changed('rematch');
    return true;
  }

  /** Quitte l'écran de fin, une erreur, ou la file : retour à idle. Sans effet pendant un duel (abandonner d'abord). */
  leave() {
    if (this.phase === CLIENT.found || this.phase === CLIENT.playing) return false;
    if (this.wantLobby) this.cancel();
    if (!this.resuming) this.dropMatch(); // reprise en cours à l'ouverture : elle continue
    this.phase = CLIENT.idle;
    this.error = null;
    this.notice = null;
    this.since = null;
    this.changed('phase');
    return true;
  }

  /** GET /api/online : { queue, playing } dans count. Rend count (inchangé en cas d'échec). */
  async refreshCount() {
    try {
      const r = await this.env.fetch(`${this.env.httpBase}${ONLINE_PATH}`, { cache: 'no-store' });
      if (!r?.ok) return this.count;
      const d = await r.json();
      if (d && Number.isFinite(d.queue) && Number.isFinite(d.playing)) {
        this.count = { queue: d.queue, playing: d.playing };
        this.changed('count');
      }
    } catch {
      /* hors ligne : on garde le dernier compte */
    }
    return this.count;
  }

  /**
   * Intention de jeu (ACTIONS). `toggle` est appliqué tout de suite sur place (c : couleur du dé) ; les autres
   * attendent l'état du serveur. Une seule intention à la fois sur le réseau : la suivante part avec le `rev` de
   * l'état qui a répondu à la précédente. Rend false si refusée ici (pas son tour, coup impossible, déjà en cours).
   */
  intent(a, c) {
    if (!ACTIONS.includes(a)) return false;
    // « Fion » : les deux places, quel que soit le tour ; rien sur place, on attend l'état (premier reçu, premier servi)
    if (ANYONE.includes(a)) {
      if (!this.canFion()) return false;
      this.fionOut = true;
      this.queue.push({ a });
      this.pump();
      this.changed('sent');
      return true;
    }
    if (!this.isMyTurn()) return false;
    if (a === 'toggle') {
      const prev = this.view;
      const next = toggleRolled(prev, c);
      if (next === prev) return false;
      this.view = next;
      this.queue.push({ a, c });
      this.pump();
      this.changed('toggle', { prev, next, announce: false });
      return true;
    }
    // un seul geste à hasard en attente : un double appui ne part pas deux fois
    if (this.gesturing || this.fionWait()) return false;
    this.queue.push({ a });
    this.pump();
    this.changed('sent');
    return true;
  }

  /**
   * Provocation `id` (TAUNTS) : en partie ou sur l'écran de fin, connexion ouverte, T.taunt après la précédente (ici
   * pour griser le bouton ; le serveur reste l'arbitre). Rien n'est affiché avant le retour du serveur.
   */
  taunt(id) {
    if (!TAUNTS.includes(id) || !this.canTaunt()) return false;
    if (!this.transmit(this.mws, { t: 'taunt', id })) return false;
    this.tauntAt = this.env.now();
    this.env.clearTimeout(this.tauntTimer);
    this.tauntTimer = this.env.setTimeout(() => {
      this.tauntTimer = 0;
      this.changed('taunt-ready');
    }, T.taunt);
    this.changed('taunt-sent');
    return true;
  }

  /** Faire taire l'adversaire (ses provocations sont ignorées) pour ce duel. Les siennes restent affichées. */
  setMute(on) {
    const v = !!on;
    if (v === this.mute) return false;
    this.mute = v;
    this.changed('mute');
    return true;
  }

  /** Reprise d'un duel gardé sur l'appareil (à l'ouverture) : on n'y retourne que s'il est encore en cours. */
  resume() {
    if (this.match) return false;
    const s = this.env.load();
    if (!s || s.v !== 1 || !MATCH_ID.test(String(s.match)) || typeof s.ticket !== 'string') {
      if (s) this.env.save(null);
      return false;
    }
    this.takeSaved(s);
    this.resuming = true;
    this.connectMatch();
    return true;
  }

  /** Ferme tout sans toucher au jeton gardé (tests, ou arrêt de l'app). */
  dispose() {
    this.stopLobby();
    this.closeMatch();
    this.env.clearTimeout(this.readyTimer);
    this.env.clearTimeout(this.tauntTimer);
    this.setFion(null);
  }

  /* ---------------------------------------------------------------- */
  /* Interne : état du duel                                            */
  /* ---------------------------------------------------------------- */

  clearDuel() {
    this.match = null;
    this.ticket = null;
    this.seat = null;
    this.target = null;
    this.foe = null;
    this.players = null;
    this.base = null; // dernier état public reçu (avec online)
    this.view = null; // base + toggles pas encore confirmés
    this.rev = null;
    this.deadline = null;
    this.strikes = [0, 0];
    this.gone = [null, null];
    this.over = null;
    this.rematchBy = new Set();
    this.queue = [];
    this.inflight = null;
    this.fionOut = false; // « Fion » parti (ou en file), pas encore tranché : ni accepté ni refusé
    this.setFion(null); // fenêtre « Fion » du lancer en cours : { openAt, closeAt } (heure locale)
    this.cried = false; // déjà crié à tort sur ce lancer
    this.late = null; // heure locale du dernier « Fion » arrivé trop tard (`no`)
    this.mute = false; // provocations de l'adversaire ignorées (nouveau duel : remis à faux)
    this.taunted = null; // dernière provocation reçue : { seat, id, at, n }
    this.tauntAt = null; // heure locale de la dernière provocation envoyée
    if (this.env) this.env.clearTimeout(this.tauntTimer);
    this.tauntTimer = 0;
    this.readyAt = null;
    this.readyDue = false;
    this.readySent = false;
    this.resuming = false;
    this.resignPending = false;
    this.resigned = false;
    if (this.env) this.env.clearTimeout(this.readyTimer);
    this.readyTimer = 0;
  }

  takeSaved(s) {
    this.match = s.match;
    this.ticket = s.ticket;
    this.seat = s.seat === 0 || s.seat === 1 ? s.seat : null;
    this.target = Number.isFinite(s.target) ? s.target : TARGET;
    this.foe = s.foe && typeof s.foe === 'object' ? s.foe : null;
  }

  persist() {
    this.env.save(
      this.match && this.ticket
        ? { v: 1, match: this.match, ticket: this.ticket, seat: this.seat, target: this.target, foe: this.foe, at: this.env.now() }
        : null
    );
  }

  /** Quitte le duel : connexion fermée, état oublié, jeton effacé (sauf keepToken). */
  dropMatch({ keepToken = false } = {}) {
    const held = !!this.match;
    this.closeMatch();
    this.clearDuel();
    this.link = 'off';
    if (held && !keepToken) this.env.save(null);
  }

  setError(code) {
    this.phase = CLIENT.error;
    this.error = code;
    if (code === ERR.update) this.env.requestUpdate();
    this.changed('error');
  }

  changed(kind, info) {
    try {
      this.onChange(kind, info);
    } catch (e) {
      console.error('[en ligne]', e);
    }
  }

  sample(serverTime) {
    this.skews.push(serverTime - this.env.now());
    if (this.skews.length > SKEW_SAMPLES) this.skews.shift();
  }

  /** Heure du serveur -> heure de l'appareil (null reste null). */
  toLocal(t) {
    return Number.isFinite(t) ? t - this.skew : null;
  }

  tag(g) {
    return g && typeof g === 'object' ? { ...g, online: { match: this.match, seat: this.seat, ...(this.fion ? { fion: this.fion } : {}) } } : null;
  }

  /** Fenêtre « Fion » du lancer (ou null) : redessin à son ouverture et à sa fermeture. */
  setFion(w) {
    this.fion = w;
    if (!this.env) return;
    for (const t of this.fionTimers ?? []) this.env.clearTimeout(t);
    const now = this.env.now();
    this.fionTimers = !w
      ? []
      : [['fion-open', w.openAt], ['fion-close', w.closeAt]].filter(([, at]) => at > now).map(([kind, at]) => this.env.setTimeout(() => this.changed(kind), at - now));
  }

  /** `fion: { in, for }` d'un état, relatif à l'envoi. La même fenêtre redite garde ses heures (la plus tôt reçue). */
  readFion(f, fresh) {
    if (!f || !Number.isFinite(f.in) || !Number.isFinite(f.for)) return this.setFion(null);
    const openAt = this.env.now() + f.in;
    const closeAt = openAt + f.for;
    if (!fresh && this.fion && Math.abs(this.fion.closeAt - closeAt) < 1500) return;
    this.setFion({ openAt, closeAt });
  }

  /** Base reçue + toggles pas encore confirmés par le serveur (jusqu'au premier geste à hasard). */
  replay(base) {
    let v = base;
    for (const it of [this.inflight, ...this.queue]) {
      if (!it) continue;
      if (it.a !== 'toggle' || !v) break;
      v = toggleRolled(v, it.c);
    }
    return v;
  }

  /* ---------------------------------------------------------------- */
  /* Interne : connexions                                              */
  /* ---------------------------------------------------------------- */

  socket(path) {
    const W = this.env.WebSocket ?? globalThis.WebSocket;
    return new W(`${this.env.wsBase()}${path}`);
  }

  transmit(ws, msg) {
    try {
      ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  static close(ws) {
    if (!ws) return;
    ws.onopen = ws.onclose = ws.onmessage = ws.onerror = null;
    try {
      ws.close(1000);
    } catch {
      /* déjà fermé */
    }
  }

  /* ---- Lobby ---- */

  openLobby() {
    if (!this.wantLobby || this.lobby) return;
    this.env.clearTimeout(this.lobbyTimer);
    // appareil hors ligne : pas d'essai voué à l'échec (le navigateur l'écrirait en erreur dans la console) ;
    // le réseau revenu (évènement online) ou l'essai suivant reprend
    if (this.env.offline()) return this.lobbyLost();
    let ws;
    try {
      ws = this.socket(LOBBY_PATH);
    } catch {
      this.lobbyLost();
      return;
    }
    this.lobby = ws;
    this.lobbySeen = this.env.now();
    ws.onopen = () => {
      if (this.lobby !== ws) return;
      this.lobbySeen = this.env.now();
      const key = this.getKey();
      this.transmit(ws, { t: 'hello', proto: PROTO, pid: this.pid, ...(key ? { key } : {}) });
    };
    ws.onmessage = (e) => this.lobby === ws && this.lobbyMsg(e.data);
    ws.onclose = (e) => {
      if (this.lobby !== ws) return;
      this.lobby = null;
      if (e?.code === CLOSE_REPLACED) {
        // le même profil est entré en file ailleurs (autre onglet, autre appareil) : on ne s'y bat pas
        this.stopLobby();
        this.setError(ERR.busy);
        return;
      }
      this.lobbyLost();
    };
    ws.onerror = () => {};
  }

  stopLobby() {
    this.wantLobby = false;
    this.env.clearTimeout(this.lobbyTimer);
    const ws = this.lobby;
    this.lobby = null;
    Online.close(ws);
  }

  lobbyLost() {
    if (!this.wantLobby) return;
    this.lobbyRetry++;
    // une coupure isolée se rattrape sans changer d'écran ; deux de suite (ou appareil hors ligne) : « Pas de connexion »
    if ((this.lobbyRetry >= 2 || this.env.offline()) && !(this.phase === CLIENT.error && this.error === 'offline')) {
      this.phase = CLIENT.error;
      this.error = 'offline';
      this.changed('error');
    }
    const delay = Math.min(RETRY_MAX, 1000 * 2 ** (this.lobbyRetry - 1));
    this.lobbyTimer = this.env.setTimeout(() => this.openLobby(), delay);
  }

  lobbyMsg(raw) {
    this.lobbySeen = this.env.now();
    const msg = parse(raw);
    if (!msg || msg.type === 'pong') return;
    if (msg.t === 'queued') {
      this.lobbyRetry = 0;
      if (Number.isFinite(msg.since) && msg.since !== this.serverSince) {
        this.serverSince = msg.since;
        if (!this.skews.length) this.sample(msg.since); // réponse à `hello` : l'entrée en file vient d'avoir lieu
        this.since = Math.min(this.env.now(), this.toLocal(msg.since));
      }
      if (msg.online && Number.isFinite(msg.online.queue) && Number.isFinite(msg.online.playing)) this.count = { queue: msg.online.queue, playing: msg.online.playing };
      this.phase = CLIENT.searching;
      this.error = null;
      this.changed('queued');
    } else if (msg.t === 'found') {
      this.found(msg);
    } else if (msg.t === 'resume') {
      this.stopLobby();
      const s = this.env.load();
      if (s?.v === 1 && s.match === msg.match && typeof s.ticket === 'string') {
        // le duel continue : on y retourne (son état dira l'écran)
        this.closeMatch();
        this.clearDuel();
        this.takeSaved(s);
        this.connectMatch();
        this.changed('resume');
      } else {
        // duel en cours sur un autre appareil : pas de jeton ici pour y entrer
        this.setError(ERR.busy);
      }
    } else if (msg.t === 'error') {
      this.stopLobby();
      this.setError(msg.code ?? 'error');
    }
  }

  found(msg) {
    if (!MATCH_ID.test(String(msg.match)) || typeof msg.ticket !== 'string') {
      console.warn('[en ligne] `found` illisible', msg);
      return;
    }
    this.stopLobby();
    this.closeMatch();
    this.clearDuel();
    this.match = String(msg.match);
    this.ticket = String(msg.ticket);
    this.seat = msg.seat === 1 ? 1 : 0;
    this.target = Number.isFinite(msg.target) ? msg.target : TARGET;
    this.foe = msg.foe ?? null;
    this.phase = CLIENT.found;
    this.error = null;
    this.notice = null;
    this.persist();
    this.armReady(this.env.now() + T.foundScreen);
    this.connectMatch();
    this.changed('found');
  }

  /* ---- Match ---- */

  connectMatch() {
    this.wantMatch = true;
    this.matchRetry = 0;
    this.openMatch();
  }

  openMatch() {
    if (!this.wantMatch || this.mws || !this.match) return;
    this.env.clearTimeout(this.matchTimer);
    if (this.env.offline()) {
      // hors ligne : on attend le réseau (évènement online) ou l'essai suivant, sans ouvrir de connexion
      const was = this.link;
      this.link = 'offline';
      if (was !== 'offline') this.changed('link');
      const delay = Math.min(RETRY_MAX, 1000 * 2 ** this.matchRetry++);
      this.matchTimer = this.env.setTimeout(() => this.openMatch(), delay);
      return;
    }
    this.link = 'connecting';
    this.readySent = false;
    let ws;
    try {
      ws = this.socket(MATCH_PATH + encodeURIComponent(this.match));
    } catch {
      this.matchLost();
      return;
    }
    this.mws = ws;
    this.matchSeen = this.env.now();
    ws.onopen = () => {
      if (this.mws !== ws) return;
      this.matchSeen = this.env.now();
      this.transmit(ws, { t: 'join', proto: PROTO, ticket: this.ticket });
      if (this.resignPending && this.transmit(ws, { t: 'resign' })) this.resignPending = false;
      this.sendReady();
    };
    ws.onmessage = (e) => this.mws === ws && this.matchMsg(e.data);
    ws.onclose = (e) => {
      if (this.mws !== ws) return;
      this.mws = null;
      if (e?.code === CLOSE_REPLACED) return this.replaced();
      this.matchLost();
    };
    ws.onerror = () => {};
  }

  closeMatch() {
    this.wantMatch = false;
    this.env.clearTimeout(this.matchTimer);
    const ws = this.mws;
    this.mws = null;
    Online.close(ws);
  }

  /**
   * Place reprise par une autre connexion (autre onglet ou appareil, même jeton) : pas de reconnexion d'office (les
   * deux se la renverraient). Le jeton gardé reste à l'autre ; ici, phase error, code 'busy'.
   */
  replaced() {
    this.closeMatch();
    this.clearDuel();
    this.link = 'off';
    this.setError(ERR.busy);
  }

  /** Connexion perdue : aucun geste n'attend la suivante, l'état du serveur fera foi (toggles pas confirmés compris). */
  forgetIntents() {
    this.queue = [];
    this.inflight = null;
    this.fionOut = false;
    this.view = this.base;
  }

  matchLost() {
    const prev = this.view;
    this.forgetIntents();
    this.link = 'offline';
    this.changed('link', prev !== this.view ? { prev, next: this.view, announce: false } : undefined);
    if (!this.wantMatch) return;
    const delay = Math.min(RETRY_MAX, 1000 * 2 ** this.matchRetry++);
    this.matchTimer = this.env.setTimeout(() => this.openMatch(), delay);
  }

  /** `ready` part seul T.foundScreen après `found` (écran « adversaire trouvé »), à chaque connexion tant qu'on attend. */
  armReady(at) {
    this.env.clearTimeout(this.readyTimer);
    this.readyAt = at;
    this.readyTimer = this.env.setTimeout(() => {
      this.readyTimer = 0;
      this.readyDue = true;
      this.sendReady();
    }, Math.max(0, at - this.env.now()));
  }

  sendReady() {
    if (!this.readyDue || this.readySent || this.phase !== CLIENT.found || this.mws?.readyState !== OPEN) return;
    if (this.transmit(this.mws, { t: 'ready' })) this.readySent = true;
  }

  /** Envoie l'intention suivante, avec le numéro de l'état courant. */
  pump() {
    if (this.inflight || !this.queue.length || this.rev == null || this.mws?.readyState !== OPEN) return;
    const it = this.queue.shift();
    this.inflight = { ...it, rev: this.rev };
    this.transmit(this.mws, { t: 'do', rev: this.rev, a: it.a, ...(it.a === 'toggle' ? { c: it.c } : {}) });
  }

  matchMsg(raw) {
    this.matchSeen = this.env.now();
    const msg = parse(raw);
    if (!msg || msg.type === 'pong') return;
    if (msg.t === 'state') this.onState(msg);
    else if (msg.t === 'over') this.onOver(msg);
    else if (msg.t === 'no') {
      // intention refusée : l'état qui suit remet tout d'aplomb. « Fion » refusé : course perdue (l'autre a touché
      // le premier) ou fenêtre refermée ; pas une erreur, juste « trop tard »
      const late = this.fionOut;
      if (!late) console.warn('[en ligne] intention refusée', msg.why ?? '');
      this.inflight = null;
      this.queue = [];
      this.fionOut = false;
      if (late) this.late = this.env.now();
      const prev = this.view;
      this.view = this.base;
      this.changed(late ? 'fion-late' : 'no', { prev, next: this.view, announce: false, why: msg.why ?? null });
    } else if (msg.t === 'taunt') this.onTaunt(msg);
    else if (msg.t === 'rematch') {
      if (msg.by === 0 || msg.by === 1) this.rematchBy.add(msg.by);
      this.changed('rematch');
    } else if (msg.t === 'error') this.onMatchError(msg.code ?? 'error');
  }

  onState(msg) {
    if (Number.isFinite(msg.now)) this.sample(msg.now);
    this.link = 'online';
    this.matchRetry = 0;
    const resuming = this.resuming;
    this.resuming = false;
    // reprise à l'ouverture d'un duel déjà fini ou annulé : rien à reprendre, rien à dire
    if (resuming && (msg.phase === MATCH.over || msg.phase === MATCH.cancelled)) {
      this.dropMatch();
      this.phase = CLIENT.idle;
      this.changed('phase');
      return;
    }
    if (msg.phase === MATCH.cancelled) return this.cancelled();
    if (msg.you === 0 || msg.you === 1) this.seat = msg.you;
    if (Array.isArray(msg.players)) {
      // manche finie : après la note, les fiches du serveur portent déjà les nouveaux trophées (reprise de connexion
      // sur l'écran de fin : state puis over). L'écran de fin part des trophées du début de la manche : on les garde.
      const keep = msg.phase === MATCH.over && this.players?.length === msg.players.length;
      this.players = keep ? msg.players.map((p, i) => ({ ...p, trophies: this.players[i]?.trophies ?? p.trophies })) : msg.players;
      const f = msg.players[1 - this.seat];
      if (f) this.foe = { name: f.name, head: f.head, look: f.look, trophies: f.trophies, level: f.level ?? this.foe?.level };
    }
    this.deadline = this.toLocal(msg.deadline);
    this.gone = Array.isArray(msg.gone) ? msg.gone.map((t) => this.toLocal(t)) : [null, null];
    this.strikes = Array.isArray(msg.strikes) ? msg.strikes : [0, 0];

    // intention en vol : réglée dès que l'état change de numéro (acceptée), ou par `no`
    if (this.inflight && msg.rev !== this.inflight.rev) this.inflight = null;
    const prevRev = this.rev;
    const prevBase = this.base;
    const prev = this.view;
    this.rev = Number.isInteger(msg.rev) ? msg.rev : this.rev;
    // nouveau lancer (ou autre main) : ce qui a été crié avant ne compte plus
    const roll = rollKey(msg.game);
    const newRoll = roll !== this.rolled;
    this.rolled = roll;
    if (newRoll) this.cried = false;
    this.readFion(msg.fion, newRoll);
    this.base = this.tag(msg.game);
    this.view = this.replay(this.base);
    // mon « Fion » tranché par le moteur (juste ou à tort) ; refusé, c'est `no` qui le dira
    const judged = this.base?.last;
    if (this.fionOut && judged?.type === 'fion' && judged.by === this.seat && JSON.stringify(judged) !== JSON.stringify(prevBase?.last)) {
      this.fionOut = false;
      this.cried = !!judged.wrong;
    }

    const before = this.phase;
    if (msg.phase === MATCH.ready) {
      this.phase = CLIENT.found;
      if (this.readyAt == null) this.armReady(this.env.now() + T.foundScreen); // reprise : l'écran « trouvé » reprend
    } else if (msg.phase === MATCH.playing) {
      if (before === CLIENT.over) {
        // revanche acceptée par les deux : nouvelle partie dans le même duel
        this.over = null;
        this.rematchBy = new Set();
      }
      this.phase = CLIENT.playing;
      this.env.clearTimeout(this.readyTimer);
    } else if (msg.phase === MATCH.over) {
      this.phase = CLIENT.over;
      this.deadline = null;
      this.over ??= { reason: null, winner: null, deltas: null, rematchUntil: null };
    }
    if (before !== this.phase || resuming) this.persist();
    this.sendReady();
    this.pump();

    const fresh = prevRev != null && this.rev !== prevRev;
    const last = this.base?.last;
    const announce = !!(prevBase && fresh && last && JSON.stringify(last) !== JSON.stringify(prevBase.last));
    this.changed('state', { prev, next: this.view, announce });
  }

  onOver(msg) {
    if (this.resuming) {
      this.dropMatch();
      this.phase = CLIENT.idle;
      this.changed('phase');
      return;
    }
    // annulé avant le début (l'un des deux pas prêt à temps) : rien n'est compté
    if (msg.reason === END.cancel && this.phase !== CLIENT.playing && this.phase !== CLIENT.over) return this.cancelled();
    const prev = this.view;
    this.queue = [];
    this.inflight = null;
    this.fionOut = false;
    this.setFion(null);
    if (msg.game) this.base = this.tag(msg.game);
    this.view = this.base;
    const deltas = Array.isArray(msg.deltas) ? msg.deltas : null;
    this.over = {
      reason: msg.reason ?? null,
      winner: msg.winner === 0 || msg.winner === 1 ? msg.winner : null,
      deltas,
      rematchUntil: this.toLocal(msg.rematchUntil),
    };
    this.deadline = null;
    // un second `over` peut suivre (écarts enregistrés en retard) : les demandes de revanche déjà reçues restent
    if (this.phase !== CLIENT.over) this.rematchBy = new Set();
    this.phase = CLIENT.over;
    this.persist();
    if (deltas && this.view?.id) {
      try {
        this.onResult({ id: this.view.id, match: this.match, seat: this.seat, players: this.players ?? this.view.players, winner: this.over.winner, reason: this.over.reason, deltas, game: this.view });
      } catch (e) {
        console.error('[en ligne] résultat', e);
      }
    }
    this.changed('over', { prev, next: this.view, announce: false });
  }

  /** Provocation reçue (les deux places la reçoivent, l'émetteur compris) ; celles de l'adversaire muet sont ignorées. */
  onTaunt(msg) {
    const seat = msg.seat;
    if ((seat !== 0 && seat !== 1) || !TAUNTS.includes(msg.id)) return;
    if (this.phase !== CLIENT.playing && this.phase !== CLIENT.over) return;
    if (seat !== this.seat && this.mute) return;
    this.taunted = { seat, id: msg.id, at: this.env.now(), n: (this.taunted?.n ?? 0) + 1 };
    this.changed('taunt', { seat, id: msg.id });
  }

  /** Duel annulé avant de commencer : celui qui était prêt retourne en file ; l'autre revient à idle. */
  cancelled() {
    const requeue = this.readyDue && !this.resigned;
    this.dropMatch();
    this.phase = CLIENT.idle;
    if (requeue && this.search()) {
      this.notice = NOTICE.cancelled;
      this.changed('cancelled');
      return;
    }
    this.notice = NOTICE.cancelled;
    this.changed('cancelled');
  }

  onMatchError(code) {
    if (this.resuming && code !== ERR.update) {
      // jeton gardé d'un duel effacé ou inconnu : on l'oublie sans rien dire
      this.dropMatch();
      this.phase = CLIENT.idle;
      this.changed('phase');
      return;
    }
    if (code === ERR.gone && this.phase === CLIENT.over) {
      // duel effacé après la fin : l'écran de fin reste, la revanche n'est plus possible
      this.closeMatch();
      this.env.save(null);
      this.link = 'off';
      if (this.over) this.over.rematchUntil = null;
      this.changed('link');
      return;
    }
    this.dropMatch();
    this.setError(code);
  }

  /* ---- Ping et reconnexion (comme js/live.js) ---- */

  heartbeat() {
    const now = this.env.now();
    for (const [ws, seen, which] of [
      [this.lobby, this.lobbySeen, 'lobby'],
      [this.mws, this.matchSeen, 'match'],
    ]) {
      if (!ws || ws.readyState !== OPEN) continue;
      if (now - seen > SILENT_MAX) {
        this.reconnectNow(which);
        continue;
      }
      this.transmit(ws, { type: 'ping' });
    }
  }

  /** Réseau revenu, app au premier plan, ou silence trop long : reconnexion immédiate de ce qui doit l'être. */
  reconnectNow(which = null) {
    const now = this.env.now();
    if ((!which || which === 'lobby') && this.wantLobby && !(this.lobby && now - this.lobbySeen < SILENT_MAX)) {
      const ws = this.lobby;
      this.lobby = null;
      Online.close(ws);
      this.lobbyRetry = 0;
      this.openLobby();
    }
    if ((!which || which === 'match') && this.wantMatch && !(this.mws && now - this.matchSeen < SILENT_MAX)) {
      const ws = this.mws;
      this.mws = null;
      Online.close(ws);
      this.matchRetry = 0;
      // connexion remplacée sans avoir été fermée (silence) : un geste parti dessus est perdu lui aussi
      const prev = this.view;
      this.forgetIntents();
      this.openMatch();
      if (prev !== this.view) this.changed('link', { prev, next: this.view, announce: false });
    }
  }
}
