"""Small shape kit for the skis: smooth surfaces laid over sections, tubes, turned parts and boxes with soft edges.
Every shape is a dict: P places, N normals, UV, F triangles, and one line of numbers a corner for colour (C) and finish (M: rough, metal, coat, part).
"""

import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline

A = np.array
unit = lambda v: v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))


def grid_faces(nu, nv, flip=False, wrap=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv if wrap else nv - 1), indexing="ij")
    a = i * nv + j
    b = a + nv
    j2 = (j + 1) % nv
    c = (i + 1) * nv + j2
    d = i * nv + j2
    f = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])
    return f[:, ::-1] if flip else f


def normals(P, F, weld=None):
    k = np.arange(len(P)) if weld is None else weld
    n = np.zeros((k.max() + 1, 3))
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for i in range(3):
        np.add.at(n, k[F[:, i]], c)
    return unit(n)[k]


def shape(P, F, N=None, UV=None, C=(0.02, 0.02, 0.022), M=(0.5, 0, 0, 0)):
    P = A(P, float)
    F = A(F, int)
    n = len(P)
    return dict(
        P=P,
        F=F,
        N=normals(P, F) if N is None else A(N, float),
        UV=np.zeros((n, 2)) if UV is None else A(UV, float),
        C=np.broadcast_to(A(C, float), (n, 3)).copy(),
        M=np.broadcast_to(A(M, float), (n, 4)).copy(),
    )


def join(*s):
    s = [x for x in s if x is not None and len(x["P"])]
    o = 0
    F = []
    for x in s:
        F.append(x["F"] + o)
        o += len(x["P"])
    return dict(F=np.concatenate(F), **{k: np.concatenate([x[k] for x in s]) for k in ("P", "N", "UV", "C", "M")})


def mirror(s):
    t = {k: v.copy() for k, v in s.items()}
    t["P"][:, 2] *= -1
    t["N"][:, 2] *= -1
    t["F"] = t["F"][:, ::-1]
    return t


def both(s):
    """the right half and its mirror picture, with no crease where they meet"""
    k = abs(s["P"][:, 2]) < 1e-5
    s["N"][k, 2] = 0
    s["N"] = unit(s["N"])
    return join(s, mirror(s))


def move(s, R=None, at=(0, 0, 0)):
    t = {k: v.copy() for k, v in s.items()}
    if R is not None:
        t["P"] = t["P"] @ A(R).T
        t["N"] = unit(t["N"] @ A(R).T)
    t["P"] = t["P"] + A(at)
    return t


def turn(axis, a):
    x, y, z = unit(A(axis, float))
    c, s = np.cos(a), np.sin(a)
    t = 1 - c
    return A(
        [
            [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
            [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
            [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
        ]
    )


def basis(x, y):
    """a turn that lays the shape's own x along x and its y as near to y as it goes"""
    x = unit(A(x, float))
    z = unit(np.cross(x, A(y, float)))
    return np.stack([x, np.cross(z, x), z], 1)


class Loft:
    """A surface over sections. `rows` is a list of (y, z, r, bulge, n): the path of one line of the section along the craft (values at the stations X), how round its corner
    is there (0: no corner), how far the stretch after it swells outward, and in how many pieces that stretch is cut. Rows run from the outside in."""

    def __init__(s, X, rows, round_n=3, line="pchip"):
        s.X = A(X, float)
        mk = (
            (lambda v: PchipInterpolator(s.X, np.broadcast_to(A(v, float), s.X.shape)))
            if line == "pchip"
            else (lambda v: CubicSpline(s.X, np.broadcast_to(A(v, float), s.X.shape)))
        )
        s.rows = [(mk(y), mk(z), mk(r), mk(b), n) for y, z, r, b, n in rows]
        s.rn = round_n

    def section(s, x):
        """the points of the section at x: (n, 3), and for every point which stretch it belongs to (whole numbers are the corners)"""
        k = len(s.rows)
        p = np.stack([A([float(r[0](x)), float(r[1](x))]) for r in s.rows])
        rr = [float(r[2](x)) for r in s.rows]
        bb = [float(r[3](x)) for r in s.rows]
        out = []
        tag = []
        a = [None] * k
        b = [None] * k
        for i in range(k):
            a[i] = b[i] = p[i]
            if 0 < i < k - 1 and s.rows[i][2] is not None and rr[i] > 0:
                d0 = p[i - 1] - p[i]
                d1 = p[i + 1] - p[i]
                l0, l1 = np.linalg.norm(d0), np.linalg.norm(d1)
                r = min(rr[i], l0 * 0.45, l1 * 0.45)
                a[i] = p[i] + d0 / max(l0, 1e-9) * r
                b[i] = p[i] + d1 / max(l1, 1e-9) * r
        for i in range(k):
            corner = 0 < i < k - 1 and s.rn > 0
            if corner:
                for j in range(s.rn + 1):
                    t = j / s.rn
                    out.append((1 - t) ** 2 * a[i] + 2 * t * (1 - t) * p[i] + t * t * b[i])
                    tag.append(i + (t - 0.5) * 0.12)
            else:
                out.append(p[i])
                tag.append(float(i))
            if i < k - 1:
                n = s.rows[i][4]
                q0, q1 = b[i], a[i + 1]
                d = q1 - q0
                nn = A([d[1], -d[0]])
                nn = nn / max(1e-9, np.linalg.norm(nn))
                for j in range(1, n):
                    t = j / n
                    out.append(q0 + d * t - nn * bb[i] * 4 * t * (1 - t))
                    tag.append(i + 0.06 + 0.88 * t)
        q = A(out)
        return np.stack([np.full(len(q), x), q[:, 0], q[:, 1]], 1), A(tag)

    def grid(s, xs):
        g = [s.section(x) for x in xs]
        return np.stack([a for a, _ in g]), g[0][1]


def surface(G, flip=False, uv=None, C=(0.02, 0.02, 0.022), M=(0.5, 0, 0, 0), fine=None):
    """a grid of places (nu, nv, 3) as a shape, with normals from the grid itself so that light runs smoothly over it"""
    nu, nv = G.shape[:2]
    F = grid_faces(nu, nv, flip)
    P = G.reshape(-1, 3)
    a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
    N = normals(P, F)
    F = F[a > 1e-9]
    u, v = np.meshgrid(np.arange(nu), np.arange(nv), indexing="ij")
    return shape(P, F, N, None if uv is None else uv.reshape(-1, 2), C, M)


def tube(path, r, n=10, C=(0.02, 0.02, 0.022), M=(0.5, 0, 0, 0), caps=True, squash=1.0, up=(0, 1, 0)):
    p = A(path, float)
    if 4 <= len(p) <= 6 and np.ndim(r) == 0:
        q = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        p = CubicSpline(q, p)(np.linspace(0, q[-1], 3 * len(p)))
    r = np.broadcast_to(A(r, float), (len(p),))
    d = unit(np.gradient(p, axis=0))
    u = A(up, float)
    a = unit(np.cross(d, u))
    b = np.cross(a, d)
    t = np.arange(n) / n * 2 * np.pi
    G = p[:, None] + r[:, None, None] * (a[:, None] * np.cos(t)[None, :, None] + b[:, None] * np.sin(t)[None, :, None] * squash)
    F = grid_faces(len(p), n, True, True)
    s = shape(G.reshape(-1, 3), F, None, None, C, M)
    if (s["N"] * (s["P"] - np.repeat(p, n, 0))).sum() < 0:
        s["F"] = s["F"][:, ::-1]
        s["N"] *= -1
    if caps:
        s = join(s, *[disc(p[i], d[i] * (1 if i else -1), r[i], n, a[i], b[i] * squash, C, M) for i in (0, -1)])
    return s


def disc(c, nrm, r, n, a, b, C, M):
    t = np.arange(n) / n * 2 * np.pi
    P = np.concatenate([[c], c + r * (np.cos(t)[:, None] * a + np.sin(t)[:, None] * b)])
    F = A([[0, i + 1, (i + 1) % n + 1] for i in range(n)])
    if np.cross(P[2] - P[0], P[1] - P[0]) @ nrm > 0:
        F = F[:, ::-1]
    return shape(P, F, np.broadcast_to(unit(A(nrm)), P.shape), None, C, M)


def lathe(prof, n=20, C=(0.4, 0.4, 0.42), M=(0.35, 1, 0, 0), sharp=35):
    """turned round the x axis: prof is a list of (x, r)"""
    q = A(prof, float)
    t = np.arange(n) / n * 2 * np.pi
    parts = []
    s = 0
    d = np.degrees(np.arctan2(np.diff(q[:, 1]), np.diff(q[:, 0])))
    cuts = [0] + [i for i in range(1, len(q) - 1) if abs((d[i] - d[i - 1] + 180) % 360 - 180) > sharp] + [len(q) - 1]
    for a, b in zip(cuts[:-1], cuts[1:]):
        w = q[a : b + 1]
        G = np.stack([np.repeat(w[:, :1], n, 1), w[:, 1:] * np.cos(t), w[:, 1:] * np.sin(t)], -1)
        F = grid_faces(len(w), n, False, True)
        P = G.reshape(-1, 3)
        ar = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
        parts.append(shape(P, F[ar > 1e-10], normals(P, F), None, C, M))
    return join(*parts)


def box(size, r=0.004, C=(0.02, 0.02, 0.022), M=(0.5, 0, 0, 0), taper=(1, 1), n=1):
    """a block with bevelled edges, its middle at zero; taper narrows the y and z sides toward +x"""
    h = A(size, float) / 2
    r = min(r, h.min() * 0.9)
    V = []
    Fs = []
    Ns = []
    idx = {}
    P = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                k = A([sx, sy, sz])
                for ax in range(3):
                    q = k * (h - r)
                    q[ax] = k[ax] * h[ax]
                    idx[(sx, sy, sz, ax)] = len(P)
                    P.append(q)
                    e = np.zeros(3)
                    e[ax] = k[ax]
                    Ns.append(unit(e * 1.0 + k * 0.12))
    P = A(P)

    def quad(a, b, c, d, o):
        f = [a, b, c, d]
        nn = np.cross(P[b] - P[a], P[c] - P[a])
        if nn @ A(o, float) < 0:
            f = f[::-1]
        Fs.extend([[f[0], f[1], f[2]], [f[0], f[2], f[3]]])

    for ax in range(3):
        o = [(1, 2), (0, 2), (0, 1)][ax]
        for s in (-1, 1):
            c = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                k = [0, 0, 0]
                k[ax] = s
                k[o[0]] = a
                k[o[1]] = b
                c.append(idx[(*k, ax)])
            n0 = [0, 0, 0]
            n0[ax] = s
            quad(*c, n0)
        for a in (-1, 1):
            for b in (-1, 1):
                k0 = [0, 0, 0]
                k0[o[0]] = a
                k0[o[1]] = b
                e = list(k0)
                k1 = list(k0)
                k0[ax] = -1
                k1[ax] = 1
                quad(idx[(*k0, o[0])], idx[(*k1, o[0])], idx[(*k1, o[1])], idx[(*k0, o[1])], e)
    for k in idx:
        if k[3] == 0:
            a, b, c = [idx[(*k[:3], i)] for i in range(3)]
            nn = np.cross(P[b] - P[a], P[c] - P[a])
            Fs.append([a, b, c] if nn @ A(k[:3]) > 0 else [a, c, b])
    P = P.copy()
    t = (P[:, 0] / h[0] + 1) / 2
    P[:, 1] *= 1 + (taper[0] - 1) * t
    P[:, 2] *= 1 + (taper[1] - 1) * t
    return shape(P, Fs, Ns, None, C, M)


def plate(poly, t, C=(0.02, 0.02, 0.022), M=(0.5, 0, 0, 0), axis=1, bevel=0.003):
    """a flat piece cut from a sheet: the outline in two of the axes, `t` thick along the third"""
    from shapely.geometry import Polygon
    from shapely import constrained_delaunay_triangles as cdt

    g = poly if hasattr(poly, "exterior") else Polygon(poly)
    g = g.buffer(0)
    inner = g.buffer(-bevel)
    out = []

    def put(q, h):
        q = A(q)
        o = np.zeros((len(q), 3))
        k = [i for i in range(3) if i != axis]
        o[:, k[0]] = q[:, 0]
        o[:, k[1]] = q[:, 1]
        o[:, axis] = h
        return o

    e = np.zeros(3)
    e[axis] = 1
    for s in (1, -1):
        V = []
        F = []
        for tr in cdt(inner).geoms:
            c = A(tr.exterior.coords)[:3]
            F.append([len(V), len(V) + 1, len(V) + 2])
            V.extend(c)
        P = put(V, s * t / 2)
        F = A(F)
        nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]) @ e * s
        F[nn < 0] = F[nn < 0][:, ::-1]
        out.append(shape(P, F, np.broadcast_to(e * s, P.shape), None, C, M))

    def ring(r0, r1, h0, h1):
        a, b = A(r0.coords)[:-1], A(r1.coords)[:-1]
        if len(a) != len(b):
            from scipy.spatial import cKDTree

            b = b[cKDTree(b).query(a)[1]]
        n = len(a)
        P = np.concatenate([put(a, h0), put(b, h1)])
        F = []
        for i in range(n):
            j = (i + 1) % n
            F += [[i, j, n + j], [i, n + j, n + i]]
        F = A(F)
        c = put(A(g.representative_point().coords), 0)[0]
        nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        m = P[F].mean(1) - c
        if (nn * m).sum() < 0:
            F = F[:, ::-1]
        return P, F

    for ex, inn in [(g.exterior, inner.exterior)] + [(a, b) for a, b in zip(g.interiors, inner.interiors)]:
        for r0, r1, h0, h1 in ((ex, ex, -t / 2 + bevel, t / 2 - bevel), (ex, inn, t / 2 - bevel, t / 2), (ex, inn, -t / 2 + bevel, -t / 2)):
            P, F = ring(r0, r1, h0, h1)
            V = P[F].reshape(-1, 3)
            out.append(shape(V, np.arange(len(V)).reshape(-1, 3), None, None, C, M))
    return join(*out)
