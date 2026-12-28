// Boats, ships, race buoys, channel marks and their lamps.
// Everything is drawn in two batches: small craft in one, and in the other the ships and yachts that also show in reflections. A batch is one draw call
// however many boats it holds, and each boat in it uses the near, middle or far model by how large it is on screen.
import * as THREE from 'three';
import { PROBE, U } from './common.ts';
import { type Part, type View } from './stage.ts';
import { eye, marks } from '../core/traffic.ts';
import { type Boat, type Water, clamp, ease } from '../core/types.ts';
import { type Float } from '../core/bump.ts';
import { aboard, ashore, nobody, type Aboard } from './boats/aboard.ts';
import { type RaceBuoy } from './boats/buoys.ts';
import { loadBoats, type Models } from './boats/load.ts';
import { boatMaterial, glowMaterial, shadeMaterial } from './boats/shade.ts';
import { AMBER, BLUE, BUOY, GATE, LAMPS, LARGE, LIVERY, NAMED, SHIRTS, STRINGS, TURNS, type Lamp, type Rgb } from './boats/looks.ts';

export { makeBuoys, type RaceBuoy } from './boats/buoys.ts';
/** The start: the middle of the line, the way it points, and how far out the two marks stand (14 m if left out). */
export interface Start { x: number; z: number; yaw: number; half?: number }
export interface BoatsPart extends Part {
  /** The race buoys that are out now. Give it a new list to lay a course, an empty one to take them in. They ride the water and lean by themselves; a buoy that is hit is drawn where its x and z say. */
  buoys: RaceBuoy[];
  /** Two tall striped marks with a light band, either side of the start line. */
  start: Start | null;
}
const SMALL = 1400, BIG = 80, MOST = 900;      // boats at once in each batch, and lamps
const HIDE = -1;                               // too far off to be made out
const COME = 1.6;                              // how fast a boat that has just come into range fills in, parts a second
const STEERED = 90000;                         // boats counted from here on are steered by somebody (core/helm.ts)
const WAITS = 7;                               // a patrol boat with its lamps on that goes slower than this, m/s, is not after anybody: they turn slowly

/** Something that goes along with a boat and has a place of its own in the batch: its people, its strings of lamps. `name` is the model that shows, '' for none. */
interface Along { at: number; name: string }
/** What stands for a boat of the traffic on screen. `look` is the name of its model, `flags` what the shader has to know (shade.ts), `on` when every light on it was switched on, -1 if they are not. */
interface Seen {
  b: Boat; id: number; kind: string; paint: string; look: string; at: number; large: boolean; now: number; fade: number; flags: number; on: number;
  bare: boolean; seed: number; hull: number; shirts: number; turn: number; crew: Along; strings: Along; bodies: Aboard;
}
/** Something that stays in its place: a race buoy, a mark, one half of the start. */
interface Still { f: Float; look: string; at: number; now: number; yaw: number; y: number; lx: number; lz: number; px: number; pz: number; paint: number; rides: boolean; far: number; lamp: Rgb }

export function makeBoats(): BoatsPart {
  const G = new THREE.Group(), mat = boatMaterial(), dark = shadeMaterial();
  // What the picture shows, and the 100 m whose shadows can fall into it, seen from the sun as the coarse shadow map sees them.
  const sight = new THREE.PerspectiveCamera(), lit = new THREE.OrthographicCamera(-52, 52, 52, -52, 1, 620);
  const both = new THREE.ArrayCamera([sight, lit as unknown as THREE.PerspectiveCamera]);
  const seen: Seen[] = [], known = new Map<Boat, Seen>();
  const posts: Still[] = [];
  let laid: Still[] = [], bent: RaceBuoy[] | null = null, gate: Still[] = [], line: Start | null = null;
  let small: THREE.BatchedMesh | null = null, big: THREE.BatchedMesh | null = null, turn = 0;
  const shapes = [new Map<string, number>(), new Map<string, number>()];
  const o3 = new THREE.Object3D(), P = new THREE.Vector3(), four = new THREE.Vector4(), sea: Water = { y: 0, sx: 0, sz: 0, vy: 0 };

  // The lamps: one cloud of points for all of them.
  const glowG = new THREE.BufferGeometry(), gp = new Float32Array(3 * MOST), gc = new Float32Array(4 * MOST);
  glowG.setAttribute('position', new THREE.BufferAttribute(gp, 3).setUsage(THREE.DynamicDrawUsage));
  glowG.setAttribute('aC', new THREE.BufferAttribute(gc, 4).setUsage(THREE.DynamicDrawUsage));
  const glowM = glowMaterial(), glow = new THREE.Points(glowG, glowM);
  glow.frustumCulled = false; glow.renderOrder = 120;
  let lamps = 0;
  const lamp = (x: number, y: number, z: number, c: Rgb, k: number, size: number) => {
    if (lamps >= MOST) return;
    const i = lamps++;
    gp[3 * i] = x; gp[3 * i + 1] = y; gp[3 * i + 2] = z;
    gc[4 * i] = c[0] * k; gc[4 * i + 1] = c[1] * k; gc[4 * i + 2] = c[2] * k; gc[4 * i + 3] = size;
  };

  // ---- the two batches ----
  const batch = (models: Models, large: boolean) => {
    const names = [...models.keys()].filter(n => LARGE.has(n.split(':')[0].replace('crew-', '')) === large), slot = large ? 1 : 0;
    let v = 0, i = 0;
    for (const n of names) { const g = models.get(n)!; v += g.attributes.position.count; i += g.index!.count; }
    const b = new THREE.BatchedMesh(large ? BIG : SMALL, v, i, mat);
    b.sortObjects = false; b.frustumCulled = false; b.castShadow = true; b.customDepthMaterial = dark;
    for (const n of names) shapes[slot].set(n, b.addGeometry(models.get(n)!));
    if (large) b.layers.enable(PROBE);
    // The colours have to be there before the first picture, or the shader is built without them: one boat comes and goes.
    const q = b.addInstance(0); b.setColorAt(q, four.set(0, 0, 1, 1)); b.deleteInstance(q);
    G.add(b);
    return b;
  };
  const put = (b: THREE.BatchedMesh, name: string) => {
    const i = b.addInstance(shapes[b === big ? 1 : 0].get(name)!);
    b.setColorAt(i, four.set(0, 0, 1, 1)); b.setVisibleAt(i, false);
    return i;
  };
  const ready = loadBoats().then(m => {
    small = batch(m, false); big = batch(m, true); G.add(glow);
    for (const k of marks()) posts.push(still(k, k.look, k.yaw, 1100, k.look === 'green' ? LAMPS.console[2][3] : LAMPS.console[1][3]));
  });
  const still = (f: Float, look: string, yaw: number, far: number, lampOf: Rgb, paint = 0, rides = false): Still =>
    ({ f, look, at: put(small!, look + ':2'), now: HIDE, yaw, y: 0, lx: 0, lz: 0, px: 0, pz: 0, paint, rides, far, lamp: lampOf });

  const has = (large: boolean, name: string) => shapes[large ? 1 : 0].has(name);
  const modelOf = (s: Seen) => s.look === 'sail' && s.bare ? 'bare' : s.look;
  const paint = (s: Seen) => {
    const mesh = s.large ? big! : small!;
    mesh.setColorAt(s.at, four.set(s.hull, s.seed, s.b.len, s.fade + 2 * s.flags));
    // Its people and its lamps know the same about it; a length of 9 because they are small, whatever boat they are on.
    if (s.crew.name) mesh.setColorAt(s.crew.at, four.set(s.shirts, s.seed, 9, 1 + 2 * s.flags));
    if (s.strings.name) mesh.setColorAt(s.strings.at, four.set(0, s.seed, 9, 1 + 2 * s.flags));
  };
  /** Shows a model along with a boat, or none (''). True if it was not there before: it has no colours yet. */
  const show = (s: Seen, a: Along, name: string) => {
    if (a.name === name) return false;
    const mesh = s.large ? big! : small!, fresh = !!name && a.at < 0;
    if (!name) { mesh.deleteInstance(a.at); a.at = -1; }
    else if (fresh) { a.at = put(mesh, name); mesh.setVisibleAt(a.at, true); } else mesh.setGeometryIdAt(a.at, shapes[s.large ? 1 : 0].get(name)!);
    a.name = name;
    return fresh;
  };
  /** Gives a boat that is new, or has become another one, its model, paint and seed. The paint goes by its number, so that a boat always looks the same; a boat of the story
   *  has the paint that was asked for, or else the first one its kind has. */
  const dress = (s: Seen) => {
    const b = s.b, liveries = LIVERY[b.kind] ?? LIVERY.console, h = Math.abs(Math.sin(b.id * 127.1 + 3.7) * 43758.5453) % 1, large = LARGE.has(b.kind);
    const own = b.paint ? NAMED[b.paint] : undefined, pick = own ? [own.hull, own.trim] : liveries[b.id >= STEERED ? 0 : Math.floor(h * liveries.length)];
    show(s, s.crew, ''); show(s, s.strings, '');
    s.id = b.id; s.paint = b.paint ?? ''; s.seed = h * 13.7 % 1; s.bare = !b.track; s.hull = pick[0] + 32 * pick[1];
    s.shirts = SHIRTS[Math.floor(s.seed * 97) % SHIRTS.length] + 32 * SHIRTS[Math.floor(s.seed * 991) % SHIRTS.length];
    s.look = own?.model && has(large, own.model + ':2') ? own.model : b.kind;
    if (s.at < 0 || large !== s.large) {
      if (s.at >= 0) (s.large ? big! : small!).deleteInstance(s.at);
      s.large = large; s.at = put(large ? big! : small!, modelOf(s) + ':2');
    } else if (s.now !== HIDE) (large ? big! : small!).setVisibleAt(s.at, false);
    s.kind = b.kind; s.now = HIDE;
  };
  /** How many of its lights are on, 0 to 15, where 12 is all of them: when somebody throws the switch they are too bright for a moment. */
  const burning = (s: Seen, t: number) => {
    if (!s.b.lit || s.b.dark) { s.on = -1; return 0; }
    if (s.on < 0) s.on = t;
    return Math.round(12 + 3 * Math.exp(-(t - s.on) * 5));
  };
  /** Boats come and go while riding: the patrol brings its own and takes them away again. */
  const meet = (b: Boat) => {
    const s: Seen = {
      b, id: -1, kind: '', paint: '', look: '', at: -1, large: false, now: HIDE, fade: 1, flags: 0, on: -1, bare: false, seed: 0, hull: 0, shirts: 0, turn,
      crew: { at: -1, name: '' }, strings: { at: -1, name: '' }, bodies: nobody(),
    };
    seen.push(s); known.set(b, s);
    return s;
  };
  const forget = (i: number, v: View) => {
    const s = seen[i];
    ashore(s.bodies, v);
    show(s, s.crew, ''); show(s, s.strings, '');
    if (s.at >= 0) (s.large ? big! : small!).deleteInstance(s.at);
    known.delete(s.b); seen[i] = seen[seen.length - 1]; seen.pop();
  };

  /** Which model to draw for a thing so long at such a distance: 0 near, 1 middle, 2 far. A little reluctant to change its mind, so that nothing flickers between two.
   *  Boats in a dock lie so close together that they get their fine model later. */
  let lens = 1;
  const weight = (len: number, d: number, now: number, lying: boolean) => {
    const s = d / (len + 6) * lens, near = (lying ? 1.4 : 2) * (now === 0 ? 1.12 : 1), mid = (lying ? 6.5 : 9) * (now === 0 || now === 1 ? 1.1 : 1);
    return s < near ? 0 : s < mid ? 1 : 2;
  };

  // ---- each frame ----
  /** A lamp that turns, `turns` times a second: how bright it is where the camera stands. The shader has the same line for the lamp itself. */
  const turning = (s: Seen, t: number, turns: number, dx: number, dz: number) => {
    const a = (t * turns + s.seed) * 6.2832;
    return Math.max(0, (Math.cos(a) * dx + Math.sin(a) * dz) / Math.max(.1, Math.hypot(dx, dz))) ** 6;
  };
  /** Two quick flashes on one side, then two on the other. */
  const flashing = (t: number, right: boolean) => { const p = (t * 1.5 + (right ? .5 : 0)) % 1; return p < .1 || (p > .18 && p < .28) ? 1 : 0; };

  function boat(s: Seen, v: View, night: number) {
    const b = s.b, cam = v.cam.position, d = Math.hypot(b.x - cam.x, b.z - cam.z), mesh = s.large ? big! : small!, ship = b.len > 100;
    const far = (ship ? 1e9 : b.kind === 'sail' ? 1900 : 520 + b.len * 70) * (s.now === HIDE ? 1 : 1.05);
    const want = d > far ? HIDE : weight(ship ? b.len * .42 : b.len, d, s.now, !b.track && !ship);
    const law = b.law === true, waits = law && b.speed < WAITS, flags = (law ? 1 : 0) + (b.dark ? 2 : 0) + (waits ? 4 : 0) + 8 * burning(s, v.t);
    let changed = flags !== s.flags;
    s.flags = flags;
    if (want !== s.now) {
      if (want === HIDE) mesh.setVisibleAt(s.at, false);
      else {
        mesh.setGeometryIdAt(s.at, shapes[s.large ? 1 : 0].get(modelOf(s) + ':' + want)!);
        if (s.now === HIDE) { mesh.setVisibleAt(s.at, true); s.fade = v.frame < 3 || d < far * .7 ? 1 : 0; changed = true; }   // already near: the player was put here, so it is simply there
      }
      s.now = want;
    }
    // Only boats under way have people on them, and the ships, whose rails are never empty. Close to him real bodies take the places of the still ones.
    const crewed = want !== HIDE && want < 2 && s.fade > .8 && !b.empty && (!!b.track || ship), crew = 'crew-' + (has(s.large, 'crew-' + s.look + ':0') ? s.look : b.kind) + ':' + want;
    let still = crewed;
    if (crewed && !ship) still = !aboard(s.bodies, b, s.look, s.seed, d, v); else if (s.bodies.people.length) ashore(s.bodies, v);
    if (show(s, s.crew, still && has(s.large, crew) ? crew : '')) changed = true;
    const strings = 'strings-' + s.look + ':' + want;
    if (show(s, s.strings, want !== HIDE && b.lit && !b.dark && has(s.large, strings) ? strings : '')) changed = true;
    if (want === HIDE) return;
    if (s.fade < 1) { s.fade = Math.min(1, s.fade + COME * v.dt); changed = true; }
    if (changed) paint(s);
    o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.roll, -b.yaw, b.pitch, 'YZX'); o3.updateMatrix(); mesh.setMatrixAt(s.at, o3.matrix);
    if (s.crew.name) mesh.setMatrixAt(s.crew.at, o3.matrix);
    if (s.strings.name) mesh.setMatrixAt(s.strings.at, o3.matrix);
    if (!b.dark) lights(s, v, night, d);
  }

  function lights(s: Seen, v: View, night: number, d: number) {
    const b = s.b, law = b.law === true, cam = v.cam.position, all = s.flags >> 3;
    if (!law && !all && (night < .2 || d > 1500 && b.len < 100)) return;
    const list = LAMPS[s.look] ?? LAMPS[b.kind];
    if (!list) return;
    const idle = b.len < 100 && (!b.track || (b.empty === true && b.speed < .3));
    const each = ([x, y, z, colour, size]: Lamp, k: number, wide = 1) => { P.set(x, y, z).applyMatrix4(o3.matrix); lamp(P.x, P.y, P.z, colour, k, size * wide); };
    for (const l of list) {
      const colour = l[3];
      if (colour === BLUE) {
        // The old boat has one lamp that turns; the others flash from side to side when they are after somebody. Bright enough at noon to be made out at 400 m, and no blinder at night.
        const k = !law ? 0 : s.flags & 4 || s.look === 'grey' ? turning(s, v.t, s.flags & 4 ? .55 : 1.5, cam.x - b.x, cam.z - b.z) : flashing(v.t, l[2] > 0);
        if (k > .02) each(l, k * (1.9 - .9 * night), 1 + (1 - night) * d / 250);
      } else if (colour === TURNS) { const k = turning(s, v.t, .7, cam.x - b.x, cam.z - b.z); if (b.speed > .3 && k > .02) each(l, k * (1.2 - .4 * night)); }
      else if (all) each(l, Math.max(night, .5) * all / 12);
      else if (night >= .2 && !(colour === AMBER ? s.seed < .45 || b.empty : idle && s.seed > .3)) each(l, night);   // on some boats somebody has the deck lights on, and most boats in a dock are dark
    }
    if (all) for (const l of STRINGS[s.look] ?? []) each(l, Math.max(night, .5) * all / 12);
  }

  function standing(s: Still, v: View, night: number) {
    const f = s.f, cam = v.cam.position, d = Math.hypot(f.x - cam.x, f.z - cam.z) * lens, mesh = small!;
    const want = d > s.far ? HIDE : d < 26 ? 0 : d < 90 ? 1 : 2;
    if (want !== s.now) {
      if (want === HIDE) mesh.setVisibleAt(s.at, false);
      else {
        mesh.setGeometryIdAt(s.at, shapes[0].get(s.look + ':' + want)!);
        if (s.now === HIDE) {
          mesh.setVisibleAt(s.at, true); mesh.setColorAt(s.at, four.set(s.paint, .3, s.rides ? 1.6 : 4, 1));
          if (!s.rides) { o3.position.set(f.x, 0, f.z); o3.rotation.set(0, -s.yaw, 0, 'YZX'); o3.scale.setScalar(1); o3.updateMatrix(); mesh.setMatrixAt(s.at, o3.matrix); }
        }
      }
      s.now = want;
    }
    if (want === HIDE) return;
    if (!s.rides) {                                                       // a mark on a pile: its lamp flashes once every four seconds, the red ones twice
      if (night < .2 || s.look === 'idle') return;
      const p = (v.t * .25 + Math.sin(f.x) * .5 + .5) % 1;
      if (p < .12 || (s.look === 'red' && p > .2 && p < .32)) lamp(f.x, 4.15, f.z, s.lamp, night * 1.6, .9);
      return;
    }
    // Something on a mooring: it rides on the water, leans with its slope and with the wind, and is pushed over by a ski going by close.
    const tall = s.look === 'gate', w = v.sea.at(f.x, f.z, sea, 1), soft = tall ? .45 : .8;
    let ax = w.sx * soft + .04, az = w.sz * soft + .025;
    for (const k of v.skis) {
      const dx = f.x - k.craft.x, dz = f.z - k.craft.z, r = Math.hypot(dx, dz);
      if (r < 3) { const push = (3 - r) * .16 * clamp(Math.abs(k.craft.speed) / 12, 0, 1) / (r + .2); ax += dx * push; az += dz * push; }
    }
    if (f.hx !== undefined) { ax += clamp((f.x - f.hx) * .35, -.9, .9); az += clamp((f.z - f.hz!) * .35, -.9, .9); }   // hit: it hangs on its line and lies over
    const dt = Math.min(v.dt, .05);
    s.y = v.frame > 1 ? ease(s.y, w.y, 9, dt) : w.y;
    s.px += ((ax - s.lx) * 60 - s.px * 3.2) * dt; s.pz += ((az - s.lz) * 60 - s.pz * 3.2) * dt; s.lx += s.px * dt; s.lz += s.pz * dt;
    // Drawn a little larger far away, so that the next buoy can be picked out on a phone.
    o3.scale.setScalar(1 + .45 * clamp((d - 70) / 230, 0, 1));
    o3.position.set(f.x, s.y - .02, f.z); o3.rotation.set(s.lz, s.yaw, -s.lx, 'XZY'); o3.updateMatrix(); mesh.setMatrixAt(s.at, o3.matrix); o3.scale.setScalar(1);
    if (night > .2) { P.set(0, tall ? 4.45 : 1.68, 0).applyMatrix4(o3.matrix); lamp(P.x, P.y, P.z, s.lamp, night * (tall ? 1.2 : .8), tall ? 1.5 : 1); }
  }

  /** Lays the buoys and the start again when somebody has changed them. */
  function lay(part: BoatsPart) {
    if (part.buoys !== bent) {
      bent = part.buoys;
      for (const s of laid) small!.deleteInstance(s.at);
      laid = bent.map(f => { const c = BUOY[f.colour ?? 'orange']; return still(f, 'buoy', Math.sin(f.x * 3.3 + f.z) * 3, 900, c.lamp, c.paint, true); });
    }
    if (part.start === line) return;
    line = part.start;
    for (const s of gate) small!.deleteInstance(s.at);
    gate = [];
    if (line) for (const g of [-1, 1]) {
      const o = g * (line.half ?? 14);
      gate.push(still({ x: line.x - Math.sin(line.yaw) * o, z: line.z + Math.cos(line.yaw) * o, r: .6, kind: 'mark' }, 'gate', -line.yaw, 900, GATE, 0, true));
    }
  }

  return {
    name: 'boats', object: G, ready, buoys: [], start: null,
    update(v: View) {
      // Where the picture is taken from, so that the traffic only moves boats about where nobody sees it.
      const e = v.cam.matrixWorld.elements, half = Math.tan(v.cam.fov * Math.PI / 360);
      eye.on = true; eye.x = v.cam.position.x; eye.z = v.cam.position.z; eye.yaw = Math.atan2(-e[10], -e[8]); eye.half = Math.atan(half * v.cam.aspect);
      if (!small || !big) return;
      lens = half / .649; lamps = 0; turn++;
      const night = U.uNight.value;
      lay(this);
      for (const b of v.boats) {
        const s = known.get(b) ?? meet(b);
        s.turn = turn;
        if (s.id !== b.id || s.kind !== b.kind || s.paint !== (b.paint ?? '')) { ashore(s.bodies, v); dress(s); }
        boat(s, v, night);
      }
      if (seen.length !== v.boats.length) for (let i = seen.length - 1; i >= 0; i--) if (seen[i].turn !== turn) forget(i, v);
      for (const s of posts) standing(s, v, night);
      for (const s of laid) standing(s, v, night);
      for (const s of gate) standing(s, v, night);
      // One list of boats for every pass of this picture, made here. Left alone, the library makes a new one for each camera and hands it over in the middle of the main pass,
      // which a phone then has to put away and fetch back. The large ships are never cut: they also show in the reflection, which looks every way.
      sight.copy(v.cam, false);
      P.set(v.x + 26 * Math.cos(eye.yaw), 0, v.z + 26 * Math.sin(eye.yaw));
      lit.position.copy(P).addScaledVector(U.uSun.value, 300); lit.lookAt(P); lit.updateMatrixWorld();
      for (const b of [small, big]) {
        b.perObjectFrustumCulled = b === small; b.onBeforeRender(v.stage.r, v.stage.scene, both, b.geometry, mat, null!); b.perObjectFrustumCulled = false;
        const t = b as unknown as { _matricesTexture: THREE.Texture; _indirectTexture: THREE.Texture; _colorsTexture: THREE.Texture };
        for (const q of [t._matricesTexture, t._indirectTexture, t._colorsTexture]) v.stage.r.initTexture(q);
      }
      glowG.setDrawRange(0, lamps); glow.visible = lamps > 0;
      if (lamps) {
        glowM.uniforms.uPx.value = U.uPrevUV.value.y * v.stage.rt.height / 2 / half;
        glowG.attributes.position.needsUpdate = glowG.attributes.aC.needsUpdate = true;
      }
    },
  };
}
