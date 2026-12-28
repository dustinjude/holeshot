// The drawings on the wall of the shed: the boards, and for every part its painted outline and the part itself, in the shapes they really have.
// Every drawing is 120 by 120 points. `.line` is the paint on the wall and `.part` the part that hangs in it; wall.css shows or hides the two.
const SVG = 'http://www.w3.org/2000/svg';
type More = Record<string, string | number>;
const el = (tag: string, more: More = {}, ...inside: Element[]) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(more)) e.setAttribute(k, String(v));
  e.append(...inside);
  return e;
};
const noise = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const f = (v: number) => v.toFixed(1);

// ---- the outlines ----
/** Paints along a closed line as a brush does: not quite straight, and thinner in places. */
function brush(points: [number, number][], seed: number) {
  const n = points.length,
    knots = 9,
    wave = (i: number) => {
      const u = (i / n) * knots,
        k = Math.floor(u),
        t = u - k,
        s = t * t * (3 - 2 * t);
      return noise(seed + (k % knots)) * (1 - s) + noise(seed + ((k + 1) % knots)) * s;
    };
  const off = points.map((_, i) => (wave(i) - 0.5) * 1.5);
  const at = (i: number, k: number): string => {
    const [x, y] = points[i % n],
      o = off[i % n] * k;
    return `${f(x + o)} ${f(y - o * 0.7)}`;
  };
  const go = (k: number) => `M${points.map((_, i) => at(i, k)).join('L')}Z`;
  return el('g', { class: 'line' }, el('path', { d: go(1), 'stroke-width': 2.6 }), el('path', { d: go(-0.8), 'stroke-width': 1.3, opacity: 0.6 }));
}
const round = (cx: number, cy: number, rx: number, ry = rx): [number, number][] =>
  Array.from({ length: 72 }, (_, i) => [cx + rx * Math.cos((i * Math.PI) / 36), cy + ry * Math.sin((i * Math.PI) / 36)]);
/** A box with round corners, wider at one end by `w0` against `w1`, as points along its edge. */
function board(cy: number, w0: number, w1: number, h: number, r0: number, r1: number): [number, number][] {
  const out: [number, number][] = [],
    y0 = cy - h / 2,
    y1 = cy + h / 2;
  const corner = (x: number, y: number, r: number, from: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = from + (i * Math.PI) / 16;
      out.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
    }
  };
  corner(60 + w0 / 2 - r0, y0 + r0, r0, -Math.PI / 2);
  corner(60 + w1 / 2 - r1, y1 - r1, r1, 0);
  corner(60 - w1 / 2 + r1, y1 - r1, r1, Math.PI / 2);
  corner(60 - w0 / 2 + r0, y0 + r0, r0, Math.PI);
  return out;
}
const closed = (p: [number, number][]) => `M${p.map(q => `${f(q[0])} ${f(q[1])}`).join('L')}Z`;

// ---- the metal ----
let made = 0;
/** Colours that change along a line, under a name of their own. */
function shade(from: [number, number, number, number], ...stops: [number, string][]) {
  const id = `w${made++}`,
    g = el(
      'linearGradient',
      { id, gradientUnits: 'userSpaceOnUse', x1: from[0], y1: from[1], x2: from[2], y2: from[3] },
      ...stops.map(([o, c]) => el('stop', { offset: o, 'stop-color': c })),
    );
  return { g, use: `url(#${id})` };
}
const nail = () => el('g', { class: 'nail' }, el('circle', { cx: 60, cy: 4.5, r: 2.6, fill: '#1a1512' }), el('circle', { cx: 59.4, cy: 3.8, r: 1.5, fill: '#d9c7a6' }));

/** An impeller from the front: four swept blades round a hub. With less pitch the blades lie flatter and cover more; with more pitch they stand steeper and one sees between them. */
function impeller(step: number) {
  const R = 47,
    H = 15,
    wide = ([96, 84, 71][step + 1] * Math.PI) / 180,
    blades: Element[] = [],
    c = 60,
    y = 61;
  const p = (r: number, a: number) => `${f(c + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - 1.25,
      lead = a + 0.62,
      tail = lead + wide;
    // The edge in front runs out in a sweep, the tip follows the ring, and the edge behind comes back under the next blade.
    const d = `M${p(H - 1, a)}C${p(H + 10, a - 0.12)} ${p(R - 14, a + 0.02)} ${p(R, lead)}A${R} ${R} 0 0 1 ${p(R, tail)}C${p(R - 13, tail - 0.5)} ${p(H + 13, tail - 0.62)} ${p(H - 1, tail - 0.5)}Z`;
    const m = lead + wide * 0.35,
      s = shade(
        [c + R * Math.cos(lead - 0.1), y + R * Math.sin(lead - 0.1), c + R * Math.cos(tail), y + R * Math.sin(tail)],
        [0, '#f3ece0'],
        [0.16, '#bdb6aa'],
        [0.55, '#7d776f'],
        [1, '#34302d'],
      );
    // What faces the lamp above is bright.
    const lit = 0.5 - 0.5 * Math.sin(m);
    blades.push(
      s.g,
      el('path', { d, fill: s.use, stroke: '#1f1b19', 'stroke-width': 0.9 }),
      el('path', { d, fill: '#ffdfae', opacity: f(lit * 0.32 + 0.02) }),
      el('path', {
        d: `M${p(H, a)}C${p(H + 10, a - 0.12)} ${p(R - 14, a + 0.02)} ${p(R - 0.6, lead)}`,
        fill: 'none',
        stroke: '#fff6e4',
        'stroke-width': 1.3,
        opacity: f(0.35 + lit * 0.6),
      }),
    );
  }
  const hub = shade([c - 6, y - H, c + 6, y + H], [0, '#efe6d6'], [0.45, '#8d867c'], [1, '#37322e']),
    bore = shade([c, y - 7, c, y + 7], [0, '#0c0a09'], [1, '#55504a']);
  // The bore has splines for the shaft.
  const teeth = Array.from({ length: 14 }, (_, i) => {
    const a = (i * Math.PI) / 7;
    return `M${p(6.2, a)}L${p(8.1, a)}`;
  }).join('');
  return [
    el('circle', { cx: c, cy: y, r: R - 0.5, fill: '#171311' }),
    ...blades,
    hub.g,
    el('circle', { cx: c, cy: y, r: H, fill: hub.use, stroke: '#211d1a', 'stroke-width': 0.8 }),
    bore.g,
    el('circle', { cx: c, cy: y, r: 8.2, fill: bore.use }),
    el('path', { d: teeth, stroke: '#a59d90', 'stroke-width': 1.3, fill: 'none' }),
  ];
}
/** A wear ring, turned a little to the side: a plain sleeve, polished inside where the impeller runs. */
function sleeve() {
  const back = 9,
    rx = 42,
    ry = 47,
    x = 55,
    y = 60,
    out = shade([x, y - ry, x, y + ry], [0, '#f2eadc'], [0.3, '#a49c90'], [0.62, '#5f5952'], [1, '#2c2825']),
    inside = shade([x - rx, y - ry, x + rx, y + ry], [0, '#2a2522'], [0.42, '#6d665e'], [0.6, '#e6dccb'], [0.7, '#8b8379'], [1, '#c9beae']);
  const face = shade([x - rx, y - ry, x + rx, y + ry], [0, '#fff4df'], [0.5, '#b0a89c'], [1, '#58524c']);
  return [
    out.g,
    inside.g,
    face.g,
    el('path', { d: `M${x} ${y - ry}L${x + back} ${y - ry}A${rx} ${ry} 0 0 1 ${x + back} ${y + ry}L${x} ${y + ry}Z`, fill: out.use }),
    el('ellipse', { cx: x, cy: y, rx, ry, fill: face.use, stroke: '#1f1b19', 'stroke-width': 0.8 }),
    el('ellipse', { cx: x + 0.8, cy: y, rx: rx - 5.4, ry: ry - 5.4, fill: inside.use }),
    el('path', {
      d: `M${f(x + back - rx + 7)} ${y - 18}A${rx - 6} ${ry - 6} 0 0 0 ${f(x + back - rx + 7)} ${y + 18}`,
      fill: 'none',
      stroke: '#171311',
      'stroke-width': 1,
      opacity: 0.5,
    }),
    el('ellipse', { cx: x + back * 0.62, cy: y, rx: rx - 11, ry: ry - 7.5, fill: '#1c1512', opacity: 0.93 }),
  ];
}
/** A ride plate from below, bow end up: flat metal with grooves along it and its bolts. */
const LONG = [80, 96, 112];
function plate(step: number) {
  const h = LONG[step + 1],
    top = 60 - h / 2 + 2,
    m = shade([22, top, 98, top + h], [0, '#efe6d8'], [0.25, '#b3aca1'], [0.6, '#827b73'], [1, '#403b37']),
    parts: Element[] = [m.g, el('path', { d: closed(board(62, 62, 54, h - 4, 11, 5)), fill: m.use, stroke: '#1f1b19', 'stroke-width': 0.9 })];
  for (const x of [44, 52, 60, 68, 76])
    parts.push(
      el('path', { d: `M${x} ${f(top + 15)}V${f(top + h - 13)}`, stroke: '#4a4540', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      el('path', { d: `M${x + 1.5} ${f(top + 15)}V${f(top + h - 13)}`, stroke: '#fff3dd', 'stroke-width': 0.7, opacity: 0.55 }),
    );
  for (const [x, y] of [
    [36, top + 11],
    [84, top + 11],
    [36.5, top + h * 0.5],
    [83.5, top + h * 0.5],
    [38.5, top + h - 13],
    [81.5, top + h - 13],
  ])
    parts.push(el('circle', { cx: x, cy: y, r: 2.9, fill: '#2a2522' }), el('circle', { cx: x, cy: y - 0.4, r: 1.7, fill: '#9c948a' }));
  return parts;
}
/** The back of the hull from the side, drawn in chalk, with the sponson bolted on at one of three heights. */
function sponson(step: number) {
  const y = 60 + step * 11,
    line = (d: string, w = 1.8, o = 0.85) => el('path', { d, 'stroke-width': w, opacity: o });
  const fin = shade([0, y - 8, 0, y + 8], [0, '#6b655f'], [0.25, '#2f2b29'], [1, '#121010']),
    holes = [38, 78].flatMap(x => [49, 60, 71].map(v => el('circle', { cx: x, cy: v, r: 1.7, class: 'hole' })));
  return [
    el(
      'g',
      { class: 'line chalk' },
      line('M4 26C30 24 70 24 104 22L110 30L108 78'),
      line('M4 40C34 41 72 40 109 38', 1.3, 0.6),
      line('M4 88C36 90 74 88 108 78', 2.2),
      line('M4 102C34 103 66 100 92 84', 1.3, 0.5),
    ),
    ...holes,
    el(
      'g',
      { class: 'part' },
      fin.g,
      el('path', {
        d: `M12 ${y + 4}C16 ${y - 5} 26 ${y - 7} 38 ${y - 7}H92Q99 ${y - 7} 99 ${y}V${y + 5}Q99 ${y + 8} 95 ${y + 8}H20Q11 ${y + 8} 12 ${y + 4}Z`,
        fill: fin.use,
        stroke: '#0b0909',
        'stroke-width': 0.8,
      }),
      el('path', { d: `M20 ${y - 3}C26 ${y - 5.6} 32 ${y - 6} 40 ${y - 6}H92`, stroke: '#ffe6bd', 'stroke-width': 1, opacity: 0.7, fill: 'none' }),
      ...[38, 78].map(x => el('circle', { cx: x, cy: y, r: 2.6, fill: '#b9b0a3', stroke: '#1a1614', 'stroke-width': 0.8 })),
    ),
  ];
}
/** The drawing for a key of the wall. */
export function shape(key: string) {
  const [, kind, n] = /^([a-z]+)(-?\d)?$/.exec(key) ?? [],
    step = Number(n ?? 0),
    inside: Element[] = [];
  const part = (...l: Element[]) => el('g', { class: 'part' }, ...l);
  if (kind === 'wheel') inside.push(brush(round(60, 61, 53), 3 + step), part(...impeller(step)), nail());
  if (kind === 'ring') inside.push(brush([...round(60, 60, 52, 53)], 9), part(...sleeve()), nail());
  if (kind === 'plate') inside.push(brush(board(62, 74, 66, Math.min(114, LONG[step + 1] + 8), 16, 9), 14 + step), part(...plate(step)), nail());
  if (kind === 'spon') inside.push(...sponson(step));
  return el('svg', { viewBox: '-3 -3 126 126', 'aria-hidden': 'true' }, ...inside);
}

// ---- the boards ----
/** Paints old boards, upright, with the light of one lamp above them: warm and strong at the top, and gone in the corners. The canvas is stretched over the whole screen. */
export function wood(c: HTMLCanvasElement) {
  const wide = innerWidth > innerHeight,
    w = (c.width = wide ? 840 : 440),
    h = (c.height = wide ? 400 : 900),
    g = c.getContext('2d')!,
    im = g.createImageData(w, h),
    D = im.data,
    B = wide ? 105 : 88;
  const lattice = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) lattice[i] = noise(i * 0.731 + 5);
  const value = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v),
      L = (a: number, b: number) => lattice[((b & 255) << 8) | (a & 255)];
    return (L(i, j) * (1 - s) + L(i + 1, j) * s) * (1 - t) + (L(i, j + 1) * (1 - s) + L(i + 1, j + 1) * s) * t;
  };
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k += 4) {
      const b = Math.floor(x / B),
        u = x - b * B,
        tone = 0.82 + 0.3 * noise(b * 7.3 + 1),
        off = b * 37.7;
      const sway = value(x * 0.02 + off, y * 0.006) * 26,
        grain = value((u + sway) * 0.55 + off, y * 0.012 + off),
        fine = value((u + sway) * 1.9 + off, y * 0.03);
      // Two knots on some of the boards, with the grain running round them.
      let knot = 0;
      for (let i = 0; i < 2; i++) {
        const kx = 20 + noise(b * 3 + i) * (B - 40),
          ky = noise(b * 5 + i * 9) * h,
          d = Math.hypot((u - kx) / 7, (y - ky) / 11);
        if (noise(b + i * 4) > 0.45) knot = Math.max(knot, d < 1 ? 0.55 : d < 3 ? ((0.22 * (3 - d)) / 2) * (1 + Math.sin(d * 14)) : 0);
      }
      let v = tone * (0.62 + 0.5 * grain + 0.16 * fine) * (1 - knot);
      const seam = Math.min(u, B - u);
      if (seam < 1.6) v *= 0.22;
      else if (u < 3.2) v *= 1.22;
      else if (B - u < 7) v *= 0.8 + seam * 0.028;
      // The lamp hangs in front of the wall, just above the picture.
      const dx = (x / w - 0.5) * (wide ? 2.1 : 1),
        dy = (y / h + 0.06) * (wide ? 0.95 : 1.75),
        light = 0.1 + 1.05 / (1 + 3.1 * (dx * dx * 2.1 + dy * dy)) - Math.max(0, 0.14 - dy) * 1.2,
        e = Math.max(0.05, light) * v,
        dust = (lattice[(k >> 2) & 65535] - 0.5) * 3;
      D[k] = 158 * e + dust;
      D[k + 1] = 104 * e * (0.93 + 0.07 * light) + dust;
      D[k + 2] = 64 * e * (0.86 + 0.14 * light) + 3 + dust;
      D[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
}
