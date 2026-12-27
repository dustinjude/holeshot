// What is remembered between visits: his choices, his bests, his ski and his money, where the week is, and everything he did that somebody saw.
// A page may be refused storage, so losing it must never stop the ride.
import { type Feel } from '../core/craft.ts';
import { type Fit } from '../core/parts.ts';
import { type Scheme } from './input.ts';

export type Day = 'thu' | 'fri' | 'sat' | 'sun' | 'mon';
export type Light = 'noon' | 'gold' | 'dusk' | 'night';
/** Something he did: what came of it, when and where, and who was near enough to see. */
export interface Deed { is: string; week: number; day: Day; light: Light; x: number; z: number; saw: string[] }
/** How something that comes up on the water has gone so far: how often, how it last ended, and how many visits it stays away for. */
export interface Count { n: number; last: string; off: number }
/** Money he has to find. `by`: the day it is due. */
export interface Debt { left: number; by: Day; missed: number }
/** One run down the strip: seconds from 20 to 65, what was bolted on, and how far and how fast every tenth of a second. */
export interface Pull { run: number; fit: Fit; far: number[]; mph: number[] }

export interface Save {
  // what he has chosen
  feel: string; scheme: Scheme; sound: boolean; radio: boolean; dials: Record<string, Partial<Feel>>;
  hour: string;                               // a time of day picked from the menu; '' goes by the week
  // his bests
  laps: Record<string, number>; run: number; air: number; wins: number; lost: number;
  at?: [x: number, z: number, yaw: number];
  // where the season is
  week: number; day: Day; light: Light; step: string;
  // money: at home, on him until he ties up, and what he owes
  cash: number; carry: number; owes: Record<string, Debt>;
  // what he did, whom he has met, how each thing that came up went, what has changed on the bay for good, and which ways out he used
  deeds: Record<string, Deed>; met: string[]; acts: Record<string, Count>; marks: Record<string, string>; outs: Record<string, number>;
  // the ski
  fit: Fit; parts: string[]; pulls: Pull[];
  // Saturday
  pace: number; points: Record<string, number>;
  /** The motos of the meeting that is on: the names from first to last. */
  motos: string[][];
}
export const fresh = (): Save => ({
  feel: 'race', scheme: 'thumbs', sound: true, radio: true, dials: {}, hour: '',
  laps: {}, run: 0, air: 0, wins: 0, lost: 0,
  week: 1, day: 'thu', light: 'gold', step: 'start',
  cash: 300, carry: 0, owes: { ski: { left: 1800, by: 'mon', missed: 3 } },
  deeds: {}, met: [], acts: {}, marks: {}, outs: {},
  fit: { gap: 12 }, parts: ['wheel0', 'wheel-1', 'plate0'], pulls: [],
  pace: .3, points: {}, motos: [],
});

const KEEP = 'miami.week1', BEFORE = 'miami.ride1';   // the first test version kept only his choices and bests: those are taken over
interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const store = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const read = (k: string): Record<string, unknown> | null => { try { const v = JSON.parse(store()?.getItem(k) ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };

/** What was kept last time. Anything missing or of the wrong kind is as new. */
export function load(): Save {
  const s = fresh(), now = read(KEEP), old = now ?? read(BEFORE), take = now ? Object.keys(s) : ['feel', 'scheme', 'sound', 'dials', 'laps', 'run', 'air', 'wins', 'lost', 'pace'];
  if (!old) return s;
  const S = s as unknown as Record<string, unknown>;
  for (const k of take) if (k in old && typeof old[k] === typeof S[k] && (old[k] === null) === (S[k] === null) && Array.isArray(old[k]) === Array.isArray(S[k])) S[k] = old[k];
  if (now && Array.isArray(old.at) && old.at.every(Number.isFinite)) s.at = old.at as Save['at'];
  return s;
}
export function keep(s: Save) { try { store()?.setItem(KEEP, JSON.stringify(s)); } catch { /* not kept */ } }
/** Everything from the start again, but for what he has chosen and his bests. */
export function restart(s: Save) { const { feel, scheme, sound, radio, dials, laps, run, air } = s; Object.assign(s, fresh(), { feel, scheme, sound, radio, dials, laps, run, air }); delete s.at; keep(s); }
