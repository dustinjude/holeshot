// Serves dist/ on your computer: `node serve.mjs` (PORT=8000 by default, PORT=3000 in AI Studio).
// Also routes /api/tour-talk and /api/talk to the Gemini 4 Neon handlers, and /api/tour-life and /api/vegas-life
// to an in-memory cloud save store matching netlify/server/index.ts.
import {createHash, randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {networkInterfaces} from 'node:os';
import {join, extname, normalize, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';

const gzipAsync = promisify(gzip);
const ROOT = dirname(fileURLToPath(import.meta.url));
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg'};
const GZIP_EXTS = new Set(['.html', '.js', '.mjs', '.json', '.webmanifest', '.css', '.svg']);

const LIVES = {
  '/api/vegas-life': {cookie: 'hs_vegas_life', main: 'vegas.life', key: /^holeshot\.velvet\.[\w.]+$/},
  '/api/tour-life': {cookie: 'hs_tour_life', main: 'tour1', key: /^holeshot\.pro\.[\w.]+$/},
};

let tourTalkHandler;
let talkHandler;
async function getTourTalk() {
  if (!tourTalkHandler) tourTalkHandler = (await import('./netlify/functions/tour-talk.mts')).default;
  return tourTalkHandler;
}
async function getTalk() {
  if (!talkHandler) talkHandler = (await import('./netlify/functions/talk.mts')).default;
  return talkHandler;
}

function readBody(req, limit = 700000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { reject(Object.assign(new Error('too long'), {status: 413})); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function toWebRequest(req, bodyText) {
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  const url = `${proto}://${host}${req.url}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
  }
  const init = {method: req.method, headers};
  if (req.method !== 'GET' && req.method !== 'HEAD') init.body = bodyText;
  return new Request(url, init);
}

async function sendWebResponse(res, webRes) {
  const headers = {};
  webRes.headers.forEach((v, k) => { headers[k] = v; });
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.writeHead(webRes.status, headers);
  res.end(buf);
}

export function serve(dir = 'dist', port = Number(process.env.PORT) || 8000, host = process.env.HOST || '0.0.0.0') {
  const base = join(ROOT, dir);
  const lifeStore = {
    '/api/vegas-life': new Map(),
    '/api/tour-life': new Map(),
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');

    if (url.pathname === '/api/tour-talk' || url.pathname === '/api/talk') {
      if (req.method !== 'POST') { res.writeHead(405).end(); return; }
      try {
        const bodyText = await readBody(req, 8192);
        const handler = url.pathname === '/api/tour-talk' ? await getTourTalk() : await getTalk();
        const webRes = await handler(toWebRequest(req, bodyText));
        await sendWebResponse(res, webRes);
      } catch (e) {
        res.writeHead(e?.status || 500, {'content-type': 'application/json', 'cache-control': 'no-store'});
        res.end(JSON.stringify({error: e?.status === 413 ? 'too long' : 'failed'}));
      }
      return;
    }

    if (Object.hasOwn(LIVES, url.pathname)) {
      const life = LIVES[url.pathname];
      const store = lifeStore[url.pathname];
      const cookieHeader = String(req.headers.cookie || '');
      const id = cookieHeader.match(new RegExp(`(?:^|;\\s*)${life.cookie}=([a-f0-9-]{36})(?:;|$)`))?.[1];
      const owner = id ? createHash('sha256').update(id).digest('hex') : '';
      const isHttps = String(req.headers['x-forwarded-proto'] || '').includes('https');
      const headers = {'content-type': 'application/json', 'cache-control': 'private, no-store'};
      if (req.method === 'GET') {
        if (!id) {
          headers['set-cookie'] = `${life.cookie}=${randomUUID()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps ? '; Secure' : ''}`;
          res.writeHead(200, headers).end(JSON.stringify({revision: 0}));
          return;
        }
        const saved = store.get(owner);
        res.writeHead(200, headers).end(JSON.stringify(saved || {revision: 0}));
        return;
      }
      if (req.method !== 'PUT') { res.writeHead(405).end(); return; }
      if (!id) { res.writeHead(403, headers).end(JSON.stringify({error: 'no cookie'})); return; }
      try {
        const raw = await readBody(req, 600000);
        const body = JSON.parse(raw);
        const {revision, snapshot} = body || {};
        if (!Number.isSafeInteger(revision) || revision < 0 || !snapshot || typeof snapshot !== 'object' ||
          typeof snapshot[life.main] !== 'string' ||
          Object.entries(snapshot).some(([k, v]) => !(k === life.main || life.key.test(k)) || typeof v !== 'string')) {
          res.writeHead(400, headers).end(JSON.stringify({error: 'bad body'}));
          return;
        }
        const cur = store.get(owner);
        if ((cur ? cur.revision : 0) !== revision) {
          res.writeHead(409, headers).end(JSON.stringify({}));
          return;
        }
        const next = {revision: revision + 1, snapshot};
        store.set(owner, next);
        res.writeHead(200, headers).end(JSON.stringify({revision: next.revision}));
      } catch (e) {
        res.writeHead(e?.status || 400, headers).end(JSON.stringify({error: 'bad request'}));
      }
      return;
    }

    if (url.pathname === '/' && url.searchParams.get('tour') === '1') {
      res.writeHead(302, {location: '/t/'}).end();
      return;
    }
    if (url.pathname === '/t') {
      res.writeHead(302, {location: '/t/'}).end();
      return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(base, p));
    if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
    let body;
    try {
      body = await readFile(file);
    } catch (e) {
      if (e?.code === 'ENOENT') {
        await new Promise(r => setTimeout(r, 30));
        try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
      } else {
        res.writeHead(404).end('not found');
        return;
      }
    }
    const ext = extname(file).toLowerCase();
    const headers = {'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'no-store'};
    if (body.length > 1024 && GZIP_EXTS.has(ext) && String(req.headers['accept-encoding'] || '').includes('gzip')) {
      body = await gzipAsync(body);
      headers['content-encoding'] = 'gzip';
      headers['vary'] = 'accept-encoding';
    }
    headers['content-length'] = String(body.length);
    res.writeHead(200, headers);
    if (req.method === 'HEAD') res.end();
    else res.end(body);
  });
  return new Promise(ok => server.listen(port, host, () => ok(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT) || 8000;
  const host = process.env.HOST || '0.0.0.0';
  await serve('dist', port, host);
  console.log(`Holeshot on this computer: http://localhost:${port}`);
  for (const list of Object.values(networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`On a phone on the same Wi-Fi: http://${a.address}:${port}`);
}
