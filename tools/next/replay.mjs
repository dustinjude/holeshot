// Deterministic report replayer for HOLESHOT Next (/n/).
// Usage:
//   node tools/next/replay.mjs R-7KQ2                  # Fetch live clip from holeshotgame.netlify.app & replay
//   node tools/next/replay.mjs --file clip.json        # Replay a local JSON clip
//   node tools/next/replay.mjs --self-test             # Record a scripted race, reload, replay, assert 0.000 diff!
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { createReadStream, readFileSync, existsSync } from 'node:fs';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = join(ROOT, 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.webmanifest': 'application/manifest+json',
};

function startStatic(port = 4199) {
  const srv = createServer((req, res) => {
    const u = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    let p = decodeURIComponent(u.pathname);
    if (p === '/n' || p === '/n/') p = '/n/index.html';
    else if (p === '/') p = '/index.html';
    const f = normalize(join(DIST, p));
    if (!f.startsWith(DIST) || !existsSync(f)) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(f).on('error', () => res.end()).pipe(res);
  });
  return new Promise(ok => srv.listen(port, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${port}` })));
}

async function main() {
  const argv = process.argv.slice(2);
  const selfTest = argv.includes('--self-test');
  const fileIdx = argv.indexOf('--file');
  const outIdx = argv.indexOf('--out');
  const outPng = outIdx >= 0 ? argv[outIdx + 1] : null;
  const code = argv.find(a => /^(R|HS)-[A-Z0-9]{4,8}$/i.test(a));

  if (!selfTest && fileIdx < 0 && !code) {
    console.error('Usage: node tools/next/replay.mjs <R-XXXX | --file clip.json | --self-test> [--out shot.png]');
    process.exit(2);
  }

  const { srv, url } = await startStatic(4199);
  const browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  try {
    const ctx = await browser.newContext({
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    });
    await ctx.route(u => u.hostname.includes('fonts.'), r => r.abort());
    const page = await ctx.newPage();
    await page.goto(`${url}/n/?mode=race`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__nextRace, { timeout: 15000 });

    if (selfTest) {
      // 1. Run a deterministic scripted race with start reaction, steering, braking & buoy carving
      const orig = await page.evaluate(() => {
        const api = window.__nextRace;
        api.start({ siteId: 'havasu', rev: false, diff: '2', aids: true, seed: 424242 });
        // Countdown (band drops between 2.6s and 3.8s = 312..456 ticks)
        api.stepWithInput(465, 0, 0, false);
        // Tap right after band drops!
        api.stepWithInput(120, 0, 0, true);
        api.stepWithInput(150, -0.75, 0, false);
        api.stepWithInput(110, 0.85, 0, false);
        api.stepWithInput(45, 0, 1, false);
        api.stepWithInput(240, 0.4, 0, false);
        const st = api.state();
        const clip = api.getClip('Self-test deterministic 120Hz replay');
        return { st, clip };
      });
      await page.close();

      // 2. Reload a brand-new page and replay purely from clip.raceCfg + clip.inputs30s
      const page2 = await ctx.newPage();
      await page2.goto(`${url}/n/?mode=race`, { waitUntil: 'domcontentloaded' });
      await page2.waitForFunction(() => !!window.__nextRace, { timeout: 15000 });
      const rep = await page2.evaluate(({ raceCfg, inputs30s }) => {
        return window.__nextRace.replaySync(raceCfg, inputs30s);
      }, { raceCfg: orig.clip.raceCfg, inputs30s: orig.clip.inputs30s });

      const dx = Math.abs(orig.st.x - rep.x);
      const dy = Math.abs(orig.st.y - rep.y);
      const dv = Math.abs(orig.st.v - rep.v);
      const dt = Math.abs(orig.st.t - rep.t);
      console.log('Original :', orig.st);
      console.log('Replayed :', rep);
      console.log(`Transitions: ${orig.clip.inputs30s.length}, delta=(dx=${dx.toFixed(6)}, dy=${dy.toFixed(6)}, dv=${dv.toFixed(6)}, dt=${dt.toFixed(6)})`);
      if (dx > 1e-6 || dy > 1e-6 || dv > 1e-6 || dt > 1e-6 || orig.st.place !== rep.place) {
        throw new Error('REPLAY MISMATCH — deterministic replay diverged!');
      }
      console.log('PASS: Deterministic 120Hz replay is 100% bit-identical!');
      return;
    }

    let clip;
    if (fileIdx >= 0) {
      clip = JSON.parse(readFileSync(argv[fileIdx + 1], 'utf8'));
    } else {
      const apiUrl = `https://holeshotgame-692789068628.us-central1.run.app/api/pin/${code.toUpperCase()}`;
      const r = await fetch(apiUrl);
      if (!r.ok) throw new Error(`Failed to fetch ${apiUrl}: HTTP ${r.status}`);
      clip = await r.json();
    }

    if (!clip.raceCfg || !Array.isArray(clip.inputs30s)) {
      throw new Error('Clip does not contain raceCfg + inputs30s');
    }

    const rep = await page.evaluate(({ raceCfg, inputs30s }) => {
      return window.__nextRace.replaySync(raceCfg, inputs30s);
    }, { raceCfg: clip.raceCfg, inputs30s: clip.inputs30s });

    console.log('Clip note:', clip.note, '| tag:', clip.tag);
    console.log('Recorded :', clip.snap);
    console.log('Replayed :', rep);
    if (outPng) {
      await page.screenshot({ path: outPng });
      console.log('Saved replay frame:', outPng);
    }
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
