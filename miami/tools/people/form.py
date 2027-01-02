# Solid shapes for what the base mesh has no solid for: hair out of loose cards, a cap, sunglasses. Everything in metres and in the game's axes, on the standing body.
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def normals(P, F):
    n = np.zeros_like(P)
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for i in range(3):
        np.add.at(n, F[:, i], c)
    return unit(n)


def scatter(P, F, UV, alpha, step, seed=1):
    """points spread evenly over the parts of the cards that are not see-through"""
    r = np.random.default_rng(seed)
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    n = r.poisson(area / step**2 * 3)
    t = np.repeat(np.arange(len(F)), n)
    u, v = r.random(len(t)), r.random(len(t))
    s = u + v > 1
    u[s], v[s] = 1 - u[s], 1 - v[s]
    p = a[t] + (b[t] - a[t]) * u[:, None] + (c[t] - a[t]) * v[:, None]
    q = UV[t, 0] + (UV[t, 1] - UV[t, 0]) * u[:, None] + (UV[t, 2] - UV[t, 0]) * v[:, None]
    h, w = alpha.shape
    x, y = np.clip((q[:, 0] % 1) * w, 0, w - 1).astype(int), np.clip((1 - q[:, 1] % 1) * h, 0, h - 1).astype(int)
    return p[alpha[y, x] > 0.45]


def skin_of(f, lo, h):
    """The surface where a field on a grid is zero (positive inside), one point a cell and one four-cornered face for every edge of the grid it crosses."""
    s = f > 0
    n = np.array(f.shape)
    c = np.zeros(n - 1, int)
    for i in range(8):
        d = [(i >> k) & 1 for k in range(3)]
        c += s[tuple(slice(d[k], n[k] - 1 + d[k]) for k in range(3))]
    cells = np.argwhere((c > 0) & (c < 8))
    ix = np.full(n - 1, -1)
    ix[tuple(cells.T)] = np.arange(len(cells))
    tot, cnt = np.zeros((len(cells), 3)), np.zeros(len(cells))
    corner = [np.array([(i >> k) & 1 for k in range(3)]) for i in range(8)]
    for i in range(8):
        for k in range(3):
            if corner[i][k]:
                continue
            j = i | (1 << k)
            a, b = f[tuple((cells + corner[i]).T)], f[tuple((cells + corner[j]).T)]
            x = (a > 0) != (b > 0)
            t = np.where(x, a / np.where(a == b, 1, a - b), 0)
            p = corner[i] + t[:, None] * (corner[j] - corner[i])
            tot += p * x[:, None]
            cnt += x
    P = lo + (cells + tot / cnt[:, None]) * h
    Q = []
    for k in range(3):
        a, b = (k + 1) % 3, (k + 2) % 3
        e0 = [slice(None)] * 3
        e1 = [slice(None)] * 3
        e0[k], e1[k] = slice(0, -1), slice(1, None)
        x = np.argwhere(s[tuple(e0)] != s[tuple(e1)])
        x = x[(x[:, a] > 0) & (x[:, b] > 0) & (x[:, a] < n[a] - 1) & (x[:, b] < n[b] - 1)]
        o = np.zeros(3, int)
        da, db = o.copy(), o.copy()
        da[a], db[b] = 1, 1
        q = np.stack([ix[tuple((x - da - db).T)], ix[tuple((x - db).T)], ix[tuple(x.T)], ix[tuple((x - da).T)]], 1)
        inside = s[tuple(x.T)]
        q[~inside] = q[~inside][:, ::-1]
        Q.append(q)
    Q = np.concatenate(Q)
    Q = Q[(Q >= 0).all(1)]
    return P, np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])


def even(P, F, rounds, a=0.5, b=-0.53):
    """takes out the ripples without making the shape smaller"""
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    n = np.bincount(e[:, 0], minlength=len(P))[:, None]
    for _ in range(rounds):
        for k in (a, b):
            m = np.stack([np.bincount(e[:, 0], P[e[:, 1], i], len(P)) for i in range(3)], 1) / np.maximum(n, 1)
            P = P + (m - P) * k
    return P


class Head:
    """How far any spot is from the skin of the head, negative inside."""

    def __init__(self, P, F):
        n = normals(P, F)
        use = np.unique(F)
        self.P, self.n, self.kd = P[use], n[use], cKDTree(P[use])

    def off(self, q):
        """how far a spot is from the nearest corner of the skin"""
        return self.kd.query(q)[0]

    def far(self, q):
        d, i = self.kd.query(q, k=4)
        w = 1 / (d + 1e-4) ** 2
        w /= w.sum(1, keepdims=True)
        return (((q[:, None] - self.P[i]) * self.n[i]).sum(-1) * w).sum(1)


def hair(points, head, thick=0.0045, h=0.004, over=None, shut=2):
    """One closed mass out of the points of the cards, open where it lies on the skull. Gaps up to `shut` cells wide are filled, because a shape full of little tunnels cannot be
    cut down to a few triangles. `over` cuts the hair off (positive is kept)."""
    pad = 0.03 + shut * h
    lo = points.min(0) - pad
    n = np.ceil((points.max(0) + pad - lo) / h).astype(int) + 1
    c = np.zeros(n)
    np.add.at(c, tuple(np.round((points - lo) / h).astype(int).T), 1)
    f = nd.gaussian_filter(np.minimum(c, 2.0), max(thick / h, 0.7))
    f = f / np.quantile(f[c > 0], 0.35) - 0.5
    g = np.stack(np.meshgrid(*[lo[k] + np.arange(n[k]) * h for k in range(3)], indexing="ij"), -1).reshape(-1, 3)
    d = head.far(g).reshape(n)
    near = nd.binary_dilation(f > -0.2, iterations=int(np.ceil(0.016 / h)))
    skull = np.where(near, np.clip(-(d + 0.005) / h, -1, 1), -1)  # where no hair is, the shape dives under the skin, which gives a clean hairline
    f = np.maximum(f, skull)
    if over is not None:
        f = np.minimum(f, over(g).reshape(n) / h)
    ball = np.linalg.norm(np.stack(np.meshgrid(*[np.arange(-shut, shut + 1)] * 3, indexing="ij"), -1), axis=-1) <= shut + 0.3
    solid = nd.binary_fill_holes(nd.binary_closing(np.pad(f > 0, shut + 1), ball)[(slice(shut + 1, -shut - 1),) * 3] | (f > 0))
    if over is not None:
        solid &= over(g).reshape(n) > 0
    part, k = nd.label(solid)
    if k > 1:
        solid = part == 1 + np.argmax(np.bincount(part.ravel())[1:])
    f = np.where(solid, np.maximum(f, 0.35), np.minimum(f, -0.05))
    P, F = skin_of(nd.gaussian_filter(np.clip(f, -1, 1), 0.8), lo, h)
    P = even(P, F, 6)
    keep = head.far(P[F].mean(1)) > -0.0035
    F = F[keep]
    # what is left hangs together in one or two pieces; crumbs along the hairline go
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]])
    c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(P), len(P))), directed=False)[1]
    big = np.bincount(c[F[:, 0]], minlength=c.max() + 1)
    F = F[big[c[F[:, 0]]] > 0.04 * len(F)]
    u, ix = np.unique(F, return_inverse=True)
    return P[u], ix.reshape(-1, 3)


# Where short hair ends, by the angle from straight ahead: degrees, and metres above the eyes. Over the forehead, back at the temples, down in front of the ear, low at the neck.
LINE = np.array(
    [(0, 0.070), (20, 0.071), (34, 0.077), (42, 0.073), (52, 0.053), (62, 0.031), (68, 0.008), (73, -0.022), (78, -0.031), (100, -0.034), (118, -0.046)]
    + [(128, -0.060), (145, -0.071), (180, -0.077)]
)


def crop(head, ears, eyes, middle, top, side, front=0.0, high=0.0, h=0.003, over=None, wave=0.05, bun=0.0, low=0.0, full=0.034, over_ears=0.0):
    """Hair cut short: a coat on the skull that is `top` metres thick on the crown and `side` over the ears, `front` more above the forehead, and that runs out to nothing along
    the hairline and round the ears. `high` moves the hairline up over the forehead. `over` cuts it off, as under a cap. `wave` is how deep the locks are, `bun` the size of a knot
    at the back, `low` how much further down the neck it goes, `full` how far from its edge it has its whole thickness, `over_ears` how much of the ears it covers (metres).
    Returns points, faces, and how near each point is to where the hair ends (1 is there)."""
    a = np.arange(0, 181.0)
    line = nd.gaussian_filter1d(np.interp(a, LINE[:, 0], LINE[:, 1]) + high * smooth(60, 30, a) - low * smooth(95, 130, a), 4, mode="nearest")
    slope = np.gradient(line, np.radians(1) * 0.085)
    kd = cKDTree(ears[ears[:, 1] < ears[:, 1].max() - over_ears])

    def inside(q):
        """how far a spot is from where the hair ends, negative outside"""
        s = np.degrees(np.abs(np.arctan2(q[:, 2], q[:, 0] - middle)))
        r = (q[:, 1] - eyes[1] - np.interp(s, a, line)) / np.hypot(1, np.interp(s, a, slope))
        return np.minimum(r, kd.query(q)[0] - 0.005), s

    lo, hi = np.array([middle - 0.19, eyes[1] - 0.14, -0.15]), np.array([middle + 0.17, eyes[1] + 0.19, 0.15])
    n = np.ceil((hi - lo) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[k] + np.arange(n[k]) * h for k in range(3)], indexing="ij"), -1).reshape(-1, 3)
    r, s = inside(g)
    y = g[:, 1] - eyes[1]
    ahead = smooth(0.0, 0.06, g[:, 0] - middle) * smooth(0.08, 0.03, np.abs(g[:, 2])) * smooth(0.05, 0.10, y)
    long = side + (top - side) * smooth(0.045, 0.12, y) + front * ahead
    # locks that lie from the crown down, so that the outline is not that of a ball
    t = np.radians(s) * np.sign(g[:, 2])
    k = smooth(0.02, 0.07, np.hypot(g[:, 0] - middle, g[:, 2]))
    long = long * (1 + k * wave * (np.sin(5 * t + 40 * y) + np.sin(11 * t + 1.7 + 25 * y) + (np.sin(17 * t - 70 * y) if wave > 0.08 else 0)))
    long = np.where(r > 0, long * smooth(0, full, r) + 0.0012 * smooth(0, 0.004, r), np.maximum(-0.006, 0.8 * r))
    # beside the open spots where the ears are the skin seems to go on outwards: no hair grows there
    f = np.minimum(long - head.far(g), long + 0.008 - head.off(g))
    if bun:
        c = np.array([middle - 0.118, eyes[1] + 0.045, 0])
        d = (g - c) * [1, 1.1, 0.95]
        twist = 1 + 0.05 * np.sin(3 * np.arctan2(d[:, 1], d[:, 2]) + np.linalg.norm(d, axis=1) * 150)
        b = bun * twist - np.linalg.norm(d, axis=1)
        m = np.clip(0.5 + (f - b) / 0.016, 0, 1)
        f = b + (f - b) * m + 0.008 * m * (1 - m)  # the two run into each other
    if over is not None:
        f = np.minimum(f, over(g))
    P, F = skin_of(nd.gaussian_filter(f.reshape(n), 0.6), lo, h)
    P = even(P, F, 4)
    F = F[(head.far(P[F].mean(1)) > -0.003) & (inside(P[F].mean(1))[0] > -0.002)]
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]])
    c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(P), len(P))), directed=False)[1]
    F = F[c[F[:, 0]] == np.argmax(np.bincount(c[F[:, 0]]))]
    u, ix = np.unique(F, return_inverse=True)
    r, s = inside(P[u])
    return P[u], ix.reshape(-1, 3), smooth(0.010 + 0.012 * smooth(50, 80, s), 0.0, r)


def cap(head, brow, back, front):
    """a plain cap: the crown lies on the skull above a line from the brow to the back of the head, the peak is a bent plate"""
    line = lambda x: brow[1] + (x - brow[0]) * (brow[1] - back[1]) / (brow[0] - back[0])
    lo, hi = np.array([back[0] - 0.05, back[1] - 0.03, -0.13]), np.array([brow[0] + 0.05, brow[1] + 0.2, 0.13])
    h = 0.004
    n = np.ceil((hi - lo) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[k] + np.arange(n[k]) * h for k in range(3)], indexing="ij"), -1).reshape(-1, 3)
    d = head.far(g).reshape(n)
    up = (g[:, 1] - line(g[:, 0])).reshape(n)
    d = nd.gaussian_filter(np.clip(d, -0.05, 0.05), 3.0)  # a cap does not follow every bone
    f = np.minimum(0.014 + 0.006 * smooth(0.03, 0.09, up) - d, up)
    P, F = skin_of(f, lo, h)
    P = even(P, F, 4)
    c = P[F].mean(1)
    keep = c[:, 1] > line(c[:, 0]) + 0.002
    F = F[keep]
    u, ix = np.unique(F, return_inverse=True)
    parts = [(P[u], ix.reshape(-1, 3))]
    # the peak grows out of the front of the crown, longest in the middle, bent down at its sides
    U, V = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 5), indexing="ij")
    a = U * 0.98
    out = 0.066 * np.clip(1 - np.abs(U) ** 2.6, 0, 1) ** 0.7
    ring = np.stack([np.cos(a), 0 * a, np.sin(a)], -1)
    c = np.array([brow[0] - front, 0, 0])
    r = np.full(a.shape, front + 0.03)
    for _ in range(20):  # starts on the crown, wherever that is in this direction
        q = c + ring * r[..., None]
        q[..., 1] = line(q[..., 0]) + 0.006
        r -= np.clip(head.far(q.reshape(-1, 3)).reshape(r.shape) - 0.011, -0.01, 0.01)
    q = c + ring * (r + out * V)[..., None]
    px, pz = q[..., 0], q[..., 2]
    py = line(np.minimum(px, brow[0])) + 0.007 - 0.020 * np.abs(U) ** 2.2 * V - 0.016 * V * (out / 0.066)
    top = np.stack([px, py, pz], -1).reshape(-1, 3)
    m = len(top)
    q = []
    for i in range(14):
        for j in range(4):
            k = i * 5 + j
            q += [(k, k + 1, k + 6), (k, k + 6, k + 5)]
    q = np.array(q)
    if normals(top, q)[:, 1].mean() < 0:
        q = q[:, ::-1]
    parts.append((np.concatenate([top, top - [0, 0.004, 0]]), np.concatenate([q, q[:, ::-1] + m])))
    return join(parts)


def glasses(head, bare, eyes, ear):
    """Sunglasses as one bent band with a notch for the nose, and two thin arms that lie along the head without its ears (`bare`) and end behind them."""
    z = np.linspace(-0.068, 0.068, 19)
    half = 0.0175 * np.clip(1 - np.abs(z / 0.071) ** 5, 0.3, 1)
    drop = 0.0165 * smooth(0.016, 0.004, np.abs(z))
    rows = []
    for k in (1.0, 0.45, -0.3, -1.0):
        y = eyes[1] + half * k + np.where(k < 0, drop * -k, 0)
        x = np.full(len(z), eyes[0] + 0.05)
        for _ in range(24):  # slides back until it is a finger's breadth from the face
            d = head.far(np.stack([x, y, z], 1))
            x = x - np.clip(d - 0.009, -0.01, 0.01)
        rows.append(np.stack([x, y, z], 1))
    x = np.maximum.reduce([r[:, 0] for r in rows])
    x = nd.gaussian_filter1d(x, 2.0, mode="nearest")
    for r in rows:
        r[:, 0] = x
    P = np.concatenate(rows)
    n = len(z)
    q = []
    for j in range(3):
        for i in range(n - 1):
            a = j * n + i
            q += [(a, a + 1, a + n + 1), (a, a + n + 1, a + n)]
    q = np.array(q)
    if normals(P, q)[:, 0].mean() < 0:
        q = q[:, ::-1]
    parts = [(P, q)]
    for m in (-1, 1):
        a = rows[1][0 if m < 0 else -1]
        t = np.linspace(0, 1, 6)
        x, y = a[0] + (ear[0] + 0.014 - a[0]) * t, a[1] + (ear[1] + 0.006 - a[1]) * t
        w = np.full(len(t), m * 0.12)
        for _ in range(60):
            w -= m * np.clip(bare.far(np.stack([x, y, w], 1)) - 0.003, -0.002, 0.002)
        w[x < ear[0] + 0.028] = w[x >= ear[0] + 0.028][-1]  # straight on where the ear begins
        w[0] = a[2]
        c = np.stack([x, y, w], 1)
        p = np.concatenate([c + [0, 0.0032, 0], c - [0, 0.0032, 0]])
        f = np.array([g for i in range(5) for g in ((i, i + 1, i + 7), (i, i + 7, i + 6))])
        parts.append((p, f if m > 0 else f[:, ::-1]))
    return join(parts)


def nearest_on(p, a, b, c):
    """the spot of a triangle that is nearest to p: how far, and the shares of its three corners"""
    best = (9.0, None)
    u, v, w = b - a, c - a, p - a
    g = np.array([[u @ u, u @ v], [u @ v, v @ v]])
    if abs(np.linalg.det(g)) > 1e-16:
        s, t = np.linalg.solve(g, [w @ u, w @ v])
        if s >= 0 and t >= 0 and s + t <= 1:
            return float(np.linalg.norm(w - s * u - t * v)), np.array([1 - s - t, s, t])
    for i, (x, y) in enumerate(((a, b), (b, c), (c, a))):
        e = y - x
        t = np.clip((p - x) @ e / max(e @ e, 1e-12), 0, 1)
        d = float(np.linalg.norm(p - x - t * e))
        if d < best[0]:
            k = np.zeros(3)
            k[i], k[(i + 1) % 3] = 1 - t, t
            best = (d, k)
    return best


def tube(line, r, sides=4, shut=False):
    """a thin wire along a row of spots"""
    n, line = len(line), np.asarray(line, float)
    d = unit(np.roll(line, -1, 0) - np.roll(line, 1, 0)) if shut else unit(np.gradient(line, axis=0))
    u = unit(np.cross(d, np.where(abs(d[:, 1:2]) > 0.9, [[1.0, 0, 0]], [[0, 1.0, 0]])))
    w = np.cross(d, u)
    a = np.arange(sides) * 2 * np.pi / sides
    P = (line[:, None] + r * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3)
    F = []
    for i in range(n if shut else n - 1):
        for j in range(sides):
            p, q, s, t = i * sides + j, i * sides + (j + 1) % sides, (i + 1) % n * sides + j, (i + 1) % n * sides + (j + 1) % sides
            F += [(p, q, t), (p, t, s)]
    F = np.array(F)
    if (np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]) * (P[F].mean(1) - line[(F[:, 0] // sides)])).sum() < 0:
        F = F[:, ::-1]
    return P, F


def hoop(lobe, r):
    """an earring under the lobe: a ring that hangs along the head, or a drop if it is small"""
    a = np.linspace(0, 2 * np.pi, 22 if r > 0.015 else 8, endpoint=False)
    out = np.array([0, 0, np.sign(lobe[2])])
    c = lobe + out * 0.004 - [0, r * 0.94, 0]
    k = 1.0 if r > 0.015 else 0.62
    return tube(c + np.stack([np.cos(a) * r * 0.94 * k, np.sin(a) * r, 0 * a], 1), 0.0014 if r > 0.015 else r * 0.45, 4 if r > 0.015 else 6, True)


def wires(head, bare, balls, ear):
    """glasses of thin wire: two rims as wide as the eye sockets, a bridge, and two arms to behind the ears"""
    parts, a = [], np.linspace(0, 2 * np.pi, 22, endpoint=False)
    rims = []
    for b in balls:
        m = np.sign(b[2])
        c, s = np.cos(a), np.sin(a)
        z = b[2] + m * 0.0035 + 0.0245 * np.sign(c) * abs(c) ** 0.85
        y = b[1] - 0.0045 + 0.0185 * np.sign(s) * abs(s) ** 0.85 + 0.0015 * m * c * (s > 0)
        x = np.full(len(a), b[0] + 0.05)
        for _ in range(30):
            x -= np.clip(head.far(np.stack([x, y, z], 1)) - 0.006, -0.01, 0.01)
        flat = np.polyfit(abs(z), x, 1)  # a lens is flat, and the two of them bend a little round the face
        x = np.polyval(flat, abs(z))
        for _ in range(20):
            x += max(0.0, 0.003 - head.far(np.stack([x, y, z], 1)).min()) * 0.5
        rims.append((np.stack([x, y, z], 1), m))
        parts.append(tube(rims[-1][0], 0.0008, 4, True))
    near = [r[np.argmin(abs(r[:, 2]) + 0.3 * abs(r[:, 1] - r[:, 1].mean() - 0.004))] for r, _ in rims]
    t = np.linspace(0, 1, 6)[:, None]
    parts.append(tube(near[0] * (1 - t) + near[1] * t + [0.003, 0.004, 0] * (4 * t * (1 - t)), 0.0009))
    for r, m in rims:
        p = r[np.argmax(abs(r[:, 2]) + 0.6 * (r[:, 1] - r[:, 1].mean()))]
        t = np.linspace(0, 1, 8)
        x, y = p[0] + (ear[0] + 0.006 - p[0]) * t, p[1] + (ear[1] + 0.004 - p[1]) * t
        w = np.full(len(t), m * 0.12)
        for _ in range(60):
            w -= m * np.clip(bare.far(np.stack([x, y, w], 1)) - 0.003, -0.002, 0.002)
        w[0] = p[2]
        w[1:] = np.maximum(abs(w[1:]), abs(p[2]) + 0.001) * m
        parts.append(tube(np.stack([x, y, w], 1), 0.0011))
    return join(parts)


def join(parts):
    P, F, n = [], [], 0
    for p, f in parts:
        P.append(p), F.append(f + n)
        n += len(p)
    return np.concatenate(P), np.concatenate(F)
