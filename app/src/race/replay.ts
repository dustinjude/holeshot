// Deterministic 120 Hz input recorder & spatial Pin report submitter (/api/pin).
// Stores lossless change-encoded 120 Hz inputs [tick, steerQ, brkQ, dig, taps]
// alongside rolling 30s telemetry snapshots so tools/next/replay.mjs reproduces
// the exact same race state and finishing time from any saved report code (R-XXXX).
import type { PlayerInput } from './core.generated.js';
import type { RaceConfig, RaceSession } from './session.ts';

export const BUILD_VERSION = 'next-step0-20261205';

export type InputTransition = [tick: number, steerQ: number, brkQ: number, dig: 0 | 1, taps: number];

export interface ReplaySnapshot {
  t: number;
  tick: number;
  mode: string;
  x: number;
  y: number;
  v: number;
  h: number;
  lap: number;
  idx: number;
  place: number;
  flow: number;
  fps: number;
  draws: number;
}

export interface PinRaceCfg {
  app: 'next';
  build: string;
  siteId: string;
  rev: boolean;
  riderIdx: number;
  craftIdx: number;
  diff: string;
  pace: number;
  aids: boolean;
  feel: string;
  ctrl: string;
  seed: number;
  endTick: number;
}

export interface PinPayload {
  app: 'next';
  note: string;
  tag: string;
  screen: { x: number; y: number; nx: number; ny: number; w: number; h: number };
  world: { x: number; y: number; z: number } | null;
  snap: {
    kind: 'race-next';
    build: string;
    site: string;
    mode: string;
    t: number;
    tick: number;
    place: number;
    lap: number;
    mph: number;
    fps: number;
    draws: number;
  };
  raceCfg: PinRaceCfg;
  replay30s: ReplaySnapshot[];
  inputs30s: InputTransition[];
  thumb: string;
}

export class ReplayRecorder {
  private transitions: InputTransition[] = [];
  private snapshots: ReplaySnapshot[] = [];
  private lastKey = '';
  private lastSnapT = -99;

  public reset(): void {
    this.transitions = [];
    this.snapshots = [];
    this.lastKey = '';
    this.lastSnapT = -99;
  }

  public recordStep(session: RaceSession, inp: PlayerInput, fps: number, draws: number): void {
    const steerQ = Math.round(inp.steer * 1000);
    const brkQ = Math.round(inp.brk * 1000);
    const dig: 0 | 1 = inp.dig ? 1 : 0;
    const taps = session.taps;
    const key = `${steerQ}|${brkQ}|${dig}|${taps}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.transitions.push([session.tick, steerQ, brkQ, dig, taps]);
      if (this.transitions.length > 1800) {
        this.transitions.shift();
      }
    }

    if (session.clock - this.lastSnapT >= 0.5) {
      this.lastSnapT = session.clock;
      const pl = session.pl;
      this.snapshots.push({
        t: +session.wd.t.toFixed(3),
        tick: session.tick,
        mode: session.mode,
        x: +pl.x.toFixed(2),
        y: +pl.y.toFixed(2),
        v: +pl.v.toFixed(2),
        h: +pl.h.toFixed(4),
        lap: pl.lap,
        idx: pl.idx,
        place: session.place(),
        flow: pl.flow,
        fps: Math.round(fps),
        draws,
      });
      if (this.snapshots.length > 64) this.snapshots.shift();
    }
  }

  public buildPayload(
    session: RaceSession,
    opts: {
      note: string;
      tag: string;
      screen: { x: number; y: number; nx: number; ny: number; w: number; h: number };
      world: { x: number; y: number; z: number } | null;
      fps: number;
      draws: number;
      thumb: string;
    }
  ): PinPayload {
    const c: RaceConfig = session.cfg;
    return {
      app: 'next',
      note: opts.note,
      tag: opts.tag,
      screen: opts.screen,
      world: opts.world,
      snap: {
        kind: 'race-next',
        build: BUILD_VERSION,
        site: c.siteId,
        mode: session.mode,
        t: +session.wd.t.toFixed(3),
        tick: session.tick,
        place: session.place(),
        lap: session.pl.lap + 1,
        mph: session.mph(),
        fps: Math.round(opts.fps),
        draws: opts.draws,
      },
      raceCfg: {
        app: 'next',
        build: BUILD_VERSION,
        siteId: c.siteId,
        rev: c.rev,
        riderIdx: c.riderIdx,
        craftIdx: c.craftIdx,
        diff: c.diff,
        pace: +session.racePace.toFixed(4),
        aids: c.aids,
        feel: c.feel,
        ctrl: c.ctrl,
        seed: c.seed,
        endTick: session.tick,
      },
      replay30s: this.snapshots.slice(-64),
      inputs30s: this.transitions.slice(),
      thumb: opts.thumb,
    };
  }

  public async submit(payload: PinPayload): Promise<{ ok: boolean; id?: string; url?: string; error?: string }> {
    try {
      const res = await fetch('/api/pin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: j.error || `HTTP ${res.status}` };
      return { ok: true, id: j.id, url: j.url };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'network error' };
    }
  }
}

export class ReplayPlayer {
  private transitions: InputTransition[];
  private cursor = 0;
  private cur: PlayerInput = { steer: 0, brk: 0, dig: true };
  private curTaps = 0;
  public readonly endTick: number;

  constructor(transitions: InputTransition[], endTick: number) {
    this.transitions = transitions.slice().sort((a, b) => a[0] - b[0]);
    this.endTick = endTick;
  }

  public sample(nextTick: number, session: RaceSession): PlayerInput {
    while (this.cursor < this.transitions.length && this.transitions[this.cursor][0] <= nextTick) {
      const [, steerQ, brkQ, dig, taps] = this.transitions[this.cursor++];
      this.cur = { steer: steerQ / 1000, brk: brkQ / 1000, dig: dig === 1 };
      while (this.curTaps < taps) {
        session.registerTap();
        this.curTaps++;
      }
    }
    return this.cur;
  }
}
