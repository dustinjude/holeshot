"""Paints the ski and packs it: python paint.py <scratch folder>. Writes public/skis/ski-m.webp (red: second colour, green: first colour, blue: how open to the sky,
alpha: how dark and dull the finish is), ski-n.webp (the shape's fine relief) and <scratch>/ski.glb with three shapes: near, mid, far."""

import sys, copy, numpy as np

S = sys.argv[1]
sys.path.insert(0, S)
import hull
from hull import *
import bake, export
from scipy.interpolate import PchipInterpolator as PI

sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rng = np.random.default_rng(4)
two = np.zeros((N, N), np.float32)
one = two.copy()
ao = np.ones((N, N), np.float32)
dull = np.full((N, N), 0.5, np.float32)
nrm = np.zeros((N, N, 3), np.float32)
nrm[..., 2] = 1
wor = nrm.copy()
have = np.zeros((N, N), bool)
fine = {k: copy.copy(v) for k, v in dict(deck=DECK, side=HULL, cowl=COWL, seat=SEAT).items()}
for v in fine.values():
    v.rn = 9
    v.rows = [(a, b, c, d, max(n, 10) if n > 1 else 1) for a, b, c, d, n in v.rows]


def field(name):
    """for every dot of a part's picture: x, the line of the section, metres along the section, and the place in space"""
    X0, Y0, w, h, x0, x1, s0, s1 = RECT[name]
    x = x0 + (np.arange(w) + 0.5) / w * (x1 - x0)
    t, l, L = SPAN[name]
    q = (np.arange(h) + 0.5) / h
    k = (t >= s0 - 1e-6) & (t <= s1 + 1e-6)
    s = np.interp(q, l[k], t[k])
    P = np.zeros((h, w, 3))
    step = 8
    xi = np.arange(0, w + step - 1, step).clip(0, w - 1)
    Q = []
    for i in xi:
        p, tt = fine[name].section(x[i])
        Q.append(np.stack([np.interp(s, tt, p[:, k]) for k in range(3)], -1))
    Q = A(Q)
    for k in range(3):
        P[..., k] = CubicSpline(xi, Q[..., k], axis=0)(np.arange(w)).T if len(set(xi)) == len(xi) else 0
    return (
        np.broadcast_to(x, (h, w)),
        np.broadcast_to(s[:, None], (h, w)),
        np.broadcast_to((q * L)[:, None], (h, w)),
        P,
        (slice(Y0, Y0 + h), slice(X0, X0 + w)),
        lambda ss: np.interp(ss, t, l) * L,
    )


def relief(P, H):
    """the way the surface faces at every dot, with a relief of H metres on it"""
    dv, du = np.gradient(P, axis=(0, 1))
    lu = np.linalg.norm(du, axis=-1, keepdims=True) + 1e-9
    lv = np.linalg.norm(dv, axis=-1, keepdims=True) + 1e-9
    n = unit(np.cross(dv, du))
    n *= np.sign((n * (P - A([0, 0.05, 0]) * 1 - P * A([1, 0, 0]))).mean())
    hv, hu = np.gradient(H)
    return n, unit(n - du / lu * (hu[..., None] / lu) - dv / lv * (hv[..., None] / lv))


def blade(x, l, pts, e=0.0011):
    """a stripe: pts are (x, middle, half width) in metres"""
    p = A(pts, float)
    c = PI(p[:, 0], p[:, 1])(x)
    w = PI(p[:, 0], p[:, 2])(x)
    d = w - abs(l - c)
    k = np.sqrt(1 + PI(p[:, 0], p[:, 1]).derivative()(x) ** 2)
    m = sm(-e, e, d / k) * (w > 1e-4)
    return np.where((x >= p[0, 0]) & (x <= p[-1, 0]), m, 0)


def noise(h, w, f):
    return nd.gaussian_filter(rng.standard_normal((h, w)), f) * f * 3.5


for name in ("deck", "side", "cowl", "seat"):
    x, s, l, P, at, L = field(name)
    h, w = x.shape
    H = np.zeros((h, w))
    a = np.zeros((h, w))
    b = a.copy()
    d = np.full((h, w), 0.5)
    if name == "deck":
        a = blade(
            x,
            l,
            [
                (-1.50, L(1.45), 0.017),
                (-0.6, L(1.5), 0.019),
                (0.05, L(1.52), 0.022),
                (0.40, L(2.0), 0.030),
                (0.75, L(3.3), 0.050),
                (1.05, L(4.4), 0.045),
                (1.30, L(5.1), 0.020),
                (1.46, L(5.4), 0.0),
            ],
        )
        b = blade(
            x,
            l,
            [
                (-1.50, L(1.45) - 0.030, 0.004),
                (-0.6, L(1.5) - 0.032, 0.005),
                (0.05, L(1.52) - 0.036, 0.006),
                (0.40, L(2.0) - 0.050, 0.009),
                (0.75, L(3.3) - 0.078, 0.014),
                (1.05, L(4.4) - 0.068, 0.012),
                (1.30, L(5.1) - 0.034, 0.006),
                (1.42, L(5.4) - 0.02, 0.0),
            ],
        )
        a = np.maximum(a, blade(x, l, [(-1.50, L(5.85), 0.020), (-1.35, L(5.85), 0.016), (-1.18, L(5.75), 0.0)]))
        b = np.maximum(b, blade(x, l, [(-1.50, L(5.85) - 0.032, 0.005), (-1.35, L(5.85) - 0.027, 0.004), (-1.2, L(5.75) - 0.02, 0.0)]))
        g = np.exp(-(((s - 0.98) / 0.012) ** 2)) * 0
        H -= 0.0012 * g
    if name == "side":
        T = L(7)
        a = blade(x, l, [(-1.50, T * 0.66, 0.034), (-0.4, T * 0.66, 0.030), (0.6, T * 0.70, 0.018), (1.25, T * 0.74, 0.0)])
        b = blade(x, l, [(-1.50, T * 0.40, 0.010), (-0.4, T * 0.42, 0.009), (0.5, T * 0.50, 0.005), (1.0, T * 0.56, 0.0)])
    if name == "cowl":
        a = blade(x, l, [(0.50, L(3.62), 0.020), (0.8, L(3.62), 0.019), (1.1, L(3.6), 0.015), (1.33, L(3.6), 0.009)])
        b = blade(x, l, [(0.50, L(3.62) - 0.030, 0.004), (0.8, L(3.62) - 0.028, 0.004), (1.1, L(3.6) - 0.022, 0.003), (1.33, L(3.6) - 0.013, 0.002)])
        g = np.exp(-(((s - 0.98) / 0.03) ** 2))
        H -= 0.002 * g
        d += 0.3 * g
    if name == "seat":
        pip = np.exp(-(((l - L(2.0)) / 0.0032) ** 2))
        H += 0.0022 * pip
        a = sm(0.35, 0.65, pip)
        for ss in (2.12, 3.0):
            st = np.exp(-(((l - L(ss)) / 0.0016) ** 2))
            H -= 0.0016 * st
            dash = np.modf(x / 0.007)[0] % 1
            H += 0.0012 * st * ((dash < 0.62) & (dash > 0.05))
            d += 0.18 * st
        H -= 0.0011 * np.exp(-(((l - L(1.06)) / 0.002) ** 2))
        peb = noise(h, w, 1.1) * 0.000045
        mid = sm(3.02, 3.08, s) * sm(-0.70, -0.68, x) * (1 - sm(0.05, 0.07, x))
        rib = np.cos(x / 0.026 * 2 * np.pi) ** 2
        H += peb + mid * rib * 0.0011
        d += 0.10 * mid * (1 - rib) + peb * 600
        step = sm(0.0, 0.02, 0.0225 - abs(x + 0.715))
        H -= 0.0008 * np.exp(-(((x + 0.665) / 0.002) ** 2)) * (s > 1.1)
    if name != "seat":
        d += noise(h, w, 24) * 0.02
    n0, n1 = relief(P, nd.gaussian_filter(H, 0.6))
    wor[at] = n1
    have[at] = True
    one[at] = a
    two[at] = b * (1 - a)
    dull[at] = d


def mat(name, ph):
    X0, Y0, w, h, x0, x1, _, _ = RECT[name]
    W = x1 - x0
    Hh = 0.205 if name == "mat" else 0.30
    u, v = np.meshgrid((np.arange(w) + 0.5) / w * W, (np.arange(h) + 0.5) / h * Hh)
    q = 0.024
    f = lambda c: abs(((c / q) % 1) - 0.5) * q
    g = np.minimum(f((u + v * 1.0) * 0.7071), f((u - v * 1.0) * 0.7071))
    ed = np.minimum(np.minimum(u, W - u), np.minimum(v, Hh - v))
    m = sm(0.012, 0.014, ed)
    gr = (1 - sm(0.0008, 0.0022, g)) * m + np.exp(-(((ed - 0.012) / 0.0016) ** 2))
    H = -0.0018 * gr + noise(h, w, 1.0) * 0.00006
    hv, hu = np.gradient(nd.gaussian_filter(H, 0.5))
    n = np.stack([-hu / (W / w), -hv / (Hh / h), np.ones_like(H)], -1)
    at = (slice(Y0, Y0 + h), slice(X0, X0 + w))
    nrm[at] = unit(n)
    dull[at] = 0.5 + 0.42 * gr.clip(0, 1)
    hem = np.exp(-(((ed - 0.0075) / 0.0016) ** 2))
    one[at] = 0
    two[at] = 0


mat("mat", 0)
mat("aft", 0)
for nme, m in (("one", one), ("two", two)):
    r = RECT[nme]
    m[r[1] - 8 : r[1] + 48, r[0] - 6 : r[0] + 46] = 1

near = hull.build(0)
P, F, UV, Nn = [near[k] for k in ("P", "F", "UV", "N")]
tx = abs(near["M"][:, 3] % 1 - 0.5) < 0.01
half = F[(P[F][:, :, 2].min(1) >= -1e-6) & tx[F].all(1)]
tri, ba = bake.raster(UV, half, N)
m = tri >= 0
T, B, Nf = bake.frame(P, half, UV, Nn, tri[m], ba[m])
k = have[m]
c = np.zeros((m.sum(), 3))
M = np.stack([T, B, Nf], 2)
c[k] = np.linalg.solve(M[k], wor[m][k][..., None])[..., 0]
c[~k] = nrm[m][~k]
c = unit(c)
bad = c[:, 2] < 0.35
print(
    "dots",
    m.mean(),
    "odd",
    bad.mean(),
    {
        r: round(
            float(
                bad[
                    (lambda z: z[m])(
                        np.pad(
                            np.ones((RECT[r][3], RECT[r][2]), bool),
                            ((RECT[r][1], N - RECT[r][1] - RECT[r][3]), (RECT[r][0], N - RECT[r][0] - RECT[r][2])),
                        )
                    )
                ].mean()
            ),
            3,
        )
        for r in ("deck", "side", "cowl", "seat", "mat")
    },
)
c[bad] = (0, 0, 1)
full = np.zeros((N, N, 3), np.float32)
full[..., 2] = 1
full[m] = c
full = bake.spread(full, m)
far = nd.distance_transform_edt(~m) > 12
full[far] = (0, 0, 1)
# how open to the sky each dot is, looked at from the dot with the rest of the craft in the way
occ = F[(near["M"][F[:, 0], 3] < 1)]
bake.init(P, occ)
H = N // 2
t2, b2 = bake.raster(UV, half, H)
m2 = t2 >= 0
q = half[t2[m2]]
p = (P[q] * b2[m2][..., None]).sum(1)
n = unit((Nn[q] * b2[m2][..., None]).sum(1))
o = bake.ao(p + n * 0.004, n, 64, 0.55)
im = np.zeros((H, H), np.float32)
im[m2] = o
im = bake.spread(im, m2)
im = nd.gaussian_filter(im, 1.2)
im[nd.distance_transform_edt(~m2) > 10] = 1
ao = np.array(Image.fromarray(im).resize((N, N), Image.BICUBIC))
print("open", o.min(), o.mean())
two = two * m
one = one * m
sp = nd.distance_transform_edt(~m) < 14
one = np.where(m | ~sp, one, bake.spread(one, m))
two = np.where(m | ~sp, two, bake.spread(two, m))
for nme, mm in (("one", one), ("two", two)):
    r = RECT[nme]
    mm[r[1] - 8 : r[1] + 48, r[0] - 6 : r[0] + 46] = 1
for nme in ("one", "two", "blank"):
    r = RECT[nme]
    ao[r[1] - 8 : r[1] + 48, r[0] - 6 : r[0] + 46] = 1
    full[r[1] - 8 : r[1] + 48, r[0] - 6 : r[0] + 46] = (0, 0, 1)
by = lambda a: (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
Image.fromarray(np.dstack([by(two), by(one), by(ao), by(dull)]), "RGBA").save(PUB + "ski-m.webp", quality=86, alpha_quality=70, method=6, exact=True)
full[np.abs(full) < 0.0062] = 0
full[..., 2] = 0
Image.fromarray(by(full * 0.5 + 0.5)).save(PUB + "ski-n.webp", lossless=True, method=6)
Image.fromarray(np.dstack([by(two), by(one), by(ao)])).save(S + "/pics/ski-m.png")
np.save(S + "/ski-l0n.npy", full)
# the shapes. colour: square root of the paint and the roughness; fin: metal, coat, which part moves, what is drawn on it
out = []
for i, nm in enumerate(("near", "mid", "far")):
    if i:
        import importlib

        importlib.reload(hull)
    s = hull.build(i) if i else near
    q = s["M"][:, 3]
    pt = np.floor(q + 1e-6)
    fr = q - pt
    kind = np.where(abs(fr - 0.25) < 0.05, 0.5, np.where(abs(fr - 0.375) < 0.05, 1, np.where(abs(fr - 0.75) < 0.05, 0.75, 0)))
    tex = abs(fr - 0.5) < 0.05
    uv = np.where((tex | (kind > 0))[:, None], s["UV"], hull.SPOT("blank"))
    bake.init(s["P"], s["F"][(q[s["F"][:, 0]] < 1)])
    o = bake.ao(s["P"] + s["N"] * 0.006, s["N"], 48, 0.45)
    o = np.where(tex, 1, o)
    out.append(
        (
            nm,
            dict(
                P=s["P"],
                N=s["N"],
                F=s["F"],
                UV=uv,
                C=np.concatenate([np.sqrt(s["C"].clip(0, 1)), s["M"][:, :1]], 1),
                _FIN=np.stack([s["M"][:, 1], s["M"][:, 2], pt / 2, kind], 1),
                _OPEN=o[:, None],
            ),
        )
    )
    print(nm, len(s["F"]), len(s["P"]))
export.write(S + "/ski.glb", out, {})
