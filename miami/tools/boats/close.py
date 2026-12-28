# The boats he rides level with, drawn finer than the others: the open fishing boat, the patrol boat, Linwood's old grey one, the tow boat, the white cruiser and its strings of lamps.
# Each comes at three weights: q is 0 near, 1 middle, 2 far. Measures are metres from the middle of the boat at the waterline; x runs to the bow, z to the right.
import random
from kit import *
from parts import *

FLOOR = (214, 212, 204)
def well(M, H, t0, t1, w, sole, q, n=16, floor=(DECK, FLOOR), inside=(GEL, (226, 226, 220), 0)):
    """The open part of a hull from t0 to t1: covering boards w wide on both sides, the walls inside them, and the floor. Returns the inner edge of the boards and the edge of the floor."""
    edge = H.top(M, t0, t1, w, GEL, WHITE, n=[n, 6, 3][q], down=sole, inner=inside); low = []
    for x, y, z in edge: up, wide = H.inside(x, sole); low.append((x, min(up, y), min(z * .97, wide)))
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in low], *floor, flip=True)
    return edge, low
def foredeck(M, H, edge, sole, high, start, col):
    """A raised floor in the bow, `high` over the rest, from x = start on."""
    R = [(x, sole + high, min(z * .97, H.inside(x, sole + high)[1])) for x, y, z in edge if x > start]; R = [r for r in R if r[2] > .02]
    M.grid([[(x, y, -z), (x, y, 0), (x, y, z)] for x, y, z in R], DECK, col, flip=True); x, y, z = R[0]; w = min(z, H.inside(x, sole)[1])
    wall(M, (x, sole, -w), (x, sole, w), (x, y, z), (x, y, -z)); return R
def deckware(M, H, q, cleats=(.1, .52, .86), rods=()):
    """Cleats and rod holders let into the covering boards."""
    if q: return
    for g in (1, -1):
        for t in cleats: x, y, z = H.sheer(t); cleat(M, (x, y + .012, g * (z - .13)), 0)
        for t in rods: x, y, z = H.sheer(t); M.tube([(x, y + .012, g * (z - .12)), (x - .03, y + .022, g * (z - .12))], .034, STEEL, CHROME, 8, caps=True)
def steelrub(M, H, q, out=.05, y=-.045):
    """A thin steel bar let into the rubber along the sheer."""
    if q: return
    for g in (1, -1): M.tube([(x, sy + y, g * (z + out)) for x, sy, z in (H.sheer(t) for t in np.linspace(0, .985, 24))], .012, STEEL, CHROME, 4)

def console(q):
    """An open fishing boat: a console under a hard top, seats in front of it and behind it, three big outboards."""
    M = Mesh(); H = Hull(9.8, 2.9, .5, 1.02, 1.5, 1.25, chine=.84, chy=(-.02, .52), full=2.5, fine=1.75, mid=.42, flare=.95); sole = .40
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=1, rub=(.045, .09, RUBBER, (60, 62, 66)) if q == 0 else None)
    if q == 2:
        H.deck(M, 0, 1, DECK, (205, 205, 200), n=4, m=1, crown=-.3); M.box((-.1, 2.72, 0), (2.7, .1, 2.1), GEL, WHITE, 2); M.box((.1, 1.4, 0), (1.3, 1.1, 1.0), GEL, WHITE)
        for z in (-.36, .36): outboard(M, -4.9, z, 2, top=1.5)
        return M
    edge, low = well(M, H, .045, .985, .24, sole, q); H.deck(M, .985, 1, GEL, n=1, m=1, crown=0)
    if q == 0:
        steelrub(M, H, q); strake(H, M, .05, .12, .97, 22, .035, .05); strake(H, M, .74, .02, .92, 20, .014, .04); lettering(H, M, .735, .80, .50, .61, 0, 0)
        for g in (1, -1): # padding along the inside of the covering boards
            M.grid([[(x, y - .06, g * (z - .001)), (x, y - .10, g * (z - .07)), (x, y - .27, g * (z - .07)), (x, y - .31, g * (z - .001))] for x, y, z in edge[1:-3]], VINYL, (218, 212, 198), flip=g > 0)
    deckware(M, H, q, rods=(.2, .3, .42))
    # The stern: a well for the engines, and a bench in front of it.
    M.box((-4.76, sole + .50, 0), (.30, .8, 2.68), GEL, WHITE, r=.04 if q == 0 else 0); M.box((-4.99, .55, 0), (.24, .5, 2.05), GEL, WHITE, r=.04 if q == 0 else 0)
    sofa(M, (-4.24, -.98), (-4.24, .98), sole, q, deep=.56, back=.34, side=-1, long=.98)
    for z in (-.62, 0, .62): outboard(M, -4.9, z, q, top=1.62, band=DARK)
    if q == 0: lid(M, -3.1, sole, .0, 1.05, .9, 0); lid(M, 2.05, sole, 0, .5, .5, 0); louvre(M, (-4.645, .62, -.5), (0, 0, 1.0), (0, .22, 0), 4, 0)
    # The bow: a raised floor with cushions round it, a table's foot in the middle, a low rail.
    R = foredeck(M, H, edge, sole, .36, 2.35, (222, 220, 212)); P = [H.sheer(t) for t in np.linspace(.62, .985, 9)]
    rail(M, [(x, y + .012, z - .1) for x, y, z in P] + [(x, y + .012, -(z - .1)) for x, y, z in P[::-1]], .17, q, .015, 2)
    if q == 0:
        inner = lambda z: max(.0, z - .62 if z > .66 else .04)
        for g in (1, -1):
            M.grid([[(x - .02, sole + .47, g * inner(z)), (x - .02, sole + .49, g * max(.02, z - .30)), (x - .02, sole + .48, g * max(.02, z - .02))] for x, y, z in R[:-1]], VINYL, CREAM, flip=g > 0)
            M.grid([[(x - .02, sole + .36, g * inner(z)), (x - .02, sole + .47, g * inner(z))] for x, y, z in R[:-1]], VINYL, (190, 184, 168), flip=g < 0)
            x, _, z = R[0]; cushion(M, (x - .01, sole + .42, g * (z - .32)), (.1, .12, .62), 0, CREAM, .03)
    # The console: a door in its left side, a seat against its front, and for whoever steers a dash with two screens behind a clear windscreen.
    M.box((.42, sole + .62, 0), (1.05, 1.24, 1.02), GEL, WHITE, r=.08 if q == 0 else 0, taper=(.7, .9), shift=-.12); M.box((.0, sole + 1.2, 0), (.5, .12, .9), RUBBER, (34, 36, 40), r=.03 if q == 0 else 0, pitch=-.35)
    M.box((1.12, sole + .27, 0), (.6, .54, .96), GEL, WHITE, r=.05 if q == 0 else 0)
    for z in ((-.235, .235) if q == 0 else (0,)): w = .465 if q == 0 else .94; cushion(M, (1.13, sole + .60, z), (.58, .13, w), q, CREAM, .05); cushion(M, (.92, sole + .88, z), (.12, .48, w - .04), q, CREAM, .05, pitch=.24)
    if q == 0:
        side = (0, .03, -1); D = [(.14, sole + .1, -.514), (.66, sole + .1, -.514), (.60, sole + 1.0, -.478), (.14, sole + 1.0, -.478)]
        for a, b in zip(D, D[1:] + D[:1]): seam(M, a, b, side=side)
        M.box((.20, sole + .60, -.505), (.03, .10, .02), STEEL, CHROME)
        W = [(.62, sole + 1.24, -.46), (.62, sole + 1.24, .46), (.12, sole + 2.2, .52), (.12, sole + 2.2, -.52)]; pane(M, *W, CLEAR, (150, 190, 200))
        for g in (1, -1):
            pane(M, (.62, sole + 1.24, g * .46), (.02, sole + 1.24, g * .5), (-.1, sole + 2.0, g * .52), (.12, sole + 2.2, g * .52), CLEAR, (150, 190, 200)); grip(M, (.52, sole + .5, g * .50), (.36, sole + 1.12, g * .47), (0, 0, g * .07), 0)
        M.tube([(.63, sole + 1.25, -.48), (.12, sole + 2.22, -.54), (.12, sole + 2.22, .54), (.63, sole + 1.25, .48)], .013, STEEL, CHROME, 5)
        for z in (.2, -.22): M.box((-.02, sole + 1.30, z), (.05, .28, .40), RUBBER, BLACK, r=.012, pitch=-.35); M.box((-.049, sole + 1.31, z), (.012, .23, .35), SCREEN, (60, 150, 220), pitch=-.35)
        wheel(M, (-.27, sole + 1.05, -.06), .19, 0, tilt=.62); M.box((-.17, sole + 1.25, .37), (.09, .07, .10), RUBBER, BLACK, r=.015)
        for z in (.35, .39): M.tube([(-.17, sole + 1.27, z), (-.24, sole + 1.40, z)], .009, STEEL, CHROME, 4, caps=True)
        M.ball((.12, sole + 1.36, 0), .045, RUBBER, BLACK, n=8, m=4)                                                                                # the compass
    # Two seats on a locker, with a bar for the feet and one to hold on to behind them.
    M.box((-1.18, sole + .42, 0), (.56, .84, 1.12), GEL, WHITE, r=.05 if q == 0 else 0)
    for z in (-.30, .30): seat(M, (-1.12, sole + .98, z), q, w=.54, high=.56, post=False)
    if q == 0:
        M.tube([(-.80, sole + .30, -.48), (-.80, sole + .30, .48)], .018, STEEL, CHROME, 6); M.tube([(-1.46, sole + .84, -.50), (-1.56, sole + 1.30, -.50), (-1.56, sole + 1.30, .50), (-1.46, sole + .84, .50)], .016, STEEL, CHROME, 6)
        for z in (-.27, .27): seam(M, (-.899, sole + .12, z - .22), (-.899, sole + .12, z + .22), side=(1, 0, 0)); seam(M, (-.899, sole + .72, z - .22), (-.899, sole + .72, z + .22), side=(1, 0, 0))
        M.box((-2.62, sole + .18, -.62), (.70, .34, .42), GEL, (226, 228, 226), r=.03); M.box((-2.62, sole + .385, -.62), (.72, .08, .44), GEL, (44, 108, 148), r=.03)                                  # a cool box
        M.box((-1.545, sole + 1.10, -.28), (.03, .44, .34), CLOTH, (222, 112, 88), r=.012); coil(M, (-3.75, sole, .72), .17, 0)                      # a towel over the bar, a rope
    # The hard top on four bent legs, with an electronics box under it, rod holders behind and aerials.
    top = 2.62; plan = rounded(-1.76, 1.12, 1.07, .30, 4 if q == 0 else 1); M.slab(plan, top, top + .1, GEL, WHITE, 2, r=.035 if q == 0 else 0, lift=lambda x, z: .06 * (1 - (z / 1.06) ** 2) - .012 * x)
    legs = (((.72, sole, .62), (.42, sole + 1.3, .62), (.5, top + .03, .84)), ((-1.02, sole, .64), (-1.0, sole + 1.35, .64), (-1.25, top + .03, .84)))
    for g in (1, -1):
        for leg in legs: M.tube([(x, y, g * z) for x, y, z in curve(leg, 6 if q == 0 else 2)], .027, STEEL, CHROME, 7 if q == 0 else 3)
        if q == 0: M.tube([(.45, sole + 1.72, g * .66), (-1.06, sole + 1.72, g * .68)], .018, n=5); M.tube([(.5, top - .02, g * .84), (-1.25, top - .02, g * .84)], .018, n=5)
    if q == 0:
        for z in (-.7, -.35, 0, .35, .7): M.tube([(-1.8, top - .1, z), (-1.93, top + .24, z)], .028, STEEL, CHROME, 7)
        M.box((-.35, top - .13, 0), (.7, .16, .9), GEL, WHITE, r=.04); dome(M, (-.3, top + .24, 0), .27, 0); lamp(M, (.3, top - .07, .5), .06, (255, 240, 210)); lamp(M, (-1.4, top - .03, -.5), .06, (255, 240, 210))
        for z in (-.7, .35, .7): # fishing rods, each with its reel
            M.tube([(-1.87, top + .06, z), (-2.35, top + 1.3, z), (-2.75, top + 2.1, z)], [.012, .008, .003], RUBBER, (30, 60, 90), 3); M.tube([(-1.98, top + .30, z - .045), (-1.98, top + .30, z + .045)], .045, STEEL, (190, 160, 90), 7, caps=True)
    whip(M, (-.9, top + .1, .85), 2.4); whip(M, (-.9, top + .1, -.85), 2.4); M.tube([(-.9, top + .1, 0), (-.9, top + .6, 0)], .014, n=4); lamp(M, (-.9, top + .63, 0), .05, PALE)
    return M

def bitt(M, x, y, q, high=.70, wide=.22):
    """The post that something is towed by: two uprights and a bar across."""
    if q == 2: return
    n = 9 if q == 0 else 4
    for g in (1, -1): M.tube([(x, y, g * wide), (x, y + high, g * wide)], .05, STEEL, (120, 124, 128), n, caps=True)
    M.tube([(x, y + high * .72, -wide - .20), (x, y + high * .72, wide + .20)], .042, STEEL, (120, 124, 128), n, caps=True)
def collar(M, H, q, r=.15, col=(52, 55, 60), drop=.08):
    """A fat roll of foam along the sheer, held by straps."""
    for g in (1, -1):
        P = [(x, y - drop, g * z) for x, y, z in (H.sheer(t) for t in np.linspace(0, 1, [22, 7, 4][q]))]; M.tube(P, r, RUBBER, col, [10, 5, 3][q], caps=True)
        if q == 0:
            for t in (.12, .25, .38, .51, .64, .76, .87): a, b = H.sheer(t - .003), H.sheer(t + .003); M.tube([(x, y - drop, g * z) for x, y, z in (a, b)], r + .008, RUBBER, (24, 26, 29), 10)

def patrol(q):
    """The patrol boat: a closed wheelhouse whose windscreen leans forward, a foam roll round the hull, blue lamps on the roof, two outboards."""
    M = Mesh(); H = Hull(9.8, 2.9, .5, 1.02, 1.5, 1.25, chine=.84, chy=(-.02, .52), full=2.5, fine=1.75, mid=.42, flare=.95); sole = .40; G = (216, 220, 223); LINER = (92, 97, 102)
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=1)
    if q == 2:
        H.deck(M, 0, 1, DECK, (205, 205, 200), n=4, m=1, crown=-.3); M.box((.2, 1.95, 0), (2.9, 1.3, 1.9), GEL, G, taper=(1.02, .88)); M.box((.25, 1.98, 0), (2.9, .62, 1.94), GLASS, (16, 20, 26), taper=(1.03, .92))
        for z in (-.36, .36): outboard(M, -4.9, z, 2, (38, 40, 44), top=1.5)
        return M
    edge, low = well(M, H, .045, .985, .24, sole, q); H.deck(M, .985, 1, GEL, n=1, m=1, crown=0); foredeck(M, H, edge, sole, .36, 2.35, (150, 154, 156)); deckware(M, H, q, (.1, .55, .86)); collar(M, H, q)
    NAVY2, SKY = (20, 44, 92), (92, 150, 186)
    slash(H, M, .60, .085, .10, GEL, NAVY2, n=6 if q == 0 else 1); slash(H, M, .705, .022, .10, GEL, SKY, n=6 if q == 0 else 1); lettering(H, M, .115, .275, .34, .70, 1, 0, n=6 if q == 0 else 2)
    if q == 0: strake(H, M, .05, .12, .97, 22, .035, .05)
    # The wheelhouse, right half: a door, two side windows, a quarter pane and half of the windscreen; behind, an open doorway between two windows.
    sill, head = 1.50, 2.40; S = Mesh(); W = (GEL, G, 0); k = dict(q=q, wall=W)
    lo = [(-1.35, sole, 1.0), (-.50, sole, 1.0), (.90, sole, 1.0), (1.50, sole, .60), (1.54, sole, 0)]; mi = [(-1.35, sill, .98), (-.50, sill, .98), (.92, sill, .98), (1.42, sill, .60), (1.46, sill, 0)]
    hi = [(-1.30, head, .91), (-.46, head, .91), (1.08, head, .91), (1.64, head, .55), (1.68, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi): wall(S, a, b, c, d, *W)
    for i, e in enumerate(((.17, .10, .08, .10), (.06, .09, .06, .10), (.05, .045, .06, .10), (.05, .028, .06, .10))): window(S, mi[i], mi[i + 1], hi[i + 1], hi[i], e, r=(.10, .10, .06, .06)[i], **k)
    x = -1.35; wall(S, (x, sole, .36), (x, sole, 1.0), (x, 1.30, .985), (x, 1.30, .36), *W); window(S, (x, 1.30, .36), (x, 1.30, .985), (-1.30, head, .91), (-1.30, head, .36), (.08, .10, .08, .14), r=.08, **k)
    wall(S, (-1.302, 2.20, 0), (-1.302, 2.20, .36), (-1.30, head, .36), (-1.30, head, 0), *W)
    if q == 0:
        for a, b in (((-1.24, sole + .72, 1.0), (-1.24, sill, .982)), ((-.52, sole + .72, 1.0), (-.52, sill, .982))): seam(S, a, b, side=(0, .02, 1), w=.012)
        grip(S, (-1.36, 1.05, .985), (-1.33, 1.95, .95), (-.07, 0, .03), 0, .016); S.box((-1.12, sill - .13, 1.0), (.13, .03, .03), RUBBER, BLACK, r=.01); rail(S, [(-1.15, 2.50, .93), (-.1, 2.50, .95), (.95, 2.50, .95)], .09, 0, .015)
        S.tube([(1.47, sill + .04, .30), (1.62, sill + .55, .16)], .009, RUBBER, BLACK, 4); S.box((1.625, sill + .58, .155), (.02, .56, .03), RUBBER, BLACK, pitch=-.24)                    # a wiper
    M.both(S); roof = rounded(-1.58, 1.94, 1.05, .30, 4 if q == 0 else 1); M.slab(roof, head, head + .11, GEL, G, 0, r=.04 if q == 0 else 0, under=(GEL, LINER, 0))
    if q == 0:
        for g in (1, -1): # the word under the side windows, read from the left to the right on both sides
            a, b = (-.40, .90) if g > 0 else (.90, -.40); sign(M, (a, 1.13, g * 1.0), (b, 1.13, g * 1.0), (b, 1.41, g * .986), (a, 1.41, g * .986), 1, 0)
    # Inside: a dash with three screens, the wheel, two seats.
    M.box((1.06, sole + .52, 0), (.62, 1.04, 1.70), GEL, LINER, r=.05 if q == 0 else 0); M.box((.86, 1.47, 0), (.46, .10, 1.62), RUBBER, (30, 32, 35), r=.03 if q == 0 else 0, pitch=-.2)
    for z in (-.42, .42): seat(M, (-.42, sole + .74, z), q, (54, 58, 64), w=.50, high=.66, foot=sole)
    if q == 0:
        for z in (-.52, -.04, .44): M.box((.80, 1.62, z), (.05, .24, .38), RUBBER, BLACK, r=.012, pitch=-.2); M.box((.773, 1.622, z), (.012, .19, .33), SCREEN, (60, 150, 220), pitch=-.2)
        wheel(M, (.58, 1.34, .42), .18, 0, tilt=.7)
    # On the roof: the bar with the blue lamps, radar, a lamp to search with, a loudhailer, aerials, the white lamp on its post.
    M.box((-.35, 2.62, 0), (.26, .10, 1.36), RUBBER, BLACK, r=.03 if q == 0 else 0)
    for i in range(8): M.box((-.35, 2.70, -.56 + i * .16), (.22, .10, .145), LAMP, (30, 80, 255), 1, r=.03 if q == 0 else 0)
    dome(M, (.52, 2.66, 0), .28, q); searchlight(M, (1.48, 2.51, .56), q, .2); loudhailer(M, (1.42, 2.51, -.55), q); whip(M, (-1.2, 2.51, .8), 1.9); whip(M, (-1.2, 2.51, -.8), 1.9)
    M.tube([(-1.1, 2.51, 0), (-1.1, 3.2, 0)], .022, n=5 if q == 0 else 3); lamp(M, (-1.1, 3.24, 0), .06, PALE)
    if q == 0:
        M.tube([(-1.1, 2.98, -.34), (-1.1, 2.98, .34)], .014, STEEL, CHROME, 5)
        for z in (-.34, .34): M.tube([(-1.1, 2.98, z), (-1.1, 3.05, z)], .035, GEL, WHITE, 7, caps=True)
        hoop(M, (-1.41, 1.02, -.68), .24, .055, 'x', CLOTH, (244, 92, 22), 0); M.tube([(-1.42, .60, .66), (-1.42, .98, .66)], .06, GEL, (190, 26, 22), 8, caps=True)                       # a life ring, a fire extinguisher
    # The after deck: a locker to sit on, the towing post with its rope, the well for the engines.
    M.box((-2.72, sole + .23, 0), (.62, .46, 1.56), GEL, G, r=.04 if q == 0 else 0); cushion(M, (-2.72, sole + .50, 0), (.60, .10, 1.52), q, (56, 60, 66)); bitt(M, -3.62, sole, q); coil(M, (-3.55, sole, .78), .20, q, turns=4)
    M.box((-4.76, sole + .50, 0), (.30, .8, 2.68), GEL, G, r=.04 if q == 0 else 0); M.box((-4.45, sole + .02, 0), (.5, .04, 2.36), DECK, (150, 154, 156))
    for z in (-.38, .38): outboard(M, -4.92, z, q, (38, 40, 44), top=1.55, s=1.06, tint=0, band=(200, 204, 208))
    return M

def grey(q):
    """Linwood's boat, a good deal older: grey paint gone dull, thick black rubber round it, an upright wheelhouse that is open behind, one blue lamp that turns, water jets instead of outboards."""
    M = Mesh(); H = Hull(9.8, 3.0, .5, 1.04, 1.52, 1.1, chine=.87, chy=(-.02, .46), full=2.7, fine=1.9, mid=.44, flare=.8); sole = .40; OLD, LINER = (198, 200, 194), (120, 124, 120)
    H.build(M, [28, 10, 5][q], [6, 3, 1][q], [2, 1, 1][q], tint=4)
    if q == 2:
        H.deck(M, 0, 1, DECK, (150, 154, 150), n=4, m=1, crown=-.3); M.box((-.1, 1.95, 0), (2.6, 1.3, 1.8), GEL, OLD, taper=(.95, .92)); M.box((.02, 2.02, 0), (2.42, .6, 1.84), GLASS, (16, 20, 26), taper=(.95, .94)); return M
    floor = (DECK, (138, 142, 138)); edge, low = well(M, H, .045, .985, .24, sole, q, floor=floor, inside=(GEL, (178, 181, 176), 0)); H.deck(M, .985, 1, GEL, OLD, n=1, m=1, crown=0)
    foredeck(M, H, edge, sole, .36, 2.35, (138, 142, 138)); deckware(M, H, q, (.08, .5, .86))
    for g in (1, -1): # two rails of black rubber
        for y, r in ((-.07, .085), (-.40, .055)): P = [H.sheer(t) for t in np.linspace(0, 1 if r > .06 else .9, [20, 7][q])]; M.tube([(x, sy + y, g * ((z if r > .06 else H.z_at(x, sy + y)) + .01)) for x, sy, z in P], r, RUBBER, (34, 36, 38), 8 if q == 0 else 4, caps=True)
    lettering(H, M, .36, .53, .30, .60, 1, 0, n=6 if q == 0 else 2)
    # The wheelhouse, right half. The windows are small and stand upright, with wide frames.
    sill, head = 1.56, 2.42; S = Mesh(); W = (GEL, OLD, 0); k = dict(q=q, wall=W, r=.07, seal=.034)
    lo = [(-1.30, sole, .96), (-.15, sole, .96), (.78, sole, .96), (1.22, sole, .62), (1.24, sole, 0)]; mi = [(-1.30, sill, .95), (-.15, sill, .95), (.74, sill, .95), (1.12, sill, .61), (1.14, sill, 0)]
    hi = [(-1.30, head, .91), (-.15, head, .91), (.66, head, .91), (1.00, head, .58), (1.02, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi): wall(S, a, b, c, d, *W)
    for i, e in enumerate(((.12, .07, .07, .12), (.07, .08, .07, .12), (.06, .05, .07, .12), (.05, .04, .07, .12))): window(S, mi[i], mi[i + 1], hi[i + 1], hi[i], e, **k)
    if q == 0:
        rail(S, [(-1.35, 2.54, .88), (-.3, 2.54, .90), (.75, 2.54, .90)], .10, 0, .018, col=(150, 152, 150)); grip(S, (-1.31, .95, .97), (-1.31, 1.9, .94), (-.07, 0, .02), 0, .017, (150, 152, 150))
        S.tube([(1.16, sill + .02, .34), (1.10, sill + .45, .18)], .010, RUBBER, BLACK, 4)
    M.both(S); M.slab(rounded(-1.72, 1.24, 1.00, .16, 3 if q == 0 else 1), head, head + .12, GEL, OLD, 0, r=.03 if q == 0 else 0, under=(GEL, LINER, 0))
    M.box((.86, sole + .56, 0), (.50, 1.12, 1.68), GEL, LINER, r=.04 if q == 0 else 0)
    for z in (-.40, .40): seat(M, (-.62, sole + .74, z), q, (92, 78, 62), w=.46, high=.52, arms=False, foot=sole)
    if q == 0:
        wheel(M, (.44, 1.42, 0), .22, 0, tilt=.9); M.box((.66, 1.60, .5), (.10, .22, .30), RUBBER, BLACK, r=.02); M.box((.607, 1.605, .5), (.012, .16, .22), SCREEN, (70, 190, 110)); M.box((.70, 1.60, -.45), (.16, .14, .24), RUBBER, BLACK, r=.02)
    # On the roof: the one blue lamp on a post, an old radar with a bar that would turn, two long aerials, a big lamp, the white one on the mast.
    n = 10 if q == 0 else 5; M.tube([(.35, 2.53, 0), (.35, 3.32, 0)], .028, STEEL, (150, 152, 150), n); M.tube([(.35, 3.30, 0), (.35, 3.35, 0)], .10, RUBBER, BLACK, n, caps=True); M.tube([(.35, 3.35, 0), (.35, 3.49, 0)], .085, LAMP, (30, 80, 255), n, 2, caps=True)
    M.tube([(-.5, 2.53, 0), (-.5, 3.5, 0)], .032, STEEL, (150, 152, 150), 6 if q == 0 else 3); lamp(M, (-.5, 3.55, 0), .06, PALE); M.box((-.5, 3.04, 0), (.24, .16, .26), GEL, OLD, r=.04 if q == 0 else 0); M.box((-.5, 3.17, 0), (.10, .10, 1.15), GEL, (222, 222, 214), yaw=.5, r=.03 if q == 0 else 0)
    whip(M, (-1.3, 2.53, .78), 2.6, lean=-.1); whip(M, (-1.3, 2.53, -.78), 2.6, lean=-.1); searchlight(M, (.95, 2.54, -.55), q, -.1); loudhailer(M, (.95, 2.54, .5), q)
    # The after deck: a box over the engine to sit on, slots to let it breathe, the towing post, the jets.
    M.box((-3.05, sole + .22, 0), (1.46, .44, 1.56), GEL, (150, 154, 150), r=.03 if q == 0 else 0); bitt(M, -4.15, sole, q, .74); M.box((-4.76, sole + .46, 0), (.28, .72, 2.80), GEL, OLD, r=.04 if q == 0 else 0); jets(M, -4.9, .28, q)
    if q == 0:
        lid(M, -3.05, sole + .44, 0, 1.2, 1.3, 0); louvre(M, (-2.318, sole + .12, -.45), (0, 0, .9), (0, .20, 0), 4, 0); coil(M, (-4.05, sole, .84), .20, 0, (150, 140, 118), 4); hoop(M, (-1.52, 1.02, .965), .24, .055, 'z', CLOTH, (206, 98, 50), 0)
    return M

def tow(q):
    """The tow boat: broad and low, a small house behind the middle, an open deck in front of it with a winch, old tyres along its sides, an amber lamp on a short mast."""
    M = Mesh(); H = Hull(9.8, 3.3, .55, .88, 1.34, .75, chine=.90, chy=(-.02, .42), full=3.4, fine=2.4, mid=.5, flare=.5); sole = .58; HOUSE = (226, 224, 214); IRON = (70, 74, 76)
    H.build(M, [24, 9, 5][q], [5, 2, 1][q], [2, 1, 1][q], tint=1)
    if q == 2:
        H.deck(M, 0, 1, DECK, (120, 118, 110), n=4, m=1, crown=-.1); M.box((-1.45, 1.66, 0), (1.8, 1.9, 1.6), GEL, HOUSE); M.box((-1.45, 2.06, 0), (1.84, .55, 1.64), GLASS, (16, 20, 26)); M.box((-1.45, 2.62, 0), (2.1, .1, 1.8), GEL, WHITE, 2); return M
    edge, low = well(M, H, .03, .955, .16, sole, q, floor=(DECK, (118, 116, 108)), inside=(GEL, (96, 104, 100), 0)); H.deck(M, .955, 1, GEL, (96, 104, 100), n=1, m=1, crown=0); deckware(M, H, q, (.08, .46, .8))
    if q == 0: lettering(H, M, .70, .765, .46, .58, 0, 1)
    for g in (1, -1): # a rubber roll along the sheer that grows thick at the bow, and tyres
        T = np.linspace(0, 1, [18, 7][q]); M.tube([(x, y - .07, g * z) for x, y, z in (H.sheer(t) for t in T)], [.075 + .085 * sstep(.72, .9, t) for t in T], RUBBER, (30, 32, 34), 9 if q == 0 else 4, caps=True)
        for t in (.16, .37, .58): x, y, z = H.sheer(t); hoop(M, (x, y - .34, g * (H.z_at(x, y - .34) + .10)), .24, .10, 'z', RUBBER, (26, 27, 29), q, n=12, m=6)
    if q == 0:
        for g in (1, -1): M.box((4.52, .92, g * .42), (.26, .86, .30), RUBBER, (32, 34, 36), r=.05)                       # what it pushes with
    M.box((-4.74, .70, 0), (.32, .34, 3.06), GEL, (96, 104, 100), r=.04 if q == 0 else 0); M.tube([(-4.80, .92, -.7), (-4.80, .92, .7)], .055, STEEL, (150, 152, 150), 9 if q == 0 else 4, caps=True)
    # The house, right half, with a window on each side and a doorway behind.
    sill, head = 1.62, 2.46; S = Mesh(); W = (GEL, HOUSE, 0); k = dict(q=q, wall=W, r=.07, seal=.03); x0, x1 = -2.36, -.58
    lo = [(x0, sole, .80), (x1, sole, .80), (x1 + .06, sole, 0)]; mi = [(x0, sill, .80), (x1, sill, .80), (x1 + .06, sill, 0)]; hi = [(x0, head, .77), (x1 - .06, head, .77), (x1, head, 0)]
    for a, b, c, d in zip(lo, lo[1:], mi[1:], mi): wall(S, a, b, c, d, *W)
    window(S, mi[0], mi[1], hi[1], hi[0], (.30, .16, .06, .14), **k); window(S, mi[1], mi[2], hi[2], hi[1], (.08, .035, .06, .14), **k)
    wall(S, (x0, sole, .34), (x0, sole, .80), (x0, head, .77), (x0, head, .34), *W); wall(S, (x0, 2.22, 0), (x0, 2.22, .34), (x0, head, .34), (x0, head, 0), *W)
    S.box(((x0 + x1) / 2, 1.42, .806), (x1 - x0, .14, .012), GEL, WHITE, 2)                                                   # a yellow band
    if q == 0: rail(S, [(x0 + .05, 2.56, .78), (-1.45, 2.56, .80), (x1 - .1, 2.56, .80)], .09, 0, .017, col=(150, 152, 150)); grip(S, (x0 - .005, 1.1, .74), (x0 - .005, 1.95, .72), (-.07, 0, 0), 0, .017, (150, 152, 150))
    M.both(S); M.slab(rounded(-2.60, -.34, .92, .12, 3 if q == 0 else 1), head, head + .10, GEL, WHITE, 2, r=.03 if q == 0 else 0, under=(GEL, (150, 152, 148), 0))
    M.box((-.86, sole + .52, 0), (.44, 1.04, 1.46), GEL, (110, 114, 112), r=.03 if q == 0 else 0); seat(M, (-1.80, sole + .74, 0), q, (60, 58, 54), w=.48, high=.5, foot=sole)
    if q == 0: wheel(M, (-1.18, 1.52, 0), .20, 0, tilt=.8); M.box((-.94, 1.70, -.40), (.05, .20, .30), RUBBER, BLACK, r=.012); M.box((-.968, 1.70, -.40), (.012, .15, .25), SCREEN, (60, 150, 220))
    # The mast with its amber lamp, an exhaust, a lamp over the after deck.
    n = 10 if q == 0 else 5; iron = (150, 152, 150); M.tube([(-1.6, 2.55, 0), (-1.6, 3.96, 0)], .035, STEEL, iron, 7 if q == 0 else 3)
    M.tube([(-1.6, 3.94, 0), (-1.6, 3.98, 0)], .11, RUBBER, BLACK, n, caps=True); M.tube([(-1.6, 3.98, 0), (-1.6, 4.13, 0)], .09, LAMP, (255, 150, 20), n, 3, caps=True); M.tube([(-2.18, 1.2, .62), (-2.18, 3.0, .62), (-2.32, 3.12, .62)], .055, STEEL, (60, 56, 52), n, caps=True)
    M.tube([(-2.5, 2.52, 0), (-2.68, 2.96, 0)], .02, STEEL, iron, 5 if q == 0 else 3); lamp(M, (-2.7, 3.0, 0), .09, (255, 226, 180)); whip(M, (-2.3, 2.55, -.7), 2.2)
    if q == 0: M.tube([(-1.6, 3.45, -.42), (-1.6, 3.45, .42)], .016, STEEL, iron, 5); M.tube([(-1.6, 3.94, 0), (-.5, 2.56, 0)], .008, STEEL, iron, 3); M.box((-1.6, 3.10, 0), (.2, .14, .2), GEL, WHITE, r=.03); M.box((-1.6, 3.22, 0), (.09, .09, .9), GEL, WHITE, r=.03, yaw=.7)
    # The fore deck: a winch with its rope, a crate, ropes. Behind the house the towing post.
    drum = [(.55, sole + .34, z) for z in (-.34, -.33, .33, .34)]; M.tube([drum[0], drum[1]], .27, STEEL, IRON, n + 2, caps=True); M.tube([drum[2], drum[3]], .27, STEEL, IRON, n + 2, caps=True); M.tube([drum[1], drum[2]], .19, CLOTH, (196, 186, 150), n + 2)
    for g in (1, -1): M.box((.55, sole + .19, g * .42), (.34, .38, .07), GEL, WHITE, 2)
    M.box((.55, sole + .26, -.66), (.36, .42, .36), GEL, IRON, r=.03 if q == 0 else 0); M.box((2.65, sole + .20, -.62), (.70, .40, .52), GEL, (176, 120, 30), r=.02 if q == 0 else 0)
    coil(M, (2.9, sole, .55), .30, q, (196, 186, 150), 5); coil(M, (3.0, sole + .1, .50), .24, q, (170, 160, 128), 3); bitt(M, -3.55, sole, q, .82, .26); coil(M, (-4.2, sole, .7), .26, q, (196, 186, 150), 5)
    if q == 0:
        for g in (1, -1): P = [H.sheer(t) for t in np.linspace(.66, .93, 5)]; rail(M, [(x, y + .012, g * (z - .08)) for x, y, z in P], .46, 0, .018, 2, (196, 150, 20), mid=True)
    return M

def indoors(M):
    """Marks what stands in a cabin, so that at night it is lit by the lamps in there."""
    M.m = [(m, r, g, b, INDOORS) if t == 0 and m in (GEL, VINYL, TEAK, DECK, RUBBER, CLOTH) else (m, r, g, b, t) for m, r, g, b, t in M.m]; return M
def cruiser(q):
    """The white cruiser of 16 m: a long fore deck with a sunbed, a saloon behind one sweep of dark glass that can be seen into, an open cockpit with sofas, a teak platform behind."""
    M = Mesh(); H = Hull(15.2, 4.6, .8, 1.5, 2.35, 2.3, chine=.86, chy=(-.02, .46), full=2.7, fine=1.8, mid=.36, flare=.75, sag=.06); sole = 1.02; CREAM2, OAK = (226, 220, 206), (150, 112, 74)
    H.build(M, [32, 12, 5][q], [7, 3, 2][q], [2, 1, 1][q], tint=1, rub=(.05, .08, STEEL, CHROME) if q == 0 else None)
    if q == 2:
        H.deck(M, .0, 1, GEL, WHITE, n=5, m=1, crown=.12); M.box((-.9, 2.5, 0), (6.6, 1.5, 3.3), GLASS, (16, 21, 27), taper=(.62, .8), shift=-.4); M.box((-2.0, 3.3, 0), (5.0, .14, 3.0), GEL, WHITE, 0)
        M.box((-8, .42, 0), (1.3, .12, 4.0), TEAK, TAN); stripe(H, M, .5, .7, .3, .8, 3, GLASS, (16, 21, 27)); return M
    # The hull: a long window in a steel frame, a rail against the spray, a crease under the sheer, slots for the engines to breathe.
    stripe(H, M, .50, .72, .26, .80, 20 if q == 0 else 5, GLASS, (14, 19, 25), out=.012 if q == 0 else .03)
    if q == 0:
        stripe(H, M, .465, .745, .25, .81, 20, STEEL, (190, 194, 198), out=.006); strake(H, M, .06, .05, .97, 24, .05, .06); strake(H, M, .84, .02, .95, 24, .018, .05)
        for i in range(4): stripe(H, M, .56 + i * .055, .588 + i * .055, .115, .185, 2, RUBBER, (26, 28, 30), out=.006)
    # The fore deck; behind it the side decks, wide where the saloon stands on them, and the floor of saloon and cockpit.
    tA, tM, tB = .003, .278, .60; wall(M, (-7.55, sole, -1.76), (-7.55, sole, 1.76), (-7.55, 1.5, 1.76), (-7.55, 1.5, -1.76))
    H.deck(M, tB, 1, GEL, WHITE, n=12 if q == 0 else 4, m=3 if q == 0 else 1, crown=.17)
    teak = (TEAK, TAN); room = (TEAK, OAK, INDOORS); e1, _ = well(M, H, tA, tM, .42, sole, q, n=8, floor=teak, inside=(GEL, WHITE, 0)); e2, _ = well(M, H, tM, tB, .64, sole, q, n=10, floor=room, inside=(GEL, CREAM2, INDOORS))
    a, b = e1[-1], e2[0]
    for g in (1, -1): wall(M, (a[0], sole, g * b[2]), (a[0], sole, g * a[2]), (a[0], a[1], g * a[2]), (a[0], a[1], g * b[2]))
    x, y, z = e2[-1]; wall(M, (x, sole, -z), (x, sole, z), (x, y + .15, z), (x, y + .15, -z), GEL, CREAM2, INDOORS)
    # The saloon: a white wall, then dark glass all round to the roof with slim posts between the panes. It is open to the cockpit.
    k = 7 if q == 0 else 3; plan = lambda x0, x1, w, nose: oblong(x0, x1, w, w * .98, nose, k, 2.2); low, sill, head = plan(-3.4, 3.7, 1.74, 2.7), plan(-3.4, 3.05, 1.64, 2.55), plan(-3.5, 1.0, 1.43, 1.65); y1, y2 = 2.40, 3.27
    deck = lambda x, z: (H.sheer_y((x + 7.6) / 15.2) + .01 + (.17 * (1 - (z / max(.3, H.sheer((x + 7.6) / 15.2)[2])) ** 2) if x > 1.55 else 0)) - .02
    rows = lambda p, y: [(x, y(x, z) if callable(y) else y, z) for x, z in p]; A, B, C = rows(low, deck), rows(sill, y1), rows(head, y2); n = len(A)
    M.grid([A, B], GEL, WHITE); M.grid([[(x - .015, y, z * .985) for x, y, z in A], [(x - .015, y, z * .985) for x, y, z in B]], GEL, CREAM2, INDOORS); M.grid([B, C], CLEAR, SMOKE, 3, double=True)
    if q == 0:
        M.tube(B, .022, RUBBER, (24, 26, 28), 5); M.tube(C, .03, RUBBER, (24, 26, 28), 5)
        for i in (0, 1, 3, 5, 9, 11, 13, n - 1 - 1, n - 1):
            if i < n: M.tube([B[i], C[i]], .036 if i not in (0, n - 1) else .055, GEL, WHITE, 6)
        for z in (-.5, .5): M.tube([(2.66, 2.47, z), (1.72, 2.93, z + .3)], .012, RUBBER, BLACK, 4); M.tube([(1.95, 2.83, z - .02), (1.50, 3.05, z + .62)], .014, RUBBER, BLACK, 4)
    # The roof with a glass panel in it. Its underside is lined, with small lamps.
    roof = oblong(-4.75, 1.32, 1.64, 1.56, 1.55, 7 if q == 0 else 3, 2.3); bend = lambda x, z: .1 * (1 - (z / 1.6) ** 2) - .012 * (x + 1) ** 2
    M.slab(roof, 3.26, 3.40, GEL, WHITE, 0, r=.055 if q == 0 else 0, lift=bend, under=(GEL, CREAM2, INDOORS)); M.box((-1.4, 3.485, 0), (2.4, .05, 1.7), GLASS, (22, 28, 34), r=.02 if q == 0 else 0)
    for x in ((-4.2, -3.0, -1.9, -.8, .2) if q == 0 else (-4.2, -1.4)):
        for z in (-.7, .7): lamp(M, (x, 3.255 + bend(x, z), z), .055, (255, 226, 180))
    # What carries the roof behind: on each side a raked frame with an opening in it.
    S = Mesh(); p = [(-4.85, 1.62, 1.90), (-3.42, 1.62, 1.90), (-3.22, 3.30, 1.54), (-4.55, 3.30, 1.54)]; inner = [(x, y, z - .10) for x, y, z in p]; W = (GEL, WHITE, 0)
    window(S, *p, (.26, .30, .30, .26), q, r=.12, wall=W, seal=.02); window(S, inner[1], inner[0], inner[3], inner[2], (.30, .26, .30, .26), q, r=.12, wall=W, seal=.02)
    for i, j in ((0, 3), (1, 2)): wall(S, p[i], inner[i], inner[j], p[j])
    M.both(S)
    # In the saloon: the helm at the right with two seats, a sofa along the left side, a galley along the right one.
    I = Mesh(); I.slab([(x * .97, z * .97) for x, z in oblong(.95, 3.02, 1.60, 1.56, 2.4, 5, 2.2)], 2.34, 2.385, RUBBER, (44, 46, 50)); I.box((1.02, 1.66, .55), (.55, 1.28, 1.65), GEL, (70, 72, 78), r=.05 if q == 0 else 0); I.box((1.0, 1.55, -.95), (.5, 1.06, 1.2), GEL, OAK)
    for z in (.18, .80): seat(I, (-.52, sole + .82, z), q, (214, 206, 190), w=.56, high=.70, foot=sole)
    sofa(I, (-2.95, -1.30), (-.35, -1.30), sole, q, (206, 200, 188), side=1, deep=.62, back=.44, long=.86); I.box((-2.15, sole + .45, 1.33), (1.5, .90, .56), GEL, OAK, r=.02 if q == 0 else 0); I.box((-2.15, sole + .92, 1.33), (1.54, .04, .60), GEL, (52, 52, 54))
    if q == 0:
        wheel(I, (.60, 2.16, .55), .20, 0, tilt=.75); I.box((-1.75, sole + .60, -.55), (.75, .04, .55), TEAK, OAK, r=.015); I.tube([(-1.75, sole, -.55), (-1.75, sole + .58, -.55)], .035); I.tube([(-1.85, sole + .94, 1.45), (-1.85, sole + 1.18, 1.45), (-1.85, sole + 1.16, 1.30)], .012)
        for z in (.16, .55, .94): I.box((.80, 2.40, z), (.06, .24, .35), RUBBER, BLACK, r=.012, pitch=-.3); I.box((.767, 2.405, z), (.012, .19, .30), SCREEN, (60, 150, 220), pitch=-.3)
    M.join(indoors(I))
    # The cockpit: a sofa across the stern and one along the left side, a teak table, a bar at the right.
    sofa(M, (-6.88, -1.62), (-6.88, 1.05), sole, q, side=-1, deep=.70, back=.42, long=.9); sofa(M, (-6.35, -1.50), (-4.55, -1.50), sole, q, side=1, deep=.62, back=.42, long=.9)
    M.box((-5.55, sole + .66, -.28), (1.05, .05, .72), TEAK, TAN, r=.02 if q == 0 else 0); M.tube([(-5.55, sole, -.28), (-5.55, sole + .64, -.28)], .045); M.box((-4.25, sole + .46, 1.42), (1.10, .92, .60), GEL, WHITE, r=.05 if q == 0 else 0); M.box((-4.25, sole + .94, 1.42), (1.14, .04, .64), TEAK, TAN)
    lamp(M, (-4.2, 3.22, .7), .07, (255, 226, 180)); lamp(M, (-4.2, 3.22, -.7), .07, (255, 226, 180))
    # The stern: a low wall with a passage at the right, steps, and the platform just over the water.
    M.box((-7.42, sole + .42, -.42), (.24, .84, 3.0), GEL, WHITE, r=.06 if q == 0 else 0); M.slab([(-8.80, 1.62), (-8.62, 1.86), (-7.55, 2.02), (-7.55, -2.02), (-8.62, -1.86), (-8.80, -1.62)], .34, .46, GEL, WHITE, 0, r=.035 if q == 0 else 0, top=(TEAK, TAN, 0))
    M.box((-7.78, .60, 1.50), (.42, .30, .72), GEL, WHITE, r=.04 if q == 0 else 0); M.box((-7.66, .87, 1.50), (.22, .26, .72), GEL, WHITE, r=.04 if q == 0 else 0)
    if q == 0:
        M.box((-7.78, .757, 1.50), (.36, .012, .64), TEAK, TAN); M.box((-7.66, 1.005, 1.50), (.18, .012, .64), TEAK, TAN); T = [(-7.605, .52, -1.7), (-7.605, .52, .9), (-7.605, 1.36, .9), (-7.605, 1.36, -1.7)]
        for a, b in zip(T, T[1:] + T[:1]): seam(M, a, b, side=(-1, 0, 0), w=.012)
        D = [(-7.605, 1.03, 1.14), (-7.605, 1.03, 1.80), (-7.605, 1.47, 1.80), (-7.605, 1.47, 1.14)]                          # the door that the steps lead to
        for a, b in zip(D, D[1:] + D[:1]): seam(M, a, b, side=(-1, 0, 0), w=.012)
        for z in (-1.86, 1.02): grip(M, (-7.60, .80, z), (-7.60, 1.42, z), (-.09, 0, 0), 0, .018)
        for z in (.62, .94): M.tube([(-8.76, .44, z), (-8.92, .30, z), (-8.92, -.30, z)], .018, STEEL, CHROME, 5)
        for y in (.18, -.06): M.tube([(-8.92, y, .62), (-8.92, y, .94)], .018, STEEL, CHROME, 5)
        for x in (-4.62, -4.25, -3.88): seam(M, (x, sole + .12, 1.12), (x, sole + .84, 1.12), side=(0, 0, -1))
        for i in range(1, 10): seam(M, (-8.72, .461, -1.7 + i * .34), (-7.6, .461, -1.7 + i * .34), w=.006)
    # On the roof: the mast with radar and two domes, aerials, a horn.
    M.box((-3.68, 3.60, 0), (.62, .36, .50), GEL, WHITE, r=.09 if q == 0 else 0, taper=(.55, .7), shift=-.10); M.box((-3.80, 3.80, 0), (.26, .07, 1.55), GEL, WHITE, r=.03 if q == 0 else 0)
    dome(M, (-3.80, 3.99, 0), .33, q); whip(M, (-3.9, 3.45, 1.0), 2.6); whip(M, (-3.9, 3.45, -1.0), 2.6)
    for z in (-.66, .66): M.ball((-3.80, 3.98, z), .15, GEL, WHITE, n=10 if q == 0 else 5, m=6 if q == 0 else 3, squash=(1, 1.15, 1))
    M.tube([(-3.95, 3.78, 0), (-3.95, 5.15, 0)], .020, n=5 if q == 0 else 3); lamp(M, (-3.95, 4.55, 0), .07, PALE)
    if q == 0: loudhailer(M, (.55, 3.43, .55), 0)
    # Forward: a sunbed with headrests, hatches, the windlass and the anchor, a rail right round.
    for z in ((-.64, 0, .64) if q == 0 else (0,)):
        w = .62 if q == 0 else 1.9; cushion(M, (4.55, 2.43, z), (1.75, .15, w), q, CREAM, .05, pitch=.02); cushion(M, (3.50, 2.50, z), (.62, .15, w - .02), q, (214, 204, 182), .055, pitch=-.42)
    if q == 0:
        M.box((5.95, 2.515, 0), (.52, .05, .52), GLASS, (20, 26, 32), r=.02); M.box((5.95, 2.50, 0), (.60, .03, .60), STEEL, CHROME, r=.01); M.box((6.95, 2.50, 0), (.74, .06, .14), STEEL, CHROME, r=.015); M.tube([(6.55, 2.44, 0), (6.55, 2.62, 0)], .075, STEEL, CHROME, 9, caps=True)
        M.tube([(7.30, 2.46, 0), (7.52, 2.26, 0), (7.42, 2.02, 0)], .032, STEEL, CHROME, 6); M.box((7.36, 2.04, 0), (.10, .05, .40), STEEL, CHROME, r=.02)
        for g in (1, -1):
            for t in (.08, .5, .9): x, y, z = H.sheer(t); cleat(M, (x, y + .03, g * (z - .17)), 0, .34)
    P = [H.sheer(t) for t in np.linspace(.40, .985, 13 if q == 0 else 5)]; rail(M, [(x, y + .015, z - .1) for x, y, z in P] + [(x, y + .015, -(z - .1)) for x, y, z in P[::-1]], .56, q, .018, 2, mid=True); return M

# The strings of lamps of a birthday, hung where src/gfx/boats/looks.ts (STRINGS) has their light.
HUNG = [((7.1, 2.75, 0), (-3.95, 5.1, 0), .75, 17), ((-3.95, 5.1, 0), (-7.6, 2.0, 0), .3, 7), ((1.7, 3.5, -1.85), (-5.4, 3.5, -1.95), .16, 11), ((1.7, 3.5, 1.85), (-5.4, 3.5, 1.95), .16, 11)]
def strings(q):
    """Wires with a bulb every half metre or so, from the bow over the mast to the stern and along both sides of the roof."""
    M = Mesh()
    for a, b, sag, n in HUNG:
        P = [(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) - sag * 4 * i / n * (1 - i / n), lerp(a[2], b[2], i / n)) for i in range(n + 1)]
        if q < 2: M.tube(P, .009, RUBBER, (30, 30, 32), 3)
        for x, y, z in P: M.ball((x, y - .03, z), [.045, .055, .08][q], LAMP, (255, 206, 130), n=[6, 4, 4][q], m=[4, 2, 2][q])
    return M
