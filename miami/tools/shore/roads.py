# Finds the line of the roads that cross the water, from the ground grid, and joins them to the bridges.   python -I roads.py <public/world> <public/shore> [picture.png]
# Out: roads.json, a list of {w, main, p: [[x, z], ...], b: [[first point, last point, bridge], ...]}. On land the road follows the middle of the painted road; on a bridge it is the bridge's own line.
import json, sys, zlib, heapq, numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt
WORLD, OUT = sys.argv[1:3]; W, H, C, HX, HZ = 1960, 1840, 2.5, 2450, 2300
paint = np.frombuffer(zlib.decompress(open(f'{WORLD}/ground.bin', 'rb').read(), -15), np.uint8).reshape(H, W)
B = json.load(open(f'{WORLD}/built.json'))['bridges']
road = paint == 5; D = edt(road); inland = edt(paint != 0)
cost = np.where(road, 1 + 4 / (1 + D), 14.); cost[paint == 0] = 60; cost[paint == 7] = 90; cost[inland < 3] += 8
cost = cost.tolist() # plain numbers are quicker one at a time
cell = lambda p: (min(H - 1, max(0, int((p[1] + HZ) / C))), min(W - 1, max(0, int((p[0] + HX) / C))))
spot = lambda c: np.array([(c[1] + .5) * C - HX, (c[0] + .5) * C - HZ])


def walk(a, b=None, far=90, way=None):
    """The cheapest way from a to b. Without b: to the spot `far` metres off along the road that keeps straightest on in the direction `way`."""
    s = cell(a); goal = cell(b) if b is not None else None; best = {s: 0.}; frm = {}; q = [(0., s)]; ends = []; done = set()
    ax, az = float(a[0]), float(a[1])
    while q:
        _, c = heapq.heappop(q)
        if c in done: continue
        done.add(c); d = best[c]
        if c == goal: break
        if not goal:
            ox, oz = (c[1] + .5) * C - HX - ax, (c[0] + .5) * C - HZ - az; on = ox * way[0] + oz * way[1]
            if on < -4: continue
            if ox * ox + oz * oz > far * far:
                ends.append((d - 1.5 * on, c))
                if len(ends) > 60: break
                continue
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                n = (c[0] + i, c[1] + j)
                if (i or j) and 0 <= n[0] < H and 0 <= n[1] < W and n not in done:
                    e = d + cost[n[0]][n[1]] * (1.414 if i and j else 1.)
                    if e < best.get(n, 1e18):
                        best[n] = e; frm[n] = c
                        heapq.heappush(q, (e + (1.2 * ((n[0] - goal[0]) ** 2 + (n[1] - goal[1]) ** 2) ** .5 if goal else 0.), n))
    c = goal if goal else (min(ends)[1] if ends else s); P = [c]
    while c in frm: c = frm[c]; P.append(c)
    return np.array([spot(c) for c in P[::-1]])


def smooth(P, a, b, step=9.):
    P = np.vstack([a, P[1:-1], b]) if len(P) > 2 else np.array([a, b], float); k = min(14, max(1, len(P) // 3)); ker = np.ones(2 * k + 1) / (2 * k + 1)
    for _ in range(3):
        Q = np.pad(P, ((k, k), (0, 0)), mode='reflect', reflect_type='odd'); P = np.c_[np.convolve(Q[:, 0], ker, 'valid'), np.convolve(Q[:, 1], ker, 'valid')]; P[0] = a; P[-1] = b
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(1, int(round(s[-1] / step))); t = np.linspace(0, s[-1], n + 1)
    return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]


gap = lambda p, q: float(np.hypot(*(np.asarray(p) - q)))


def chain(ids, main, before=None, after=None):
    P = []; marks = []; line = [np.array(B[i]['p'], float) for i in ids]
    def add(q):
        for p in q:
            if not P or gap(p, P[-1]) > .5: P.append(np.array(p, float))
    for k in range(len(line)): # turn each bridge so that it starts where the one before ended
        if k:
            if gap(line[k][0], line[k - 1][-1]) > gap(line[k][-1], line[k - 1][-1]): line[k] = line[k][::-1]
        elif len(line) > 1 and min(gap(line[0][0], e) for e in (line[1][0], line[1][-1])) < min(gap(line[0][-1], e) for e in (line[1][0], line[1][-1])): line[0] = line[0][::-1]
    if len(line) == 1 and before and gap(line[0][0], before) > gap(line[0][-1], before): line[0] = line[0][::-1]
    d0 = line[0][0] - line[0][1]; d0 /= np.hypot(*d0); d1 = line[-1][-1] - line[-1][-2]; d1 /= np.hypot(*d1)
    q = walk(line[0][0], before, way=d0); add(smooth(q, line[0][0], q[-1])[::-1])
    for k, b in enumerate(line):
        if k: a = line[k - 1][-1]; add(smooth(walk(a, b[0]), a, b[0]) if gap(a, b[0]) > 60 else [a, b[0]])
        i0 = len(P) - 1 if P and gap(P[-1], b[0]) < .5 else len(P); add(b); marks.append([i0, len(P) - 1, ids[k]])
    q = walk(line[-1][-1], after, way=d1); add(smooth(q, line[-1][-1], q[-1]))
    return {'w': round(float(min(max(B[i]['w'] for i in ids), 26)), 1), 'main': int(main), 'p': [[round(float(x), 1), round(float(z), 1)] for x, z in P], 'b': marks}


R = [chain([41, 2, 6], 1, (-1700, -1985), (760, -1955)), chain([4, 1], 1, (-1700, -650), (1130, 10)), chain([3, 26, 31, 30, 27, 33, 29, 28, 34, 20, 35, 13], 1, (-1650, -815), (900, -950)),
     chain([5], 1, (-1700, -330), (-600, 60)), chain([11, 0], 1, (-2330, 1380), (-300, 2200))]
MAIN = [(np.array(r['p']), r['w']) for r in R]
def meets(q): # a side road stops where it runs into one of the big ones
    for k in range(1, len(q)):
        for m, w in MAIN:
            a, b = m[:-1], m[1:]; d = b - a; u = np.clip(((q[k] - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-6), 0, 1); near = np.hypot(*(a + d * u[:, None] - q[k]).T).min()
            if near < w / 2 - 1: return q[:k + 1]
    return q
plain = smooth; smooth = lambda P, a, b, step=9.: meets(plain(P, a, b, 4.))[::2] if len(plain(P, a, b, 4.)) > 9 else meets(plain(P, a, b, 4.))
R += [chain([12, 10], 0), chain([40, 37], 0)]
used = {b[2] for r in R for b in r['b']}
R += [chain([i], 0) for i in range(len(B)) if i not in used]
json.dump(R, open(f'{OUT}/roads.json', 'w'), separators=(',', ':')); print(len(R), 'roads', sum(len(r['p']) for r in R), 'points')
if len(sys.argv) > 3:
    im = np.array([[60, 40, 20], [150, 160, 170], [60, 140, 60], [30, 80, 30], [150, 210, 230], [60, 60, 60], [150, 150, 150], [90, 90, 130]], np.uint8)[paint]
    for r in R: cv2.polylines(im, [np.int32([[(x + HX) / C * 16, (z + HZ) / C * 16] for x, z in r['p']])], False, (0, 255, 255) if r['main'] else (255, 255, 0), 2, cv2.LINE_AA, 4)
    cv2.imwrite(sys.argv[3], im)
