// Renders a scripted ride to sound without a speaker, so that levels, clicks and pitch can be checked: tools/hear.mjs turns it into a WAV and a picture.
import { World } from '../src/core/world.ts';
import { Sea, TICK } from '../src/core/sea.ts';
import { Ski } from '../src/core/craft.ts';
import { type Boat, type Hit } from '../src/core/types.ts';
import { readFrom, type App } from '../src/game/app.ts';
import { HOURS } from '../src/gfx/hours.ts';
import { Sound } from '../src/audio/sound.ts';

const SECS = 34;
(async () => {
  const [world, wasm] = await Promise.all([World.load(readFrom('../')), fetch('../sea.wasm').then(r => r.arrayBuffer())]);
  const sea = await Sea.load(wasm, world), me = new Ski(sea, world), other = new Ski(sea, world);
  me.place(-900, 700, 3.3); other.place(-930, 690, 3.3, 24);
  const shocks: (Hit & { ski: number })[] = [], cam = new Float32Array(16);
  const boat = { id: 1, kind: 'cruiser', x: -1000, y: 0, z: 640, yaw: 0, pitch: 0, roll: 0, speed: 9, len: 12, beam: 4, track: null } as Boat;
  const fake = { me, world, stage: { cam: { matrixWorld: { elements: cam } } }, view: { shocks, skis: [{ craft: me, look: 0, me: true }, { craft: other, look: 1, me: false }], boats: [boat], hour: HOURS.night } } as unknown as App;
  const ctx = new OfflineAudioContext(2, 48000 * SECS, 48000), s = new Sound();
  const t0 = performance.now(); s.build(ctx); const built = performance.now() - t0; const marks: string[] = [], hits: Record<string, number> = {};
  // 0-3 idle; 3-12 flat out; 12-15 throttle shut; 15-22 flat out with hard turns; 22 a jump is forced; 26 a knock on a dock; 28 on, slow
  const step = (i: number) => {
    const t = i / 60, c = { steer: t > 15 && t < 22 ? Math.sin(t * 2.2) : 0, throttle: (t > 3 && t < 12) || (t > 15 && t < 27) ? 1 : 0, brake: 0, weight: 0 };
    sea.step(me.x, me.z, [me.press(), other.press()]); me.hits.length = other.hits.length = 0; me.tick(TICK, c); other.tick(TICK, { ...c, throttle: .8 });
    if (i === 22 * 60) { me.vy += 6.5; me.y += .8; }
    if (i === 26 * 60) me.hits.push({ kind: 'dock', force: .7, x: me.x, y: 0, z: me.z, nx: 1, nz: 0 });
    boat.x += 9 / 60; const C = Math.cos(me.yaw), S = Math.sin(me.yaw); cam.set([-S, 0, C, 0, 0, 1, 0, 0, -C, 0, -S, 0, me.x - 5 * C, 2, me.z - 5 * S, 1]);
    shocks.length = 0; for (const h of me.hits) { shocks.push({ ...h, ski: 0 }); hits[h.kind] = (hits[h.kind] ?? 0) + 1; } for (const h of other.hits) shocks.push({ ...h, ski: 1 });
    s.update(fake, 1 / 60); if (i % 60 === 0) marks.push(`${t}s ${(me.speed * 2.237).toFixed(0)}mph rpm ${me.rpm.toFixed(2)}`);
  };
  for (let i = 0; i < SECS * 60 - 2; i++) void ctx.suspend(Math.floor(i * 800 / 128) * 128 / 48000).then(() => { step(i); if (i === 30 * 60) { s.note(880); s.note(1320, .3, 1, .12); } void ctx.resume(); });
  const out = await ctx.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1), pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  const b = new Uint8Array(pcm.buffer); let str = ''; for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode(...b.subarray(i, i + 32768));
  (window as unknown as Record<string, unknown>).done = { built: Math.round(built), marks, hits }; (window as unknown as Record<string, unknown>).pcm = btoa(str);
})().catch(e => { (window as unknown as Record<string, unknown>).fail = String(e?.stack ?? e); });
