// The card after a run down the strip: one number, what it was, and under it two lines that show where the difference came from. It lies over the ride and goes by itself.
// The upper line is the speed, this run in yellow over the last one in grey. The lower one is how far ahead of the last run he was, in ski lengths.
import './card.css';
import { make } from './make.ts';
import { type Card } from '../game/bay.ts';
import { type Pull } from '../game/save.ts';

const LENGTH = 3.32; // a ski, metres
const W = 344,
  SPEED = 62,
  GAP = 54; // the drawing, in points: how wide, and how high each of the two is
const SVG = 'http://www.w3.org/2000/svg';
const draw = (tag: string, more: Record<string, string | number>) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(more)) e.setAttribute(k, String(v));
  return e;
};
/** A value that was noted every tenth of a second, at any moment. */
const at = (list: number[], t: number) => {
  const i = Math.min(list.length - 2, Math.max(0, Math.floor(t * 10))),
    u = t * 10 - i;
  return list[i] + (list[i + 1] - list[i]) * u;
};
const end = (p: Pull) => (p.far.length - 1) / 10;
/** When this run passed 20 mph. */
const twenty = (p: Pull) => {
  const i = p.mph.findIndex(v => v >= 20);
  return i <= 0 ? 0 : (i - 1 + (20 - p.mph[i - 1]) / (p.mph[i] - p.mph[i - 1])) / 10;
};
const path = (list: [number, number][]) => list.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

export class CardPanel {
  readonly el = make('div', { id: 'pull', className: 'off', role: 'status' });

  show(c: Card | null) {
    this.el.classList.toggle('off', !c);
    if (!c) return;
    const top = make('div', { className: 'top' }, make('b', {}, c.big), make('span', {}, c.small));
    this.el.replaceChildren(top, make('p', {}, c.what));
    this.el.append(this.lines(c.now, c.before));
  }
  private lines(now: Pull, before: Pull | null) {
    const T = Math.max(0.1, end(now)),
      most = Math.max(...now.mph, ...(before?.mph ?? [])),
      x = (t: number) => (t / T) * W,
      y = (v: number) => SPEED - (v / most) * (SPEED - 4);
    const svg = draw('svg', { viewBox: `0 0 ${W} ${before ? SPEED + GAP : SPEED}`, 'aria-hidden': 'true' });
    // A run from out on the bay begins at 20 mph, so the two are laid over each other where both were that fast.
    const late = before && before.mph[0] > 15 ? twenty(now) : 0,
      base = at(now.far, late);
    const line = (p: Pull, off: number) => path(p.mph.map((v, i): [number, number] => [x(i / 10 + off), y(v)]).filter(q => q[0] <= W + 0.1));
    if (before) svg.append(draw('path', { class: 'was', d: line(before, late) }));
    svg.append(draw('path', { class: 'now', d: line(now, 0) }));
    if (!before) return svg;
    const over = Math.min(T, late + end(before)),
      gap: [number, number][] = [];
    for (let t = late; t <= over + 1e-6; t += 0.1) gap.push([t, (at(now.far, t) - base - at(before.far, t - late)) / LENGTH]);
    const last = gap[gap.length - 1]?.[1] ?? 0,
      big = Math.max(3, ...gap.map(g => Math.abs(g[1]))),
      up = last >= 0;
    // The line where both are level is low when he was ahead and high when he was behind, so that the band has room, and the words stand on its other side.
    const zero = SPEED + (up ? GAP - 6 : 8),
      high = GAP - 24,
      word = `${last < -0.05 ? '−' : last > 0.05 ? '+' : ''}${Math.abs(last).toFixed(1)} lengths`;
    const edge = gap.map(([t, l]): [number, number] => [x(t), Math.min(SPEED + GAP, zero - (l / big) * high)]);
    if (edge.length > 1)
      svg.append(draw('path', { class: up ? 'ahead' : 'behind', d: `${path(edge)}L${edge[edge.length - 1][0].toFixed(1)} ${zero}L${edge[0][0].toFixed(1)} ${zero}Z` }));
    svg.append(draw('path', { class: 'level', d: `M0 ${zero}H${W}` }));
    const t = draw('text', up ? { x: 0, y: zero - 20 } : { x: 0, y: zero + 32 });
    t.textContent = word;
    svg.append(t);
    return svg;
  }
}
