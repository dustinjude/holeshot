# A small kit for building boats out of numbers: hulls, slabs, tubes and padded boxes, each face with a material and a colour, then smooth normals by angle and
# how much of the sky each corner sees (worked out with rays), packed for the game. Run under Blender's Python (only its ray tree is used).
# Axes as in the game: x to the bow, y up, z to the right; the resting waterline is y = 0.
import bpy, numpy as np  # bpy is Blender itself: loading it is what makes its ray tree available
from math import cos, sin, pi, hypot, atan2, sqrt, radians

# Materials, the same numbers as in src/gfx/boats/shade.ts
GEL, HULL, GLASS, CLEAR, STEEL, VINYL, TEAK, RUBBER, DECK, CLOTH, SKIN, LAMP, RUST, BOXES, CABINS, SCREEN, POOL, RAILGLASS, LETTERS = range(19)
# How a colour takes on the boat's own: 0 as it is, 1 the hull colour, 2 the trim colour, 7 as it is and in a cabin whose lamps are on at night
INDOORS = 7
# In place of a smoothing angle: these faces are painted on, or as good as. They shade nothing.
PAINTED = -1
WHITE = (238, 238, 234)


def c3(h):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255)


class Mesh:
    def __init__(s):
        s.p = []
        s.f = []
        s.m = []
        s.k = []
        s.n = 0
        s.calls = 0
        s.a = []  # for each face how sharp an edge it still smooths over, in degrees; 0 leaves that to finish()
        s.t = {}  # for the corners of lettering: which spot of the text they have

    def add(s, pts, faces, mat, col=WHITE, tint=0, double=False, sure=False, sheet=False, soft=0):
        """pts: list of (x, y, z); faces: lists of 3 or 4 corner numbers, wound so that the front is seen counter-clockwise. finish() checks that, unless `sure`:
        face by face, or by a vote of all its faces for a `sheet`."""
        s.calls += 1
        k = -1 if sure or double else s.calls if sheet else 0
        if isinstance(col, int):
            col = c3(col)
        o = s.n
        s.p.extend([tuple(map(float, q)) for q in pts])
        s.n += len(pts)
        tag = (mat, col[0], col[1], col[2], tint)
        for f in faces:
            f = [o + i for i in f]
            for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]]) if len(f) == 4 else ([f[0], f[1], f[2]],):
                s.f.append(t)
                s.m.append(tag)
                s.k.append(k)
                s.a.append(soft)
                if double:
                    s.f.append(t[::-1])
                    s.m.append(tag)
                    s.k.append(k)
                    s.a.append(soft)
        return s

    def write(s, pts, uv, faces, text, ink):
        """Lettering. uv says which spot of the text a point has, from (0, 0) at its lower left corner to (1, 1); text and ink are numbers that shade.ts knows."""
        o = s.n
        s.add(pts, faces, LETTERS, (0, 0, text), ink, sheet=True)
        for i, q in enumerate(uv):
            s.t[o + i] = q
        return s

    def join(s, o, at=(0, 0, 0), yaw=0, scale=1, mirror=False):
        c, q = cos(yaw), sin(yaw)
        base = s.n
        for x, y, z in o.p:
            x, y, z = x * scale, y * scale, z * scale * (-1 if mirror else 1)
            s.p.append((at[0] + x * c - z * q, at[1] + y, at[2] + x * q + z * c))
        s.n += o.n
        for f, m in zip(o.f, o.m):
            s.f.append([base + i for i in (f[::-1] if mirror else f)])
            s.m.append(m)
        s.k.extend([k + s.calls if k > 0 else k for k in o.k])
        s.calls += o.calls
        s.a.extend(o.a)
        for i, q in o.t.items():
            s.t[base + i] = q
        return s

    def both(s, o):
        return s.join(o).join(o, mirror=True)

    # ---- shapes ----
    def grid(s, rows, mat, col=WHITE, tint=0, flip=False, loop=False, double=False, soft=0):
        """A sheet through rows of points. Front: with the rows running to +x and the points running up on the right side (+z), it faces outward."""
        h, w = len(rows), len(rows[0])
        F = []
        for i in range(h - 1):
            for j in range(w if loop else w - 1):
                k = (j + 1) % w
                a, b, c, d = i * w + j, i * w + k, (i + 1) * w + k, (i + 1) * w + j
                F.append([a, d, c, b] if flip else [a, b, c, d])
        return s.add([q for r in rows for q in r], F, mat, col, tint, double, sheet=True, soft=soft)

    def fan(s, ring, mat, col=WHITE, tint=0, flip=False):
        n = len(ring)
        return (
            s.add(ring, tri2(ring, flip), mat, col, tint)
            if n > 4
            else s.add(ring, [list(range(n))[::-1] if flip else list(range(n))], mat, col, tint)
        )

    def box(s, c, size, mat, col=WHITE, tint=0, r=0.0, yaw=0, pitch=0, taper=(1, 1), shift=0):
        """A box with its edges taken off by r. taper shrinks the top in x and z; shift moves the top forward."""
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
        r = min(r, hx * 0.98, hy * 0.98, hz * 0.98)
        P = []
        F = []
        idx = {}

        def put(x, y, z):
            t = (y / hy + 1) / 2 if hy else 0
            x = x * (1 + (taper[0] - 1) * t) + shift * t
            z = z * (1 + (taper[1] - 1) * t)
            x, y = x * cos(pitch) - y * sin(pitch), x * sin(pitch) + y * cos(pitch)
            x, z = x * cos(yaw) - z * sin(yaw), x * sin(yaw) + z * cos(yaw)
            P.append((c[0] + x, c[1] + y, c[2] + z))
            return len(P) - 1

        if r <= 0:
            v = [put(x * hx, y * hy, z * hz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
            F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
            return s.add(P, F, mat, col, tint)
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1):
                    idx[x, y, z] = (
                        put(x * hx, y * (hy - r), z * (hz - r)),
                        put(x * (hx - r), y * hy, z * (hz - r)),
                        put(x * (hx - r), y * (hy - r), z * hz),
                    )
        q = lambda a, b, c, d, out: F.append([a, b, c, d] if out else [d, c, b, a])
        for g in (-1, 1):
            q(idx[g, -1, -1][0], idx[g, 1, -1][0], idx[g, 1, 1][0], idx[g, -1, 1][0], g > 0)
            q(idx[-1, g, -1][1], idx[-1, g, 1][1], idx[1, g, 1][1], idx[1, g, -1][1], g > 0)
            q(idx[-1, -1, g][2], idx[1, -1, g][2], idx[1, 1, g][2], idx[-1, 1, g][2], g > 0)
            for h in (-1, 1):
                q(idx[-1, g, h][1], idx[1, g, h][1], idx[1, g, h][2], idx[-1, g, h][2], g * h < 0)
                q(idx[g, -1, h][0], idx[g, 1, h][0], idx[g, 1, h][2], idx[g, -1, h][2], g * h > 0)
                q(idx[g, h, -1][0], idx[g, h, 1][0], idx[g, h, 1][1], idx[g, h, -1][1], g * h < 0)
                for k in (-1, 1):
                    t = idx[g, h, k]
                    F.append([t[0], t[1], t[2]] if g * h * k > 0 else [t[2], t[1], t[0]])
        return s.add(P, F, mat, col, tint, soft=62 if mat == VINYL else 50)  # its edges are shaded round, and a cushion is shaded plump

    def tube(s, path, r, mat=STEEL, col=(205, 208, 212), n=5, tint=0, caps=False, loop=False):
        """A round bar along a path; r may be one number or one for each point."""
        P = [np.array(q, float) for q in path]
        m = len(P)
        rows = []
        up = None
        for i in range(m):
            a = P[(i - 1) % m] if loop or i else P[0]
            b = P[(i + 1) % m] if loop or i < m - 1 else P[-1]
            t = b - a
            t /= np.linalg.norm(t) + 1e-9
            if up is None:
                up = np.array([0, 1.0, 0]) if abs(t[1]) < 0.9 else np.array([1.0, 0, 0])
            u = np.cross(t, up)
            u /= np.linalg.norm(u) + 1e-9
            v = np.cross(u, t)
            up = v
            R = r[i] if hasattr(r, '__len__') else r
            rows.append([tuple(P[i] + (u * cos(2 * pi * k / n) + v * sin(2 * pi * k / n)) * R) for k in range(n)])
        if loop:
            rows.append(rows[0])
        s.grid(rows, mat, col, tint, loop=True, soft=80)
        if caps:
            s.fan(rows[0], mat, col, tint)
            s.fan(rows[-1], mat, col, tint, flip=True)
        return s

    def slab(s, plan, y0, y1, mat, col=WHITE, tint=0, r=0.0, top=None, under=None, lift=None):
        """A flat piece with a given outline, [(x, z)] going round clockwise seen from above (to the bow along the left... any way round is put right). top = (material,
        colour, tint) of its upper face.
        lift(x, z) bends it upward."""
        A = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1]))
        if A < 0:
            plan = plan[::-1]
        L = lift or (lambda x, z: 0)
        T = top or (mat, col, tint)
        U = under or (mat, col, tint)
        lo = [(x, y0 + L(x, z), z) for x, z in plan]
        if r > 0:
            q = inset(plan, r)
            mid = [(x, y1 - r + L(x, z), z) for x, z in plan]
            hi = [(x, y1 + L(x, z), z) for x, z in q]
            rows = [lo, mid, hi]
        else:
            hi = [(x, y1 + L(x, z), z) for x, z in plan]
            rows = [lo, hi]
        n = len(plan)
        for a, b in zip(rows, rows[1:]):
            s.add(a + b, [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)], mat, col, tint)
        s.add(hi, tri2(hi), T[0], T[1], T[2])
        s.add(lo, tri2(lo, True), U[0], U[1], U[2])
        return s

    def ball(s, c, r, mat, col=WHITE, tint=0, n=8, m=5, squash=(1, 1, 1), half=False):
        rows = [
            [
                (c[0] + r * squash[0] * sin(a) * cos(b), c[1] + r * squash[1] * cos(a), c[2] + r * squash[2] * sin(a) * sin(b))
                for b in [2 * pi * k / n for k in range(n)]
            ]
            for a in [(pi / 2 if half else pi) * i / m for i in range(m + 1)]
        ]
        return s.grid(rows, mat, col, tint, loop=True, flip=True, soft=80)


def inset(plan, d):
    """The outline moved inward by d (it runs so that its area is positive)."""
    n = len(plan)
    o = []
    for i in range(n):
        a, b, c = np.array(plan[i - 1]), np.array(plan[i]), np.array(plan[(i + 1) % n])
        u = b - a
        v = c - b
        u = u / (np.linalg.norm(u) + 1e-9)
        v = v / (np.linalg.norm(v) + 1e-9)
        n1 = np.array([-u[1], u[0]])
        n2 = np.array([-v[1], v[0]])
        k = n1 + n2
        l = max(0.3, 1 + n1 @ n2)
        o.append(tuple(b + k / l * d))
    return o


def tri2(ring, flip=False):
    """Cuts a flat-ish outline seen from above into triangles facing up (or down), by clipping ears."""
    P = [(q[0], q[2]) for q in ring]
    n = len(P)
    I = list(range(n))
    A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n))
    out = []
    if abs(A) < 1e-9:
        P = [(q[1], q[2]) for q in ring]
        A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n))
    if A < 0:
        I = I[::-1]
    X = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])
    guard = 0
    while len(I) > 3 and guard < 4000:
        guard += 1
        best = None
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if X(a, b, c) <= 1e-12:
                continue
            if any(X(a, b, q) > -1e-12 and X(b, c, q) > -1e-12 and X(c, a, q) > -1e-12 for q in I if q not in (a, b, c)):
                continue
            d = (P[a][0] - P[c][0]) ** 2 + (P[a][1] - P[c][1]) ** 2
            if best is None or d < best[0]:
                best = (d, k)
        if best is None:
            break
        k = best[1]
        out.append([I[k - 1], I[k], I[(k + 1) % len(I)]])
        I.pop(k)
    if len(I) == 3:
        out.append(I)
    return [t if flip else t[::-1] for t in out]  # positive area in (x, z) faces down, so turn it for the top


def lerp(a, b, t):
    return a + (b - a) * t


def sstep(a, b, v):
    t = min(1, max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def curve(pts, n):
    """n + 1 points on a smooth line through pts (Catmull-Rom)."""
    P = [np.array(p, float) for p in pts]
    m = len(P) - 1
    o = []
    for k in range(n + 1):
        t = k / n * m
        i = min(m - 1, int(t))
        u = t - i
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(m, i + 2)]
        o.append(tuple(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3)))
    return o


class Hull:
    """The lines of a hull. t runs from 0 at the transom to 1 at the stem."""

    def __init__(
        s,
        L,
        B,
        draft,
        aft,
        fore,
        rake,
        chine=0.86,
        chy=(-0.02, 0.5),
        full=2.4,
        fine=1.8,
        mid=0.33,
        flare=0.9,
        dead=0.0,
        round_=False,
        stern=0.94,
        sag=0.0,
        tuck=0,
    ):
        s.__dict__.update(
            L=L,
            B=B,
            draft=draft,
            aft=aft,
            fore=fore,
            rake=rake,
            chine=chine,
            chy=chy,
            full=full,
            fine=fine,
            mid=mid,
            flare=flare,
            round=round_,
            stern=stern,
            sag=sag,
            tuck=tuck,
        )

    def sheer_y(s, t):
        return lerp(s.aft, s.fore, t**1.7) - s.sag * sin(pi * t)

    def _w(s, t, p, q):
        k = max(0, (t - s.mid) / (1 - s.mid))
        return max(0, 1 - k**p) ** q * lerp(s.stern, 1, min(1, t / max(0.05, s.mid)) ** 0.8)

    def sheer(s, t):
        return (-s.L / 2 + t * s.L, s.sheer_y(t), s.B / 2 * s._w(t, s.full, 0.62))

    def chin(s, t):
        return (
            -s.L / 2 + t * (s.L - s.rake * 0.62),
            lerp(s.chy[0], s.chy[1] * s.fore, max(0, (t - 0.35) / 0.65) ** 2.2),
            s.B / 2 * s.chine * s._w(t, s.fine, 0.85),
        )

    def keel(s, t):
        k = max(0, (t - 0.55) / 0.45)
        return (
            -s.L / 2 + t * (s.L - s.rake * 0.85),
            lerp(-s.draft * (1 - s.tuck * (1 - min(1, t / 0.4)) ** 1.5), s.chy[1] * s.fore * 0.8, k**4.4),
            0.0,
        )  # deep almost to the stem, then up

    def half(s, t, up=5, low=2):
        """One side of a section, from the keel to the sheer."""
        k, c, h = np.array(s.keel(t)), np.array(s.chin(t)), np.array(s.sheer(t))
        o = []
        if s.round:
            for i in range(low + up + 1):
                a = i / (low + up)
                b = a * pi / 2
                o.append(tuple((lerp(k[0], h[0], a), k[1] + (h[1] - k[1]) * (1 - cos(b)) ** 0.92, h[2] * sin(b) ** 0.72)))
            return o
        for i in range(low):
            a = i / low
            o.append(tuple(k + (np.array([c[0], c[1] - 0.03 * s.B * 0.3, c[2] * 0.93]) - k) * np.array([a, a**1.08, a])))
        o.append((c[0], c[1] - 0.012 * s.B, c[2] * 0.93))
        fl = s.flare * sstep(0.35, 0.95, t)
        for i in range(up + 1):
            a = i / up
            o.append((lerp(c[0], h[0], a), lerp(c[1], h[1], a), lerp(c[2], h[2], a ** (1 + fl) if t < 0.999 else a)))
        return o

    def z_at(s, x, y):
        """Half the width of the hull's outside at a height."""
        best = 0
        t = min(0.999, max(0, (x + s.L / 2) / s.L))
        q = s.half(t, 8, 2)
        for a, b in zip(q, q[1:]):
            if (a[1] - y) * (b[1] - y) <= 0 and a[1] != b[1]:
                best = lerp(a[2], b[2], (y - a[1]) / (b[1] - a[1]))
        return best

    def inside(s, x, y):
        """How far out the inside of the hull is at a height, a hand's breadth in from the skin; where the keel has already risen above that height, the height of the keel
        there and nothing."""
        if not hasattr(s, 'fine_lines'):
            s.fine_lines = [s.half(t, 8, 2) for t in np.linspace(0, 0.999, 60)]
        X, Z = [], []
        for q in s.fine_lines:
            for a, b in zip(q, q[1:]):
                if (a[1] - y) * (b[1] - y) <= 0 and a[1] != b[1]:
                    u = (y - a[1]) / (b[1] - a[1])
                    X.append(lerp(a[0], b[0], u))
                    Z.append(lerp(a[2], b[2], u))
                    break
        if X and x <= max(X):
            i = np.argsort(X)
            return y, max(0.0, float(np.interp(x, np.array(X)[i], np.array(Z)[i])) - 0.045)
        k = [s.keel(t) for t in np.linspace(0.5, 0.99, 60)] + s.half(0.999, 8, 2)
        return max(y, float(np.interp(x, [q[0] for q in k], [q[1] for q in k])) + 0.05), 0.0

    def build(s, M, n=22, up=5, low=2, mat=HULL, col=WHITE, tint=1, rub=None, transom=True):
        ts = [1 - (1 - i / n) ** 1.35 for i in range(n + 1)]
        R = [s.half(t, up, low) for t in ts]
        M.grid(R, mat, col, tint, flip=True)
        M.grid([[(x, y, -z) for x, y, z in r] for r in R], mat, col, tint)
        if transom:
            a = R[0]
            M.add(a + [(x, y, -z) for x, y, z in a], [[i, i + 1, len(a) + i + 1, len(a) + i] for i in range(len(a) - 1)], mat, col, tint)
        if rub:
            w, h, m, c = rub
            for side in (1, -1):
                rows = [
                    [
                        (x, y - h, side * (z + 0.001)),
                        (x + (w if t > 0.98 else 0), y - h * 0.8, side * (z + w)),
                        (x + (w if t > 0.98 else 0), y - h * 0.2, side * (z + w)),
                        (x, y + 0.004, side * (z)),
                    ]
                    for t in ts
                    for x, y, z in [s.sheer(t)]
                ]
                M.grid(rows, m, c, 0, flip=side > 0)
        s.ts = ts
        return M

    def top(s, M, t0, t1, w, mat=GEL, col=WHITE, tint=0, n=14, down=None, inner=(GEL, WHITE, 0), y=None, crown=0):
        """The covering board between two stations, w wide, and the inside wall down to a height, if one is given. Returns the inner edge."""
        ed = []
        for i in range(n + 1):
            t = lerp(t0, t1, i / n)
            x, yy, z = s.sheer(t)
            yy = y(t) if y else yy
            ed.append(((x, yy, z), (x - (w if t > 0.985 else 0), yy + 0.012, max(0, z - w))))
        for g in (1, -1):
            M.grid([[(a[0], a[1], g * a[2]), (b[0], b[1], g * b[2])] for a, b in ed], mat, col, tint, flip=g > 0)
            if down is not None:
                R = []
                for a, b in ed:
                    row = [(b[0], b[1], g * b[2])]
                    for v in (0.5, 1):
                        y1, z1 = s.inside(b[0], lerp(b[1], down, v))
                        row.append((b[0], min(y1, b[1]), g * min(b[2] * lerp(1, 0.97, v), z1)))
                    R.append(row)
                M.grid(R, *inner, flip=g > 0)
        return [b for a, b in ed]

    def deck(s, M, t0, t1, mat=DECK, col=WHITE, tint=0, n=14, crown=0.05, y=None, ins=0, m=2):
        """A deck from side to side at the sheer (or at a height), humped in the middle."""
        rows = []
        for i in range(n + 1):
            t = lerp(t0, t1, i / n)
            x, yy, z = s.sheer(t)
            yy = y if y is not None else yy
            z = max(0, z - ins)
            rows.append([(x, yy + crown * (1 - (k / m) ** 2), z * k / m) for k in range(-m, m + 1)])
        return M.grid(rows, mat, col, tint, flip=True)


# ---- from shapes to what the game loads ----
def finish(M, angle=38, rays=40, reach=None, ground=True, sky=None):
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector

    P = np.array(M.p)
    F = np.array(M.f)
    T = np.array(M.m)
    K = np.array(M.k)
    soft = np.array(M.a, float)
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    N = np.cross(b - a, c - a)
    area = np.linalg.norm(N, axis=1)
    keep = area > 1e-7
    F, T, K, N, area, soft = F[keep], T[keep], K[keep], N[keep], area[keep], soft[keep]
    N = N / area[:, None]
    # Turn round whatever was wound the wrong way: the front of a face is the side that sees out. Glass that can be seen through does not shut anything in, and lettering is
    # no wall.
    solid = ~np.isin(T[:, 0], (CLEAR, RAILGLASS, LETTERS)) & (soft != PAINTED)
    tr = BVHTree.FromPolygons([tuple(q) for q in P], [tuple(map(int, f)) for f in F[solid]])
    mid = P[F].mean(1)
    g = (1 + 5**0.5) / 2
    m = 14
    far = float((P.max(0) - P.min(0)).max()) * 0.8
    hemi = [(cos(2 * pi * i / g) * sqrt(1 - ((i + 0.5) / m)), sin(2 * pi * i / g) * sqrt(1 - ((i + 0.5) / m)), sqrt((i + 0.5) / m)) for i in range(m)]
    votes = {}
    for f in range(len(F)):
        if K[f] < 0:
            continue
        k = N[f]
        u = np.cross(k, [0, 1, 0] if abs(k[1]) < 0.9 else [1, 0, 0])
        u /= np.linalg.norm(u)
        w = np.cross(k, u)
        see = [0, 0]
        for q, e in enumerate((1, -1)):
            o = Vector(mid[f] + k * e * 0.004)
            for d in hemi:
                h = tr.ray_cast(o, Vector(u * d[0] + w * d[1] + k * d[2] * e), far)
                see[q] += 1 if h[0] is None else 0
        if K[f]:
            v = votes.setdefault(int(K[f]), [0, 0])
            v[0] += see[0] * area[f]
            v[1] += see[1] * area[f]
        elif see[1] > see[0] + 1:
            F[f] = F[f][::-1]
            N[f] = -N[f]
    for f in range(len(F)):
        if K[f] > 0 and votes[int(K[f])][1] > votes[int(K[f])][0]:
            F[f] = F[f][::-1]
            N[f] = -N[f]
    key = {}
    vid = np.empty(len(P), int)
    inner = {}
    for i, q in enumerate(np.round(P * 2000).astype(int)):
        vid[i] = key.setdefault(tuple(q), len(key))
    at = [[] for _ in key]
    for f in range(len(F)):
        for k in range(3):
            at[vid[F[f, k]]].append(f)
    # A normal for every corner: the mean of the faces round it that lie within `lim` of this one. On a box with its edges taken off the large faces count for much more than the
    # narrow ones, so they stay flat and the edge between them is shaded round.
    lim = np.cos(np.radians(np.where(soft > 0, soft, angle)))
    out = {}
    I = []
    V = []
    W = np.where(soft == 50, area**1.6, area**0.5)
    for f in range(len(F)):
        for k in range(3):
            v = F[f, k]
            q = at[vid[v]]
            q = np.array(q)
            d = N[q] @ N[f]
            s = (N[q] * (W[q] * (d > lim[f]))[:, None]).sum(0)
            s /= np.linalg.norm(s) + 1e-12
            tag = T[f] if T[f][0] != LETTERS else (LETTERS, round(M.t[v][0] * 255), round(M.t[v][1] * 255), T[f][3], T[f][4])
            kk = (vid[v],) + tuple(np.round(s * 60).astype(int)) + tuple(tag)
            i = out.get(kk)
            if i is None:
                i = out[kk] = len(V)
                V.append((*P[v], *s, *tag))
            I.append(i)
            inner.setdefault(i, []).append(P[F[f]].mean(0))
    V = np.array(V)
    I = np.array(I).reshape(-1, 3)
    size = P.max(0) - P.min(0)
    R = reach or max(1.2, float(size[0]) * 0.16)
    tree = tr
    ao = np.ones(len(V))
    dirs = np.array(
        [
            [cos(2 * pi * i / g) * sqrt(1 - ((i + 0.5) / rays)), sin(2 * pi * i / g) * sqrt(1 - ((i + 0.5) / rays)), sqrt((i + 0.5) / rays)]
            for i in range(rays)
        ]
    )  # more of them straight out: the cosine is built in
    for i in range(len(V)):
        n = V[i, 3:6]
        u = np.cross(n, [0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0])
        u /= np.linalg.norm(u) + 1e-9
        w = np.cross(n, u)
        D = dirs[:, :1] * u + dirs[:, 1:2] * w + dirs[:, 2:] * n
        # Seen from a spot a hand's width inside the faces that meet here: on a wall with few corners, a strip of rubber along its edge would otherwise darken all of it.
        c = np.mean(inner[i], axis=0) - V[i, :3]
        c = c - n * (c @ n)  # along the surface only: on a large round plate the middle of the faces lies inside the hull
        o = Vector(V[i, :3] + c * min(0.35, 0.09 / max(np.linalg.norm(c), 1e-6)) + n * 0.012)
        s = 0
        for d in D:
            h = tree.ray_cast(o, Vector(d), R)
            s += 1 if h[0] is None else min(1, (h[3] / R)) ** 0.7 * 0.75
        ao[i] = s / rays
    return V, I, ao


def pack(V, I, ao):
    """Positions as 16-bit steps, normals folded onto a square, then seen sky, material, colour and tint: plain arrays one after another so that they squeeze well."""
    lo = V[:, :3].min(0)
    hi = V[:, :3].max(0)
    sc = np.maximum((hi - lo) / 65535, 1e-9)
    order = np.full(len(V), -1, int)
    n = 0
    seq = []
    for i in I.ravel():
        if order[i] < 0:
            order[i] = n
            n += 1
            seq.append(i)
    I = order[I]
    V = V[seq]
    ao = ao[seq]
    p = np.round((V[:, :3] - lo) / sc).astype(np.uint16)
    nn = V[:, 3:6]
    q = nn / np.abs(nn).sum(1)[:, None]
    x, y, z = q.T
    ox = np.where(z >= 0, x, (1 - np.abs(y)) * np.where(x >= 0, 1, -1))
    oy = np.where(z >= 0, y, (1 - np.abs(x)) * np.where(y >= 0, 1, -1))
    oc = np.stack([np.round(ox * 2047), np.round(oy * 2047)], 1).astype(np.int16)
    at = np.stack([np.round(ao * 255), V[:, 6], V[:, 7], V[:, 8], V[:, 9], V[:, 10]], 1).astype(np.uint8)
    return dict(n=len(V), i=len(I) * 3, lo=lo.tolist(), sc=sc.tolist(), p=p, o=oc, a=at, idx=I.astype(np.uint32))


def store(geos, extra, path):
    """One file: a line of JSON saying what is where, then the arrays."""
    import json, struct, zlib

    big = max(g['n'] for g in geos.values())
    blobs = []
    off = 0
    head = {'geos': {}, **extra}

    def put(b):
        nonlocal off
        blobs.append(b)
        at = off
        off += len(b)
        pad = -off % 4
        blobs.append(b'\0' * pad)
        off += pad
        return at

    d16 = lambda a: np.diff(a.astype(np.int32), axis=0, prepend=0).astype(np.uint16)
    for k, g in geos.items():
        p = d16(g['p']).T
        o = d16(g['o'].astype(np.uint16)).T
        i = np.diff(g['idx'].ravel().astype(np.int64), prepend=0).astype(np.int32)
        z = ((i << 1) ^ (i >> 31)).astype(np.uint32)
        lohi = lambda a: (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()  # low bytes together, high bytes together
        head['geos'][k] = dict(
            n=g['n'],
            i=g['i'],
            lo=[round(v, 5) for v in g['lo']],
            sc=g['sc'],
            at=put(lohi(p) + lohi(o) + g['a'].T.tobytes() + b''.join(((z >> s) & 255).astype(np.uint8).tobytes() for s in (0, 8, 16))),
        )
    j = json.dumps(head, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    raw = struct.pack('<I', len(j)) + j + b''.join(blobs)
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    z = c.compress(raw) + c.flush()
    open(path, 'wb').write(z)
    return len(raw), len(z)
