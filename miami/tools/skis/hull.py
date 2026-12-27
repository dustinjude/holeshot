"""Builds the ski: hull, deck, seat, cowl, mats, bars, jet and trim, and the pictures that go on it. Original design, drawn to the size and layout of a modern race runabout.
python hull.py <scratch folder>   writes ski.npz (near and far shapes) and the two pictures into public/skis/.  Axes: x to the bow, y up, z to the right, metres.
"""

import sys, json, re, os, numpy as np
from form import *
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
PUB = os.path.join(HERE, "../../public/skis/")
FIT = open(os.path.join(HERE, "../../src/gfx/skis/fit.ts")).read()
num = lambda t: A([float(v) for v in re.findall(r"-?[\d.]+", t)])
fit = lambda k, sub: num(re.search(k + r":.*?\b" + sub + r": (\[[^\]]*\]|-?[\d.]+)", FIT).group(1))  # the numbers shared with the game
PIVOT, AXIS, GRIP, OUTW = fit("bars", "pivot"), unit(fit("bars", "axis")), fit("grip", "at"), unit(fit("grip", "out"))
NOZ = fit("nozzle", "pivot")

# finishes: rough, metal, coat; the last number is the moving part (0 hull, 1 bars, 2 nozzle) with .5 added where the paint picture counts
GEL = (0.30, 0.0, 1.0, 0.5)
GELB = (0.38, 0, 0.7, 0)
PLA = (0.55, 0, 0.12, 0)
RUB = (0.82, 0, 0, 0)
VIN = (0.60, 0, 0, 0.5)
MAT = (0.93, 0, 0, 0.5)
ALU = (0.34, 1, 0, 0)
STE = (0.22, 1, 0, 0)
BLACK = (0.010, 0.0105, 0.012)
DARK = (0.018, 0.0185, 0.020)
SOOT = (0.006, 0.006, 0.0065)
GREY = (0.045, 0.046, 0.05)
SILV = (0.55, 0.56, 0.58)
part = lambda m, p: (m[0], m[1], m[2], p)

X = [-1.50, -1.30, -1.05, -0.85, -0.55, -0.20, 0.10, 0.30, 0.50, 0.70, 0.90, 1.10, 1.28, 1.42, 1.53, 1.60, 1.64]
bondy = [0.085, 0.085, 0.085, 0.085, 0.087, 0.092, 0.10, 0.108, 0.118, 0.13, 0.145, 0.162, 0.18, 0.195, 0.205, 0.212, 0.215]
bondz = [0.545, 0.565, 0.582, 0.59, 0.60, 0.605, 0.605, 0.602, 0.595, 0.58, 0.55, 0.495, 0.42, 0.325, 0.225, 0.125, 0.03]
keel = [-0.345, -0.36, -0.368, -0.37, -0.372, -0.374, -0.375, -0.374, -0.368, -0.35, -0.315, -0.255, -0.17, -0.075, 0.02, 0.10, 0.16]
chy = [-0.165, -0.165, -0.163, -0.16, -0.158, -0.155, -0.15, -0.142, -0.13, -0.108, -0.07, -0.015, 0.05, 0.105, 0.15, 0.18, 0.20]
chz = [0.50, 0.51, 0.52, 0.522, 0.522, 0.52, 0.515, 0.507, 0.492, 0.46, 0.405, 0.325, 0.235, 0.15, 0.08, 0.035, 0.008]
o = np.ones(len(X))
L = lambda a, b, t: A(a) * (1 - t) + A(b) * t
k0 = A(keel)
zz = o * 0
led = np.interp(X, [0.7, 1.5], [0.024, 0.002])
HULL = Loft(
    X,
    [
        (k0, zz, 0.0 * o, 0, 2),
        (L(k0, chy, 0.36), L(zz, chz, 0.36), 0.006 * o, 0, 1),
        (L(k0, chy, 0.36) - 0.002, L(zz, chz, 0.36) + led, 0.006 * o, 0.0, 2),
        (L(k0, chy, 0.70) - 0.010, L(zz, chz, 0.70), 0.006 * o, 0, 1),
        (L(k0, chy, 0.70) - 0.012, L(zz, chz, 0.70) + led, 0.006 * o, 0.0, 2),
        (A(chy) - 0.016, A(chz) - 0.012, 0.010 * o, 0, 1),
        (A(chy) + 0.004, A(chz) + np.interp(X, [0.7, 1.6], [0.022, 0.003]), 0.012 * o, 0.006, 4),
        (A(bondy) - 0.02, A(bondz) - 0.008, 0 * o, 0, 1),
    ],
)

d1y = [0.140, 0.172, 0.185, 0.185, 0.178, 0.178, 0.195, 0.232, 0.285, 0.325, 0.335, 0.315, 0.285, 0.255, 0.235, 0.222, 0.218]
d1z = [0.528, 0.538, 0.552, 0.558, 0.564, 0.566, 0.562, 0.552, 0.535, 0.510, 0.470, 0.405, 0.325, 0.235, 0.150, 0.075, 0.015]
d2y = [0.152, 0.180, 0.196, 0.197, 0.190, 0.190, 0.210, 0.258, 0.325, 0.375, 0.385, 0.360, 0.320, 0.280, 0.250, 0.230, 0.220]
d2z = [0.475, 0.490, 0.500, 0.505, 0.508, 0.508, 0.502, 0.488, 0.462, 0.425, 0.375, 0.310, 0.235, 0.165, 0.100, 0.050, 0.010]
d3y = [0.155, 0.165, 0.135, 0.060, 0.052, 0.052, 0.055, 0.110, 0.255, 0.345, 0.372, 0.355, 0.320, 0.282, 0.252, 0.231, 0.221]
d3z = [0.455, 0.460, 0.468, 0.470, 0.470, 0.470, 0.462, 0.445, 0.415, 0.372, 0.318, 0.255, 0.190, 0.130, 0.078, 0.038, 0.008]
d4y = [0.160, 0.165, 0.135, 0.060, 0.052, 0.052, 0.055, 0.115, 0.275, 0.385, 0.420, 0.398, 0.352, 0.302, 0.262, 0.235, 0.222]
d4z = [0.300, 0.282, 0.272, 0.268, 0.262, 0.258, 0.258, 0.270, 0.290, 0.295, 0.265, 0.210, 0.150, 0.100, 0.058, 0.028, 0.006]
d5y = [0.172, 0.232, 0.262, 0.262, 0.255, 0.255, 0.280, 0.340, 0.430, 0.482, 0.488, 0.455, 0.396, 0.328, 0.274, 0.239, 0.223]
d5z = [0.255, 0.215, 0.236, 0.238, 0.238, 0.236, 0.236, 0.240, 0.238, 0.225, 0.195, 0.150, 0.105, 0.068, 0.038, 0.018, 0.004]
d6y = [0.188, 0.318, 0.352, 0.350, 0.330, 0.325, 0.380, 0.470, 0.530, 0.548, 0.535, 0.488, 0.418, 0.342, 0.280, 0.241, 0.224]
d6z = [0.200, 0.165, 0.196, 0.205, 0.205, 0.205, 0.205, 0.205, 0.195, 0.175, 0.145, 0.110, 0.075, 0.045, 0.025, 0.012, 0.003]
d7y = [0.192, 0.328, 0.366, 0.365, 0.345, 0.345, 0.410, 0.520, 0.580, 0.582, 0.560, 0.506, 0.430, 0.350, 0.283, 0.243, 0.225]
R = np.interp(X, [1.1, 1.6], [1, 0.1])
DECK = Loft(
    X,
    [
        (A(bondy) + 0.034, A(bondz) - 0.012, 0 * o, -0.010 * R, 3),
        (d1y, d1z, 0.022 * R, 0.002, 2),
        (d2y, d2z, 0.020 * R, 0, 2),
        (d3y, d3z, 0.028 * R, 0, 3),
        (d4y, d4z, 0.034 * R, 0, 2),
        (d5y, d5z, 0.05 * R, 0.004 * R, 3),
        (d6y, d6z, 0.03 * R, 0.006 * R, 3),
        (d7y, zz, 0 * o, 0, 1),
    ],
)


class Deck(Loft):
    def section(s, x):
        P, t = super().section(x)
        k = min(1, max(0, (-1.418 - x) / 0.082))
        y = P[:, 1]
        P[:, 1] = 0.112 + (y - 0.112) * np.sqrt(max(0, 1 - k**2.6)) if k > 0 else y
        return P, t


DECK.__class__ = Deck

SX = [-1.262, -1.25, -1.20, -1.10, -0.95, -0.82, -0.755, -0.715, -0.68, -0.58, -0.44, -0.25, -0.05, 0.08, 0.16, 0.205, 0.215]
so = np.ones(len(SX))
sty = A([0.425, 0.478, 0.523, 0.548, 0.556, 0.556, 0.546, 0.502, 0.474, 0.459, 0.455, 0.464, 0.500, 0.545, 0.575, 0.582, 0.56])
swz = [0.07, 0.105, 0.132, 0.152, 0.166, 0.172, 0.172, 0.168, 0.163, 0.158, 0.155, 0.154, 0.150, 0.145, 0.138, 0.128, 0.11]
sbz = [0.12, 0.150, 0.178, 0.200, 0.213, 0.217, 0.218, 0.218, 0.218, 0.217, 0.216, 0.215, 0.213, 0.210, 0.205, 0.195, 0.17]
sby = PchipInterpolator(X, A(d6y))(SX) + 0.012
sby[:3] = [0.40, 0.375, 0.366]
dip = A([0.01, 0.02, 0.025, 0.026, 0.026, 0.028, 0.028, 0.030, 0.032, 0.034, 0.034, 0.034, 0.030, 0.028, 0.028, 0.03, 0.02])
SEAT = Loft(
    SX,
    [
        (sby - 0.02, A(sbz) - 0.012, 0 * so, 0, 1),
        (sby + 0.004, A(sbz) + 0.004, 0.008 * so, -0.010, 4),
        (sty - dip, swz, 0.022 * so, -0.006, 4),
        (sty - 0.003, A(swz) * 0.45, 0.03 * so, -0.0015, 3),
        (sty, 0 * so, 0 * so, 0, 1),
    ],
)
CX = [0.50, 0.515, 0.58, 0.70, 0.85, 1.00, 1.15, 1.27, 1.325, 1.345]
co = np.ones(len(CX))
ccy = A([0.690, 0.724, 0.720, 0.697, 0.652, 0.590, 0.517, 0.450, 0.416, 0.398])
csz = [0.150, 0.180, 0.195, 0.200, 0.188, 0.160, 0.115, 0.062, 0.030, 0.008]
csy = A([0.655, 0.686, 0.686, 0.664, 0.621, 0.565, 0.497, 0.437, 0.409, 0.396])
cez = [0.180, 0.214, 0.226, 0.235, 0.225, 0.195, 0.145, 0.085, 0.045, 0.014]
cey = [0.580, 0.584, 0.580, 0.560, 0.533, 0.495, 0.448, 0.412, 0.396, 0.391]
COWL = Loft(
    CX,
    [
        (A(cey) - 0.02, A(cez) - 0.02, 0 * co, 0, 1),
        (cey, cez, 0.010 * co, -0.006, 3),
        (csy, csz, 0.018 * co, 0.003, 3),
        (csy + (ccy - csy) * 0.55 - 0.004, A(csz) * 0.50, 0.014 * co, 0, 1),
        (csy + (ccy - csy) * 0.55 + 0.007, A(csz) * 0.43, 0.010 * co, -0.001, 3),
        (ccy, 0 * co, 0 * co, 0, 1),
    ],
)

# where each surface lies on the picture: left, top, width, height in pixels of 2048, then the stretch of x and the lines of the section it covers
N = 2048
RECT = {
    "deck": (8, 8, 2032, 880, -1.50, 1.64, 0, 7),
    "side": (8, 900, 2032, 230, -1.50, 1.64, 6, 7),
    "cowl": (8, 1142, 980, 430, 0.50, 1.345, 0, 5),
    "seat": (1000, 1142, 1040, 430, -1.262, 0.215, 0, 4),
    "mat": (8, 1584, 1300, 170, -1.06, 0.30, 0, 1),
    "aft": (1320, 1584, 420, 170, -1.425, -1.075, 0, 1),
    "one": (1900, 1960, 40, 40, 0, 1, 0, 1),
    "two": (1950, 1960, 40, 40, 0, 1, 0, 1),
    "blank": (2000, 1960, 40, 40, 0, 1, 0, 1),
}
SPOT = lambda n: A([(RECT[n][0] + 20) / N, (RECT[n][1] + 20) / N])
SPAN = {}


def even(loft, name, m=60):
    """how the lines of a section are spread over the picture: by how long each stretch is, taken over the whole craft"""
    r = RECT[name]
    q = [loft.section(x) for x in np.linspace(r[4] + 0.02, r[4] + (r[5] - r[4]) * 0.8, m)]
    t = q[0][1]
    l = np.mean([np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]) for a, _ in q], 0)
    a, b = np.interp([r[6], r[7]], t, l)
    SPAN[name] = (t, (l - a) / (b - a), b - a)
    return SPAN[name]


def uv(name, x, s):
    r = RECT[name]
    t, l, _ = SPAN[name] if name in SPAN else (A([r[6], r[7]]), A([0, 1]), 1)
    return np.stack([(r[0] + (np.asarray(x) - r[4]) / (r[5] - r[4]) * r[2]) / N, (r[1] + np.interp(s, t, l) * r[3]) / N], -1)


for n, l in (("deck", DECK), ("side", HULL), ("cowl", COWL), ("seat", SEAT)):
    even(l, n)


def lay(loft, xs, name=None, s0=None, s1=None, C=BLACK, M=GEL, every=1):
    G, t = loft.grid(xs)
    k = np.arange(len(t)) if s0 is None else np.nonzero((t >= s0 - 1e-6) & (t <= s1 + 1e-6))[0]
    if every > 1:
        keep = [i for i in k if (abs(t[i] - round(t[i])) < 0.075) or i in (k[0], k[-1])]
        c = sorted(set(int(round(t[i])) for i in keep))
        k = A(sorted({min((i for i in k), key=lambda i: abs(t[i] - q)) for q in c} | {k[0], k[-1]}))
    G = G[:, k]
    t = t[k]
    u = None if name is None else uv(name, np.repeat(A(xs)[:, None], len(t), 1), np.repeat(t[None], len(xs), 0))
    return surface(G, uv=u, C=C, M=(*M[:3], 0 if name is None else 0.5))


def stations(a, b, n, dense=()):
    x = np.linspace(a, b, n)
    for c, w, m in dense:
        x = np.concatenate([x, np.linspace(c - w, c + w, m)])
    x = np.unique(np.round(x[(x >= a) & (x <= b)], 4))
    return x[np.concatenate([[True], np.diff(x) > 0.004])]


def louvre(x, y, z, l, w, a, C=SOOT):
    return move(box((l, 0.004, w), 0.0015, C, PLA), turn((0, 0, 1), a), (x, y, z))


def on(loft, x, s):
    P, t = loft.section(x)
    i = np.interp(s, t, np.arange(len(t)))
    return A([np.interp(i, np.arange(len(t)), P[:, k]) for k in range(3)])


def patch(loft, x0, x1, s0, s1, nx, ns, lift, name, C, M, inset=0.012, edge=True, xs=None):
    """a slab that lies on a surface, `lift` thick, with a soft edge"""
    xs = np.linspace(x0, x1, nx) if xs is None else xs
    ss = np.linspace(s0, s1, ns)
    G = A([[on(loft, x, s) for s in ss] for x in xs])
    n = surface(G)["N"].reshape(G.shape)
    s = surface(G + n * lift, C=C, M=M)
    r = RECT.get(name)
    if name:
        u, v = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ns), indexing="ij")
        s["M"][:, 3] = 0.5
        s["UV"] = np.stack([(r[0] + u * r[2]) / N, (r[1] + v * r[3]) / N], -1).reshape(-1, 2)
    if not edge:
        return s
    ring = (
        [(i, 0) for i in range(nx)]
        + [(nx - 1, j) for j in range(1, ns)]
        + [(i, ns - 1) for i in range(nx - 2, -1, -1)]
        + [(0, j) for j in range(ns - 2, 0, -1)]
    )
    c = G.reshape(-1, 3).mean(0)
    T = A([G[i, j] + n[i, j] * lift for i, j in ring])
    B0 = A([G[i, j] - n[i, j] * 0.002 for i, j in ring])
    out = T - c
    B0 = B0 + unit(out) * lift * 0.5
    m = len(ring)
    P = np.concatenate([T, B0])
    F = []
    for i in range(m):
        j = (i + 1) % m
        F += [[i, m + i, m + j], [i, m + j, j]]
    e = shape(P, F, None, None, C, M)
    if (e["N"][:m] * unit(out)).sum() < 0:
        e = shape(P, A(F)[:, ::-1], None, None, C, M)
    if name:
        e["UV"][:] = [(r[0] + 2) / N, (r[1] + 2) / N]
        e["M"][:, 3] = 0.5
    return join(s, e)


def number(loft, x0, x1, s0, s1, side, nx=5, ns=4, lift=0.004):
    """a plate for the racing number that follows the bodywork; the picture is drawn by the game"""
    s = patch(loft, x0, x1, s0, s1, nx, ns, lift, None, (0.8, 0.8, 0.8), (0.42, 0, 0.35, 0))
    s["M"][: nx * ns, 3] = 0.25
    u, v = np.meshgrid(np.linspace(0, 1, nx), np.linspace(1, 0, ns), indexing="ij")
    s["UV"][: nx * ns] = np.stack([u, v], -1).reshape(-1, 2)
    s["C"][nx * ns :] = 0.02
    if side < 0:
        s = mirror(s)
        s["UV"][: nx * ns, 0] = 1 - s["UV"][: nx * ns, 0]
    return s


def tail(nx=5):
    y = np.linspace(-0.105, 0.105, nx)
    xs = np.linspace(-1.428, -1.322, 4)
    G = A([[on(DECK, x, np.interp(abs(z), [0, 0.2], [7, 6.05])) * A([1, 1, 0]) + A([0, 0, z]) for z in y] for x in xs])
    n = surface(G)["N"]
    n *= np.sign(n[:, 1:2])
    s = surface(G + n.reshape(G.shape) * 0.004, C=(0.8, 0.8, 0.8), M=(0.42, 0, 0.35, 0.25))
    if s["N"][:, 1].mean() < 0:
        s["F"] = s["F"][:, ::-1]
        s["N"] *= -1
    u, v = np.meshgrid(np.linspace(1, 0, 4), np.linspace(0, 1, nx), indexing="ij")
    s["UV"] = np.stack([v, u], -1).reshape(-1, 2)
    return s


def bumper(n_side, ring):
    """the rubber rail over the joint of hull and deck, all the way round"""
    xs = stations(-1.44, 1.638, n_side, ((1.55, 0.09, 8),))
    py, pz = PchipInterpolator(X, bondy), PchipInterpolator(X, bondz)
    P = [[x, py(x) + 0.005, pz(x)] for x in xs]
    c = [[-1.538, 0.089, 0], [-1.538, 0.089, 0.20], [-1.536, 0.089, 0.38], [-1.530, 0.089, 0.46], [-1.512, 0.089, 0.515], [-1.478, 0.09, 0.541]]
    P = A(c + P + [[1.655, 0.222, 0]])
    d = unit(np.gradient(P, axis=0))
    out = unit(np.cross(d, [0, 1, 0]))
    out *= np.sign((out * (P - A([-0.2, 0, 0]))).sum(1, keepdims=True) + 1e-9)
    sm = A([[-0.012, -0.036], [0.010, -0.034], [0.020, -0.022], [0.022, 0], [0.020, 0.020], [0.010, 0.032], [-0.012, 0.036]])
    if ring < 7:
        sm = sm[[0, 2, 4, 6]]
    else:
        sm = A(
            [
                [-0.012, -0.036],
                [0.012, -0.034],
                [0.021, -0.020],
                [0.022, -0.0075],
                [0.0235, -0.005],
                [0.0235, 0.005],
                [0.022, 0.0075],
                [0.021, 0.020],
                [0.012, 0.032],
                [-0.012, 0.036],
            ]
        )
    G = P[:, None] + out[:, None] * sm[None, :, :1] + A([0, 1, 0]) * sm[None, :, 1:]
    s = surface(G, C=DARK, M=RUB)
    if ring >= 7:
        v = np.arange(len(s["P"])) % len(sm)
        k = (v == 4) | (v == 5)
        s["UV"][k] = SPOT("one")
        s["C"][k] = BLACK
        s["M"][k] = (0.35, 0, 0.6, 0.5)  # the coloured line let into it
    return s


def transom(full):
    """the flat stern with its tunnel for the pump, and what closes the deck above it"""
    a, t = HULL.section(-1.50)
    b, _ = DECK.section(-1.50)
    low = a[:, 1:]
    up = b[:, 1:]
    half = np.concatenate([low[low[:, 0] < 0.10], [[0.10, low[-1, 1]], [0.10, 0]]])
    pts = [(z, y) for y, z in half]
    poly = pts + [(-z, y) for z, y in pts[::-1]]
    from shapely.geometry import Polygon

    body = Polygon(poly).buffer(0)
    ar = (
        [(-0.155, -0.40), (-0.155, -0.215)]
        + [(-0.155 * np.cos(q), -0.215 + 0.150 * np.sin(q)) for q in np.linspace(0.1, np.pi - 0.1, 14 if full else 6)]
        + [(0.155, -0.215), (0.155, -0.40)]
    )
    hole = Polygon(ar)
    g = body.difference(hole)
    s = plate(Polygon([(x, y) for x, y in g.exterior.coords]), 0.004, (0.020, 0.021, 0.024), GELB, axis=0, bevel=0.0008)
    P = s["P"]
    P[:, [1, 2]] = P[:, [2, 1]]
    s["N"][:, [1, 2]] = s["N"][:, [2, 1]]
    s["F"] = s["F"][:, ::-1]
    s = move(s, at=(-1.50, 0, 0))
    # the tunnel: an arch that runs forward into the dark
    q = A(ar[1:-1])
    q = np.concatenate([[ar[0]], q, [ar[-1]]])
    G = A([[(x, y, z) for z, y in q] for x in (-1.505, -1.40, -1.05)])
    tn = surface(G, C=SOOT, M=PLA)
    if (tn["N"][:, 1] * (tn["P"][:, 1] + 0.30)).sum() > 0:
        tn["F"] = tn["F"][:, ::-1]
        tn["N"] *= -1
    back = shape(
        [(-1.05, -0.40, -0.155), (-1.05, -0.40, 0.155), (-1.05, -0.06, 0.155), (-1.05, -0.06, -0.155)], [[0, 1, 2], [0, 2, 3]], None, None, SOOT, PLA
    )
    back = back if back["N"][0, 0] < 0 else {**back, "F": back["F"][:, ::-1], "N": -back["N"]}
    return join(s, tn, back)


def jet(n):
    """pump, venturi and ride plate, which stay, and the steering nozzle, which swings"""
    x, y = NOZ[0], NOZ[1]
    at = lambda s: move(s, at=(x, y, 0))
    st = []
    st.append(
        at(lathe([(0.20, 0.098), (0.03, 0.098), (0.022, 0.104), (-0.002, 0.104), (-0.004, 0.098), (-0.004, 0.082)], n, (0.42, 0.43, 0.45), ALU))
    )
    if n > 10:
        for i in range(8):
            a = i / 8 * 2 * np.pi + 0.39
            st.append(
                at(move(lathe([(-0.010, 0.0), (-0.010, 0.0065), (0.0, 0.0065)], 6, SILV, STE), at=(-0.002, 0.092 * np.cos(a), 0.092 * np.sin(a))))
            )
        for a in (-0.62, 0.62, np.pi - 0.62, np.pi + 0.62):
            st.append(at(move(box((0.10, 0.012, 0.012), 0.003, (0.4, 0.41, 0.43), ALU), at=(0.05, 0.108 * np.cos(a), 0.108 * np.sin(a)))))
    # the plate the craft rides on, and its fins
    st.append(move(box((0.60, 0.012, 0.27), 0.004, (0.30, 0.31, 0.33), part(ALU, 0)), turn((0, 0, 1), 0.012), (-1.33, -0.362, 0)))
    if n > 10:
        for z in (-0.09, 0, 0.09):
            st.append(move(box((0.50, 0.012, 0.008), 0.003, (0.34, 0.35, 0.37), ALU), at=(-1.34, -0.371, z)))
        for z in (-0.135, 0.135):
            st.append(move(box((0.24, 0.075, 0.010), 0.003, DARK, PLA), at=(-1.50, -0.318, z)))
        # the cable that turns it, the hose of the cooling water, two drain plugs, the eye for a rope
        st.append(tube([(-1.30, -0.12, 0.13), (-1.42, -0.125, 0.125), (-1.50, -0.135, 0.108), (-1.545, -0.15, 0.092)], 0.006, 6, SILV, STE))
        st.append(tube([(-1.40, -0.10, -0.10), (-1.47, -0.09, -0.105), (-1.505, -0.10, -0.10), (-1.51, -0.12, -0.085)], 0.009, 6, SOOT, RUB))
        for z in (-0.30, 0.30):
            st.append(move(lathe([(-0.016, 0), (-0.016, 0.017), (-0.010, 0.021), (0, 0.021)], 10, DARK, PLA), at=(-1.502, -0.13, z)))
        st.append(
            move(
                tube(
                    [
                        (0.004, 0, -0.026),
                        (-0.018, 0, -0.026),
                        (-0.034, 0, -0.018),
                        (-0.040, 0, 0),
                        (-0.034, 0, 0.018),
                        (-0.018, 0, 0.026),
                        (0.004, 0, 0.026),
                    ],
                    0.0055,
                    6,
                    SILV,
                    STE,
                ),
                at=(-1.50, 0.045, 0),
            )
        )
        for z in (-0.42, 0.42):
            st.append(move(box((0.012, 0.035, 0.10), 0.004, (0.60, 0.02, 0.012), (0.2, 0, 1, 0.75)), at=(-1.503, 0.005, z)))
    P2 = part(ALU, 2)
    noz = [
        at(
            lathe(
                [
                    (0.030, 0.088),
                    (0.028, 0.094),
                    (-0.012, 0.094),
                    (-0.045, 0.088),
                    (-0.115, 0.066),
                    (-0.150, 0.062),
                    (-0.158, 0.064),
                    (-0.160, 0.060),
                    (-0.156, 0.053),
                    (-0.09, 0.052),
                    (-0.02, 0.06),
                ],
                n,
                (0.50, 0.51, 0.53),
                P2,
            )
        )
    ]
    noz.append(
        at(move(disc(A([0, 0, 0]), A([-1.0, 0, 0]), 0.06, n, A([0, 1.0, 0]), A([0, 0, 1.0]), (0.004, 0.005, 0.006), part(PLA, 2)), at=(-0.03, 0, 0)))
    )
    if n > 10:
        for s in (-1, 1):
            noz.append(
                at(
                    move(
                        lathe([(-0.010, 0), (-0.010, 0.013), (0.010, 0.013), (0.010, 0)], 10, SILV, part(STE, 2)),
                        basis((0, 1, 0), (1, 0, 0)),
                        (0, 0.098 * s, 0),
                    )
                )
            )
        noz.append(at(move(box((0.075, 0.010, 0.022), 0.003, (0.42, 0.43, 0.45), P2), turn((0, 1, 0), 0.0), (-0.035, 0, 0.096))))
        noz.append(
            at(move(lathe([(0, 0.061), (-0.004, 0.067), (-0.012, 0.067), (-0.016, 0.061)], n, (0.62, 0.63, 0.65), part(STE, 2)), at=(-0.128, 0, 0)))
        )
    return join(*st), join(*noz)


def bars(n):
    """everything that turns with the hands: tube, grips, levers, switch blocks, pad and display"""
    B, Gt, Pl, Al, St = part(PLA, 1), part(RUB, 1), part(PLA, 1), part(ALU, 1), part(STE, 1)
    g = GRIP
    q = OUTW
    m = A([1, 1, -1])
    s = []
    root = PIVOT + AXIS * 0.155 + A([0, 0, 0])
    inner = g - q * 0.075
    end = g + q * 0.066
    bend = root + A([-0.012, 0.030, 0.10])
    path = [root + A([0, -0.004, 0]), root + A([0, -0.002, 0.045]), bend, inner * 0.6 + bend * 0.4, inner, g]
    t = np.linspace(0, 1, 14 if n > 8 else 6)
    cs = CubicSpline(np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A(path), axis=0), axis=1))]), A(path))
    L1 = np.linalg.norm(np.diff(A(path), axis=0), axis=1).sum()
    half = cs(t * L1)
    one = [tube(half, 0.0112, n, (0.03, 0.031, 0.034), part((0.35, 1, 0, 0), 1), False)]
    grip = [
        tube(
            [g - q * (0.062 - i * 0.0104) for i in range(13 if n > 8 else 3)],
            [0.0172 + (0.0012 if i % 2 else 0) for i in range(13 if n > 8 else 3)],
            n,
            (0.012, 0.012, 0.013),
            Gt,
        ),
        tube([g - q * 0.068, g - q * 0.060], 0.0215, n, (0.012, 0.012, 0.013), Gt),
        tube([g + q * 0.058, g + q * 0.070, g + q * 0.073], [0.0205, 0.0205, 0.015], n, (0.012, 0.012, 0.013), Gt),
    ]
    one += grip
    if n > 8:
        f = unit(np.cross(q, [0, 1, 0]))
        f = f * np.sign(f[0])
        u = np.cross(q, f)
        u = u * np.sign(u[1])
        Rb = np.stack([f, u, np.cross(f, u)], 1)
        one.append(move(box((0.042, 0.040, 0.052), 0.008, DARK, B), Rb, g - q * 0.098))  # the block of switches
    side = join(*one)
    s += [side, mirror(side)]
    if n > 8:
        s.append(
            tube(
                [
                    g - q * 0.085 + f * 0.022 - u * 0.006,
                    g - q * 0.060 + f * 0.052 - u * 0.012,
                    g - q * 0.020 + f * 0.060 - u * 0.014,
                    g + q * 0.012 + f * 0.054 - u * 0.012,
                ],
                [0.006, 0.0062, 0.0056, 0.0048],
                7,
                (0.02, 0.02, 0.022),
                B,
                squash=0.7,
            )
        )  # the throttle lever, under the right index finger
        gl = g * m
        ql = q * m
        fl = f * m
        ul = u * m
        s.append(
            move(
                lathe([(0, 0), (0.010, 0), (0.010, 0.0085), (0, 0.0085)], 10, (0.55, 0.012, 0.012), part((0.4, 0, 0.3, 0), 1)),
                basis(-fl, ql),
                gl - ql * 0.098 - fl * 0.022 + ul * 0.008,
            )
        )
        s.append(
            move(box((0.012, 0.007, 0.012), 0.002, (0.02, 0.30, 0.06), B), basis(-fl, ul), gl - ql * 0.098 - fl * 0.021 - ul * 0.009)
        )  # stop and start
        s.append(
            tube(
                [
                    gl - ql * 0.110 - fl * 0.010 - ul * 0.018 + A([-0.012 * np.cos(a) * 0.6, -0.012 - a * 0.0022, 0.012 * np.sin(a)])
                    for a in np.linspace(0, 20, 64)
                ],
                0.0022,
                5,
                (0.5, 0.012, 0.012),
                part((0.45, 0, 0.2, 0), 1),
                False,
            )
        )  # the coiled cord of the stop switch
        s.append(
            tube(
                [
                    g - q * 0.112,
                    g - q * 0.125 + A([0.02, -0.03, -0.01]),
                    g * 0.45 + root * 0.55 + A([0.035, -0.075, 0]),
                    A(PIVOT) + A([0.045, 0.03, 0.035]),
                    A(PIVOT) + A([0.04, -0.03, 0.02]),
                ],
                0.0036,
                6,
                SOOT,
                part(RUB, 1),
                False,
            )
        )
        s.append(
            tube(
                [
                    gl - ql * 0.112,
                    gl - ql * 0.125 + A([0.02, -0.03, 0.01]),
                    gl * 0.45 + root * 0.55 + A([0.035, -0.075, 0]),
                    A(PIVOT) + A([0.045, 0.03, -0.035]),
                    A(PIVOT) + A([0.04, -0.03, -0.02]),
                ],
                0.0036,
                6,
                SOOT,
                part(RUB, 1),
                False,
            )
        )
    Rs = basis(AXIS, (1, 0, 0))
    s.append(move(tube([(0, 0, 0), (0.08, 0, 0), (0.16, 0, 0)], [0.030, 0.026, 0.024], n, DARK, B), Rs, PIVOT - AXIS * 0.02))
    s.append(move(box((0.034, 0.056, 0.115), 0.008, (0.035, 0.036, 0.04), Al), Rs, root + AXIS * 0.004))
    face = basis(unit(A([-0.55, 0.835, 0])), (1, 0, 0))
    s.append(
        move(box((0.040, 0.062, 0.20), 0.012, (0.014, 0.0145, 0.016), part((0.7, 0, 0, 0), 1)), face, root + AXIS * 0.030 + A([0.004, 0, 0]))
    )  # the pad over the clamp
    # the display: a small screen in a hooded frame just ahead of the pad, tilted up at the rider
    scr = basis(unit(A([-0.80, 0.60, 0])), (0.6, 0.8, 0))
    c = root + AXIS * 0.030 + A([0.058, 0.016, 0])
    s.append(move(box((0.022, 0.078, 0.134), 0.008, SOOT, part((0.3, 0, 0.6, 0), 1)), scr, c))
    d = move(
        shape(
            [(0, -0.030, -0.055), (0, -0.030, 0.055), (0, 0.030, 0.055), (0, 0.030, -0.055)],
            [[0, 1, 2], [0, 2, 3]],
            None,
            [(1, 1), (0, 1), (0, 0), (1, 0)],
            (0, 0, 0),
            (0.12, 0, 1, 1.375),
        ),
        scr,
        c + A([-0.80, 0.60, 0]) * 0.0118,
    )
    if d["N"][0] @ A([-0.8, 0.6, 0]) < 0:
        d["F"] = d["F"][:, ::-1]
        d["N"] *= -1
    s.append(d)
    return join(*s)


def build(lod):
    """0 is what the player looks at all day, 1 is for the others near him and for shadows, 2 for far off"""
    P = []
    full = lod == 0
    ev = 1 if full else 2
    nx = [44, 30, 9][lod]
    if lod == 0:
        DECK.rn = SEAT.rn = COWL.rn = 2
        HULL.rn = 1
    else:
        for l in (HULL, DECK, SEAT, COWL):
            l.rn = 1 if lod == 1 and l is not HULL else 0
            l.rows = [(a, b, c, d, 1 if lod == 2 else max(1, min(2, n - 1))) for a, b, c, d, n in l.rows]
    bow = ((1.50, 0.13, 8),) if full else ()
    aft = ((-1.462, 0.038, 8),) if full else ((-1.47, 0.03, 3),) if lod == 1 else ()
    hx = stations(-1.50, 1.64, nx, bow)
    PR = lambda n: print(n, sum(len(q["F"]) for q in P)) if "-v" in sys.argv else None
    P.append(both(lay(HULL, hx, None, 0, 5.95 if full else 6, C=BLACK, M=GELB)))
    P.append(both(lay(HULL, hx, "side", 5.93 if full else 6, 7, C=BLACK, M=GEL)))
    dx = stations(-1.50, 1.64, nx, ((-0.95, 0.16, 9), (0.38, 0.22, 9)) + bow + aft if full else (((-0.95, 0.12, 3),) + aft if lod == 1 else ()))
    P.append(both(lay(DECK, dx, "deck", C=BLACK, M=GEL)))
    P.append(both(bumper([40, 24, 7][lod], 7 if full else 4)))
    P.append(transom(full))
    PR("hull deck rail stern")
    sx = stations(-1.262, 0.215, [20, 18, 6][lod], ((-0.725, 0.06, 7), (-1.235, 0.027, 5), (0.195, 0.02, 4)) if full else ((-0.725, 0.04, 3),))
    P.append(both(lay(SEAT, sx, "seat", C=DARK, M=VIN)))
    cx = stations(0.50, 1.345, [14, 11, 4][lod], ((0.515, 0.015, 4), (1.32, 0.025, 4)) if full else ())
    P.append(both(lay(COWL, cx, "cowl", C=BLACK, M=GEL)))
    j, noz = jet([20, 9, 6][lod])
    P.append(j)
    P.append(noz)
    PR("seat cowl jet")
    P.append(bars([12, 7, 4][lod]))
    PR("bars")
    P += [number(COWL, 0.74, 1.03, 1.16, 1.90, k, *((6, 4) if full or lod == 1 else (4, 3)), lift=0.004 if full else 0.007) for k in (1, -1)]
    P.append(tail(5 if lod < 2 else 3))
    if lod == 2:
        return join(*P)
    P.append(
        both(
            patch(
                DECK,
                -1.045,
                0.275,
                3.17,
                3.95,
                40 if full else 8,
                5 if full else 2,
                0.007,
                "mat",
                (0.022, 0.0225, 0.024),
                MAT,
                xs=stations(-1.045, 0.275, 34 if full else 8)[:] if False else None,
            )
        )
    )
    P.append(both(patch(DECK, -1.425, -1.075, 2.12, 4.6, 14 if full else 3, 9 if full else 3, 0.007, "aft", (0.022, 0.0225, 0.024), MAT)))
    PR("mats")
    # sponsons: the blades on the hull's sides that hold it in a turn
    for sgn in (1, -1):
        a = [on(HULL, x, 6.35) for x in np.linspace(-1.40, -0.62, 9 if full else 3)]
        w = np.interp(np.linspace(0, 1, len(a)), [0, 0.12, 0.75, 1], [0.030, 0.046, 0.040, 0.006])
        G = []
        for p, ww in zip(a, w):
            G.append(
                [
                    p + A([0, 0.030, -0.010]),
                    p + A([0, 0.028, ww * 0.55]),
                    p + A([0, 0.006, ww]),
                    p + A([0, -0.020, ww * 0.94]),
                    p + A([0, -0.026, ww * 0.80]),
                    p + A([0, -0.022, -0.012]),
                ]
            )
        s = surface(A(G)[:, ::-1], C=DARK, M=PLA)
        cap = [shape(A(G)[i], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]], None, None, DARK, PLA) for i in (0, -1)]
        cap[0] = cap[0] if cap[0]["N"][0, 0] < 0 else {**cap[0], "F": cap[0]["F"][:, ::-1], "N": -cap[0]["N"]}
        s = join(s, *cap)
        if full:
            s = join(
                s,
                *[
                    move(
                        lathe([(-0.003, 0), (-0.003, 0.007), (0.004, 0.007)], 7, SILV, STE),
                        basis((0, 0, -1), (1, 0, 0)),
                        on(HULL, x, 6.35) + A([0, 0.004, np.interp(x, [-1.40, -1.2, -0.8, -0.62], [0.030, 0.044, 0.040, 0.006]) + 0.001]),
                    )
                    for x in (-1.28, -1.02, -0.78)
                ]
            )
        P.append(s if sgn > 0 else mirror(s))
    PR("sponsons")
    # the dash between seat and cowl
    G = []
    dxs = [0.19, 0.22, 0.30, 0.40, 0.50, 0.60] if full else [0.19, 0.40, 0.60]
    for x in dxs:
        t = np.interp(x, [0.19, 0.22, 0.30, 0.42, 0.6], [0.555, 0.590, 0.628, 0.662, 0.690])
        w = np.interp(x, [0.19, 0.3, 0.45, 0.6], [0.150, 0.165, 0.172, 0.17])
        b = on(DECK, x, 5.9)[1] - 0.01
        G.append([[x, b, w + 0.03], [x, t - 0.035, w + 0.012], [x, t - 0.008, w - 0.018], [x, t, w - 0.05], [x, t + 0.004, 0]])
    P.append(both(surface(A(G), C=(0.013, 0.0135, 0.015), M=(0.74, 0, 0, 0))))
    if full:
        # vents: louvres let into the shoulder ahead of the knees, and two slots in the cowl
        for sgn in (1, -1):
            v = [patch(DECK, 0.36, 0.66, 4.35, 5.45, 7, 4, 0.0035, None, SOOT, PLA)]
            for x in np.linspace(0.40, 0.62, 5):
                p = on(DECK, x, 4.45)
                q2 = on(DECK, x - 0.045, 5.4)
                d = q2 - p
                v.append(
                    move(
                        box((np.linalg.norm(d), 0.007, 0.034), 0.002, DARK, PLA),
                        basis(d, (0, 0.5, 1)),
                        (p + q2) / 2 + unit(np.cross(d, A([1, 0, 0]))) * 0 + A([0, 0.006, 0.014]),
                    )
                )
            c = [patch(COWL, 0.66, 0.86, 2.12, 2.86, 7, 3, 0.0025, None, SOOT, PLA)]
            for x in (0.69, 0.74, 0.79, 0.84):
                p = on(COWL, x, 2.18)
                q2 = on(COWL, x, 2.82)
                d = q2 - p
                c.append(move(box((np.linalg.norm(d), 0.005, 0.030), 0.0015, DARK, PLA), basis(d, (0.4, 1, 0)), (p + q2) / 2 + A([0, 0.006, 0])))
            s = join(*v, *c)
            P.append(s if sgn > 0 else mirror(s))
        # the nose: a rubber cap and the eye for the bow line
        P.append(move(box((0.07, 0.085, 0.10), 0.024, DARK, RUB, (0.75, 0.55)), at=(1.632, 0.214, 0)))
        P.append(
            move(
                tube([(0, 0, -0.022), (0.022, 0, -0.018), (0.030, 0, 0), (0.022, 0, 0.018), (0, 0, 0.022)], 0.005, 6, SILV, STE, False),
                turn((0, 0, 1), -0.7),
                (1.52, 0.055, 0),
            )
        )
        # the strap across the seat and its fittings
    return join(*P)
