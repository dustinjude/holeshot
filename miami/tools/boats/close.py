# The boats he rides level with, drawn finer than the others: the open fishing boat, the patrol boat, Linwood's old grey one, the tow boat, the white cruiser and its
# strings of lamps.
# Each comes at three weights: q is 0 near, 1 middle, 2 far. Measures are metres from the middle of the boat at the waterline; x runs to the bow, z to the right.
import random
from kit import *
from parts import *

FLOOR = (214, 212, 204)


def well(M, H, t0, t1, w, sole, q, n=16, floor=(DECK, FLOOR), inside=(GEL, (226, 226, 220), 0)):
    """The open part of a hull from t0 to t1: covering boards w wide on both sides, the walls inside them, and the floor. Returns the inner edge of the boards and the edge
    of the floor."""
    edge = H.top(M, t0, t1, w, GEL, WHITE, n=[n, 6, 3][q], down=sole, inner=inside)
    low = []
    for x, y, z in edge:
        up, wide = H.inside(x, sole)
        low.append((x, min(up, y), min(z * 0.97, wide)))
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in low], *floor, flip=True)
    return edge, low


def foredeck(M, H, edge, sole, high, start, col):
    """A raised floor in the bow, `high` over the rest, from x = start on."""
    R = [(x, sole + high, min(z * 0.97, H.inside(x, sole + high)[1])) for x, y, z in edge if x > start]
    R = [r for r in R if r[2] > 0.02]
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in R], DECK, col, flip=True)
    x, y, z = R[0]
    w = min(z, H.inside(x, sole)[1])
    wall(M, (x, sole, -w), (x, sole, w), (x, y, z), (x, y, -z))
    return R


def deckware(M, H, q, cleats=(0.1, 0.52, 0.86), rods=()):
    """Cleats and rod holders let into the covering boards."""
    if q:
        return
    for g in (1, -1):
        for t in cleats:
            x, y, z = H.sheer(t)
            cleat(M, (x, y + 0.012, g * (z - 0.13)), 0)
        for t in rods:
            x, y, z = H.sheer(t)
            M.tube([(x, y + 0.012, g * (z - 0.12)), (x - 0.03, y + 0.022, g * (z - 0.12))], 0.034, STEEL, CHROME, 8, caps=True)


def steelrub(M, H, q, out=0.05, y=-0.045):
    """A thin steel bar let into the rubber along the sheer."""
    if q:
        return
    for g in (1, -1):
        M.tube([(x, sy + y, g * (z + out)) for x, sy, z in (H.sheer(t) for t in np.linspace(0, 0.985, 24))], 0.012, STEEL, CHROME, 4)


def console(q):
    """An open fishing boat: a console under a hard top, seats in front of it and behind it, three big outboards."""
    M = Mesh()
    H = Hull(9.8, 2.9, 0.5, 1.02, 1.5, 1.25, chine=0.84, chy=(-0.02, 0.52), full=2.5, fine=1.75, mid=0.42, flare=0.95)
    sole = 0.40
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=1, rub=(0.045, 0.09, RUBBER, (60, 62, 66)) if q == 0 else None)
    if q == 2:
        H.deck(M, 0, 1, DECK, (205, 205, 200), n=4, m=1, crown=-0.3)
        M.box((-0.1, 2.72, 0), (2.7, 0.1, 2.1), GEL, WHITE, 2)
        M.box((0.1, 1.4, 0), (1.3, 1.1, 1.0), GEL, WHITE)
        for z in (-0.36, 0.36):
            outboard(M, -4.9, z, 2, top=1.5)
        return M
    edge, low = well(M, H, 0.045, 0.985, 0.24, sole, q)
    H.deck(M, 0.985, 1, GEL, n=1, m=1, crown=0)
    if q == 0:
        steelrub(M, H, q)
        strake(H, M, 0.05, 0.12, 0.97, 22, 0.035, 0.05)
        strake(H, M, 0.74, 0.02, 0.92, 20, 0.014, 0.04)
        lettering(H, M, 0.735, 0.80, 0.50, 0.61, 0, 0)
        for g in (1, -1):  # padding along the inside of the covering boards
            M.grid(
                [
                    [(x, y - 0.06, g * (z - 0.001)), (x, y - 0.10, g * (z - 0.07)), (x, y - 0.27, g * (z - 0.07)), (x, y - 0.31, g * (z - 0.001))]
                    for x, y, z in edge[1:-3]
                ],
                VINYL,
                (218, 212, 198),
                flip=g > 0,
            )
    deckware(M, H, q, rods=(0.2, 0.3, 0.42))
    # The stern: a well for the engines, and a bench in front of it.
    M.box((-4.76, sole + 0.50, 0), (0.30, 0.8, 2.68), GEL, WHITE, r=0.04 if q == 0 else 0)
    M.box((-4.99, 0.55, 0), (0.24, 0.5, 2.05), GEL, WHITE, r=0.04 if q == 0 else 0)
    sofa(M, (-4.24, -0.98), (-4.24, 0.98), sole, q, deep=0.56, back=0.34, side=-1, long=0.98)
    for z in (-0.62, 0, 0.62):
        outboard(M, -4.9, z, q, top=1.62, band=DARK)
    if q == 0:
        lid(M, -3.1, sole, 0.0, 1.05, 0.9, 0)
        lid(M, 2.05, sole, 0, 0.5, 0.5, 0)
        louvre(M, (-4.645, 0.62, -0.5), (0, 0, 1.0), (0, 0.22, 0), 4, 0)
    # The bow: a raised floor with cushions round it, a table's foot in the middle, a low rail.
    R = foredeck(M, H, edge, sole, 0.36, 2.35, (222, 220, 212))
    P = [H.sheer(t) for t in np.linspace(0.62, 0.985, 9)]
    rail(M, [(x, y + 0.012, z - 0.1) for x, y, z in P] + [(x, y + 0.012, -(z - 0.1)) for x, y, z in P[::-1]], 0.17, q, 0.015, 2)
    if q == 0:
        inner = lambda z: max(0.0, z - 0.62 if z > 0.66 else 0.04)
        for g in (1, -1):
            M.grid(
                [
                    [
                        (x - 0.02, sole + 0.47, g * inner(z)),
                        (x - 0.02, sole + 0.49, g * max(0.02, z - 0.30)),
                        (x - 0.02, sole + 0.48, g * max(0.02, z - 0.02)),
                    ]
                    for x, y, z in R[:-1]
                ],
                VINYL,
                CREAM,
                flip=g > 0,
            )
            M.grid(
                [[(x - 0.02, sole + 0.36, g * inner(z)), (x - 0.02, sole + 0.47, g * inner(z))] for x, y, z in R[:-1]],
                VINYL,
                (190, 184, 168),
                flip=g < 0,
            )
            x, _, z = R[0]
            cushion(M, (x - 0.01, sole + 0.42, g * (z - 0.32)), (0.1, 0.12, 0.62), 0, CREAM, 0.03)
    # The console: a door in its left side, a seat against its front, and for whoever steers a dash with two screens behind a clear windscreen.
    M.box((0.42, sole + 0.62, 0), (1.05, 1.24, 1.02), GEL, WHITE, r=0.08 if q == 0 else 0, taper=(0.7, 0.9), shift=-0.12)
    M.box((0.0, sole + 1.2, 0), (0.5, 0.12, 0.9), RUBBER, (34, 36, 40), r=0.03 if q == 0 else 0, pitch=-0.35)
    M.box((1.12, sole + 0.27, 0), (0.6, 0.54, 0.96), GEL, WHITE, r=0.05 if q == 0 else 0)
    for z in ((-0.235, 0.235) if q == 0 else (0,)):
        w = 0.465 if q == 0 else 0.94
        cushion(M, (1.13, sole + 0.60, z), (0.58, 0.13, w), q, CREAM, 0.05)
        cushion(M, (0.92, sole + 0.88, z), (0.12, 0.48, w - 0.04), q, CREAM, 0.05, pitch=0.24)
    if q == 0:
        side = (0, 0.03, -1)
        D = [(0.14, sole + 0.1, -0.514), (0.66, sole + 0.1, -0.514), (0.60, sole + 1.0, -0.478), (0.14, sole + 1.0, -0.478)]
        for a, b in zip(D, D[1:] + D[:1]):
            seam(M, a, b, side=side)
        M.box((0.20, sole + 0.60, -0.505), (0.03, 0.10, 0.02), STEEL, CHROME)
        W = [(0.62, sole + 1.24, -0.46), (0.62, sole + 1.24, 0.46), (0.12, sole + 2.2, 0.52), (0.12, sole + 2.2, -0.52)]
        pane(M, *W, CLEAR, (150, 190, 200))
        for g in (1, -1):
            pane(
                M,
                (0.62, sole + 1.24, g * 0.46),
                (0.02, sole + 1.24, g * 0.5),
                (-0.1, sole + 2.0, g * 0.52),
                (0.12, sole + 2.2, g * 0.52),
                CLEAR,
                (150, 190, 200),
            )
            grip(M, (0.52, sole + 0.5, g * 0.50), (0.36, sole + 1.12, g * 0.47), (0, 0, g * 0.07), 0)
        M.tube(
            [(0.63, sole + 1.25, -0.48), (0.12, sole + 2.22, -0.54), (0.12, sole + 2.22, 0.54), (0.63, sole + 1.25, 0.48)], 0.013, STEEL, CHROME, 5
        )
        for z in (0.2, -0.22):
            M.box((-0.02, sole + 1.30, z), (0.05, 0.28, 0.40), RUBBER, BLACK, r=0.012, pitch=-0.35)
            M.box((-0.049, sole + 1.31, z), (0.012, 0.23, 0.35), SCREEN, (60, 150, 220), pitch=-0.35)
        wheel(M, (-0.27, sole + 1.05, -0.06), 0.19, 0, tilt=0.62)
        M.box((-0.17, sole + 1.25, 0.37), (0.09, 0.07, 0.10), RUBBER, BLACK, r=0.015)
        for z in (0.35, 0.39):
            M.tube([(-0.17, sole + 1.27, z), (-0.24, sole + 1.40, z)], 0.009, STEEL, CHROME, 4, caps=True)
        M.ball((0.12, sole + 1.36, 0), 0.045, RUBBER, BLACK, n=8, m=4)  # the compass
    # Two seats on a locker, with a bar for the feet and one to hold on to behind them.
    M.box((-1.18, sole + 0.42, 0), (0.56, 0.84, 1.12), GEL, WHITE, r=0.05 if q == 0 else 0)
    for z in (-0.30, 0.30):
        seat(M, (-1.12, sole + 0.98, z), q, w=0.54, high=0.56, post=False)
    if q == 0:
        M.tube([(-0.80, sole + 0.30, -0.48), (-0.80, sole + 0.30, 0.48)], 0.018, STEEL, CHROME, 6)
        M.tube(
            [(-1.46, sole + 0.84, -0.50), (-1.56, sole + 1.30, -0.50), (-1.56, sole + 1.30, 0.50), (-1.46, sole + 0.84, 0.50)],
            0.016,
            STEEL,
            CHROME,
            6,
        )
        for z in (-0.27, 0.27):
            seam(M, (-0.899, sole + 0.12, z - 0.22), (-0.899, sole + 0.12, z + 0.22), side=(1, 0, 0))
            seam(M, (-0.899, sole + 0.72, z - 0.22), (-0.899, sole + 0.72, z + 0.22), side=(1, 0, 0))
        M.box((-2.62, sole + 0.18, -0.62), (0.70, 0.34, 0.42), GEL, (226, 228, 226), r=0.03)
        M.box((-2.62, sole + 0.385, -0.62), (0.72, 0.08, 0.44), GEL, (44, 108, 148), r=0.03)  # a cool box
        M.box((-1.545, sole + 1.10, -0.28), (0.03, 0.44, 0.34), CLOTH, (222, 112, 88), r=0.012)
        coil(M, (-3.75, sole, 0.72), 0.17, 0)  # a towel over the bar, a rope
    # The hard top on four bent legs, with an electronics box under it, rod holders behind and aerials.
    top = 2.62
    plan = rounded(-1.76, 1.12, 1.07, 0.30, 4 if q == 0 else 1)
    M.slab(plan, top, top + 0.1, GEL, WHITE, 2, r=0.035 if q == 0 else 0, lift=lambda x, z: 0.06 * (1 - (z / 1.06) ** 2) - 0.012 * x)
    legs = (
        ((0.72, sole, 0.62), (0.42, sole + 1.3, 0.62), (0.5, top + 0.03, 0.84)),
        ((-1.02, sole, 0.64), (-1.0, sole + 1.35, 0.64), (-1.25, top + 0.03, 0.84)),
    )
    for g in (1, -1):
        for leg in legs:
            M.tube([(x, y, g * z) for x, y, z in curve(leg, 6 if q == 0 else 2)], 0.027, STEEL, CHROME, 7 if q == 0 else 3)
        if q == 0:
            M.tube([(0.45, sole + 1.72, g * 0.66), (-1.06, sole + 1.72, g * 0.68)], 0.018, n=5)
            M.tube([(0.5, top - 0.02, g * 0.84), (-1.25, top - 0.02, g * 0.84)], 0.018, n=5)
    if q == 0:
        for z in (-0.7, -0.35, 0, 0.35, 0.7):
            M.tube([(-1.8, top - 0.1, z), (-1.93, top + 0.24, z)], 0.028, STEEL, CHROME, 7)
        M.box((-0.35, top - 0.13, 0), (0.7, 0.16, 0.9), GEL, WHITE, r=0.04)
        dome(M, (-0.3, top + 0.24, 0), 0.27, 0)
        lamp(M, (0.3, top - 0.07, 0.5), 0.06, (255, 240, 210))
        lamp(M, (-1.4, top - 0.03, -0.5), 0.06, (255, 240, 210))
        for z in (-0.7, 0.35, 0.7):  # fishing rods, each with its reel
            M.tube([(-1.87, top + 0.06, z), (-2.35, top + 1.3, z), (-2.75, top + 2.1, z)], [0.012, 0.008, 0.003], RUBBER, (30, 60, 90), 3)
            M.tube([(-1.98, top + 0.30, z - 0.045), (-1.98, top + 0.30, z + 0.045)], 0.045, STEEL, (190, 160, 90), 7, caps=True)
    whip(M, (-0.9, top + 0.1, 0.85), 2.4)
    whip(M, (-0.9, top + 0.1, -0.85), 2.4)
    M.tube([(-0.9, top + 0.1, 0), (-0.9, top + 0.6, 0)], 0.014, n=4)
    lamp(M, (-0.9, top + 0.63, 0), 0.05, PALE)
    return M


def bitt(M, x, y, q, high=0.70, wide=0.22):
    """The post that something is towed by: two uprights and a bar across."""
    if q == 2:
        return
    n = 9 if q == 0 else 4
    for g in (1, -1):
        M.tube([(x, y, g * wide), (x, y + high, g * wide)], 0.05, STEEL, (120, 124, 128), n, caps=True)
    M.tube([(x, y + high * 0.72, -wide - 0.20), (x, y + high * 0.72, wide + 0.20)], 0.042, STEEL, (120, 124, 128), n, caps=True)


def collar(M, H, q, r=0.15, col=(52, 55, 60), drop=0.08):
    """A fat roll of foam along the sheer, held by straps."""
    for g in (1, -1):
        P = [(x, y - drop, g * z) for x, y, z in (H.sheer(t) for t in np.linspace(0, 1, [22, 7, 4][q]))]
        M.tube(P, r, RUBBER, col, [10, 5, 3][q], caps=True)
        if q == 0:
            for t in (0.12, 0.25, 0.38, 0.51, 0.64, 0.76, 0.87):
                a, b = H.sheer(t - 0.003), H.sheer(t + 0.003)
                M.tube([(x, y - drop, g * z) for x, y, z in (a, b)], r + 0.008, RUBBER, (24, 26, 29), 10)


def patrol(q):
    """The patrol boat: a closed wheelhouse whose windscreen leans forward, a foam roll round the hull, blue lamps on the roof, two outboards."""
    M = Mesh()
    H = Hull(9.8, 2.9, 0.5, 1.02, 1.5, 1.25, chine=0.84, chy=(-0.02, 0.52), full=2.5, fine=1.75, mid=0.42, flare=0.95)
    sole = 0.40
    G = (216, 220, 223)
    LINER = (92, 97, 102)
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=1)
    if q == 2:
        H.deck(M, 0, 1, DECK, (205, 205, 200), n=4, m=1, crown=-0.3)
        M.box((0.2, 1.95, 0), (2.9, 1.3, 1.9), GEL, G, taper=(1.02, 0.88))
        M.box((0.25, 1.98, 0), (2.9, 0.62, 1.94), GLASS, (16, 20, 26), taper=(1.03, 0.92))
        for z in (-0.36, 0.36):
            outboard(M, -4.9, z, 2, (38, 40, 44), top=1.5)
        return M
    edge, low = well(M, H, 0.045, 0.985, 0.24, sole, q)
    H.deck(M, 0.985, 1, GEL, n=1, m=1, crown=0)
    foredeck(M, H, edge, sole, 0.36, 2.35, (150, 154, 156))
    deckware(M, H, q, (0.1, 0.55, 0.86))
    collar(M, H, q)
    NAVY2, SKY = (20, 44, 92), (92, 150, 186)
    slash(H, M, 0.60, 0.085, 0.10, GEL, NAVY2, n=6 if q == 0 else 1)
    slash(H, M, 0.705, 0.022, 0.10, GEL, SKY, n=6 if q == 0 else 1)
    lettering(H, M, 0.115, 0.275, 0.34, 0.70, 1, 0, n=6, out=0.007 if q == 0 else 0.02)
    if q == 0:
        strake(H, M, 0.05, 0.12, 0.97, 22, 0.035, 0.05)
    # The wheelhouse, right half: a door, two side windows, a quarter pane and half of the windscreen; behind, an open doorway between two windows.
    sill, head = 1.50, 2.40
    S = Mesh()
    W = (GEL, G, 0)
    k = dict(q=q, wall=W)
    lo = [(-1.35, sole, 1.0), (-0.50, sole, 1.0), (0.90, sole, 1.0), (1.50, sole, 0.60), (1.54, sole, 0)]
    mi = [(-1.35, sill, 0.98), (-0.50, sill, 0.98), (0.92, sill, 0.98), (1.42, sill, 0.60), (1.46, sill, 0)]
    hi = [(-1.30, head, 0.91), (-0.46, head, 0.91), (1.08, head, 0.91), (1.64, head, 0.55), (1.68, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi):
        wall(S, a, b, c, d, *W)
    for i, e in enumerate(((0.17, 0.10, 0.08, 0.10), (0.06, 0.09, 0.06, 0.10), (0.05, 0.045, 0.06, 0.10), (0.05, 0.028, 0.06, 0.10))):
        window(S, mi[i], mi[i + 1], hi[i + 1], hi[i], e, r=(0.10, 0.10, 0.06, 0.06)[i], **k)
    x = -1.35
    wall(S, (x, sole, 0.36), (x, sole, 1.0), (x, 1.30, 0.985), (x, 1.30, 0.36), *W)
    window(S, (x, 1.30, 0.36), (x, 1.30, 0.985), (-1.30, head, 0.91), (-1.30, head, 0.36), (0.08, 0.10, 0.08, 0.14), r=0.08, **k)
    wall(S, (-1.302, 2.20, 0), (-1.302, 2.20, 0.36), (-1.30, head, 0.36), (-1.30, head, 0), *W)
    if q == 0:
        for a, b in (((-1.24, sole + 0.72, 1.0), (-1.24, sill, 0.982)), ((-0.52, sole + 0.72, 1.0), (-0.52, sill, 0.982))):
            seam(S, a, b, side=(0, 0.02, 1), w=0.012)
        grip(S, (-1.36, 1.05, 0.985), (-1.33, 1.95, 0.95), (-0.07, 0, 0.03), 0, 0.016)
        S.box((-1.12, sill - 0.13, 1.0), (0.13, 0.03, 0.03), RUBBER, BLACK, r=0.01)
        rail(S, [(-1.15, 2.50, 0.93), (-0.1, 2.50, 0.95), (0.95, 2.50, 0.95)], 0.09, 0, 0.015)
        S.tube([(1.47, sill + 0.04, 0.30), (1.62, sill + 0.55, 0.16)], 0.009, RUBBER, BLACK, 4)
        S.box((1.625, sill + 0.58, 0.155), (0.02, 0.56, 0.03), RUBBER, BLACK, pitch=-0.24)  # a wiper
    M.both(S)
    roof = rounded(-1.58, 1.94, 1.05, 0.30, 4 if q == 0 else 1)
    M.slab(roof, head, head + 0.11, GEL, G, 0, r=0.04 if q == 0 else 0, under=(GEL, LINER, 0))
    for g in (1, -1):  # the word under the side windows, read from the left to the right on both sides
        a, b = (-0.42, 0.72) if g > 0 else (0.72, -0.42)
        sign(M, (a, 1.235, g * 0.995), (b, 1.235, g * 0.995), (b, 1.465, g * 0.984), (a, 1.465, g * 0.984), 1, 0)
    # Inside: a dash with three screens, the wheel, two seats.
    M.box((1.06, sole + 0.52, 0), (0.62, 1.04, 1.70), GEL, LINER, r=0.05 if q == 0 else 0)
    M.box((0.86, 1.47, 0), (0.46, 0.10, 1.62), RUBBER, (30, 32, 35), r=0.03 if q == 0 else 0, pitch=-0.2)
    for z in (-0.42, 0.42):
        seat(M, (-0.42, sole + 0.74, z), q, (54, 58, 64), w=0.50, high=0.66, foot=sole)
    if q == 0:
        for z in (-0.52, -0.04, 0.44):
            M.box((0.80, 1.62, z), (0.05, 0.24, 0.38), RUBBER, BLACK, r=0.012, pitch=-0.2)
            M.box((0.773, 1.622, z), (0.012, 0.19, 0.33), SCREEN, (60, 150, 220), pitch=-0.2)
        wheel(M, (0.58, 1.34, 0.42), 0.18, 0, tilt=0.7)
    # On the roof: the bar with the blue lamps, radar, a lamp to search with, a loudhailer, aerials, the white lamp on its post.
    M.box((-0.35, 2.62, 0), (0.26, 0.10, 1.36), RUBBER, BLACK, r=0.03 if q == 0 else 0)
    for i in range(8):
        M.box((-0.35, 2.70, -0.56 + i * 0.16), (0.22, 0.10, 0.145), LAMP, (30, 80, 255), 1, r=0.03 if q == 0 else 0)
    dome(M, (0.52, 2.66, 0), 0.28, q)
    searchlight(M, (1.48, 2.51, 0.56), q, 0.2)
    loudhailer(M, (1.42, 2.51, -0.55), q)
    whip(M, (-1.2, 2.51, 0.8), 1.9)
    whip(M, (-1.2, 2.51, -0.8), 1.9)
    M.tube([(-1.1, 2.51, 0), (-1.1, 3.2, 0)], 0.022, n=5 if q == 0 else 3)
    lamp(M, (-1.1, 3.24, 0), 0.06, PALE)
    if q == 0:
        M.tube([(-1.1, 2.98, -0.34), (-1.1, 2.98, 0.34)], 0.014, STEEL, CHROME, 5)
        for z in (-0.34, 0.34):
            M.tube([(-1.1, 2.98, z), (-1.1, 3.05, z)], 0.035, GEL, WHITE, 7, caps=True)
        hoop(M, (-1.41, 1.02, -0.68), 0.24, 0.055, 'x', CLOTH, (244, 92, 22), 0)
        M.tube([(-1.42, 0.60, 0.66), (-1.42, 0.98, 0.66)], 0.06, GEL, (190, 26, 22), 8, caps=True)  # a life ring, a fire extinguisher
    # The after deck: a locker to sit on, the towing post with its rope, the well for the engines.
    M.box((-2.72, sole + 0.23, 0), (0.62, 0.46, 1.56), GEL, G, r=0.04 if q == 0 else 0)
    cushion(M, (-2.72, sole + 0.50, 0), (0.60, 0.10, 1.52), q, (56, 60, 66))
    bitt(M, -3.62, sole, q)
    coil(M, (-3.55, sole, 0.78), 0.20, q, turns=4)
    M.box((-4.76, sole + 0.50, 0), (0.30, 0.8, 2.68), GEL, G, r=0.04 if q == 0 else 0)
    M.box((-4.45, sole + 0.02, 0), (0.5, 0.04, 2.36), DECK, (150, 154, 156))
    for z in (-0.38, 0.38):
        outboard(M, -4.92, z, q, (38, 40, 44), top=1.55, s=1.06, tint=0, band=(200, 204, 208))
    return M


def grey(q):
    """Linwood's boat, a good deal older: grey paint gone dull, thick black rubber round it, an upright wheelhouse that is open behind, one blue lamp that turns, water jets
    instead of outboards."""
    M = Mesh()
    H = Hull(9.8, 3.0, 0.5, 1.04, 1.52, 1.1, chine=0.87, chy=(-0.02, 0.46), full=2.7, fine=1.9, mid=0.44, flare=0.8)
    sole = 0.40
    OLD, LINER = (198, 200, 194), (120, 124, 120)
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=4)
    if q == 2:
        H.deck(M, 0, 1, DECK, (150, 154, 150), n=4, m=1, crown=-0.3)
        M.box((-0.1, 1.95, 0), (2.6, 1.3, 1.8), GEL, OLD, taper=(0.95, 0.92))
        M.box((0.02, 2.02, 0), (2.42, 0.6, 1.84), GLASS, (16, 20, 26), taper=(0.95, 0.94))
        return M
    floor = (DECK, (138, 142, 138))
    edge, low = well(M, H, 0.045, 0.985, 0.24, sole, q, floor=floor, inside=(GEL, (178, 181, 176), 0))
    H.deck(M, 0.985, 1, GEL, OLD, n=1, m=1, crown=0)
    foredeck(M, H, edge, sole, 0.36, 2.35, (138, 142, 138))
    deckware(M, H, q, (0.08, 0.5, 0.86))
    for g in (1, -1):  # two rails of black rubber
        for y, r in ((-0.07, 0.085), (-0.40, 0.055)):
            P = [H.sheer(t) for t in np.linspace(0, 1 if r > 0.06 else 0.9, [20, 7][q])]
            M.tube(
                [(x, sy + y, g * ((z if r > 0.06 else H.z_at(x, sy + y)) + 0.01)) for x, sy, z in P],
                r,
                RUBBER,
                (34, 36, 38),
                8 if q == 0 else 4,
                caps=True,
            )
    lettering(H, M, 0.36, 0.53, 0.30, 0.60, 1, 1, n=6, out=0.007 if q == 0 else 0.02)
    # The wheelhouse, right half. The windows are small and stand upright, with wide frames.
    sill, head = 1.56, 2.42
    S = Mesh()
    W = (GEL, OLD, 0)
    k = dict(q=q, wall=W, r=0.07, seal=0.034)
    lo = [(-1.30, sole, 0.96), (-0.15, sole, 0.96), (0.78, sole, 0.96), (1.22, sole, 0.62), (1.24, sole, 0)]
    mi = [(-1.30, sill, 0.95), (-0.15, sill, 0.95), (0.74, sill, 0.95), (1.12, sill, 0.61), (1.14, sill, 0)]
    hi = [(-1.30, head, 0.91), (-0.15, head, 0.91), (0.66, head, 0.91), (1.00, head, 0.58), (1.02, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi):
        wall(S, a, b, c, d, *W)
    for i, e in enumerate(((0.12, 0.07, 0.07, 0.12), (0.07, 0.08, 0.07, 0.12), (0.06, 0.05, 0.07, 0.12), (0.05, 0.04, 0.07, 0.12))):
        window(S, mi[i], mi[i + 1], hi[i + 1], hi[i], e, **k)
    if q == 0:
        rail(S, [(-1.35, 2.54, 0.88), (-0.3, 2.54, 0.90), (0.75, 2.54, 0.90)], 0.10, 0, 0.018, col=(150, 152, 150))
        grip(S, (-1.31, 0.95, 0.97), (-1.31, 1.9, 0.94), (-0.07, 0, 0.02), 0, 0.017, (150, 152, 150))
        S.tube([(1.16, sill + 0.02, 0.34), (1.10, sill + 0.45, 0.18)], 0.010, RUBBER, BLACK, 4)
    M.both(S)
    M.slab(rounded(-1.72, 1.24, 1.00, 0.16, 3 if q == 0 else 1), head, head + 0.12, GEL, OLD, 0, r=0.03 if q == 0 else 0, under=(GEL, LINER, 0))
    M.box((0.86, sole + 0.56, 0), (0.50, 1.12, 1.68), GEL, LINER, r=0.04 if q == 0 else 0)
    for z in (-0.50, 0.50):
        seat(M, (-0.66, sole + 0.74, z), q, (92, 78, 62), w=0.46, high=0.52, arms=False, foot=sole)
    if q == 0:
        wheel(M, (0.44, 1.42, 0), 0.22, 0, tilt=0.9)
        M.box((0.66, 1.60, 0.5), (0.10, 0.22, 0.30), RUBBER, BLACK, r=0.02)
        M.box((0.607, 1.605, 0.5), (0.012, 0.16, 0.22), SCREEN, (70, 190, 110))
        M.box((0.70, 1.60, -0.45), (0.16, 0.14, 0.24), RUBBER, BLACK, r=0.02)
    # On the roof: the one blue lamp on a post, an old radar with a bar that would turn, two long aerials, a big lamp, the white one on the mast.
    n = 10 if q == 0 else 5
    M.tube([(0.35, 2.53, 0), (0.35, 3.32, 0)], 0.028, STEEL, (150, 152, 150), n)
    M.tube([(0.35, 3.30, 0), (0.35, 3.35, 0)], 0.10, RUBBER, BLACK, n, caps=True)
    M.tube([(0.35, 3.35, 0), (0.35, 3.49, 0)], 0.085, LAMP, (30, 80, 255), n, 2, caps=True)
    M.tube([(-0.5, 2.53, 0), (-0.5, 3.5, 0)], 0.032, STEEL, (150, 152, 150), 6 if q == 0 else 3)
    lamp(M, (-0.5, 3.55, 0), 0.06, PALE)
    M.box((-0.5, 3.04, 0), (0.24, 0.16, 0.26), GEL, OLD, r=0.04 if q == 0 else 0)
    M.box((-0.5, 3.17, 0), (0.10, 0.10, 1.15), GEL, (222, 222, 214), yaw=0.5, r=0.03 if q == 0 else 0)
    whip(M, (-1.3, 2.53, 0.78), 2.6, lean=-0.1)
    whip(M, (-1.3, 2.53, -0.78), 2.6, lean=-0.1)
    searchlight(M, (0.95, 2.54, -0.55), q, -0.1)
    loudhailer(M, (0.95, 2.54, 0.5), q)
    # The after deck: a box over the engine to sit on, slots to let it breathe, the towing post, the jets.
    M.box((-3.05, sole + 0.22, 0), (1.46, 0.44, 1.56), GEL, (150, 154, 150), r=0.03 if q == 0 else 0)
    bitt(M, -4.15, sole, q, 0.74)
    M.box((-4.76, sole + 0.46, 0), (0.28, 0.72, 2.80), GEL, OLD, r=0.04 if q == 0 else 0)
    jets(M, -4.9, 0.28, q)
    if q == 0:
        lid(M, -3.05, sole + 0.44, 0, 1.2, 1.3, 0)
        louvre(M, (-2.318, sole + 0.12, -0.45), (0, 0, 0.9), (0, 0.20, 0), 4, 0)
        coil(M, (-4.05, sole, 0.84), 0.20, 0, (150, 140, 118), 4)
        hoop(M, (-1.52, 1.02, 0.965), 0.24, 0.055, 'z', CLOTH, (206, 98, 50), 0)
    return M


def tow(q):
    """The tow boat: broad and low, a small house behind the middle, an open deck in front of it with a winch, old tyres along its sides, an amber lamp on a short mast."""
    M = Mesh()
    H = Hull(9.8, 3.3, 0.55, 0.88, 1.34, 0.75, chine=0.90, chy=(-0.02, 0.42), full=3.4, fine=2.4, mid=0.5, flare=0.5)
    sole = 0.58
    HOUSE = (226, 224, 214)
    IRON = (70, 74, 76)
    H.build(M, [24, 9, 5][q], [5, 2, 1][q], [2, 1, 1][q], tint=1)
    if q == 2:
        H.deck(M, 0, 1, DECK, (120, 118, 110), n=4, m=1, crown=-0.1)
        M.box((-1.45, 1.66, 0), (1.8, 1.9, 1.6), GEL, HOUSE)
        M.box((-1.45, 2.06, 0), (1.84, 0.55, 1.64), GLASS, (16, 20, 26))
        M.box((-1.45, 2.62, 0), (2.1, 0.1, 1.8), GEL, WHITE, 2)
        return M
    edge, low = well(M, H, 0.03, 0.955, 0.16, sole, q, floor=(DECK, (118, 116, 108)), inside=(GEL, (96, 104, 100), 0))
    H.deck(M, 0.955, 1, GEL, (96, 104, 100), n=1, m=1, crown=0)
    deckware(M, H, q, (0.08, 0.46, 0.8))
    if q == 0:
        lettering(H, M, 0.70, 0.765, 0.46, 0.58, 0, 1)
    for g in (1, -1):  # a rubber roll along the sheer that grows thick at the bow, and tyres
        T = np.linspace(0, 1, [18, 7][q])
        M.tube(
            [(x, y - 0.07, g * z) for x, y, z in (H.sheer(t) for t in T)],
            [0.075 + 0.085 * sstep(0.72, 0.9, t) for t in T],
            RUBBER,
            (30, 32, 34),
            9 if q == 0 else 4,
            caps=True,
        )
        for t in (0.16, 0.37, 0.58):
            x, y, z = H.sheer(t)
            hoop(M, (x, y - 0.34, g * (H.z_at(x, y - 0.34) + 0.10)), 0.24, 0.10, 'z', RUBBER, (26, 27, 29), q, n=12, m=6)
    if q == 0:
        for g in (1, -1):
            M.box((4.52, 0.92, g * 0.42), (0.26, 0.86, 0.30), RUBBER, (32, 34, 36), r=0.05)  # what it pushes with
    M.box((-4.74, 0.70, 0), (0.32, 0.34, 3.06), GEL, (96, 104, 100), r=0.04 if q == 0 else 0)
    M.tube([(-4.80, 0.92, -0.7), (-4.80, 0.92, 0.7)], 0.055, STEEL, (150, 152, 150), 9 if q == 0 else 4, caps=True)
    # The house, right half, with a window on each side and a doorway behind.
    sill, head = 1.62, 2.46
    S = Mesh()
    W = (GEL, HOUSE, 0)
    k = dict(q=q, wall=W, r=0.07, seal=0.03)
    x0, x1 = -2.36, -0.58
    lo = [(x0, sole, 0.80), (x1, sole, 0.80), (x1 + 0.06, sole, 0)]
    mi = [(x0, sill, 0.80), (x1, sill, 0.80), (x1 + 0.06, sill, 0)]
    hi = [(x0, head, 0.77), (x1 - 0.06, head, 0.77), (x1, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi):
        wall(S, a, b, c, d, *W)
    window(S, mi[0], mi[1], hi[1], hi[0], (0.30, 0.16, 0.06, 0.14), **k)
    window(S, mi[1], mi[2], hi[2], hi[1], (0.08, 0.035, 0.06, 0.14), **k)
    wall(S, (x0, sole, 0.34), (x0, sole, 0.80), (x0, head, 0.77), (x0, head, 0.34), *W)
    wall(S, (x0, 2.22, 0), (x0, 2.22, 0.34), (x0, head, 0.34), (x0, head, 0), *W)
    S.box(((x0 + x1) / 2, 1.42, 0.806), (x1 - x0, 0.14, 0.012), GEL, WHITE, 2)  # a yellow band
    if q == 0:
        rail(S, [(x0 + 0.05, 2.56, 0.78), (-1.45, 2.56, 0.80), (x1 - 0.1, 2.56, 0.80)], 0.09, 0, 0.017, col=(150, 152, 150))
        grip(S, (x0 - 0.005, 1.1, 0.74), (x0 - 0.005, 1.95, 0.72), (-0.07, 0, 0), 0, 0.017, (150, 152, 150))
    M.both(S)
    M.slab(
        rounded(-2.60, -0.34, 0.92, 0.12, 3 if q == 0 else 1),
        head,
        head + 0.10,
        GEL,
        WHITE,
        2,
        r=0.03 if q == 0 else 0,
        under=(GEL, (150, 152, 148), 0),
    )
    M.box((-0.86, sole + 0.52, 0), (0.44, 1.04, 1.46), GEL, (110, 114, 112), r=0.03 if q == 0 else 0)
    seat(M, (-2.02, sole + 0.74, 0), q, (60, 58, 54), w=0.48, high=0.5, foot=sole)
    if q == 0:
        wheel(M, (-1.18, 1.52, 0), 0.20, 0, tilt=0.8)
        M.box((-0.94, 1.70, -0.40), (0.05, 0.20, 0.30), RUBBER, BLACK, r=0.012)
        M.box((-0.968, 1.70, -0.40), (0.012, 0.15, 0.25), SCREEN, (60, 150, 220))
    # The mast with its amber lamp, an exhaust, a lamp over the after deck.
    n = 10 if q == 0 else 5
    iron = (150, 152, 150)
    M.tube([(-1.6, 2.55, 0), (-1.6, 3.96, 0)], 0.035, STEEL, iron, 7 if q == 0 else 3)
    M.tube([(-1.6, 3.94, 0), (-1.6, 3.98, 0)], 0.11, RUBBER, BLACK, n, caps=True)
    M.tube([(-1.6, 3.98, 0), (-1.6, 4.13, 0)], 0.09, LAMP, (255, 150, 20), n, 3, caps=True)
    M.tube([(-2.18, 1.2, 0.62), (-2.18, 3.0, 0.62), (-2.32, 3.12, 0.62)], 0.055, STEEL, (60, 56, 52), n, caps=True)
    M.tube([(-2.5, 2.52, 0), (-2.68, 2.96, 0)], 0.02, STEEL, iron, 5 if q == 0 else 3)
    lamp(M, (-2.7, 3.0, 0), 0.09, (255, 226, 180))
    whip(M, (-2.3, 2.55, -0.7), 2.2)
    if q == 0:
        M.tube([(-1.6, 3.45, -0.42), (-1.6, 3.45, 0.42)], 0.016, STEEL, iron, 5)
        M.tube([(-1.6, 3.94, 0), (-0.5, 2.56, 0)], 0.008, STEEL, iron, 3)
        M.box((-1.6, 3.10, 0), (0.2, 0.14, 0.2), GEL, WHITE, r=0.03)
        M.box((-1.6, 3.22, 0), (0.09, 0.09, 0.9), GEL, WHITE, r=0.03, yaw=0.7)
    # The fore deck: a winch with its rope, a crate, ropes. Behind the house the towing post.
    drum = [(0.55, sole + 0.34, z) for z in (-0.34, -0.33, 0.33, 0.34)]
    M.tube([drum[0], drum[1]], 0.27, STEEL, IRON, n + 2, caps=True)
    M.tube([drum[2], drum[3]], 0.27, STEEL, IRON, n + 2, caps=True)
    M.tube([drum[1], drum[2]], 0.19, CLOTH, (196, 186, 150), n + 2)
    for g in (1, -1):
        M.box((0.55, sole + 0.19, g * 0.42), (0.34, 0.38, 0.07), GEL, WHITE, 2)
    M.box((0.55, sole + 0.26, -0.66), (0.36, 0.42, 0.36), GEL, IRON, r=0.03 if q == 0 else 0)
    M.box((2.65, sole + 0.20, -0.62), (0.70, 0.40, 0.52), GEL, (176, 120, 30), r=0.02 if q == 0 else 0)
    coil(M, (2.9, sole, 0.55), 0.30, q, (196, 186, 150), 5)
    coil(M, (3.0, sole + 0.1, 0.50), 0.24, q, (170, 160, 128), 3)
    bitt(M, -3.55, sole, q, 0.82, 0.26)
    coil(M, (-4.2, sole, 0.7), 0.26, q, (196, 186, 150), 5)
    if q == 0:
        for g in (1, -1):
            P = [H.sheer(t) for t in np.linspace(0.66, 0.93, 5)]
            rail(M, [(x, y + 0.012, g * (z - 0.08)) for x, y, z in P], 0.46, 0, 0.018, 2, (196, 150, 20), mid=True)
    return M


def indoors(M):
    """Marks what stands in a cabin, so that at night it is lit by the lamps in there."""
    M.m = [(m, r, g, b, INDOORS) if t == 0 and m in (GEL, VINYL, TEAK, DECK, RUBBER, CLOTH) else (m, r, g, b, t) for m, r, g, b, t in M.m]
    return M


def cruiser(q):
    """The white cruiser of 16 m: a long fore deck with a sunbed, a saloon behind one sweep of dark glass that can be seen into, an open cockpit with sofas, a teak platform
    behind."""
    M = Mesh()
    H = Hull(15.2, 4.6, 0.8, 1.5, 2.35, 2.3, chine=0.86, chy=(-0.02, 0.46), full=2.7, fine=1.8, mid=0.36, flare=0.75, sag=0.06)
    sole = 1.02
    CREAM2, OAK = (226, 220, 206), (150, 112, 74)
    H.build(M, [32, 12, 5][q], [7, 3, 2][q], [2, 1, 1][q], tint=1, rub=(0.05, 0.08, STEEL, CHROME) if q == 0 else None)
    if q == 2:
        H.deck(M, 0.0, 1, GEL, WHITE, n=5, m=1, crown=0.12)
        M.box((-0.9, 2.5, 0), (6.6, 1.5, 3.3), GLASS, (16, 21, 27), taper=(0.62, 0.8), shift=-0.4)
        M.box((-2.0, 3.3, 0), (5.0, 0.14, 3.0), GEL, WHITE, 0)
        M.box((-8, 0.42, 0), (1.3, 0.12, 4.0), TEAK, TAN)
        stripe(H, M, 0.5, 0.7, 0.3, 0.8, 3, GLASS, (16, 21, 27))
        return M
    # The hull: a long window in a steel frame, a rail against the spray, a crease under the sheer, slots for the engines to breathe.
    stripe(H, M, 0.50, 0.72, 0.26, 0.80, 20 if q == 0 else 5, GLASS, (14, 19, 25), out=0.026 if q == 0 else 0.03)
    if q == 0:
        stripe(H, M, 0.465, 0.745, 0.25, 0.81, 20, STEEL, (190, 194, 198), out=0.012)
        strake(H, M, 0.06, 0.05, 0.97, 24, 0.05, 0.06)
        strake(H, M, 0.84, 0.02, 0.95, 24, 0.018, 0.05)
        for i in range(4):
            stripe(H, M, 0.56 + i * 0.055, 0.588 + i * 0.055, 0.115, 0.185, 2, RUBBER, (26, 28, 30), out=0.006)
    # The fore deck; behind it the side decks, wide where the saloon stands on them, and the floor of saloon and cockpit.
    tA, tM, tB = 0.003, 0.278, 0.60
    wall(M, (-7.55, sole, -1.76), (-7.55, sole, 1.76), (-7.55, 1.5, 1.76), (-7.55, 1.5, -1.76))
    H.deck(M, tB, 1, GEL, WHITE, n=12 if q == 0 else 4, m=3 if q == 0 else 1, crown=0.17)
    teak = (TEAK, TAN)
    room = (TEAK, OAK, INDOORS)
    e1, _ = well(M, H, tA, tM, 0.42, sole, q, n=8, floor=teak, inside=(GEL, WHITE, 0))
    e2, _ = well(M, H, tM, tB, 0.64, sole, q, n=10, floor=room, inside=(GEL, CREAM2, INDOORS))
    a, b = e1[-1], e2[0]
    for g in (1, -1):
        wall(M, (a[0], sole, g * b[2]), (a[0], sole, g * a[2]), (a[0], a[1], g * a[2]), (a[0], a[1], g * b[2]))
    x, y, z = e2[-1]
    wall(M, (x, sole, -z), (x, sole, z), (x, y + 0.15, z), (x, y + 0.15, -z), GEL, CREAM2, INDOORS)
    # The saloon: a white wall, then dark glass all round to the roof with slim posts between the panes. It is open to the cockpit.
    k = 7 if q == 0 else 3

    def plan(x0, x1, w, nose):
        P = oblong(x0, x1, w, w * 0.98, nose, k, 2.2)
        if q:
            return P
        # Two more points along each of the straight sides: one close to the frame that carries the roof, so that its shade stays there, and one in the middle for a post.
        put = lambda a, b, u: (lerp(a[0], b[0], u), lerp(a[1], b[1], u))
        return [P[0], put(P[0], P[1], 0.07), put(P[0], P[1], 0.5)] + P[1:-1] + [put(P[-1], P[-2], 0.5), put(P[-1], P[-2], 0.07), P[-1]]

    low, sill, head = plan(-3.4, 3.7, 1.74, 2.7), plan(-3.4, 3.05, 1.64, 2.55), plan(-3.5, 1.0, 1.43, 1.65)
    y1, y2 = 2.40, 3.27
    deck = (
        lambda x, z: (H.sheer_y((x + 7.6) / 15.2) + 0.01 + (0.17 * (1 - (z / max(0.3, H.sheer((x + 7.6) / 15.2)[2])) ** 2) if x > 1.55 else 0)) - 0.02
    )
    rows = lambda p, y: [(x, y(x, z) if callable(y) else y, z) for x, z in p]
    A, B, C = rows(low, deck), rows(sill, y1), rows(head, y2)
    n = len(A)
    M.grid([A, B], GEL, WHITE)
    M.grid([[(x - 0.015, y, z * 0.985) for x, y, z in A], [(x - 0.015, y, z * 0.985) for x, y, z in B]], GEL, CREAM2, INDOORS)
    M.grid([B, C], CLEAR, SMOKE, 3, double=True)
    for i in (0, 2, 3, 6, 9) if q == 0 else (0, 1, 2):  # the posts: behind, two along the side, one at the corner, one in the windscreen
        for j in (i, n - 1 - i):
            M.tube([B[j], C[j]], 0.055 if i == 0 else 0.036, GEL, WHITE, 7 if q == 0 else 3)
    if q == 0:
        M.tube(B, 0.022, RUBBER, (24, 26, 28), 5)
        M.tube(C, 0.03, RUBBER, (24, 26, 28), 5)
        for z in (-0.5, 0.5):
            M.tube([(2.66, 2.47, z), (1.72, 2.93, z + 0.3)], 0.012, RUBBER, BLACK, 4)
            M.tube([(1.95, 2.83, z - 0.02), (1.50, 3.05, z + 0.62)], 0.014, RUBBER, BLACK, 4)
    # The roof with a glass panel in it. Its underside is lined, with small lamps.
    roof = oblong(-4.75, 1.32, 1.64, 1.56, 1.55, 7 if q == 0 else 3, 2.3)
    bend = lambda x, z: 0.1 * (1 - (z / 1.6) ** 2) - 0.012 * (x + 1) ** 2
    M.slab(roof, 3.26, 3.40, GEL, WHITE, 0, r=0.055 if q == 0 else 0, lift=bend, under=(GEL, CREAM2, INDOORS))
    M.box((-1.4, 3.485, 0), (2.4, 0.05, 1.7), GLASS, (22, 28, 34), r=0.02 if q == 0 else 0)
    for x in ((-4.2, -3.0, -1.9, -0.8, 0.2) if q == 0 else (-4.2, -1.4)):
        for z in (-0.7, 0.7):
            lamp(M, (x, 3.255 + bend(x, z), z), 0.055, (255, 226, 180))
    # What carries the roof behind: on each side a raked frame with an opening in it.
    S = Mesh()
    p = [(-4.85, 1.62, 1.90), (-3.42, 1.62, 1.90), (-3.22, 3.30, 1.54), (-4.55, 3.30, 1.54)]
    inner = [(x, y, z - 0.10) for x, y, z in p]
    W = (GEL, WHITE, 0)
    window(S, *p, (0.26, 0.30, 0.30, 0.26), q, r=0.12, wall=W, seal=0.02)
    window(S, inner[1], inner[0], inner[3], inner[2], (0.30, 0.26, 0.30, 0.26), q, r=0.12, wall=W, seal=0.02)
    for i, j in ((0, 3), (1, 2)):
        wall(S, p[i], inner[i], inner[j], p[j])
    M.both(S)
    # In the saloon: the helm at the right with two seats, a sofa along the left side, a galley along the right one.
    I = Mesh()
    I.slab([(x * 0.97, z * 0.97) for x, z in oblong(0.95, 3.02, 1.60, 1.56, 2.4, 5, 2.2)], 2.34, 2.385, RUBBER, (44, 46, 50))
    I.box((1.02, 1.66, 0.55), (0.55, 1.28, 1.65), GEL, (70, 72, 78), r=0.05 if q == 0 else 0)
    I.box((1.0, 1.55, -0.95), (0.5, 1.06, 1.2), GEL, OAK)
    step = sole + 0.36  # whoever steers stands higher, or he could not see over the bow
    I.box((-0.10, sole + 0.18, 0.55), (1.68, 0.36, 1.34), TEAK, OAK)
    for z in (0.18, 0.92):
        seat(I, (-0.62, step + 0.82, z), q, (214, 206, 190), w=0.54, high=0.64, foot=step)
    sofa(I, (-2.95, -1.30), (-0.35, -1.30), sole, q, (206, 200, 188), side=1, deep=0.62, back=0.44, long=0.86)
    I.box((-2.15, sole + 0.45, 1.33), (1.5, 0.90, 0.56), GEL, OAK, r=0.02 if q == 0 else 0)
    I.box((-2.15, sole + 0.92, 1.33), (1.54, 0.04, 0.60), GEL, (52, 52, 54))
    if q == 0:
        wheel(I, (0.58, step + 0.95, 0.55), 0.20, 0, tilt=0.7)
        I.box((-1.75, sole + 0.60, -0.55), (0.75, 0.04, 0.55), TEAK, OAK, r=0.015)
        I.tube([(-1.75, sole, -0.55), (-1.75, sole + 0.58, -0.55)], 0.035)
        I.tube([(-1.85, sole + 0.94, 1.45), (-1.85, sole + 1.18, 1.45), (-1.85, sole + 1.16, 1.30)], 0.012)
        for z in (0.16, 0.55, 0.94):
            I.box((0.80, 2.40, z), (0.06, 0.24, 0.35), RUBBER, BLACK, r=0.012, pitch=-0.3)
            I.box((0.767, 2.405, z), (0.012, 0.19, 0.30), SCREEN, (60, 150, 220), pitch=-0.3)
    M.join(indoors(I))
    # The cockpit: a sofa across the stern and one along the left side, a teak table, a bar at the right.
    sofa(M, (-6.88, -1.62), (-6.88, 1.05), sole, q, side=-1, deep=0.70, back=0.42, long=0.9)
    sofa(M, (-6.35, -1.50), (-4.55, -1.50), sole, q, side=1, deep=0.62, back=0.42, long=0.9)
    M.box((-5.55, sole + 0.66, -0.28), (1.05, 0.05, 0.72), TEAK, TAN, r=0.02 if q == 0 else 0)
    M.tube([(-5.55, sole, -0.28), (-5.55, sole + 0.64, -0.28)], 0.045)
    M.box((-4.25, sole + 0.46, 1.42), (1.10, 0.92, 0.60), GEL, WHITE, r=0.05 if q == 0 else 0)
    M.box((-4.25, sole + 0.94, 1.42), (1.14, 0.04, 0.64), TEAK, TAN)
    lamp(M, (-4.2, 3.22, 0.7), 0.07, (255, 226, 180))
    lamp(M, (-4.2, 3.22, -0.7), 0.07, (255, 226, 180))
    # The stern: a low wall with a passage at the right, steps, and the platform just over the water.
    M.box((-7.42, sole + 0.42, -0.42), (0.24, 0.84, 3.0), GEL, WHITE, r=0.06 if q == 0 else 0)
    M.slab(
        [(-8.80, 1.62), (-8.62, 1.86), (-7.55, 2.02), (-7.55, -2.02), (-8.62, -1.86), (-8.80, -1.62)],
        0.34,
        0.46,
        GEL,
        WHITE,
        0,
        r=0.035 if q == 0 else 0,
        top=(TEAK, TAN, 0),
    )
    M.box((-7.78, 0.60, 1.50), (0.42, 0.30, 0.72), GEL, WHITE, r=0.04 if q == 0 else 0)
    M.box((-7.66, 0.87, 1.50), (0.22, 0.26, 0.72), GEL, WHITE, r=0.04 if q == 0 else 0)
    if q == 0:
        M.box((-7.78, 0.757, 1.50), (0.36, 0.012, 0.64), TEAK, TAN)
        M.box((-7.66, 1.005, 1.50), (0.18, 0.012, 0.64), TEAK, TAN)
        T = [(-7.605, 0.52, -1.7), (-7.605, 0.52, 0.9), (-7.605, 1.36, 0.9), (-7.605, 1.36, -1.7)]
        for a, b in zip(T, T[1:] + T[:1]):
            seam(M, a, b, side=(-1, 0, 0), w=0.012)
        D = [(-7.605, 1.03, 1.14), (-7.605, 1.03, 1.80), (-7.605, 1.47, 1.80), (-7.605, 1.47, 1.14)]  # the door that the steps lead to
        for a, b in zip(D, D[1:] + D[:1]):
            seam(M, a, b, side=(-1, 0, 0), w=0.012)
        for z in (-1.86, 1.02):
            grip(M, (-7.60, 0.80, z), (-7.60, 1.42, z), (-0.09, 0, 0), 0, 0.018)
        for z in (0.62, 0.94):
            M.tube([(-8.76, 0.44, z), (-8.92, 0.30, z), (-8.92, -0.30, z)], 0.018, STEEL, CHROME, 5)
        for y in (0.18, -0.06):
            M.tube([(-8.92, y, 0.62), (-8.92, y, 0.94)], 0.018, STEEL, CHROME, 5)
        for x in (-4.62, -4.25, -3.88):
            seam(M, (x, sole + 0.12, 1.12), (x, sole + 0.84, 1.12), side=(0, 0, -1))
        for i in range(1, 10):
            seam(M, (-8.72, 0.461, -1.7 + i * 0.34), (-7.6, 0.461, -1.7 + i * 0.34), w=0.006)
    # On the roof: the mast with radar and two domes, aerials, a horn.
    M.box((-3.68, 3.60, 0), (0.62, 0.36, 0.50), GEL, WHITE, r=0.09 if q == 0 else 0, taper=(0.55, 0.7), shift=-0.10)
    M.box((-3.80, 3.80, 0), (0.26, 0.07, 1.55), GEL, WHITE, r=0.03 if q == 0 else 0)
    dome(M, (-3.80, 3.99, 0), 0.33, q)
    whip(M, (-3.9, 3.45, 1.0), 2.6)
    whip(M, (-3.9, 3.45, -1.0), 2.6)
    for z in (-0.66, 0.66):
        M.ball((-3.80, 3.98, z), 0.15, GEL, WHITE, n=10 if q == 0 else 5, m=6 if q == 0 else 3, squash=(1, 1.15, 1))
    M.tube([(-3.95, 3.78, 0), (-3.95, 5.15, 0)], 0.020, n=5 if q == 0 else 3)
    lamp(M, (-3.95, 4.55, 0), 0.07, PALE)
    if q == 0:
        loudhailer(M, (0.55, 3.43, 0.55), 0)
    # Forward: a sunbed with headrests, hatches, the windlass and the anchor, a rail right round.
    for z in ((-0.64, 0, 0.64) if q == 0 else (0,)):
        w = 0.62 if q == 0 else 1.9
        cushion(M, (4.55, 2.43, z), (1.75, 0.15, w), q, CREAM, 0.05, pitch=0.02)
        cushion(M, (3.50, 2.50, z), (0.62, 0.15, w - 0.02), q, (214, 204, 182), 0.055, pitch=-0.42)
    if q == 0:
        M.box((5.95, 2.515, 0), (0.52, 0.05, 0.52), GLASS, (20, 26, 32), r=0.02)
        M.box((5.95, 2.50, 0), (0.60, 0.03, 0.60), STEEL, CHROME, r=0.01)
        M.box((6.95, 2.50, 0), (0.74, 0.06, 0.14), STEEL, CHROME, r=0.015)
        M.tube([(6.55, 2.44, 0), (6.55, 2.62, 0)], 0.075, STEEL, CHROME, 9, caps=True)
        M.tube([(7.30, 2.46, 0), (7.52, 2.26, 0), (7.42, 2.02, 0)], 0.032, STEEL, CHROME, 6)
        M.box((7.36, 2.04, 0), (0.10, 0.05, 0.40), STEEL, CHROME, r=0.02)
        for g in (1, -1):
            for t in (0.08, 0.5, 0.9):
                x, y, z = H.sheer(t)
                cleat(M, (x, y + 0.03, g * (z - 0.17)), 0, 0.34)
    P = [H.sheer(t) for t in np.linspace(0.40, 0.985, 13 if q == 0 else 5)]
    rail(M, [(x, y + 0.015, z - 0.1) for x, y, z in P] + [(x, y + 0.015, -(z - 0.1)) for x, y, z in P[::-1]], 0.56, q, 0.018, 2, mid=True)
    return M


# The strings of lamps of a birthday, hung where src/gfx/boats/looks.ts (STRINGS) has their light.
HUNG = [
    ((7.1, 2.75, 0), (-3.95, 5.1, 0), 0.75, 17),
    ((-3.95, 5.1, 0), (-7.6, 2.0, 0), 0.3, 7),
    ((1.7, 3.5, -1.85), (-5.4, 3.5, -1.95), 0.16, 11),
    ((1.7, 3.5, 1.85), (-5.4, 3.5, 1.95), 0.16, 11),
]


def strings(q):
    """Wires with a bulb every half metre or so, from the bow over the mast to the stern and along both sides of the roof."""
    M = Mesh()
    for a, b, sag, n in HUNG:
        P = [(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) - sag * 4 * i / n * (1 - i / n), lerp(a[2], b[2], i / n)) for i in range(n + 1)]
        if q < 2:
            M.tube(P, 0.009, RUBBER, (30, 30, 32), 3)
        for x, y, z in P:
            M.ball((x, y - 0.03, z), [0.045, 0.055, 0.08][q], LAMP, (255, 206, 130), n=[6, 4, 4][q], m=[4, 2, 2][q])
    return M
