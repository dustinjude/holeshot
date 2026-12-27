// One headless browser on one copy of the test server, for every tool that needs to look at a page.
// Two may run at a time on this machine, which is what its four cores keep busy; the rest wait for one of the two places, and for enough memory.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join } from 'node:path';
import { closeSync, createReadStream, existsSync, openSync, readdirSync, readFileSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { createServer as http } from 'node:http';
import { tmpdir } from 'node:os';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PLACES = ['miami-shot.lock', 'miami-shot-2.lock'].map(n => join(tmpdir(), n));
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };

/** Takes a place if it is free, or if whoever had it is gone. */
function take(place) {
  try { const f = openSync(place, 'wx'); writeSync(f, String(process.pid)); closeSync(f); return true; }
  catch {
    try {
      const p = Number(readFileSync(place, 'utf8'));
      if ((p && !alive(p)) || (!p && Date.now() - statSync(place).mtimeMs > 5000)) unlinkSync(place);
    } catch { /* gone already */ }
    return false;
  }
}
/** Megabytes that everything running here together may still take. The songs and pictures made on this machine can take most of it, and whoever goes over the limit is stopped. */
function room() {
  try {
    const pages = readdirSync('/proc').filter(p => /^\d+$/.test(p)).reduce((n, p) => { try { return n + Number(readFileSync(`/proc/${p}/statm`, 'utf8').split(' ')[1]) - Number(readFileSync(`/proc/${p}/statm`, 'utf8').split(' ')[2]); } catch { return n; } }, 0);
    return 13600 - pages * 4096 / 1e6;
  } catch { return 1e9; }
}
async function lock() {
  const since = Date.now();
  let mine;
  while (room() < 3000 || !(mine = [...PLACES].reverse().find(take))) {
    if (Date.now() - since > 25 * 60e3) throw new Error('waited 25 minutes for a place');
    await new Promise(r => setTimeout(r, 300));
  }
  const free = () => { try { if (readFileSync(mine, 'utf8') === String(process.pid)) unlinkSync(mine); } catch { /* fine */ } };
  process.on('exit', free);
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
  return PLACES.indexOf(mine);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8' };
/** What the private page's host lets a page load, as far as its guide says: its own files, inline code and WebAssembly. Anything else fails here first. */
const RULES = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' data: blob:";
/** Serves the built folder as that host would: from a sub-folder, so that nothing can depend on the address, and refusing the kinds of file it does not know. tools/pack.mjs makes a folder that passes. */
async function plain(dir) {
  const s = http((q, r) => {
    const p = join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname.replace(/^\/some\/where\//, '/')).replace(/\/$/, '/index.html'));
    if (!p.startsWith(dir) || !existsSync(p) || statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
    if (!TYPES[extname(p)]) { r.writeHead(415); r.end('Unsupported Media Type'); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(p)], 'content-length': statSync(p).size, 'content-security-policy': RULES });
    createReadStream(p).pipe(r);
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/some/where/`, close: () => s.close() };
}

/** Runs `job(newPage, url)`. With `built` the finished folder is served, otherwise the sources through Vite. */
export async function browse(job, { built = '' } = {}) {
  const place = await lock();
  const { chromium } = createRequire(join(ROOT, 'x.js'))('playwright');
  let srv, b;
  try {
    if (built) srv = await plain(built);
    else {
      const { createServer } = await import('vite');
      const v = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), logLevel: 'error', cacheDir: join(tmpdir(), ['vite-miami', 'vite-miami-2'][place]), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, appType: 'mpa' });
      await v.listen();
      srv = { url: `http://127.0.0.1:${v.httpServer.address().port}/`, close: () => v.close() };
    }
    const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
    const exe = ['/opt/pw-browsers/chromium_headless_shell', '/opt/pw-browsers/chromium'].find(existsSync);
    b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args }).catch(() => chromium.launch({ executablePath: exe, args }));
    const page = async (w, h, dpr = 1, more = {}) => {
      const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, ...more }), p = await c.newPage();
      p.faults = [];
      p.on('console', m => { const t = m.text(); if (['error', 'warning'].includes(m.type()) && !/GL Driver Message|GPU stall|Automatic fallback|KHR_parallel_shader_compile/.test(t)) { p.faults.push(t); console.log(`[${m.type()}] ${t.slice(0, 700)}`); } });
      p.on('pageerror', e => { p.faults.push(String(e)); console.log('PAGE ERROR', String(e.stack ?? e).slice(0, 900)); });
      p.on('response', r => { if (r.status() >= 400) { p.faults.push(`${r.status()} ${r.url()}`); console.log(r.status(), r.url()); } });
      return p;
    };
    return await job(page, srv.url);
  } finally { await b?.close(); await srv?.close(); }
}
