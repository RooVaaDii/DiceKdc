// Worker Cloudflare :
//  - sert les fichiers de l'app embarqués par scripts/build.mjs ;
//  - /api/table/CODE : une « table » partagée (Durable Object + WebSocket) pour jouer en direct
//    à plusieurs appareils sur la même partie.
import { DurableObject } from 'cloudflare:workers';
import { FILES } from './files.js';

const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/; // pas de I, O, 0, 1 : codes lisibles à voix haute
const MAX_HISTORY = 200;
const MAX_STATE = 256 * 1024;

const decoded = new Map();
function body(path) {
  if (!decoded.has(path)) {
    const bin = atob(FILES[path].b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    decoded.set(path, bytes);
  }
  return decoded.get(path);
}

function serveFile(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  let path = decodeURIComponent(new URL(request.url).pathname);
  if (path.endsWith('/')) path += 'index.html';
  if (!FILES[path]) {
    if (!(request.headers.get('accept') || '').includes('text/html')) return new Response('Introuvable', { status: 404 });
    path = '/index.html';
  }
  const f = FILES[path];
  return new Response(request.method === 'HEAD' ? null : body(path), {
    headers: { 'content-type': f.type, 'cache-control': f.cache, 'x-content-type-options': 'nosniff' },
  });
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/table\/([^/]+)$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return new Response('Code de table invalide', { status: 400 });
      if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      return env.TABLES.get(env.TABLES.idFromName(code)).fetch(request);
    }
    return serveFile(request);
  },
};

/**
 * Une table : l'état de la partie, son historique d'annulation et les appareils connectés.
 * Chaque modification porte le numéro de version attendu (rev) : si un autre appareil a joué
 * entre-temps, elle est refusée et l'appareil reçoit l'état à jour.
 */
export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify(await this.snapshot()));
    this.broadcastPeers();
    return new Response(null, { status: 101, webSocket: client });
  }

  async meta() {
    return (await this.ctx.storage.get('meta')) ?? { rev: 0, game: null, hstart: 0, hlen: 0 };
  }

  async snapshot(m) {
    m ??= await this.meta();
    return { type: 'state', rev: m.rev, game: m.game, canUndo: m.hlen > m.hstart, peers: this.peers() };
  }

  peers(except) {
    return this.ctx.getWebSockets().filter((w) => w !== except && w.readyState === WebSocket.OPEN).length;
  }

  broadcast(msg, except) {
    const data = JSON.stringify(msg);
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      try {
        w.send(data);
      } catch {
        /* appareil parti */
      }
    }
  }

  broadcastPeers(except) {
    this.broadcast({ type: 'peers', peers: this.peers(except) }, except);
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_STATE) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || !['act', 'undo', 'reset'].includes(msg.type)) return;

    const m = await this.meta();
    if (msg.rev !== m.rev) {
      ws.send(JSON.stringify({ ...(await this.snapshot(m)), rejected: true }));
      return;
    }
    const validGame = (g) => g === null || (typeof g === 'object' && !Array.isArray(g) && g.v === 1);

    if (msg.type === 'act') {
      if (!validGame(msg.game) || msg.game === null) return;
      await this.ctx.storage.put(`h:${m.hlen}`, m.game);
      m.hlen++;
      if (m.hlen - m.hstart > MAX_HISTORY) {
        await this.ctx.storage.delete(`h:${m.hstart}`);
        m.hstart++;
      }
      m.game = msg.game;
    } else if (msg.type === 'undo') {
      if (m.hlen <= m.hstart) {
        ws.send(JSON.stringify({ ...(await this.snapshot(m)), rejected: true }));
        return;
      }
      m.hlen--;
      m.game = (await this.ctx.storage.get(`h:${m.hlen}`)) ?? null;
      await this.ctx.storage.delete(`h:${m.hlen}`);
    } else {
      if (!validGame(msg.game)) return;
      const keys = [...(await this.ctx.storage.list({ prefix: 'h:' })).keys()];
      for (let i = 0; i < keys.length; i += 128) await this.ctx.storage.delete(keys.slice(i, i + 128));
      m.hstart = m.hlen = 0;
      m.game = msg.game;
    }
    m.rev++;
    await this.ctx.storage.put('meta', m);
    this.broadcast({ ...(await this.snapshot(m)), by: msg.by ?? null, op: msg.type });
  }

  webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, 'au revoir');
    } catch {
      /* déjà fermé */
    }
    this.broadcastPeers(ws);
  }

  webSocketError(ws) {
    this.broadcastPeers(ws);
  }
}
