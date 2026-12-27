// The boats of the bay, checked: an hour of traffic with a rider about, and not one boat may touch the land, a dock, a bridge post or another boat. Then how much there is
// for the rider: wakes under the hull, boats close by, boats in sight. Run: node --experimental-strip-types --no-warnings miami/test/traffic.ts [minutes]
import { check, done, load } from './node.ts';
import { eye, KINDS, Traffic, type BoxedTrack } from '../src/core/traffic.ts';
import { TICK } from '../src/core/sea.ts';
import { clamp, rng, wrapPi, type Boat } from '../src/core/types.ts';
import { COURSES } from '../src/game/courses.ts';
import { Lap } from '../src/game/lap.ts';
import { Line } from '../src/game/pilot.ts';
const { world, sea } = await load(), minutes = Number(process.argv[2] ?? 60), T = new Traffic(sea, world), r = rng(5); T.fill(); eye.on = true; eye.half = .29;
const moving = T.boats.filter(b => b.track), lying = T.boats.filter(b => !b.track); console.log(`${moving.length} boats under way, ${lying.length} lying still, ${T.marks.length} marks and signs`);
const ring = (b: Boat) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), o: [number, number][] = []; for (const [u, v] of [[.5, 0], [.36, .4], [.36, -.4], [0, .5], [0, -.5], [-.5, .45], [-.5, -.45]]) o.push([b.x + c * u * b.len - s * v * b.beam, b.z + s * u * b.len + c * v * b.beam]); return o; };
const apart = (a: Boat, b: Boat) => { let m = 1e9; for (const [p, q] of [[a, b], [b, a]]) { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (const [x, z] of ring(p)) { const u = (x - q.x) * c + (z - q.z) * s, v = (z - q.z) * c - (x - q.x) * s; m = Math.min(m, Math.hypot(Math.max(0, Math.abs(u) - q.len / 2), Math.max(0, Math.abs(v) - q.beam / 2))); } } return m; };
// The lying boats first: once is enough.
{ let land = 0, over = 0, dock = 0; const big: string[] = []; for (const b of lying) { for (const [x, z] of ring(b)) { if (world.dist(x, z) < .3) land++; world.near(x, z, 2, s => { if (s.kind !== 'dock' && s.kind !== 'post') return; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l = dx * dx + dz * dz, u = l ? clamp(((x - s.x0) * dx + (z - s.z0) * dz) / l, 0, 1) : 0; if (Math.hypot(x - s.x0 - dx * u, z - s.z0 - dz * u) < s.r) dock++; }); } if (b.len > 40) big.push(`${b.kind} ${b.x.toFixed(0)},${b.z.toFixed(0)}`); }
  for (let i = 0; i < lying.length; i++) for (let j = i + 1; j < lying.length; j++) if (Math.hypot(lying[i].x - lying[j].x, lying[i].z - lying[j].z) < (lying[i].len + lying[j].len) / 2 && apart(lying[i], lying[j]) < .1) over++; check('boats lying still are clear of land, docks and each other', !land && !dock && !over, `${land} on land, ${dock} in a dock, ${over} pairs touching; ${big.join('; ')}`); }
// The rider goes from place to place at 45 mph, turning in for a while now and then.
const P = { x: -900, z: 700, yaw: 3.3, v: 20, tx: 0, tz: 0, rest: 0 }, goals: [number, number][] = [[-900, 700], [-900, 300], [-1250, 250], [-1270, -480], [-600, -225], [-250, -90], [300, 200], [800, 450], [1500, 740], [1900, 300], [1700, -700], [1650, 0], [1500, 740], [800, 450], [610, 90], [540, -250], [200, -660], [0, -620], [-300, -640], [-600, -720], [0, -620], [31, -888], [0, -1200], [-700, -1500], [-1100, -1200], [-1250, -900], [-1260, 100]];
let gi = 1; const ride = () => { const [gx, gz] = goals[gi]; if (Math.hypot(gx - P.x, gz - P.z) < 45) gi = (gi + 1) % goals.length; const want = Math.atan2(gz - P.z, gx - P.x); P.yaw += clamp(wrapPi(want - P.yaw), -.9 * TICK, .9 * TICK); P.v += ((P.rest > 0 ? 0 : 20) - P.v) * TICK * .5; P.x += Math.cos(P.yaw) * P.v * TICK; P.z += Math.sin(P.yaw) * P.v * TICK; };
let land = 0, post = 0, crash = 0, stops = 0, tracks = 0, n = 0, popped = 0, wakes = 0, meet = 0, sight = 0, samples = 0, inWake = false, cost = 0, looks = 0; const near = new Set<number>(), when: number[] = [], where = new Set<number>(), worst: string[] = [], lastWake: number[] = [];
const say = (s: string) => { if (worst.length < 14) worst.push(s); }; let lastCrash = -99;
for (let k = 0; k < minutes * 3600; k++) {
  sea.t += TICK; if (P.rest > 0) P.rest -= TICK; else if (r() < 1 / 60 / 150) P.rest = 12; ride(); eye.x = P.x; eye.z = P.z; eye.yaw = P.yaw; const t0 = performance.now(); T.tick(TICK, P.x, P.z); cost += performance.now() - t0; const t = k * TICK; tracks = Math.max(tracks, sea.wakes.tracks.length);
  for (const b of moving) if (!where.has(b.id)) { where.add(b.id); const d = Math.hypot(b.x - P.x, b.z - P.z), a = Math.abs(wrapPi(Math.atan2(b.z - P.z, b.x - P.x) - P.yaw)); if (k > 60 && d < 1500 && a < .29) { let hid = 0; for (let q = 20; q < d; q += 10) if (world.dist(P.x + (b.x - P.x) * q / d, P.z + (b.z - P.z) * q / d) < -4) hid++; if (hid < 2) { popped++; say(`a boat appeared in plain sight ${d.toFixed(0)} m off at ${t.toFixed(0)} s`); } } }
  if (k % 10 === 0) for (const b of moving) { if (Math.abs(b.x - P.x) > 200 || Math.abs(b.z - P.z) > 200) continue; const d = Math.hypot(b.x - P.x, b.z - P.z); if (d < 100 && b.speed > 2) { if (!near.has(b.id)) { near.add(b.id); meet++; } } else near.delete(b.id); }
  if (k % 6 === 0 && !P.rest || k % 6 === 0 && P.v > 10) { looks++; const o = { y: 0, sx: 0, sz: 0, vy: 0 }; sea.wakes.at(P.x, P.z, sea.t, o); const on = Math.abs(o.y) > .11; if (on && !inWake) { wakes++; when.push(t); lastWake.push(t); } inWake = on; }
  if (k % 60 === 0) { let s = 0; for (const b of T.boats) { const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz); if (d < 700 && (b.track || b.len > 0) && Math.abs(wrapPi(Math.atan2(dz, dx) - P.yaw)) < .32 && b.track) s++; } sight += s; samples++; }
  if (k % 30) continue; n++;
  for (const b of moving) {
    const draft = KINDS[b.kind].draft; for (const [x, z] of ring(b)) { if (world.dist(x, z) < .4 || world.depth(x, z) < draft * .72) { land++; say(`${b.kind} aground at ${x.toFixed(0)},${z.toFixed(0)}: ${world.depth(x, z).toFixed(1)} m, ${t.toFixed(0)} s`); } world.near(x, z, 2, s => { if (s.kind !== 'dock' && s.kind !== 'post') return; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l = dx * dx + dz * dz, u = l ? clamp(((x - s.x0) * dx + (z - s.z0) * dz) / l, 0, 1) : 0; if (Math.hypot(x - s.x0 - dx * u, z - s.z0 - dz * u) < s.r) { post++; say(`${b.kind} on a ${s.kind} at ${x.toFixed(0)},${z.toFixed(0)}`); } }); }
    if (b.speed < .3) stops++; }
  for (let i = 0; i < moving.length; i++) { const a = moving[i]; for (let j = i + 1; j < moving.length; j++) { const b = moving[j]; if (Math.abs(a.x - b.x) > 60 || Math.abs(a.z - b.z) > 60) continue; if (apart(a, b) < .05) { crash++; if (t - lastCrash > 5) say(`${a.kind} and ${b.kind} touch at ${a.x.toFixed(0)},${a.z.toFixed(0)}, ${t.toFixed(0)} s, ${a.speed.toFixed(1)} and ${b.speed.toFixed(1)} m/s, ${(wrapPi(a.yaw - b.yaw) * 57.3).toFixed(0)} deg, ages ${a.id} ${b.id}`); lastCrash = t; } } if (k % 120 === 0) for (const b of lying) { if (Math.abs(a.x - b.x) > (a.len + b.len) / 2 || Math.abs(a.z - b.z) > (a.len + b.len) / 2) continue; if (apart(a, b) < .05) { crash++; say(`${a.kind} under way touches ${b.kind} lying at ${b.x.toFixed(0)},${b.z.toFixed(0)}`); } } }
}
for (const s of worst) console.log('      ' + s);
check('no boat runs aground', !land, land); check('no boat hits a dock or a post', !post, post); check('no two boats touch', !crash, crash); check('nothing appears in plain sight', !popped, popped);
check(`boats keep moving: ${(100 * stops / (n * moving.length)).toFixed(1)}% of their time stopped, a few on purpose`, stops / (n * moving.length) < .16); const s = minutes * 60;
{ const gaps = when.slice(1).map((t, i) => t - when[i]).sort((a, b) => a - b); console.log(`  the rider at 45 mph: a wake under the hull every ${(s / Math.max(1, wakes)).toFixed(1)} s (half the waits under ${(gaps[gaps.length >> 1] ?? 0).toFixed(1)} s, a tenth over ${(gaps[Math.floor(gaps.length * .9)] ?? 0).toFixed(1)} s), a boat within 100 m every ${(s / Math.max(1, meet)).toFixed(1)} s, ${(sight / samples).toFixed(1)} moving boats in a narrow view within 700 m; ${T.moved} moved in all; at most ${tracks} wakes to look through; ${(cost / minutes / 3600).toFixed(3)} ms a tick here`); }
// A boat taken out of the traffic: nothing steers it any more, and another one takes its place where nobody looks.
{
  const b = moving.filter(q => q.kind === 'patrol' && !(q as { law?: boolean }).law).sort((a, c) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(c.x - P.x, c.z - P.z))[0],
    n = T.boats.length, had = new Set(T.boats), ok = T.take(b), x = b.x, z = b.z;
  const fresh = T.boats.filter(q => !had.has(q));
  for (let k = 0; k < 600; k++) { sea.t += TICK; T.tick(TICK, P.x, P.z); }
  check(`a patrol boat can be taken out of the traffic: ${T.boats.length - n} started instead, ${fresh.map(q => Math.hypot(q.x - P.x, q.z - P.z).toFixed(0) + ' m off').join(', ')}`,
    ok && b.x === x && b.z === z && T.boats.includes(b) && fresh.length === 1 && Math.hypot(fresh[0].x - P.x, fresh[0].z - P.z) > 400);
  check('and only once', !T.take(b));
}
// A race is on: boats stop short of its course and wait, and go on afterwards.
{
  const line = new Line(new Lap(COURSES.find(c => c.key === 'ocean')!.line).buoys), far = (b: Boat) => { let d = 1e9; for (let i = 0; i < line.n; i++) d = Math.min(d, Math.hypot(line.x[i] - b.x, line.z[i] - b.z)); return d; };
  const run = () => T.boats.filter(b => b.track && !(b as { law?: boolean }).law), on = () => new Set(run().filter(b => far(b) < 16));
  T.clear(line);
  let was = on(), came = 0; const first = was.size;
  for (let k = 0; k < 60 * 180; k++) { sea.t += TICK; T.tick(TICK, -600, 640); if (k % 60 === 59) { const now = on(); for (const b of now) if (!was.has(b) && k > 60 * 20) came++; was = now; } }
  const left = was.size, still = run().filter(b => b.speed < .3).length;
  T.clear(null);
  for (let k = 0; k < 60 * 60; k++) { sea.t += TICK; T.tick(TICK, -600, 640); }
  const after = run().filter(b => b.speed < .3).length;
  check(`a race keeps its course free: ${first} boats on it as it closed, ${came} came onto it once they had had 20 s to stop, ${left} left on it after three minutes`, came === 0 && left <= 2);
  check(`they wait and then go on: ${still} waiting, ${after} a minute after it`, still > 0 && after < still / 2 + 1);
}
check('enough going on', s / Math.max(1, meet) < 9 && s / Math.max(1, wakes) < 9); void (null as unknown as BoxedTrack); done();
