// Partie en direct : plusieurs appareils sur la même « table » (WebSocket vers le Worker).
// Les coups sont joués tout de suite sur l'appareil, puis envoyés à la table. S'il n'y a pas de
// réseau, ils attendent et partent à la reconnexion (si personne n'a joué entre-temps).
//
// File d'envoi : chaque opération a un `id` unique et part seule, la suivante quand la table a répondu (sinon un coup
// refusé pourrait être suivi d'un coup accepté qui efface celui d'un autre). L'état de la table dit la dernière
// opération acceptée (`ack: { by, id }`) : elle et les précédentes quittent la file, le reste repart. Un serveur sans
// `ack` reste compris : numéro de version et contenu de la partie disent si le coup est passé (accepted).
// Rejoindre : rien n'est mis en file ni envoyé avant le premier état reçu (synced). Seul open() pousse une partie,
// dans une table neuve ; si le code est déjà pris, il en essaie un autre (onMoved).
//
// Provocations (mêmes ids et même délai que le duel : TAUNTS, T.taunt de js/online/proto.js) :
//   taunt(id)      envoie { type: 'taunt', id } ; il faut un joueur choisi ici (ni '*' ni null), la table prête, et
//                  T.taunt depuis la précédente (canTaunt, tauntReadyAt). Le serveur arbitre (phase de la partie,
//                  délai) et renvoie { type: 'taunt', name, id, by } à tous les appareils, l'émetteur compris.
//   taunted        dernière reçue : { name, id, by, at, n } ; rappel onTaunt(taunted) (constructeur, facultatif).
//   muted          noms dont on ignore les provocations (setMute(name, on)) ; les siennes passent toujours.
//                  Remis à zéro, avec le délai, à chaque changement de table (join, leave).
import * as S from './store.js';
import { isPlayable } from './valid.js';
import { TAUNTS, T } from './online/proto.js';

/** Une opération sans réponse depuis ce délai, connexion ouverte : on se reconnecte pour savoir ce qu'il en est. */
const ACK_MAX = 12_000;
/** Un coup envoyé autant de fois sans jamais aucune réponse est tenu pour refusé (sinon la file resterait bloquée). */
const TRIES_MAX = 6;

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;

export function newCode() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function normaliseCode(text) {
  return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

export function inviteUrl(code) {
  const u = new URL(location.href);
  u.search = `?t=${code}`;
  u.hash = '';
  return u.toString();
}

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export class Live {
  /**
   * onState(msg, { mine, dropped, why }) : état de la table à afficher ; dropped : des coups d'ici ont été perdus, why :
   * 'cut' (un autre appareil a joué pendant la coupure), 'race' (en même temps), 'refused' (coup refusé par la table).
   * onBad() : la table porte un état que l'app ne sait pas afficher.
   * onMoved(from, to) : code déjà pris, notre table s'ouvre sous un autre.
   * onWiped(code) : la table a été effacée du serveur (30 jours sans visite) ; elle est quittée, la partie d'ici reste.
   * @param {{ onState: (msg: object, info: {mine: boolean, dropped?: boolean, why?: string|null}) => void, onChange: () => void,
   *   onTaunt?: (taunted: {name: string, id: string, by: string|null, at: number, n: number}) => void, onBad?: () => void,
   *   onMoved?: (from: string, to: string) => void, onWiped?: (code: string) => void }} cb
   */
  constructor({ onState, onChange, onTaunt, onBad, onMoved, onWiped }) {
    this.onState = onState;
    this.onChange = onChange;
    this.onTaunt = onTaunt ?? null;
    this.onBad = onBad ?? null;
    this.onMoved = onMoved ?? null;
    this.onWiped = onWiped ?? null;
    this.muted = new Set(); // noms des joueurs qu'on a fait taire (cette table)
    this.taunted = null; // dernière provocation reçue
    this.tauntAt = null; // heure de la dernière provocation envoyée d'ici
    this.tauntTimer = 0;
    const saved = S.loadLive() || {};
    this.clientId = saved.clientId || newCode() + newCode();
    // v: 2 (v66) : seules les tables ouvertes ou rejointes exprès sont reprises (avant, chaque partie en ouvrait une)
    this.code = saved.v === 2 && CODE_RE.test(saved.code || '') ? saved.code : null;
    this.rev = Number.isInteger(saved.rev) ? saved.rev : null;
    // coups en attente ; ceux d'une version sans `id` en reçoivent un
    this.queue = (Array.isArray(saved.queue) ? saved.queue : []).filter((it) => it && typeof it === 'object').map((it) => ({ id: newCode() + newCode(), ...it }));
    // table ouverte d'ici dont le premier état n'est pas encore arrivé (version d'avant : une remise à zéro sans numéro)
    this.opening = !!saved.opening || (this.rev == null && this.queue[0]?.type === 'reset');
    if (this.rev == null && !this.opening) this.queue = [];
    this.inflight = null; // { id, at } : opération envoyée, sans réponse pour l'instant
    this.late = false; // coup abandonné alors qu'il était parti : son refus peut encore arriver
    this.cut = false; // connexion perdue depuis le dernier état reçu
    // joueur choisi sur cet appareil (nom ; '*' = plusieurs joueurs ici ; null = pas encore choisi)
    this.seat = this.code && typeof saved.seat === 'string' ? saved.seat : null;
    this.seats = []; // [{ by, name }] : joueur choisi par chaque appareil connecté
    this.status = 'off'; // off | connecting | online | offline
    this.peers = 0;
    this.canUndo = false;
    this.ws = null;
    this.ready = false;
    this.retry = 0;
    this.timer = 0;
    this.lastSeen = 0;
    this.persist();
    setInterval(() => this.heartbeat(), 15000);
    addEventListener('online', () => this.reconnectNow());
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.reconnectNow());
    if (this.code) queueMicrotask(() => this.connect());
  }

  persist() {
    S.saveLive({ v: 2, clientId: this.clientId, code: this.code, rev: this.rev, queue: this.queue, seat: this.seat, ...(this.opening ? { opening: true } : {}) });
  }

  get active() {
    return !!this.code;
  }

  /** L'état de la table est connu (ou elle est à nous, neuve) : on peut jouer, même hors ligne. Faux juste après join(). */
  get synced() {
    return this.rev != null || this.opening;
  }

  /** Provocations : sourdines, dernière reçue et délai oubliés (nouvelle table, ou plus de table). */
  resetTaunts() {
    this.muted = new Set();
    this.taunted = null;
    this.tauntAt = null;
    clearTimeout(this.tauntTimer);
    this.tauntTimer = 0;
  }

  /** Heure à partir de laquelle une nouvelle provocation peut partir (0 : tout de suite). */
  get tauntReadyAt() {
    return this.tauntAt == null ? 0 : this.tauntAt + T.taunt;
  }

  /** Une provocation peut partir : table prête, connexion ouverte, un joueur choisi ici (pas '*'), délai écoulé. */
  canTaunt() {
    return !!this.code && this.ready && this.ws?.readyState === 1 && typeof this.seat === 'string' && !!this.seat && this.seat !== '*' && Date.now() >= this.tauntReadyAt;
  }

  /** Envoie la provocation `id` (TAUNTS). Rien n'est affiché ici avant le retour de la table. */
  taunt(id) {
    if (!TAUNTS.includes(id) || !this.canTaunt()) return false;
    this.transmit({ type: 'taunt', id });
    this.tauntAt = Date.now();
    clearTimeout(this.tauntTimer);
    this.tauntTimer = setTimeout(() => {
      this.tauntTimer = 0;
      this.onChange();
    }, T.taunt);
    this.onChange();
    return true;
  }

  /** Faire taire (ou plus) le joueur `name` à cette table. Rend vrai si quelque chose a changé. */
  setMute(name, on) {
    if (typeof name !== 'string' || !name) return false;
    const v = !!on;
    if (v === this.muted.has(name)) return false;
    if (v) this.muted.add(name);
    else this.muted.delete(name);
    this.onChange();
    return true;
  }

  join(code) {
    if (this.code === code && this.ws) return;
    this.enter(code, null);
  }

  /** Ouvre une table neuve avec ce code ; `game` (facultatif) y est envoyée. */
  open(code, game = null) {
    this.enter(code, { game });
  }

  enter(code, opening) {
    this.leave(); // sourdines et délai des provocations oubliés (resetTaunts)
    this.code = code;
    this.opening = !!opening;
    if (opening?.game) this.send({ type: 'reset', game: opening.game });
    this.persist();
    this.connect();
  }

  leave() {
    clearTimeout(this.timer);
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onclose = ws.onmessage = ws.onerror = null;
      try {
        ws.close(1000);
      } catch {
        /* déjà fermé */
      }
    }
    this.code = null;
    this.rev = null;
    this.queue = [];
    this.opening = false;
    this.inflight = null;
    this.cut = false;
    this.seat = null;
    this.seats = [];
    this.resetTaunts();
    this.status = 'off';
    this.peers = 0;
    this.ready = false;
    this.persist();
    this.onChange();
  }

  /**
   * Envoie une modification : { type: 'act' | 'undo' | 'reset', game?, then? }. `then` (annulation) : la partie attendue
   * après elle ; la table s'en sert quand elle n'a pas d'état d'avant (coups joués avant son ouverture). Rend faux, sans rien garder, tant que l'état d'une table rejointe n'est pas arrivé.
   */
  send(op) {
    if (!this.code || !this.synced) return false;
    const last = this.queue[this.queue.length - 1];
    const rev = last ? (last.rev == null ? null : last.rev + 1) : this.rev;
    this.queue.push({ ...op, id: newCode() + newCode(), rev, by: this.clientId });
    this.persist();
    this.pump();
    return true;
  }

  /** Envoie le premier coup de la file, s'il n'est pas déjà parti. */
  pump() {
    const head = this.queue[0];
    if (!this.ready || !head || head.rev == null || this.inflight) return;
    this.inflight = { id: head.id, at: Date.now() };
    head.tries = (head.tries ?? 0) + 1;
    const { tries, ...msg } = head;
    this.transmit(msg);
  }

  /** Combien de coups de la file (depuis le premier) cet état dit-il acceptés ? */
  accepted(msg) {
    const q = this.queue;
    if (!q.length) return 0;
    if (msg.ack && typeof msg.ack === 'object') return msg.ack.by === this.clientId ? q.findIndex((it) => it.id === msg.ack.id) + 1 : 0;
    // serveur sans `ack` : la réponse à notre envoi…
    if (msg.by === this.clientId && this.inflight && q[0].rev != null && msg.rev === q[0].rev + 1) return 1;
    // … ou un état dont le numéro et la partie sont ceux d'un coup de la file (réponse perdue pendant une coupure)
    for (let k = q.length - 1; k >= 0; k--) {
      const it = q[k];
      const known = it.type === 'undo' ? it.then : it.game;
      const rev = it.rev ?? (this.opening ? k : null);
      if (known !== undefined && rev != null && msg.rev === rev + 1 && same(known, msg.game)) return k + 1;
    }
    return 0;
  }

  /** Choisit le joueur de cet appareil (nom, '*' ou null) et l'annonce à la table. */
  setSeat(name) {
    this.seat = name ?? null;
    this.persist();
    this.sendSeat();
    this.onChange();
  }

  sendSeat() {
    if (this.ready && this.ws) this.transmit({ type: 'seat', by: this.clientId, name: this.seat });
  }

  /** Noms pris par les autres appareils connectés. */
  takenByOthers() {
    return new Set(this.seats.filter((x) => x.by !== this.clientId && x.name !== '*').map((x) => x.name));
  }

  transmit(item) {
    try {
      this.ws.send(JSON.stringify(item));
    } catch {
      /* renvoyé à la reconnexion */
    }
  }

  connect() {
    if (!this.code || this.ws) return;
    clearTimeout(this.timer);
    this.status = 'connecting';
    this.ready = false;
    this.inflight = null;
    this.onChange();
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/table/${this.code}`;
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    ws.onmessage = (e) => this.receive(e.data);
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.ready = false;
      this.inflight = null;
      this.cut = true;
      this.status = 'offline';
      this.onChange();
      this.scheduleReconnect();
    };
    ws.onerror = () => {};
  }

  scheduleReconnect() {
    clearTimeout(this.timer);
    if (!this.code) return;
    const delay = Math.min(15000, 1000 * 2 ** this.retry++);
    this.timer = setTimeout(() => this.connect(), delay);
  }

  reconnectNow() {
    if (!this.code) return;
    if (this.ws && Date.now() - this.lastSeen < 40000 && !this.stuck()) return;
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      this.cut = true;
      ws.onclose = ws.onmessage = null;
      try {
        ws.close();
      } catch {
        /* rien */
      }
    }
    this.retry = 0;
    this.connect();
  }

  /** Un coup est parti et la table n'a rien répondu depuis trop longtemps. */
  stuck() {
    return !!this.inflight && Date.now() - this.inflight.at > ACK_MAX;
  }

  heartbeat() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (Date.now() - this.lastSeen > 40000 || this.stuck()) return this.reconnectNow();
    try {
      this.ws.send('{"type":"ping"}');
    } catch {
      /* rien */
    }
  }

  /** Provocation renvoyée par la table : gardée (taunted) et annoncée, sauf si son joueur a été fait taire ici. */
  receiveTaunt(msg) {
    const { name, id } = msg;
    if (!TAUNTS.includes(id) || typeof name !== 'string' || !name || name === '*') return;
    const by = typeof msg.by === 'string' ? msg.by : null;
    const own = by === this.clientId;
    if (!own && this.muted.has(name)) return;
    this.taunted = { name, id, by, at: Date.now(), n: (this.taunted?.n ?? 0) + 1 };
    this.onTaunt?.(this.taunted);
  }

  receive(raw) {
    this.lastSeen = Date.now();
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.type === 'pong') return;
    if (msg.type === 'peers') {
      this.peers = msg.peers;
      if (Array.isArray(msg.seats)) this.seats = msg.seats;
      this.onChange();
      return;
    }
    if (msg.type === 'taunt') return this.receiveTaunt(msg);
    if (msg.type !== 'state') return;

    this.peers = msg.peers ?? this.peers;
    if (Array.isArray(msg.seats)) this.seats = msg.seats;
    this.canUndo = !!msg.canUndo;
    if (msg.game != null && !isPlayable(msg.game)) {
      // partie que l'app ne saurait pas afficher : jamais montrée ni gardée
      this.onBad?.();
      return;
    }

    const first = !this.ready; // premier état après (re)connexion
    if (first) {
      this.ready = true;
      this.retry = 0;
      this.status = 'online';
      this.inflight = null;
      this.late = false;
      if (this.seat) this.sendSeat();
    }
    // un numéro ne recule jamais : table effacée du serveur, vide depuis (elle ne doit pas vider aussi la partie d'ici)
    if (this.rev != null && msg.rev < this.rev && msg.game == null) {
      const code = this.code;
      this.leave();
      this.onWiped?.(code);
      return;
    }
    const n = this.accepted(msg);
    if (n) this.queue.splice(0, n);
    if (this.inflight && !this.queue.some((it) => it.id === this.inflight.id)) this.inflight = null;
    if (this.opening && !n) {
      // table ouverte d'ici : une partie à y poser demande une table neuve ; sinon ce code est déjà pris, on en essaie
      // un autre. Rien à poser : c'est la table qu'on a dictée, un ami y a lancé la partie avant nous
      if ((msg.rev || msg.game) && this.queue.length) return this.reopen();
      this.queue.forEach((it, i) => (it.rev = msg.rev + i));
    }
    this.opening = false;
    this.rev = msg.rev;

    // la suite de la file part de cet état : elle (re)part ; sinon quelqu'un a joué avant elle
    const head = this.queue[0];
    let dropped = false;
    let why = null;
    const echo = !!msg.rejected && this.late; // refus d'un coup déjà abandonné : ne dit rien de ceux d'après
    if (echo) this.late = false;
    if (head) {
      const refused = head.rev === msg.rev && ((!!msg.rejected && !echo) || (first && head.tries >= TRIES_MAX));
      if (refused && head.type === 'undo' && head.then) {
        // la table n'a pas (ou plus) l'état d'avant, l'appareil si : il est posé comme un coup
        this.queue[0] = { type: 'act', game: head.then, id: newCode() + newCode(), rev: head.rev, by: this.clientId };
        this.inflight = null;
      } else if (refused || head.rev !== msg.rev) {
        dropped = refused ? head.type !== 'undo' : true;
        why = dropped ? (refused ? 'refused' : this.cut ? 'cut' : 'race') : null;
        this.late = !!this.inflight && !msg.rejected;
        this.queue = [];
        this.inflight = null;
      }
    }
    this.cut = false;
    this.persist();
    if (this.queue.length) this.pump();
    else this.onState(msg, { mine: n > 0 || (!msg.ack && msg.by === this.clientId && !dropped), dropped, why });
    this.onChange();
  }

  /** Code déjà pris par une autre table : la nôtre s'ouvre sous un autre, avec ses coups en attente. */
  reopen() {
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onclose = ws.onmessage = ws.onerror = null;
      try {
        ws.close(1000);
      } catch {
        /* déjà fermé */
      }
    }
    const from = this.code;
    this.code = newCode();
    this.queue.forEach((it) => (it.rev = null));
    this.persist();
    this.connect();
    this.onMoved?.(from, this.code);
  }
}
