// Makes every sound in public/sound/ from nothing and packs it for the phone:  node --experimental-strip-types miami/tools/sound/make.ts [name ...]
// Needs ffmpeg. The sounds are heard in the game through src/audio/around.ts, which reads the lengths of the rings from src/audio/made.json, written here.
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { band } from './band.ts';
import { level, mp3, SR, wav, type Wave } from './kit.ts';
import { blast, diesel, dockLift, horn, howl, outboard, ratchet, splash, tender, toots } from './machines.ts';
import { birthday, chatter, cheerAll, surpriseAll } from './people.ts';

/** `ring`: goes round for ever. Then how many samples a second the packed file has, and how many kilobits: a dull sound needs few of either. */
const ALL: Record<string, { make: () => Wave; ring?: boolean; rate: number; kbit: number }> = {
  horn: { make: horn, rate: 24000, kbit: 40 },
  blast: { make: blast, rate: 24000, kbit: 40 },
  toots: { make: toots, rate: 24000, kbit: 40 },
  howl: { make: howl, ring: true, rate: 32000, kbit: 56 },
  engine: { make: outboard, ring: true, rate: 32000, kbit: 48 },
  tender: { make: tender, ring: true, rate: 24000, kbit: 40 },
  diesel: { make: diesel, ring: true, rate: 24000, kbit: 40 },
  music: { make: band, ring: true, rate: 24000, kbit: 32 },
  talk: { make: () => level(chatter(8), .9), ring: true, rate: 24000, kbit: 32 },
  sing: { make: () => birthday().x, rate: 16000, kbit: 24 },
  surprise: { make: surpriseAll, rate: 32000, kbit: 48 },
  cheer: { make: () => cheerAll(), rate: 32000, kbit: 48 },
  splash: { make: splash, rate: 32000, kbit: 48 },
  ratchet: { make: ratchet, rate: 32000, kbit: 48 },
  lift: { make: dockLift, rate: 24000, kbit: 40 },
};
/** A decoder may add or leave out up to a tenth of a second at the front of a file. So a ring is packed with a little of its beginning again at its end, and is
 *  played from inside. */
const OVER = .24, MOST = 350e3;

const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../public/sound'), INDEX = join(HERE, '../../src/audio/made.json');
const only = process.argv.slice(2), tmp = mkdtempSync(join(tmpdir(), 'sound-'));
const made = (() => { try { return JSON.parse(readFileSync(INDEX, 'utf8')) as Record<string, { secs: number; ring?: boolean }>; } catch { return {}; } })();
for (const [name, s] of Object.entries(ALL)) {
  if (only.length && !only.includes(name)) continue;
  const x = s.make(), secs = x.length / SR;
  let y = x;
  if (s.ring) { y = new Float32Array(x.length + Math.round(OVER * SR)); for (let i = 0; i < y.length; i++) y[i] = x[i % x.length]; }
  wav(join(tmp, name + '.wav'), y);
  const size = mp3(join(tmp, name + '.wav'), join(OUT, name + '.mp3'), s.rate, s.kbit);
  made[name] = s.ring ? { secs, ring: true } : { secs: Math.round(secs * 1000) / 1000 };
  console.log(name.padEnd(9), secs.toFixed(2).padStart(6), 's', (size / 1000).toFixed(1).padStart(6), 'kB');
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(INDEX, '{\n' + Object.keys(ALL).filter(k => made[k]).map(k => `  "${k}": ${JSON.stringify(made[k])}`).join(',\n') + '\n}\n');
const all = Object.keys(ALL).reduce((n, k) => { try { return n + statSync(join(OUT, k + '.mp3')).size; } catch { return n; } }, 0);
console.log('all together', (all / 1000).toFixed(1), 'kB');
if (all > MOST) { console.log('that is more than', MOST / 1000, 'kB'); process.exit(1); }
