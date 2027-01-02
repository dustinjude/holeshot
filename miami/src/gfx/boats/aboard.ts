// The people on the boats that come close to him. From afar a boat's crew is one still model that goes with it (tools/boats/people.py). Within sixty metres real bodies take
// their places instead (gfx/people.ts): they breathe, hold on, look round at him, and now and then somebody waves.
import { type Boat, type Person, type Pose } from '../../core/types.ts';
import { type View } from '../stage.ts';

/** Where somebody is on a kind of boat: x to the bow, y over the water (the planks under his feet, or the seat he sits on), z to the right, and which way he faces. */
type Place = [x: number, y: number, z: number, yaw: number, pose: Pose];
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2, BACK = Math.PI;
/** The same places as the still crews have. Whoever steers comes first. */
const PLACES: Record<string, Place[]> = {
  tender: [[-.62, .34, 0, 0, 'steer']],
  console: [[-.76, .42, 0, 0, 'steer'], [1.12, 1.03, .26, .15, 'sit'], [-1.75, .42, .8, .3, 'stand']],
  patrol: [[.14, .40, .42, 0, 'steer'], [-2.0, .40, .55, .15, 'stand']],
  grey: [[0, .40, 0, 0, 'steer']],
  tow: [[-1.62, .58, 0, 0, 'steer']],
  pontoon: [[-1.0, 1.27, .72, 0, 'sit'], [1.75, 1.13, .84, LEFT, 'sit'], [2.7, 1.13, -.84, RIGHT, 'sit'], [1.2, 1.13, -.84, RIGHT, 'sit'], [-2.5, 1.13, -.84, RIGHT, 'sit']],
  sail: [[-5.5, .57, .1, 0, 'steer'], [-4.1, .97, .95, LEFT, 'sit']],
  cruiser: [[.14, 1.38, .55, 0, 'steer'], [-6.75, 1.57, .55, 0, 'sit'], [-6.75, 1.57, -.45, .1, 'sit'], [-5.0, 1.02, .95, 2.6, 'stand']],
  fisher: [[-1.7, 3.76, 0, 0, 'steer'], [-7.9, .84, 1.4, BACK - .4, 'stand'], [-6.72, 1.4, 0, BACK, 'sit']],
};
const LOOK: Record<string, string> = { patrol: 'patrol', grey: 'linwood', tow: 'philomene' };

const COME = 60, GO = 70;                      // metres from the eye at which bodies take over from the still crew, and at which they leave again
const WAVES = 26;                              // this near, somebody on every other boat waves to him once
const ROOM = 26;                               // the picture has room for forty bodies: with more than this out, the story's own people come first

/** Who is on one boat now, put there by us. */
export interface Aboard { people: Person[]; waved: number }
export const nobody = (): Aboard => ({ people: [], waved: -1 });

/** Takes them off again. */
export function ashore(a: Aboard, v: View) {
  for (const p of a.people) { const i = v.people.indexOf(p); if (i >= 0) v.people.splice(i, 1); }
  a.people.length = 0; a.waved = -1;
}

/** Puts people on a boat that is close enough, or takes them off one that is not. `look`: the name of its model; `d`: metres to the eye. True while they are there and the still crew is not wanted. */
export function aboard(a: Aboard, b: Boat, look: string, seed: number, d: number, v: View) {
  const places = PLACES[look] ?? PLACES[b.kind], here = a.people.length > 0;
  if (!places || d > (here ? GO : COME) || v.people.length > (here ? ROOM + 6 : ROOM - places.length)) { if (here) ashore(a, v); return false; }
  // Somebody of the story is on this boat: he has it to himself.
  if (v.people.some(p => p.on === b && !a.people.includes(p))) { if (here) ashore(a, v); return true; }
  if (!here) for (const [x, y, z, yaw, pose] of places) {
    const p: Person = { look: LOOK[look] ?? 'guest', x, y, z, yaw, pose, since: v.t, on: b };
    a.people.push(p); v.people.push(p);
  }
  // One of them has seen him. He waves for a while, and that was it.
  const last = a.people[a.people.length - 1];
  if (a.waved < 0 && d < WAVES && seed < .5 && last.pose === 'stand') { a.waved = v.t; last.pose = 'wave'; last.since = v.t; }
  else if (last.pose === 'wave' && v.t - a.waved > 3.2) { last.pose = 'stand'; last.since = v.t; }
  return true;
}
