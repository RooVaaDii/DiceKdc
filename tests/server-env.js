// Banc d'essai du serveur sous Node : le vrai code de scripts/worker.js et scripts/online.js, avec ce que Cloudflare
// fournit remplacé par le strict nécessaire (base SQLite de Node, alarme, connexions WebSocket) et une horloge réglable.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const ROOT = new URL('../', import.meta.url);

// Les imports du Worker sont ceux du dossier worker/ (scripts/build.mjs) : ./x.js y vient de js/x.js.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'cloudflare:workers') return { url: 'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}', shortCircuit: true };
    if (spec.startsWith('./') && ctx.parentURL?.startsWith(new URL('scripts/', ROOT).href)) {
      const own = new URL(spec, ctx.parentURL);
      if (!existsSync(own)) return { url: new URL(`js/${spec.slice(2)}`, ROOT).href, shortCircuit: true };
    }
    return next(spec, ctx);
  },
});

const NodeResponse = globalThis.Response;
globalThis.Response = class extends NodeResponse {
  constructor(body, init = {}) {
    super(body, init.status === 101 ? { ...init, status: 200 } : init);
    if (init.webSocket) this.webSocket = init.webSocket;
  }
};
globalThis.WebSocketRequestResponsePair = class {};
/** Une connexion : `sent` (ce que le serveur a envoyé, déjà lu), attachement, fermeture. */
class Socket {
  readyState = 1;
  sent = [];
  att = null;
  send(d) {
    this.sent.push(JSON.parse(d));
  }
  close(code) {
    this.readyState = 3;
    this.closed ??= code;
  }
  serializeAttachment(a) {
    this.att = structuredClone(a);
  }
  deserializeAttachment() {
    return structuredClone(this.att);
  }
  last(type) {
    return this.sent.findLast((m) => (m.type ?? m.t) === type);
  }
}
globalThis.WebSocketPair = class {
  constructor() {
    this[0] = this[1] = new Socket(); // les deux bouts en un : le test lit `sent` et appelle webSocketMessage
  }
};

const { default: worker, Profiles, Table, Lobby, Match } = await import('../scripts/worker.js');
export { worker, Profiles, Table, Lobby, Match };

/** ctx d'un Durable Object : KV en mémoire (copiées comme en vrai), SQLite, alarme, connexions. `writes` : clés écrites. */
export function makeCtx(db = new DatabaseSync(':memory:')) {
  const kv = new Map();
  const ctx = {
    db,
    kv,
    sockets: [],
    alarm: null,
    alarms: 0, // écritures d'alarme
    ready: Promise.resolve(),
    setWebSocketAutoResponse() {},
    acceptWebSocket: (ws) => ctx.sockets.push(ws),
    getWebSockets: () => ctx.sockets.filter((w) => w.readyState === 1),
    blockConcurrencyWhile: (fn) => (ctx.ready = fn()),
    abort: () => (ctx.aborted = true),
    storage: {
      sql: {
        exec(q, ...args) {
          let rows = [];
          if (args.length || !/;\s*\S/.test(q)) rows = db.prepare(q).all(...args);
          else db.exec(q);
          return { toArray: () => rows };
        },
      },
      transactionSync(fn) {
        db.exec('BEGIN');
        try {
          const out = fn();
          if (out instanceof Promise) throw new Error('transaction asynchrone');
          db.exec('COMMIT');
          return out;
        } catch (e) {
          db.exec('ROLLBACK');
          throw e;
        }
      },
      get: async (k) => structuredClone(kv.get(k)),
      put: async (k, v) => void kv.set(k, structuredClone(v)),
      delete: async (k) => void [k].flat().forEach((x) => kv.delete(x)),
      list: async ({ prefix }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))),
      deleteAll: async () => {
        kv.clear();
        ctx.alarm = null;
      },
      getAlarm: async () => ctx.alarm,
      setAlarm: async (at) => {
        ctx.alarm = at;
        ctx.alarms++;
      },
      deleteAlarm: async () => void (ctx.alarm = null),
      getCurrentBookmark: async () => 'signet-maintenant',
      getBookmarkForTime: async (at) => `signet-${at}`,
      onNextSessionRestoreBookmark: async (b) => {
        ctx.restoring = b;
        return 'signet-avant';
      },
    },
  };
  return ctx;
}

/** Serveur entier : objets par nom, appels entre objets directs. `clock.now` : l'heure (ms). */
export function makeServer({ now = Date.UTC(2026, 11, 24), db, vars = {} } = {}) {
  const clock = { now };
  const objects = new Map();
  const env = { ...vars, NOW: () => clock.now, ASSETS: { fetch: async () => new Response('fichier') } };
  const space = (Class, tag) => ({
    idFromName: (name) => name,
    get(name) {
      const key = `${tag}/${name}`;
      if (!objects.has(key)) {
        const ctx = makeCtx(tag === 'profiles' ? db : undefined);
        const o = new Class(ctx, env);
        o.testCtx = ctx;
        objects.set(key, o);
      }
      return objects.get(key);
    },
  });
  env.PROFILES = space(Profiles, 'profiles');
  env.TABLES = space(Table, 'table');
  env.LOBBY = space(Lobby, 'lobby');
  env.MATCHES = space(Match, 'match');
  /** Requête HTTP : { status, data }. `key` : clé d'appareil ; headers : en plus. */
  const req = async (method, path, body, key, headers = {}) => {
    const init = { method, headers: { ...(key ? { 'x-dk-key': key } : {}), ...headers } };
    if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
    const res = await worker.fetch(new Request(`https://test.local${path}`, init), env);
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* pas du JSON */
    }
    return { status: res.status, data, text };
  };
  return { env, clock, req, profiles: () => env.PROFILES.get('global'), table: (code) => env.TABLES.get(code) };
}

/** Clé d'appareil de test. */
export const key = (n) => n.toString(16).padStart(64, '0');
