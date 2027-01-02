# Dresses the cut-down shapes with what the shader needs and writes them all into one .glb:   python pack.py <work folder> <out.glb> [names]
# Every corner carries where it is, its slope from the full mesh, up to four bones, which kind of thing it is (skin, hair, top ...), how much open sky it sees, a mask (shoes
# with a light sole, the edge of the hair), and where in the picture of cloth and faces (cloth.py) it lies.
import json, os, sys
import numpy as np
from scipy.spatial import cKDTree
import faces, form, rays
from cloth import FACE, tile
from export import write
from people import BODIES
import cast

W, OUT = sys.argv[1], sys.argv[2]
NAMES = sys.argv[3].split(",") if len(sys.argv) > 3 else list(BODIES)
LEVELS = ("near", "mid", "far", "shade")
ARMS = [i for i in range(28) if 7 <= i <= 12 or 14 <= i <= 19]
HANDS = [8, 9, 10, 11, 12, 15, 16, 17, 18, 19]  # with the forearms: what hangs beside the hips and has nothing to do with them
TRUNK = [0, 1, 2, 3] + list(range(20, 28))


PLAIN = np.array([0.27, 0.985])  # a spot of the picture where nothing is


def picture(g, body):
    """picture coordinates of the corners of a group: from the garment's own layout to its tile"""
    uv, pic = np.asarray(g["UV"], float), g["pic"]
    if pic == "eyes":
        return uv
    if pic == "male_casualsuit05":
        return np.clip(uv, 0.002, 0.998) * cast.SUIT[2:] + cast.SUIT[:2]
    if pic == "skin":
        x0, y0, x1, y1 = FACE
        uv = (uv - [x0, y0]) / [x1 - x0, y1 - y0]
        ok = ((uv > 0) & (uv < 1)).all((1, 2))
        t = tile("face-w" if body[0] == "w" or body == "h2" else "face-m")
    else:
        # the tops of these two have the same layout, and the tile of one made room for the faces
        pic = "female_casualsuit02" if (pic, g["kind"]) == ("female_casualsuit01", 2) else {"shoes05": "shoes02"}.get(pic, pic)
        t = tile(pic)
        ok = np.full(len(uv), t is not None)
        t = t or (0, 0, 1, 1)
    out = np.clip(uv, 0.002, 0.998) * t[2:] + t[:2]
    return np.where(ok[:, None, None], out, PLAIN)


def locks(P, f, h, body):
    """picture coordinates of the hair of the four (cast.py)"""
    u, v, _ = cast.comb(P, h)
    u, t = u[f], cast.crown(body)
    u = np.where((np.ptp(u, 1) > 0.5)[:, None] & (u < 0.5), 1.0, u)  # across the back of the head, where the picture begins and ends
    return np.clip(np.stack([u, v[f]], -1), 0.008, 0.992) * t[2:] + t[:2]


def mouth(g, f):
    """how near to the lips the corners of the skin lie, 0 to 1"""
    x0, y0, x1, y1 = FACE
    at = np.zeros((len(g["P"]), 2))
    at[f.reshape(-1)] = np.asarray(g["UV"], float).reshape(-1, 2)
    a, b = (at[:, 0] - x0) / (x1 - x0), (at[:, 1] - y0) / (y1 - y0) - 0.5
    return form.smooth(1.7, 1.0, np.hypot((a - 0.83) / 0.06, b / 0.09))


def before(P, f, h, body):
    """picture coordinates for the simpler levels, which wear their face as it is seen from in front (faces.py)"""
    u, v, _ = faces.unroll(P, h)
    u, v = u[f], v[f]
    ok = (abs(u - 0.5) < 0.95).all(1) & (np.ptp(u, 1) < 0.8) & (P[f][..., 0] > h[0] - 0.02).all(1) & (v > -0.2).any(1)
    own = "like" in BODIES[body]
    t = cast.spot(body) if own else faces.front(body)
    out = np.clip(np.stack([u, v], -1), 0.012, 0.988) * t[2:] + t[:2]
    return np.where(ok[:, None, None], out, [t[0] + 0.004, t[1] + 0.004] if own else PLAIN)


def face_again(g, part):
    """The cutting pulls the picture of the face out of place. Every corner of a face gets the spot of the picture that belongs to where it is now."""
    x0, y0, x1, y1 = FACE
    F, k = tri(part["F"]), 0
    uv = []
    for f in part["F"]:
        c = part["uv"][k : k + len(f)]
        uv += [(c[0], c[i], c[i + 1]) for i in range(1, len(f) - 1)]
        k += len(f)
    uv = np.array(uv)
    inside = lambda t: ((t[..., 0] > x0 + 0.02) & (t[..., 0] < x1) & (t[..., 1] > y0 + 0.02) & (t[..., 1] < y1 - 0.02)).all(1)
    m = inside(uv)
    A, B, C = (part["P"][F[m]][:, i] for i in range(3))
    uv = uv[m]
    out = np.array(g["UV"], float)
    mine = inside(out)
    spot = {}
    for v in np.unique(g["F"][mine]):
        p = g["P"][v]
        near = np.argsort(np.minimum.reduce([((q - p) ** 2).sum(1) for q in (A, B, C, (A + B + C) / 3)]))[:24]
        best = (9.0, None)
        for i in near:
            d, w = form.nearest_on(p, A[i], B[i], C[i])
            if d < best[0]:
                best = (d, w @ uv[i])
        if best[0] < 0.012:
            spot[v] = best[1]
    for i in np.nonzero(mine)[0]:
        for k in range(3):
            q = spot.get(g["F"][i][k])
            if q is not None and abs(q - out[i, k]).max() < 0.05:
                out[i, k] = q
    return out


def tri(F):
    return np.array([(f[0], f[i], f[i + 1]) for f in F for i in range(1, len(f) - 1)])


class Full:
    """the full mesh of one kind of thing: where to look slopes and weights up"""

    def __init__(self, parts):
        P, B, F, n = [], [], [], 0
        for p, f in parts:
            P.append(p["P"]), B.append(np.column_stack([p["W"], p["rim"]])), F.append(f + n)
            n += len(p["P"])
        self.P, self.B, self.F = np.concatenate(P), np.concatenate(B), np.concatenate(F)
        # the pieces of a garment touch without being joined: their slopes are summed over the seam
        _, at = np.unique(np.round(self.P * 4000).astype(int), axis=0, return_inverse=True)
        at = at.reshape(-1)
        c = np.cross(self.P[self.F[:, 1]] - self.P[self.F[:, 0]], self.P[self.F[:, 2]] - self.P[self.F[:, 0]])
        N = np.zeros((at.max() + 1, 3))
        for i in range(3):
            np.add.at(N, at[self.F[:, i]], c)
        self.N = form.unit(N)[at]
        self.tri = self.P[self.F]
        use = np.unique(self.F)
        self.P, self.N, self.B = self.P[use], self.N[use], self.B[use]
        self.limb = 1 * (self.B[:, HANDS].sum(1) > 0.5) + 2 * (self.B[:, TRUNK].sum(1) > 0.5)
        self.kd = cKDTree(self.P)

    def at(self, q, n, wide=0.0):
        """slopes and weights at the spots q; `wide` (metres) evens the slopes out over a neighbourhood, for the simpler levels, which have no corners to follow a crease with"""
        d, i = self.kd.query(q, k=48 if wide else 10)
        w = 1 / (d + max(wide, 6e-4)) ** 2
        same = np.einsum("vkj,vj->vk", self.N[i], n) > 0.35  # not from the other side of a thin thing
        w = np.where(same.any(1)[:, None], w * same, w)
        # nor from a hand that hangs beside the thigh, or the thigh would go with it when the arm goes up
        own = self.limb[np.take_along_axis(i, np.argmax(w, 1)[:, None], 1)]
        w = w * ((self.limb[i] == own) | (self.limb[i] == 0) | (own == 0))
        w /= w.sum(1, keepdims=True)
        N = form.unit(np.einsum("vk,vkj->vj", w, self.N[i]) + [0, 1e-9, 0])
        return np.where(same.any(1)[:, None], N, n), np.einsum("vk,vkj->vj", w, self.B[i])


# spots of a triangle to try: its corners, its sides and its middle
TRY = [(4, 0, 0), (0, 4, 0), (0, 0, 4), (3, 1, 0), (2, 2, 0), (1, 3, 0), (0, 3, 1), (0, 2, 2), (0, 1, 3), (1, 0, 3), (2, 0, 2), (3, 0, 1), (2, 1, 1), (1, 2, 1), (1, 1, 2)]
TRY = np.array(TRY) / 4


def tuck(P, N, F, over, true, gap):
    """What lies under cloth or hair and what lies over it are cut down one by one and no longer follow each other. Wherever the lower one is covered in the full mesh (`true`) but
    comes through the simpler one (`over`), the corners round that spot go in as far as it takes. Both are lists of triangles. Returns the new places."""
    P = P.copy()
    q, n = np.einsum("sk,fkj->fsj", TRY, P[F]).reshape(-1, 3), form.unit(np.einsum("sk,fkj->fsj", TRY, N[F]).reshape(-1, 3) + 1e-12)
    rays.init(true.reshape(-1, 3), np.arange(3 * len(true)).reshape(-1, 3))
    under = (rays.cast(q - n * 0.02, n, 0, 0.05)[0] >= 0).reshape(len(F), -1)
    if not under.any():
        return P
    hidden = np.zeros(len(P), bool)
    hidden[F[under[:, :3]]] = True
    most = np.where(hidden, 0.025, 0.005)  # a corner in plain sight hardly moves
    gone = np.zeros(len(P))
    rays.init(over.reshape(-1, 3), np.arange(3 * len(over)).reshape(-1, 3))
    for _ in range(6):
        q = np.einsum("sk,fkj->fsj", TRY, P[F]).reshape(-1, 3)
        i, _, t = rays.cast(q - n * 0.03, n, 0, 0.03 + gap)
        need = np.where(i >= 0, 0.03 + gap - t, 0).reshape(len(F), -1) * under
        move = np.zeros(len(P))
        for k in range(3):
            np.maximum.at(move, F[:, k], (need * (TRY[:, k] > 0.2)).max(1))
        move = np.minimum(move, most - gone)
        if move.max() < 1e-4:
            break
        gone += move
        P -= N * move[:, None]
    return P


def comb(P, F, eyes, hair, true, skin, gap):
    """The same for hair, measured outwards from the middle of the head, because ears stand off it: wherever the full hair (`true`) lies outside the full `skin`, the simpler skin
    stays inside the simpler `hair`."""
    P = P.copy()
    x, _, _ = faces.head(eyes)
    y = eyes[:, 1].mean()

    def out(q):
        d = q - np.stack([np.full(len(q), x), np.minimum(q[:, 1], y + 0.03), np.zeros(len(q))], 1)
        r = np.linalg.norm(d, axis=1)
        return d / np.maximum(r, 1e-6)[:, None], r

    def edge(tri, c, d):
        """how far out the shape goes that way"""
        rays.init(tri.reshape(-1, 3), np.arange(3 * len(tri)).reshape(-1, 3))
        i, _, t = rays.cast(c + d * 0.35, -d, 0, 0.35)
        return np.where(i >= 0, 0.35 - t, 0)

    F = F[(P[F][..., 1] > y - 0.12).all(1)]
    gone = np.zeros(len(P))
    for _ in range(6):
        q = np.einsum("sk,fkj->fsj", TRY, P[F]).reshape(-1, 3)
        d, r = out(q)
        c = q - d * r[:, None]
        under = edge(true, c, d) > edge(skin, c, d) + 0.0005
        h = edge(hair, c, d)
        need = np.where(under & (h > 0), r - h + gap, 0).reshape(len(F), -1)
        move = np.zeros(len(P))
        for k in range(3):
            np.maximum.at(move, F[:, k], (need * (TRY[:, k] > 0.2)).max(1))
        move = np.clip(move, 0, 0.03 - gone)
        if move.max() < 1e-4:
            break
        gone += move
        P -= out(P)[0] * move[:, None]
    return P


def sleeves(P, B, S, E):
    """The weight on an upper arm goes to three bones that turn about themselves 12%, 56% and all the way (src/gfx/people/sleeve.ts), one after the other from shoulder to elbow."""
    out = np.column_stack([B, np.zeros((len(B), 4))])
    for s, i in ((0, 7), (1, 14)):
        t = np.clip((P - S[s]) @ (E[s] - S[s]) / ((E[s] - S[s]) @ (E[s] - S[s])), 0, 1)
        a = np.clip((0.12 + 0.88 * t - 0.12) / 0.44, 0, 2)
        w = B[:, i]
        out[:, 28 + 2 * s] = w * np.clip(1 - a, 0, 1)
        out[:, 29 + 2 * s] = w * (1 - abs(a - 1))
        out[:, i] = w * np.clip(a - 1, 0, 1)
    return out


def pits(P, B, S):
    """1 in the armpits of a shirt: its picture is squashed there, and folds would only be noise"""
    arm = B[:, ARMS].sum(1)
    low = np.minimum(S[0][1], S[1][1]) - P[:, 1]
    return form.smooth(0.04, 0.2, arm) * form.smooth(0.97, 0.8, arm) * form.smooth(0.0, 0.05, low)


def four(B):
    """the four strongest bones of every corner, in 255ths"""
    j = np.argsort(-B, 1)[:, :4]
    w = np.take_along_axis(B, j, 1)
    w[w < 0.02] = 0
    return np.where(w > 0, j, 0), w / w.sum(1, keepdims=True)


out, bodies = [], {}
for name in NAMES:
    D = np.load(os.path.join(W, name + ".npz"), allow_pickle=True)
    L = np.load(os.path.join(W, name + "-lod.npz"), allow_pickle=True)
    groups = {}
    solid = [[], []]  # what can shade what: the arms by themselves, and everything else, because the arms move
    for p in D["parts"]:
        f, k = tri(p["F"]), np.concatenate([[q] * (len(f) - 2) for f, q in zip(p["F"], p["kind"])])
        for q in np.unique(k):
            groups.setdefault((p["name"], int(q)), []).append((p, f[k == q]))
        if p["name"] != "hair-plain":
            arm = p["W"][:, ARMS].sum(1)[f].mean(1) > 0.5
            solid[0].append(p["P"][f[arm]].reshape(-1, 3))
            solid[1].append(p["P"][f[~arm]].reshape(-1, 3))
    full = {k: Full(v) for k, v in groups.items()}
    ball = next(p for p in D["parts"] if p["name"] == "eyes")
    eyes = ball["P"][np.unique(tri(ball["F"]))]
    joints = json.load(open(os.path.join(W, name + "-joints.json")))
    M = np.array(json.load(open(os.path.join(W, name + "-bind.json")))["m"]).reshape(-1, 4, 4)
    spot = lambda i, n: (M[i] @ np.append(joints[n], 1))[:3]
    S, E = [spot(7, "LeftArm"), spot(14, "RightArm")], [spot(8, "LeftForeArm"), spot(15, "RightForeArm")]
    solid = [np.concatenate(s) for s in solid]
    # how far the top of a thigh, trousers and all, is from its bone: hands rest there when he sits
    a, b = spot(20, "LeftUpLeg"), spot(21, "LeftLeg")
    leg = np.concatenate([p["P"][np.unique(tri(p["F"]))][p["W"][np.unique(tri(p["F"])), 20] > 0.5] for p in D["parts"] if p["name"] != "eyes"])
    t = (leg - a) @ (b - a) / ((b - a) @ (b - a))
    leg = leg[(t > 0.45) & (t < 0.75)]
    thigh = float(np.quantile((leg - a - t[(t > 0.45) & (t < 0.75)][:, None] * (b - a))[:, 0], 0.97))
    cropped = isinstance(BODIES[name]["hair"], dict)
    ground = np.array([(-3, -0.002, -3), (-3, -0.002, 3), (3, -0.002, 3), (-3, -0.002, -3), (3, -0.002, 3), (3, -0.002, -3)], float)
    for level in LEVELS:
        P, N, F, C, B, T, n = [], [], [], [], [], [], 0
        lips = []  # how near every corner is to a mouth that is only paint
        for g in L[level]:
            f = g["F"]
            if g["pic"] == "skin" and level == "near" and "like" not in BODIES[name]:
                g["UV"] = face_again(g, next(p for p in D["parts"] if p["name"] == "skin"))
            P.append(g["P"]), F.append(f + n)
            n += len(g["P"])
            # a shirt has creases of its own, which light from below would turn into hard lines: its folds are in the picture
            wide = 0.02 if g["kind"] == 2 else 0 if level in ("near", "shade") else 0.02 if g["kind"] == 0 else 0.006
            a, b = full[(g["part"], g["kind"])].at(g["P"], form.normals(g["P"], f), wide)
            if level == "near" and g["kind"] == 0:
                # the lips are painted: shaded by the few corners of their own they would look bitten
                k = mouth(g, f)[:, None]
                ahead = form.unit((g["P"] - [faces.head(eyes)[0], 0, 0]) * [1, 0, 1])
                a = form.unit(a * (1 - k) + full[(g["part"], 0)].at(g["P"], ahead, 0.014)[0] * k)
            N.append(a), B.append(b[:, :28])
            if level != "shade" and g["kind"] == 0:
                # Skin and what covers it are both cut down to a few corners and no longer follow each other: under hair and cloth the skin draws back.
                head, deep = b[:, 5] > 0.5, 0.012 if level != "near" else 0.004
                over = [full[k].kd.query(P[-1])[0] for k in full if k[1] in (2, 3)]
                k = form.smooth(0.022, 0.008, np.min(over, 0)) * ~head
                if level != "near" and ("hair", 1) in full and not cropped:
                    k += form.smooth(0.016, 0.006, full["hair", 1].kd.query(P[-1])[0]) * head
                P[-1] = P[-1] - a * (deep * k)[:, None]
            lips.append(mouth(g, f) if level == "near" and g["kind"] == 0 else np.zeros(len(a)))
            mask = np.full(len(a), float(g["pic"] in ("shoes02", "shoes05"))) if g["kind"] == 4 else pits(g["P"], b, S) if g["kind"] == 2 else b[:, 28]
            # the last number says which of the two pictures the place in it is meant for: 0 is that of the four (cast.py)
            own = "like" in BODIES[name] and g["kind"] in (0, 1, 7) or g["pic"] == "male_casualsuit05"
            C.append(np.stack([np.full(len(a), g["kind"] * 32 / 255.0), np.ones(len(a)), mask, np.full(len(a), 0.0 if own else 1.0)], 1))
            if level == "shade":
                T.append(np.broadcast_to(PLAIN, (len(f), 3, 2)))
            elif g["kind"] == 1 and "like" in BODIES[name]:
                T.append(locks(g["P"], f, cast.head(eyes), name))
            elif g["pic"] in ("skin", "eyes") and (level != "near" or "like" in BODIES[name]) and (g["pic"] == "skin" or "like" in BODIES[name]):
                T.append(before(g["P"], f, (cast if "like" in BODIES[name] else faces).head(eyes), name))
            else:
                T.append(picture(g, name))
                m = (lips[-1][f] > 0).all(1)
                if m.any():  # the lips are folds that a few corners cannot follow: seen from in front they are simply painted
                    T[-1][m] = before(g["P"], f, (cast if "like" in BODIES[name] else faces).head(eyes), name)[m]
        if level != "shade":
            gap = 0.002 if level == "near" else 0.004
            for low, tops in ((3, (2,)), (0, (3, 2, 1))):  # trousers under the shirt, skin under everything
                for i, g in enumerate(L[level]):
                    for j, o in enumerate(L[level]):
                        if g["kind"] == low and o["kind"] in tops:
                            whole = full[(o["part"], o["kind"])].tri
                            was = P[i]
                            P[i] = tuck(P[i], N[i], g["F"], P[j][o["F"]], whole, gap)
                            if o["kind"] == 1 and "like" in BODIES[name]:  # an ear goes through the hair over it
                                P[i] = np.where(g["ear"][:, None], was, P[i])
                            if o["kind"] == 1 and not cropped:
                                P[i] = comb(P[i], g["F"], eyes, P[j][o["F"]], whole, full[(g["part"], 0)].tri, gap)
        P, N, F, C, B, T = np.concatenate(P), np.concatenate(N), np.concatenate(F), np.concatenate(C), np.concatenate(B), np.concatenate(T)
        if level == "shade":
            P = P - N * 0.007  # just under the skin of the others, so that nobody casts a shadow on himself where two of his shapes cross
        else:
            arm = B[:, ARMS].sum(1)
            see = []
            for s in (0, 1):
                q = np.concatenate([solid[s], ground]) if s else solid[s]
                rays.init(q, np.arange(len(q)).reshape(-1, 3))
                see.append(np.nan_to_num(rays.ao(P + N * 0.004, N, 96, 0.22), nan=0.5))
            C[:, 1] = np.clip(see[1] * (1 - arm) + see[0] * arm, 0.06, 1) ** 0.9
            # A face has small hollows that a few corners cannot follow: there the shade is evened out and never deep, and in the simpler levels it is in the picture. On a shirt
            # single dark corners, where two pieces of it lie on each other, go the same way.
            skin, shirt = (C[:, 0] < 0.05) & (B[:, 5] > 0.5), abs(C[:, 0] - 2 * 32 / 255.0) < 0.01
            for part, near, least in ((skin, 9, 0.62 if level == "near" else 0.8), (shirt, 13, 0.6 if "like" in BODIES[name] else 0.3)):
                d, i = cKDTree(P[part]).query(P[part], k=near)
                v = np.median(C[part, 1][i], 1)
                if part is skin:  # and what the fringe shades runs out softly
                    k = np.exp(-((d / 0.014) ** 2))
                    v = (v[i] * k).sum(1) / k.sum(1)
                C[part, 1] = np.clip(v, least, 1)
            k = np.concatenate(lips)
            C[:, 1] = C[:, 1] * (1 - k) + k  # the painted mouth has its shade in it
        J, w = four(sleeves(P, B, S, E))
        # Where two pieces of the picture meet a corner is there twice. Corners that ended up the same are one corner.
        F, T = F.reshape(-1), T.reshape(-1, 2)
        key = np.round(np.concatenate([P[F] * 20000, N[F] * 60, C[F] * 255, T * 4096], 1)).astype(int)
        _, i, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        T, i, F = T[i], F[i], back.reshape(-1, 3)
        F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        m = dict(P=P[i], N=N[i], F=F, J=J[i], W=w[i])
        if level != "shade":
            m["C"], m["UV"] = C[i], T * [1, -1] + [0, 1]
        out.append((f"{name}-{level}", m))
    skirt = any("skirt" in c for c in BODIES[name]["wear"])
    joints = {k: np.round(v, 5).tolist() for k, v in joints.items()}
    bodies[name] = dict(joints=joints, knuckles=np.round(D["knuckles"], 5).tolist(), thigh=round(thigh, 4), skirt=skirt)
    print(name, [(l, len(m["F"]), len(m["P"])) for (l, m) in out[-4:]], flush=True)
write(OUT, out, dict(bodies=bodies))
