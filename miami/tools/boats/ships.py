# The large ones: two cruise ships, a container ship and a river freighter.
from kit import *
import random


def bays(M, x0, x1, y, z, h, depth, pitch, g, slab=WHITE, side=(222, 224, 226), glass=(120, 160, 170)):
    """One deck of balconies along one side: the slab's edge, the sheets of glass in front, the dark window wall behind and the partitions between."""
    s = lambda v: g * v
    M.add([(x0, y, s(z)), (x1, y, s(z)), (x1, y, s(z - depth)), (x0, y, s(z - depth))], [[0, 1, 2, 3]], DECK, (150, 146, 138))
    M.add([(x0, y - 0.32, s(z)), (x1, y - 0.32, s(z)), (x1, y, s(z)), (x0, y, s(z))], [[0, 1, 2, 3]], GEL, slab)
    M.add(
        [(x0, y - 0.32, s(z)), (x1, y - 0.32, s(z)), (x1, y - 0.32, s(z - depth)), (x0, y - 0.32, s(z - depth))], [[0, 1, 2, 3]], GEL, (205, 206, 204)
    )
    M.add(
        [(x0, y, s(z - depth)), (x1, y, s(z - depth)), (x1, y + h - 0.3, s(z - depth)), (x0, y + h - 0.3, s(z - depth))],
        [[0, 1, 2, 3]],
        CABINS,
        (238, 236, 228),
        1,
        double=True,
    )
    M.add(
        [(x0, y + 0.1, s(z - 0.03)), (x1, y + 0.1, s(z - 0.03)), (x1, y + 1.1, s(z - 0.03)), (x0, y + 1.1, s(z - 0.03))],
        [[0, 1, 2, 3]],
        RAILGLASS,
        glass,
        0,
        True,
    )
    # The partitions stand where the shader thinks one cabin ends and the next begins: at whole multiples of the pitch.
    between = [pitch * i for i in range(int(np.ceil((x0 + 1) / pitch)), int((x1 - 1) // pitch) + 1)]
    for x in [x0, *between, x1]:
        M.add(
            [(x, y, s(z - depth)), (x, y, s(z - 0.1)), (x, y + h - 0.3, s(z - 0.1)), (x, y + h - 0.3, s(z - depth))],
            [[0, 1, 2, 3]],
            GEL,
            side,
            0,
            True,
        )


def lifeboat(M, x, y, z, g, L=11.5):
    R = [(-0.5, 0.1), (-0.46, 0.75), (-0.3, 1), (0.3, 1), (0.44, 0.8), (0.5, 0.1)]
    M.grid(
        [
            [
                (x + a * L, y + (1.45 * sin(t) if sin(t) > 0 else 1.25 * sin(t)) * (0.55 + 0.45 * k), z + g * 0 + 1.9 * cos(t) * k)
                for t in [2 * pi * j / 8 for j in range(8)]
            ]
            for a, k in R
        ],
        GEL,
        (244, 112, 26),
        0,
        loop=True,
    )
    M.grid(
        [
            [(x + a * L, y - 0.1 + (1.28 * sin(t)) * (0.55 + 0.45 * k), z + (1.96 * cos(t)) * k) for t in [pi + pi * j / 6 for j in range(7)]]
            for a, k in R
        ],
        GEL,
        (240, 240, 236),
        0,
        double=False,
    )
    for u in (-0.33, 0.33):
        M.box((x + u * L, y + 1.9, z - g * 0.6), (0.5, 0.5, 3.4), GEL, (236, 236, 232))
        M.box((x + u * L, y + 0.2, z - g * 2.3), (0.5, 3.4, 0.4), GEL, (236, 236, 232))


def counter(M, H, q, top):
    """The stern of a cruise ship: the hull runs on for a few metres behind its square end, round in plan and leaning out over the water, with an open deck on it."""
    w, n = H.sheer(0)[2], [22, 12, 6][q]
    rim = lambda aft, y: [
        (-H.L / 2 - aft * abs(cos(a)) ** 0.55, y, w * np.sign(sin(a)) * abs(sin(a)) ** 0.5) for a in np.linspace(-pi / 2, pi / 2, n + 1)
    ]
    lines = [(-2.5, 0.1), (0.6, 0.5), (2.4, 2.6), (5, 5.0), (9, 7.2), (top, 8.6)] if q < 2 else [(-2.5, 0.1), (2.4, 2.6), (top, 8.6)]
    M.grid([rim(aft, y) for y, aft in lines], HULL, WHITE, 1)
    deck = rim(8.6, top)
    M.add(deck, tri2(deck), DECK, (150, 132, 108))
    if q < 2:
        M.grid([[(x + 0.15, y0, z * 0.99) for x, _, z in deck] for y0 in (top + 0.06, top + 1.15)], RAILGLASS, (120, 160, 170), 0, double=True)
        M.tube([(x + 0.15, top + 1.2, z * 0.99) for x, _, z in deck], 0.05, STEEL, (205, 208, 212), 4 if q == 0 else 3)


def anchor(M, H, g):
    """An anchor drawn up into its pocket, on one side of the bow."""
    s = H.half(0.945, 10, 2)[3:]
    x, y, z = s[5]
    a, b = np.array(s[4]), np.array(s[6])
    up = (b - a) / np.linalg.norm(b - a)
    M.ball((x, y, g * (z - 0.55)), 1.5, RUBBER, (26, 27, 29), n=12, m=6, squash=(1, 1.25, 0.5))
    at = lambda u, v: (x + u + up[0] * v, y + up[1] * v, g * (z + up[2] * v + 0.22))
    M.tube([at(0, -1.0), at(0, 1.1)], 0.16, RUST, (60, 58, 56), 6, caps=True)
    M.tube(
        [at(-0.95, 0.1), at(-0.6, -0.75), at(0, -1.05), at(0.6, -0.75), at(0.95, 0.1)], [0.07, 0.2, 0.24, 0.2, 0.07], RUST, (60, 58, 56), 6, caps=True
    )


def liner(q, L, B, decks, nb):
    """A white cruise ship: a long hull with ports, a gallery of lifeboats, decks of balconies, a stepped front with a wide bridge, glass domes, slides and a raked funnel."""
    M = Mesh()
    f0, d = 15.6, 2.95
    H = Hull(L, B, 8.4, 14.6, 19.5, 17, chine=0.985, chy=(-2.5, 0.05), full=6.0, fine=3.2, mid=0.70, flare=1.5, stern=0.96)
    H.build(M, [34, 14, 7][q], [6, 3, 2][q], [2, 1, 1][q], tint=1, transom=False)
    h = B / 2
    a0, a1 = -L * 0.465, L * 0.30
    D = (18, 24, 31)
    counter(M, H, q, H.sheer_y(0))
    H.deck(M, 0, 1, DECK, (120, 140, 140), n=16 if q == 0 else 6, m=1, crown=0)
    top = f0 + 5.4 + decks * d
    # The rows of windows in the hull and the sweep of colour on the bow are drawn by the shader, straight onto the hull.
    if q == 0:
        for g in (1, -1):
            anchor(M, H, g)
    if q < 2:
        M.add(
            [(a0, f0 - 0.9, h - 3.6), (a0, f0 - 0.9, 3.6 - h), (a0, f0 + 5.2, 3.6 - h), (a0, f0 + 5.2, h - 3.6)],
            [[0, 1, 2, 3]],
            CABINS,
            (225, 225, 220),
            4,
        )  # and behind, over the open deck at the stern
    # the gallery with the lifeboats: set back, dark behind
    y = f0
    ge = a1 - 2  # where the gallery ends, before the bow draws in
    if q < 2:
        for g in (1, -1):
            M.add(
                [(a0, y - 0.9, g * (h - 3.6)), (ge, y - 0.9, g * (h - 3.6)), (ge, y + 5.2, g * (h - 3.6)), (a0, y + 5.2, g * (h - 3.6))],
                [[0, 1, 2, 3]],
                CABINS,
                (225, 225, 220),
                1,
            )
            M.add(
                [(a0, y + 5.1, g * h), (a1 + 4, y + 5.1, g * h), (a1 + 4, y + 5.1, g * (h - 3.6)), (a0, y + 5.1, g * (h - 3.6))],
                [[0, 1, 2, 3]],
                GEL,
                (215, 215, 212),
            )
            # a low wall along its edge with a rail on top, so that the people behind it can be seen from the water; and its end, where the front of the ship begins
            M.add(
                [(a0, y - 0.9, g * (h - 0.1)), (ge, y - 0.9, g * (h - 0.1)), (ge, y - 0.15, g * (h - 0.1)), (a0, y - 0.15, g * (h - 0.1))],
                [[0, 1, 2, 3]],
                GEL,
                WHITE,
                0,
                True,
            )
            if q == 0:
                M.tube([(a0, y + 0.22, g * (h - 0.1)), (ge, y + 0.22, g * (h - 0.1))], 0.05, STEEL, (205, 208, 212), 4)
                for x in np.arange(a0 + 3.5, ge, 7.0):
                    M.box((x, y + 0.02, g * (h - 0.1)), (0.09, 0.4, 0.09), GEL, WHITE)
            M.add(
                [(ge, y - 0.9, g * (h - 0.02)), (ge, y - 0.9, g * (h - 3.6)), (ge, y + 5.2, g * (h - 3.6)), (ge, y + 5.2, g * (h - 0.02))],
                [[0, 1, 2, 3]],
                GEL,
                WHITE,
                0,
                True,
            )
            M.add(
                [(ge, y - 0.9, g * (h - 0.02)), (a1 + 4, y - 0.9, g * (h - 0.25)), (a1 + 4, y + 5.2, g * (h - 0.25)), (ge, y + 5.2, g * (h - 0.02))],
                [[0, 1, 2, 3]],
                GEL,
                WHITE,
                0,
                True,
            )
            for i in range(nb if q == 0 else 0):
                lifeboat(M, lerp(-L * 0.33, L * 0.24, i / (nb - 1)), y + 2.2, g * (h - 1.6), g)
            for i in range(nb if q == 1 else 0):
                x = lerp(-L * 0.33, L * 0.24, i / (nb - 1))
                M.box((x, y + 1.9, g * (h - 1.6)), (10.6, 2.6, 3.2), GEL, (244, 112, 26), taper=(0.8, 0.7))
            for i in range(nb):
                x = lerp(-L * 0.33, L * 0.24, (i - 0.5) / (nb - 1))
                M.box((x, y + 2.1, g * (h - 0.5)), (1.2, 6.2, 0.9), GEL, WHITE)
    else:
        M.box(((a0 + a1) / 2, y + 2.4, 0), (a1 - a0, 5.6, B - 3), GLASS, (60, 52, 46))
    # balcony decks; every few there is a bulge in the outline amidships, and the front steps back
    y = f0 + 5.4
    for k in range(decks):
        x0 = a0 + max(0, k - decks + 4) * 4.2
        x1 = a1 - max(0, k - 2) * 1.5
        w = h - 0.05
        yy = y + k * d
        if q == 0:
            for g in (1, -1):
                cuts = [x0, -L * 0.21, -L * 0.165, L * 0.095, L * 0.13, x1]
                bays(M, cuts[0], cuts[1], yy, w, d, 1.9, 3.1, g)
                bays(M, cuts[2], cuts[3], yy, w + (1.1 if k > 1 else 0), d, 2.6, 3.1, g)
                bays(M, cuts[4], cuts[5], yy, w, d, 1.9, 3.1, g)
        else:
            for g in (1, -1):
                (
                    M.add([(x0, yy, g * w), (x1, yy, g * w), (x1, yy + d, g * w), (x0, yy + d, g * w)], [[0, 1, 2, 3]], CABINS, (238, 238, 234), 3)
                    if q == 1 or k % 99 == 0
                    else None
                )
        # the front, rounded, and the stern, open terraces
        if q < 2:
            P = [(x1 + 5.5 * cos(a) ** 0.8 - k * 0.35, w * sin(a)) for a in [pi / 2 * i / (6 if q == 0 else 3) for i in range(7 if q == 0 else 4)]]
            P = [(x, z) for x, z in P[::-1]] + [(x, -z) for x, z in P[1:]]
            M.add(
                [(x, yy, z) for x, z in P] + [(x - 0.35, yy + d, z) for x, z in P],
                [[i, len(P) + i, len(P) + i + 1, i + 1] for i in range(len(P) - 1)],
                CABINS,
                (238, 238, 234),
                4,
                True,
            )
        if q < 2:
            M.add([(x0, yy, -w), (x0, yy, w), (x0, yy + d, w), (x0, yy + d, -w)], [[0, 1, 2, 3]], CABINS, (238, 238, 234), 4, True)
            M.box((x0 - 1.4, yy - 0.16, 0), (2.8, 0.3, B - 1), GEL, WHITE)
        if q == 0:
            M.add(
                [(x0 - 2.7, yy, -w), (x0 - 2.7, yy, w), (x0 - 2.7, yy + 1.1, w), (x0 - 2.7, yy + 1.1, -w)],
                [[0, 1, 2, 3]],
                RAILGLASS,
                (120, 160, 170),
                0,
                True,
            )
    if q == 0:  # two shafts of glass where the lifts are
        for g in (1, -1):
            for u, v in ((-0.21, -0.165), (0.095, 0.13)):
                M.box((L * (u + v) / 2, (y + top) / 2, g * (h - 1.1)), (L * (v - u), top - y, 2.2), GLASS, D)
                [M.box((L * lerp(u, v, i / 4), (y + top) / 2, g * (h + 0.03)), (0.35, top - y, 0.3), GEL, WHITE) for i in range(5)]
    if q == 2:
        M.box(((a0 + a1) / 2, (y + top) / 2, 0), (a1 - a0, top - y, B - 0.2), CABINS, (238, 238, 234), 3, taper=(0.93, 1), shift=1)
    # lids: every deck closes the one below, seen from far above only: one roof is enough
    ru = [(a0 + 14, h - 0.2), (a1 - 10, h - 0.2), (a1 - 3, h * 0.5), (a1 - 3, -h * 0.5), (a1 - 10, -h + 0.2), (a0 + 14, -h + 0.2)]
    M.slab(ru, top - 0.4, top, GEL, WHITE, 0, top=(DECK, (150, 132, 108), 0))
    # the bridge: a wide dark band that sticks out past the sides
    by = y + (decks - 4) * d
    bx = a1 + 4.4
    M.box((bx - 3, by + d * 0.5, 0), (6, d, B + 7), GEL, WHITE, r=0.3 if q == 0 else 0)
    M.box((bx - 2.9, by + d * 0.62, 0), (6.1, d * 0.42, B + 7.1), GLASS, D)
    # the top: a rim of glass, sheltered pool, domes, funnel, slide, mast
    if q < 2:
        for g in (1, -1):
            M.add(
                [
                    (a0 + 14, top, g * (h - 0.3)),
                    (a1 - 10, top, g * (h - 0.3)),
                    (a1 - 10, top + 2.3, g * (h - 0.3)),
                    (a0 + 14, top + 2.3, g * (h - 0.3)),
                ],
                [[0, 1, 2, 3]],
                CABINS,
                (170, 200, 205),
                5,
                True,
            )
            M.box(((a0 + a1) / 2 + 4, top + 3.0, g * (h - 4)), (L * 0.5, 0.35, 7.6), GEL, WHITE)
            M.box(((a0 + a1) / 2 + 4, top + 1.5, g * (h - 8)), (L * 0.5, 3, 0.5), GLASS, D)
    x = L * 0.16
    M.box((x + 14, top + 2.6, 0), (24, 5.2, B * 0.62), GEL, WHITE, r=0.4 if q == 0 else 0, taper=(0.86, 0.9))
    M.box((x + 14, top + 3.2, 0), (24.4, 1.9, B * 0.625), GLASS, D, taper=(0.94, 0.96))
    M.ball((x - 10, top + 0.4, 0), B * 0.3, GLASS, (60, 90, 100), n=[16, 10, 6][q], m=[5, 3, 2][q], squash=(1.35, 0.55, 1), half=True)
    fx = -L * 0.22
    F = []
    for hh, ln, wd, sh in ((0, 24, B * 0.40, 0), (7, 21, B * 0.36, -1.5), (13, 17, B * 0.30, -4), (17.5, 15, B * 0.26, -6.5)):
        F.append(
            [
                (fx + sh + ln / 2 * np.sign(cos(t)) * abs(cos(t)) ** 0.8, top + hh, wd / 2 * np.sign(sin(t)) * abs(sin(t)) ** 0.6)
                for t in [2 * pi * j / [16, 10, 6][q] for j in range([16, 10, 6][q])]
            ]
        )
    M.grid(F, GEL, WHITE, 2, loop=True)
    M.fan(F[-1], RUBBER, (40, 42, 46))
    if q < 2:
        for z in (-2.2, 0, 2.2):
            M.tube([(fx - 6, top + 16.5, z), (fx - 8.2, top + 20.5, z)], 0.8, RUBBER, (46, 48, 52), 8 if q == 0 else 5, caps=True)
        for g in (1, -1):
            M.box((fx - 1, top + 9, g * B * 0.23), (15, 5, 1.2), GEL, WHITE, r=0.4 if q == 0 else 0, pitch=0.25)
        for u in (0.36, 0.30):
            M.ball((L * u - 45, top + 5.2 + 2.6, 0 if u > 0.33 else 8), 2.6, GEL, WHITE, n=12 if q == 0 else 6, m=6 if q == 0 else 3)
            M.ball((L * u - 45, top + 7.8, -8), 2.2, GEL, WHITE, n=12 if q == 0 else 6, m=6 if q == 0 else 3)
        M.tube([(x + 20, top + 5, 0), (x + 17, top + 19, 0)], [1.0, 0.4], GEL, WHITE, 6)
        M.box((x + 18.5, top + 12, 0), (0.6, 0.5, 11), GEL, WHITE)
        M.box((x + 18, top + 15, 0), (0.5, 0.4, 6), GEL, WHITE)
        lamp = lambda p, s, c: M.box(p, (s, s, s), LAMP, c)
        lamp((x + 17, top + 19.4, 0), 0.5, (255, 244, 220))
        lamp((x + 18, top + 15.4, 2.9), 0.35, (255, 60, 40))
        if q == 0:  # a coil of slide behind the funnel, and lamps along the deck
            M.tube(
                [(-L * 0.335 + (9 + 1.2 * sin(3 * t)) * cos(t), top + 13 - t * 0.82, 8 * sin(t)) for t in np.linspace(0, 14, 58)],
                0.95,
                GEL,
                (30, 150, 190),
                6,
                tint=2,
            )
            [
                M.tube([(-L * 0.335 + 9 * cos(t), top, 8 * sin(t)), (-L * 0.335 + 9 * cos(t), top + 12 - i * 1.6, 8 * sin(t))], 0.25, GEL, WHITE, 5)
                for i, t in enumerate(np.linspace(0.5, 6.3, 5))
            ]
            for xx in np.arange(a0 + 16, a1 - 10, 9.0):
                for g in (1, -1):
                    M.box((xx, top + 2.7, g * (h - 1.2)), (0.5, 0.12, 0.5), LAMP, (255, 214, 150))
            for xx in np.arange(a0 + 8, a1, 7.0):
                for g in (1, -1):
                    M.box((xx, f0 + 4.95, g * (h - 2.2)), (0.5, 0.1, 0.5), LAMP, (255, 206, 140))
            for i in range(3):
                M.box((L * 0.40, 18.3 + 0.6, (i - 1) * 5), (3, 1.4, 2), GEL, WHITE, r=0.2)
            M.tube([(L * 0.44, 18.8, 0), (L * 0.44, 27, 0)], 0.35, GEL, WHITE, 6)
        M.box((-L * 0.05, top + 0.12, 0), (26, 0.2, 9), POOL, (60, 190, 205))
        M.box((-L * 0.05, top + 0.1, 0), (30, 0.16, 13), GEL, WHITE)
    return M


BOX = [
    (150, 52, 40),
    (36, 84, 140),
    (44, 104, 72),
    (196, 190, 178),
    (206, 120, 34),
    (90, 96, 104),
    (128, 34, 46),
    (28, 62, 96),
    (222, 218, 208),
    (70, 128, 140),
]


def cargo(q):
    """A container ship: a dark hull, stacks of boxes in blocks between lashing bridges, a white house near the stern."""
    M = Mesh()
    L, B = 228, 32
    H = Hull(L, B, 9, 11.5, 17, 13, chine=0.985, chy=(-3, 0.0), full=5.0, fine=3.0, mid=0.70, flare=1.3, stern=0.95)
    H.build(M, [30, 12, 6][q], [6, 3, 2][q], [2, 1, 1][q], tint=1)
    H.deck(M, 0, 1, DECK, (120, 62, 48), n=14 if q == 0 else 5, m=1, crown=0)
    r = random.Random(12)
    w, bh, bl = 2.44, 2.6, 12.2
    for g in (1, -1):
        P = [H.sheer(t) for t in np.linspace(0.86, 1, 7 if q == 0 else 3)]
        M.grid([[(x, y, g * z), (x, y + 1.4, g * z)] for x, y, z in P], HULL, WHITE, 1, double=True)
    x = 80.0
    bay = 0
    while x > -100:
        if -84 < x < -58:
            x -= 13
            continue
        t = (x + L / 2) / L
        hw = min(H.sheer(max(0.02, min(0.99, t + 0.03)))[2], B / 2) - 0.4
        n = int(2 * hw / (w + 0.06))
        hi = r.choice((4, 5, 5, 6)) if abs(x) < 70 else 3
        y0 = H.sheer_y(t) + 1.4
        if q == 2:
            M.box((x, y0 + hi * bh / 2, 0), (bl, hi * bh, n * (w + 0.06)), BOXES, BOX[bay % 10], 1)
        else:
            tops = [max(2, hi - r.choice((0, 0, 0, 1, 1, 2))) for _ in range(n)]
            if q == 1:
                tops = [max(2, hi - r.choice((0, 0, 1))) for _ in range(2)]
            for i, tt in enumerate(tops):
                ww = w if q == 0 else n * (w + 0.06) / 2
                z = (i - (len(tops) - 1) / 2) * (ww + 0.06)
                edge = i in (0, len(tops) - 1)
                if edge and q == 0:
                    for k in range(tt):
                        M.box((x, y0 + (k + 0.5) * bh, z), (bl, bh - 0.06, w), BOXES, r.choice(BOX), 0)
                else:
                    M.box((x, y0 + tt * bh / 2, z), (bl, tt * bh, ww), BOXES, r.choice(BOX), 0 if q == 0 else 1)
            if q == 0:
                for g in (1, -1):
                    M.box((x - bl / 2 - 0.75, y0 + 4.5, g * (n * 1.25 - 0.3)), (0.7, 9, 0.7), GEL, (190, 160, 60))
                M.box((x - bl / 2 - 0.75, y0 + 5.2, 0), (0.8, 0.25, n * 2.5), GEL, (150, 130, 70))
                M.box((x - bl / 2 - 0.75, y0 + 9, 0), (0.8, 0.25, n * 2.5), GEL, (150, 130, 70))
        M.box((x, y0 - 0.7, 0), (bl, 1.3, n * (w + 0.06)), GEL, (110, 60, 46))
        x -= bl + 1.6
        bay += 1
    hx = -71
    y = 12.2
    hd = 9
    lv = 8
    M.box((hx, y + lv * 1.45, 0), (hd, lv * 2.9, 22), CABINS, (236, 236, 230), 6)
    M.box((hx + 0.3, y + lv * 2.9 + 1.5, 0), (hd + 1, 3, B + 1), GEL, WHITE, r=0.2 if q == 0 else 0)
    M.box((hx + 0.35, y + lv * 2.9 + 1.8, 0), (hd + 1.1, 1.3, B + 1.1), GLASS, (18, 24, 30))
    M.box((hx - 9, y + 11, 0), (6, 22, 9), GEL, (30, 70, 110), 2, r=0.4 if q == 0 else 0)
    M.box((hx - 9, y + 23, 0), (4, 2.5, 5), RUBBER, (40, 42, 44))
    if q < 2:
        M.tube([(hx, y + 26, 0), (hx, y + 36, 0)], 0.4, GEL, WHITE, 5)
        M.box((hx, y + 31, 0), (0.4, 0.4, 8), GEL, WHITE)
        M.box((hx, y + 36.2, 0), (0.6, 0.6, 0.6), LAMP, (255, 244, 220))
        M.tube([(96, 17, 0), (96, 30, 0)], 0.5, GEL, WHITE, 5)
        M.box((96, 30.3, 0), (0.6, 0.6, 0.6), LAMP, (255, 244, 220))
        for g in (1, -1):
            M.box((hx - 5, y + 8, g * 13.5), (9, 3, 3), GEL, (244, 112, 26), r=0.8 if q == 0 else 0)
        for i in range(5):
            M.box((hx + 4.6, y + 4 + i * 2.9, 0), (0.3, 0.12, 12), LAMP, (255, 220, 170)) if i % 2 == 0 and q == 0 else None
    return M


def freighter(q):
    """A tired river freighter of 46 m: a rust-streaked hull, a hold piled with crates and drums under a net, two derricks, a white house aft."""
    M = Mesh()
    H = Hull(46, 8.6, 2.2, 2.4, 4.2, 3.2, chine=0.93, chy=(-0.6, 0.12), full=3.6, fine=2.6, mid=0.62, flare=0.8, sag=0.35, stern=0.86)
    H.build(M, [26, 10, 5][q], [6, 3, 2][q], [2, 1, 1][q], tint=1, mat=RUST)
    H.deck(M, 0, 1, RUST, (118, 74, 58), n=12 if q == 0 else 4, m=1, crown=0.05)
    r = random.Random(7)
    for g in (1, -1):
        P = [H.sheer(t) for t in np.linspace(0, 1, 18 if q == 0 else 5)]
        M.grid([[(x, y - 0.05, g * z), (x, y + 0.85, g * z)] for x, y, z in P], RUST, WHITE, 1, double=True)
        M.tube([(x, y + 0.88, g * z) for x, y, z in P], 0.07, RUST, (90, 70, 60), 5 if q == 0 else 3)
    M.box((2.5, 3.0, 0), (22, 1.7, 5.9), RUST, (74, 98, 92))
    # cargo on the hatch
    if q < 2:
        for i in range(26 if q == 0 else 9):
            x = lerp(-7.5, 12.5, (i + 0.5) / (26 if q == 0 else 9))
            z = r.uniform(-1.6, 1.6)
            s = r.uniform(1.0, 2.1)
            M.box(
                (x, 3.85 + s * 0.4, z),
                (s * 1.2, s * 0.8, s * 1.3),
                r.choice((TEAK, CLOTH, GEL, CLOTH)),
                r.choice(((150, 118, 80), (60, 96, 130), (172, 168, 160), (120, 60, 44), (70, 104, 80))),
                0,
                r=0.05 if q == 0 else 0,
                yaw=r.uniform(-0.3, 0.3),
            )
        M.box((9.5, 4.6, 0.6), (6.1, 2.5, 2.44), BOXES, (150, 70, 44))
        M.box((-5, 4.6, -0.8), (6.1, 2.5, 2.44), BOXES, (52, 92, 120))
        if q == 0:
            for i in range(12):
                x, z = 3 + (i % 4) * 0.7, -1.5 + (i // 4) * 0.7
                M.tube([(x, 3.85, z), (x, 4.75, z)], 0.3, RUST, r.choice(((40, 84, 140), (150, 40, 34), (70, 76, 80))), 8, caps=True)
            for i in range(4):
                M.tube(
                    [(-2.5 + 0.62 * cos(a), 3.95 + i * 0.22, 1.6 + 0.62 * sin(a)) for a in [2 * pi * k / 10 for k in range(10)]],
                    0.13,
                    RUBBER,
                    (34, 34, 36),
                    5,
                    loop=True,
                )
    else:
        M.box((2, 4.4, 0), (20, 1.7, 4.4), RUST, (130, 110, 90))
    for x in (-9.6, 14.6):
        M.tube([(x, 2.4, 0), (x, 12.4, 0)], [0.3, 0.2], RUST, (206, 180, 110), 7 if q == 0 else 3)
        s = 1 if x < 0 else -1
        if q < 2:
            M.tube([(x + 0.3 * s, 4.4, 0.5), (x + 10.5 * s, 9.6, 1.0)], [0.16, 0.1], RUST, (206, 180, 110), 6 if q == 0 else 3)
            M.tube([(x, 12.2, 0), (x + 10.5 * s, 9.6, 1.0)], 0.025, STEEL, (90, 90, 90), 3)
            M.tube([(x + 10.5 * s, 9.6, 1.0), (x + 10.5 * s, 6.4, 1.0)], 0.025, STEEL, (90, 90, 90), 3)
            M.box((x, 9, 0), (0.4, 0.16, 2.6), RUST, (206, 180, 110))
    # the house, three floors getting smaller
    for x0, x1, w, y0, y1 in ((-21, -11, 3.6, 2.3, 4.9), (-20, -12, 3.2, 4.9, 7.3), (-18.5, -12.6, 2.7, 7.3, 9.6)):
        c = (x0 + x1) / 2
        M.box((c, (y0 + y1) / 2, 0), (x1 - x0, y1 - y0, w * 2), RUST, (222, 218, 204), r=0.12 if q == 0 else 0)
        M.box((c, y1, 0), (x1 - x0 + 1.0, 0.14, w * 2 + 0.9), RUST, (206, 200, 186))
        if q < 2:
            yy = lerp(y0, y1, 0.62)
            n = 4 if y1 < 9 else 5
            for g in (1, -1):
                for i in range(n):
                    M.box((lerp(x0 + 1.1, x1 - 1.1, i / (n - 1)), yy, g * (w + 0.02)), (0.62, 0.7, 0.06), GLASS, (22, 28, 32))
            for i in range(3 if y1 < 9 else 5):
                m = 3 if y1 < 9 else 5
                M.box((x1 + 0.02, yy, lerp(-w + 0.9, w - 0.9, i / (m - 1))), (0.06, 0.8, 0.8), GLASS, (22, 28, 32))
            if q == 0:
                pts = [
                    (x0 - 0.4, y1 + 0.07, -w - 0.35),
                    (x0 - 0.4, y1 + 0.07, w + 0.35),
                    (x1 + 0.4, y1 + 0.07, w + 0.35),
                    (x1 + 0.4, y1 + 0.07, -w - 0.35),
                ]
                [M.tube([(a[0], a[1] + h, a[2]) for a in pts], 0.03, STEEL, (220, 216, 200), 4, loop=True) for h in (0.5, 1.0)]
                [
                    M.tube([p, (p[0], p[1] + 1, p[2])], 0.03, STEEL, (220, 216, 200), 4)
                    for a, b in zip(pts, pts[1:] + pts[:1])
                    for i in range(4)
                    for p in [tuple(np.array(a) + (np.array(b) - np.array(a)) * i / 4)]
                ]
    M.tube([(-19.3, 7, 0), (-19.7, 11.6, 0)], [1.0, 0.85], RUST, (170, 52, 40), 12 if q == 0 else 5, tint=2, caps=True)
    M.tube([(-15, 9.6, 0), (-15, 13, 0)], 0.1, STEEL, WHITE, 5)
    if q < 2:
        M.box((-15, 11.6, 0), (0.2, 0.16, 2.6), STEEL, WHITE)
        M.box((-15, 13.1, 0), (0.2, 0.2, 0.2), LAMP, (255, 244, 220))
        M.box((-12.0, 7.1, 1.6), (0.2, 0.14, 0.2), LAMP, (255, 214, 150))
        M.box((-10.8, 4.7, -1.6), (0.2, 0.14, 0.2), LAMP, (255, 214, 150))
        for g in (1, -1):
            for x in (-14, -4, 6, 14):
                t = (x + 23) / 46
                (
                    M.tube(
                        [(x + 0.5 * cos(a), 0.9 + 0.5 * sin(a), g * (H.z_at(x, 0.9) + 0.14)) for a in [2 * pi * k / 10 for k in range(10)]],
                        0.17,
                        RUBBER,
                        (30, 30, 32),
                        5,
                        loop=True,
                    )
                    if q == 0
                    else None
                )
    return M
