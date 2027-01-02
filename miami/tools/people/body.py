# Dresses the shaped base mesh and stands it at ease, on the full meshes: python body.py <work folder> [names]
# Writes one .npz a body with everything the later steps need.
import json, os, subprocess, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import form, mh, rays
from people import BODIES, HAIR, mood

HERE = os.path.dirname(os.path.abspath(__file__))
BONES = None
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def frame(d, h):
    """a turn as a matrix: d first, then h as nearly as it can be"""
    d = unit(np.asarray(d, float))
    e = unit(np.cross(d, h))
    return np.stack([d, np.cross(e, d), e], 1)


def about(ax, a):
    x, y, z = unit(np.asarray(ax, float))
    K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def move(R, o, to=None):
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = (o if to is None else to) - R @ o
    return M


def curled(J):
    """The modelled hand is spread and stiff. This bends every finger a little, more toward the little one, as a hand hangs: one matrix for every finger bone."""
    out = {}
    for s in ("Left", "Right"):
        j = lambda n: J[s + "Hand" + n]
        across, along = unit(j("Index1") - j("Pinky1")), unit(j("Middle1") - J[s + "Hand"])
        palm = unit(np.cross(along, across)) * (1 if s == "Left" else -1)  # out of the palm
        for f, g in (("Index", 0.8), ("Middle", 0.95), ("Ring", 1.05), ("Pinky", 1.15)):
            M = np.eye(4)
            d = unit(j(f + "2") - j(f + "1"))
            flat = lambda v: unit(v - palm * (v @ palm))
            a, b = flat(d), flat(along)
            M = move(about(palm, np.arctan2(np.cross(a, b) @ palm, a @ b) * 0.55), j(f + "1")) @ M
            for i, deg in ((1, 16), (2, 24), (3, 15)):
                ax = np.cross(d, palm)
                M = M @ move(about(ax, np.radians(deg * g)), j(f"{f}{i}"))
                out[f"{s}Hand{f}{i}"] = M.copy()
        t = unit(j("Thumb2") - j("Thumb1"))
        ax = np.cross(t, unit(j("Middle2") - j("Thumb2")))
        M = np.eye(4)
        for i, deg in ((1, 8), (2, 12), (3, 14)):
            M = M @ move(about(ax, np.radians(deg)), j(f"Thumb{i}"))
            out[f"{s}HandThumb{i}"] = M.copy()
    return out


def to_t(J):
    """The matrices that lift the arms of the base mesh into the T the game's rig counts from, and the joints of that T."""
    A, T = {}, {k: v.copy() for k, v in J.items()}
    for m, s in ((-1, "Left"), (1, "Right")):
        S, E, W = J[s + "Arm"], J[s + "ForeArm"], J[s + "Hand"]
        side = np.array([0, 0, m], float)
        hinge = np.cross(E - S, W - E)
        T[s + "ForeArm"] = S + side * np.linalg.norm(E - S)
        T[s + "Hand"] = T[s + "ForeArm"] + side * np.linalg.norm(W - E)
        up = np.array([0, m, 0], float)
        A[s + "Arm"] = move(frame(side, up) @ frame(E - S, hinge).T, S)
        A[s + "ForeArm"] = move(frame(side, up) @ frame(W - E, hinge).T, E, T[s + "ForeArm"])
        H = frame(side, [1, 0, 0]) @ frame(J[s + "HandMiddle1"] - W, J[s + "HandIndex1"] - J[s + "HandPinky1"]).T
        A[s + "Hand"] = move(H, W, T[s + "Hand"])
    return A, T


OURS = {"Fist": ("Index1", "Middle1", "Ring1", "Pinky1"), "Thumb": ("Thumb1", "Thumb2", "Thumb3")}


def ours(names, W):
    """the weights on the bones of the game's rig, which has three for the fingers of a hand"""
    ix = {b: i for i, b in enumerate(BONES)}
    out = np.zeros((len(W), len(BONES)))
    for k, n in enumerate(names):
        t = n
        if "Hand" in n and not n.endswith("Hand"):
            s, f = n.split("Hand")
            t = s + ("Fist" if f in OURS["Fist"] else "Thumb" if f in OURS["Thumb"] else "Tips")
        out[:, ix[t]] += W[:, k]
    return out


def blend(P, W, M):
    """moves points with their bones and keeps the volume of what bends (dual quaternions)"""
    from scipy.spatial.transform import Rotation

    q = Rotation.from_matrix(M[:, :3, :3]).as_quat()
    t = M[:, :3, 3]

    def mul(a, b):
        x1, y1, z1, w1 = np.moveaxis(a, -1, 0)
        x2, y2, z2, w2 = np.moveaxis(b, -1, 0)
        return np.stack(
            [
                w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
                w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
                w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
                w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
            ],
            -1,
        )

    d = 0.5 * mul(np.concatenate([t, np.zeros((len(t), 1))], 1), q)
    s = np.sign((q[W.argmax(1)][:, None] * q[None]).sum(-1))
    s[s == 0] = 1
    r, e = (W * s) @ q, (W * s) @ d
    l = np.linalg.norm(r, axis=1, keepdims=True)
    r, e = r / l, e / l
    u, w = r[:, :3], r[:, 3:]
    return P + 2 * np.cross(u, np.cross(u, P) + w * P) + 2 * mul(e, r * [-1, -1, -1, 1])[:, :3]


def lap(w, Q, F, kind, names, J, skirt):
    """The hem of a shirt lies on the thighs, and a skirt is stretched between them. Left to the hips and the shins they would hang down between the knees of somebody who sits."""
    top, low = np.zeros(len(Q), bool), np.zeros(len(Q), bool)
    for f, k in zip(F, kind):
        (top if k == 2 else low)[list(f)] = True
    y = J["LeftUpLeg"][1]
    # only in front: behind, the shirt has to go with the seat of the trousers, or that comes through it with every step
    t = 0.9 * smooth(y + 0.09, y - 0.03, Q[:, 1]) * smooth(-0.01, 0.07, Q[:, 0] - J["LeftUpLeg"][0]) * top
    if skirt:
        t = np.maximum(t, smooth(y + 0.05, y - 0.09, Q[:, 1]) * low)
    t = t[:, None]
    right = smooth(-0.08, 0.08, Q[:, 2])
    legs = np.zeros_like(w)
    legs[:, names.index("LeftUpLeg")], legs[:, names.index("RightUpLeg")] = 1 - right, right
    return w * (1 - t) + legs * t


def longer(w, Q, F, kind, names, J, hem, skin, W):
    """Shorts that end at the height `hem` all round: what lies below the hip joints is drawn down along the legs, and moves with the skin it comes to lie over."""
    faces = [f for f, k in zip(F, kind) if k == 3]
    _, first, at = np.unique(np.round(Q * 5000).astype(int), axis=0, return_index=True, return_inverse=True)
    at = at.reshape(-1)
    e, times = np.unique(np.sort(np.concatenate([[(at[f[i]], at[f[(i + 1) % len(f)]]) for i in range(len(f))] for f in faces]), 1), axis=0, return_counts=True)
    rim, mine = first[np.unique(e[times == 1])], np.unique(np.concatenate(faces))
    Q, w = Q.copy(), w.copy()
    for s, side in (("Left", -1), ("Right", 1)):
        a, d = J[s + "UpLeg"], J[s + "Leg"] - J[s + "UpLeg"]
        d = d / -d[1]  # along the leg, for every metre down
        round_ = lambda p: np.arctan2(p[:, 2] - a[2] - d[2] * (a[1] - p[:, 1]), p[:, 0] - a[0] - d[0] * (a[1] - p[:, 1]))
        r = Q[rim[(Q[rim, 2] * side > 0) & (Q[rim, 1] < a[1] - 0.06)]]
        r = r[np.argsort(round_(r))]
        m = mine[(Q[mine, 2] * side > 0) & (Q[mine, 1] < a[1])]
        ends = np.interp(round_(Q[m]), round_(r), r[:, 1], period=2 * np.pi)
        t = (a[1] - Q[m, 1]) * ((a[1] - hem) / (a[1] - ends) - 1) * smooth(0.004, 0.022, abs(Q[m, 2]))
        Q[m] += d * np.maximum(t, 0)[:, None]
        far, i = cKDTree(skin).query(Q[m], k=6)
        near = (W[i] / (far + 1e-3)[..., None]).sum(1) / (1 / (far + 1e-3)).sum(1)[:, None]
        k = smooth(0, 0.04, t)[:, None]
        w[m] = w[m] / np.maximum(w[m].sum(1, keepdims=True), 1e-9) * (1 - k) + near / np.maximum(near.sum(1, keepdims=True), 1e-9) * k
    return w, Q


def lumps(n, F):
    """which connected piece every point belongs to"""
    e = np.concatenate([[(f[i], f[(i + 1) % len(f)]) for i in range(len(f))] for f in F])
    return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]


def kinds(g, Q, J, k=1.0, is_a=None):
    """which kind of thing every face of a garment is: 2 a top, 3 trousers or a skirt, or what `is_a` says; 8 is what comes off (socks)"""
    F, FT = g.F, g.FT
    L = lumps(len(Q), F)
    kind = np.full(len(F), 9)
    for l in np.unique([L[f[0]] for f in F]):
        fs = [i for i, f in enumerate(F) if L[f[0]] == l]
        y = Q[np.unique(np.concatenate([F[i] for i in fs])), 1]
        kind[fs] = is_a if is_a is not None else (2 if y.max() > J["Spine2"][1] else 3)
        if is_a == 4 and y.max() > 0.16 * k:
            kind[fs] = 8  # socks
        if kind[fs[0]] == 2 and y.min() < J["LeftLeg"][1]:  # shirt and trousers in one piece: they are apart in its picture
            T = lumps(len(g.T), FT)
            for t in np.unique([T[FT[i][0]] for i in fs]):
                leg = [i for i in fs if T[FT[i][0]] == t]
                if Q[np.unique(np.concatenate([F[i] for i in leg])), 1].min() < J["LeftLeg"][1]:
                    kind[leg] = 3
    return kind


def lips(F0, FT0, body, where):
    """The body has a hollow mouth and hollows behind the eyes, which nobody sees and which cost triangles. Returns the faces to leave out, and the points along the upper and the
    lower lip in pairs, which are to lie at the same spot: that closes the mouth."""
    T = lumps(1 + max(max(f) for f in FT0), [FT0[i] for i in body])
    size = {}
    for i in body:
        size.setdefault(T[FT0[i][0]], []).append(i)
    y = where[:, 1]
    top = max(size, key=lambda t: max(y[F0[i]].max() for i in size[t]))  # the piece of the layout that is the head's skin
    chin = min(y[F0[i]].min() for i in size[top])
    inner = [t for t in size if t != top and min(y[F0[i]].min() for i in size[t]) > chin]
    mouth = max(inner, key=lambda t: len(size[t]))
    edge = lambda fs: {tuple(sorted((F0[i][a], F0[i][(a + 1) % len(F0[i])]))) for i in fs for a in range(len(F0[i]))}
    ring = np.array(sorted(edge(size[mouth]) & edge(size[top])))
    near = {}
    for a, b in ring:
        near.setdefault(a, []).append(b), near.setdefault(b, []).append(a)
    pts = np.unique(ring)
    a, b = pts[where[pts, 2].argmin()], pts[where[pts, 2].argmax()]  # the corners of the mouth
    ways = []
    for first in near[a]:
        w = [a, first]
        while w[-1] != b:
            w.append(next(x for x in near[w[-1]] if x != w[-2]))
        ways.append(np.array(w))
    ways.sort(key=lambda w: -y[w].mean())
    up, low = ways
    pair = [(v, up[abs(where[up, 2] - where[v, 2]).argmin()]) for v in low if v not in up]
    return {i for t in inner for i in size[t]}, pair


def shallow(P, F, met):
    """The groove between two closed lips is deep and narrow, more than the simpler shapes can follow. Here it becomes a shallow one; the dark line is in the picture."""
    same = np.arange(len(P))
    for up, low in met.items():
        same[low] = up
    line = P[list(met)]
    d = np.min(np.linalg.norm(P[:, None] - line[None], axis=2), 1) if len(P) < 20000 else np.min([np.linalg.norm(P - q, axis=1) for q in line], 0)
    k = 0.6 * smooth(0.012, 0.004, d)[:, None]
    e = np.array([(same[f[i]], same[f[(i + 1) % len(f)]]) for f in F if d[f[0]] < 0.03 for i in range(len(f))])
    e = np.concatenate([e, e[:, ::-1]])
    n = np.bincount(e[:, 0], minlength=len(P))[:, None]
    Q = P.copy()
    for _ in range(14):
        m = np.stack([np.bincount(e[:, 0], Q[e[:, 1], i], len(P)) for i in range(3)], 1) / np.maximum(n, 1)
        Q = np.where(n > 0, Q + (m - Q) * k, Q)
    return Q[same]


def build(name, spec, W0, out):
    global BONES
    V = mh.shaped(**spec["shape"], more=likeness(out) if "like" in spec else mood(name))
    P0, T0, F0, FT0, G0 = mh.base()
    names, W = W0
    k = spec["tall"] / ((V[G_body()].max(0) - V[G_body()].min(0))[1] * 0.1)
    ground = V[G_body()][:, 1].min()

    def place(p):  # to our axes, feet on the ground, at the height he is meant to have
        q = np.asarray(p, float).copy()
        q[..., 1] -= ground
        return mh.turned(q) * k

    J = {n: place(v) for n, v in mh.joints(V).items()}
    parts = []  # name, points, faces, picture coordinates of the corners, which picture, weights of the 52 bones, kind of every face
    hide = np.zeros(len(V), bool)
    height = place(V)[:, 1]
    where = place(V)
    for c in spec["wear"]:
        g = mh.wear("clothes", c["name"])
        Q = place(g.on(V))
        F, FT = g.F, g.FT
        w = g.carry(W)
        L = lumps(len(Q), F)
        of = lambda side: w[:, [i for i, n in enumerate(names) if n.startswith(side) and ("Arm" in n or "Hand" in n)]].sum(1)
        arms = of("Left") + of("Right")
        kind = kinds(g, Q, J, k, c.get("kind"))
        if "inner" in c:  # the shirt under the jacket has a colour of its own: of the two small pieces of the top it is the one that goes down to the belt
            small = {l: [i for i, f in enumerate(F) if L[f[0]] == l] for l in np.unique([L[f[0]] for f, q in zip(F, kind) if q == 2])}
            small = {l: fs for l, fs in small.items() if len(fs) < 600}
            kind[small[min(small, key=lambda l: Q[[v for i in small[l] for v in F[i]], 1].min())]] = c["inner"]
        mask = np.zeros(len(V), bool)
        mask[g.hide] = True
        drop = np.isin(kind, [q for q in range(10) if "only" in c and q != c["only"]] + [8])
        if (kind == 8).any():  # no socks: the ankle shows, down into the shoe
            mask &= where[:, 1] < 0.062
        # Trousers cut to shorts, sleeves cut short: every cut is a plane, and what is left of a face that crosses it ends on the plane.
        cuts = []
        if "cut" in c:
            cuts.append((3, np.array([0, c["cut"], 0.0]), np.array([0, 1.0, 0]), None))
        if "sleeve" in c:
            for s in ("Left", "Right"):
                S, E, H = J[s + "Arm"], J[s + "ForeArm"], J[s + "Hand"]
                t = c["sleeve"]
                o, d = (S + (E - S) * t, unit(E - S)) if t < 1 else (E + (H - E) * (t - 1), unit(H - E))
                cuts.append((2, o, -d, s))
        for q, o, n, arm in cuts:
            on = np.ones(len(Q), bool) if arm is None else of(arm) > 0.5
            off = (Q - o) @ n
            gone = np.array([kind[i] == q and on[f].all() and (off[f] <= 0).all() for i, f in enumerate(F)])
            drop |= gone
            m = on & (off < 0)
            m &= np.isin(np.arange(len(Q)), np.unique(np.concatenate([F[i] for i in np.nonzero(kind == q)[0]])))
            Q[m] -= off[m][:, None] * n
            so = (where - o) @ n
            far = so < 0.03
            if arm is not None:
                far &= W[:, [i for i, n_ in enumerate(names) if n_.startswith(arm) and ("Arm" in n_ or "Hand" in n_)]].sum(1) > 0.5
            else:
                far &= abs(where[:, 2]) < 0.35
            mask &= ~(far & mask)
        if "hem" in c:
            w, Q = longer(w, Q, F, kind, names, J, c["hem"], where[G_body()], W[G_body()])
        if "ease" in c:  # a loose top hangs from the chest instead of following every curve
            Q = ease(Q, F, kind, c["ease"], J)
        if "only" in c:
            mask &= (where[:, 1] > J["Hips"][1]) if c["only"] == 2 else (where[:, 1] < J["Hips"][1] + 0.12)
        hide |= mask
        keep = np.nonzero(~drop)[0]
        parts.append((c["name"], Q, [F[i] for i in keep], np.array([g.T[t] for i in keep for t in FT[i]]), c["name"], lap(w, Q, F, kind, names, J, c.get("skirt")), kind[keep]))
    body = [i for i, g in enumerate(G0) if g == "body"]
    skin, gone = covered(where, [F0[i] for i in body], parts)
    hollow, pairs = lips(F0, FT0, body, where)
    keep = [i for i in body if i not in hollow and not (hide | gone)[F0[i]].all()]
    at, uv = np.array([v for i in keep for v in F0[i]]), np.array([T0[t] for i in keep for t in FT0[i]])
    met = {}
    for low, up in pairs:
        met.setdefault(up, []).append(low)
    for up, low in met.items():  # the two lips meet halfway, on the body and in its picture, so that nothing shows that there was a gap
        skin[[up, *low]] = (skin[up] + skin[low].mean(0)) / 2
        a, b = at == up, np.isin(at, low)
        uv[a | b] = (uv[a].mean(0) + uv[b].mean(0)) / 2
    skin = shallow(skin, [F0[i] for i in keep], met)
    parts.append(("skin", skin, [F0[i] for i in keep], uv, "skin", W, np.zeros(len(keep), int)))
    # An eye's picture coordinates say how far a spot is from the middle of the pupil, seen from the front: 0.5 is the middle, the edge of the ball is 0.45 away.
    F, uv = [], []
    for side in ("helper-l-eye", "helper-r-eye"):
        ball = [F0[i] for i, g in enumerate(G0) if g == side]
        p = where[np.unique(np.concatenate(ball))]
        c, r = (p.max(0) + p.min(0)) / 2, (p.max(0) - p.min(0))[1] / 2
        F += ball
        uv += [0.5 + 0.45 * (where[v, [2, 1]] - c[[2, 1]]) / r if where[v, 0] > c[0] else (0.05, 0.05) for f in ball for v in f]
    parts.append(("eyes", where, F, np.array(uv), "eyes", W, np.full(len(F), 7)))
    # what the head wears: it does not move when the body is posed, only long hair follows the back a little
    up = [i for i in body if where[F0[i], 1].min() > J["Neck"][1] - 0.03 and abs(where[F0[i], 2]).max() < 0.13]
    head = form.Head(where, mh.triangles([F0[i] for i in up]))
    skull = where[np.unique(np.concatenate([F0[i] for i in up]))]
    eyes = where[eye_points()].mean(0) * [1, 1, 0]
    rims = {}
    extra = lambda n, P, F, kind, w: parts.append((n, P, [tuple(f) for f in F], np.zeros((len(F) * 3, 2)), n, w, np.full(len(F), kind)))
    only = lambda P, b: np.eye(len(names))[np.full(len(P), names.index(b))]
    brow, nape = np.array([skull[abs(skull[:, 2]) < 0.02][:, 0].max() - 0.012, eyes[1] + 0.052, 0]), np.array([skull[:, 0].min(), eyes[1] + 0.018, 0])
    under = lambda q: nape[1] + 0.004 + (q[:, 0] - nape[0]) * (brow[1] - nape[1]) / (brow[0] - nape[0]) - q[:, 1]
    over = under if spec.get("cap") else None
    ears = np.unique(np.concatenate([i[np.linalg.norm(d, axis=1) > 0.02] for i, d in (mh.target(f"ears/{s}-ear-{t}-incr") for s in "lr" for t in ("flap", "lobe"))]))
    bare = form.Head(where, mh.triangles([F0[i] for i in up if not np.isin(F0[i], ears).any()]))
    if isinstance(spec["hair"], dict):
        for n, h in (("hair", 0.003), ("hair-plain", 0.004)):
            P, f, rims[n] = form.crop(bare, where[ears], eyes, (skull[:, 0].max() + skull[:, 0].min()) / 2, h=h, over=over, **spec["hair"])
            extra(n, P, f, 1, only(P, "Head"))
    else:
        g = mh.wear("hair", spec["hair"])
        H, f = place(g.on(V)), mh.triangles(g.F)
        ft = mh.triangles(g.FT)
        pts = form.scatter(H, f, g.T[ft], alpha(spec["hair"]), 0.0035)
        # nothing hangs into the face: a window from the brow down, as wide as the cheekbones
        c = (skull.max(0) + skull.min(0)) / 2
        side = np.degrees(np.abs(np.arctan2(pts[:, 2], pts[:, 0] - c[0])))
        clear = ~((pts[:, 1] < eyes[1] + 0.034) & (side < 62))
        pts = pts[clear]
        # once finely for close up, once plainly for the levels that are seen from further away
        for n, how in (("hair", HAIR.get(spec["hair"], {})), ("hair-plain", dict(thick=0.009, h=0.008, shut=3))):
            P, f = form.hair(pts, head, over=over, **how)
            w = only(P, "Head")
            if P[:, 1].min() < J["Neck"][1]:
                t = smooth(J["Head"][1] + 0.02, J["Neck"][1] - 0.05, P[:, 1])[:, None]
                w = w * (1 - t) + only(P, "Spine2") * t
            extra(n, P, f, 1, w)
            # where the hair runs out on the head the skin shows through
            rims[n] = smooth(0.009, 0.0005, head.far(P)) * smooth(J["Neck"][1] + 0.02, J["Head"][1], P[:, 1])
    if spec.get("cap"):
        P, f = form.cap(head, brow, nape, brow[0] - (brow[0] + nape[0]) / 2)
        extra("cap", P, f, 5, only(P, "Head"))
    if spec.get("hoops"):  # earrings: rings that hang from the lobes, drops where the number is small
        for s in "lr":
            i, _ = mh.target(f"ears/{s}-ear-lobe-incr")
            lobe = where[i[np.argsort(where[i, 1])[:6]]].mean(0)
            P, f = form.hoop(lobe, spec["hoops"])
            extra("hoop-" + s, P, f, 6 if spec["glasses"] else 5, only(P, "Head"))
    if spec.get("glasses") == "wire":
        ear = skull[np.argmax(abs(skull[:, 2]) - 9 * (skull[:, 1] < eyes[1] - 0.03))]
        balls = [where[np.unique(np.concatenate([F0[i] for i, g in enumerate(G0) if g == s]))] for s in ("helper-l-eye", "helper-r-eye")]
        P, f = form.wires(head, bare, [(b.max(0) + b.min(0)) / 2 for b in balls], np.array([ear[0], eyes[1], ear[2]]))
        extra("glasses", P, f, 6, only(P, "Head"))
    elif spec.get("glasses", True) and not spec.get("cap"):
        ear = skull[np.argmax(abs(skull[:, 2]) - 9 * (skull[:, 1] < eyes[1] - 0.03))]
        P, f = form.glasses(head, bare, eyes, np.array([ear[0], eyes[1], ear[2]]))
        extra("glasses", P, f, 6, only(P, "Head"))
    # how the figure is posed: fingers first, then up into the T and down into the pose it is saved in
    if BONES is None:
        BONES = json.loads(run("-e", "import('" + HERE + "/../../src/gfx/skis/rig.ts').then(m=>console.log(JSON.stringify(m.BONES)))"))
    curl = curled(J)
    A, T = to_t(J)
    json.dump({b: list(T[b]) for b in BONES if b in T}, open(out + "-joints.json", "w"))
    run(HERE + "/bind.mjs", out + "-joints.json", out + "-bind.json")
    T2B = np.array(json.load(open(out + "-bind.json"))["m"]).reshape(-1, 4, 4)
    M = T2B.copy()
    for i, b in enumerate(BONES):
        root = b.replace("Fist", "Hand").replace("Tips", "Hand").replace("Thumb", "Hand")
        M[i] = T2B[BONES.index(root)] @ A.get(root, np.eye(4))
    bent = lambda p, w: np.einsum("vb,bij,vj->vi", w, np.array([curl.get(n, np.eye(4)) for n in names])[:, :3], np.concatenate([p, np.ones((len(p), 1))], 1))
    res = []
    for n, Q, F, uv, pic, w, kind in parts:
        w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        o = ours(names, w)
        res.append(dict(name=n, P=blend(bent(Q, w), o, M), F=F, uv=uv, pic=pic, W=o, kind=kind, rim=rims.get(n, np.zeros(len(Q)))))
    hand = {}
    for s in ("Left", "Right"):
        H = M[BONES.index(s + "Hand")]
        for n in ("Middle1", "Middle2", "Thumb1"):
            q = curl[s + "Hand" + n] @ np.append(J[s + "Hand" + n], 1)
            hand[s + n] = (H @ q)[:3]
    np.savez(out + ".npz", parts=np.array(res, object), knuckles=np.array([hand[s + n] for s in ("Left", "Right") for n in ("Middle1", "Middle2", "Thumb1")]))
    return res


def likeness(out):
    """the shape controls that likeness.py has found for a portrait"""
    return [(n, float(w)) for n, w in np.load(out + "-like.npz", allow_pickle=True)["more"]]


def covered(P, faces, parts):
    """The skin under the clothes: sinks a little, so that it never shows through when a knee bends, and is left out where no hem is near."""
    G, B, n = [], [], 0
    for _, Q, F, *_ in parts:
        _, first, at = np.unique(np.round(Q * 5000).astype(int), axis=0, return_index=True, return_inverse=True)
        at = at.reshape(-1)
        e = np.sort(np.concatenate([[(at[f[i]], at[f[(i + 1) % len(f)]]) for i in range(len(f))] for f in F]), 1)
        u, times = np.unique(e, axis=0, return_counts=True)
        rim = Q[first[u[times == 1]]]
        B.append(rim.reshape(-1, 3))
        B.append(rim.mean(1))
        G.append((Q, mh.triangles(F) + n))
        n += len(Q)
    rays.init(np.concatenate([q for q, _ in G]), np.concatenate([f for _, f in G]))
    T = mh.triangles(faces)
    N = form.normals(P, T)
    use = np.unique(T)
    ti, _, _ = rays.cast(P[use] - N[use] * 0.004, N[use], 0.0, 0.13)
    d = cKDTree(np.concatenate(B)).query(P[use])[0]
    out, gone = P.copy(), np.zeros(len(P), bool)
    under = ti >= 0
    out[use] -= N[use] * (0.014 * under * smooth(0.0, 0.025, d))[:, None]
    gone[use] = under & (d > 0.05)
    return out, gone


def ease(Q, F, kind, rounds, J):
    # the pieces of a top only touch at their seams, so spots at the same place are one spot here
    u, first, at = np.unique(np.round(Q * 5000).astype(int), axis=0, return_index=True, return_inverse=True)
    at = at.reshape(-1)
    R = Q[first]
    e = np.concatenate([[(at[f[i]], at[f[(i + 1) % len(f)]]) for i in range(len(f))] for i0, f in enumerate(F) if kind[i0] == 2])
    e = np.concatenate([e, e[:, ::-1]])
    n = np.bincount(e[:, 0], minlength=len(R))
    top, low = J["LeftArm"][1] - 0.02, J["Hips"][1] + 0.05
    k = smooth(top, top - 0.13, R[:, 1]) * smooth(low - 0.02, low + 0.06, R[:, 1]) * (n > 0) * smooth(0.21, 0.17, abs(R[:, 2]))
    both, times = np.unique(np.sort(e, 1), axis=0, return_counts=True)
    k[np.unique(both[times == 2])] = 0  # the open edge down the front of a blouse stays closed (every inner edge is in the list four times)
    was = R.copy()
    for _ in range(rounds):
        m = np.stack([np.bincount(e[:, 0], R[e[:, 1], i], len(R)) for i in range(3)], 1) / np.maximum(n, 1)[:, None]
        R = R + (m - R) * (0.6 * k)[:, None]
    # it never gets tighter than it was: between and under the fullest spots it hangs free
    front = R[:, 0] > 0
    R[front, 0] = np.maximum(R[front, 0], was[front, 0])
    for _ in range(3):
        m = np.stack([np.bincount(e[:, 0], R[e[:, 1], i], len(R)) for i in range(3)], 1) / np.maximum(n, 1)[:, None]
        R = R + (m - R) * (0.5 * k)[:, None]
    return R[at]


def alpha(n):
    from PIL import Image

    d = os.path.join(mh.SRC, "sys", "hair", n)
    p = next(f for f in sorted(os.listdir(d)) if f.endswith(".png") and "normal" not in f)
    return np.asarray(Image.open(os.path.join(d, p)).convert("RGBA"))[..., 3] / 255.0


def eye_points():
    _, _, F, _, G = mh.base()
    return np.unique(np.concatenate([F[i] for i in np.nonzero(np.isin(G, ["helper-l-eye", "helper-r-eye"]))[0]]))


def run(*a):
    r = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", *a], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr)
    return r.stdout


_g = None


def G_body():
    global _g
    if _g is None:
        _, _, F, _, G = mh.base()
        _g = np.unique(np.concatenate([F[i] for i in np.nonzero(G == "body")[0]]))
    return _g


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    W0 = mh.weights()
    for n, spec in BODIES.items():
        if len(sys.argv) > 2 and n not in sys.argv[2].split(","):
            continue
        r = build(n, spec, W0, os.path.join(sys.argv[1], n))
        print(n, [(p["name"], len(p["P"]), len(p["F"])) for p in r], "tall", round(float(max(p["P"][:, 1].max() for p in r)), 3))
