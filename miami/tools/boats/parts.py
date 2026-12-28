# What boats are fitted out with: seats, rails, lamps, windows, engines, lettering. Everything takes q, the weight that is being built: 0 near, 1 middle, 2 far.
from kit import *

CREAM, GREY, DARK, BLACK, NAVY, TAN = (232, 224, 205), (150, 154, 158), (46, 49, 54), (22, 23, 25), (28, 40, 66), (196, 170, 132)
CHROME = (206, 210, 214)
PALE = (255, 244, 220)          # a white lamp
SMOKE = (52, 62, 66)            # tinted glass that can be seen through
UP = np.array([0., 1., 0.])

# ---- small things ----
def cushion(M, c, size, q, col=CREAM, r=.06, **k): M.box(c, size, VINYL, col, 0, r=r if q == 0 else 0, **k)
def lamp(M, c, s, col): M.box(c, (s, s, s), LAMP, col, 0, r=s * .25)
def pane(M, a, b, c, d, mat=GLASS, col=(18, 24, 30)): M.add([a, b, c, d], [[0, 1, 2, 3]], mat, col, 0, True)
def whip(M, a, h, lean=-.18, r=.012):
    """An aerial that leans back a little."""
    M.tube([a, (a[0] + h * lean * .4, a[1] + h * .5, a[2]), (a[0] + h * lean, a[1] + h, a[2])], [r * 1.5, r, r * .5], GEL, WHITE, 3)

def rail(M, pts, h, q, r=.016, posts=1, col=CHROME, mid=False, lean=0):
    """A handrail over a line of deck points, with a post every `posts` points."""
    top = [(x, y + h, z * (1 + lean)) for x, y, z in pts]
    if q == 2: return
    M.tube(top, r, STEEL, col, 6 if q == 0 else 3)
    if q: return
    if mid: M.tube([(x, y + h * .52, z * (1 + lean * .5)) for x, y, z in pts], r * .6, STEEL, col, 4)
    for i in range(0, len(pts), posts):
        M.tube([pts[i], top[i]], r * .85, STEEL, col, 5)
        M.box((pts[i][0], pts[i][1] + .01, pts[i][2]), (.075, .022, .06), STEEL, col)          # the foot it is screwed down by

def grip(M, a, b, off, q, r=.014, col=CHROME):
    """A handhold: a bar from a to b that stands `off` away from what it is on."""
    if q: return
    a, b, o = np.array(a, float), np.array(b, float), np.array(off, float); in1 = (b - a) / np.linalg.norm(b - a) * .04
    M.tube([tuple(a), tuple(a + o * .8 + in1 * .3), tuple(a + o + in1), tuple(b + o - in1), tuple(b + o * .8 - in1 * .3), tuple(b)], r, STEEL, col, 5)

def wheel(M, c, r, q, tilt=.5):
    if q: return
    n = 16; P = [(c[0] + r * cos(a) * sin(tilt), c[1] + r * cos(a) * cos(tilt), c[2] + r * sin(a)) for a in [2 * pi * k / n for k in range(n)]]
    M.tube(P, .016, RUBBER, BLACK, 6, loop=True)
    for k in (1, 6, 11): M.tube([c, P[k]], .011, STEEL, CHROME, 4)
    M.box(c, (.05, .05, .07), STEEL, CHROME, r=.015, pitch=-tilt)

def cleat(M, c, q, long=.24):
    """What a rope is made fast to: a bar on two feet."""
    if q: return
    x, y, z = c
    M.tube([(x - long / 2, y + .055, z), (x - long / 4, y + .05, z), (x + long / 4, y + .05, z), (x + long / 2, y + .055, z)], [.008, .014, .014, .008], STEEL, CHROME, 5, caps=True)
    for u in (-.045, .045): M.box((x + u, y + .024, z), (.022, .05, .024), STEEL, CHROME)

def seam(M, a, b, w=.008, off=(0, 0, 0), side=(0, 1, 0), col=(70, 74, 78)):
    """A thin dark line on a flat surface, from a to b: where a lid or a door meets what is round it. `side`: the way the surface faces."""
    a, b, n = np.array(a, float) + off, np.array(b, float) + off, np.array(side, float); n /= np.linalg.norm(n); u = np.cross(n, b - a); u *= w / 2 / np.linalg.norm(u); a, b = a + n * .002, b + n * .002
    M.add([tuple(a - u), tuple(b - u), tuple(b + u), tuple(a + u)], [[0, 1, 2, 3]], RUBBER, col)
def lid(M, x, y, z, sx, sz, q, ring=True):
    """A hatch let into a deck: its seam and the ring it is lifted by."""
    if q: return
    c = [(x - sx / 2, y, z - sz / 2), (x + sx / 2, y, z - sz / 2), (x + sx / 2, y, z + sz / 2), (x - sx / 2, y, z + sz / 2)]
    for a, b in zip(c, c[1:] + c[:1]): seam(M, a, b)
    if ring: M.box((x - sx * .36, y + .004, z), (.09, .008, .06), STEEL, CHROME)
def louvre(M, a, u, v, n, q, col=(30, 33, 36)):
    """Slots to let air in: n of them, each as long as u, set out along v from the corner a."""
    if q: return
    a, u, v = np.array(a, float), np.array(u, float), np.array(v, float); out = np.cross(u, v); out *= .004 / np.linalg.norm(out)
    for k in range(n):
        b = a + v * ((k + .15) / n) + out; w = v * (.62 / n)
        M.add([tuple(b), tuple(b + u), tuple(b + u + w), tuple(b + w)], [[0, 1, 2, 3]], RUBBER, col, 0, True)

def coil(M, c, r, q, col=(226, 222, 208), turns=3):
    """A rope laid down in a ring."""
    if q: return
    P = [(c[0] + (r + .03 * (k // 12 % 2)) * cos(2 * pi * k / 12), c[1] + .014 + .024 * k / 12, c[2] + (r + .03 * (k // 12 % 2)) * sin(2 * pi * k / 12)) for k in range(12 * turns + 1)]
    M.tube(P, .015, CLOTH, col, 4)
def hoop(M, c, r, thick, axis, mat, col, q, tint=0, n=14, m=7):
    """A ring lying against something: a life ring, a tyre. `axis` says which way its hole looks: 'x', 'y' or 'z'."""
    if q == 2: return
    if q: n, m = 8, 4
    put = {'x': lambda a, b: (0, a, b), 'y': lambda a, b: (a, 0, b), 'z': lambda a, b: (a, b, 0)}[axis]
    M.tube([tuple(np.array(c, float) + put(r * cos(2 * pi * k / n), r * sin(2 * pi * k / n))) for k in range(n)], thick, mat, col, m, tint, loop=True)
def dome(M, c, r, q, col=WHITE):
    """The white dome of a radar or a satellite aerial, on a short foot."""
    M.tube([(c[0], c[1] - .14, c[2]), (c[0], c[1], c[2])], r * .45, GEL, col, 8 if q == 0 else 4)
    M.ball((c[0], c[1] + r * .32, c[2]), r, GEL, col, squash=(1, .5, 1), n=14 if q == 0 else 6, m=6 if q == 0 else 3)
def searchlight(M, c, q, aim=.0):
    if q: return
    x, y, z = c; d = np.array([cos(aim), 0, sin(aim)]); p = np.array([x, y + .14, z])
    M.tube([c, tuple(p)], .02, STEEL, CHROME, 5); M.tube([tuple(p - d * .10), tuple(p - d * .06), tuple(p + d * .09)], [.05, .085, .095], STEEL, CHROME, 10, caps=True)
    e = p + d * .092; s = np.array([-d[2], 0, d[0]]); ring = [tuple(e + s * .08 * cos(a) + UP * .08 * sin(a)) for a in [2 * pi * k / 10 for k in range(10)]]
    M.add(ring, [[0, i, i + 1] for i in range(1, 9)], GLASS, (30, 36, 42), 0, True)
def loudhailer(M, c, q):
    if q: return
    x, y, z = c; M.tube([(x - .16, y + .1, z), (x - .02, y + .1, z), (x + .1, y + .1, z)], [.035, .045, .10], GEL, (196, 200, 202), 9); M.tube([(x - .1, y, z), (x - .1, y + .08, z)], .016, STEEL, CHROME, 4)

# ---- seats ----
def seat(M, c, q, col=CREAM, w=.52, high=.60, post=True, arms=True, yaw=0, foot=None):
    """A seat at a wheel: c is the middle of its cushion's top. Its sides are raised, and so is the edge of its back."""
    S = Mesh(); d = .48
    if q == 2: return
    if q: S.box((0, -.06, 0), (d, .12, w), VINYL, col); S.box((-d / 2 + .02, high / 2 + .02, 0), (.10, high, w), VINYL, col, pitch=.12)
    else:
        dark = tuple(int(v * .82) for v in col)
        S.box((.01, -.065, 0), (d, .13, w - .10), VINYL, col, r=.05); S.box((.20, -.075, 0), (.12, .15, w - .08), VINYL, dark, r=.05)
        S.box((-d / 2 + .015, high * .46, 0), (.10, high * .80, w - .14), VINYL, col, r=.045, pitch=.13); S.box((-d / 2 - .045, high * .96, 0), (.10, high * .30, w - .20), VINYL, dark, r=.045, pitch=.13)
        for g in (1, -1):
            S.box((-.01, -.03, g * (w / 2 - .045)), (d - .06, .15, .10), VINYL, dark, r=.045); S.box((-d / 2 + .03, high * .44, g * (w / 2 - .05)), (.14, high * .72, .10), VINYL, dark, r=.045, pitch=.13)
            if arms: S.box((-.02, .20, g * (w / 2 + .03)), (.34, .055, .075), VINYL, dark, r=.022); S.tube([(-.20, .02, g * (w / 2 + .03)), (-.17, .18, g * (w / 2 + .03))], .014, STEEL, CHROME, 4)
    if post and foot is not None:
        S.tube([(-.02, foot - c[1], 0), (-.02, -.13, 0)], .055, STEEL, CHROME, 8 if q == 0 else 4)
        if q == 0: S.tube([(-.02, foot - c[1], 0), (-.02, foot - c[1] + .03, 0)], .15, STEEL, CHROME, 10, caps=True)
    M.join(S, c, yaw)
def sofa(M, a, b, y, q, col=CREAM, base=WHITE, deep=.62, back=.46, side=1, long=.8):
    """A sofa along a line from a to b (x, z), y the height of the deck: a white base, cushions `long` metres each with a gap between them, and a back on the left of the line (side 1) or the right."""
    a, b = np.array(a, float), np.array(b, float); L = float(np.linalg.norm(b - a)); u = (b - a) / L; n = np.array([u[1], -u[0]]) * side; yaw = atan2(u[1], u[0]); k = max(1, round(L / long)) if q == 0 else 1
    at = lambda s, o, h: (a[0] + u[0] * s + n[0] * o, y + h, a[1] + u[1] * s + n[1] * o)
    M.box(at(L / 2, 0, .17), (L, .34, deep - .05), GEL, base, r=.03 if q == 0 else 0, yaw=yaw)
    if q == 0: M.box(at(L / 2, 0, .015), (L - .04, .05, deep - .12), RUBBER, DARK, yaw=yaw)
    for i in range(k):
        s = L * (i + .5) / k; cushion(M, at(s, -.03, .42), (L / k - .014, .17, deep), q, col, .06, yaw=yaw)
        tilt = Mesh(); cushion(tilt, (0, 0, 0), (L / k - .014, back, .17), q, col, .065); lean = .22 * side     # the back leans away from who sits against it
        tilt.p = [(px, py * cos(lean) + pz * sin(lean), pz * cos(lean) - py * sin(lean)) for px, py, pz in tilt.p]; M.join(tilt, at(s, deep / 2 - .10, .50 + back / 2), yaw)

# ---- walls and windows ----
def window(M, A, B, C, D, edge, q, r=.09, wall=(GEL, WHITE, 0), glass=(CLEAR, SMOKE, 3), seal=.026, dark=(24, 26, 28)):
    """A piece of wall with a window in it that can be seen through. A and B are its lower corners from the left to the right as seen from outside, C and D the upper ones from the right to
    the left. `edge`: how much wall stays at the left, at the right, below and above. The hole has round corners and a black seal."""
    A, B, C, D = (np.array(p, float) for p in (A, B, C, D)); wide = (np.linalg.norm(B - A) + np.linalg.norm(C - D)) / 2; high = (np.linalg.norm(D - A) + np.linalg.norm(C - B)) / 2
    out = np.cross(B - A, D - A); out /= np.linalg.norm(out); n = [3, 1, 1][q]
    at = lambda u, v, o=0.: tuple((A * (1 - u) + B * u) * (1 - v) + (D * (1 - u) + C * u) * v + out * o)
    u0, u1, v0, v1 = edge[0] / wide, 1 - edge[1] / wide, edge[2] / high, 1 - edge[3] / high; ru, rv = r / wide, r / high
    def hole(grow, o):
        P = []
        for cu, cv, a0 in ((u0 + ru, v0 + rv, pi), (u1 - ru, v0 + rv, 1.5 * pi), (u1 - ru, v1 - rv, 0), (u0 + ru, v1 - rv, .5 * pi)):
            for k in range(n + 1): a = a0 + pi / 2 * k / n; P.append(at(cu + cos(a) * (ru + grow / wide), cv + sin(a) * (rv + grow / high), o))
        return P
    P = hole(0, 0); m = len(P); c = n + 1; F = []
    for k in range(4):
        F += [[m + k, k * c + j + 1, k * c + j] for j in range(n)]                              # from a corner of the wall to the round corner of the hole
        F.append([m + k, m + (k + 1) % 4, (k + 1) % 4 * c, k * c + n])                         # and along one side
    M.add(P + [tuple(A), tuple(B), tuple(C), tuple(D)], F, *wall, double=True)
    M.add(P, [[0, i, i + 1] for i in range(1, m - 1)], *glass, double=True)
    if q == 0:
        for o in (.005, -.005): M.add(hole(-.006, o) + hole(seal, o), [[i, (i + 1) % m, m + (i + 1) % m, m + i] for i in range(m)], RUBBER, dark, 0, True)
def wall(M, A, B, C, D, mat=GEL, col=WHITE, tint=0): M.add([A, B, C, D], [[0, 1, 2, 3]], mat, col, tint, True)
def house(plan0, plan1, y0, y1, M, mat, col=WHITE, tint=0, top=None, r=0):
    """Walls between two outlines with the same number of corners, one above the other, and a roof."""
    n = len(plan0); lo = [(x, y0 if not callable(y0) else y0(x, z), z) for x, z in plan0]; hi = [(x, y1 if not callable(y1) else y1(x, z), z) for x, z in plan1]
    turn = 1 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan0, plan0[1:] + plan0[:1])) > 0 else -1          # which way round the outline runs, so that the walls face out
    M.add(lo + hi, [[i, n + i, n + (i + 1) % n, (i + 1) % n][::turn] for i in range(n)], mat, col, tint, sure=True)
    if top: M.add(hi, tri2(hi), *top)
def oblong(x0, x1, w0, w1, nose=.5, n=5, sq=2.4):
    """An outline for a deckhouse: square at the back (x0, half width w0), rounded at the front (x1, half width w1 where the rounding starts)."""
    xs = x1 - nose; R = [(xs + nose * sin(a) ** (2 / sq), w1 * cos(a) ** (2 / sq)) for a in [pi / 2 * i / n for i in range(n + 1)]]
    return [(x0, w0)] + R + [(x, -z) for x, z in R[-2::-1]] + [(x0, -w0)]
def rounded(x0, x1, w, r, n=4):
    """A rectangle with round corners, seen from above: from x0 to x1, w to each side."""
    P = []
    for cx, cz, a0 in ((x1 - r, w - r, 0), (x0 + r, w - r, .5 * pi), (x0 + r, -w + r, pi), (x1 - r, -w + r, 1.5 * pi)):
        P += [(cx + r * cos(a0 + pi / 2 * k / n), cz + r * sin(a0 + pi / 2 * k / n)) for k in range(n + 1)]
    return P
def band(M, plan, y0, y1, out=.015, col=(16, 21, 27), lean=0, mat=GLASS, skip=None, mull=0, q=0, posts=(235, 235, 232)):
    """Dark glass set round a deckhouse, a hair outside its wall, with posts between the panes."""
    p = inset(plan, -out if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1])) > 0 else out); n = len(p)
    for i in range(n):
        if skip and skip(i, p[i], p[(i + 1) % n]): continue
        a, b = p[i], p[(i + 1) % n]; pa, pb = (a[0] - lean, a[1]), (b[0] - lean, b[1]); pane(M, (a[0], y0, a[1]), (b[0], y0, b[1]), (pb[0], y1, pb[1]), (pa[0], y1, pa[1]), mat, col)
        if mull and q == 0:
            l = hypot(b[0] - a[0], b[1] - a[1]); k = max(1, round(l / mull))
            for j in range(k if l > mull * .7 else 0):
                u = j / k; M.box((lerp(a[0], b[0], u) - lean * .5, (y0 + y1) / 2, lerp(a[1], b[1], u)), (.05, (y1 - y0), .04), GEL, posts, 0, yaw=atan2(b[1] - a[1], b[0] - a[0]))

# ---- on the outside of the hull ----
def topsides(H, t, share):
    """A spot on the right side of a hull: t along it, `share` of the way up from the chine to the sheer."""
    s = H.half(t, 10, 2)[3:]; f = min(.9999, max(0, share)) * (len(s) - 1); k = int(f); a, b = s[k], s[k + 1]
    return tuple(lerp(a[j], b[j], f - k) for j in range(3))
def stripe(H, M, y0, y1, t0, t1, n, mat, col, tint=0, out=.012):
    """A band painted or set along the topsides, a hair outside the hull. y0 and y1 are shares of the way from the chine to the sheer."""
    for g in (1, -1):
        R = []
        for i in range(n + 1):
            t = lerp(t0, t1, i / n); e = sin(pi * min(1, i / n)) ** .35 if n > 3 else 1; ym = (y0 + y1) / 2
            R.append([(x, y, g * (z + out)) for x, y, z in (topsides(H, t, ym + (y - ym) * e) for y in (y0, ym, y1))])
        M.grid(R, mat, col, tint, flip=g > 0)
def slash(H, M, t, wide, lean, mat, col, tint=0, n=6, low=.0, high=1.0, out=.006):
    """A band across the topsides that leans forward: t is where it starts at the chine, `wide` and `lean` are shares of the hull's length."""
    for g in (1, -1):
        rows = []
        for i in range(n + 1): s = lerp(low, high, i / n); rows.append([(x, y, g * (z + out)) for x, y, z in (topsides(H, t + lean * s + d, s) for d in (0, wide / 2, wide))])
        M.grid(rows, mat, col, tint, flip=g > 0)
def strake(H, M, share, t0, t1, n, out=.035, high=.06, mat=HULL, col=WHITE, tint=1):
    """A hard-edged rail along both sides of the hull. It throws the spray out, and its upper face catches the light as a thin bright line."""
    for g in (1, -1):
        rows = []
        for i in range(n + 1):
            u = i / n; t = lerp(t0, t1, u); x, y, z = topsides(H, t, share); o = out * min(1, u * 5, (1 - u) * 6 + .15); a = topsides(H, t, share + high / .9)
            rows.append([(x, y - .012, g * (z - .004)), (x, y, g * (z + o)), (x, y + .016, g * (z + o)), (x, y + high, g * (a[2] - .004))])
        M.grid(rows, mat, col, tint, flip=g > 0)
def lettering(H, M, t0, t1, s0, s1, text, ink, n=6, out=.007):
    """Letters on both sides of the hull, each read from the left to the right. t0 and t1: from where to where along it; s0 and s1: shares of its height."""
    for g in (1, -1):
        pts, uv = [], []
        for i in range(n + 1):
            u = i / n; t = lerp(t0, t1, u if g > 0 else 1 - u)
            for v, s in ((0, s0), (1, s1)): x, y, z = topsides(H, t, s); pts.append((x, y, g * (z + out))); uv.append((u, v))
        M.write(pts, uv, [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(n)], text, ink)
def sign(M, A, B, C, D, text, ink):
    """Letters on a flat wall: A and B are the lower corners from the left to the right as they are read, C and D the upper ones from the right to the left."""
    out = np.cross(np.array(B, float) - A, np.array(D, float) - A); out *= .006 / np.linalg.norm(out); M.write([tuple(np.array(p, float) + out) for p in (A, B, C, D)], [(0, 0), (1, 0), (1, 1), (0, 1)], [[0, 1, 2, 3]], text, ink)

def outboard(M, x, z, q, col=(240, 240, 238), top=1.42, s=1.0, tint=2, band=None):
    """One big outboard, its swivel at x on the transom. `band`: the colour of a stripe along its cowling."""
    if q == 2: M.box((x - .3 * s, top - .42 * s, z), (.62 * s, .74 * s, .4 * s), GEL, col, tint); return
    P = [(-.02, 0, .34, .40, .20), (.05, 0, .40, .46, .225), (.17, .0, .425, .49, .235), (.33, .0, .43, .50, .235), (.50, -.02, .40, .47, .225), (.62, -.04, .35, .42, .20), (.71, -.06, .26, .33, .16), (.76, -.07, .14, .22, .10)]
    if q: P = [P[0], P[3], P[5], P[7]]
    n = 14 if q == 0 else 6; rings = []
    for h, dx, front, back, side in P:
        ring = []
        for a in [2 * pi * k / n for k in range(n)]:
            c, d = cos(a), sin(a); reach = front if c > 0 else back
            ring.append((x + (-.32 + dx + reach * np.sign(c) * abs(c) ** .7) * s, top + (h - .78 - (.05 * (1 - c) if h > .5 else 0)) * s, z + side * np.sign(d) * abs(d) ** .75 * s))
        rings.append(ring)
    M.grid(rings, GEL, col, tint, loop=True); M.fan(rings[-1], GEL, col, tint); M.fan(rings[0], RUBBER, DARK, flip=True)
    M.box((x - .36 * s, top - 1.15 * s, z), (.34 * s, .8 * s, .17 * s), GEL, (70, 73, 78), r=.05 * s if q == 0 else 0, taper=(1.35, 1.2))
    M.box((x - .02, top - .98 * s, z), (.3 * s, .42 * s, .3 * s), RUBBER, DARK, r=.03 * s if q == 0 else 0)
    if q: return
    M.box((x - .32 * s, top - .67 * s, z), (.80 * s, .035 * s, .475 * s), RUBBER, (150, 30, 28))
    for g in (1, -1):
        M.tube([(x - .02, top - .62 * s, z + g * .06), (x + .16, top - .52 * s, z + g * .09), (x + .30, top - .74 * s, z + g * .12)], .022, RUBBER, BLACK, 5)              # the hoses to the boat
        if band: # a stripe set into each side
            y0, y1 = top - .44 * s, top - .33 * s; w = z + g * .238 * s
            M.add([(x - .66 * s, y0 + .02, w - g * .012), (x - .02 * s, y0, w - g * .008), (x + .02 * s, y1, w - g * .012), (x - .62 * s, y1 + .02, w - g * .014)], [[0, 1, 2, 3]], GEL, band, 0, True)
def jets(M, x, y, q):
    """Two water jets under a small platform, where another boat would have its engines."""
    M.box((x - .30, y + .13, 0), (.62, .07, 2.1), DECK, (120, 124, 126), r=.02 if q == 0 else 0)
    if q: return
    for z in (-.45, .45):
        M.tube([(x + .02, y - .16, z), (x - .26, y - .14, z), (x - .40, y - .13, z)], [.17, .15, .11], STEEL, (150, 152, 154), 10); M.box((x - .44, y - .02, z), (.20, .03, .30), STEEL, (120, 122, 124), pitch=.5)
