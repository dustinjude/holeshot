# The people aboard: plain figures of a few hundred triangles, dressed for a day on the water, sitting or standing where their boat has room for them.
# They are meant to be seen from ten metres and more. Each kind of boat has one crew, a model of its own that is drawn with the boat while it is under way.
import random
from kit import *

SKINS = [(196, 142, 108), (150, 98, 68), (222, 176, 146), (112, 70, 48), (176, 122, 88)]
HAIR = [(38, 27, 22), (86, 56, 34), (24, 20, 20), (176, 140, 92), (60, 40, 28)]
LIGHT, SHADE = (236, 234, 228), (52, 56, 64)


def ring(c, rx, rz, n, yaw=0, tip=0):
    """An oval round a spot of the spine, long side across; tip leans it forward."""
    o = []
    for k in range(n):
        a = 2 * pi * k / n
        x, z = rx * cos(a), rz * sin(a)
        o.append((c[0] + x * cos(tip), c[1] - x * sin(tip), c[2] + z))
    return o


def person(
    M, at, yaw=0, pose='sit', q=0, who=0, top=LIGHT, tint=0, legs=SHADE, seat=0.45, long=False, woman=False, cap=None, scale=1.0, reach=None, turn=0.0
):
    """Feet at `at`, facing `yaw`. pose: 'sit' (on a seat that high), 'helm' (standing, hands on a wheel), 'stand' (one hand on something), 'lounge' (sitting back, an arm
    along the backrest)."""
    B = Mesh()
    skin, hair = SKINS[who % 5], HAIR[who * 3 % 5]
    n = 9 if q == 0 else 5
    lm = 6 if q == 0 else 3
    w = 0.9 if woman else 1.0
    S = SKIN
    sitting = pose in ('sit', 'lounge')
    hip = seat + 0.10 if sitting else 0.93
    lean = {'sit': 0.05, 'lounge': -0.16, 'helm': 0.06, 'stand': -0.02}[pose]
    sp = lambda h: (lean * h, hip + h * cos(lean), 0)  # a spot on the spine, h above the hips
    # Trunk: hips, waist, chest, shoulders, neck.
    T = [
        (-0.10, 0.125, 0.165),
        (0.0, 0.135, 0.178 * (1.06 if woman else 1)),
        (0.17, 0.105, 0.135 * w),
        (0.32, 0.118, 0.160 * w),
        (0.45, 0.112, 0.178 * w),
        (0.515, 0.078, 0.125 * w),
        (0.55, 0.055, 0.062),
    ]
    if q:
        T = [T[0], T[2], T[4], T[6]]
    cut = 2 if q == 0 else 1
    B.grid([ring(sp(h), a, b, n, tip=lean) for h, a, b in T[: cut + 1]], S, legs, 0, loop=True)
    B.grid([ring(sp(h), a * 1.03, b * 1.03, n, tip=lean) for h, a, b in T[cut:]], S, top, tint, loop=True)
    B.fan(ring(sp(T[0][0]), 0.125, 0.165, n), S, legs, 0, flip=True)
    # Head: a little forward of the neck, hair or a cap on it, dark glasses.
    hx, hy, _ = sp(0.72)
    hx += 0.015
    c = lambda x, y, z: (hx + x * cos(turn) - z * sin(turn), hy + y, x * sin(turn) + z * cos(turn))
    B.tube([sp(0.51), sp(0.61)], 0.048, S, skin, lm)
    m = 7 if q == 0 else 4
    B.grid(
        [
            [
                c(0.098 * sin(a) * cos(b) * (1.02 if cos(b) > 0 else 0.98) + 0.012 * (1 if a > 1.8 else 0), 0.128 * cos(a), 0.076 * sin(a) * sin(b))
                for b in [2 * pi * k / n for k in range(n)]
            ]
            for a in [pi * i / m for i in range(m + 1)]
        ],
        S,
        skin,
        loop=True,
        flip=True,
    )
    back = 0.035 if not long else 0.06
    if cap:
        B.grid(
            [
                [c(0.107 * sin(a) * cos(b) - 0.004, 0.045 + 0.098 * cos(a), 0.086 * sin(a) * sin(b)) for b in [2 * pi * k / n for k in range(n)]]
                for a in [pi / 2 * i / 3 for i in range(4)]
            ],
            S,
            cap,
            loop=True,
            flip=True,
        )
        B.add([c(0.07, 0.05, -0.07), c(0.185, 0.03, -0.05), c(0.185, 0.03, 0.05), c(0.07, 0.05, 0.07)], [[0, 1, 2, 3]], S, cap, 0, True)
    if not cap or long:  # hair: a shell a little larger than the head, open at the face, down to the shoulders if it is long
        low = -0.02 if not long else -0.20
        B.grid(
            [
                [
                    c(
                        -0.012 + (0.106 if cos(b) < 0.2 else 0.098) * r * cos(b),
                        y if cos(b) < 0.45 else max(y, 0.052),
                        0.088 * r * sin(b) * (1.0 if y > -0.05 else 0.92),
                    )
                    for b in [2 * pi * k / n for k in range(n)]
                ]
                for y, r in ((0.140, 0.10), (0.118, 0.66), (0.062, 1.0), (0.0, 1.03), (low, 0.86 if not long else 1.0))
            ],
            S,
            hair,
            loop=True,
            double=long,
        )
    if q == 0:
        B.box(c(0.088, 0.018, 0), (0.035, 0.036, 0.148), GLASS, (12, 13, 15), r=0.012, yaw=turn)
    # Legs.
    for g in (1, -1):
        h = (0, hip - 0.02, g * 0.092)
        if sitting:
            kn, an = (0.42, seat + 0.09, g * (0.12 if not woman else 0.08)), (0.42 + (0.06 if g > 0 else -0.02), 0.07, g * 0.12)
        else:
            kn, an = (0.035, 0.49, g * 0.105), (-0.02 + 0.03 * g, 0.07, g * 0.125)
        mid = tuple(lerp(np.array(h), np.array(kn), 0.8))
        B.tube([h, tuple(lerp(np.array(h), np.array(kn), 0.45)), mid], [0.092, 0.086, 0.078], S, legs, lm)
        B.tube(
            [tuple(lerp(np.array(h), np.array(kn), 0.7)), kn, tuple(lerp(np.array(kn), np.array(an), 0.35)), an],
            [0.062, 0.052, 0.053, 0.034],
            S,
            skin,
            lm,
        )
        B.box((an[0] + 0.06, an[1] - 0.035, an[2]), (0.25, 0.07, 0.09), S, LIGHT if who % 2 else SHADE, r=0.02 if q == 0 else 0)
    # Arms: from the shoulder to the elbow in a sleeve, then bare.
    for g in (1, -1):
        s = np.array(sp(0.445)) + np.array([0, 0, g * 0.195 * w])
        if pose == 'helm':
            hand = np.array(reach or (0.40, 1.06, 0.0)) + np.array([0, 0, g * 0.15])
            el = np.array([lerp(s[0], hand[0], 0.42), min(s[1], hand[1]) - 0.06, s[2] + g * 0.06])
        elif pose == 'lounge' and g > 0:
            el = np.array([-0.14, s[1] - 0.05, s[2] + 0.22])
            hand = np.array([-0.20, s[1] - 0.06, s[2] + 0.46])
        elif pose == 'stand' and g > 0:
            el = np.array([0.10, s[1] - 0.26, s[2] + 0.07])
            hand = np.array(reach or (0.34, s[1] - 0.30, s[2] + 0.02))
        elif sitting:
            el = np.array([0.04, s[1] - 0.27, s[2] + g * 0.05])
            hand = np.array([0.27, seat + 0.20, g * 0.11])
        else:
            el = np.array([-0.03, s[1] - 0.29, s[2] + g * 0.05])
            hand = np.array([0.04, s[1] - 0.54, s[2] + g * 0.03])
        u = lambda a: tuple(s + (el - s) * a)
        f = lambda a: tuple(el + (hand - el) * a)
        B.tube([tuple(s + np.array([0, 0.035, -g * 0.05])), u(0.12), u(0.62)], [0.048, 0.066, 0.055], S, top, lm, tint)
        B.tube([u(0.5), tuple(el), f(0.25), f(1)], [0.043, 0.038, 0.038, 0.027], S, skin, lm)
        B.box(tuple(hand + (hand - el) * 0.12), (0.085, 0.05, 0.06), S, skin, r=0.018 if q == 0 else 0)
    return M.join(B, at, yaw, scale)


ARM = 5  # the tint that marks the arms of somebody at a ship's rail: the shader throws them up when there is something to cheer


def passenger(M, at, yaw, r):
    """Somebody leaning on the rail of a ship, seen from fifteen metres and more, in under a hundred triangles. Shoulders, elbows and hands stay at heights
    that the shader can tell apart (src/gfx/boats/shade.ts)."""
    B = Mesh()
    size = r.uniform(0.97, 1.03)
    w = r.uniform(0.86, 1.08)
    top = r.choice([(236, 234, 228), (226, 84, 66), (64, 120, 172), (238, 196, 92), (96, 156, 128), (44, 52, 74), (222, 156, 146), (206, 214, 222)])
    legs = r.choice([(52, 56, 64), (214, 208, 196), (80, 92, 116), top])
    skin = r.choice(SKINS)
    hair = r.choice(HAIR)
    ring5 = lambda y, a, b: [(0.14 * max(0, y - 0.85) + a * cos(t), y, b * sin(t)) for t in [2 * pi * k / 5 for k in range(5)]]
    B.grid([ring5(0, 0.09, 0.15), ring5(0.86, 0.13, 0.17 * w)], SKIN, legs, loop=True)
    B.grid([ring5(0.84, 0.13, 0.175 * w), ring5(1.40, 0.11, 0.19 * w), ring5(1.50, 0.05, 0.06)], SKIN, top, loop=True)
    B.ball((0.10, 1.63, 0), 0.105, SKIN, skin, n=5, m=3, squash=(1, 1.25, 0.85))
    B.ball((0.08, 1.65, 0), 0.118, SKIN, hair, n=5, m=2, squash=(1, 1.15, 0.95), half=True)
    for g in (1, -1):
        B.tube(
            [(0.08, 1.40, g * 0.19 * w), (0.22, 1.16, g * 0.25), (0.42, 1.02, g * 0.13)],
            [0.052, 0.042, 0.034],
            SKIN,
            skin if r.random() < 0.6 else top,
            3,
            tint=ARM,
        )
    M.join(B, at, yaw, size)


def rails(L, B, decks):
    """The people of a cruise ship (ships.py, liner): along the open gallery with the lifeboats, on some of the balconies and along the top deck. They stand in the middle of
    squares of 1.2 m, by which the shader tells them apart when they jump."""
    M = Mesh()
    r = random.Random(11)
    h = B / 2
    a0, a1 = -L * 0.465, L * 0.30
    spot = lambda x: 1.2 * (int(x // 1.2) + 0.5)
    davits = [lerp(-L * 0.33, L * 0.24, (i - 0.5) / 4) for i in range(5)]
    for g in (1, -1):
        face = g * pi / 2
        x = a0 + 6
        while x < a1 - 4:  # the gallery: in twos and threes
            for _ in range(r.choice((1, 2, 2, 3))):
                u = spot(x)
                if all(abs(u - d) > 1.3 for d in davits):
                    passenger(M, (u, 14.7, g * (h - 0.55)), face + r.uniform(-0.4, 0.4), r)
                x += 1.2
            x += r.uniform(3, 14)
        for k in range(decks):  # balconies
            for i in range(-40, 26):
                c = 3.1 * (i + 0.5)
                if not a0 + 18 < c < a1 - 14 or -L * 0.22 < c < -L * 0.155 or L * 0.085 < c < L * 0.14 or r.random() > 0.045:
                    continue
                out = 1.1 if k > 1 and -L * 0.165 < c < L * 0.095 else 0
                passenger(M, (spot(c), 21 + k * 2.95, g * (h + out - 0.42)), face + r.uniform(-0.3, 0.3), r)
        x = a0 + 18
        while x < a1 - 14:
            passenger(M, (spot(x), 21 + decks * 2.95, g * (h - 0.75)), face + r.uniform(-0.5, 0.5), r)
            x += r.uniform(3, 20)
    return M


def crew():
    """Every crew by the name of its boat: crew-console and so on, near and middle."""
    P = pi
    A = {}

    def console(M, q):
        person(M, (-0.72, 0.42, 0), 0, 'helm', q, 0, tint=1, legs=(66, 74, 88), cap=(232, 232, 228), reach=(0.44, 1.03, 0))
        person(M, (1.78, 0.42, 0.34), 0, 'sit', q, 2, tint=2, legs=(226, 222, 210), seat=0.60, woman=True, long=True, turn=0.5)
        person(M, (-1.55, 0.42, 0.78), -0.6, 'stand', q, 1, legs=(60, 60, 66), top=(226, 210, 176), turn=-0.4)

    def patrol(M, q):
        person(M, (-1.95, 0.42, 0.52), 0.15, 'stand', q, 4, top=(58, 66, 80), legs=(40, 44, 54), cap=(34, 40, 54), turn=0.3)

    def tender(M, q):
        person(M, (-0.62, 0.36, 0), 0, 'helm', q, 3, tint=1, legs=(214, 206, 190), reach=(0.36, 0.92, 0), cap=(40, 52, 78))

    def pontoon(M, q):
        d = 0.62
        person(M, (-1.0, d, 0.72), 0, 'sit', q, 0, tint=1, legs=(70, 80, 96), seat=0.62, cap=(236, 236, 232))
        person(M, (1.75, d, 0.80), -P / 2, 'lounge', q, 1, tint=2, legs=(224, 220, 210), seat=0.50)
        person(M, (2.75, d, -0.80), P / 2, 'sit', q, 2, tint=1, legs=(96, 60, 70), seat=0.50, woman=True, long=True)
        person(M, (1.3, d, -0.80), P / 2, 'lounge', q, 3, top=(230, 190, 90), legs=(56, 62, 74), seat=0.50, woman=True, turn=0.5)
        person(M, (-2.5, d, -0.80), P / 2 + 0.3, 'sit', q, 4, tint=2, legs=(216, 212, 200), seat=0.50)

    def cruiser(M, q):
        s = 1.04
        person(M, (-6.75, s, 0.55), 0, 'lounge', q, 1, tint=2, legs=(222, 218, 208), seat=0.55)
        person(M, (-6.75, s, -0.35), 0.1, 'sit', q, 2, tint=1, legs=(230, 226, 220), seat=0.55, woman=True, long=True, turn=0.4)
        person(M, (-5.1, s, 0.95), 2.6, 'stand', q, 3, top=(214, 224, 230), legs=(70, 78, 92))

    def fisher(M, q):
        person(M, (-1.70, 3.76, 0), 0, 'helm', q, 0, tint=1, legs=(78, 84, 96), cap=(230, 230, 226), reach=(0.46, 0.92, 0))
        person(M, (-6.62, 0.84, 0), P, 'sit', q, 1, tint=2, legs=(210, 204, 188), seat=0.56, cap=(60, 84, 110))
        person(M, (-7.9, 0.84, 1.5), P - 0.4, 'stand', q, 4, top=(222, 226, 226), legs=(90, 96, 104))

    def tour(M, q):
        r = random.Random(3)
        tops = [(232, 232, 226), (190, 60, 54), (60, 110, 160), (230, 186, 80), (90, 140, 110), (40, 48, 66), (216, 150, 140)]
        for i in range(24):
            x = -9.6 + 1.15 * (i % 12)
            g = 1 if i < 12 else -1
            for z in (1.2, 1.85, 2.5):
                v = r.random()
                if v < (0.27 if q == 0 else 0.11):
                    person(
                        M,
                        (x + 0.02, 4.52, g * z + r.uniform(-0.1, 0.1)),
                        r.uniform(-0.15, 0.15),
                        'sit',
                        max(q, 1),
                        r.randrange(5),
                        top=r.choice(tops),
                        legs=r.choice([SHADE, (214, 208, 196), (80, 92, 116)]),
                        seat=0.44,
                        woman=r.random() < 0.5,
                        long=r.random() < 0.4,
                        turn=r.uniform(-1.1, 1.1),
                    )

    def sail(M, q):
        person(M, (-5.5, 0.57, 0.15), 0, 'helm', q, 0, tint=1, legs=(222, 216, 200), cap=(236, 236, 232), reach=(0.44, 0.92, 0))
        person(M, (-4.1, 0.57, 0.95), -P / 2, 'lounge', q, 2, tint=2, legs=(70, 80, 100), seat=0.42, woman=True, long=True)

    def yacht(M, q):
        a = 5.55
        person(M, (-13.5, a, -0.8), P, 'sit', q, 2, tint=0, legs=(226, 222, 214), seat=0.58, woman=True, long=True)
        person(M, (-13.6, a, 2.9), P + 0.5, 'stand', q, 0, top=(226, 226, 222), legs=(214, 206, 190))
        person(M, (-18.0, 2.8, 1.0), 2.6, 'stand', q, 3, top=(60, 84, 110), legs=(220, 214, 204))
        person(M, (-12.9, 8.1, -1.8), 0.4, 'stand', q, 1, top=(230, 190, 90), legs=(236, 232, 224), woman=True)

    A['crew-liner2:0'] = pack(*finish(rails(284, 36, 9), angle=80, rays=8, reach=0.5))
    for f in (console, patrol, tender, pontoon, cruiser, fisher, tour, sail, yacht):
        for q in (0, 1):
            M = Mesh()
            f(M, q)
            A[f'crew-{f.__name__}:{q}'] = pack(*finish(M, angle=62, rays=[26, 14][q], reach=0.7))
    return A
