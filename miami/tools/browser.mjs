// One headless browser on one copy of the test server, for every tool that needs to look at a page. Only one runs at a time on this machine: the rest wait for the lock.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join } from 'node:path';
import { closeSync, createReadStream, existsSync, openSync, readFileSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { createServer as http } from 'node:http';
import { tmpdir } from 'node:os';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LOCK = join(tmpdir(), 'miami-shot.lock');
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };

async function lock() {
  const since = Date.now();
  for (;;) {
    try { const f = openSync(LOCK, 'wx'); writeSync(f, String(process.pid)); closeSync(f); break; }
    catch {
      try {
        const p = Number(readFileSync(LOCK, 'utf8'));
        if ((p && !alive(p)) || (!p && Date.now() - statSync(LOCK).mtimeMs > 5000)) { unlinkSync(LOCK); continue; }
      } catch { /* gone already */ }
      if (Date.now() - since > 15 * 60e3) throw new Error('waited 15 minutes for the lock');
      await new Promise(r => setTimeout(r, 300));
    }
  }
  const free = () => { try { if (readFileSync(LOCK, 'utf8') === String(process.pid)) unlinkSync(LOCK); } catch { /* fine */ } };
  process.on('exit', free);
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
/** Serves the built folder as a plain host would, from a sub-folder, so that nothing can depend on the address. */
async function plain(dir) {
  const s = http((q, r) => {
    const p = join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname.replace(/^\/some\/where\//, '/')).replace(/\/$/, '/index.html'));
    if (!p.startsWith(dir) || !existsSync(p) || statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'content-length': statSync(p).size });
    createReadStream(p).pipe(r);
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/some/where/`, close: () => s.close() };
}

/** Runs `job(newPage, url)`. With `built` the finished folder is served, otherwise the sources through Vite. */
export async function browse(job, { built = '' } = {}) {
  await lock();
  const { chromium } = createRequire(join(ROOT, 'x.js'))('playwright');
  let srv, b;
  try {
    if (built) srv = await plain(built);
    else {
      const { createServer } = await import('vite');
      const v = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), logLevel: 'error', cacheDir: join(tmpdir(), 'vite-miami'), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, appType: 'mpa' });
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
