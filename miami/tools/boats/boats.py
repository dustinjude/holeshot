# Builds every boat, ship, buoy and mark of the bay and packs them into public/boats/boats.bin.
#   <Blender's python> miami/tools/boats/boats.py [names]
# With names, only those are built again; the others come from the folder BOATS_CACHE names, which a first run without names fills. BOATS_OUT writes somewhere else, to try
# things.
# All of it is drawn up here from numbers: our own designs, with no maker's names or marks. Each boat comes in three weights: near, middle and far.
import sys, os, random, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from parts import *
from close import console, patrol, grey, tow, cruiser, strings
from ships import liner, cargo, freighter

try:
    from people import crew
except ImportError:
    crew = dict


def tender(q):
    """A rubber boat with a hard floor: two fat tubes that meet at the bow."""
    M = Mesh()
    H = Hull(5.3, 1.7, 0.3, 0.32, 0.62, 0.7, chine=0.9, mid=0.45)
    H.build(M, [14, 6, 3][q], 2, 1, tint=0, col=(236, 236, 232), mat=HULL)
    n = [20, 8, 4][q]
    P = []
    for i in range(n + 1):
        t = i / n
        P.append((lerp(-2.8, 2.55, t), 0.47 + 0.3 * t**3, 0.86 * max(0, 1 - max(0, (t - 0.5) / 0.5) ** 2.6) ** 0.62))
    if q < 2:
        M.ball((2.5, 0.77, 0), 0.235, VINYL, (120, 124, 130), 2, n=10 if q == 0 else 6, m=6 if q == 0 else 4)  # where the two tubes meet
    k = [10, 6, 4][q]
    for g in (1, -1):
        M.tube([(x, y, g * z) for x, y, z in P], [0.13] + [0.235] * (n - 1) + [0.2], VINYL, (120, 124, 130), k, tint=2, caps=True)
    M.grid([[(x, 0.34, -z), (x, 0.34, z)] for x, y, z in P[1:]], DECK, (205, 204, 198))
    M.box((-2.55, 0.5, 0), (0.14, 0.5, 1.3), GEL, WHITE)
    if q < 2:
        M.box((0.1, 0.78, 0), (0.5, 0.86, 0.6), GEL, WHITE, r=0.05 if q == 0 else 0, taper=(0.75, 0.9))
        cushion(M, (-1.07, 0.62, 0), (0.6, 0.5, 0.9), q, WHITE)
        cushion(M, (-1.07, 0.92, 0), (0.58, 0.11, 0.88), q, CREAM)
        cushion(M, (-1.34, 1.15, 0), (0.1, 0.4, 0.86), q, CREAM)
        cushion(M, (1.55, 0.62, 0), (0.7, 0.16, 0.8), q, CREAM)
        if q == 0:
            pane(M, (0.28, 1.2, -0.27), (0.28, 1.2, 0.27), (0.08, 1.55, 0.25), (0.08, 1.55, -0.25), CLEAR, (150, 190, 200))
            wheel(M, (-0.2, 1.12, 0), 0.17, 0)
            M.tube([(0.3, 0.4, -0.32), (0.3, 1.35, -0.32), (0.3, 1.35, 0.32), (0.3, 0.4, 0.32)], 0.016)
            M.tube([(-2.35, 0.5, -0.6), (-2.5, 1.7, -0.55), (-2.5, 1.7, 0.55), (-2.35, 0.5, 0.6)], 0.02)
            lamp(M, (-2.5, 1.76, 0), 0.05, (255, 244, 220))
        for g in (1, -1):  # a dark strake along each tube, and a grab line
            M.grid([[(x, y + 0.05, g * (z + 0.238)), (x, y - 0.05, g * (z + 0.238))] for x, y, z in P[1:-2]], RUBBER, (46, 48, 52), flip=g < 0)
    outboard(M, -2.62, 0, q, (36, 38, 42), top=1.28, s=0.85)
    return M


def pontoon(q):
    """A flat deck on two tubes, with sofas and an awning: the slow party boat."""
    M = Mesh()
    dk = 0.62
    for g in (1, -1):
        M.tube(
            [(-3.7, 0.12, g * 0.92), (2.9, 0.12, g * 0.92), (3.45, 0.2, g * 0.92), (3.85, 0.36, g * 0.92)],
            [0.31, 0.31, 0.24, 0.06],
            STEEL,
            (176, 180, 184),
            [12, 6, 4][q],
            caps=True,
        )
    M.slab(
        [(-3.75, 1.28), (3.55, 1.28), (3.75, 1.05), (3.75, -1.05), (3.55, -1.28), (-3.75, -1.28)],
        dk - 0.12,
        dk,
        GEL,
        (190, 193, 196),
        0,
        top=(DECK if q else TEAK, (176, 160, 138), 0),
    )
    if q == 2:
        M.box((0, dk + 0.35, 0), (6.4, 0.7, 2.5), HULL, WHITE, 1)
        M.box((-0.6, 2.7, 0), (3.2, 0.08, 2.4), CLOTH, WHITE, 2)
        outboard(M, -3.7, 0, 2, top=1.3)
        return M
    F = [(-3.4, 1.22), (-1.2, 1.22), (-0.45, 1.22), (3.3, 1.22), (3.42, 1.1), (3.42, 0.45)]
    G = [(3.42, -0.45), (3.42, -1.1), (3.3, -1.22), (-3.4, -1.22)]
    B = [(-3.4, -1.22), (-3.4, -0.4)]
    D = [(-3.4, 0.4), (-3.4, 1.22)]
    for line in ([F[0], F[1]], F[2:], G, B, D):
        for a, b in zip(line, line[1:]):
            c = ((a[0] + b[0]) / 2, dk + 0.4, (a[1] + b[1]) / 2)
            L = hypot(b[0] - a[0], b[1] - a[1])
            y = atan2(b[1] - a[1], b[0] - a[0])
            M.box(c, (L, 0.56, 0.03), GEL, (232, 233, 234), 1, yaw=y)
            M.tube([(a[0], dk + 0.74, a[1]), (b[0], dk + 0.74, b[1])], 0.02, n=5 if q == 0 else 3)
            M.tube([(a[0], dk + 0.08, a[1]), (b[0], dk + 0.08, b[1])], 0.02, n=5 if q == 0 else 3)
            if q == 0:
                M.box((c[0], dk + 0.5, c[2]), (L, 0.1, 0.036), GEL, (40, 60, 90), 2, yaw=y)
                for k in range(int(L / 1.1) + 1):
                    u = k / max(1, int(L / 1.1))
                    M.tube([(lerp(a[0], b[0], u), dk, lerp(a[1], b[1], u)), (lerp(a[0], b[0], u), dk + 0.74, lerp(a[1], b[1], u))], 0.02, n=5)

    def sofa(x0, x1, z, g):
        cushion(M, ((x0 + x1) / 2, dk + 0.2, z), (x1 - x0, 0.4, 0.62), q, (214, 210, 200), 0.04)
        cushion(M, ((x0 + x1) / 2, dk + 0.45, z), (x1 - x0, 0.12, 0.62), q, CREAM, 0.05)
        cushion(M, ((x0 + x1) / 2, dk + 0.68, z + g * 0.26), (x1 - x0, 0.42, 0.13), q, CREAM, 0.05)

    sofa(1.3, 3.2, 0.86, 1)
    sofa(0.6, 3.2, -0.86, -1)
    sofa(-3.2, -1.7, -0.86, -1)
    cushion(M, (-3.0, dk + 0.45, 0.86), (0.7, 0.12, 0.6), q, CREAM)
    cushion(M, (-3.0, dk + 0.2, 0.86), (0.7, 0.4, 0.6), q, WHITE)
    M.box((-0.15, dk + 0.5, 0.78), (0.55, 1.0, 0.8), GEL, WHITE, 0, r=0.06 if q == 0 else 0, taper=(0.8, 0.95))
    cushion(M, (-1.0, dk + 0.58, 0.72), (0.5, 0.14, 0.5), q, CREAM)
    cushion(M, (-1.26, dk + 0.9, 0.72), (0.12, 0.55, 0.5), q, CREAM)
    M.tube([(-1.0, dk, 0.72), (-1.0, dk + 0.5, 0.72)], 0.05)
    wheel(M, (-0.5, dk + 0.95, 0.76), 0.17, q)
    A = [
        [(x, dk + 2.12 + 0.1 * (1 - (z / 1.2) ** 2) - 0.03 * ((x + 0.5) / 1.6) ** 2, z) for z in np.linspace(-1.2, 1.2, 7 if q == 0 else 3)]
        for x in np.linspace(-2.2, 1.1, 6 if q == 0 else 3)
    ]
    M.grid(A, CLOTH, (240, 240, 240), 2, double=True)
    for g in (1, -1):
        for x in (-2.2, -0.55, 1.1):
            M.tube([(-0.55 + (x + 0.55) * 0.15, dk + 0.74, g * 1.22), (x * 0.985, dk + 2.07, g * 1.17)], 0.017, n=4)
    outboard(M, -3.72, 0, q, (36, 38, 42), top=1.38, s=0.95)
    lamp(M, (-2.2, dk + 2.3, 0), 0.05, (255, 244, 220))
    return M


def fisher(q):
    """A sport-fishing yacht of 19 m: high flared bow, low cockpit, dark glass, a flying bridge, a tower of pipe and two long outriggers."""
    M = Mesh()
    H = Hull(18.6, 5.7, 1.05, 1.35, 3.1, 2.8, chine=0.84, chy=(-0.02, 0.5), full=2.7, fine=1.7, mid=0.34, flare=1.25, sag=0.12)
    H.build(M, [30, 12, 5][q], [7, 3, 2][q], [2, 1, 1][q], tint=1, rub=(0.06, 0.1, STEEL, CHROME) if q == 0 else None)
    sole = 0.82
    cab = oblong(-3.6, 5.2, 2.15, 2.05, 3.4, 7 if q == 0 else 3, 2.0)
    cab1 = oblong(-3.6, 3.6, 1.98, 1.88, 2.8, 7 if q == 0 else 3, 2.0)
    fly = oblong(-4.6, 2.2, 2.1, 1.95, 1.7, 6 if q == 0 else 3, 2.4)
    dk = lambda x, z: (
        sole if x < -3.3 else H.sheer_y((x + 9.3) / 18.6) - 0.02
    )  # the back wall stands on the cockpit floor, a step below the side decks
    if q == 2:
        H.deck(M, 0.3, 1, GEL, WHITE, n=4, m=1, crown=0.1)
        H.deck(M, 0, 0.3, TEAK, TAN, n=1, m=1, crown=0, y=sole)
        house(cab, cab1, 1.7, 3.62, M, GEL, WHITE)
        band(
            M,
            [(lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)) for a, b in zip(cab, cab1)],
            2.75,
            3.4,
            0.06,
            skip=lambda i, a, b: a[0] < -3 and b[0] < -3,
        )
        M.slab(fly, 3.6, 4.3, GEL, WHITE)
        M.box((-1.2, 6.1, 0), (3.6, 0.1, 3.0), GEL, WHITE)
        for g in (1, -1):
            M.tube([(-2.6, 4.2, g * 1.3), (-2.2, 6.1, g * 1.2)], 0.05, n=3)
            M.tube([(-0.2, 3.8, g * 1.9), (-5.5, 8.2, g * 3.6)], 0.04, n=3)
        return M
    H.deck(M, 0.33, 1, GEL, WHITE, n=12 if q == 0 else 4, m=3 if q == 0 else 1, crown=0.16)
    inn = H.top(M, 0.02, 0.33, 0.3, TEAK, TAN, n=8 if q == 0 else 3, down=sole)
    M.grid([[(x, sole, -z * 0.97), (x, sole, z * 0.97)] for x, y, z in inn], TEAK, TAN, flip=True)
    M.box((-9.08, 1.05, 0), (0.28, 0.62, 5.0), GEL, WHITE, 1, r=0.05 if q == 0 else 0)
    M.box((-9.08, 1.38, 0), (0.32, 0.04, 5.05), TEAK, TAN)
    house(cab, cab1, dk, 3.62, M, GEL, WHITE)
    # glass: one long mask round the cabin
    y0, y1 = 2.65, 3.5

    def at(y):
        """The outline of the cabin's wall at a height. The wall starts at the deck, which rises towards the bow."""
        R = []
        for a, b in zip(cab, cab1):
            low = dk(*a)
            u = max(0, (y - low) / (3.62 - low))
            R.append((lerp(a[0], b[0], u), lerp(a[1], b[1], u)))
        return R

    g0, g1 = at(y0), at(y1)
    n = len(g0)
    for i in range(n - 1):
        if g0[i][0] < -3.5 and g0[i + 1][0] < -3.5:
            continue
        k = 4 if q == 0 and abs(g0[i][0] - g0[i + 1][0]) > 2 else 1
        o = lambda p: (p[0] * 1.004 + 0.015, p[1] * 1.012)
        for j in range(k):
            u0, u1 = (j + (0.02 if k > 1 else 0)) / k, (j + (0.98 if k > 1 else 1)) / k
            A, B, C, D = o(g0[i]), o(g0[i + 1]), o(g1[i + 1]), o(g1[i])
            mixp = lambda P, Q, u: (lerp(P[0], Q[0], u), lerp(P[1], Q[1], u))
            a, b, c, d = mixp(A, B, u0), mixp(A, B, u1), mixp(D, C, u1), mixp(D, C, u0)
            pane(M, (a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y1, c[1]), (d[0], y1, d[1]))
    x = -3.62
    M.box((x, 2.0, 0.5), (0.06, 1.9, 1.1), GLASS, (18, 24, 30))
    M.box((x, 2.45, -1.0), (0.06, 0.9, 1.3), GLASS, (18, 24, 30))
    M.box((-4.3, 1.25, -1.1), (1.2, 0.85, 1.6), GEL, WHITE, r=0.05 if q == 0 else 0)
    cushion(M, (-4.3, 1.72, -1.1), (1.1, 0.12, 1.5), q)
    M.box((-4.3, 1.2, 1.35), (1.1, 0.75, 1.0), GEL, WHITE, r=0.05 if q == 0 else 0)
    # flying bridge
    M.slab(fly, 3.6, 3.74, GEL, WHITE, 0, r=0.04 if q == 0 else 0, top=(DECK, (214, 213, 206), 0))
    w1 = [(x * 0.985, z * 0.985) for x, z in fly]
    w2 = [(x - 0.12, z * 0.95) for x, z in fly]
    M.add(
        [(x, 3.74, z) for x, z in w1] + [(x, 4.45, z) for x, z in w2],
        [[i, len(w1) + i, len(w1) + i + 1, i + 1] for i in range(1, len(w1) - 2)],
        GEL,
        WHITE,
        0,
        True,
    )
    if q == 0:  # low clear screen on top of it
        c0 = w2[2:-2]
        M.add(
            [(x, 4.45, z) for x, z in c0] + [(x - 0.28, 4.8, z * 0.95) for x, z in c0],
            [[i, len(c0) + i, len(c0) + i + 1, i + 1] for i in range(len(c0) - 1)],
            CLEAR,
            (120, 150, 165),
            0,
            True,
        )
    M.box((-0.7, 4.2, 0), (0.8, 0.95, 1.5), GEL, WHITE, r=0.06 if q == 0 else 0, taper=(0.8, 0.95))
    wheel(M, (-1.2, 4.66, 0), 0.2, q, 0.9)
    for z in (-0.55, 0.55):
        cushion(M, (-1.95, 4.4, z), (0.55, 0.16, 0.55), q)
        cushion(M, (-2.25, 4.75, z), (0.14, 0.65, 0.55), q, pitch=0.1)
        M.tube([(-1.95, 3.74, z), (-1.95, 4.3, z)], 0.06)
    cushion(M, (0.7, 4.05, 0), (0.8, 0.6, 1.9), q, WHITE)
    cushion(M, (0.7, 4.4, 0), (0.78, 0.12, 1.86), q)
    # hard top, tower, outriggers, chair
    M.slab(
        oblong(-3.7, 0.9, 1.62, 1.5, 1.0, 5 if q == 0 else 2, 2.6),
        6.02,
        6.12,
        GEL,
        WHITE,
        2,
        r=0.03 if q == 0 else 0,
        lift=lambda x, z: 0.06 * (1 - (z / 1.6) ** 2),
    )
    nn = 6 if q == 0 else 3
    al = (214, 218, 222)
    for g in (1, -1):
        for a, b in (
            ((0.3, 4.3, g * 1.72), (0.1, 6.04, g * 1.35)),
            ((-1.7, 4.4, g * 1.88), (-1.6, 6.04, g * 1.4)),
            ((-3.9, 3.8, g * 1.85), (-3.3, 6.04, g * 1.4)),
        ):
            M.tube([a, b], 0.038, STEEL, al, nn)
        for a, b in (((-0.4, 6.1, g * 1.2), (-1.35, 8.05, g * 0.62)), ((-3.0, 6.1, g * 1.2), (-2.35, 8.05, g * 0.62))):
            M.tube([a, b], 0.032, STEEL, al, nn)
        if q == 0:
            M.tube([(-0.88, 7.08, g * 0.9), (-2.68, 7.08, g * 0.9)], 0.02, STEEL, al, 4)
            M.tube([(-0.4, 6.1, g * 1.2), (-2.68, 7.08, g * 0.9)], 0.016, STEEL, al, 4)
        O = [(-0.1, 4.0, g * 2.12), (-2.6, 5.9, g * 2.75), (-6.4, 8.35, g * 3.55)]
        M.tube(curve(O, 4 if q == 0 else 1), [0.045, 0.04, 0.034, 0.026, 0.014] if q == 0 else [0.05, 0.02], STEEL, al, 5 if q == 0 else 3)
        if q == 0:
            M.tube([(-0.1, 4.0, g * 2.12), (-0.5, 5.2, g * 2.0), (-2.6, 5.9, g * 2.75)], 0.012, STEEL, al, 3)
    M.slab(oblong(-2.45, -1.25, 0.66, 0.62, 0.3, 3), 8.02, 8.07, GEL, WHITE, 0)
    rail(M, [(-2.4, 7.4, -0.6), (-1.4, 7.4, -0.6), (-1.3, 7.4, 0), (-1.4, 7.4, 0.6), (-2.4, 7.4, 0.6)], 0.02, 1)
    M.slab(oblong(-2.6, -1.1, 0.85, 0.8, 0.3, 3), 7.0, 7.04, GEL, WHITE)
    M.box((-1.4, 7.3, 0), (0.3, 0.5, 0.5), GEL, WHITE, r=0.04 if q == 0 else 0)
    M.ball((-2.9, 6.42, 0), 0.4, GEL, WHITE, squash=(1, 0.42, 1), n=12 if q == 0 else 6, m=4)
    M.box((-2.9, 6.2, 0), (0.24, 0.2, 0.24), GEL, WHITE)
    whip(M, (-3.4, 6.1, 1.1), 3)
    whip(M, (-3.4, 6.1, -1.1), 3)
    lamp(M, (-1.8, 8.16, 0), 0.07, (255, 244, 220))
    M.tube([(-6.7, sole, 0), (-6.7, sole + 0.45, 0)], 0.08)
    cushion(M, (-6.7, sole + 0.52, 0), (0.6, 0.12, 0.62), q, (120, 74, 40))
    cushion(M, (-6.42, sole + 0.95, 0), (0.1, 0.75, 0.6), q, (120, 74, 40), pitch=-0.12)
    M.box((-7.15, sole + 0.22, 0), (0.35, 0.05, 0.5), TEAK, TAN)
    lamp(M, (-3.8, 3.5, 1.2), 0.07, (255, 236, 200))
    lamp(M, (-3.8, 3.5, -1.2), 0.07, (255, 236, 200))
    P = [H.sheer(t) for t in np.linspace(0.46, 0.985, 12 if q == 0 else 4)]
    rail(M, [(x, y + 0.01, z - 0.12) for x, y, z in P] + [(x, y + 0.01, -(z - 0.12)) for x, y, z in P[::-1]], 0.55, q, 0.019, 2)
    if q == 0:
        M.box((5.9, 3.05, 0), (0.6, 0.06, 0.6), GLASS, (20, 26, 32), r=0.02)
        for g in (1, -1):
            for t in (0.05, 0.4, 0.9):
                xx, y, z = H.sheer(t)
                M.tube([(xx - 0.17, y + 0.08, g * (z - 0.16)), (xx + 0.17, y + 0.08, g * (z - 0.16))], 0.022, n=5, caps=True)
                M.box((xx, y + 0.04, g * (z - 0.16)), (0.12, 0.08, 0.05), STEEL, CHROME)
            for t in (0.08, 0.15, 0.22, 0.29):
                xx, y, z = H.sheer(t)
                M.tube([(xx, y + 0.02, g * (z - 0.15)), (xx - 0.03, y + 0.035, g * (z - 0.15))], 0.04, STEEL, CHROME, 7, caps=True)
    return M


def yacht(q):
    """A motor yacht of 47 m on three decks."""
    M = Mesh()
    L = 46.0
    H = Hull(L, 9.0, 2.1, 2.7, 5.2, 4.2, chine=0.95, chy=(0.1, 0.4), full=3.0, fine=2.1, mid=0.40, flare=1.05, sag=0.1, round_=False, stern=0.9)
    H.build(M, [34, 14, 6][q], [8, 4, 2][q], [2, 1, 1][q], tint=1, rub=(0.07, 0.12, GEL, (200, 202, 204)) if q == 0 else None)
    D = (15, 20, 26)
    Y = [2.9, 5.55, 8.1, 10.4]
    # main, upper, sun deck, mast deck
    # long dark lights in the hull
    for a, b in ((0.30, 0.46), (0.49, 0.62), (0.65, 0.74)) if q < 2 else ((0.3, 0.74),):
        stripe(H, M, 0.44, 0.62, a, b, 8 if q == 0 else 4, GLASS, D, out=0.02 if q == 0 else 0.05)
    if q == 0:
        for k in range(7):
            x, y, z = H.half(0.78 + k * 0.022, 10, 2)[8]
            M.box((x, y + 0.15, z + 0.0), (0.28, 0.28, 0.1), GLASS, D, r=0.04)
            M.box((x, y + 0.15, -z - 0.0), (0.28, 0.28, 0.1), GLASS, D, r=0.04)
    H.deck(M, 0.47, 1, TEAK if q < 2 else GEL, TAN if q < 2 else WHITE, n=12 if q == 0 else 4, m=2 if q == 0 else 1, crown=0.05, y=None, ins=0.12)
    # bulwark forward
    P = [H.sheer(t) for t in np.linspace(0.46, 1, 16 if q == 0 else 5)]
    for g in (1, -1):
        M.grid(
            [[(x, y - 0.02, g * z), (x + 0.08, y + 0.75 * sstep(-2, 3, x + 1), g * (z + 0.03 * sstep(-2, 3, x)))] for x, y, z in P],
            GEL,
            WHITE,
            1,
            double=True,
        )
    H.deck(M, 0, 0.47, TEAK, TAN, n=6 if q == 0 else 2, m=1, crown=0, y=Y[0] - 0.1)
    H.top(M, 0, 0.47, 0.25, GEL, WHITE, n=8 if q == 0 else 2)
    # swim platform with stairs
    M.slab([(-25.2, 3.3), (-22.9, 3.9), (-22.9, -3.9), (-25.2, -3.3)], 0.45, 0.75, GEL, WHITE, 0, r=0.06 if q == 0 else 0, top=(TEAK, TAN, 0))
    if q == 0:
        for g in (1, -1):
            for k in range(8):
                M.box((-23.6 + k * 0.32, 0.85 + k * 0.27, g * 3.35), (0.34, 0.27, 1.0), GEL, WHITE, 0)
                M.box((-23.6 + k * 0.32, 0.995 + k * 0.27, g * 3.35), (0.33, 0.02, 0.96), TEAK, TAN)
    decks = [(-15.5, 9.2, 3.55, 3.3, 5.6, Y[0] - 0.1, Y[1] - 0.22), (-10.5, 7.2, 3.2, 3.0, 4.6, Y[1], Y[2] - 0.2)]
    over = [(-20.6, 10.4, 4.42, 4.15, 6.4, Y[1] - 0.24, Y[1]), (-15.4, 8.0, 3.95, 3.6, 5.0, Y[2] - 0.22, Y[2])]
    for (x0, x1, w0, w1, nose, y0, y1), (a0, a1, b0, b1, no, z0, z1) in zip(decks, over):
        k = [8, 5, 2][q]
        plan = oblong(x0, x1, w0, w1, nose, k, 2.1)
        up = oblong(x0, x1 - (y1 - y0) * 0.55, w0 * 0.985, w1 * 0.97, nose, k, 2.1)
        house(plan, up, y0, y1, M, GEL, WHITE)
        f = lambda t: [(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for a, b in zip(plan, up)]
        h0, h1 = 0.3, 0.88
        A, B = f(h0), f(h1)
        ya, yb = lerp(y0, y1, h0), lerp(y0, y1, h1)
        nn = len(A)
        for i in range(nn):
            j = (i + 1) % nn
            P0, P1, Q1, Q0 = A[i], A[j], B[j], B[i]
            ln = hypot(P1[0] - P0[0], P1[1] - P0[1])
            kk = max(1, round(ln / 2.4)) if q == 0 else 1
            o = lambda p: (p[0] * 1.003 + (0.015 if p[0] > 0 else -0.02), p[1] * 1.009)
            for s in range(kk):
                u0, u1 = (s + (0.015 if kk > 1 else 0)) / kk, (s + (0.985 if kk > 1 else 1)) / kk
                m = lambda P, Q, u: o((lerp(P[0], Q[0], u), lerp(P[1], Q[1], u)))
                a, b, c, d = m(P0, P1, u0), m(P0, P1, u1), m(Q0, Q1, u1), m(Q0, Q1, u0)
                pane(M, (a[0], ya, a[1]), (b[0], ya, b[1]), (c[0], yb, c[1]), (d[0], yb, d[1]), col=D)
        pl = oblong(a0, a1, b0, b1, no, k, 2.2)
        M.slab(pl, z0, z1, GEL, WHITE, 0, r=0.07 if q == 0 else 0, top=(TEAK, TAN, 0) if q < 2 else None)
        # bulwark and rail round the open part behind
        if q < 2:
            pts = [
                (x, z1, z)
                for x, z in [
                    (x1 - no * 0.2 if False else x0 + 4, b0 * 0.97),
                    (a0 + 0.4, b0 * 0.97),
                    (a0 + 0.1, b0 * 0.8),
                    (a0 + 0.1, -b0 * 0.8),
                    (a0 + 0.4, -b0 * 0.97),
                    (x0 + 4, -b0 * 0.97),
                ]
            ]
            pts = [
                q_
                for a, b in zip(pts, pts[1:])
                for q_ in [
                    tuple(np.array(a) + (np.array(b) - np.array(a)) * i / max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.5)))
                    for i in range(max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.5)))
                ]
            ] + [pts[-1]]
            rail(M, pts, 1.0, q, 0.028, 2)
            M.add(
                [(x, y + 0.08, z) for x, y, z in pts] + [(x, y + 0.9, z) for x, y, z in pts],
                [[i, len(pts) + i, len(pts) + i + 1, i + 1] for i in range(len(pts) - 1)],
                RAILGLASS,
                (120, 150, 155),
                0,
                True,
            )
        if q == 0:  # soft lamps under the overhang, sofas on the after deck
            for x in np.arange(a0 + 1, x0, 1.4):
                for z in (-1.8, 1.8):
                    M.box((x, z0 - 0.02, z), (0.12, 0.03, 0.12), LAMP, (255, 214, 150))
            for x in np.arange(x0 + 1.5, a1 - no, 2.4):
                for g in (1, -1):
                    M.box((x, z0 - 0.02, g * (b0 - 0.35)), (0.12, 0.03, 0.12), LAMP, (255, 214, 150))
        if q < 2:
            fl = y0 if y0 > 4 else Y[0] - 0.1
            cushion(M, (a0 + 1.6, fl + 0.45, 0), (0.9, 0.2, 4.2), q)
            cushion(M, (a0 + 1.15, fl + 0.8, 0), (0.2, 0.7, 4.2), q)
            cushion(M, (a0 + 1.6, fl + 0.2, 0), (0.88, 0.35, 4.1), q, WHITE)
            M.box((a0 + 3.3, fl + 0.62, 0), (1.5, 0.08, 2.4), TEAK, TAN, r=0.02 if q == 0 else 0)
            M.box((a0 + 3.3, fl + 0.3, 0), (0.5, 0.6, 0.9), GEL, WHITE)
            for z in (-1.7, -0.6, 0.6, 1.7):
                cushion(M, (a0 + 4.6, fl + 0.45, z), (0.6, 0.5, 0.7), q)
                cushion(M, (a0 + 4.86, fl + 0.8, z), (0.12, 0.5, 0.7), q)
    # posts under the overhangs aft
    for x in (-19.6, -16.2):
        for g in (1, -1):
            M.tube([(x, Y[0] - 0.1, g * 4.0), (x, Y[1] - 0.2, g * 4.0)], 0.07, STEEL, CHROME, 8 if q == 0 else 3) if q < 2 else None
    # sun deck: bar, pool, beds, hard top, mast
    M.slab(oblong(-9.2, 3.6, 2.7, 2.5, 2.2, 6 if q < 2 else 2, 2.3), Y[3] - 0.08, Y[3] + 0.12, GEL, WHITE, 0, r=0.06 if q == 0 else 0)
    for g in (1, -1):
        M.box((-2.5, (Y[2] + Y[3]) / 2, g * 2.35), (2.2, Y[3] - Y[2], 0.28), GEL, WHITE, 0, taper=(0.62, 1), shift=-0.5)
    w = oblong(1.5, 5.6, 2.9, 2.7, 2.4, 6 if q == 0 else 2, 2.2)
    M.add(
        [(x, Y[2], z) for x, z in w] + [(x - 0.7, Y[2] + 1.15, z * 0.96) for x, z in w],
        [[i, len(w) + i, len(w) + i + 1, i + 1] for i in range(1, len(w) - 2)],
        GLASS,
        D,
        0,
        True,
    )
    M.box((0.2, Y[2] + 0.55, 0), (1.0, 1.1, 2.6), GEL, WHITE, r=0.06 if q == 0 else 0)
    if q < 2:
        M.box((-11.4, Y[2] + 0.32, 0), (2.6, 0.64, 2.8), GEL, WHITE, r=0.08 if q == 0 else 0)
        M.box((-11.4, Y[2] + 0.62, 0), (2.0, 0.06, 2.2), POOL, (80, 200, 215))
        for z in (-2.4, 2.4):
            cushion(M, (-13.4, Y[2] + 0.3, z), (1.9, 0.22, 0.75), q)
            cushion(M, (-7.4, Y[2] + 0.35, z * 0.5), (1.8, 0.4, 0.8), q)
    M.box((-4.0, Y[3] + 0.75, 0), (2.0, 1.4, 0.9), GEL, WHITE, 0, taper=(0.45, 0.6), shift=-0.5)
    M.box((-4.5, Y[3] + 1.4, 0), (0.3, 0.12, 3.6), GEL, WHITE, r=0.03 if q == 0 else 0)
    for z in (-1.35, 1.35):
        M.ball((-4.5, Y[3] + 1.85, z), 0.5, GEL, WHITE, n=12 if q == 0 else 6, m=6 if q == 0 else 3)
    M.box((-4.5, Y[3] + 2.0, 0), (0.16, 0.16, 1.7), GEL, WHITE, r=0.03 if q == 0 else 0)
    M.tube([(-4.5, Y[3] + 1.4, 0), (-4.6, Y[3] + 2.9, 0)], 0.06, n=5)
    if q < 2:
        lamp(M, (-4.6, Y[3] + 2.95, 0), 0.12, (255, 244, 220))
        whip(M, (-5.0, Y[3] + 1.4, 1.6), 3.2, r=0.02)
        whip(M, (-5.0, Y[3] + 1.4, -1.6), 3.2, r=0.02)
    # foredeck: tender under a cover, windlass
    if q < 2:
        for g in (1, -1):
            cushion(M, (11.6, 5.05 - 0.1, g * 1.1), (2.4, 0.3, 1.6), q)
        M.ball((15.6, 4.75, 0), 1.0, CLOTH, (226, 224, 216), squash=(2.4, 0.75, 1.0), n=12 if q == 0 else 6, m=4, half=True)
        M.box((20.2, 5.15, 0), (0.6, 0.4, 0.9), STEEL, CHROME, r=0.05 if q == 0 else 0)
    return M


def tour(q):
    """A flat two-deck sightseeing boat, glass below, benches in the sun above."""
    M = Mesh()
    H = Hull(24.4, 7.4, 0.95, 1.55, 2.25, 1.5, chine=0.93, chy=(0.05, 0.3), full=4.2, fine=3.0, mid=0.6, flare=0.35, stern=0.97)
    H.build(M, [22, 9, 4][q], [4, 2, 1][q], [2, 1, 1][q], tint=1, rub=(0.09, 0.16, RUBBER, (40, 42, 46)) if q == 0 else None)
    D = (20, 27, 33)
    E = [
        (x, max(1.45, H.inside(x, 1.45)[0]), min(z, H.inside(x, 1.45)[1])) for x, y, z in [H.sheer(t) for t in np.linspace(0, 1, [15, 8, 5][q])]
    ]  # the main deck, as wide as the hull is at that height
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in E], DECK, (190, 192, 190), flip=True)
    P = [H.sheer(t) for t in np.linspace(0.8, 1, 9 if q == 0 else 3)]
    lo = oblong(-11.2, 8.0, 3.3, 3.3, 1.6, 5 if q < 2 else 2, 2.8)
    house(lo, lo, 1.45, 4.35, M, GEL, WHITE, 0)
    y0, y1 = 2.3, 3.75
    o = inset(lo, -0.03 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(lo, lo[1:] + lo[:1])) > 0 else 0.03)
    n = len(o)
    for i in range(n):
        a, b = o[i], o[(i + 1) % n]
        l = hypot(b[0] - a[0], b[1] - a[1])
        k = max(1, round(l / 1.7)) if q == 0 else 1
        for j in range(k):
            u0, u1 = (j + (0.04 if k > 1 else 0)) / k, (j + (0.96 if k > 1 else 1)) / k
            f = lambda u: (lerp(a[0], b[0], u), lerp(a[1], b[1], u))
            s, t = f(u0), f(u1)
            pane(M, (s[0], y0, s[1]), (t[0], y0, t[1]), (t[0], y1, t[1]), (s[0], y1, s[1]), col=D)
    stripe(H, M, 0.55, 0.78, 0.02, 0.80, 22 if q == 0 else 4, GEL, (20, 90, 140), 2, out=0.05)
    up = oblong(-11.9, 8.7, 3.62, 3.62, 1.8, 5 if q < 2 else 2, 2.8)
    M.slab(up, 4.35, 4.52, GEL, WHITE, 0, r=0.05 if q == 0 else 0, top=(DECK, (150, 170, 178), 0))
    ed = [(x * 0.985, 4.52, z * 0.97) for x, z in up]
    ed.append(ed[0])
    fine = [
        tuple(np.array(a) + (np.array(b) - np.array(a)) * i / m)
        for a, b in zip(ed, ed[1:])
        for m in [max(1, round(np.linalg.norm(np.array(b) - np.array(a)) / 1.6))]
        for i in range(m)
    ] + [ed[0]]
    rail(M, fine, 1.05, q, 0.025, 1, (236, 238, 238), True)
    if q < 2:
        for h in ((0.35, 0.7) if q == 0 else ()):
            M.tube([(x, y + h, z) for x, y, z in fine], 0.014, STEEL, (236, 238, 238), 3)
        for x in np.arange(-9.6, 3.6, 1.15 if q == 0 else 2.3):
            for g in (1, -1):
                M.box((x, 4.95, g * 1.85), (0.42, 0.06, 2.4), GEL, (32, 104, 150), 2, r=0.02 if q == 0 else 0)
                M.box((x - 0.24, 5.25, g * 1.85), (0.05, 0.5, 2.4), GEL, (32, 104, 150), 2, r=0.02 if q == 0 else 0, pitch=0.15)
            if q == 0:
                for g in (1, -1):
                    for z in (0.9, 2.8):
                        M.box((x, 4.72, g * z), (0.3, 0.42, 0.05), GEL, WHITE)
        for g in (1, -1):
            for x in (-10.8, -6.4, -2.0):
                M.tube([(x, 4.5, g * 3.3), (x, 7.2, g * 3.2)], 0.045, STEEL, (236, 238, 238), 6 if q == 0 else 3)
        A = [
            [(x, 7.2 + 0.28 * (1 - (z / 3.4) ** 2), z) for z in np.linspace(-3.4, 3.4, 7 if q == 0 else 3)]
            for x in np.linspace(-11.4, -1.4, 5 if q == 0 else 2)
        ]
        M.grid(A, CLOTH, WHITE, 2, double=True)
    else:
        M.box((-6.4, 7.25, 0), (10, 0.1, 6.6), CLOTH, WHITE, 2)
        M.box((-3, 4.95, 0), (13, 0.5, 6), GEL, (60, 110, 140), 2)
    w = oblong(4.6, 8.2, 1.7, 1.6, 1.0, 5 if q < 2 else 2, 2.6)
    w2 = oblong(4.6, 7.9, 1.6, 1.5, 1.0, 5 if q < 2 else 2, 2.6)
    house(w, w, 4.52, 5.5, M, GEL, WHITE)
    house(w, w2, 5.5, 6.5, M, GLASS, D)
    M.slab(oblong(4.3, 8.6, 1.85, 1.75, 1.1, 5 if q < 2 else 2, 2.6), 6.5, 6.64, GEL, WHITE, 0, r=0.04 if q == 0 else 0)
    M.tube([(5.4, 6.6, 0), (5.3, 8.0, 0)], 0.04, n=5)
    lamp(M, (5.3, 8.05, 0), 0.1, (255, 244, 220))
    if q < 2:
        M.ball((6.6, 6.95, 0), 0.42, GEL, WHITE, squash=(1, 0.45, 1), n=10 if q == 0 else 6, m=4)
        rail(M, [(x, y, z - 0.1) for x, y, z in P] + [(x, y, -(z - 0.1)) for x, y, z in P[::-1]], 0.9, q, 0.025, 2, (236, 238, 238), True)
    if q == 0:
        for x in np.arange(-10, 8, 2.2):
            for g in (1, -1):
                M.box((x, 4.3, g * 3.45), (0.14, 0.04, 0.1), LAMP, (255, 220, 160))
        for g in (1, -1):
            for x in (-9, -3, 3):
                M.tube([(x, 0.75, g * 3.78), (x, 1.5, g * 3.78)], 0.17, RUBBER, (235, 235, 230), 8, caps=True)
    return M


def sail(q, up=True):
    """A sloop of 12.5 m, sails set or stowed."""
    M = Mesh()
    H = Hull(12.2, 3.9, 0.62, 1.02, 1.32, 1.5, full=2.0, mid=0.36, sag=0.08, round_=True, stern=0.72)
    H.build(M, [26, 10, 5][q], [6, 4, 2][q], [2, 1, 1][q], tint=1)
    H.deck(M, 0.28, 1, DECK, (226, 225, 218), n=12 if q == 0 else 3, m=2 if q == 0 else 1, crown=0.08)
    if q < 2:
        inn = H.top(M, 0, 0.28, 0.55, GEL, WHITE, n=6 if q == 0 else 2, down=0.55)
        M.grid([[(x, 0.55, -z * 0.96), (x, 0.55, z * 0.96)] for x, y, z in inn], TEAK, TAN, flip=True)
        x, y, z = inn[-1]
        M.add([(x, 0.55, -z), (x, 0.55, z), (x, 1.45, z), (x, 1.45, -z)], [[0, 1, 2, 3]], GEL, WHITE, 0, True)
        M.box((x - 0.02, 1.15, 0), (0.04, 0.7, 0.6), GLASS, (24, 28, 30))
        for g in (1, -1):
            cushion(M, (-4.5, 0.92, g * 0.95), (2.4, 0.1, 0.42), q, (70, 90, 120), 0.03)
            M.box((-4.5, 0.72, g * 0.95), (2.4, 0.36, 0.42), GEL, WHITE)
            M.tube([(-3.2, 1.12, g * 1.45), (-3.2, 1.3, g * 1.45)], 0.1, STEEL, CHROME, 8, caps=True)
        if q == 0:
            P = [(-5.05 + 0.02, 0.55 + 0.9 + 0.42 * cos(a), 0.42 * sin(a)) for a in [2 * pi * k / 20 for k in range(20)]]
            M.tube(P, 0.015, STEEL, CHROME, 5, loop=True)
            M.box((-4.95, 1.05, 0), (0.2, 1.0, 0.24), GEL, WHITE, r=0.04)
            [M.tube([(-5.03, 1.45, 0), P[k]], 0.009, STEEL, CHROME, 4) for k in (0, 4, 8, 12, 16)]
    else:
        H.deck(M, 0, 0.28, TEAK, TAN, n=1, m=1, crown=0, y=0.9)
    ro, r1 = oblong(-2.75, 2.7, 1.12, 0.95, 2.2, 5 if q < 2 else 2, 2.0), oblong(-2.7, 2.3, 0.98, 0.8, 2.0, 5 if q < 2 else 2, 2.0)
    house(ro, r1, 1.05, 1.62, M, GEL, WHITE, 0, top=(DECK, (226, 225, 218), 0))
    for g in (1, -1):
        M.add(
            [(-2.2, 1.24, g * 1.12), (1.2, 1.24, g * 0.98), (0.8, 1.5, g * 0.92), (-2.2, 1.5, g * 1.04)], [[0, 1, 2, 3]], GLASS, (20, 26, 32), 0, True
        )
    mast = (0.75, 17.2)
    M.tube([(mast[0], 1.5, 0), (mast[0] - 0.05, 9, 0), (mast[0] - 0.15, mast[1], 0)], [0.09, 0.085, 0.06], STEEL, (226, 228, 230), 8 if q == 0 else 4)
    bm = 2.75
    M.tube([(mast[0], bm, 0), (-4.1, bm + 0.1, 0.0 if not up else 0.75)], 0.06, STEEL, (226, 228, 230), 6 if q == 0 else 3)
    bow, st = H.sheer(0.985), (-6.05, 1.05, 0)
    top = (mast[0] - 0.13, 16.4, 0)
    W = (170, 174, 178)
    if q < 2:
        M.tube([bow, top], 0.012, STEEL, W, 3)
        M.tube([st, (mast[0] - 0.15, 17.1, 0)], 0.012, STEEL, W, 3)
        for g in (1, -1):
            M.tube([(0.35, 1.25, g * 1.72), (0.72, 9.2, g * 0.75), (mast[0] - 0.1, 15.6, 0)], 0.011, STEEL, W, 3)
            M.tube([(mast[0], 9.2, 0), (0.72, 9.2, g * 0.75)], 0.022, STEEL, (226, 228, 230), 4)
            L_ = [H.sheer(t) for t in np.linspace(0.03, 0.97, 12)]
            rail(M, [(x, y, g * (z - 0.06)) for x, y, z in L_], 0.6, q, 0.008, 2)
    if up:  # the wind comes over the left side: sails belly to the right
        n, m = (12, 9) if q == 0 else (6, 4) if q == 1 else (3, 2)
        R = []
        for i in range(n + 1):
            v = i / n
            y = lerp(bm + 0.12, 16.7, v)
            ch = 4.75 * (1 - v) ** 0.82 * (1 + 0.34 * v) + 0.12
            R.append(
                [
                    (
                        mast[0] - 0.1 - ch * u,
                        y + 0.1 * u,
                        (0.75 * (1 - v) ** 0.5 + 0.5 * v) * u + 0.42 * sin(pi * min(1, u * 1.05) ** 0.7) * (1 - v * 0.6),
                    )
                    for u in [j / m for j in range(m + 1)]
                ]
            )
        M.grid(R, CLOTH, (240, 238, 230), 0, double=True)
        R = []
        tk = np.array(bow) + [0, 0.35, 0]
        hd = np.array(top) - [0, 0.5, 0]
        for i in range(n + 1):
            v = i / n
            a = tk + (hd - tk) * v
            ch = 5.6 * (1 - v) + 0.05
            R.append(
                [
                    (a[0] - ch * u * 0.985, a[1] + 0.5 * u * (1 - v), (1.55 * (1 - v)) * u**1.0 + 0.62 * sin(pi * u**0.75) * (1 - v) ** 0.7)
                    for u in [j / m for j in range(m + 1)]
                ]
            )
        M.grid(R, CLOTH, (240, 238, 230), 0, double=True)
    else:
        k = 7 if q == 0 else 3
        M.tube(
            [(mast[0] - 0.15, bm + 0.3, 0), (-1.4, bm + 0.3, 0), (-4.0, bm + 0.24, 0)], [0.24, 0.19, 0.1], CLOTH, (30, 52, 92), k, tint=2, caps=True
        )
        M.tube([tuple(np.array(bow) + [0, 0.5, 0]), tuple(np.array(top) - [0, 0.6, 0])], [0.085, 0.035], CLOTH, (238, 236, 228), 6 if q == 0 else 3)
        if q < 2:
            A = [
                [
                    (x, 2.35 + 0.0 * z + 0.22 * (1 - (z / 1.3) ** 2) + 0.1 * (1 - ((x + 3.6) / 1.2) ** 2), z)
                    for z in np.linspace(-1.3, 1.3, 7 if q == 0 else 3)
                ]
                for x in np.linspace(-4.9, -2.5, 4)
            ]
            M.grid(A, CLOTH, (30, 52, 92), 2, double=True)
            [M.tube([(x, 1.1, g * 1.4), (x, 2.4, g * 1.3)], 0.015, n=4) for g in (1, -1) for x in (-4.8, -2.6)]
    if q < 2:
        lamp(M, (mast[0] - 0.15, 17.28, 0), 0.08, (255, 244, 220))
    return M


# ---- small things that stay where they are ----
def buoy(q):
    """An inflated race buoy: a fat upright roll, a metre and a half out of the water, with a darker foot and a grab strap."""
    M = Mesh()
    n = [24, 12, 7][q]
    R = (
        [
            (-0.42, 0.0),
            (-0.42, 0.55),
            (-0.30, 0.66),
            (0, 0.70),
            (0.35, 0.70),
            (0.8, 0.685),
            (1.15, 0.655),
            (1.36, 0.56),
            (1.47, 0.38),
            (1.52, 0.16),
            (1.53, 0),
        ]
        if q == 0
        else [(-0.3, 0), (-0.3, 0.66), (0.6, 0.7), (1.2, 0.64), (1.45, 0.4), (1.52, 0)]
    )
    M.grid([[(r * cos(a), y, r * sin(a)) for a in [2 * pi * k / n for k in range(n)]] for y, r in R], VINYL, (244, 244, 244), 1, loop=True)
    for y, w in (((0.12, 0.05), (0.95, 0.09)) if q == 0 else ()):
        r = lerp(0.70, 0.675, y)
        M.grid(
            [[((r + 0.006) * cos(a), y + d, (r + 0.006) * sin(a)) for a in [2 * pi * k / n for k in range(n + 1)]] for d in (-w, w)],
            VINYL,
            (245, 245, 240) if y > 0.5 else (36, 37, 40),
        )
    if q == 0:
        M.tube([(0.16 * cos(a), 1.55 + 0.09 * sin(a), 0) for a in np.linspace(0, pi, 8)], 0.018, RUBBER, BLACK, 5)
    return M


def gate(q):
    """One side of the start: a blown-up column five metres high in black and white bands, with a ring of light near the top."""
    M = Mesh()
    n = [24, 12, 7][q]
    Y = [-0.35, 0.5, 1.25, 2.0, 2.75, 3.5, 4.0, 4.4, 5.0]
    R = lambda y: 0.66 - 0.045 * max(0, y)
    row = lambda y, r: [(r * cos(a), y, r * sin(a)) for a in [2 * pi * k / n for k in range(n)]]
    for i, (a, b) in enumerate(zip(Y, Y[1:])):
        lit = i == 6
        mat, col = (SCREEN, (255, 236, 200)) if lit else (GEL, (30, 31, 34)) if i % 2 == 0 else (GEL, (246, 246, 242))
        k = 0.02 if lit else 0
        M.grid([row(a, R(a) + k), row(b, R(b) + k)], mat, col, 0, loop=True)
    M.grid([row(5.0, R(5)), row(5.12, R(5) * 0.8), row(5.17, 0.02)], GEL, (30, 31, 34), 0, loop=True)
    return M


def mark(q, look):
    """A channel mark: a pile with a board on two sides, red three-cornered or green square, a lamp in a cage on top; or the white board with an orange ring that asks for
    idle speed."""
    M = Mesh()
    h = 3.9 if look != 'idle' else 2.5
    M.tube(
        [(0, -3.2, 0), (0, h, 0)],
        [0.17, 0.145],
        RUST if look != 'idle' else TEAK,
        (110, 98, 84) if look != 'idle' else (134, 112, 86),
        [10, 6, 4][q],
        caps=True,
    )
    if look != 'idle':
        red = look == 'red'
        col = (196, 24, 26) if red else (14, 118, 62)
        edge = (232, 70, 60) if red else (40, 170, 96)
        y = 2.75
        for g in (1, -1):
            x = g * 0.2
            tri = [(-0.62, -0.5), (0.62, -0.5), (0, 0.62)] if red else [(-0.52, -0.52), (0.52, -0.52), (0.52, 0.52), (-0.52, 0.52)]
            inn = [(a * 0.84, b * 0.84 + (-0.02 if red else 0)) for a, b in tri]
            M.add([(x, y + b, a) for a, b in tri], [list(range(len(tri)))], DECK, edge, 0, True)
            M.add([(x + g * 0.012, y + b, a) for a, b in inn], [list(range(len(tri)))], DECK, col, 0, True)
        M.box((0, h + 0.04, 0), (0.44, 0.06, 0.44), STEEL, (120, 122, 124))
        M.tube([(0, h + 0.05, 0), (0, h + 0.34, 0)], 0.085, LAMP, (255, 40, 30) if red else (40, 255, 120), 8 if q == 0 else 5, tint=0, caps=True)
        if q == 0:
            M.box((-0.3, h + 0.2, 0), (0.03, 0.3, 0.42), GLASS, (16, 24, 50), pitch=0.6)
            M.box((0, 1.15, 0), (0.5, 0.1, 0.1), RUST, (110, 98, 84))
        for k in range(5 if q == 0 else 0):
            M.tube([(0, 0.7 + k * 0.42, -0.27), (0, 0.7 + k * 0.42, 0.27)], 0.02, RUST, (120, 104, 88), 4)
    else:
        y = 1.95
        for g in (1, -1):
            M.box((g * 0.19, y, 0), (0.04, 1.1, 1.1), DECK, (240, 240, 236), 0, r=0.012 if q == 0 else 0)
            n = [28, 14, 8][q]
            x = g * 0.216
            A = [2 * pi * k / n for k in range(n)]
            M.add(
                [(x, y + r * sin(a), r * cos(a)) for r in (0.27, 0.37) for a in A],
                [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)],
                DECK,
                (250, 104, 12),
                0,
                True,
            )
            for z0, z1, y0 in ((-0.5, 0.5, -0.5), (-0.5, 0.5, 0.46)):
                M.add(
                    [(x, y + y0, z0), (x, y + y0, z1), (x, y + y0 + 0.04, z1), (x, y + y0 + 0.04, z0)], [[0, 1, 2, 3]], DECK, (250, 104, 12), 0, True
                )
    return M


ALL = {
    'tender': tender,
    'pontoon': pontoon,
    'console': console,
    'patrol': patrol,
    'grey': grey,
    'tow': tow,
    'cruiser': cruiser,
    'strings-cruiser': strings,
    'fisher': fisher,
    'yacht': yacht,
    'tour': tour,
    'sail': sail,
    'bare': lambda q: sail(q, False),
    'freighter': freighter,
    'liner': lambda q: liner(q, 326, 41, 11, 9),
    'liner2': lambda q: liner(q, 284, 36, 9, 5),
    'cargo': cargo,
    'buoy': buoy,
    'gate': gate,
    'red': lambda q: mark(q, 'red'),
    'green': lambda q: mark(q, 'green'),
    'idle': lambda q: mark(q, 'idle'),
}
if __name__ == '__main__':
    import pickle

    here = os.path.dirname(os.path.abspath(__file__))
    keep = os.environ.get('BOATS_CACHE', '/tmp/boats-cache')
    os.makedirs(keep, exist_ok=True)
    want = sys.argv[1:] or list(ALL) + ['crew']
    G = {}
    for name in list(ALL) + ['crew']:
        f = f'{keep}/{name}.pickle'
        if name in want:
            t = time.time()
            got = {}
            if name == 'crew':
                got = crew()
            else:
                for q in range(3):
                    M = ALL[name](q)
                    got[f'{name}:{q}'] = pack(*finish(M, angle=34 if name in ('cruiser', 'yacht', 'fisher') else 38, rays=[44, 24, 12][q]))
            pickle.dump(got, open(f, 'wb'))
            print(name, {k: (g['n'], g['i'] // 3) for k, g in got.items()}, f'{time.time() - t:.1f} s', flush=True)
        if os.path.exists(f):
            G.update(pickle.load(open(f, 'rb')))
    out = os.environ.get('BOATS_OUT') or os.path.join(here, '../../public/boats/boats.bin')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    print('file', store(G, {}, out), 'corners', sum(g['n'] for g in G.values()), 'triangles', sum(g['i'] for g in G.values()) // 3)
