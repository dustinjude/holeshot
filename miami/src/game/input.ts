// Thumbs, keys and pads, turned into what the craft understands (Controls). Nothing here knows about the page's look: the display asks `stick` and `grip` where the thumbs are.
import { clamp, type Controls } from '../core/types.ts';

/** thumbs: a stick under the left thumb and a throttle under the right. easy: hold a side to turn, the throttle looks after itself, both sides brake. */
export type Scheme = 'thumbs' | 'easy';
export interface Thumb { on: boolean; x: number; y: number; dx: number; dy: number }     // where it went down (points), and how far it has moved from there

const LOCK = 52, DEAD = 4;          // points of sideways travel to full lock, and before anything happens
const LEAN = 44, LEAN_DEAD = 12;    // the same up and down, for the rider's weight
const ROLL = 64, SLACK = 12;        // sliding the throttle thumb down: slack, then this far to shut, then as far again to full brake

const curve = (d: number, dead: number, full: number, power: number) => {
  const a = Math.abs(d); if (a <= dead) return 0;
  return Math.sign(d) * Math.min(1, (a - dead) / (full - dead)) ** power;
};

/** The game pads. Inside a frame that may not use them, asking is an error, and that must not stop the ride. */
const pads = () => { try { return navigator.getGamepads?.() ?? []; } catch { return []; } };

export class Input {
  scheme: Scheme = 'thumbs';
  readonly controls: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
  lookBack = 0;                     // 0 to 1
  readonly stick: Thumb = { on: false, x: 0, y: 0, dx: 0, dy: 0 };
  readonly grip: Thumb = { on: false, x: 0, y: 0, dx: 0, dy: 0 };
  used = { steer: false, throttle: false, weight: false };       // what the player has found out by now, for the first hints
  private el: HTMLElement; private ids = new Map<number, 'stick' | 'grip'>(); private sides = new Map<number, -1 | 1>(); private keys = new Set<string>(); private held = 0;

  constructor(el: HTMLElement) {
    this.el = el;
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e));
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(k, e => this.up(e));
    // Safari's long press, magnifier and page zoom would all steal the thumbs.
    for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) el.addEventListener(k, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !/^(INPUT|BUTTON|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '')) { this.keys.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => this.clear());
  }
  /** Lets go of everything: the page was left, a menu opened. */
  clear() { this.ids.clear(); this.sides.clear(); this.keys.clear(); this.stick.on = this.grip.on = false; }

  private down(e: PointerEvent) {
    const left = e.clientX < this.el.clientWidth / 2; try { this.el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    if (this.scheme === 'easy') { this.sides.set(e.pointerId, left ? -1 : 1); return; }
    const which = left ? 'stick' : 'grip', t = this[which]; if (t.on) return; // a second finger on the same side is ignored
    this.ids.set(e.pointerId, which); t.on = true; t.x = e.clientX; t.y = e.clientY; t.dx = t.dy = 0;
  }
  private move(e: PointerEvent) {
    const which = this.ids.get(e.pointerId); if (!which) return; const t = this[which]; t.dx = e.clientX - t.x; t.dy = e.clientY - t.y;
    // The resting point follows a thumb that goes past the end of its travel, so that turning back always answers at once.
    if (which === 'stick') { const o = Math.abs(t.dx) - LOCK; if (o > 0) { t.x += Math.sign(t.dx) * o; t.dx -= Math.sign(t.dx) * o; } const v = Math.abs(t.dy) - LEAN; if (v > 0) { t.y += Math.sign(t.dy) * v; t.dy -= Math.sign(t.dy) * v; } }
    else { if (t.dy < 0) { t.y += t.dy; t.dy = 0; } const o = t.dy - (SLACK + 2 * ROLL); if (o > 0) { t.y += o; t.dy -= o; } }
  }
  private up(e: PointerEvent) { this.sides.delete(e.pointerId); const which = this.ids.get(e.pointerId); if (!which) return; this.ids.delete(e.pointerId); this[which].on = false; this[which].dx = this[which].dy = 0; }

  /** Once a tick. */
  update(dt: number) {
    const c = this.controls, k = this.keys, key = (...n: string[]) => n.some(x => k.has(x)) ? 1 : 0; let steer = 0, throttle = 0, brake = 0, weight = 0, back = key('KeyC');
    if (this.scheme === 'easy') {
      const v = [...this.sides.values()], l = v.includes(-1), r = v.includes(1), want = l && r ? 0 : l ? -1 : r ? 1 : 0;
      this.held += (want - this.held) * Math.min(1, dt * (want ? 7 : 12)); steer = this.held; brake = l && r ? 1 : 0; throttle = brake ? 0 : 1 - .22 * Math.max(0, Math.abs(this.held) - .8) / .2;
    } else {
      if (this.stick.on) { steer = curve(this.stick.dx, DEAD, LOCK, 1.25); weight = -curve(this.stick.dy, LEAN_DEAD, LEAN, 1); }
      if (this.grip.on) { const d = this.grip.dy - SLACK; throttle = clamp(1 - d / ROLL, 0, 1); brake = clamp((d - ROLL) / ROLL, 0, 1); }
    }
    const ks = key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'); if (ks) steer = ks; if (key('ArrowUp', 'KeyW')) throttle = 1; if (key('ArrowDown', 'KeyS')) { brake = 1; throttle = 0; } const kw = key('ShiftLeft', 'ShiftRight') - key('Space'); if (kw) weight = kw;
    for (const p of pads()) { if (!p?.connected) continue; const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0, b = (i: number) => p.buttons[i]?.value ?? 0; if (Math.abs(ax) > .08) steer = curve(ax, .08, 1, 1.4); if (Math.abs(ay) > .2) weight = -curve(ay, .2, 1, 1); if (b(7) > .02) throttle = b(7); if (b(6) > .02) brake = b(6); if (b(3)) back = 1; }
    c.steer = steer; c.throttle = throttle; c.brake = brake; c.weight = weight; this.lookBack += (back - this.lookBack) * Math.min(1, dt * 10);
    if (Math.abs(steer) > .3) this.used.steer = true; if (throttle > .5) this.used.throttle = true; if (Math.abs(weight) > .5) this.used.weight = true;
    return c;
  }
}
