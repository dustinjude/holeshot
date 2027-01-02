# Cuts every body down to the shapes the game draws: near (a few metres), mid, far, and a stand-in that only casts the shadow.
#   python-with-blender lod.py <work folder> [names]        reads name.npz, writes name-lod.npz
import os, sys
import bpy
import numpy as np
from mathutils.kdtree import KDTree
from people import BODIES

W = sys.argv[1]
FACE = (0.655, 0.33, 0.96, 0.635)  # the front of the head in the skin's layout, as in cloth.py
# how many triangles each kind of thing gets: skin, hair, top, trousers, shoes, cap, glasses, belt
SIZE = {
    "near": {0: 2500, 1: 960, 2: 1160, 3: 700, 4: 260, 5: 260, 6: 112, 7: 88},
    "mid": {0: 560, 1: 140, 2: 184, 3: 124, 4: 48, 5: 104, 6: 14, 7: 0},
    "far": {0: 116, 1: 40, 2: 74, 3: 56, 4: 20, 5: 26, 6: 0},
    "shade": {0: 44, 1: 20, 2: 38, 3: 34, 4: 12, 5: 10, 6: 0},
}
# The four of the story are looked at from close by, and never more than two of them at once.
OWN = {
    "near": {0: 6400, 1: 2600, 2: 2600, 3: 1100, 4: 300, 5: 400, 6: 1200, 7: 200},
    "mid": {0: 1500, 1: 420, 2: 420, 3: 200, 4: 60, 5: 130, 6: 260, 7: 0},
    "far": {0: 260, 1: 80, 2: 110, 3: 64, 4: 20, 5: 26, 6: 0},
    "shade": SIZE["shade"],
}


def cut(P, F, UV, keep, n):
    """collapses edges until n triangles are left, last where `keep` is near 1 and never where it is 1; the picture coordinates go along"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new("m")
    me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], [tuple(map(int, f)) for f in F])
    lay = me.uv_layers.new(name="uv")
    lay.data.foreach_set("uv", np.asarray(UV, np.float32).reshape(-1))
    me.update()
    n += int((keep[F] >= 1).any(1).sum())  # what is not to be touched comes on top
    o = bpy.data.objects.new("m", me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    if n < len(F):
        g = o.vertex_groups.new(name="cut")
        for i, x in enumerate(np.where(keep >= 1, 0, 1 - np.clip(keep, 0, 0.99))):  # the cutting leaves alone what weighs nothing
            g.add([i], float(x), "REPLACE")
        m = o.modifiers.new("d", "DECIMATE")
        m.ratio = n / len(F)
        m.vertex_group = "cut"
        m.vertex_group_factor = 1.0
        m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier="d")
    me = o.data
    q = np.array([v.co for v in me.vertices]).reshape(-1, 3)
    f = np.array([p.vertices[:] for p in me.polygons]).reshape(-1, 3)
    uv = np.array([l.uv for l in me.uv_layers.active.data]).reshape(-1, 3, 2)
    return np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1), f, uv


def mend(P, F, UV, N):
    """Cutting leaves a few needles on edge and a few triangles folded over, which show as dark scratches. Each of them swaps a side with a neighbour, whichever swap leaves the two
    lying best along `N`, the way the body faces there."""
    F, UV = F.copy(), UV.copy()

    def lies(f):
        """how well a triangle lies: 1 flat along the body, 0 on edge or a needle, negative folded over"""
        c = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
        l = max(np.linalg.norm(P[f[(k + 1) % 3]] - P[f[k]]) for k in range(3))
        area = np.linalg.norm(c)
        thin = area / max(l, 1e-9) / max(0.0006, 0.035 * l)
        return float(c @ N[list(f)].sum(0)) / max(area * np.linalg.norm(N[list(f)].sum(0)), 1e-12) * min(1.0, thin)

    for _ in range(6):
        at = {(f[k], f[(k + 1) % 3]): (i, k) for i, f in enumerate(F) for k in range(3)}
        changed = 0
        for i in np.nonzero([lies(f) < 0.35 for f in F])[0]:
            best, was = None, 0.0
            for k in range(3):
                a, b, d = F[i][k], F[i][(k + 1) % 3], F[i][(k + 2) % 3]
                j, m = at.get((b, a), (-1, 0))
                if j < 0 or F[j][m] != b or F[j][(m + 1) % 3] != a or F[i][k] != a:
                    continue
                e = F[j][(m + 2) % 3]
                ua, ub, ud, vb, va, ue = UV[i][k], UV[i][(k + 1) % 3], UV[i][(k + 2) % 3], UV[j][m], UV[j][(m + 1) % 3], UV[j][(m + 2) % 3]
                if abs(ua - va).max() > 1e-4 or abs(ub - vb).max() > 1e-4 or d == e or (d, e) in at or (e, d) in at:
                    continue
                gain = min(lies((a, e, d)), lies((e, b, d))) - min(lies(F[i]), lies(F[j]))
                if gain > was + 0.02:
                    best, was = (j, (a, e, d), (ua, ue, ud), (e, b, d), (ue, ub, ud)), gain
            if best is None:
                continue
            j = best[0]
            F[i], UV[i], F[j], UV[j] = best[1], np.array(best[2]), best[3], np.array(best[4])
            for t in (i, j):
                for k in range(3):
                    at[(F[t][k], F[t][(k + 1) % 3])] = (t, k)
            changed += 1
        if not changed:
            break
    return F, UV


def crumbs(F, UV):
    """Cutting can tear a triangle or two off the edge of the hair, which would float beside the head."""
    at = np.arange(F.max() + 1)
    while True:  # every corner takes the lowest number it hangs together with
        low = at.copy()
        for i in range(3):
            np.minimum.at(low, F[:, i], at[F].min(1))
        if (low == at).all():
            break
        at = low
    ok = np.bincount(at[F[:, 0]], minlength=len(at))[at[F[:, 0]]] > 3
    return F[ok], UV[ok]


def facing(P, F, q):
    """the way the uncut shape faces at the spots `q`"""
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    n = np.zeros_like(P)
    for i in range(3):
        np.add.at(n, F[:, i], c)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    tree = KDTree(len(P))
    for i, p in enumerate(P):
        tree.insert(p, i)
    tree.balance()
    return np.array([n[tree.find(p)[1]] for p in q])


def weld(P, F):
    """the pieces of a garment touch without being joined; here they are joined, or the cutting would open the seams"""
    _, first, at = np.unique(np.round(P * 4000).astype(int), axis=0, return_index=True, return_inverse=True)
    F = at.reshape(-1)[F]
    ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    return first, F, ok


def closed(P, F, UV, w, eyes, balls):
    """What little is open between the lips is covered, or the sky would shine through the head. The simpler levels do without eyeballs (`balls`), their eyes are in the picture:
    there the two holes are covered as well, each with a cap as round as the eye."""
    after = {}
    sides = {(int(f[i]), int(f[(i + 1) % 3])) for f in F for i in range(3)}
    for a, b in sides:
        if (b, a) not in sides:
            after.setdefault(a, []).append(b)
    P, w, F, UV = list(P), list(w), list(F), list(UV)
    spot = {int(v): t for f, u in zip(F, UV) for v, t in zip(f, u)}
    top = eyes[:, 1].mean()
    while after:
        a = next(iter(after))
        loop = [a]
        while after.get(loop[-1]):
            b = after[loop[-1]].pop()
            if b == a:
                break
            loop.append(b)
        after = {k: v for k, v in after.items() if v}
        q = np.array([P[i] for i in loop])
        c = q.mean(0)
        if len(loop) < 3 or np.mean([w[i][5] for i in loop]) < 0.6 or c[0] < eyes[:, 0].min() or not top - 0.1 < c[1] < top + 0.03:
            continue
        if abs(c[1] - top) < 0.02 and abs(c[2]) > 0.015:
            if balls:
                continue
            ball = eyes[eyes[:, 2] * c[2] > 0]
            c = ball[ball[:, 0].argmax()] - [0.001, 0, 0]
        P.append(c), w.append(np.mean([w[i] for i in loop], 0))
        mid = np.mean([spot[i] for i in loop], 0)
        for i, v in enumerate(loop):
            o = loop[(i + 1) % len(loop)]
            F.append((o, v, len(P) - 1)), UV.append((spot[o], spot[v], mid))
    return np.array(P), np.array(F), np.array(UV), np.array(w)


BONES = 28
HANDS = [9, 10, 11, 12, 16, 17, 18, 19]
TIPS = [11, 18]  # the outer halves of the fingers


def flat_ears(P, uv, w):
    """From some way off an ear is only a few triangles, and what stands out from the head turns into a thorn. There it lies closer."""
    x0, y0, x1, y1 = FACE
    a, b = (uv[:, 0] - x0) / (x1 - x0), abs((uv[:, 1] - y0) / (y1 - y0) - 0.5)
    k = np.clip(1.6 - np.hypot((a - 0.64) / 0.09, (b - 0.44) / 0.07), 0, 1) * (w[:, 5] > 0.6)
    z = abs(P[:, 2])
    base = np.quantile(z[k > 0.3], 0.2)
    P = P.copy()
    P[:, 2] = np.sign(P[:, 2]) * (z - 0.6 * k * np.maximum(z - base, 0))
    return P


def zones(uv, w, hand, own=False):
    """How closely the skin keeps its shape, 0 to 1. The cutting takes the edge with the smallest length times this, so twice as much means triangles half as long. Fine round
    mouth, nose and eyes and on the hands, close enough at elbows and knees to bend, wide everywhere else. `uv` is the place in the skin's own layout, `w` the bones,
    `hand` how much hands get."""
    x0, y0, x1, y1 = FACE
    a, b = (uv[:, 0] - x0) / (x1 - x0), abs((uv[:, 1] - y0) / (y1 - y0) - 0.5)
    face = (w[:, 5] > 0.6) & (a > 0.3) & (a < 1.02) & (b < 0.34)
    legs = w[:, 20:28].sum(1) > 0.5
    k = np.where(legs, 0.14, 0.17)
    k = np.where(w[:, 5] > 0.6, 0.16, k)  # under the hair
    k = np.where(face, 0.6, k)
    ear = (1.0 if hand > 0.4 else 0.5) * np.clip(1.6 - np.hypot((a - 0.64) / 0.09, (b - 0.44) / 0.07), 0, 1) * (w[:, 5] > 0.6)
    k = np.where((w[:, 5] > 0.6) & own & (a > 0.3), np.maximum(k, 0.34), k)  # jaw and temples of those who have a face of their own
    k = np.maximum(k, 0.6 * ear)
    soft = lambda d: np.clip(1.6 - d, 0, 1)
    # close up the lips and the eyes have a shape of their own; from further off they are only in the picture, and their creases would be a heap of splinters
    lips = (1.0 if hand > 0.4 else -1.2) * soft(np.hypot((a - 0.83) / 0.06, b / 0.09))
    eyes = (1.0 if hand > 0.4 else -1.2) * soft(np.hypot((a - 0.6) / 0.05, (b - 0.12) / 0.07))
    few = np.minimum(lips, eyes)
    fine = np.where(few < 0, few, np.maximum.reduce([lips, eyes, soft(np.hypot((a - 0.69) / 0.085, b / 0.06))]))
    k = np.where(face, k + 0.38 * fine, k)
    joint = 4 * np.maximum.reduce([w[:, 7] * w[:, 8], w[:, 14] * w[:, 15], 0.8 * w[:, 20] * w[:, 21], 0.8 * w[:, 24] * w[:, 25], w[:, 8] * w[:, 9], w[:, 15] * w[:, 16]])
    k = np.maximum(k, k + (0.16 + 0.2 * ~legs) * np.clip(joint * 1.4, 0, 1))
    k = np.maximum(k, hand * np.clip(w[:, HANDS].sum(1) * 1.2 + 0.8 * w[:, TIPS].sum(1), 0, 1.8))
    return np.where(own & (ear > 0), 1.0, np.minimum(k, 0.99))  # an ear is all folds: it stays as it is


for name in sys.argv[2].split(",") if len(sys.argv) > 2 else [n for n in BODIES if os.path.exists(os.path.join(W, n + ".npz"))]:
    D = np.load(os.path.join(W, name + ".npz"), allow_pickle=True)
    ball = next(p for p in D["parts"] if p["name"] == "eyes")
    eyes = ball["P"][sorted({i for f in ball["F"] for i in f})]
    out = {}
    for level, size in (OWN if "like" in BODIES[name] else SIZE).items():
        got = []
        for part in D["parts"]:
            if part["name"] == ("hair-plain" if level == "near" else "hair"):
                continue
            at = 0
            tri, uv, kind = [], [], []
            for f, k in zip(part["F"], part["kind"]):
                for i in range(1, len(f) - 1):
                    tri.append((f[0], f[i], f[i + 1]))
                    uv.append((part["uv"][at], part["uv"][at + i], part["uv"][at + i + 1]))
                    kind.append(k)
                at += len(f)
            tri, uv, kind = np.array(tri), np.array(uv), np.array(kind)
            for k in np.unique(kind):
                m = kind == k
                n = size.get(int(k), 0)
                if not n:
                    continue
                first, f, ok = weld(part["P"], tri[m])
                f, u = f[ok], uv[m][ok]
                use, ix = np.unique(f, return_inverse=True)
                P, w, ix = part["P"][first[use]], part["W"][first[use]], ix.reshape(-1, 3)
                if k == 0:
                    P, ix, u, w = closed(P, ix, u, w, eyes, level == "near")
                keep = np.zeros(len(P))
                if k == 0:
                    place = np.zeros((len(P), 2))
                    place[ix.reshape(-1)] = u.reshape(-1, 2)
                    keep = zones(place, w, 0.5 if level == "near" else 0.44, level == "near" and "like" in BODIES[name])
                    if level != "near":
                        P = flat_ears(P, place, w)
                elif k == 1:  # the crown is what stands out against the sky
                    keep = (0.2 + 0.5 * np.clip(1.4 - (P[:, 1].max() - P[:, 1]) / 0.08, 0, 1)) * (1 - 0.7 * part["rim"][first[use]])
                q, f, u = cut(P, ix, u, keep, n)
                if level in ("near", "mid") and k != 6:
                    f, u = mend(q, f, u, facing(P, ix, q))
                if k == 1:
                    f, u = crumbs(f, u)
                whole = {tuple(p) for p in np.round(P[keep >= 1] * 1e4).astype(int)}  # ears that were left as they are
                ear = np.array([tuple(p) in whole for p in np.round(q * 1e4).astype(int)], bool)
                got.append(dict(part=part["name"], pic=part["pic"], kind=int(k), P=q, F=f, UV=u, ear=ear))
        out[level] = np.array(got, object)
    np.savez(os.path.join(W, name + "-lod.npz"), **out)
    print(name, {l: sum(len(g["F"]) for g in out[l]) for l in out}, flush=True)
