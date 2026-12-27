# Builds the houses of the private islands from a kit: walls with real openings, slabs, stairs, arches, tiled roofs, pools, and what stands on a terrace.
# Ten houses, each with a full version and a plain one of the same shape for the distance. Shade in corners and under roofs is measured with rays and kept at the corners.
#   python homes.py <work folder> <public/green>          (Blender as a Python module for the rays, numpy)
# In a house's own space +x is toward the water, the front wall stands near x = 0, y = 0 is the lawn, z runs along the front.
import sys, math, json, struct, zlib
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
W, OUT = sys.argv[1:3]
WALL, ACCENT, GLASS, METAL, WOOD, PAVE, TILE, FLAT, POOL, LAMP, CLOTH, STONE, RAIL, MOSAIC, DOOR = range(15)      # the shader has the same list
Y = np.array([0, 1., 0])
def norm(v): v = np.asarray(v, float); return v / max(np.linalg.norm(v), 1e-9)

class House:
    def __init__(s, far=False): s.far = far; s.q = []         # every face: corners, normal, material, uv, whether it may be cut up for shade
    def quad(s, a, b, c, d, mat, uv=None, n=None, cut=True):
        P = np.array([a, b, c, d], float); m = norm(np.cross(P[1] - P[0], P[3] - P[0])) if n is None else norm(n)
        if n is None and np.linalg.norm(np.cross(P[1] - P[0], P[3] - P[0])) < 1e-9: m = norm(np.cross(P[2] - P[1], P[3] - P[1]))
        if uv is None:
            u = np.array([m[2], 0, -m[0]]) if abs(m[1]) < .8 else np.array([0, 0, 1.]); u = norm(u); v = np.cross(m, u) if abs(m[1]) < .8 else np.array([1., 0, 0]); v = v if abs(m[1]) >= .8 or v[1] > 0 else -v; uv = np.stack([P @ u, P @ v], -1)
        s.q.append((P, m, mat, np.asarray(uv, float), cut and not s.far))
    def box(s, x0, y0, z0, x1, y1, z1, mat, skip='', top=None, under=None):
        x0, x1 = min(x0, x1), max(x0, x1); z0, z1 = min(z0, z1), max(z0, z1)
        F = {'+x': ([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]), '-x': ([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]), '+z': ([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]), '-z': ([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]), '+y': ([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]), '-y': ([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])}
        for k, f in F.items():
            if k in skip.split(): continue
            s.quad(*f, top if k == '+y' and top is not None else under if k == '-y' and under is not None else mat)
    def wall(s, a, b, y0, y1, holes=(), mat=WALL, deep=.18, floor=None, frame=METAL):
        """A wall from a to b (x, z), its outside on the right hand of a walker going from a to b... seen from outside a is on the left. holes: (u0, u1, v0, v1, kind, panes across, panes up)."""
        a = np.array([a[0], 0, a[1]], float); b = np.array([b[0], 0, b[1]], float); L = np.linalg.norm(b - a); U = (b - a) / L; N = np.cross(U, Y); P = lambda u, v, d=0.: a + U * u + Y * (y0 + v) - N * d; H = y1 - y0; fl = 0. if floor is None else floor - y0
        us = sorted({0., L, *[h[0] for h in holes], *[h[1] for h in holes]}); vs = sorted({0., H, *[h[2] for h in holes], *[h[3] for h in holes]})
        for i in range(len(us) - 1):
            run = None
            for j in range(len(vs) - 1): # runs of plain wall going up are one face
                cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2; open_ = any(h[0] < cu < h[1] and h[2] < cv < h[3] for h in holes)
                if not open_: run = [vs[j], vs[j + 1]] if run is None else [run[0], vs[j + 1]]
                if run and (open_ or j == len(vs) - 2): s.quad(P(us[i], run[0]), P(us[i + 1], run[0]), P(us[i + 1], run[1]), P(us[i], run[1]), mat); run = None
        for h in holes:
            u0, u1, v0, v1, kind = h[:5]; nu = h[5] if len(h) > 5 else 1; nv = h[6] if len(h) > 6 else 1; d = deep; r = (u1 - u0) / 2 if kind == 'arch' else 0; vt = v1 - r; g = {'door': DOOR, 'wood': WOOD, 'void': None}.get(kind, GLASS); off = 3.7 * len(s.q) % 97
            UV = lambda u, v: [off + u, v - fl]
            if kind == 'arch':
                n = 4 if s.far else 8; t = np.linspace(math.pi, 0, n + 1); cu = (u0 + u1) / 2; A = [(cu + r * math.cos(k), vt + r * math.sin(k)) for k in t]
                for k in range(n):
                    (p, q), (e, f) = A[k], A[k + 1]; s.quad(P(p, q), P(e, f), P(e, v1), P(p, v1), mat, n=N)
                    if not s.far: s.quad(P(e, f), P(p, q), P(p, q, d), P(e, f, d), mat)
                    if g is not None: s.quad(P(p, vt, d), P(e, vt, d), P(e, f, d), P(p, q, d), g, [UV(p, vt), UV(e, vt), UV(e, f), UV(p, q)], n=N, cut=False)
            if g is not None and vt > v0: s.quad(P(u0, v0, d), P(u1, v0, d), P(u1, vt, d), P(u0, vt, d), g, [UV(u0, v0), UV(u1, v0), UV(u1, vt), UV(u0, vt)], n=N)
            if s.far: continue
            s.quad(P(u0, v0), P(u0, v0, d), P(u0, vt, d), P(u0, vt), mat); s.quad(P(u1, v0, d), P(u1, v0), P(u1, vt), P(u1, vt, d), mat)
            if v0 > .05: s.quad(P(u0, v0), P(u1, v0), P(u1, v0, d), P(u0, v0, d), mat)
            if kind != 'arch': s.quad(P(u0, v1, d), P(u1, v1, d), P(u1, v1), P(u0, v1), mat)
            if kind in ('void', 'wood'): continue
            w = .055; e = d - .03 # the frame, just in front of the pane
            for k in range(nu + 1): c = min(max(u0 + (u1 - u0) * k / nu, u0 + w / 2), u1 - w / 2); hi = vt + (math.sqrt(max(0, r * r - (c - (u0 + u1) / 2) ** 2)) if r else 0); s.quad(P(c - w / 2, v0, e), P(c + w / 2, v0, e), P(c + w / 2, hi, e), P(c - w / 2, hi, e), frame, cut=False)
            for k in range(nv + 1): c = min(max(v0 + (vt - v0) * k / nv, v0 + w / 2), vt - w / 2); s.quad(P(u0, c - w / 2, e), P(u1, c - w / 2, e), P(u1, c + w / 2, e), P(u0, c + w / 2, e), frame, cut=False)
    def shell(s, x0, z0, x1, z1, y0, y1, front=(), left=(), right=(), back=(), mat=WALL, top=FLAT, floor=None, deep=.18, side=None, lid=True):
        """Four walls round a rectangle (x0 the back, x1 the front). Holes are measured from the left corner as seen from outside."""
        side = mat if side is None else side; s.wall((x1, z1), (x1, z0), y0, y1, front, mat, deep, floor); s.wall((x0, z0), (x0, z1), y0, y1, back, side, deep, floor); s.wall((x0, z1), (x1, z1), y0, y1, right, side, deep, floor); s.wall((x1, z0), (x0, z0), y0, y1, left, side, deep, floor)
        if lid: s.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top)
    def parapet(s, x0, z0, x1, z1, y, h=.35, t=.2, mat=WALL):
        if s.far: return
        for b in ((x0, z0, x1, z0 + t), (x0, z1 - t, x1, z1), (x0, z0 + t, x0 + t, z1 - t), (x1 - t, z0 + t, x1, z1 - t)): s.box(b[0], y, b[1], b[2], y + h, b[3], mat, '-y')
    def hip(s, x0, z0, x1, z1, y, pitch, over=.7, mat=TILE):
        """A tiled roof that falls to all four sides, with a timber underside."""
        x0 -= over; x1 += over; z0 -= over; z1 += over; r = min(x1 - x0, z1 - z0) / 2; h = r * pitch; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        if x1 - x0 < z1 - z0: a, b = [cx, y + h, z0 + r], [cx, y + h, z1 - r]
        else: a, b = [x0 + r, y + h, cz], [x1 - r, y + h, cz]
        sl = math.hypot(1, pitch); K = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]
        def face(p, q, t0, t1): # p to q along the eave, seen from outside left to right
            p, q, t0, t1 = [np.array(k, float) for k in (p, q, t0, t1)]; e = norm(q - p); up = lambda k: float(np.linalg.norm((k - p) - e * ((k - p) @ e))); s.quad(p, q, t1, t0, mat, [[(k - p) @ e, up(k)] for k in (p, q, t1, t0)])
        if x1 - x0 < z1 - z0: face(K[2], K[1], b, a); face(K[0], K[3], a, b); face(K[1], K[0], a, a); face(K[3], K[2], b, b)
        else: face(K[2], K[1], b, b); face(K[0], K[3], a, a); face(K[1], K[0], b, a); face(K[3], K[2], a, b)
        t = .16; s.quad([x0, y - t, z0], [x1, y - t, z0], [x1, y - t, z1], [x0, y - t, z1], WOOD)
        for p, q in ((K[2], K[1]), (K[0], K[3]), (K[1], K[0]), (K[3], K[2])): s.quad([p[0], y - t, p[2]], [q[0], y - t, q[2]], q, p, WOOD if mat == TILE else mat, cut=False)
        if not s.far and mat == TILE: # rounded tiles along the ridge and the hips
            for p, q in ((K[0], a), (K[1], b if x1 - x0 > z1 - z0 else a), (K[2], b), (K[3], a if x1 - x0 > z1 - z0 else b), (a, b)): s.rod(p, q, .1, TILE, 4)
        return y + h
    def rod(s, a, b, r, mat, n=5, r1=None):
        a = np.array(a, float); b = np.array(b, float); r1 = r if r1 is None else r1
        if np.linalg.norm(b - a) < 1e-6: return
        T = norm(b - a); X = norm(np.cross(T, [0, 1, 0] if abs(T[1]) < .9 else [1, 0, 0])); Z = np.cross(X, T); t = [2 * math.pi * k / n for k in range(n + 1)]; d = [X * math.cos(k) + Z * math.sin(k) for k in t]; L = np.linalg.norm(b - a)
        for k in range(n): s.quad(a + d[k] * r, a + d[k + 1] * r, b + d[k + 1] * r1, b + d[k] * r1, mat, [[k * .1, 0], [k * .1 + .1, 0], [k * .1 + .1, L], [k * .1, L]], n=d[k] + d[k + 1], cut=False)
    def rail(s, pts, y, h=1.):
        """A glass balustrade with a thin steel cap."""
        for (x0, z0), (x1, z1) in zip(pts[:-1], pts[1:]):
            s.quad([x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0], RAIL, [[0, 0], [math.hypot(x1 - x0, z1 - z0), 0], [math.hypot(x1 - x0, z1 - z0), h], [0, h]], cut=False)
            if not s.far: d = norm([x1 - x0, 0, z1 - z0]); o = np.array([-d[2], 0, d[0]]) * .03; p = np.array([x0, y + h, z0]); q = np.array([x1, y + h, z1]); s.quad(p - o, q - o, q + o, p + o, METAL, n=Y, cut=False); s.quad(p + o - Y * .05, q + o - Y * .05, q + o, p + o, METAL, cut=False); s.quad(q - o - Y * .05, p - o - Y * .05, p - o, q - o, METAL, cut=False)
    def balusters(s, x, z0, z1, y, mat=WALL):
        s.box(x - .12, y + .82, z0, x + .12, y + .95, z1, mat); s.box(x - .12, y, z0, x + .12, y + .12, z1, mat)
        if s.far: s.quad([x, y + .1, z1], [x, y + .1, z0], [x, y + .85, z0], [x, y + .85, z1], mat); return
        n = max(2, int(abs(z1 - z0) / .3))
        for k in range(n): z = z0 + (z1 - z0) * (k + .5) / n; s.rod([x, y + .12, z], [x, y + .45, z], .045, mat, 4, .085); s.rod([x, y + .45, z], [x, y + .82, z], .085, mat, 4, .045)
    def lamp(s, at, r=.07, h=.16): x, y, z = at; s.box(x - r, y, z - r, x + r, y + h, z + r, LAMP)

    def garden(s, w, pool=1, shift=0., deep=6.4, h=.45, seat=True):
        """The terrace in front of the house: paving, a pool with a brimming edge toward the bay, loungers, a parasol, steps and a lit path to the dock."""
        a, b = -w / 2 - .4, w / 2 + .4; back = -3.4; px0, px1 = deep - 3.4, deep - .35; pz = (-w * .30 + shift, w * .30 + shift) if pool else None
        if pool:
            for q in ((back, a, px0, b), (px0, a, deep, pz[0]), (px0, pz[1], deep, b)): s.box(q[0], 0, q[1], q[2], h, q[3], PAVE, '-y -x')
            s.box(px0, 0, pz[0], px1 + .1, h - .02, pz[1], MOSAIC, '-y -x +y -z +z'); s.quad([px0, h - .05, pz[1]], [px1 + .1, h - .05, pz[1]], [px1 + .1, h - .05, pz[0]], [px0, h - .05, pz[0]], POOL, [[0, 0], [px1 + .1 - px0, 0], [px1 + .1 - px0, pz[1] - pz[0]], [0, pz[1] - pz[0]]], cut=False)
            if not s.far: s.box(px1 + .1, 0, pz[0] - .1, deep + .1, .16, pz[1] + .1, PAVE, '-y -x')
        else: s.box(back, 0, a, deep, h, b, PAVE, '-y -x')
        c = b - 1.5 if shift <= 0 else a + 1.5; s.box(deep, 0, c - 1.1, deep + .38, h * .66, c + 1.1, PAVE, '-y -x'); s.box(deep + .38, 0, c - 1.1, deep + .76, h * .33, c + 1.1, PAVE, '-y -x')
        s.box(8.2, 0, -.8, 15., .07, .8, PAVE, '-y -x'); lo, hi = min(c, -.8), max(c, .8); s.box(deep + .7, 0, lo, 8.2, .07, hi, PAVE, '-y -x')
        if s.far: return
        for k in range(3):
            for z in (-1.05, 1.05): s.box(8.8 + 2.2 * k - .05, 0, z - .05, 8.8 + 2.2 * k + .05, .42, z + .05, METAL, '-y'); s.lamp((8.8 + 2.2 * k, .42, z), .055, .09)
        d = (a + pz[0]) / 2 if pool and shift >= 0 else (b + pz[1]) / 2 if pool else -w * .25; n = 2 if abs(d) < w else 0
        for k in range(n): # loungers, side by side, looking at the water
            z = d + (k - .5) * 1.05; x = deep - 2.6; s.box(x, h + .22, z - .33, x + 1.35, h + .34, z + .33, CLOTH); s.quad([x, h + .34, z + .33], [x, h + .34, z - .33], [x - .55, h + .8, z - .33], [x - .55, h + .8, z + .33], CLOTH, n=[.6, .8, 0]); s.quad([x, h + .26, z - .33], [x, h + .26, z + .33], [x - .6, h + .72, z + .33], [x - .6, h + .72, z - .33], CLOTH, n=[-.6, -.6, 0])
            for u in (.1, 1.2): s.box(x + u, h, z - .28, x + u + .05, h + .22, z + .28, METAL, '-y +y')
        top = [deep - 2.4, h + 2.55, d]; s.rod([top[0], h, d], [top[0], h + 2.5, d], .03, METAL, 4); m = 8 # a parasol
        for k in range(m): t0, t1 = 2 * math.pi * k / m, 2 * math.pi * (k + 1) / m; p = [top[0] + 1.45 * math.cos(t0), h + 2.12, d + 1.45 * math.sin(t0)]; q = [top[0] + 1.45 * math.cos(t1), h + 2.12, d + 1.45 * math.sin(t1)]; s.quad(p, q, top, top, CLOTH, n=[math.cos((t0 + t1) / 2) * .35, 1, math.sin((t0 + t1) / 2) * .35], cut=False); s.quad(q, p, [top[0], top[1] - .03, d], [top[0], top[1] - .03, d], CLOTH, n=[0, -1, 0], cut=False)
        if seat: z = -d * .8; s.box(1.2, h, z - 1.2, 1.95, h + .4, z + 1.2, CLOTH, '-y'); s.box(.95, h, z - 1.2, 1.2, h + .75, z + 1.2, CLOTH, '-y'); s.box(2.5, h, z - .5, 3.1, h + .34, z + .5, WOOD, '-y')

B = .45 # the floor of a house, level with its terrace
def modern_stack(s):
    w, d = 19.5, 13.; h1, h2 = B + 3.2, B + 6.7
    s.garden(w, 1, 1.2); s.shell(-d, -8.6, -2.6, 8.2, B - .45, h1, front=[(.9, 9.6, .45, 3.35, 'glass', 4), (10.4, 15.9, .45, 3.35, 'glass', 2)], left=[(1, 5, .45, 3.1, 'glass', 2)], right=[(2, 6, 1.2, 3, 'glass', 2)], floor=B, lid=False)
    s.box(-2.7, B - .45, -8.6, -.6, h1, -8.25, STONE, '-y +y'); s.box(-d, h1, -w / 2, .55, h1 + .42, w / 2, WALL, under=WOOD); y = h1 + .42
    s.shell(-d + .6, -w / 2, -1.1, w / 2 - 4.2, y, h2, front=[(.5, 5.6, 0, 2.75, 'glass', 2), (6.3, 14.7, 0, 2.75, 'glass', 3)], left=[(1., 4.4, .4, 2.6, 'glass', 2)], right=[(3, 6, .6, 2.5, 'glass', 1)], floor=y, lid=False); s.shell(-d + 1.6, w / 2 - 4.2, -3.4, w / 2, y, h2 - .5, front=[(.6, 3.6, 0, 2.5, 'glass', 1)], left=[], right=[(2, 5, .8, 2.4, 'glass', 1)], mat=WOOD, floor=y, lid=False)
    s.box(-d + .2, h2, -w / 2 - .35, .75, h2 + .34, w / 2 - 3.6, WALL, under=WOOD, top=FLAT); s.box(-d + 1.4, h2 - .5, w / 2 - 4.2, -2.6, h2 - .25, w / 2 + .3, WALL, top=FLAT, under=WOOD); s.box(-1.1, y, -w / 2, .55, h2, -w / 2 + .3, WALL, '-y +y'); s.rail([(.45, w / 2 - .05), (.45, -w / 2 + .3)], y)
    if not s.far: s.box(-9, h2 + .34, -3, -6, h2 + 1.5, 1, WALL, '-y', top=FLAT); [s.lamp((-1.6, h1 - .07, z), .07, .06) for z in (-6, -2, 2, 6)]
def modern_pavilion(s):
    w, d = 21.5, 13.5; h1, h2 = B + 3.4, B + 6.9; s.garden(w, 1, -1.4, 6.8)
    s.shell(-d, -10.2, -2.2, 10.2, 0, h1, front=[(.6, 7.4, .45, 3.5, 'glass', 3), (8.2, 12.6, .45, 3.5, 'glass', 2), (13.4, 19.8, .45, 3.5, 'glass', 3)], left=[(2, 7, .9, 3.2, 'glass', 2)], right=[(2, 7, .9, 3.2, 'glass', 2)], floor=B, lid=False); s.box(-d - .3, h1, -w / 2, 1.2, h1 + .36, w / 2, WALL, under=WOOD, top=PAVE); y = h1 + .36
    s.shell(-d + .4, -6.4, -3.2, 7.4, y, h2, front=[(.5, 8.8, 0, 2.7, 'glass', 4), (9.5, 13.3, 0, 2.7, 'glass', 2)], left=[(1, 4, .3, 2.6, 'glass', 2)], right=[(3, 7, .3, 2.6, 'glass', 2)], floor=y, lid=False); s.box(-d + .1, h2, -7.6, -.6, h2 + .32, 8.6, WALL, under=WOOD, top=FLAT); s.box(-7.5, 0, -10.6, -1.2, h2 + 1.2, -9.9, STONE, '-y'); s.rail([(1.05, w / 2 - .1), (1.05, -w / 2 + .1)], y)
    for z in (-7., 0., 7.): s.rod([.7, B, z], [.7, h1, z], .09, METAL, 6)
    if not s.far:
        for k in range(11): s.box(-3.18, y, 7.45 + k * .22, -3.05, h2 - .4, 7.52 + k * .22, WOOD, '-y')
        [s.lamp((-1., h1 - .07, z), .07, .06) for z in (-8, -4, 0, 4, 8)]
def modern_tower(s):
    w, d = 16.5, 12.5; h1, h2, h3 = B + 3.1, B + 6.2, B + 9.3; s.garden(w, 1, 1., 6.2)
    s.shell(-d, -8., -1.8, 7.8, 0, h1, front=[(.6, 8.4, .45, 3.3, 'glass', 3), (9.4, 15.2, .45, 3.3, 'glass', 2)], left=[(2, 6, .9, 3, 'glass', 2)], right=[(1, 4, .9, 3, 'glass', 1)], floor=B, top=PAVE); s.box(-d + 1, h1, -8.25, .35, h1 + .3, 3.2, WALL, under=WOOD); y = h1 + .3
    s.shell(-d + 1, -8.25, -.5, 2.6, y, h2, front=[(.4, 10.4, .0, 2.6, 'glass', 4)], left=[(.8, 3.6, .3, 2.5, 'glass', 1)], right=[(6, 9, .3, 2.5, 'glass', 1)], floor=y, lid=False); s.box(-d + .6, h2, -8.25, .35, h2 + .3, 8.1, WALL, under=WOOD, top=PAVE); s.shell(-d + 2, 2.6, -4.6, 7.8, y - .3, h2, front=[(.5, 4.7, .3, 2.7, 'glass', 2)], floor=y - .3, mat=STONE, lid=False)
    y2 = h2 + .3; s.shell(-d + 1.2, -3.2, -2.8, 7.4, y2, h3, front=[(.4, 6.4, 0, 2.5, 'glass', 2), (7., 10.2, 0, 2.5, 'glass', 1)], left=[(1, 5, 0, 2.5, 'glass', 2)], floor=y2, lid=False); s.box(-d + .6, h3, -3.8, -.9, h3 + .3, 8.2, WALL, under=WOOD, top=FLAT); s.rail([(.25, 3.2), (.25, -8.2)], y); s.rail([(.25, 8.), (.25, -8.2), (-6, -8.2)], y2); s.rail([(-1.9, 7.7), (-1.9, 3.3)], h1)
    if not s.far:
        for k in range(8): s.box(-6.4 + .75 * k, h3 - .16, -8., -6.28 + .75 * k, h3, -3.2, WOOD)
        for x in (-6.3, -.9): s.rod([x, y2, -7.9], [x, h3 - .1, -7.9], .06, WOOD, 4)
def modern_wide(s):
    w, d = 23., 12.; h1, h2 = B + 3.3, B + 6.6; s.garden(w, 1, 2.4, 6.6)
    s.shell(-d, -11.2, -1.6, -1.2, 0, h1 + .5, front=[(.6, 9.4, .45, 3.6, 'glass', 4)], left=[(2, 8, .45, 3.4, 'glass', 2)], floor=B, top=FLAT); s.parapet(-d, -11.2, -1.6, -1.2, h1 + .5); s.box(-1.6, h1 - .1, -11.4, .9, h1 + .2, -1., WALL, under=WOOD)
    s.shell(-d + .5, -1.2, -2.6, 11.2, 0, h1, front=[(.7, 6.2, .45, 3.3, 'glass', 2), (7.2, 11.6, .45, 3.3, 'glass', 2)], right=[(2, 6, 1, 3, 'glass', 2)], floor=B, mat=STONE, lid=False); s.box(-d + .2, h1, -2.6, .6, h1 + .35, 11.5, WALL, under=WOOD); y = h1 + .35; s.shell(-d + .7, -2.2, -1.2, 11.2, y, h2, front=[(.6, 6.2, 0, 2.7, 'glass', 2), (6.9, 12.7, 0, 2.7, 'glass', 2)], left=[(1, 5, .4, 2.5, 'glass', 2)], right=[(2, 6, .4, 2.5, 'glass', 2)], floor=y, lid=False)
    s.box(-d + .2, h2, -3., .9, h2 + .36, 11.8, WALL, under=WOOD, top=FLAT); s.box(-1.2, y, 10.95, .6, h2, 11.25, WALL, '-y +y'); s.rail([(.5, 10.95), (.5, -2.5), (-1.2, -2.5)], y)
    if not s.far: [s.lamp((-.4, h1 - .17, z), .07, .06) for z in (-9, -6, -3)]
def med_villa(s):
    w, d = 20.5, 13.; h1, h2 = B + 3.4, B + 6.5; s.garden(w, 1, 0., 6.4)
    s.wall((-.2, 5.2), (-.2, -5.2), B, h1, [(.5, 3.1, 0, 2.95, 'void'), (3.9, 6.5, 0, 2.95, 'void'), (7.3, 9.9, 0, 2.95, 'void')] if s.far else [(.5, 3.1, 0, 2.95, 'arch_', 1)][:0] + [(.45, 3.15, 0, 3., 'arc'), (3.85, 6.55, 0, 3., 'arc'), (7.25, 9.95, 0, 3., 'arc')], deep=.45)
    s.box(-3., h1 - .001, -5.2, -.2, h1 + .28, 5.2, PAVE, '-x', under=WOOD); s.shell(-d, -5.2, -3., 5.2, B, h2, front=[(.7, 3.1, 0, 2.6, 'arch', 2), (4., 6.4, 0, 2.6, 'arch', 2), (7.3, 9.7, 0, 2.6, 'arch', 2), (1., 2.6, 3.3, 5.6, 'glass', 2), (4.4, 6., 3.3, 5.6, 'glass', 2), (7.8, 9.4, 3.3, 5.6, 'glass', 2)], floor=B, lid=False); s.balusters(-.32, -5.2, 5.2, h1 + .28); s.hip(-d, -5.2, -3., 5.2, h2, .42)
    s.shell(-d + 1, 5.2, .5, 10.2, 0, h2 + .4, front=[(1.2, 3.8, .45, 3.3, 'arch', 2), (1.5, 3.5, 4.2, 6.1, 'arch', 2)], right=[(2, 3.4, 1.4, 3.2, 'glass', 1), (6, 7.4, 1.4, 3.2, 'glass', 1), (2, 3.4, 4.6, 6.2, 'glass', 1), (6, 7.4, 4.6, 6.2, 'glass', 1)], floor=B, lid=False); s.hip(-d + 1, 5.2, .5, 10.2, h2 + .4, .42)
    s.shell(-d + 2, -10.2, -1., -5.2, 0, h1, front=[(1.2, 3.8, .45, 3., 'arch', 2)], left=[(2, 3.5, 1.4, 3, 'glass', 1), (6, 7.5, 1.4, 3, 'glass', 1)], floor=B, lid=False); s.hip(-d + 2, -10.2, -1., -5.2, h1, .4); s.shell(-d + 1, 1.6, -d + 4.6, 5.2, h2, h2 + 3.4, front=[(1.1, 2.5, 1.4, 3., 'arch', 1)], left=[(1.1, 2.5, 1.4, 3., 'arch', 1)], right=[(1.1, 2.5, 1.4, 3., 'arch', 1)], floor=h2 + 1, lid=False); s.hip(-d + 1, 1.6, -d + 4.6, 5.2, h2 + 3.4, .45, .5)
    if not s.far: s.lamp((-1.5, h1 - .5, 0), .14, .32); [s.lamp((-2.9, B + 2.2, z), .07, .24) for z in (-1.55, 1.75)]
def med_small(s):
    w, d = 16., 13.; h1, h2 = B + 3.2, B + 6.2; s.garden(w, 1, -1., 6.2)
    s.shell(-d, -7.8, -1.2, 2.4, 0, h2, front=[(1., 3.6, .45, 3.3, 'arch', 2), (5.2, 7.8, .45, 3.3, 'arch', 2), (1.4, 3.2, 3.9, 6., 'glass', 2), (5.6, 7.4, 3.9, 6., 'glass', 2)], left=[(2, 3.5, 1.4, 3.2, 'glass', 1), (7, 8.5, 1.4, 3.2, 'glass', 1), (2, 3.5, 4.2, 6, 'glass', 1), (7, 8.5, 4.2, 6, 'glass', 1)], floor=B, lid=False); s.hip(-d, -7.8, -1.2, 2.4, h2, .42)
    s.shell(-d + 1.5, 2.4, -3.4, 7.8, 0, h1 + .2, front=[(1.2, 4.2, .45, 3.35, 'arch', 2)], right=[(2, 4, 1.2, 3, 'glass', 1)], floor=B, lid=False); s.hip(-d + 1.5, 2.4, -3.4, 7.8, h1 + .2, .4)
    s.box(-1.2, h1 + .2, -7.2, -.1, h1 + .42, 1.8, WALL); s.balusters(-.22, -7.2, 1.8, h1 + .42)
    for k in range(6 if not s.far else 0): s.box(-1.2, h1 - .15, -6.9 + 1.7 * k, -.25, h1 + .2, -6.65 + 1.7 * k, WOOD)
    for z in (2.9, 7.4): s.rod([-.6, B, z], [-.6, h1 - .4, z], .14, WALL, 6)
    s.box(-3.4, h1 - .4, 2.5, -.3, h1 - .15, 7.8, WOOD)
def med_palace(s):
    w, d = 22.5, 14.; h1, h2 = B + 3.6, B + 7.; s.garden(w, 1, 0., 6.8); n = 5; g = 2.5; z0 = -n * g / 2
    for y, h in ((B, 3.1), (h1 + .3, 2.75)): s.wall((-.2, -z0), (-.2, z0), y, y + (3.6 if y == B else 3.4 - .3), [(k * g + .3, k * g + g - .3, 0, h, 'void' if s.far else 'arc') for k in range(n)], deep=.4)
    s.box(-3.2, h1, z0, -.2, h1 + .3, -z0, PAVE, '-x', under=WOOD); s.shell(-d, z0, -3.2, -z0, B, h2, front=[(k * g + .45, k * g + g - .45, v, v + 2.7, 'glass', 2) for k in range(n) for v in (0, 3.9)], floor=B, lid=False); s.balusters(-.3, z0, -z0, h1 + .3); s.hip(-d, z0, -.2, -z0, h2, .36, .6)
    for a, b, k in ((-11., z0, 'l'), (-z0, 11., 'r')):
        ho = [(1.2, 3.4, .45, 3.5, 'arch', 2), (1.5, 3.1, 4.6, 6.9, 'arch', 2)]; si = [(2, 3.5, 1.2, 3.3, 'glass', 1), (6, 7.5, 1.2, 3.3, 'glass', 1), (2, 3.5, 4.8, 6.8, 'glass', 1), (6, 7.5, 4.8, 6.8, 'glass', 1)]; s.shell(-d + 1, a, 1., b, 0, h2 + .5, front=ho, left=si if k == 'l' else (), right=si if k == 'r' else (), floor=B, lid=False); s.hip(-d + 1, a, 1., b, h2 + .5, .4)
    if not s.far: [s.lamp((-1.7, h1 - .5, z), .13, .3) for z in (-3.7, 0, 3.7)]
def curved(s, cx, cz, r, a0, a1, y0, y1, holes, mat, n):
    """A rounded corner: `holes` are bands of glass (y0, y1)."""
    t = np.linspace(a0, a1, n + 1)
    for k in range(n):
        p, q = [(cx + r * math.cos(a), cz + r * math.sin(a)) for a in (t[k], t[k + 1])]; L = math.hypot(p[0] - q[0], p[1] - q[1]); s.wall(p, q, y0, y1, [(0.0, L, a - y0, b - y0, 'glass') for a, b in holes], mat, .02, y0)
def deco(s, w=18., floors=2, flip=1, fin=True):
    d = 12.; fh = 3.35; H = B + fh * floors; r = 2.6; s.garden(w, 1, -flip * 1., 6.2); a, b = -w / 2, w / 2; bands = [(B + fh * k + .95, B + fh * k + 2.5) for k in range(floors)]
    holes = [(u, u + 2.5, y0, y1, 'glass', 2, 2) for k in range(floors) for u in (.5, w / 2 - r - 1.25 + .0, w - 2 * r - 3.) for y0, y1 in ((B + fh * k + (.0 if k == 0 and abs(u - (w / 2 - r - 1.25)) < .1 else .95), B + fh * k + 2.5),)]
    s.wall((0, b - r), (0, a + r), 0, H, holes, WALL, .16, B); n = 3 if s.far else 7; curved(s, -r, a + r, r, 0, -math.pi / 2, 0, H, bands, WALL, n); curved(s, -r, b - r, r, math.pi / 2, 0, 0, H, bands, WALL, n)
    s.wall((-r, a), (-d, a), 0, H, [(u, u + 1.6, y0, y1, 'glass', 1, 2) for u in (1., 5.) for y0, y1 in bands], WALL, .16, B); s.wall((-d, b), (-r, b), 0, H, [(u, u + 1.6, y0, y1, 'glass', 1, 2) for u in (2.8, 6.8) for y0, y1 in bands], WALL, .16, B); s.wall((-d, a), (-d, b), 0, H); s.quad([-d, H, b], [0, H, b], [0, H, a], [-d, H, a], FLAT)
    t0 = np.linspace(-math.pi / 2, 0, n + 1); t1 = np.linspace(0, math.pi / 2, n + 1); ring = lambda o: [(-d * .5, a - o)] + [(-r + (r + o) * math.cos(t), a + r + (r + o) * math.sin(t)) for t in t0] + [(-r + (r + o) * math.cos(t), b - r + (r + o) * math.sin(t)) for t in t1] + [(-d * .5, b + o)]
    for k in range(floors + 1): # thin concrete brows over every row of windows, and stripes on the roof's edge
        y = B + fh * k + 2.62 if k < floors else H; o = .6 if k < floors else .12; h = .16 if k < floors else .75; I, O = ring(-.02), ring(o)
        for i in range(len(I) - 1):
            (x0, z0), (x1, z1), (x2, z2), (x3, z3) = O[i], O[i + 1], I[i + 1], I[i]; s.quad([x1, y, z1], [x0, y, z0], [x0, y + h, z0], [x1, y + h, z1], ACCENT if k < floors else WALL); s.quad([x0, y + h, z0], [x3, y + h, z3], [x2, y + h, z2], [x1, y + h, z1], ACCENT if k < floors else WALL, n=Y); s.quad([x0, y, z0], [x1, y, z1], [x2, y, z2], [x3, y, z3], WALL, n=-Y)
            if k == floors and not s.far:
                for g in (.15, .38, .58): s.quad([x1 * 1.002 + .012, y + g, z1 * 1.002], [x0 * 1.002 + .012, y + g, z0 * 1.002], [x0 * 1.002 + .012, y + g + .09, z0 * 1.002], [x1 * 1.002 + .012, y + g + .09, z1 * 1.002], ACCENT, cut=False)
    c = -flip * (w * .5 - r - 3.4)
    if fin: # a stepped tower over the door with three upright fins
        s.box(-3.4, H, c - 1.7, .5, H + 1.9, c + 1.7, WALL, '-y', top=FLAT); s.box(0, B + 2.7, c - 1.7, .5, H, c + 1.7, WALL, '-x +y'); s.box(-2.8, H + 1.9, c - 1.1, .5, H + 2.7, c + 1.1, WALL, '-y', top=FLAT)
        for k in (-1, 0, 1): s.box(.45, B + 2.75, c + k * .85 - .14, .95 if k == 0 else .8, H + (3.4 if k == 0 else 2.2), c + k * .85 + .14, ACCENT)
        if not s.far: [s.lamp((.55, B + 2.8 + j * .7, c + k * .425 - .03), .03, .5) for k in (-1, 1) for j in range(5)]
def tropical(s):
    w, d = 19., 13.5; h1, h2 = B + 3.3, B + 6.3; s.garden(w, 1, 1.4, 6.6)
    s.shell(-d, -8.6, -2.6, 8.6, 0, h1, front=[(.5, 5.4, .45, 3.4, 'glass', 2), (6.1, 11.1, .45, 3.4, 'glass', 2), (11.8, 16.7, .45, 3.4, 'glass', 2)], left=[(2, 7, .45, 3.2, 'glass', 2)], right=[(2, 7, .45, 3.2, 'glass', 2)], floor=B, mat=STONE, lid=False); s.box(-d, h1, -9., .3, h1 + .3, 9., WOOD, top=PAVE); y = h1 + .3
    s.shell(-d + .8, -7.6, -2.4, 7.6, y, h2, front=[(.4, 4.6, 0, 2.6, 'glass', 2), (5.5, 9.7, 0, 2.6, 'glass', 2), (10.6, 14.8, 0, 2.6, 'glass', 2)], left=[(2, 6, 0, 2.6, 'glass', 2)], right=[(2, 6, 0, 2.6, 'glass', 2)], floor=y, lid=False); s.hip(-d + .8, -7.6, -1.6, 7.6, h2, .5, 1.5, TILE if False else METAL); s.rail([(-2.4, 8.9), (.2, 8.9), (.2, -8.9), (-2.4, -8.9)], y)
    for z in (-8.4, -2.9, 2.9, 8.4): s.box(-.25, B, z - .13, .0, h2 if abs(z) < 8 else h1, z + .13, WOOD, '-y +y')
    if not s.far: [s.lamp((-1.4, h1 - .4, z), .1, .28) for z in (-5.6, 0, 5.6)]

# An open arch in a loggia is a hole with a rounded head and no pane: the wall maker only knows glass ones, so it is taught here.
_wall = House.wall
def wall(s, a, b, y0, y1, holes=(), mat=WALL, deep=.18, floor=None, frame=METAL):
    if any(h[4] == 'arc' for h in holes):
        n0 = len(s.q); _wall(s, a, b, y0, y1, [h[:4] + ('arch',) + h[5:] for h in holes], mat, deep, floor, frame); s.q[n0:] = [q for q in s.q[n0:] if q[2] not in (GLASS, METAL)]; k = len(s.q)
        for i in range(n0, k): # and the wall has a back to it
            P, n, m, uv, c = s.q[i]; P2 = P - np.array(n) * 0
            A = np.array([a[0], 0, a[1]]); U = norm(np.array([b[0], 0, b[1]]) - A); N = np.cross(U, Y)
            if abs(n @ N) > .9: s.q.append((P[::-1] - N * deep, -np.array(n), m, uv[::-1], c))
    else: _wall(s, a, b, y0, y1, holes, mat, deep, floor, frame)
House.wall = wall

ALL = [('stack', modern_stack, 19.5, 13.), ('pavilion', modern_pavilion, 21.5, 13.5), ('tower', modern_tower, 16.5, 12.5), ('wide', modern_wide, 23., 12.), ('villa', med_villa, 20.5, 13.), ('small', med_small, 16., 13.), ('palace', med_palace, 22.5, 14.), ('deco', deco, 18., 12.), ('deco3', lambda s: deco(s, 15.5, 3, -1), 15.5, 12.), ('tropical', tropical, 19., 13.5)]

def finish(h):
    """Cuts big faces up, measures how much sky each corner sees, joins equal corners."""
    V = []; F = []; ao_v = []; ao_f = []
    for P, n, m, uv, cut in h.q: k = len(ao_v); ao_v += [tuple(p) for p in P]; ao_f += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if m not in (RAIL,) else []
    k = len(ao_v); ao_v += [(-60, 0, -60), (60, 0, -60), (60, 0, 60), (-60, 0, 60)]; ao_f += [(k, k + 2, k + 1), (k, k + 3, k + 2)]; tree = BVHTree.FromPolygons(ao_v, ao_f); g = np.random.default_rng(5); R = []
    for i in range(40): a = 2 * math.pi * i * .61803; r = math.sqrt((i + .5) / 40); R.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - r * r)))
    seen = {}
    def ao(p, n):
        key = tuple(np.round(np.r_[p * 50, n * 8]).astype(int)); v = seen.get(key)
        if v is None:
            X = norm(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0])); Z = np.cross(n, X); o = Vector(p + n * .04); hit = 0.
            for r in R:
                d = tree.ray_cast(o, Vector(X * r[0] + Z * r[1] + n * r[2]), 9.)[3]
                if d is not None: hit += max(0., 1 - d / 9.) ** .5
            v = seen[key] = 1 - hit / len(R)
        return v
    P_ = []; N_ = []; U_ = []; M_ = []; I_ = []; index = {}
    def corner(p, n, m, uv, mid):
        key = tuple(np.round(np.r_[p * 500, n * 60, uv * 50, m]).astype(int)); i = index.get(key)
        if i is None: i = index[key] = len(P_); P_.append(p); N_.append(n); U_.append(uv); a = 1. if m in (LAMP,) else ao(p + (mid - p) * .06, n); M_.append((m, a))
        return i
    for P, n, m, uv, cut in h.q:
        l0 = max(np.linalg.norm(P[1] - P[0]), np.linalg.norm(P[2] - P[3])); l1 = max(np.linalg.norm(P[3] - P[0]), np.linalg.norm(P[2] - P[1])); a, b = (min(6, max(1, math.ceil(l0 / 3.2))), min(4, max(1, math.ceil(l1 / 2.4)))) if cut and m not in (GLASS, POOL, METAL) else (1, 1); mid = P.mean(0)
        G = [[corner((P[0] * (1 - u) + P[1] * u) * (1 - v) + (P[3] * (1 - u) + P[2] * u) * v, n, m, (uv[0] * (1 - u) + uv[1] * u) * (1 - v) + (uv[3] * (1 - u) + uv[2] * u) * v, mid) for u in np.linspace(0, 1, a + 1)] for v in np.linspace(0, 1, b + 1)]
        for j in range(b):
            for i in range(a):
                for t in ((G[j][i], G[j][i + 1], G[j + 1][i + 1]), (G[j][i], G[j + 1][i + 1], G[j + 1][i])):
                    if len(set(t)) == 3: I_.extend(t)
    return np.array(P_), np.array(N_), np.array(U_), np.array(M_), np.array(I_)

head = []; body = bytearray(); SC = 30.
for name, f, w, d in ALL:
    e = {'name': name, 'w': w, 'd': d}
    for lod in ('near', 'mid'):
        h = House(lod == 'mid'); f(h); P, N, U, M, I = finish(h); e['top'] = round(float(P[:, 1].max()), 2); rec = {'nv': len(P), 'ni': len(I), 'scale': SC}
        while len(body) % 4: body.append(0)
        rec['at'] = len(body); body += np.round(np.c_[P / SC, M[:, 1]] * 32767).clip(-32767, 32767).astype(np.int16).tobytes(); body += np.c_[np.round(N * 127), M[:, 0]].astype(np.int8).tobytes(); body += np.round((U % 300) * 100).astype(np.uint16).tobytes() if False else np.round(U * 100).clip(-32767, 32767).astype(np.int16).tobytes(); body += I.astype(np.uint16).tobytes(); e[lod] = rec; print(name, lod, len(P), 'corners', len(I) // 3, 'triangles', 'top', e['top'], flush=True)
        if lod == 'near': np.savez(f'{W}/home_{name}.npz', P=P, N=N, U=U, M=M, I=I)
    head.append(e)
j = json.dumps({'homes': head}, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(struct.pack('<I', len(j)) + j + bytes(body)) + c.flush(); open(f'{OUT}/homes.bin', 'wb').write(z); print(len(body), 'bytes,', len(z), 'packed')
