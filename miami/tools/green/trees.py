# Builds every plant: three palms (royal, coconut, cabbage) in three shapes each, two broad trees, two mangroves, a mound and a hedge. Each has a near version with
# modelled fronds, a middle one, and a far one that is a photograph of the near one from four sides. Leaves come from leaves.py, bark from Poly Haven (palm_bark,
# palm_tree_bark, bark_brown_02, all CC0).
#   python trees.py <work folder> <folder with the bark pictures> <public/green>      (Blender as a Python module, numpy, and Pillow through pack.py afterwards)
import sys, math, json, os
import numpy as np
W, BARK, OUT = sys.argv[1:4]
S = 2048.
TILE = dict(royal=(0, 0, 1024, 256), coco=(0, 256, 1024, 256), fan=(1024, 0, 512, 512), mangrove=(1536, 0, 512, 512), broad=(0, 512, 512, 512), grape=(512, 512, 512, 512), bloom=(1024, 512, 512, 512),
            t_royal=(1536, 512, 256, 256), t_coco=(1792, 512, 256, 256), t_sabal=(1536, 768, 256, 256), t_bark=(1792, 768, 256, 256))
PLAIN, DEAD, SHAFT, NUT, STALK = range(5)      # what the picture's colour is turned into; the shader has the same list
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def uv(tile, a, b, pad=3.):
    """a, b from 0 to 1 across the tile (b downward in the picture)."""
    x, y, w, h = TILE[tile]; return np.stack([(x + pad + np.asarray(a) * (w - 2 * pad)) / S, (y + pad + np.asarray(b) * (h - 2 * pad)) / S], -1)

class Mesh:
    def __init__(s): s.p = []; s.n = []; s.u = []; s.e = []; s.k = []; s.i = []; s.c = 0
    def grid(s, P, N, U, along, phase, ao, tone, thin):
        """A sheet of points (rows, columns). `along` runs 0 at the root to 1 at the tip of a frond, `thin` is how much light comes through."""
        r, c = P.shape[:2]; one = np.ones((r, c)); s.p.append(P.reshape(-1, 3)); s.n.append(norm(N).reshape(-1, 3)); s.u.append(U.reshape(-1, 2)); s.e.append(np.stack([along * one, phase * one, ao * one], -1).reshape(-1, 3)); s.k.append(np.stack([tone * one, thin * one], -1).reshape(-1, 2))
        a = np.arange((r - 1) * c).reshape(r - 1, c)[:, :-1].ravel() + s.c; s.i.append(np.stack([a, a + c, a + c + 1, a, a + c + 1, a + 1], -1).ravel()); s.c += r * c
    def quad(s, at, x, y, n, tile, along=.5, phase=0., ao=1., tone=0, thin=1., turn=0, bow=0.):
        """A square card of leaves, half sizes x and y as vectors, shaded as if it faced n."""
        q = np.array([[at - x - y, at + x - y], [at - x + y, at + x + y]]); a = np.array([[0., 1], [0, 1]]); b = np.array([[1., 1], [0, 0]])
        for _ in range(turn): a, b = b, 1 - a
        nn = norm(np.asarray(n) + .35 * (q - at) / max(np.linalg.norm(x), 1e-6)); s.grid(q, nn, uv(tile, a, b), along, phase, ao, tone, thin)
    def tube(s, path, rad, sides, tile, tone=0, rep=None, ao=1., cap=False, along=0., phase=0., flip=True):
        path = np.asarray(path, float); rad = np.asarray(rad, float); T = norm(np.gradient(path, axis=0)); ref = np.array([1., 0, 0]) if abs(T[0][0]) < .8 else np.array([0, 0, 1.]); X = norm(np.cross(T, ref)); Y = np.cross(X, T); a = np.linspace(0, 2 * np.pi, sides + 1); d = X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]; P = path[:, None] + d * rad[:, None, None]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))] / (rep or 1.2); m = lambda t: 1 - np.abs((t % 2) - 1); aa = m(a / np.pi) if flip else a / (2 * np.pi); ao = np.broadcast_to(np.asarray(ao, float).reshape(-1, 1), (len(path), 1))
        for i in range(len(path) - 1): # a tile a piece, turned over every other time, so there are no seams
            l0, l1 = L[i], L[i + 1]; k = math.floor(l0 + 1e-6); v0, v1 = l0 - k, min(1., l1 - k); (v0, v1) = (v0, v1) if k % 2 == 0 else (1 - v0, 1 - v1); s.grid(P[i:i + 2], d[i:i + 2], uv(tile, np.stack([aa, aa]), np.stack([np.full_like(aa, v0), np.full_like(aa, v1)])), along, phase, ao[i:i + 2], tone, 0.)
    def ball(s, at, r, tile, n=(5, 7), ao=1., tone=0, thin=0., rep=1., bump=0., rng=None, low=None):
        at = np.asarray(at, float); r = np.broadcast_to(np.asarray(r, float), (3,)); t = np.linspace(0, np.pi, n[0]); a = np.linspace(0, 2 * np.pi, n[1]); d = np.stack([np.sin(t)[:, None] * np.cos(a)[None], np.cos(t)[:, None] * np.ones((1, n[1])), np.sin(t)[:, None] * np.sin(a)[None]], -1); k = np.ones(n) if rng is None else 1 + bump * rng.normal(0, 1, n); k[:, -1] = k[:, 0]; k[0] = k[0, 0]; k[-1] = k[-1, 0]; P = at + d * r * k[..., None]
        if low is not None: P[..., 1] = np.maximum(P[..., 1], low)
        m = lambda q: 1 - np.abs((q % 2) - 1); s.grid(P, d / r, uv(tile, .2 + .6 * m(a[None] / np.pi * rep * np.ones((n[0], 1))), .2 + .6 * m(t[:, None] / np.pi * rep * np.ones((1, n[1])))), .5, 0., ao, tone, thin)
    def out(s): return [np.concatenate(q) for q in (s.p, s.n, s.u, s.e, s.k, s.i)]

# --- palms
def trunk(rng, H, lean, bow, r0, r1, seg, foot=1.35, belly=0.):
    """The line of a trunk that starts out leaning and straightens up, and how thick it is."""
    t = np.linspace(0, 1, seg + 1) ** (.85 if seg > 6 else 1); a = rng.uniform(0, .3); off = lean * (t * (1 + bow) - bow * t ** 2.2) ; side = .05 * H * lean / max(lean, 1.) * np.sin(t * 3.); p = np.stack([off, t * H, side], -1); r = r0 + (r1 - r0) * t; r = r * (1 + (foot - 1) * np.exp(-t * H / .45)) * (1 + belly * np.exp(-((t - .5) / .25) ** 2)); return p, r

def frond(m, rng, root, az, e0, bend, L, wide, tile, segs, fold, phase, tone=0, ao0=.5, low=1., layers=1, sway=0., twist=0., half=1, centre=None):
    """A feather frond: leaves its root at a steep angle and bends over; the leaflets make a V that hangs at its rim. fold = (inner, outer) angles in degrees."""
    s = np.linspace(0, 1, segs + 1); e = np.radians(e0 - bend * s ** 1.25); A = az + sway * s ** 2; T = np.stack([np.cos(e) * np.cos(A), np.sin(e), np.cos(e) * np.sin(A)], -1); P = root + np.concatenate([[np.zeros(3)], np.cumsum((T[1:] + T[:-1]) / 2 * (L / segs), 0)]); side = np.stack([-np.sin(A), np.zeros_like(A), np.cos(A)], -1); up = norm(np.cross(side, T)); up *= np.where((np.cos(e) >= 0)[:, None], 1, 1)
    up = np.where((up[:, 1:2] < 0) & (e[:, None] > -1.5), -up, up); tw = twist * s; X = side * np.cos(tw)[:, None] + up * np.sin(tw)[:, None]; Y = up * np.cos(tw)[:, None] - side * np.sin(tw)[:, None]
    for l in range(layers):
        A1, A2 = [math.radians(f - (34 if l else 0)) for f in fold]; wd = wide * (1 - .12 * l); ks = [-1, -.5, 0, .5, 1] if half == 2 else [-1, 0, 1]; C = []; NN = []
        for k in ks:
            q = abs(k); g = math.copysign(1, k) if k else 0
            if half == 2: ox, oy, an = (0, 0, 0) if q == 0 else (math.cos(A1) * .5, math.sin(A1) * .5, A1) if q == .5 else (math.cos(A1) * .5 + math.cos(A2) * .5, math.sin(A1) * .5 + math.sin(A2) * .5, A2)
            else: an = (A1 + A2) / 2; ox, oy = (0, 0) if q == 0 else (math.cos(an), math.sin(an)); an = an if q else 0
            C.append(P + X * (g * ox * wd) + Y * (oy * wd)); NN.append(Y * math.cos(an) - X * (g * math.sin(an)))
        G = np.stack(C, 1); N = np.stack(NN, 1); out = norm(G - (centre if centre is not None else root)); N = norm(N + .45 * out * [1, .6, 1]); a = np.repeat(s[:, None], len(ks), 1); b = np.repeat((np.array(ks)[None] + 1) / 2, segs + 1, 0)
        if l: a = np.clip(a * .97 + .015, 0, 1)
        ao = (ao0 + (1 - ao0) * np.clip(s * 1.6, 0, 1))[:, None] * low * (.86 if l else 1); m.grid(G, N, uv(tile, a, b), a, phase, ao, tone, 1. if tone == 0 else .35)
    return P

def shape_palm(kind, v, near):
    rng = np.random.default_rng({'royal': 100, 'coco': 200, 'sabal': 300}[kind] + v); m = Mesh(); q = 1 if near else 0
    if kind == 'royal':
        H = [13.5, 11., 15.5][v]; p, r = trunk(rng, H, [.1, .25, .15][v], .3, .27, .19, 9 if near else 3, 1.3, .16); m.tube(p, r, 12 if near else 5, 't_royal', rep=1.6, ao=np.interp(p[:, 1] / H, [0, .02, .9, 1], [.6, 1, 1, .75]))
        top = p[-1]; sh = 1.9; m.tube([top, top + [0, .25, 0], top + [0, sh * .6, 0], top + [0, sh, 0]] if near else [top, top + [0, sh, 0]], [.2, .245, .19, .1] if near else [.24, .11], 10 if near else 4, 't_royal', tone=SHAFT, rep=1.9, ao=[.8, .9, .8, .5] if near else [.85, .55]); c = top + [0, sh, 0]; n = [17, 15, 18][v]
        for i in range(n):
            g = i / (n - 1); az = i * 2.39996 + rng.normal(0, .12); e0 = 82 - 82 * g ** .85 + rng.normal(0, 4); frond(m, rng, c - [0, .25 * g, 0] + .1 * np.array([math.cos(az), 0, math.sin(az)]), az, e0, rng.uniform(52, 78) * (.55 + .5 * g), rng.uniform(3.5, 4.1) * (1 - .15 * (g < .12)), .84, 'royal', 7 if near else 3, (34, 14), rng.random(), ao0=.45, low=1 - .22 * g, layers=2 if near else 1, sway=rng.normal(0, .18), twist=rng.normal(0, .35), half=2 if near else 1, centre=c)
        if near:
            for a in (rng.random() * 6, rng.random() * 6): d = np.array([math.cos(a), 0, math.sin(a)]); m.quad(top + d * .55 + [0, -.15, 0], np.cross(d, [0, 1, 0]) * .5, np.array([0, .55, 0]) + d * .3, d, 'mangrove', ao=.8, tone=STALK, thin=.4)
    elif kind == 'coco':
        H = [9.5, 11.5, 7.6][v]; lean = [2.6, 1.4, 3.6][v]; p, r = trunk(rng, H, lean, [.75, .9, .6][v], .165, .115, 11 if near else 4, 1.9); m.tube(p, r, 10 if near else 4, 't_coco', rep=.95, ao=np.interp(p[:, 1] / H, [0, .03, .88, 1], [.55, 1, 1, .5])); c = p[-1] + [0, .1, 0]; n = [27, 28, 25][v]
        for i in range(n):
            g = i / (n - 1); az = i * 2.39996 + rng.normal(0, .15); e0 = 78 - 86 * g ** .85 + rng.normal(0, 6); frond(m, rng, c + .1 * np.array([math.cos(az), -g, math.sin(az)]), az, e0, rng.uniform(48, 78) * (.7 + .3 * g), rng.uniform(4.3, 5.1) * (1 - .2 * (g < .1)), .92, 'coco', 7 if near else 3, (20, -34 - 28 * g), rng.random(), ao0=.4, low=1 - .3 * g, sway=rng.normal(0, .22), twist=rng.normal(0, .5), half=2 if near else 1, centre=c)
        for i in range([2, 1, 3][v] if near else 1): az = rng.random() * 6.3; frond(m, rng, c + .15 * np.array([math.cos(az), -1.4, math.sin(az)]), az, -42 - 18 * rng.random(), 40, 3.7, .7, 'coco', 5 if near else 2, (-20, -60), rng.random(), tone=DEAD, ao0=.4, low=.8, half=1, centre=c)
        if near:
            for i in range([9, 7, 10][v]): az = rng.random() * 6.3; m.ball(c + [math.cos(az) * .27, -.32 - .3 * rng.random(), math.sin(az) * .27], [.12, .145, .12], 't_royal', (4, 6), ao=.62, tone=NUT)
    else:
        H = [6.8, 8.8, 5.2][v]; p, r = trunk(rng, H, [.5, .9, .3][v], .4, .2, .185, 8 if near else 3, 1.25); m.tube(p, r * (1 + .12 * np.sin(np.arange(len(r)) * 2.1)), 9 if near else 4, 't_sabal', rep=.8, ao=np.interp(p[:, 1] / H, [0, .03, .8, 1], [.6, 1, .9, .4])); c = p[-1] + [0, .15, 0]; n = [36, 38, 33][v] if near else 22
        for i in range(n + ([5, 7, 4][v] if near else 3)):
            dead = i >= n; g = i / (n - 1) if not dead else 1.; az = i * 2.39996 + rng.normal(0, .2); e0 = (86 - 112 * g ** .85 if not dead else -62 - 14 * rng.random()) + rng.normal(0, 5); pet = rng.uniform(.95, 1.3) * (.5 if i % 5 == 2 else 1) * (1 - .25 * (g < .1)) * (.75 if dead else 1); d = np.array([math.cos(math.radians(e0)) * math.cos(az), math.sin(math.radians(e0)), math.cos(math.radians(e0)) * math.sin(az)]); side = np.array([-math.sin(az), 0, math.cos(az)]); up = norm(np.cross(side, d)); up = -up if up[1] < 0 and e0 > -80 else up; pit = 0 if dead else math.radians(rng.uniform(8, 34)); rl = rng.normal(0, .25 if dead else .62); at = c + d * .12; hub = at + d * pet; d0 = d; side0 = side; d = d * math.cos(pit) - up * math.sin(pit); up = norm(up * math.cos(pit) + d0 * math.sin(pit)); side = side0 * math.cos(rl) + up * math.sin(rl); up = up * math.cos(rl) - side0 * math.sin(rl); ph = rng.random(); tone = DEAD if dead else 0
            if near: m.grid(np.array([[at - side0 * .025, at + side0 * .025], [hub - side * .016, hub + side * .016]]), np.array([[up, up], [up, up]]), uv('fan', np.array([[.02, .02], [.3, .3]]), np.array([[.49, .51], [.49, .51]])), np.array([[0, 0], [.55, .55]]), ph, .5, tone if dead else 0, .2)
            sc = rng.uniform(.86, 1.02) * (.8 if dead else 1); nu, nv = (5, 5) if near else (3, 3); x = np.linspace(-.7, 1.46, nu); y = np.linspace(-1.08, 1.08, nv); XX, YY = np.meshgrid(x, y, indexing='ij'); cup = .22 if not dead else .75; droop = (.16 + .1 * g) if not dead else .02; fr = np.hypot(XX, YY); Z = cup * np.abs(YY) * np.exp(-fr * .4) - droop * fr ** 2
            G = hub + (XX[..., None] * d + YY[..., None] * side + Z[..., None] * up) * sc; out = norm(G - c); gx = np.gradient(G, axis=0); gy = np.gradient(G, axis=1); N = norm(np.cross(gy, gx)); N = np.where((N @ up)[..., None] < 0, -N, N); m.grid(G, norm(N + .6 * out), uv('fan', (XX + .7) / 2.16, 1 - (YY + 1.08) / 2.16), np.clip(.55 + .3 * fr, 0, 1), ph, np.clip(.5 + .42 * fr, 0, 1) * (1 - .3 * g), tone, .9 if not dead else .3)
    return m

# --- broad trees, mangroves, mounds, hedges: a dark core that stops the eye, and sprays of leaves facing out over it
def leafy(m, rng, blobs, tile, n, size, thin=.8, low=None, core=.72, tilt=.55, tone=0, corebits=(5, 8), under=.45, dark=.3):
    w = np.array([b[1][0] * b[1][2] + b[1][1] * b[1][0] for b in blobs]); w = w / w.sum(); all_ = np.mean([b[0] for b in blobs], 0); lo = min(b[0][1] - b[1][1] for b in blobs); hi = max(b[0][1] + b[1][1] for b in blobs)
    for at, r in blobs: m.ball(at, np.array(r) * core, tile, corebits, ao=dark, tone=tone, bump=.05, rng=rng, rep=2, low=low)
    made = 0; tries = 0
    while made < n and tries < n * 30:
        tries += 1; k = rng.choice(len(blobs), p=w); at, r = blobs[k]; at = np.array(at, float); r = np.array(r, float); y = rng.uniform(-under, 1); a = rng.random() * 6.2832; c = math.sqrt(1 - y * y); d = np.array([c * math.cos(a), y, c * math.sin(a)]); P = at + d * r * rng.uniform(.82, 1.02)
        if any(j != k and np.sum(((P - np.array(b[0])) / (np.array(b[1]) * .8)) ** 2) < 1 for j, b in enumerate(blobs)): continue
        if low is not None and P[1] < low + size * .3: continue
        N = norm(d / r); f = norm(N + rng.normal(0, tilt, 3)); x = norm(np.cross(f, [0, 1, 0] if abs(f[1]) < .9 else [1, 0, 0])); y_ = np.cross(x, f); t = rng.uniform(-.6, .6); x, y_ = x * math.cos(t) + y_ * math.sin(t), y_ * math.cos(t) - x * math.sin(t); z = size * rng.uniform(.75, 1.15) / 2; h = (P[1] - lo) / (hi - lo); m.quad(P, x * z, y_ * z, norm(N + .5 * norm(P - all_)), tile, along=.35, phase=rng.random(), ao=(.5 + .5 * h) * (.75 + .25 * rng.random()), tone=tone, thin=thin, turn=int(rng.integers(4))); made += 1

def limb(rng, a, b, sag, r0, r1, seg): t = np.linspace(0, 1, seg + 1)[:, None]; return np.asarray(a) * (1 - t) + np.asarray(b) * t + np.array([0, 1, 0]) * sag * np.sin(np.pi * t) + rng.normal(0, .06, (seg + 1, 3)) * np.sin(np.pi * t), np.linspace(r0, r1, seg + 1)

def shape_broad(v, near):
    rng = np.random.default_rng(400 + v); m = Mesh(); H = [8.2, 6.6][v]; wide = [4.6, 3.7][v]; fork = [2.6, 2.0][v]; p, r = limb(rng, [0, -.1, 0], [.25, fork, .1], .0, .36, .27, 3 if near else 1); m.tube(p, r, 8 if near else 4, 't_bark', rep=1.5, ao=.8); B = []; k = [6, 5][v]
    for i in range(k): a = 6.2832 * i / k + rng.normal(0, .3); d = wide * rng.uniform(.42, .62); e = np.array([math.cos(a) * d, H * rng.uniform(.58, .74), math.sin(a) * d]); B.append((e, np.array([wide * .44, H * .19, wide * .44]) * rng.uniform(.85, 1.1)))
    B.append((np.array([0, H * .82, 0]), np.array([wide * .5, H * .19, wide * .5])))
    if near:
        for e, q in B[:-1]: p, r = limb(rng, [.25, fork * .92, .1], np.array(e) - [0, q[1] * .4, 0], .3, .17, .06, 3); m.tube(p, r, 5, 't_bark', rep=1.2, ao=.55)
    leafy(m, rng, B, 'broad', 230 if near else 62, 1.75 if near else 2.9, corebits=(5, 8) if near else (4, 6), under=.55); return m

def shape_mangrove(v, near):
    rng = np.random.default_rng(500 + v); m = Mesh(); H = [5.2, 4.2][v]; B = [(np.array([rng.normal(0, .3) + x, H * y, z]), np.array([a, b, c])) for x, y, z, a, b, c in ([(-1.3, .5, .2, 1.7, 1.7, 1.6), (1.2, .56, -.1, 1.8, 1.8, 1.7), (0, .74, -.3, 1.8, 1.35, 1.6), (.2, .36, .9, 1.9, 1.05, 1.2), (-.7, .24, 1.25, 1.9, .8, .85)] if v == 0 else [(-1.5, .5, 0, 1.6, 1.5, 1.5), (.2, .62, -.2, 1.9, 1.55, 1.6), (1.6, .47, .2, 1.6, 1.4, 1.5), (-.2, .36, 1., 1.7, .95, 1.), (.9, .25, 1.2, 1.8, .75, .8)])]
    leafy(m, rng, B, 'mangrove', 250 if near else 60, 1.12 if near else 1.9, thin=.5, low=.3, corebits=(5, 8) if near else (4, 6), under=.85, core=.8, tilt=.34, dark=.12)
    for z, x0, x1, y1 in ((1., -2.6, 2.6, 1.1), (-.5, -2.9, 2.9, 1.9), (-1.3, -3.2, 3.2, 1.9)): # what the eye meets between the roots is the dark under the trees, not the bank
        g = np.linspace(x0, x1, 4 if near else 3); G = np.stack([np.stack([g, np.full_like(g, -.6), np.full_like(g, z)], -1), np.stack([g, np.full_like(g, y1), np.full_like(g, z)], -1)]); m.grid(G, np.broadcast_to([0, -1., 0], G.shape), uv('mangrove', np.stack([.3 + .4 * (np.arange(len(g)) % 2)] * 2), np.repeat(np.array([[.66], [.34]]), len(g), 1)), 0., 0., np.array([[.04], [.12]]), 0, 0.)
    for i in range(30 if near else 10): # roots: out of the leaves, over, and down into the water
        a = rng.uniform(.1, 3.0); x0 = rng.uniform(-2.6, 2.6); z0 = rng.uniform(-.1, .9); d = rng.uniform(.7, 1.7); t = np.linspace(0, 1, 7 if near else 4); y0 = rng.uniform(.75, 1.25); q = np.stack([x0 + math.cos(a) * d * t, y0 * (1 - t ** 2.2) + .42 * np.sin(np.pi * t ** .8) - .75 * t ** 4, z0 + math.sin(a) * d * t], -1); rr = np.linspace(.04, .03, len(t)) * rng.uniform(.8, 1.3)
        if near: m.tube(q, rr, 4, 't_bark', rep=.8, ao=np.linspace(.35, .8, len(t)))
        else: s_ = np.array([math.sin(a), 0, -math.cos(a)]) * .0 + np.array([1, 0, 0]); G = np.stack([q - s_ * .055, q + s_ * .055], 1); m.grid(G, np.broadcast_to([0, .3, 1.], G.shape), uv('t_bark', np.repeat([[.3, .6]], len(t), 0), np.repeat(np.linspace(0, 1, len(t))[:, None], 2, 1)), 0., 0., .6, 0, 0.)
    return m

def shape_mound(): rng = np.random.default_rng(600); m = Mesh(); leafy(m, rng, [(np.array([0, .35, 0]), np.array([1., .8, 1.])), (np.array([.35, .55, .2]), np.array([.62, .6, .62]))], 'grape', 66, .78, low=-.3, corebits=(4, 7), under=.6, tilt=.5, dark=.75); return m
def shape_hedge():
    rng = np.random.default_rng(700); m = Mesh(); L, H, D = 1.5, 1.35, .42; b = np.array([[-L, 0, D], [L, 0, D], [L, H, D], [-L, H, D]])
    for x, y, n, at in (([L, 0, 0], [0, H / 2, 0], [0, 0, 1], [0, H / 2, D * .8]), ([-L, 0, 0], [0, H / 2, 0], [0, 0, -1], [0, H / 2, -D * .8]), ([L, 0, 0], [0, 0, -D], [0, 1, 0], [0, H * .92, 0])): # an opaque inner box, cut into squares so that the leaves keep their shape
        x = np.array(x, float); y = np.array(y, float); n = np.array(n, float); at = np.array(at, float)
        for k in range(3): q = at + x * ((k - 1) * 2 / 3); P = np.array([[q - x / 3 - y, q + x / 3 - y], [q - x / 3 + y, q + x / 3 + y]]); m.grid(P, np.broadcast_to(n, P.shape), uv('broad', np.array([[.24, .7], [.24, .7]]), np.array([[.7, .7], [.26, .26]])), .1, 0., 1., 0, .3)
    for i in range(92):
        f = rng.choice(4, p=[.36, .36, .2, .08]); u = rng.uniform(-1, 1); w = rng.random(); n = np.array([[0, .15, 1], [0, .15, -1], [0, 1, 0], [math.copysign(1, u), .1, 0]][f], float); P = np.array([[u * L, w * H, D], [u * L, w * H, -D], [u * L, H, (w - .5) * 1.7 * D], [math.copysign(L, u), w * H, (rng.random() - .5) * 1.6 * D]][f]); g = norm(n + rng.normal(0, .38, 3)); x = norm(np.cross(g, [0, 1, 0] if abs(g[1]) < .9 else [1, 0, 0])); y = np.cross(x, g); z = rng.uniform(.24, .36); m.quad(P, x * z, y * z, n + [0, .25, 0], 'broad', along=.12, phase=rng.random(), ao=.65 + .35 * P[1] / H, thin=.6, turn=int(rng.integers(4)))
    return m

SHAPES = []
for k in ('royal', 'coco', 'sabal'):
    for v in range(3): SHAPES.append((f'{k}{v}', shape_palm(k, v, True), shape_palm(k, v, False), 1))
for v in range(2): SHAPES.append((f'broad{v}', shape_broad(v, True), shape_broad(v, False), 2))
for v in range(2): SHAPES.append((f'mangrove{v}', shape_mangrove(v, True), shape_mangrove(v, False), 3))
SHAPES.append(('mound', shape_mound(), None, 0)); SHAPES.append(('hedge', shape_hedge(), None, 0))

# --- write: positions and the rest in few bytes, one after the other, behind a list of what is where
head = {'shapes': [], 'cells': {}}; body = bytearray(); FAR = {}; cx = cy = 0
for name, near, mid, far in SHAPES:
    e = {'name': name}
    for lod, m in (('near', near), ('mid', mid)):
        if m is None: continue
        p, n, u, x, k, i = m.out(); sc = float(np.abs(p).max()); rec = {'nv': len(p), 'ni': len(i), 'scale': round(sc, 4)}
        while len(body) % 4: body.append(0)
        rec['at'] = len(body); q = np.zeros((len(p), 4), np.int16); q[:, :3] = np.round(p / sc * 32767); body += q.tobytes(); body += np.round(np.c_[n, k[:, 1:2]] * 127).astype(np.int8).tobytes(); body += np.round(np.clip(u, 0, 1) * 65535).astype(np.uint16).tobytes(); body += np.c_[np.round(np.clip(x, 0, 1) * 255), k[:, 0]].astype(np.uint8).tobytes(); body += i.astype(np.uint16).tobytes(); e[lod] = rec; print(name, lod, len(p), 'corners', len(i) // 3, 'triangles')
    p = near.out()[0]; e['r'] = round(float(np.hypot(p[:, 0], p[:, 2]).max()), 2); e['top'] = round(float(p[:, 1].max()), 2); e['low'] = round(float(p[:, 1].min()), 2)
    if far: # 4 sides each: palms in cells of 128 x 256, broad trees 256 x 256, mangroves 256 x 128
        cw, ch = {1: (128, 256), 2: (256, 256), 3: (256, 128)}[far]; half = e['r'] if far != 1 else float(np.percentile(np.hypot(p[:, 0], p[:, 2]), 99.8)); lo = 0. if far != 3 else -.4; FAR[name] = (near, cw, ch, half, lo, e['top'] * 1.01, far)
    head['shapes'].append(e)
x = 0; y = 1024; row = 0
for name, (m, cw, ch, half, lo, hi, far) in FAR.items(): # palms fill two rows and a bit, the rest goes behind them
    c = []
    for s in range(4 if far == 1 else 2):
        if far == 3:
            if x + cw > 2048: x = 0; y += 256
            c.append([x, y + 128 * s]); continue
        if x + cw > 2048: x = 0; y += 256
        c.append([x, y]); x += cw
    if far == 3: x += cw
    head['cells'][name] = {'px': c, 'size': [cw, ch], 'half': round(half, 3), 'lo': lo, 'hi': round(hi, 3)}
print('far cells end at', x, y)
np.savez(f'{W}/far.npz', **{f'{n}_{i}': q for n, f in FAR.items() for i, q in enumerate(f[0].out())}); json.dump(head, open(f'{W}/head.json', 'w')); open(f'{W}/body.bin', 'wb').write(bytes(body))
