// Partie en direct : plusieurs appareils sur la même « table » (WebSocket vers le Worker).
// Les coups sont joués tout de suite sur l'appareil, puis envoyés à la table. S'il n'y a pas de
// réseau, ils attendent et partent à la reconnexion (si personne n'a joué entre-temps).
import * as S from './store.js';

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

export class Live {
  /**
   * @param {{ onState: (msg: object, info: {mine: boolean, dropped?: boolean}) => void, onChange: () => void }} cb
   */
  constructor({ onState, onChange }) {
    this.onState = onState;
    this.onChange = onChange;
    const saved = S.loadLive() || {};
    this.clientId = saved.clientId || newCode() + newCode();
    // v: 2 (v66) : seules les tables ouvertes ou rejointes exprès sont reprises (avant, chaque partie en ouvrait une)
    this.code = saved.v === 2 && CODE_RE.test(saved.code || '') ? saved.code : null;
    this.rev = Number.isInteger(saved.rev) ? saved.rev : null;
    this.queue = Array.isArray(saved.queue) ? saved.queue : [];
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
    S.saveLive({ v: 2, clientId: this.clientId, code: this.code, rev: this.rev, queue: this.queue, seat: this.seat });
  }

  get active() {
    return !!this.code;
  }

  join(code) {
    if (this.code === code && this.ws) return;
    this.leave();
    this.code = code;
    this.rev = null;
    this.queue = [];
    this.seat = null;
    this.seats = [];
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
    this.seat = null;
    this.seats = [];
    this.status = 'off';
    this.peers = 0;
    this.ready = false;
    this.persist();
    this.onChange();
  }

  /** Envoie une modification : { type: 'act' | 'undo' | 'reset', game? }. */
  send(op) {
    if (!this.code) return;
    const last = this.queue[this.queue.length - 1];
    const rev = last ? (last.rev == null ? null : last.rev + 1) : this.rev;
    const item = { ...op, rev, by: this.clientId };
    this.queue.push(item);
    this.persist();
    if (this.ready && rev != null) this.transmit(item);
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
    if (this.ws && Date.now() - this.lastSeen < 40000) return;
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      ws.onclose = null;
      try {
        ws.close();
      } catch {
        /* rien */
      }
    }
    this.retry = 0;
    this.connect();
  }

  heartbeat() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (Date.now() - this.lastSeen > 40000) return this.reconnectNow();
    try {
      this.ws.send('{"type":"ping"}');
    } catch {
      /* rien */
    }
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
    if (msg.type !== 'state') return;

    this.peers = msg.peers ?? this.peers;
    if (Array.isArray(msg.seats)) this.seats = msg.seats;
    this.canUndo = !!msg.canUndo;

    if (!this.ready) {
      // Premier état après (re)connexion : on renvoie ce qui a été joué hors ligne,
      // si personne n'a modifié la table entre-temps.
      this.ready = true;
      this.retry = 0;
      this.status = 'online';
      if (this.seat) this.sendSeat();
      const q = this.queue;
      if (q.length && (q[0].rev == null || q[0].rev === msg.rev)) {
        q.forEach((item, i) => (item.rev = msg.rev + i));
        this.rev = msg.rev;
        this.persist();
        q.forEach((item) => this.transmit(item));
        this.onChange();
        return;
      }
      const dropped = q.length > 0;
      this.queue = [];
      this.rev = msg.rev;
      this.persist();
      this.onState(msg, { mine: false, dropped });
      this.onChange();
      return;
    }

    this.rev = msg.rev;
    const mine = msg.by === this.clientId;
    let dropped = false;
    if (msg.rejected || (!mine && this.queue.length)) {
      // Un autre appareil a joué avant nous : nos coups en attente seront refusés.
      dropped = this.queue.length > 0;
      this.queue = [];
    } else {
      this.queue = this.queue.filter((item) => item.rev != null && item.rev >= msg.rev);
    }
    this.persist();
    if (!this.queue.length) this.onState(msg, { mine: mine && !dropped, dropped });
    this.onChange();
  }
}
