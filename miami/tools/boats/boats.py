# Builds every boat, ship, buoy and mark of the bay and packs them into public/boats/boats.bin.
#   <Blender's python> miami/tools/boats/boats.py [names]
# With names, only those are built again; the others come from the folder BOATS_CACHE names, which a first run without names fills. BOATS_OUT writes somewhere else, to try things.
# All of it is drawn up here from numbers: our own designs, with no maker's names or marks. Each boat comes in three weights: near, middle and far.
import sys, os, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from ships import liner, cargo, freighter
try: from people import crew
except ImportError: crew = dict
CREAM, GREY, DARK, BLACK, NAVY, TAN = (232, 224, 205), (150, 154, 158), (46, 49, 54), (22, 23, 25), (28, 40, 66), (196, 170, 132)
CHROME = (206, 210, 214)

def outboard(M, x, z, q, col=(240, 240, 238), top=1.42, s=1.0):
    """One big outboard, its swivel at x on the transom, tipped nowhere."""
    if q == 2: M.box((x - .3 * s, top - .42 * s, z), (.62 * s, .74 * s, .4 * s), GEL, col, 2); return
    rings = []; P = [(-.02, 0, .34, .40, .20), (.05, 0, .40, .46, .225), (.30, .0, .43, .50, .235), (.52, -.02, .40, .47, .225), (.68, -.05, .32, .39, .19), (.76, -.07, .16, .24, .11)]
    if q: P = [P[0], P[2], P[4], P[5]]
    n = 12 if q == 0 else 6
    for h, dx, rf, ra, rz in P: rings.append([(x + (-.32 + dx + (rf if cos(a) > 0 else ra) * np.sign(cos(a)) * abs(cos(a)) ** .7) * s, top + (h - .78 - (.05 * (1 - cos(a)) if h > .5 else 0)) * s, z + rz * np.sign(sin(a)) * abs(sin(a)) ** .75 * s) for a in [2 * pi * k / n for k in range(n)]])
    M.grid(rings, GEL, col, 2, loop=True); M.fan(rings[-1], GEL, col, 2); M.fan(rings[0], RUBBER, DARK, flip=True)
    M.box((x - .36 * s, top - 1.15 * s, z), (.34 * s, .8 * s, .17 * s), GEL, (70, 73, 78), r=.05 * s if q == 0 else 0, taper=(1.35, 1.2)); M.box((x - .02, top - .98 * s, z), (.3 * s, .42 * s, .3 * s), RUBBER, DARK, r=.03 * s if q == 0 else 0)
    if q == 0: M.tube([(x - .72 * s, top - .74 * s, z), (x - .74 * s, top - .2 * s, z)], .012, STEEL, CHROME, 4); M.box((x - .32 * s, top - .67 * s, z), (.8 * s, .035 * s, .475 * s), RUBBER, (150, 30, 28))
def cushion(M, c, size, q, col=CREAM, r=.06, **k): M.box(c, size, VINYL, col, 0, r=r if q == 0 else 0, **k)
def rail(M, pts, h, q, r=.016, posts=1, col=CHROME, mid=False, lean=0):
    """A handrail over a line of deck points, with a post every `posts` points."""
    top = [(x, y + h, z * (1 + lean)) for x, y, z in pts]
    if q == 2: return
    M.tube(top, r, STEEL, col, 5 if q == 0 else 3)
    if mid and q == 0: M.tube([(x, y + h * .52, z * (1 + lean * .5)) for x, y, z in pts], r * .6, STEEL, col, 4)
    if q == 0:
        for i in range(0, len(pts), posts): M.tube([pts[i], top[i]], r * .85, STEEL, col, 4)
def wheel(M, c, r, q, tilt=.5):
    if q: return
    n = 14; P = [(c[0] + r * cos(a) * sin(tilt), c[1] + r * cos(a) * cos(tilt), c[2] + r * sin(a)) for a in [2 * pi * k / n for k in range(n)]]; M.tube(P, .014, RUBBER, BLACK, 5, loop=True)
    for k in (1, 5, 10): M.tube([c, P[k]], .01, STEEL, CHROME, 4)
def lamp(M, c, s, col): M.box(c, (s, s, s), LAMP, col, 0, r=s * .25)
def whip(M, a, h, lean=-.18, r=.012): M.tube([a, (a[0] + h * lean * .4, a[1] + h * .5, a[2]), (a[0] + h * lean, a[1] + h, a[2])], [r * 1.5, r, r * .5], GEL, WHITE, 3)
def pane(M, a, b, c, d, mat=GLASS, col=(18, 24, 30)): M.add([a, b, c, d], [[0, 1, 2, 3]], mat, col, 0, True)
def stripe(H, M, y0, y1, t0, t1, n, mat, col, tint=0, out=.012):
    """A band painted or set along the topsides, a hair outside the hull. y0 and y1 are shares of the way from the chine to the sheer."""
    for g in (1, -1):
        R = []
        for i in range(n + 1):
            t = lerp(t0, t1, i / n); s = H.half(t, 10, 2)[3:]; e = sin(pi * min(1, i / n)) ** .35 if n > 3 else 1; ym = (y0 + y1) / 2; row = []
            for y in (ym + (y0 - ym) * e, ym, ym + (y1 - ym) * e): f = y * (len(s) - 1); k = min(len(s) - 2, int(f)); a, b = s[k], s[k + 1]; u = f - k; row.append((lerp(a[0], b[0], u), lerp(a[1], b[1], u), g * (lerp(a[2], b[2], u) + out)))
            R.append(row)
        M.grid(R, mat, col, tint, flip=g > 0)
def house(plan0, plan1, y0, y1, M, mat, col=WHITE, tint=0, top=None, r=0):
    """Walls between two outlines with the same number of corners, one above the other, and a roof."""
    n = len(plan0); lo = [(x, y0 if not callable(y0) else y0(x, z), z) for x, z in plan0]; hi = [(x, y1 if not callable(y1) else y1(x, z), z) for x, z in plan1]
    turn = 1 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan0, plan0[1:] + plan0[:1])) > 0 else -1          # which way round the outline runs, so that the walls face out
    M.add(lo + hi, [[i, n + i, n + (i + 1) % n, (i + 1) % n][::turn] for i in range(n)], mat, col, tint, sure=True)
    if top: M.add(hi, tri2(hi), *top)
def oblong(x0, x1, w0, w1, nose=.5, n=5, sq=2.4):
    """An outline for a deckhouse: square at the back (x0, half width w0), rounded at the front (x1, half width w1 where the rounding starts)."""
    xs = x1 - nose; R = [(xs + nose * sin(a) ** (2 / sq), w1 * cos(a) ** (2 / sq)) for a in [pi / 2 * i / n for i in range(n + 1)]]; return [(x0, w0)] + R + [(x, -z) for x, z in R[-2::-1]] + [(x0, -w0)]
def band(M, plan, y0, y1, out=.015, col=(16, 21, 27), lean=0, mat=GLASS, skip=None, mull=0, q=0, posts=(235, 235, 232)):
    """Dark glass set round a deckhouse, a hair outside its wall, with posts between the panes."""
    p = inset(plan, -out if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1])) > 0 else out); n = len(p)
    for i in range(n):
        if skip and skip(i, p[i], p[(i + 1) % n]): continue
        a, b = p[i], p[(i + 1) % n]; pa, pb = (a[0] * 1.0 + lean * -abs(1), a[1]), (b[0] + lean * -abs(1), b[1]); pane(M, (a[0], y0, a[1]), (b[0], y0, b[1]), (pb[0], y1, pb[1]), (pa[0], y1, pa[1]), mat, col)
        if mull and q == 0:
            l = hypot(b[0] - a[0], b[1] - a[1]); k = max(1, round(l / mull))
            for j in range(k if l > mull * .7 else 0): u = j / k; M.box((lerp(a[0], b[0], u) + lean * -.5, (y0 + y1) / 2, lerp(a[1], b[1], u)), (.05, (y1 - y0), .04), GEL, posts, 0, yaw=atan2(b[1] - a[1], b[0] - a[0]))

def console(q, patrol=False):
    """Open fishing boat: a console under a hard top, two or three big outboards. The patrol boat is the same length with a closed wheelhouse and a fender round it."""
    M = Mesh(); H = Hull(9.8, 2.9, .5, 1.02, 1.5, 1.25, chine=.84, chy=(-.02, .52), full=2.5, fine=1.75, mid=.42, flare=.95); H.build(M, [26, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=1, rub=(.045, .09, RUBBER, (60, 62, 66)) if q == 0 and not patrol else None)
    sole = .40
    if q == 2:
        H.deck(M, 0, 1, DECK, (205, 205, 200), n=4, m=1, crown=-.3)
        if patrol: M.box((.2, 1.95, 0), (2.7, 1.3, 1.9), GEL, (208, 212, 216), taper=(.8, .86)); M.box((.25, 2.05, 0), (2.62, .5, 1.94), GLASS, (16, 20, 26), taper=(.92, .94))
        else: M.box((-.1, 2.72, 0), (2.7, .1, 2.1), GEL, WHITE, 2); M.box((.1, 1.4, 0), (1.3, 1.1, 1.0), GEL, WHITE)
        for z in (-.36, .36): outboard(M, -4.9, z, 2, top=1.5)
        return M
    n = [16, 6][q]; inn = H.top(M, .045, .985, .24, GEL, WHITE, n=n, down=sole, inner=(GEL, (226, 226, 220), 0)); ring = [(x, min(H.inside(x, sole)[0], y), min(z * .97, H.inside(x, sole)[1])) for x, y, z in inn]; M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in ring], DECK, (214, 212, 204), flip=True); H.deck(M, .985, 1, GEL, n=1, m=1, crown=0)
    M.box((-4.78, (sole + 1.0) / 2 + .2, 0), (.26, .8, 2.5), GEL, WHITE, r=.03 if q == 0 else 0); M.box((-4.45, sole + .02, 0), (.5, .04, 2.36), TEAK if patrol else DECK, (200, 196, 186))
    if q == 0:
        for g in (1, -1):   # padding along the inside of the gunwale, cleats, rod holders
            M.grid([[(x, y - .06, g * (z - .001)), (x, y - .10, g * (z - .07)), (x, y - .27, g * (z - .07)), (x, y - .31, g * (z - .001))] for x, y, z in inn[1:-3]], VINYL, (218, 212, 198), flip=g > 0)
            for t in (.1, .52, .86): x, y, z = H.sheer(t); M.tube([(x - .11, y + .05, g * (z - .13)), (x + .11, y + .05, g * (z - .13))], .013, n=4, caps=True); M.box((x, y + .025, g * (z - .13)), (.07, .05, .03), STEEL, CHROME)
            for t in (.2, .3, .42): x, y, z = H.sheer(t); M.tube([(x, y + .016, g * (z - .12)), (x - .03, y + .022, g * (z - .12))], .034, STEEL, CHROME, 7, caps=True)
    # bow: a raised deck and a U of cushions
    k = [i for i in range(len(ring)) if ring[i][0] > 2.35]; R = [(inn[i][0], sole + .36, min(inn[i][2] * .97, H.inside(inn[i][0], sole + .36)[1])) for i in k if H.inside(inn[i][0], sole + .36)[1] > .02]; M.grid([[(x, sole + .36, -z), (x, sole + .36, 0), (x, sole + .36, z)] for x, y, z in R], DECK, (222, 220, 212), flip=True); x, _, z = R[0]; w = min(z, H.inside(x, sole)[1]); M.add([(x, sole, -w), (x, sole, w), (x, sole + .36, z), (x, sole + .36, -z)], [[0, 1, 2, 3]], GEL, WHITE, 0, True)
    seat = CREAM if not patrol else (70, 74, 80)
    if q == 0 and not patrol:
        for g in (1, -1): M.grid([[(x - .02, sole + .47, g * max(.0, z - .62 if z > .66 else .04)), (x - .02, sole + .48, g * max(.02, z - .02))] for x, y, z in R[:-1]], VINYL, seat, flip=g > 0); M.grid([[(x - .02, sole + .36, g * max(.0, z - .62 if z > .66 else .04)), (x - .02, sole + .47, g * max(.0, z - .62 if z > .66 else .04))] for x, y, z in R[:-1]], VINYL, seat, flip=g < 0); xx, _, zz = R[0]; cushion(M, (xx - .01, sole + .42, g * (zz - .32)), (.1, .12, .62), 0, seat, .03)
    if not patrol: # low bow rail
        P = [H.sheer(t) for t in np.linspace(.62, .985, 9)]; rail(M, [(x, y + .01, z - .1) for x, y, z in P] + [(x, y + .01, -(z - .1)) for x, y, z in P[::-1]], .17, q, .014, 2)
    if patrol:
        for g in (1, -1): # the fender: a fat foam roll along the sheer
            P = [H.sheer(t) for t in np.linspace(.0, 1, 18 if q == 0 else 7)]; M.tube([(x, y - .08, g * z) for x, y, z in P], .15, RUBBER, (52, 55, 60), 8 if q == 0 else 5, caps=True)
        w = [(-1.25, .98), (.95, .98), (1.55, .62), (1.55, -.62), (.95, -.98), (-1.25, -.98)]; m = [(-1.2, .93), (.86, .93), (1.36, .58), (1.36, -.58), (.86, -.93), (-1.2, -.93)]; t = [(-1.12, .84), (.42, .84), (.74, .5), (.74, -.5), (.42, -.84), (-1.12, -.84)]; G = (214, 218, 222)
        house(w, m, sole, 1.62, M, GEL, G); house(m, t, 1.62, 2.42, M, GEL, G)
        for i in range(5):
            a, b, c, d = m[i], m[i + 1], t[i + 1], t[i]; L = hypot(b[0] - a[0], b[1] - a[1]); parts = 2 if i in (0, 4) else 1
            for j in range(parts):
                u0, u1 = (j + .05) / parts, (j + .95) / parts; f = lambda u, v: tuple(np.array([lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v), lerp(1.62, 2.42, v), lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), v)]) + np.array([(b[1] - a[1]) / L * -.012, .0, (b[0] - a[0]) / L * .012]) * (-1 if False else 1)); pane(M, f(u0, .06), f(u1, .06), f(u1, .92), f(u0, .92))
        M.slab([(-1.35, .98), (.5, .98), (.9, .6), (.9, -.6), (.5, -.98), (-1.35, -.98)], 2.42, 2.52, GEL, G, 0, r=.03); M.box((-.35, 2.60, 0), (.24, .13, 1.35), RUBBER, BLACK, r=.02)
        for k in range(6): M.box((-.35, 2.62, -.5 + k * .2), (.2, .12, .17), LAMP, (30, 80, 255) , 1, r=.02)
        M.ball((.25, 2.66, 0), .26, GEL, WHITE, squash=(1, .45, 1), n=10 if q == 0 else 6, m=4); whip(M, (-1.0, 2.52, .7), 1.7); whip(M, (-1.0, 2.52, -.7), 1.7); M.tube([(-1.1, 2.52, 0), (-1.1, 3.2, 0)], .02, n=4); lamp(M, (-1.1, 3.24, 0), .06, (255, 244, 220))
        stripe(H, M, .58, .74, .10, .80, 16 if q == 0 else 6, GEL, (24, 52, 104)); cushion(M, (-2.6, sole + .3, 0), (.6, .55, 1.6), q, seat); 
        if q == 0: rail(M, [(-1.3, sole, -.95), (-1.5, sole, -.95)], 1.7, 0); rail(M, [(-1.3, sole, .95), (-1.5, sole, .95)], 1.7, 0)
        for z in (-.38, .38): outboard(M, -4.92, z, q, (38, 40, 44), top=1.55, s=1.06)
        return M
    # console with a seat in front and a clear windscreen
    M.box((.42, sole + .62, 0), (1.05, 1.24, 1.02), GEL, WHITE, r=.07 if q == 0 else 0, taper=(.7, .9), shift=-.12); M.box((.0, sole + 1.2, 0), (.5, .12, .9), RUBBER, (34, 36, 40), r=.03 if q == 0 else 0, pitch=-.35); cushion(M, (1.12, sole + .3, 0), (.6, .5, .96), q, GEL and WHITE, .05); cushion(M, (1.14, sole + .58, 0), (.58, .1, .94), q, seat, .045); cushion(M, (.94, sole + .84, 0), (.12, .5, .86), q, seat, .05, pitch=.24)
    if q == 0:
        W = [(.62, sole + 1.24, -.46), (.62, sole + 1.24, .46), (.12, sole + 2.2, .52), (.12, sole + 2.2, -.52)]; pane(M, *W, CLEAR, (150, 190, 200))
        for g in (1, -1): pane(M, (.62, sole + 1.24, g * .46), (.02, sole + 1.24, g * .5), (-.1, sole + 2.0, g * .52), (.12, sole + 2.2, g * .52), CLEAR, (150, 190, 200))
        M.box((-.02, sole + 1.28, .2), (.03, .24, .36), SCREEN, (60, 150, 220), pitch=-.35); M.box((-.02, sole + 1.28, -.22), (.03, .24, .36), SCREEN, (60, 150, 220), pitch=-.35); wheel(M, (-.24, sole + 1.05, 0), .19, q)
    # leaning post with two seats
    M.box((-1.18, sole + .42, 0), (.62, .84, 1.1), GEL, WHITE, r=.05 if q == 0 else 0)
    for z in (-.29, .29): cushion(M, (-1.12, sole + .93, z), (.52, .14, .5), q, seat, .05); cushion(M, (-1.4, sole + 1.24, z), (.13, .56, .5), q, seat, .05, pitch=.12)
    cushion(M, (-4.28, sole + .27, 0), (.55, .5, 1.9), q, WHITE, .05); cushion(M, (-4.28, sole + .56, 0), (.53, .1, 1.86), q, seat, .045); cushion(M, (-4.52, sole + .82, 0), (.12, .42, 1.84), q, seat, .05)
    # hard top on four bent legs
    top = 2.62; plan = [(-1.75, .92), (-1.55, 1.06), (.75, 1.06), (1.02, .8), (1.1, .4), (1.1, -.4), (1.02, -.8), (.75, -1.06), (-1.55, -1.06), (-1.75, -.92)]; M.slab(plan, top, top + .1, GEL, WHITE, 2, r=.03 if q == 0 else 0, lift=lambda x, z: .06 * (1 - (z / 1.06) ** 2) - .012 * x)
    for g in (1, -1):
        for a, b, c in (((.72, sole, g * .62), (.42, sole + 1.3, g * .62), (.5, top + .03, g * .84)), ((-1.02, sole, g * .64), (-1.0, sole + 1.35, g * .64), (-1.25, top + .03, g * .84))): M.tube(curve([a, b, c], 6 if q == 0 else 2), .026, STEEL, CHROME, 6 if q == 0 else 3)
        if q == 0: M.tube([(.45, sole + 1.72, g * .66), (-1.06, sole + 1.72, g * .68)], .018, n=5); M.tube([(.5, top - .02, g * .84), (-1.25, top - .02, g * .84)], .018, n=5)
    if q == 0:
        for z in (-.7, -.35, 0, .35, .7): M.tube([(-1.8, top - .1, z), (-1.93, top + .24, z)], .028, STEEL, CHROME, 6)
        M.box((-.35, top - .13, 0), (.7, .16, .9), GEL, WHITE, r=.03); M.ball((-.3, top + .27, 0), .27, GEL, WHITE, squash=(1, .42, 1), n=12, m=5); M.box((-.3, top + .14, 0), (.2, .12, .2), GEL, WHITE); lamp(M, (.3, top - .07, .5), .06, (255, 240, 210)); lamp(M, (-1.4, top - .03, -.5), .06, (255, 240, 210))
        r = random.Random(4)
        for z in (-.7, .35, .7): M.tube([(-1.87, top + .06, z), (-2.35, top + 1.3, z), (-2.75, top + 2.1, z)], [.012, .008, .003], RUBBER, (30, 60, 90), 3)
    whip(M, (-.9, top + .1, .85), 2.4); whip(M, (-.9, top + .1, -.85), 2.4); M.tube([(-.9, top + .1, 0), (-.9, top + .6, 0)], .014, n=4); lamp(M, (-.9, top + .63, 0), .05, (255, 244, 220))
    for z in (-.62, 0, .62): outboard(M, -4.9, z, q, top=1.62)
    M.box((-4.99, .55, 0), (.24, .5, 2.05), GEL, WHITE, r=.04 if q == 0 else 0)
    return M

def tender(q):
    """A rubber boat with a hard floor: two fat tubes that meet at the bow."""
    M = Mesh(); H = Hull(5.3, 1.7, .3, .32, .62, .7, chine=.9, mid=.45); H.build(M, [14, 6, 3][q], 2, 1, tint=0, col=(236, 236, 232), mat=HULL)
    n = [20, 8, 4][q]; P = []
    for i in range(n + 1): t = i / n; P.append((lerp(-2.8, 2.55, t), .47 + .3 * t ** 3, .86 * max(0, 1 - max(0, (t - .5) / .5) ** 2.6) ** .62))
    if q < 2: M.ball((2.5, .77, 0), .235, VINYL, (120, 124, 130), 2, n=10 if q == 0 else 6, m=6 if q == 0 else 4)     # where the two tubes meet
    k = [10, 6, 4][q]
    for g in (1, -1): M.tube([(x, y, g * z) for x, y, z in P], [.13] + [.235] * (n - 1) + [.2], VINYL, (120, 124, 130), k, tint=2, caps=True)
    M.grid([[(x, .34, -z), (x, .34, z)] for x, y, z in P[1:]], DECK, (205, 204, 198)); M.box((-2.55, .5, 0), (.14, .5, 1.3), GEL, WHITE)
    if q < 2:
        M.box((.1, .78, 0), (.5, .86, .6), GEL, WHITE, r=.05 if q == 0 else 0, taper=(.75, .9)); cushion(M, (-.85, .62, 0), (.6, .5, .9), q, WHITE); cushion(M, (-.85, .92, 0), (.58, .11, .88), q, CREAM); cushion(M, (-1.12, 1.15, 0), (.1, .4, .86), q, CREAM); cushion(M, (1.55, .62, 0), (.7, .16, .8), q, CREAM)
        if q == 0: pane(M, (.28, 1.2, -.27), (.28, 1.2, .27), (.08, 1.55, .25), (.08, 1.55, -.25), CLEAR, (150, 190, 200)); wheel(M, (-.2, 1.12, 0), .17, 0); M.tube([(.3, .4, -.32), (.3, 1.35, -.32), (.3, 1.35, .32), (.3, .4, .32)], .016); M.tube([(-2.35, .5, -.6), (-2.5, 1.7, -.55), (-2.5, 1.7, .55), (-2.35, .5, .6)], .02); lamp(M, (-2.5, 1.76, 0), .05, (255, 244, 220))
        for g in (1, -1): # a dark strake along each tube, and a grab line
            M.grid([[(x, y + .05, g * (z + .238)), (x, y - .05, g * (z + .238))] for x, y, z in P[1:-2]], RUBBER, (46, 48, 52), flip=g < 0)
    outboard(M, -2.62, 0, q, (36, 38, 42), top=1.28, s=.85); return M

def pontoon(q):
    """A flat deck on two tubes, with sofas and an awning: the slow party boat."""
    M = Mesh(); dk = .62
    for g in (1, -1): M.tube([(-3.7, .12, g * .92), (2.9, .12, g * .92), (3.45, .2, g * .92), (3.85, .36, g * .92)], [.31, .31, .24, .06], STEEL, (176, 180, 184), [12, 6, 4][q], caps=True)
    M.slab([(-3.75, 1.28), (3.55, 1.28), (3.75, 1.05), (3.75, -1.05), (3.55, -1.28), (-3.75, -1.28)], dk - .12, dk, GEL, (190, 193, 196), 0, top=(DECK if q else TEAK, (176, 160, 138), 0))
    if q == 2: M.box((0, dk + .35, 0), (6.4, .7, 2.5), HULL, WHITE, 1); M.box((-.6, 2.7, 0), (3.2, .08, 2.4), CLOTH, WHITE, 2); outboard(M, -3.7, 0, 2, top=1.3); return M
    F = [(-3.4, 1.22), (-1.2, 1.22), (-.45, 1.22), (3.3, 1.22), (3.42, 1.1), (3.42, .45)]; G = [(3.42, -.45), (3.42, -1.1), (3.3, -1.22), (-3.4, -1.22)]; B = [(-3.4, -1.22), (-3.4, -.4)]; D = [(-3.4, .4), (-3.4, 1.22)]
    for line in ([F[0], F[1]], F[2:], G, B, D):
        for a, b in zip(line, line[1:]):
            c = ((a[0] + b[0]) / 2, dk + .4, (a[1] + b[1]) / 2); L = hypot(b[0] - a[0], b[1] - a[1]); y = atan2(b[1] - a[1], b[0] - a[0]); M.box(c, (L, .56, .03), GEL, (232, 233, 234), 1, yaw=y); M.tube([(a[0], dk + .74, a[1]), (b[0], dk + .74, b[1])], .02, n=5 if q == 0 else 3); M.tube([(a[0], dk + .08, a[1]), (b[0], dk + .08, b[1])], .02, n=5 if q == 0 else 3)
            if q == 0:
                M.box((c[0], dk + .5, c[2]), (L, .1, .036), GEL, (40, 60, 90), 2, yaw=y)
                for k in range(int(L / 1.1) + 1): u = k / max(1, int(L / 1.1)); M.tube([(lerp(a[0], b[0], u), dk, lerp(a[1], b[1], u)), (lerp(a[0], b[0], u), dk + .74, lerp(a[1], b[1], u))], .02, n=5)
    def sofa(x0, x1, z, g): cushion(M, ((x0 + x1) / 2, dk + .2, z), (x1 - x0, .4, .62), q, (214, 210, 200), .04); cushion(M, ((x0 + x1) / 2, dk + .45, z), (x1 - x0, .12, .62), q, CREAM, .05); cushion(M, ((x0 + x1) / 2, dk + .68, z + g * .26), (x1 - x0, .42, .13), q, CREAM, .05)
    sofa(1.3, 3.2, .86, 1); sofa(.6, 3.2, -.86, -1); sofa(-3.2, -1.7, -.86, -1); cushion(M, (-3.0, dk + .45, .86), (.7, .12, .6), q, CREAM); cushion(M, (-3.0, dk + .2, .86), (.7, .4, .6), q, WHITE); M.box((-.15, dk + .5, .78), (.55, 1.0, .8), GEL, WHITE, 0, r=.06 if q == 0 else 0, taper=(.8, .95)); cushion(M, (-1.0, dk + .58, .72), (.5, .14, .5), q, CREAM); cushion(M, (-1.26, dk + .9, .72), (.12, .55, .5), q, CREAM); M.tube([(-1.0, dk, .72), (-1.0, dk + .5, .72)], .05); wheel(M, (-.5, dk + .95, .76), .17, q)
    A = [[(x, dk + 2.12 + .1 * (1 - (z / 1.2) ** 2) - .03 * ((x + .5) / 1.6) ** 2, z) for z in np.linspace(-1.2, 1.2, 7 if q == 0 else 3)] for x in np.linspace(-2.2, 1.1, 6 if q == 0 else 3)]; M.grid(A, CLOTH, (240, 240, 240), 2, double=True)
    for g in (1, -1):
        for x in (-2.2, -.55, 1.1): M.tube([(-.55 + (x + .55) * .15, dk + .74, g * 1.22), (x * .985, dk + 2.07, g * 1.17)], .017, n=4)
    outboard(M, -3.72, 0, q, (36, 38, 42), top=1.38, s=.95); lamp(M, (-2.2, dk + 2.3, 0), .05, (255, 244, 220)); return M

def cruiser(q):
    """A sleek express cruiser of 16 m: long foredeck, one sweep of dark glass, a roof over an open cockpit, a teak platform behind."""
    M = Mesh(); H = Hull(15.2, 4.6, .8, 1.5, 2.35, 2.3, chine=.86, chy=(-.02, .46), full=2.7, fine=1.8, mid=.36, flare=.75, sag=.06); H.build(M, [30, 12, 5][q], [6, 3, 2][q], [2, 1, 1][q], tint=1, rub=(.05, .08, STEEL, CHROME) if q == 0 else None)
    ox = .4; sole = 1.02
    if q == 2:
        H.deck(M, .0, 1, GEL, WHITE, n=5, m=1, crown=.12); M.box((-.9, 2.5, 0), (6.6, 1.5, 3.3), GLASS, (16, 21, 27), taper=(.62, .8), shift=-.4); M.box((-2.0, 3.3, 0), (5.0, .14, 3.0), GEL, WHITE, 0); M.box((-8, .42, 0), (1.3, .12, 4.0), TEAK, TAN); stripe(H, M, .5, .7, .3, .8, 3, GLASS, (16, 21, 27)); return M
    stripe(H, M, .50, .72, .26, .80, 18 if q == 0 else 5, GLASS, (14, 19, 25), out=.012 if q == 0 else .03)
    if q == 0: stripe(H, M, .465, .745, .25, .81, 18, STEEL, (190, 194, 198), out=.006)
    # foredeck, side decks, cockpit
    tA, tB = .035, .43; H.deck(M, tB, 1, GEL, WHITE, n=12 if q == 0 else 4, m=3 if q == 0 else 1, crown=.17); inn = H.top(M, tA, tB, .42, GEL, WHITE, n=10 if q == 0 else 3, down=sole); M.grid([[(x, sole, -z * .97), (x, sole, z * .97)] for x, y, z in inn], TEAK, TAN, flip=True); x = inn[-1][0]; z = inn[-1][2]; M.add([(x, sole, -z), (x, sole, z), (x, 2.0, z), (x, 2.0, -z)], [[0, 1, 2, 3]], GEL, WHITE, 0, True)
    M.box((-7.5, (sole + 1.5) / 2, -.55), (.3, .75, 3.1), GEL, WHITE, r=.05 if q == 0 else 0)
    M.slab([(-8.75, 1.75), (-7.55, 2.0), (-7.55, -2.0), (-8.75, -1.75)], .34, .46, GEL, WHITE, 0, r=.03 if q == 0 else 0, top=(TEAK, TAN, 0)); M.box((-7.85, .72, 1.5), (.5, .5, .6), GEL, WHITE, top and 0 if False else 0)
    # coachroof melting into the windscreen, then the roof
    def ring(x0, x1, w, y, nose): return [(a, y, b) for a, b in oblong(x0, x1, w, w * .98, nose, 6 if q == 0 else 3, 2.2)]
    a = [(p[0], p[2]) for p in ring(-3.4, 3.6, 1.72, 0, 2.6)]; b = [(p[0], p[2]) for p in ring(-3.4, 3.0, 1.62, 0, 2.5)]; c = [(p[0], p[2]) for p in ring(-3.5, .95, 1.42, 0, 1.6)]
    dk = lambda x, z: H.sheer_y((x + 7.6) / 15.2) + .02; house(a, b, dk, 2.42, M, GEL, WHITE); house(b, c, 2.42, 3.28, M, GLASS, (15, 20, 26))
    if q == 0: # posts of the screen, and wipers
        for i in (1, 3, 5, 7, 9, 11, 13):
            if i < len(b): M.tube([(b[i][0], 2.42, b[i][1]), (c[i][0], 3.28, c[i][1])], .035, GEL, WHITE, 5)
        for z in (-.5, .5): M.tube([(2.6, 2.5, z), (1.75, 2.93, z + .3)], .012, RUBBER, BLACK, 4)
    roof = oblong(-4.7, 1.25, 1.62, 1.55, 1.5, 6 if q == 0 else 3, 2.3); M.slab(roof, 3.26, 3.40, GEL, WHITE, 0, r=.05 if q == 0 else 0, lift=lambda x, z: .1 * (1 - (z / 1.6) ** 2) - .012 * (x + 1) ** 2)
    M.box((-1.4, 3.47, 0), (2.4, .05, 1.7), GLASS, (22, 28, 34), r=.02 if q == 0 else 0)
    for g in (1, -1): # the arch
        M.add([(-4.6, 1.65, g * 1.92), (-3.4, 1.65, g * 1.92), (-3.2, 3.3, g * 1.56), (-4.5, 3.3, g * 1.56)], [[0, 1, 2, 3]], GEL, WHITE, 0, True); M.add([(-4.6, 1.65, g * 1.82), (-3.4, 1.65, g * 1.82), (-3.2, 3.3, g * 1.46), (-4.5, 3.3, g * 1.46), (-4.6, 1.65, g * 1.92), (-4.5, 3.3, g * 1.56)], [[0, 3, 2, 1], [0, 4, 5, 3]], GEL, WHITE, 0, True)
    M.box((-3.6, 3.62, 0), (.5, .34, .5), GEL, WHITE, r=.08 if q == 0 else 0, taper=(.6, .7)); M.ball((-3.65, 3.95, 0), .33, GEL, WHITE, squash=(1, .42, 1), n=12 if q == 0 else 6, m=4); whip(M, (-3.9, 3.45, .9), 2.6); whip(M, (-3.9, 3.45, -.9), 2.6); M.tube([(-3.95, 3.5, 0), (-3.95, 4.5, 0)], .018, n=4); lamp(M, (-3.95, 4.55, 0), .06, (255, 244, 220))
    # cockpit: sofa in an L, table, helm
    cushion(M, (-6.85, sole + .22, 0), (.75, .44, 3.0), q, WHITE); cushion(M, (-6.85, sole + .5, 0), (.74, .14, 2.96), q, CREAM); cushion(M, (-7.2, sole + .84, 0), (.16, .56, 2.96), q, CREAM); cushion(M, (-5.5, sole + .22, -1.35), (2.0, .44, .7), q, WHITE); cushion(M, (-5.5, sole + .5, -1.35), (1.98, .14, .7), q, CREAM); cushion(M, (-5.5, sole + .84, -1.62), (1.98, .5, .14), q, CREAM); M.box((-5.6, sole + .66, -.2), (.9, .05, .7), TEAK, TAN, r=.02 if q == 0 else 0); M.tube([(-5.6, sole, -.2), (-5.6, sole + .64, -.2)], .04)
    M.box((-4.4, sole + .5, 1.3), (.9, 1.0, .75), GEL, WHITE, r=.05 if q == 0 else 0); lamp(M, (-4.2, 3.22, .7), .07, (255, 226, 180)); lamp(M, (-4.2, 3.22, -.7), .07, (255, 226, 180))
    # sunbed forward, hatch, rails, anchor
    cushion(M, (3.9, 2.32, 0), (2.0, .16, 1.9), q, CREAM, .06, pitch=.035); 
    if q == 0:
        for z in (-.5, .5): cushion(M, (3.05, 2.46, z), (.45, .16, .8), 0, WHITE, .06, pitch=.4)
        M.box((5.2, 2.42, 0), (.5, .05, .5), GLASS, (20, 26, 32), r=.02); M.box((6.9, 2.5, 0), (.8, .08, .16), STEEL, CHROME)
        for g in (1, -1):
            for t in (.08, .5, .9): xx, y, z = H.sheer(t); M.tube([(xx - .15, y + .07, g * (z - .16)), (xx + .15, y + .07, g * (z - .16))], .02, n=5, caps=True); M.box((xx, y + .035, g * (z - .16)), (.1, .07, .04), STEEL, CHROME)
    P = [H.sheer(t) for t in np.linspace(.40, .985, 13 if q == 0 else 5)]; rail(M, [(x, y + .01, z - .1) for x, y, z in P] + [(x, y + .01, -(z - .1)) for x, y, z in P[::-1]], .56, q, .017, 2, mid=True); return M

def fisher(q):
    """A sport-fishing yacht of 19 m: high flared bow, low cockpit, dark glass, a flying bridge, a tower of pipe and two long outriggers."""
    M = Mesh(); H = Hull(18.6, 5.7, 1.05, 1.35, 3.1, 2.8, chine=.84, chy=(-.02, .5), full=2.7, fine=1.7, mid=.34, flare=1.25, sag=.12); H.build(M, [30, 12, 5][q], [7, 3, 2][q], [2, 1, 1][q], tint=1, rub=(.06, .1, STEEL, CHROME) if q == 0 else None); sole = .82
    cab = oblong(-3.6, 5.2, 2.15, 2.05, 3.4, 7 if q == 0 else 3, 2.0); cab1 = oblong(-3.6, 3.6, 1.98, 1.88, 2.8, 7 if q == 0 else 3, 2.0); fly = oblong(-4.6, 2.2, 2.1, 1.95, 1.7, 6 if q == 0 else 3, 2.4)
    dk = lambda x, z: sole if x < -3.3 else H.sheer_y((x + 9.3) / 18.6) - .02          # the back wall stands on the cockpit floor, a step below the side decks
    if q == 2:
        H.deck(M, .3, 1, GEL, WHITE, n=4, m=1, crown=.1); H.deck(M, 0, .3, TEAK, TAN, n=1, m=1, crown=0, y=sole); house(cab, cab1, 1.7, 3.62, M, GEL, WHITE); band(M, [(lerp(a[0], b[0], .5), lerp(a[1], b[1], .5)) for a, b in zip(cab, cab1)], 2.75, 3.4, .06, skip=lambda i, a, b: a[0] < -3 and b[0] < -3); M.slab(fly, 3.6, 4.3, GEL, WHITE); M.box((-1.2, 6.1, 0), (3.6, .1, 3.0), GEL, WHITE)
        for g in (1, -1): M.tube([(-2.6, 4.2, g * 1.3), (-2.2, 6.1, g * 1.2)], .05, n=3); M.tube([(-.2, 3.8, g * 1.9), (-5.5, 8.2, g * 3.6)], .04, n=3)
        return M
    H.deck(M, .33, 1, GEL, WHITE, n=12 if q == 0 else 4, m=3 if q == 0 else 1, crown=.16); inn = H.top(M, .02, .33, .3, TEAK, TAN, n=8 if q == 0 else 3, down=sole); M.grid([[(x, sole, -z * .97), (x, sole, z * .97)] for x, y, z in inn], TEAK, TAN, flip=True); M.box((-9.08, 1.05, 0), (.28, .62, 5.0), GEL, WHITE, 1, r=.05 if q == 0 else 0); M.box((-9.08, 1.38, 0), (.32, .04, 5.05), TEAK, TAN)
    house(cab, cab1, dk, 3.62, M, GEL, WHITE)
    # glass: one long mask round the cabin
    f = lambda t: [(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for a, b in zip(cab, cab1)]; g0, g1 = f(.44), f(.94); y0, y1 = 2.55, 3.5; n = len(g0)
    for i in range(n - 1):
        if g0[i][0] < -3.5 and g0[i + 1][0] < -3.5: continue
        k = 4 if q == 0 and abs(g0[i][0] - g0[i + 1][0]) > 2 else 1; o = lambda p: (p[0] * 1.004 + .01, p[1] * 1.008)
        for j in range(k): u0, u1 = (j + (.02 if k > 1 else 0)) / k, (j + (.98 if k > 1 else 1)) / k; A, B, C, D = o(g0[i]), o(g0[i + 1]), o(g1[i + 1]), o(g1[i]); mixp = lambda P, Q, u: (lerp(P[0], Q[0], u), lerp(P[1], Q[1], u)); a, b, c, d = mixp(A, B, u0), mixp(A, B, u1), mixp(D, C, u1), mixp(D, C, u0); pane(M, (a[0], y0 + .1, a[1]), (b[0], y0 + .1, b[1]), (c[0], y1, c[1]), (d[0], y1, d[1]))
    x = -3.62; M.box((x, 2.0, .5), (.06, 1.9, 1.1), GLASS, (18, 24, 30)); M.box((x, 2.45, -1.0), (.06, .9, 1.3), GLASS, (18, 24, 30)); M.box((-4.3, 1.25, -1.1), (1.2, .85, 1.6), GEL, WHITE, r=.05 if q == 0 else 0); cushion(M, (-4.3, 1.72, -1.1), (1.1, .12, 1.5), q); M.box((-4.3, 1.2, 1.35), (1.1, .75, 1.0), GEL, WHITE, r=.05 if q == 0 else 0)
    # flying bridge
    M.slab(fly, 3.6, 3.74, GEL, WHITE, 0, r=.04 if q == 0 else 0, top=(DECK, (214, 213, 206), 0)); w1 = [(x * .985, z * .985) for x, z in fly]; w2 = [(x - .12, z * .95) for x, z in fly]; M.add([(x, 3.74, z) for x, z in w1] + [(x, 4.45, z) for x, z in w2], [[i, len(w1) + i, len(w1) + i + 1, i + 1] for i in range(1, len(w1) - 2)], GEL, WHITE, 0, True)
    if q == 0: # low clear screen on top of it
        c0 = w2[2:-2]; M.add([(x, 4.45, z) for x, z in c0] + [(x - .28, 4.8, z * .95) for x, z in c0], [[i, len(c0) + i, len(c0) + i + 1, i + 1] for i in range(len(c0) - 1)], CLEAR, (120, 150, 165), 0, True)
    M.box((-.7, 4.2, 0), (.8, .95, 1.5), GEL, WHITE, r=.06 if q == 0 else 0, taper=(.8, .95)); wheel(M, (-1.2, 4.66, 0), .2, q, .9)
    for z in (-.55, .55): cushion(M, (-1.95, 4.4, z), (.55, .16, .55), q); cushion(M, (-2.25, 4.75, z), (.14, .65, .55), q, pitch=.1); M.tube([(-1.95, 3.74, z), (-1.95, 4.3, z)], .06)
    cushion(M, (.7, 4.05, 0), (.8, .6, 1.9), q, WHITE); cushion(M, (.7, 4.4, 0), (.78, .12, 1.86), q)
    # hard top, tower, outriggers, chair
    M.slab(oblong(-3.7, .9, 1.62, 1.5, 1.0, 5 if q == 0 else 2, 2.6), 6.02, 6.12, GEL, WHITE, 2, r=.03 if q == 0 else 0, lift=lambda x, z: .06 * (1 - (z / 1.6) ** 2)); nn = 6 if q == 0 else 3; al = (214, 218, 222)
    for g in (1, -1):
        for a, b in (((.3, 4.3, g * 1.72), (.1, 6.04, g * 1.35)), ((-1.7, 4.4, g * 1.88), (-1.6, 6.04, g * 1.4)), ((-3.9, 3.8, g * 1.85), (-3.3, 6.04, g * 1.4))): M.tube([a, b], .038, STEEL, al, nn)
        for a, b in (((-.4, 6.1, g * 1.2), (-1.35, 8.05, g * .62)), ((-3.0, 6.1, g * 1.2), (-2.35, 8.05, g * .62))): M.tube([a, b], .032, STEEL, al, nn)
        if q == 0: M.tube([(-.88, 7.08, g * .9), (-2.68, 7.08, g * .9)], .02, STEEL, al, 4); M.tube([(-.4, 6.1, g * 1.2), (-2.68, 7.08, g * .9)], .016, STEEL, al, 4)
        O = [(-.1, 4.0, g * 2.12), (-2.6, 5.9, g * 2.75), (-6.4, 8.35, g * 3.55)]; M.tube(curve(O, 4 if q == 0 else 1), [.045, .04, .034, .026, .014] if q == 0 else [.05, .02], STEEL, al, 5 if q == 0 else 3)
        if q == 0: M.tube([(-.1, 4.0, g * 2.12), (-.5, 5.2, g * 2.0), (-2.6, 5.9, g * 2.75)], .012, STEEL, al, 3)
    M.slab(oblong(-2.45, -1.25, .66, .62, .3, 3), 8.02, 8.07, GEL, WHITE, 0); rail(M, [(-2.4, 7.4, -.6), (-1.4, 7.4, -.6), (-1.3, 7.4, 0), (-1.4, 7.4, .6), (-2.4, 7.4, .6)], .02, 1); M.slab(oblong(-2.6, -1.1, .85, .8, .3, 3), 7.0, 7.04, GEL, WHITE); M.box((-1.4, 7.3, 0), (.3, .5, .5), GEL, WHITE, r=.04 if q == 0 else 0)
    M.ball((-2.9, 6.42, 0), .4, GEL, WHITE, squash=(1, .42, 1), n=12 if q == 0 else 6, m=4); M.box((-2.9, 6.2, 0), (.24, .2, .24), GEL, WHITE); whip(M, (-3.4, 6.1, 1.1), 3); whip(M, (-3.4, 6.1, -1.1), 3); lamp(M, (-1.8, 8.16, 0), .07, (255, 244, 220))
    M.tube([(-6.7, sole, 0), (-6.7, sole + .45, 0)], .08); cushion(M, (-6.7, sole + .52, 0), (.6, .12, .62), q, (120, 74, 40)); cushion(M, (-6.42, sole + .95, 0), (.1, .75, .6), q, (120, 74, 40), pitch=-.12); M.box((-7.15, sole + .22, 0), (.35, .05, .5), TEAK, TAN); lamp(M, (-3.8, 3.5, 1.2), .07, (255, 236, 200)); lamp(M, (-3.8, 3.5, -1.2), .07, (255, 236, 200))
    P = [H.sheer(t) for t in np.linspace(.46, .985, 12 if q == 0 else 4)]; rail(M, [(x, y + .01, z - .12) for x, y, z in P] + [(x, y + .01, -(z - .12)) for x, y, z in P[::-1]], .55, q, .019, 2)
    if q == 0:
        M.box((5.9, 3.05, 0), (.6, .06, .6), GLASS, (20, 26, 32), r=.02)
        for g in (1, -1):
            for t in (.05, .4, .9): xx, y, z = H.sheer(t); M.tube([(xx - .17, y + .08, g * (z - .16)), (xx + .17, y + .08, g * (z - .16))], .022, n=5, caps=True); M.box((xx, y + .04, g * (z - .16)), (.12, .08, .05), STEEL, CHROME)
            for t in (.08, .15, .22, .29): xx, y, z = H.sheer(t); M.tube([(xx, y + .02, g * (z - .15)), (xx - .03, y + .035, g * (z - .15))], .04, STEEL, CHROME, 7, caps=True)
    return M

def yacht(q):
    """A motor yacht of 47 m on three decks."""
    M = Mesh(); L = 46.; H = Hull(L, 9., 2.1, 2.7, 5.2, 4.2, chine=.95, chy=(.1, .4), full=3.0, fine=2.1, mid=.40, flare=1.05, sag=.1, round_=False, stern=.9); H.build(M, [34, 14, 6][q], [8, 4, 2][q], [2, 1, 1][q], tint=1, rub=(.07, .12, GEL, (200, 202, 204)) if q == 0 else None); D = (15, 20, 26)
    Y = [2.9, 5.55, 8.1, 10.4]; # main, upper, sun deck, mast deck
    # long dark lights in the hull
    for a, b in ((.30, .46), (.49, .62), (.65, .74)) if q < 2 else ((.3, .74),): stripe(H, M, .44, .62, a, b, 8 if q == 0 else 4, GLASS, D, out=.02 if q == 0 else .05)
    if q == 0:
        for k in range(7): x, y, z = H.half(.78 + k * .022, 10, 2)[8]; M.box((x, y + .15, z + .0), (.28, .28, .1), GLASS, D, r=.04); M.box((x, y + .15, -z - .0), (.28, .28, .1), GLASS, D, r=.04)
    H.deck(M, .47, 1, TEAK if q < 2 else GEL, TAN if q < 2 else WHITE, n=12 if q == 0 else 4, m=2 if q == 0 else 1, crown=.05, y=None, ins=.12)
    # bulwark forward
    P = [H.sheer(t) for t in np.linspace(.46, 1, 16 if q == 0 else 5)]
    for g in (1, -1): M.grid([[(x, y - .02, g * z), (x + .08, y + .75 * sstep(-2, 3, x + 1), g * (z + .03 * sstep(-2, 3, x)))] for x, y, z in P], GEL, WHITE, 1, double=True)
    H.deck(M, 0, .47, TEAK, TAN, n=6 if q == 0 else 2, m=1, crown=0, y=Y[0] - .1); H.top(M, 0, .47, .25, GEL, WHITE, n=8 if q == 0 else 2)
    # swim platform with stairs
    M.slab([(-25.2, 3.3), (-22.9, 3.9), (-22.9, -3.9), (-25.2, -3.3)], .45, .75, GEL, WHITE, 0, r=.06 if q == 0 else 0, top=(TEAK, TAN, 0))
    if q == 0:
        for g in (1, -1):
            for k in range(8): M.box((-23.6 + k * .32, .85 + k * .27, g * 3.35), (.34, .27, 1.0), GEL, WHITE, 0); M.box((-23.6 + k * .32, .995 + k * .27, g * 3.35), (.33, .02, .96), TEAK, TAN)
    decks = [(-15.5, 9.2, 3.55, 3.3, 5.6, Y[0] - .1, Y[1] - .22), (-10.5, 7.2, 3.2, 3.0, 4.6, Y[1], Y[2] - .2)]
    over = [(-20.6, 10.4, 4.42, 4.15, 6.4, Y[1] - .24, Y[1]), (-15.4, 8.0, 3.95, 3.6, 5.0, Y[2] - .22, Y[2])]
    for (x0, x1, w0, w1, nose, y0, y1), (a0, a1, b0, b1, no, z0, z1) in zip(decks, over):
        k = [8, 5, 2][q]; plan = oblong(x0, x1, w0, w1, nose, k, 2.1); up = oblong(x0, x1 - (y1 - y0) * .55, w0 * .985, w1 * .97, nose, k, 2.1); house(plan, up, y0, y1, M, GEL, WHITE)
        f = lambda t: [(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for a, b in zip(plan, up)]; h0, h1 = .3, .88; A, B = f(h0), f(h1); ya, yb = lerp(y0, y1, h0), lerp(y0, y1, h1); nn = len(A)
        for i in range(nn):
            j = (i + 1) % nn; P0, P1, Q1, Q0 = A[i], A[j], B[j], B[i]; ln = hypot(P1[0] - P0[0], P1[1] - P0[1]); kk = max(1, round(ln / 2.4)) if q == 0 else 1; o = lambda p: (p[0] * 1.003 + (.015 if p[0] > 0 else -.02), p[1] * 1.009)
            for s in range(kk): u0, u1 = (s + (.015 if kk > 1 else 0)) / kk, (s + (.985 if kk > 1 else 1)) / kk; m = lambda P, Q, u: o((lerp(P[0], Q[0], u), lerp(P[1], Q[1], u))); a, b, c, d = m(P0, P1, u0), m(P0, P1, u1), m(Q0, Q1, u1), m(Q0, Q1, u0); pane(M, (a[0], ya, a[1]), (b[0], ya, b[1]), (c[0], yb, c[1]), (d[0], yb, d[1]), col=D)
        pl = oblong(a0, a1, b0, b1, no, k, 2.2); M.slab(pl, z0, z1, GEL, WHITE, 0, r=.07 if q == 0 else 0, top=(TEAK, TAN, 0) if q < 2 else None)
        # bulwark and rail round the open part behind
        if q < 2:
            pts = [(x, z1, z) for x, z in [(x1 - no * .2 if False else x0 + 4, b0 * .97), (a0 + .4, b0 * .97), (a0 + .1, b0 * .8), (a0 + .1, -b0 * .8), (a0 + .4, -b0 * .97), (x0 + 4, -b0 * .97)]]; pts = [q_ for a, b in zip(pts, pts[1:]) for q_ in [tuple(np.array(a) + (np.array(b) - np.array(a)) * i / max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.5))) for i in range(max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.5)))]] + [pts[-1]]; rail(M, pts, 1.0, q, .028, 2)
            M.add([(x, y + .08, z) for x, y, z in pts] + [(x, y + .9, z) for x, y, z in pts], [[i, len(pts) + i, len(pts) + i + 1, i + 1] for i in range(len(pts) - 1)], RAILGLASS, (120, 150, 155), 0, True)
        if q == 0: # soft lamps under the overhang, sofas on the after deck
            for x in np.arange(a0 + 1, x0, 1.4):
                for z in (-1.8, 1.8): M.box((x, z0 - .02, z), (.12, .03, .12), LAMP, (255, 214, 150))
            for x in np.arange(x0 + 1.5, a1 - no, 2.4):
                for g in (1, -1): M.box((x, z0 - .02, g * (b0 - .35)), (.12, .03, .12), LAMP, (255, 214, 150))
        if q < 2:
            fl = y0 if y0 > 4 else Y[0] - .1; cushion(M, (a0 + 1.6, fl + .45, 0), (.9, .2, 4.2), q); cushion(M, (a0 + 1.15, fl + .8, 0), (.2, .7, 4.2), q); cushion(M, (a0 + 1.6, fl + .2, 0), (.88, .35, 4.1), q, WHITE); M.box((a0 + 3.3, fl + .62, 0), (1.5, .08, 2.4), TEAK, TAN, r=.02 if q == 0 else 0); M.box((a0 + 3.3, fl + .3, 0), (.5, .6, .9), GEL, WHITE)
            for z in (-1.7, -.6, .6, 1.7): cushion(M, (a0 + 4.6, fl + .45, z), (.6, .5, .7), q); cushion(M, (a0 + 4.86, fl + .8, z), (.12, .5, .7), q)
    # posts under the overhangs aft
    for x in (-19.6, -16.2):
        for g in (1, -1): M.tube([(x, Y[0] - .1, g * 4.0), (x, Y[1] - .2, g * 4.0)], .07, STEEL, CHROME, 8 if q == 0 else 3) if q < 2 else None
    # sun deck: bar, pool, beds, hard top, mast
    M.slab(oblong(-9.2, 3.6, 2.7, 2.5, 2.2, 6 if q < 2 else 2, 2.3), Y[3] - .08, Y[3] + .12, GEL, WHITE, 0, r=.06 if q == 0 else 0)
    for g in (1, -1): M.box((-2.5, (Y[2] + Y[3]) / 2, g * 2.35), (2.2, Y[3] - Y[2], .28), GEL, WHITE, 0, taper=(.62, 1), shift=-.5)
    w = oblong(1.5, 5.6, 2.9, 2.7, 2.4, 6 if q == 0 else 2, 2.2); M.add([(x, Y[2], z) for x, z in w] + [(x - .7, Y[2] + 1.15, z * .96) for x, z in w], [[i, len(w) + i, len(w) + i + 1, i + 1] for i in range(1, len(w) - 2)], GLASS, D, 0, True); M.box((.2, Y[2] + .55, 0), (1.0, 1.1, 2.6), GEL, WHITE, r=.06 if q == 0 else 0)
    if q < 2:
        M.box((-11.4, Y[2] + .32, 0), (2.6, .64, 2.8), GEL, WHITE, r=.08 if q == 0 else 0); M.box((-11.4, Y[2] + .62, 0), (2.0, .06, 2.2), POOL, (80, 200, 215)); 
        for z in (-2.4, 2.4): cushion(M, (-13.4, Y[2] + .3, z), (1.9, .22, .75), q); cushion(M, (-7.4, Y[2] + .35, z * .5), (1.8, .4, .8), q)
    M.box((-4.0, Y[3] + .75, 0), (2.0, 1.4, .9), GEL, WHITE, 0, taper=(.45, .6), shift=-.5); M.box((-4.5, Y[3] + 1.4, 0), (.3, .12, 3.6), GEL, WHITE, r=.03 if q == 0 else 0)
    for z in (-1.35, 1.35): M.ball((-4.5, Y[3] + 1.85, z), .5, GEL, WHITE, n=12 if q == 0 else 6, m=6 if q == 0 else 3)
    M.box((-4.5, Y[3] + 2.0, 0), (.16, .16, 1.7), GEL, WHITE, r=.03 if q == 0 else 0); M.tube([(-4.5, Y[3] + 1.4, 0), (-4.6, Y[3] + 2.9, 0)], .06, n=5)
    if q < 2: lamp(M, (-4.6, Y[3] + 2.95, 0), .12, (255, 244, 220)); whip(M, (-5.0, Y[3] + 1.4, 1.6), 3.2, r=.02); whip(M, (-5.0, Y[3] + 1.4, -1.6), 3.2, r=.02)
    # foredeck: tender under a cover, windlass
    if q < 2:
        for g in (1, -1): cushion(M, (11.6, 5.05 - .1, g * 1.1), (2.4, .3, 1.6), q)
        M.ball((15.6, 4.75, 0), 1.0, CLOTH, (226, 224, 216), squash=(2.4, .75, 1.0), n=12 if q == 0 else 6, m=4, half=True); M.box((20.2, 5.15, 0), (.6, .4, .9), STEEL, CHROME, r=.05 if q == 0 else 0)
    return M

def tour(q):
    """A flat two-deck sightseeing boat, glass below, benches in the sun above."""
    M = Mesh(); H = Hull(24.4, 7.4, .95, 1.55, 2.25, 1.5, chine=.93, chy=(.05, .3), full=4.2, fine=3.0, mid=.6, flare=.35, stern=.97); H.build(M, [22, 9, 4][q], [4, 2, 1][q], [2, 1, 1][q], tint=1, rub=(.09, .16, RUBBER, (40, 42, 46)) if q == 0 else None); D = (20, 27, 33)
    E = [(x, max(1.45, H.inside(x, 1.45)[0]), min(z, H.inside(x, 1.45)[1])) for x, y, z in [H.sheer(t) for t in np.linspace(0, 1, [15, 8, 5][q])]]     # the main deck, as wide as the hull is at that height
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in E], DECK, (190, 192, 190), flip=True)
    P = [H.sheer(t) for t in np.linspace(.8, 1, 9 if q == 0 else 3)]
    lo = oblong(-11.2, 8.0, 3.3, 3.3, 1.6, 5 if q < 2 else 2, 2.8); house(lo, lo, 1.45, 4.35, M, GEL, WHITE, 0); y0, y1 = 2.3, 3.75; o = inset(lo, -.03 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(lo, lo[1:] + lo[:1])) > 0 else .03); n = len(o)
    for i in range(n):
        a, b = o[i], o[(i + 1) % n]; l = hypot(b[0] - a[0], b[1] - a[1]); k = max(1, round(l / 1.7)) if q == 0 else 1
        for j in range(k): u0, u1 = (j + (.04 if k > 1 else 0)) / k, (j + (.96 if k > 1 else 1)) / k; f = lambda u: (lerp(a[0], b[0], u), lerp(a[1], b[1], u)); s, t = f(u0), f(u1); pane(M, (s[0], y0, s[1]), (t[0], y0, t[1]), (t[0], y1, t[1]), (s[0], y1, s[1]), col=D)
    stripe(H, M, .55, .78, .02, .80, 22 if q == 0 else 4, GEL, (20, 90, 140), 2, out=.05); up = oblong(-11.9, 8.7, 3.62, 3.62, 1.8, 5 if q < 2 else 2, 2.8); M.slab(up, 4.35, 4.52, GEL, WHITE, 0, r=.05 if q == 0 else 0, top=(DECK, (150, 170, 178), 0))
    ed = [(x * .985, 4.52, z * .97) for x, z in up]; ed.append(ed[0]); fine = [tuple(np.array(a) + (np.array(b) - np.array(a)) * i / m) for a, b in zip(ed, ed[1:]) for m in [max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.6))] for i in range(m)] + [ed[0]]; rail(M, fine, 1.05, q, .025, 1, (236, 238, 238), True)
    if q < 2:
        for h in ((.35, .7) if q == 0 else ()): M.tube([(x, y + h, z) for x, y, z in fine], .014, STEEL, (236, 238, 238), 3)
        for x in np.arange(-9.6, 3.6, 1.15 if q == 0 else 2.3): 
            for g in (1, -1): M.box((x, 4.95, g * 1.85), (.42, .06, 2.4), GEL, (32, 104, 150), 2, r=.02 if q == 0 else 0); M.box((x - .24, 5.25, g * 1.85), (.05, .5, 2.4), GEL, (32, 104, 150), 2, r=.02 if q == 0 else 0, pitch=.15)
            if q == 0:
                for g in (1, -1):
                    for z in (.9, 2.8): M.box((x, 4.72, g * z), (.3, .42, .05), GEL, WHITE)
        for g in (1, -1):
            for x in (-10.8, -6.4, -2.0): M.tube([(x, 4.5, g * 3.3), (x, 7.2, g * 3.2)], .045, STEEL, (236, 238, 238), 6 if q == 0 else 3)
        A = [[(x, 7.2 + .28 * (1 - (z / 3.4) ** 2), z) for z in np.linspace(-3.4, 3.4, 7 if q == 0 else 3)] for x in np.linspace(-11.4, -1.4, 5 if q == 0 else 2)]; M.grid(A, CLOTH, WHITE, 2, double=True)
    else: M.box((-6.4, 7.25, 0), (10, .1, 6.6), CLOTH, WHITE, 2); M.box((-3, 4.95, 0), (13, .5, 6), GEL, (60, 110, 140), 2)
    w = oblong(4.6, 8.2, 1.7, 1.6, 1.0, 5 if q < 2 else 2, 2.6); w2 = oblong(4.6, 7.9, 1.6, 1.5, 1.0, 5 if q < 2 else 2, 2.6); house(w, w, 4.52, 5.5, M, GEL, WHITE); house(w, w2, 5.5, 6.5, M, GLASS, D); M.slab(oblong(4.3, 8.6, 1.85, 1.75, 1.1, 5 if q < 2 else 2, 2.6), 6.5, 6.64, GEL, WHITE, 0, r=.04 if q == 0 else 0); M.tube([(5.4, 6.6, 0), (5.3, 8.0, 0)], .04, n=5); lamp(M, (5.3, 8.05, 0), .1, (255, 244, 220))
    if q < 2: M.ball((6.6, 6.95, 0), .42, GEL, WHITE, squash=(1, .45, 1), n=10 if q == 0 else 6, m=4); rail(M, [(x, y, z - .1) for x, y, z in P] + [(x, y, -(z - .1)) for x, y, z in P[::-1]], .9, q, .025, 2, (236, 238, 238), True)
    if q == 0:
        for x in np.arange(-10, 8, 2.2):
            for g in (1, -1): M.box((x, 4.3, g * 3.45), (.14, .04, .1), LAMP, (255, 220, 160))
        for g in (1, -1):
            for x in (-9, -3, 3): M.tube([(x, .75, g * 3.78), (x, 1.5, g * 3.78)], .17, RUBBER, (235, 235, 230), 8, caps=True)
    return M

def sail(q, up=True):
    """A sloop of 12.5 m, sails set or stowed."""
    M = Mesh(); H = Hull(12.2, 3.9, .62, 1.02, 1.32, 1.5, full=2.0, mid=.36, sag=.08, round_=True, stern=.72); H.build(M, [26, 10, 5][q], [6, 4, 2][q], [2, 1, 1][q], tint=1); H.deck(M, .28, 1, DECK, (226, 225, 218), n=12 if q == 0 else 3, m=2 if q == 0 else 1, crown=.08)
    if q < 2:
        inn = H.top(M, 0, .28, .55, GEL, WHITE, n=6 if q == 0 else 2, down=.55); M.grid([[(x, .55, -z * .96), (x, .55, z * .96)] for x, y, z in inn], TEAK, TAN, flip=True); x, y, z = inn[-1]; M.add([(x, .55, -z), (x, .55, z), (x, 1.45, z), (x, 1.45, -z)], [[0, 1, 2, 3]], GEL, WHITE, 0, True); M.box((x - .02, 1.15, 0), (.04, .7, .6), GLASS, (24, 28, 30))
        for g in (1, -1): cushion(M, (-4.5, .92, g * .95), (2.4, .1, .42), q, (70, 90, 120), .03); M.box((-4.5, .72, g * .95), (2.4, .36, .42), GEL, WHITE); M.tube([(-3.2, 1.12, g * 1.45), (-3.2, 1.3, g * 1.45)], .1, STEEL, CHROME, 8, caps=True)
        if q == 0: P = [(-5.05 + .02, .55 + .9 + .42 * cos(a), .42 * sin(a)) for a in [2 * pi * k / 20 for k in range(20)]]; M.tube(P, .015, STEEL, CHROME, 5, loop=True); M.box((-4.95, 1.05, 0), (.2, 1.0, .24), GEL, WHITE, r=.04); [M.tube([(-5.03, 1.45, 0), P[k]], .009, STEEL, CHROME, 4) for k in (0, 4, 8, 12, 16)]
    else: H.deck(M, 0, .28, TEAK, TAN, n=1, m=1, crown=0, y=.9)
    ro, r1 = oblong(-2.75, 2.7, 1.12, .95, 2.2, 5 if q < 2 else 2, 2.0), oblong(-2.7, 2.3, .98, .8, 2.0, 5 if q < 2 else 2, 2.0); house(ro, r1, 1.05, 1.62, M, GEL, WHITE, 0, top=(DECK, (226, 225, 218), 0))
    for g in (1, -1): M.add([(-2.2, 1.24, g * 1.12), (1.2, 1.24, g * .98), (.8, 1.5, g * .92), (-2.2, 1.5, g * 1.04)], [[0, 1, 2, 3]], GLASS, (20, 26, 32), 0, True)
    mast = (.75, 17.2); M.tube([(mast[0], 1.5, 0), (mast[0] - .05, 9, 0), (mast[0] - .15, mast[1], 0)], [.09, .085, .06], STEEL, (226, 228, 230), 8 if q == 0 else 4); bm = 2.75; M.tube([(mast[0], bm, 0), (-4.1, bm + .1, .0 if not up else .75)], .06, STEEL, (226, 228, 230), 6 if q == 0 else 3)
    bow, st = H.sheer(.985), (-6.05, 1.05, 0); top = (mast[0] - .13, 16.4, 0); W = (170, 174, 178)
    if q < 2:
        M.tube([bow, top], .012, STEEL, W, 3); M.tube([st, (mast[0] - .15, 17.1, 0)], .012, STEEL, W, 3)
        for g in (1, -1): M.tube([(.35, 1.25, g * 1.72), (.72, 9.2, g * .75), (mast[0] - .1, 15.6, 0)], .011, STEEL, W, 3); M.tube([(mast[0], 9.2, 0), (.72, 9.2, g * .75)], .022, STEEL, (226, 228, 230), 4); L_ = [H.sheer(t) for t in np.linspace(.03, .97, 12)]; rail(M, [(x, y, g * (z - .06)) for x, y, z in L_], .6, q, .008, 2)
    if up: # the wind comes over the left side: sails belly to the right
        n, m = (12, 9) if q == 0 else (6, 4) if q == 1 else (3, 2); R = []
        for i in range(n + 1): v = i / n; y = lerp(bm + .12, 16.7, v); ch = 4.75 * (1 - v) ** .82 * (1 + .34 * v) + .12; R.append([(mast[0] - .1 - ch * u, y + .1 * u, (.75 * (1 - v) ** .5 + .5 * v) * u + .42 * sin(pi * min(1, u * 1.05) ** .7) * (1 - v * .6)) for u in [j / m for j in range(m + 1)]])
        M.grid(R, CLOTH, (240, 238, 230), 0, double=True); R = []; tk = np.array(bow) + [0, .35, 0]; hd = np.array(top) - [0, .5, 0]
        for i in range(n + 1): v = i / n; a = tk + (hd - tk) * v; ch = 5.6 * (1 - v) + .05; R.append([(a[0] - ch * u * .985, a[1] + .5 * u * (1 - v), (1.55 * (1 - v)) * u ** 1.0 + .62 * sin(pi * u ** .75) * (1 - v) ** .7) for u in [j / m for j in range(m + 1)]])
        M.grid(R, CLOTH, (240, 238, 230), 0, double=True)
    else:
        k = 7 if q == 0 else 3; M.tube([(mast[0] - .15, bm + .3, 0), (-1.4, bm + .3, 0), (-4.0, bm + .24, 0)], [.24, .19, .1], CLOTH, (30, 52, 92), k, tint=2, caps=True); M.tube([tuple(np.array(bow) + [0, .5, 0]), tuple(np.array(top) - [0, .6, 0])], [.085, .035], CLOTH, (238, 236, 228), 6 if q == 0 else 3)
        if q < 2: A = [[(x, 2.35 + .0 * z + .22 * (1 - (z / 1.3) ** 2) + .1 * (1 - ((x + 3.6) / 1.2) ** 2), z) for z in np.linspace(-1.3, 1.3, 7 if q == 0 else 3)] for x in np.linspace(-4.9, -2.5, 4)]; M.grid(A, CLOTH, (30, 52, 92), 2, double=True); [M.tube([(x, 1.1, g * 1.4), (x, 2.4, g * 1.3)], .015, n=4) for g in (1, -1) for x in (-4.8, -2.6)]
    if q < 2: lamp(M, (mast[0] - .15, 17.28, 0), .08, (255, 244, 220))
    return M

# ---- small things that stay where they are ----
def buoy(q):
    """An inflated race buoy: a fat upright roll, a metre and a half out of the water, with a darker foot and a grab strap."""
    M = Mesh(); n = [24, 12, 7][q]; R = [(-.42, .0), (-.42, .55), (-.30, .66), (0, .70), (.35, .70), (.8, .685), (1.15, .655), (1.36, .56), (1.47, .38), (1.52, .16), (1.53, 0)] if q == 0 else [(-.3, 0), (-.3, .66), (.6, .7), (1.2, .64), (1.45, .4), (1.52, 0)]
    M.grid([[(r * cos(a), y, r * sin(a)) for a in [2 * pi * k / n for k in range(n)]] for y, r in R], VINYL, (244, 244, 244), 1, loop=True)
    for y, w in (((.12, .05), (.95, .09)) if q == 0 else ()): r = lerp(.70, .675, y); M.grid([[((r + .006) * cos(a), y + d, (r + .006) * sin(a)) for a in [2 * pi * k / n for k in range(n + 1)]] for d in (-w, w)], VINYL, (245, 245, 240) if y > .5 else (36, 37, 40))
    if q == 0: M.tube([(.16 * cos(a), 1.55 + .09 * sin(a), 0) for a in np.linspace(0, pi, 8)], .018, RUBBER, BLACK, 5)
    return M
def gate(q):
    """One side of the start: a blown-up column five metres high in black and white bands, with a ring of light near the top."""
    M = Mesh(); n = [24, 12, 7][q]; Y = [-.35, .5, 1.25, 2.0, 2.75, 3.5, 4.0, 4.4, 5.0]; R = lambda y: .66 - .045 * max(0, y)
    row = lambda y, r: [(r * cos(a), y, r * sin(a)) for a in [2 * pi * k / n for k in range(n)]]
    for i, (a, b) in enumerate(zip(Y, Y[1:])):
        lit = i == 6; mat, col = (SCREEN, (255, 236, 200)) if lit else (GEL, (30, 31, 34)) if i % 2 == 0 else (GEL, (246, 246, 242)); k = .02 if lit else 0
        M.grid([row(a, R(a) + k), row(b, R(b) + k)], mat, col, 0, loop=True)
    M.grid([row(5.0, R(5)), row(5.12, R(5) * .8), row(5.17, .02)], GEL, (30, 31, 34), 0, loop=True); return M
def mark(q, look):
    """A channel mark: a pile with a board on two sides, red three-cornered or green square, a lamp in a cage on top; or the white board with an orange ring that asks for idle speed."""
    M = Mesh(); h = 3.9 if look != 'idle' else 2.5; M.tube([(0, -3.2, 0), (0, h, 0)], [.17, .145], RUST if look != 'idle' else TEAK, (110, 98, 84) if look != 'idle' else (134, 112, 86), [10, 6, 4][q], caps=True)
    if look != 'idle':
        red = look == 'red'; col = (196, 24, 26) if red else (14, 118, 62); edge = (232, 70, 60) if red else (40, 170, 96); y = 2.75
        for g in (1, -1):
            x = g * .2; tri = [(-.62, -.5), (.62, -.5), (0, .62)] if red else [(-.52, -.52), (.52, -.52), (.52, .52), (-.52, .52)]; inn = [(a * .84, b * .84 + (-.02 if red else 0)) for a, b in tri]; M.add([(x, y + b, a) for a, b in tri], [list(range(len(tri)))], DECK, edge, 0, True); M.add([(x + g * .012, y + b, a) for a, b in inn], [list(range(len(tri)))], DECK, col, 0, True)
        M.box((0, h + .04, 0), (.44, .06, .44), STEEL, (120, 122, 124)); M.tube([(0, h + .05, 0), (0, h + .34, 0)], .085, LAMP, (255, 40, 30) if red else (40, 255, 120), 8 if q == 0 else 5, tint=0, caps=True)
        if q == 0: M.box((-.3, h + .2, 0), (.03, .3, .42), GLASS, (16, 24, 50), pitch=.6); M.box((0, 1.15, 0), (.5, .1, .1), RUST, (110, 98, 84))
        for k in range(5 if q == 0 else 0): M.tube([(0, .7 + k * .42, -.27), (0, .7 + k * .42, .27)], .02, RUST, (120, 104, 88), 4)
    else:
        y = 1.95
        for g in (1, -1):
            M.box((g * .19, y, 0), (.04, 1.1, 1.1), DECK, (240, 240, 236), 0, r=.012 if q == 0 else 0); n = [28, 14, 8][q]; x = g * .216; A = [2 * pi * k / n for k in range(n)]; M.add([(x, y + r * sin(a), r * cos(a)) for r in (.27, .37) for a in A], [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], DECK, (250, 104, 12), 0, True)
            for z0, z1, y0 in ((-.5, .5, -.5), (-.5, .5, .46)): M.add([(x, y + y0, z0), (x, y + y0, z1), (x, y + y0 + .04, z1), (x, y + y0 + .04, z0)], [[0, 1, 2, 3]], DECK, (250, 104, 12), 0, True)
    return M

ALL = {'tender': tender, 'pontoon': pontoon, 'console': console, 'patrol': lambda q: console(q, True), 'cruiser': cruiser, 'fisher': fisher, 'yacht': yacht, 'tour': tour, 'sail': sail, 'bare': lambda q: sail(q, False), 'freighter': freighter,
       'liner': lambda q: liner(q, 326, 41, 11, 9), 'liner2': lambda q: liner(q, 284, 36, 9, 5), 'cargo': cargo, 'buoy': buoy, 'gate': gate, 'red': lambda q: mark(q, 'red'), 'green': lambda q: mark(q, 'green'), 'idle': lambda q: mark(q, 'idle')}
if __name__ == '__main__':
    import pickle
    here = os.path.dirname(os.path.abspath(__file__)); keep = os.environ.get('BOATS_CACHE', '/tmp/boats-cache'); os.makedirs(keep, exist_ok=True); want = sys.argv[1:] or list(ALL) + ['crew']; G = {}
    for name in list(ALL) + ['crew']:
        f = f'{keep}/{name}.pickle'
        if name in want:
            t = time.time(); got = {}
            if name == 'crew': got = crew()
            else:
                for q in range(3): M = ALL[name](q); got[f'{name}:{q}'] = pack(*finish(M, angle=34 if name in ('cruiser', 'yacht', 'fisher') else 38, rays=[44, 24, 12][q]))
            pickle.dump(got, open(f, 'wb')); print(name, {k: (g['n'], g['i'] // 3) for k, g in got.items()}, f'{time.time() - t:.1f} s', flush=True)
        if os.path.exists(f): G.update(pickle.load(open(f, 'rb')))
    out = os.environ.get('BOATS_OUT') or os.path.join(here, '../../public/boats/boats.bin'); os.makedirs(os.path.dirname(out), exist_ok=True); print('file', store(G, {}, out), 'corners', sum(g['n'] for g in G.values()), 'triangles', sum(g['i'] for g in G.values()) // 3)
