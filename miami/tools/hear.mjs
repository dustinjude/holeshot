// Renders the scripted ride of lab/hear.ts to a WAV file:  node miami/tools/hear.mjs out.wav
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(process.argv[2] ?? 'ride.wav');
const { createServer } = await import('vite');
const { chromium } = createRequire(join(ROOT, 'x.js'))('playwright');
const srv = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), logLevel: 'error', cacheDir: join(tmpdir(), 'vite-miami-hear'), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, appType: 'mpa' });
await srv.listen();
const exe = ['/opt/pw-browsers/chromium_headless_shell', '/opt/pw-browsers/chromium'].find(existsSync);
const b = await chromium.launch().catch(() => chromium.launch({ executablePath: exe }));
try {
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGE ERROR', String(e.stack ?? e).slice(0, 900)));
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 500)); });
  await p.goto(`http://127.0.0.1:${srv.httpServer.address().port}/lab/hear.html`);
  await p.waitForFunction(() => window.done || window.fail, null, { timeout: 100e3 });
  const r = await p.evaluate(() => window.fail ? { fail: window.fail } : { ...window.done, pcm: window.pcm });
  if (r.fail) throw new Error(r.fail);
  const pcm = Buffer.from(r.pcm, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(out, Buffer.concat([h, pcm]));
  console.log(out, `mixer built in ${r.built} ms`, JSON.stringify(r.hits)); console.log(r.marks.join('\n'));
} finally { await b.close(); await srv.close(); }
process.exit(0);
