// The test page. Rides for a while without drawing, draws the last few frames, and says it is done, so that tools/shot.mjs can take a picture. Everything is on window.lab.
//   parts=sky,water,city   only these (all if left out)          hour=gold                     at=x,z,heading in degrees     speed=20 m/s at the start    secs=3 to ride first
//   steer= throttle= weight= brake=   held the whole time         weave=1                       steers left and right by itself
//   boat=kind:ahead:right:heading:knots;...   where the boats are when the picture is taken, about, seen from the ski; heading relative to the ski's; they have been under way for 20 s and more, so there is a wake
//   life=1                 the bay's everyday traffic as well
//   rivals=3               that many riders alongside, holding the same line
//   view=ahead,up,right,fov   a still camera at that offset from the ski (up is above the sea), looking at it; `look=ahead,up,right` looks at that spot instead
//   by=boat                `view` and `look` are measured from the nearest boat, not from the ski: to see who is on it
//   course=downtown       the buoys and the start line of that course
//   density=2 frames=8 samples=4
import { App, THREE, type Make } from '../src/game/app.ts';
import { KNOT } from '../src/core/types.ts';
const q = new URLSearchParams(location.search), num = (k: string, d: number) => q.has(k) ? Number(q.get(k)) : d;
// Each part loads on its own, so one that is broken only takes itself down.
export const PARTS: Record<string, () => Promise<Make>> = {
  sky: async () => { const m = await import('../src/gfx/sky.ts'); return () => m.makeSky(); },
  water: async () => { const m = await import('../src/gfx/water.ts'); return (s, w) => m.makeWater(s, w); },
  city: async () => { const m = await import('../src/gfx/city.ts'); return (_, w) => m.makeCity(w); },
  shore: async () => { const m = await import('../src/gfx/shore.ts'); return (_, w) => m.makeShore(w); },
  green: async () => { const m = await import('../src/gfx/green.ts'); return (_, w) => m.makeGreen(w); },
  boats: async () => { const m = await import('../src/gfx/boats.ts'); return () => m.makeBoats(); },
  skis: async () => { const m = await import('../src/gfx/skis.ts'); return () => m.makeSkis(); },
  bands: async () => { const m = await import('../src/gfx/bands.ts'); return () => m.makeBands(); },
  people: async () => { const m = await import('../src/gfx/people.ts'); return () => m.makePeople(); },
  shed: async () => { const m = await import('../src/gfx/shed.ts'); return (_, w) => m.makeShed(w); },
  spray: async () => { const m = await import('../src/gfx/spray.ts'); return (s, w) => m.makeSpray(s, w); },
};
(async () => {
  const c = document.querySelector('canvas')!, makes: Make[] = []; for (const n of (q.get('parts') ?? Object.keys(PARTS).join(',')).split(',')) { try { makes.push(await PARTS[n]()); } catch (e) { console.error('part ' + n + ' did not load: ' + (e as Error).message); } }
  const a = await App.start(c, innerWidth, innerHeight, makes, { dpr: devicePixelRatio, hour: q.get('hour') ?? 'gold', base: '../', density: num('density', Math.min(2, devicePixelRatio)), samples: num('samples', 4) }); (window as any).lab = a; (window as any).THREE = THREE;
  const [x, z, h] = (q.get('at') ?? '-900,700,190').split(',').map(Number), yaw = h * Math.PI / 180, C0 = Math.cos(yaw), S0 = Math.sin(yaw), secs = num('secs', 3), speed = num('speed', 20); a.me.place(x, z, yaw, speed); a.chase.snap(a.me); const hold = { steer: num('steer', 0), throttle: num('throttle', .7), brake: num('brake', 0), weight: num('weight', 0) }; a.controls = hold;
  for (const s of (q.get('boat') ?? '').split(';').filter(Boolean)) { const p = s.split(':'), f = Number(p[1]), r = Number(p[2]), b = yaw + Number(p[3] ?? 0) * Math.PI / 180, kn = p[4] ? Number(p[4]) : undefined, run = (secs + 20) * (kn ?? 20) * KNOT, F = f + speed * secs * 1.2, X = x + C0 * F - S0 * r, Z = z + S0 * F + C0 * r, X0 = X - Math.cos(b) * run, Z0 = Z - Math.sin(b) * run; a.traffic.add(p[0], X0, Z0, b, kn === 0 ? [] : [[X0 + Math.cos(b) * 9000, Z0 + Math.sin(b) * 9000]], kn); }
  if (q.has('life')) a.traffic.fill();
  if (q.has('boat') || q.has('life')) { const m = a.me, keep = { x: m.x, z: m.z }; for (let i = 0; i < 20 * 60; i++) { a.sea.t += 1 / 60; a.traffic.tick(1 / 60, keep.x, keep.z); } }
  if (q.has('course')) {
    const [{ COURSES }, { Lap }, { makeBuoys }] = await Promise.all([import('../src/game/courses.ts'), import('../src/game/lap.ts'), import('../src/gfx/boats.ts')]);
    const lap = new Lap((COURSES.find(c => c.key === q.get('course')) ?? COURSES[0]).line).buoys, part = a.stage.part('boats') as any, f = lap[0], e = lap[lap.length - 1], l = Math.hypot(f.x - e.x, f.z - e.z), ux = (f.x - e.x) / l, uz = (f.z - e.z) / l;
    a.floats = makeBuoys(lap); if (part) { part.buoys = a.floats; part.start = { x: f.x - ux * 118, z: f.z - uz * 118, yaw: Math.atan2(uz, ux) }; }
  }
  for (let i = 0; i < num('rivals', 0); i++) { const o = (i % 2 ? -1 : 1) * (2.6 + 2.4 * (i >> 1)), f = 3 + i * 3.4; a.rival(x + C0 * f - S0 * o, z + S0 * f + C0 * o, yaw, speed, i + 1, () => a.controls); }
  const n = Math.round(secs * 60), steer = () => { if (q.has('weave')) a.controls = { ...hold, steer: Math.sin(a.t * 1.6) * num('weave', 1) }; }; for (let i = 0; i < n; i++) {
    steer(); a.tick(); a.chase.update(a.stage.cam, a.me, 1 / 60, a.sea); if (i < n - 90) a.view.shocks.length = 0;
    a.view.t = a.t; a.view.dt = 1 / 60; (a.stage.part('water') as any)?.wakes?.follow?.(a.view); // nothing is drawn yet, but the water has to know where the skis went
  }
  const three = (k: string) => q.get(k)?.split(',').map(Number), see = three('view'), to = three('look'), real = a.chase.update.bind(a.chase); if (see) a.chase.update = (cam, m, dt, s) => { real(cam, m, dt, s); if (!cam) return; const near = (d: number, b: { x: number; z: number }) => Math.hypot(b.x - m.x, b.z - m.z) - d, o = q.has('by') ? a.boats.reduce((p, b) => near(0, b) < near(0, p) ? b : p) : m, C = Math.cos(o.yaw), S = Math.sin(o.yaw), put = (v: number[]) => new THREE.Vector3(o.x + C * v[0] - S * v[2], v[1], o.z + S * v[0] + C * v[2]); cam.position.copy(put(see)); cam.up.set(0, 1, 0); cam.lookAt(to ? put(to) : new THREE.Vector3(m.x, m.y + .4, m.z)); cam.fov = see[3] ?? 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const frames = num('frames', 8), t0 = performance.now(); for (let i = 0; i < frames; i++) { if (i) { steer(); a.tick(); } a.draw(1 / 60); } const px = new Uint8Array(4), gl = a.stage.r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const m = a.me; document.title = 'done'; (window as any).done = { ms: Math.round((performance.now() - t0) / frames), ...a.stage.cost(), x: +m.x.toFixed(1), z: +m.z.toFixed(1), mph: +(m.speed / .44704).toFixed(1), air: +m.air.toFixed(2) };
})().catch(e => { (window as any).fail = String(e?.stack ?? e); });
