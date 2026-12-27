// Takes a picture of the test page:
//   node miami/tools/shot.mjs out.png "hour=gold&at=-700,-500,180&secs=3" [--size 440x956] [--dpr 1] [--page lab/index.html] [--eval "js to run in the page"]
// Several pictures from one browser: give several out/query pairs. Two of these run at a time on this machine; the rest wait for a place.
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { browse } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  if (i < 0) return d;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const [w, h] = opt('size', '440x956').split('x').map(Number), dpr = Number(opt('dpr', '1')), page = opt('page', 'lab/index.html'), run = opt('eval', ''), wait = Number(opt('wait', '150')) * 1000;
const jobs = [];
for (let i = 0; i < args.length; i += 2) jobs.push([resolve(args[i]), args[i + 1] ?? '']);

let bad = 0;
await browse(async (open, url) => {
  const p = await open(w, h, dpr);
  if (process.env.LOG) p.on('console', m => console.log(`[${m.type()}] ${m.text().slice(0, 900)}`));
  for (const [out, q] of jobs) {
    const t = Date.now();
    await p.goto(url + page + (q ? '?' + q : ''));
    try { await p.waitForFunction(() => window.done || window.fail, null, { timeout: wait }); }
    catch { console.log('TIMED OUT', out); bad++; }
    const r = await p.evaluate(() => window.fail ? { fail: window.fail } : window.done);
    if (r?.fail) bad++;
    if (run) console.log('eval', JSON.stringify(await p.evaluate(run)));
    mkdirSync(dirname(out), { recursive: true });
    await p.screenshot({ path: out });
    console.log(out, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
}).catch(e => { console.log('FAILED', e.message.split('\n').slice(0, 6).join('\n')); bad++; });
process.exit(bad ? 1 : 0);
