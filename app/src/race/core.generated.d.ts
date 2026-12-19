// TypeScript declarations for unchanged src/game/core.js exports (via tools/next/mkcore.mjs)
export interface PathPt {
  x: number;
  y: number;
  tx: number;
  ty: number;
  h: number;
  k: number;
  ks: number;
  w: number;
  c: number;
}

export interface TurnBuoy {
  d: number;
  x: number;
  y: number;
  idx: number;
  right: boolean;
  k: number;
  wob: number;
}

export interface LandBlob {
  x: number;
  y: number;
  r: number;
  top?: number;
  obj?: boolean;
  h3?: number;
  butte?: boolean;
}

export interface SceneryMark {
  t: 'tower' | 'light' | 'pier' | 'bridge' | 'arch' | 'huts' | 'startboat' | string;
  x?: number;
  y?: number;
  x2?: number;
  w?: number;
  h?: number;
  f?: number;
  idx?: number;
  steel?: boolean;
}

export interface Site {
  id: string;
  name: string;
  sub: string;
  laps: number;
  chop: number;
  swell: { a: number; len: number; c: number; amp: number } | null;
  swell2?: { a: number; len: number; c: number; amp: number } | null;
  lane: number;
  sweep?: number;
  ctrl: number[][];
  shore?: { x: number; y0: number; y1: number };
  beach?: { x: number; y0: number; y1: number };
  land?: number[][];
  zones?: number[][];
  marks?: SceneryMark[];
  boats?: number[][];
  banks?: boolean;
  rocks?: boolean;
  isles?: boolean;
  island?: boolean;
  bowl?: boolean;
  bowlBox?: number[];
  ocean?: boolean;
  city?: boolean;
  drag?: boolean;
  flora?: string;
}

export interface RacerDef {
  name: string;
  full: string;
  num: number;
  launch: number;
  corner: number;
  chopR: number;
  hull: string;
  trim: string;
  craft?: number;
  team?: string;
  aggr?: number;
}

export interface CraftShape {
  L: number;
  S: number;
  B: number;
  bow: number;
  seat: number;
  deck: number;
  mark: number;
}

export interface CraftDef {
  name: string;
  top: number;
  acc: number;
  turn: number;
  stab: number;
  sh: CraftShape;
}

export interface GarageMod {
  top: number;
  acc: number;
  launch: number;
  turn: number;
  stab: number;
  calm: number;
}

export interface RivalSpec {
  top: number;
  skill: number;
  line: number;
  ease: number;
  push: number;
  grip: number;
}

export interface Ski {
  ri: number;
  ci: number;
  me: boolean;
  ai: boolean;
  name: string;
  full: string;
  num: number;
  hull: string;
  trim: string;
  craft: string;
  sh: CraftShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  v: number;
  h: number;
  z: number;
  vz: number;
  hw: number;
  air: number;
  hops: number;
  lands: number;
  land: number;
  crook: number;
  soft: number;
  rough: number;
  wakeR: number;
  wakeCd: number;
  kick: number;
  steer: number;
  steer0: number;
  lean: number;
  slip: number;
  thr: number;
  brk: number;
  rpm: number;
  surge: number;
  flow: number;
  lim: number;
  band: number;
  hold: number;
  miss: number;
  out: number;
  wrong: number;
  stuck: number;
  resc: number;
  bump: number;
  hc: number;
  beach: number;
  idx: number;
  off: number;
  lap: number;
  tn: number;
  tl: number;
  laneT: number;
  laneNow: number;
  fin: number | null;
  top: number;
  acc: number;
  launch: number;
  turn: number;
  stab: number;
  calm: number;
  skill: number;
  line: number;
  ease: number;
  push: number;
  grip: number;
  seed: number;
  trail: number[];
  trailT: number;
  cop?: boolean;
  boat?: boolean;
  base?: string;
  stamp?: boolean;
  plate?: string;
  blank?: boolean;
  cheer?: number;
  spinV?: number;
  tp?: Float32Array;
  pg?: number;
  ln?: number;
  l0?: number;
  lt?: number[];
}

export interface WorldEnv {
  t: number;
  chop: number;
  waves: number[][];
  zones: number[][];
}

export interface World {
  site: Site;
  rev: boolean;
  path: PathPt[];
  N: number;
  L: number;
  turns: TurnBuoy[];
  land: LandBlob[];
  marks: SceneryMark[];
  cps?: { name: string; idx: number }[];
  env: WorldEnv;
  skis: Ski[];
  pl: Ski;
  laps: number;
  t: number;
  go: boolean;
  finIdx?: number;
  ev?: Array<{ t: number; k: string; ri: number; v: number }>;
}

export interface PlayerInput {
  steer: number;
  dig: boolean;
  brk: number;
}

export interface PlayerCfg {
  aids: boolean;
  rate: number;
  lock: number;
  help: number;
}

export declare const DS: number;
export declare const VMAX: number;
export declare const MPH: number;
export declare const TAU: number;
export declare const FRONT: number;
export declare const BACK: number;
export declare const MISS_HOLD: number;
export declare const MISS_LIM: number;
export declare const GRAV: number;
export declare const HOP: number;
export declare const WAKE_T: number;
export declare const RACERS: RacerDef[];
export declare const RIVALS: RacerDef[];
export declare const RIDERS: RacerDef[];
export declare const RIDER_ID: string[];
export declare const CRAFTS: CraftDef[];
export declare const PARTS: { name: string; fx: number[]; cost: number[] }[];
export declare const TUNE: { name: string; lo: string; hi: string; fx: number[] }[];
export declare const NOMOD: GarageMod;
export declare const LEVELS: { name: string; pace: number }[];
export declare const SITES: Site[];
export declare const DRAG_SITE: Site;
export declare const DRAG_D: number;
export declare const DRAG_LANE: number;
export declare const TREE: number;
export declare const FT: number;

export declare function clamp(v: number, a: number, b: number): number;
export declare function angDiff(a: number, b: number): number;
export declare function hash(i: number, j: number, k: number): number;
export declare function garageMod(levels: number[] | null, setup: number[] | null, wear: number[] | null): GarageMod;
export declare function rivalSpec(p: number): RivalSpec;
export declare function waveH(x: number, y: number, t: number, waves: number[][], felt?: boolean, zones?: number[][]): number;
export declare function makeWorld(site: Site, rev?: boolean): World;
export declare function gridUp(W: World, pr: number, pc: number, pace: number, pm?: GarageMod, rm?: GarageMod, order?: number[], o?: Record<string, unknown>): Ski;
export declare function simStep(W: World, dt: number): void;
export declare function playerDrive(s: Ski, W: World, dt: number, inp: PlayerInput, cfg: PlayerCfg): void;
export declare function flowStep(s: Ski, W: World, miss?: boolean): number;
export declare function guideLine(path: PathPt[], turns: TurnBuoy[], N: number): Float32Array;
