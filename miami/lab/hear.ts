// Plays scenes to sound without a speaker, through the mixer of the game itself, so that levels, clicks, pitch and who drowns whom can be measured.
// tools/hear.mjs turns each into a WAV.
//   hear.html?scene=play            one of SCENES below
//   &drop=voice,music,around,ride   the same scene without one of them: what is left when it is taken away from the whole is that one, as it is heard in the mix
import { World } from '../src/core/world.ts';
import { Sea, TICK } from '../src/core/sea.ts';
import { Ski } from '../src/core/craft.ts';
import { type Boat, type Controls, type Hit } from '../src/core/types.ts';
import { readFrom, type App } from '../src/game/app.ts';
import { type Heard, type Noise } from '../src/game/bay.ts';
import { HOURS } from '../src/gfx/hours.ts';
import { Around } from '../src/audio/around.ts';
import { Sound, type Part } from '../src/audio/sound.ts';
import { Station } from '../src/audio/station.ts';

const Q = new URLSearchParams(location.search), DROP = new Set((Q.get('drop') ?? '').split(','));
const RATE = 48000, [NAME, WITH = ''] = (Q.get('scene') ?? 'ride').split(':');
const page = window as unknown as Record<string, unknown>;
type Spot = { x: number; z: number };

/** Everything a scene may touch. Places are given from the ear: metres ahead and to the right. */
class Lab {
  me!: Ski; other!: Ski; boats: Boat[] = [];
  sound = new Sound(); around: Around | null = null; station: Station | null = null;
  t = 0; quiet = 0; still = false;
  said: string[] = []; clips = new Map<string, AudioBuffer>();
  /** What is to happen at a certain second. */
  later: [number, () => void][] = [];
  cam = new Float32Array(16);
  at(ahead: number, right: number): Spot {
    const e = this.cam;
    return { x: e[12] - e[8] * ahead + e[0] * right, z: e[14] - e[10] * ahead + e[2] * right };
  }
  play(n: Heard, at?: () => Spot, loud?: number): Noise { return this.around!.play(n, at, loud); }
  /** Somebody says one of Linwood's lines: over the radio, or from close by. */
  say(key: string, from?: () => Spot | null) {
    const b = this.clips.get((from ? 'near/' : 'radio/') + key);
    if (!b) throw new Error('no recording of ' + key);
    this.said.push(`${this.t.toFixed(2)} ${from ? 'near' : 'radio'} ${key} ${b.duration.toFixed(2)}`);
    // Left out, the ride is still turned down for it: what remains is what it has to be understood over.
    const mute = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: b.sampleRate });
    this.sound.speak(DROP.has('voice') ? mute : b, from ?? null);
  }
}

/** `parts` false: only the ride, without the sounds out there and the song. `from`: where he starts, x, z, yaw and speed. */
interface Scene {
  secs: number; parts?: boolean; from?: [number, number, number, number];
  step(l: Lab, first: (at: number) => boolean): Partial<Controls> | void;
}
const weave = (t: number, k = 1) => ({ steer: Math.sin(t * 1.7) * .7 * k, throttle: 1 });
/** Places on a line that was drawn from the ear when this was called: metres ahead, metres to the right. */
const line = (l: Lab) => {
  const o = l.at(0, 0), a = l.at(1, 0), b = l.at(0, 1);
  return (ahead: number, right: number) => ({ x: o.x + (a.x - o.x) * ahead + (b.x - o.x) * right, z: o.z + (a.z - o.z) * ahead + (b.z - o.z) * right });
};
/** A straight run past the ear: `side` metres to the right of it, `v` metres a second. */
const past = (l: Lab, from: number, side: number, v: number) => { const on = line(l), t0 = l.t; return () => on(from + v * (l.t - t0), side); };
/** Round and round a place, seventeen metres from it: a boat with nobody in it. */
const round = (l: Lab, c: Spot) => () => ({ x: c.x + 17 * Math.cos(l.t * .85), z: c.z + 17 * Math.sin(l.t * .85) });
const EVER: Heard[] = ['howl', 'engine', 'tender', 'diesel', 'party'];

const SCENES: Record<string, Scene> = {
  // The ride alone, the same every time, to be compared with how it was: idle, flat out, throttle shut, hard turns, a jump, a knock on a dock, slow.
  ride: { secs: 34, parts: false, step({ t, me, sound }, first) {
    if (first(22)) { me.vy += 6.5; me.y += .8; }
    if (first(26)) me.hits.push({ kind: 'dock', force: .7, x: me.x, y: 0, z: me.z, nx: 1, nz: 0 } as Hit);
    if (first(30)) { sound.note(880); sound.note(1320, .3, 1, .12); }
    return { steer: t > 15 && t < 22 ? Math.sin(t * 2.2) : 0, throttle: (t > 3 && t < 12) || (t > 15 && t < 27) ? 1 : 0 };
  } },
  // One sound out there, on its own: close by, further off, far away; then going past.
  one: { secs: 24, step(l, first) {
    const n = WITH as Heard, ever = EVER.includes(n);
    l.still = true;
    [10, 60, 220].forEach((d, i) => {
      if (!first(.3 + i * (ever ? 4.5 : 7.5))) return;
      const p = l.at(d * .8, d * .6), s = l.play(n, () => p);
      if (ever) l.later.push([l.t + 4, () => s.stop()]);
    });
    if (ever && first(14.2)) { const s = l.play(n, past(l, -140, 14, 28)); l.later.push([l.t + 9.4, () => s.stop()]); }
  } },
  // A boat without anybody in it going round and round, forty metres off.
  circle: { secs: 14, step(l, first) { l.still = true; if (first(.2)) l.play('engine', round(l, l.at(34, 6))); } },
  // Thursday: he rides up to that boat from three hundred metres, lies beside its circle, and somebody switches it off.
  find: { secs: 25, step(l, first) {
    if (first(.2)) { const n = l.play('engine', round(l, l.at(320, 22))); l.later.push([21, () => n.stop()]); }
    return { throttle: l.t < 9 ? 1 : 0 };
  } },
  // Friday: thirty-one people, and what they do then. He lies forty metres away, then comes closer.
  party: { secs: 52, step(l, first) {
    l.still = WITH === 'alone';
    if (!first(.5)) return;
    const on = line(l), at = () => on(42 - 26 * Math.min(1, Math.max(0, (l.t - 24) / 14)), 9);
    l.play('surprise', at, 1.2); l.play('party', at);
  } },
  // The first thing in the game: a ship's horn from the quay, while he lies at his dock.
  dawn: { secs: 12, from: [-80, -106, 0, 0], step(l, first) { if (first(1)) l.play('horn', () => ({ x: -288, z: -14 }), .7); } },
  // The radio on his ski: drifting, flat out, somebody speaks twice, a chase, and after it.
  radio: { secs: 62, step(l, first) {
    const { t } = l;
    if (first(.5)) l.station!.play(WITH || 'water-on-the-left');
    if (first(16)) l.say('close');
    if (first(24)) l.say('two');
    l.sound.law = t > 34 && t < 46 ? [l.at(-40, 12)] : [];
    return { steer: t > 10 ? Math.sin(t * .9) * .4 : 0, throttle: t > 9 && t < 56 ? 1 : 0 };
  } },
  // Only a song and the ride: drifting, then flat out.
  song: { secs: 26, step(l, first) {
    if (first(.3)) l.station!.play(WITH || 'water-on-the-left');
    return l.t > 9 ? weave(l.t, .5) : { throttle: 0 };
  } },
  // Somebody beside him: at idle on the left and on the right, then on the back seat at full speed; last the same line over the radio.
  near: { secs: 34, step(l, first) {
    if (first(1)) l.say('breathe', () => l.at(6.2, -4));
    if (first(6)) l.say('county', () => l.at(9, 6));
    if (first(14)) l.say('close', () => null);
    if (first(18.5)) l.say('wait', () => ({ x: l.me.x, z: l.me.z }));
    if (first(25)) l.say('close');
    return l.t > 9 ? weave(l.t, .5) : { throttle: 0 };
  } },
  // Ten seconds as they really are: flat out in a chop, a rider beside him, Linwood behind with his siren and his pump, a ship that wants him out of the way,
  // a jump, and somebody speaks.
  play: { secs: 14, step(l, first) {
    const { t, me } = l;
    if (first(.1)) l.play('howl', () => l.at(-26, 9), .8);
    if (first(3)) l.play(WITH === 'horn' ? 'horn' : 'horn5', () => l.at(150, -90));
    if (first(6.2)) { me.vy += 5.5; me.y += .6; }
    if (first(9.7)) l.say('close');
    l.sound.law = [l.at(-26, 9)];
    return weave(t);
  } },
  // A ship that wants him out of the way, and somebody who says so at the same time.
  both: { secs: 11, step(l, first) {
    if (first(2)) l.play('horn5', () => l.at(130, -60));
    if (first(2.6)) l.say('close');
    if (first(6.4)) l.say('saw', () => null);
    return weave(l.t);
  } },
  // The yell, from a boat he rides beside at speed.
  yell: { secs: 10, step(l, first) {
    if (first(3)) { const at = () => l.at(38, 16); l.play('surprise', at, 1.2); l.play('party', at); }
    return weave(l.t, .4);
  } },
  // A ride without a chase, with a song on.
  cruise: { secs: 26, step(l, first) {
    const { t, me } = l;
    if (first(.1)) l.station!.play('water-on-the-left');
    if (first(9)) l.play('horn', () => l.at(180, 90));
    if (first(16.2)) { me.vy += 5.5; me.y += .6; }
    if (first(18)) l.say('close');
    if (first(22.5)) l.say('saw', () => null);
    return t > 3 ? weave(t, .7) : { throttle: 0 };
  } },
};

/** The sounds out there and the song. What is left out still turns the others down: it plays into nothing. */
function parts(l: Lab, ctx: BaseAudioContext) {
  const nowhere = ctx.createGain(), s = l.sound, { add } = s;
  nowhere.gain.value = 0; nowhere.connect(ctx.destination);
  const hang = (name: string, make: () => void) => {
    s.add = p => {
      const build = p.build.bind(p);
      p.build = d => build(DROP.has(name) ? { ...d, out: nowhere, clean: nowhere, room: nowhere } : d);
      add.call(s, p);
    };
    make();
  };
  hang('around', () => { l.around = new Around(s, '../'); });
  hang('music', () => { l.station = new Station(s, '../'); });
  s.add = add;
}

/** The recordings as they are, and treated as a voice from close by (made for this by tools/voice/cut.py --how near). */
async function voices(l: Lab, ctx: BaseAudioContext) {
  for (const k of ['close', 'saw', 'wait', 'two', 'county', 'breathe']) for (const how of ['radio', 'near']) {
    const r = await fetch(how === 'radio' ? `../voice/${k}.mp3` : `${Q.get('near') ?? '../lab/near'}/${k}.mp3`).catch(() => null);
    if (r?.ok) l.clips.set(`${how}/${k}`, await ctx.decodeAudioData(await r.arrayBuffer()));
  }
}

/** Takes his engine and the water off the mixer, so that only what is out there is left. */
function silence(s: Sound) {
  const inside = s as unknown as Record<string, { gain?: GainNode }>;
  for (const k of ['box', 'rush', 'jet', 'wind', 'rub', 'chirp']) {
    const n = inside[k];
    (n.gain instanceof GainNode ? n.gain : n as unknown as AudioNode).disconnect();
  }
}

/** Waits for files and unpacking, which take no time in the scene. */
async function settle(l: Lab) {
  const a = l.around as unknown as { files: Map<string, unknown> } | null;
  const q = l.station as unknown as { now: { busy: boolean; tape: { whole: boolean } } | null; songs: unknown } | null;
  const ready = () => {
    if (a && ![...a.files.values()].every(Boolean) || q && !q.songs) return false;
    return !q?.now || q.now.tape.whole && !q.now.busy;
  };
  for (let k = 0; k < 2000 && !ready(); k++) await new Promise(r => setTimeout(r, 4));
}

async function main() {
  const scene = SCENES[NAME], l = new Lab(), s = l.sound, secs = Number(Q.get('secs') ?? scene.secs), [x, z, yaw, v] = scene.from ?? [-900, 700, 3.3, 0];
  const [world, wasm] = await Promise.all([World.load(readFrom('../')), fetch('../sea.wasm').then(r => r.arrayBuffer())]);
  const sea = await Sea.load(wasm, world), me = l.me = new Ski(sea, world), other = l.other = new Ski(sea, world);
  me.place(x, z, yaw, v); other.place(x - 30, z - 10, yaw, 24);
  if (NAME === 'ride') l.boats.push({ id: 1, kind: 'cruiser', x: -1000, y: 0, z: 640, yaw: 0, pitch: 0, roll: 0, speed: 9, len: 12, beam: 4, track: null } as unknown as Boat);

  // As much of the game as the mixer looks at.
  const shocks: (Hit & { ski: number })[] = [], alone = scene.parts !== false && NAME !== 'play';
  const skis = [{ craft: me, look: 0, me: true }, ...(alone ? [] : [{ craft: other, look: 1, me: false }])];
  const app = { me, world, stage: { cam: { matrixWorld: { elements: l.cam } } }, view: { shocks, skis, boats: l.boats, hour: HOURS.night } } as unknown as App;

  const ctx = new OfflineAudioContext(2, RATE * secs, RATE);
  if (scene.parts !== false) parts(l, ctx);
  const t0 = performance.now();
  s.build(ctx);
  const built = Math.round(performance.now() - t0), marks: string[] = [], hits: Record<string, number> = {};
  if (scene.parts !== false) await voices(l, ctx);

  let was = -1, off = false;
  const hush = () => { if (!off) silence(s); off = true; };
  if (DROP.has('ride')) hush();
  const step = (i: number) => {
    const t = l.t = i / 60, first = (at: number) => was < at && t >= at;
    me.hits.length = other.hits.length = 0;
    sea.step(me.x, me.z, [me.press(), other.press()]);
    const c = { steer: 0, throttle: 0, brake: 0, weight: 0, ...(scene.step(l, first) ?? {}) };
    if (l.still) hush();
    // A knock that the scene asked for comes after the ones of this step.
    const forced = me.hits.splice(0);
    me.tick(TICK, c); other.tick(TICK, { ...c, throttle: .8 });
    me.hits.push(...forced);
    for (const [at, what] of l.later) if (first(at)) what();
    was = t;
    for (const b of l.boats) b.x += b.speed / 60;
    const C = Math.cos(me.yaw), S = Math.sin(me.yaw);
    l.cam.set([-S, 0, C, 0, 0, 1, 0, 0, -C, 0, -S, 0, me.x - 5 * C, 2, me.z - 5 * S, 1]);
    shocks.length = 0;
    if (!off) for (const k of skis) for (const h of k.craft.hits) {
      shocks.push({ ...h, ski: k.look });
      if (k.me) hits[h.kind] = (hits[h.kind] ?? 0) + 1;
    }
    s.update(app, 1 / 60, l.quiet);
    if (i % 60 === 0) marks.push(`${t}s ${(me.speed * 2.237).toFixed(0)}mph rpm ${me.rpm.toFixed(2)}`);
  };
  const fail = (e: unknown) => { page.fail ??= String((e as Error)?.stack ?? e); };
  // Sixty times a second the rendering is held for one step of the game.
  for (let i = 0; i < secs * 60 - 2; i++) {
    const at = Math.floor(i * 800 / 128) * 128 / RATE;
    void ctx.suspend(at).then(async () => { step(i); if (l.around) await settle(l); void ctx.resume(); }).catch(fail);
  }
  const out = await ctx.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1), pcm = new Float32Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { pcm[2 * i] = L[i]; pcm[2 * i + 1] = R[i]; }
  const b = new Uint8Array(pcm.buffer);
  let str = '';
  for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode(...b.subarray(i, i + 32768));
  page.done = { built, marks, hits, said: l.said };
  page.pcm = btoa(str);
}
main().catch(e => { page.fail = String(e?.stack ?? e); });
