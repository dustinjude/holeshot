// Renders scenes of lab/hear.ts to sound files, through the mixer of the game itself:
//   node miami/tools/hear.mjs ride.wav                                  the scripted ride alone, as before
//   node miami/tools/hear.mjs --to folder play cruise one:howl play-voice   scenes by name; "play-voice" is "play" without the voice (also -music, -around, -ride)
//   --near folder    recordings treated as a voice from close by, for the scenes that need them (tools/voice/cut.py --how near)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { browse } from './browser.mjs';

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A.splice(i, 2)[1]; };
const to = opt('to', ''), near = opt('near', ''), jobs = to ? A.map(s => [join(resolve(to), s.replace(':', '-') + '.wav'), s]) : [[resolve(A[0] ?? 'ride.wav'), 'ride']];
if (to) mkdirSync(resolve(to), { recursive: true });
/** 32-bit numbers, so that nothing is rounded or cut off on the way to being measured. */
function save(file, pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(48000, 24); h.writeUInt32LE(384000, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(file, Buffer.concat([h, pcm]));
}
let bad = 0;
await browse(async (page, url) => {
  for (const [file, job] of jobs) {
    const p = await page(400, 300), [scene, ...drop] = job.split('-');
    if (near) await p.route('**/near-voices/*.mp3', r => {
      const f = join(resolve(near), r.request().url().split('/').pop());
      return existsSync(f) ? r.fulfill({ contentType: 'audio/mpeg', body: readFileSync(f) }) : r.abort();
    });
    const t0 = Date.now();
    await p.goto(`${url}lab/hear.html?scene=${encodeURIComponent(scene)}&drop=${drop.join(',')}&near=${encodeURIComponent('../near-voices')}`);
    await p.waitForFunction(() => window.done || window.fail, null, { timeout: 110e3 });
    const r = await p.evaluate(() => window.fail ? { fail: window.fail } : { ...window.done, pcm: window.pcm });
    if (r.fail) { console.log(job, 'FAILED', r.fail); bad++; } else {
      save(file, Buffer.from(r.pcm, 'base64'));
      console.log(file, `rendered in ${((Date.now() - t0) / 1000).toFixed(1)} s, mixer built in ${r.built} ms`, JSON.stringify(r.hits), r.said.join(' | '));
      if (!to) console.log(r.marks.join('\n'));
    }
    await p.close();
  }
});
process.exit(bad ? 1 : 0);
