// Worker Cloudflare : sert les fichiers de l'app embarqués par scripts/build.mjs.
import { FILES } from './files.js';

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

export default {
  fetch(request) {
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
  },
};
