// Shapes shared by every part of the game. Nothing in src/core touches the page or the renderer, so all of it also runs in Node.
// x is east, z is south, y is up, metres and seconds. A heading `yaw` points along (cos yaw, sin yaw) in (x, z): 0 is east, a quarter turn is south.
// Anything that floats is built with its bow along +x, its right side along +z and y up.

/** What the water is doing at one spot. */
export interface Water { y: number; sx: number; sz: number; vy: number }        // height, slope to the east, slope to the south, rising speed

/** Something pressing on the water near the player: it makes real waves in the live wake patch. */
export interface Press { x: number; z: number; yaw: number; len: number; wid: number; force: number; foam: number } // half length and half width in metres, newtons, foam laid a second

/** What the rider is asking for. All smoothed by the craft, not by the caller. */
export interface Controls { steer: number; throttle: number; brake: number; weight: number }  // -1 left to 1 right; 0 to 1; 0 to 1; -1 back to 1 forward

/** Something that just happened, for sound, spray, camera and scoring. Cleared by whoever steps the craft. */
export interface Hit { kind: 'land' | 'slap' | 'wall' | 'beach' | 'dock' | 'boat' | 'buoy' | 'ski' | 'stuff'; force: number; x: number; y: number; z: number; nx: number; nz: number } // force 0 to 1

/** The state of one ski, as much as anyone but the craft itself needs to know. */
export interface Craft {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  yaw: number; pitch: number; roll: number; vyaw: number;       // roll > 0 leans right, pitch > 0 lifts the bow
  speed: number;            // along the heading, m/s
  slide: number;            // sideways, m/s, positive to the right
  rpm: number;              // 0 to 1
  throttle: number; steer: number; brake: number; weight: number;     // as the ski is really getting them
  air: number;              // seconds since the hull last touched the water, 0 while it does
  wet: number;              // how much of the hull is in the water, 0 to 1
  plane: number;            // 0 wallowing, 1 fully up on the plane
  load: number;             // vertical push from the water over the weight: 1 at rest, high in a landing or a hard turn
  hits: Hit[];
}

/** A boat under way or at anchor. `kind` picks the picture and the wake. */
export interface Boat { id: number; kind: string; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; speed: number; len: number; beam: number; track: Track | null }

/** A boat of the patrol that is after somebody: its blue lights flash. */
export interface Boat { law?: boolean }
/** What makes a boat of the story look different: no lights at all, every light on, nobody aboard, or a paint of its own (gfx/boats/looks.ts). */
export interface Boat { dark?: boolean; lit?: boolean; empty?: boolean; paint?: string }

/** What somebody is doing who is not riding. */
export type Pose = 'stand' | 'wave' | 'cheer' | 'swim' | 'sit' | 'walk' | 'work' | 'steer';
/** Somebody on a deck, on a dock, on foot or in the water. `look`: a name in LOOKS, or a kind of person the crowd has (gfx/people.ts). With `on` the place is measured from that boat or ski: x toward its bow, z to its right, y over the water line. */
export interface Person { look: string; x: number; y: number; z: number; yaw: number; pose: Pose; since: number; speed?: number; on?: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number } }

/** Where a boat has been: its wake hangs on this. Newest point last. */
export interface Track { n: number; x: Float32Array; z: Float32Array; t: Float32Array; v: Float32Array; amp: number; lam: number; beam: number } // time of passing, speed then, wake height (m, rest to crest), wave length (m)

export const KNOT = .514444, MPH = .44704, G = 9.81;
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Moves toward a target at a rate that does not depend on the frame time. */
export const ease = (v: number, to: number, rate: number, dt: number) => to + (v - to) * Math.exp(-rate * dt);
export const wrapPi = (a: number) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
/** A small seeded random source, so that a test or a replay comes out the same. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** A band of colour round a post or a pile: whoever was first through there last wears it. `y`: its lower edge over the water, `h`: how tall. */
export interface Band { x: number; z: number; r: number; y: number; h: number; colour: string }
