# Reads the MakeHuman base mesh with its shape targets, joints, skin weights, clothes and shoes as plain arrays, and turns them into the game's axes.
# What is used of MakeHuman are its assets only, which its makers put under CC0 (the headers of base.obj, of the weights and of every piece of clothing and hair say so).
# Units here: metres; x to the front, y up, z to the right hand.
import gzip, json, os
import numpy as np

SRC = os.environ.get("MH", "")  # the folder that holds mpfb/data and sys


def turned(a):
    """from MakeHuman's axes (decimetres, x to the figure's left, z to its front) to ours"""
    a = np.asarray(a, float) * 0.1
    return np.stack([a[..., 2], a[..., 1], -a[..., 0]], -1)


def obj(path):
    """points, picture coordinates, faces, faces' picture coordinates and the group of each face"""
    P, T, F, FT, G, g = [], [], [], [], [], ""
    for line in open(path):
        s = line.split()
        if not s:
            continue
        if s[0] == "v":
            P.append([float(x) for x in s[1:4]])
        elif s[0] == "vt":
            T.append([float(x) for x in s[1:3]])
        elif s[0] == "g":
            g = s[1] if len(s) > 1 else ""
        elif s[0] == "f":
            c = [p.split("/") for p in s[1:]]
            F.append([int(p[0]) - 1 for p in c])
            FT.append([int(p[1]) - 1 if len(p) > 1 and p[1] else -1 for p in c])
            G.append(g)
    return np.array(P), np.array(T), F, FT, np.array(G)


DATA = os.path.join(SRC, "mpfb", "data")
_base = None


def base():
    global _base
    if _base is None:
        _base = obj(os.path.join(DATA, "3dobjs", "base.obj"))
    return _base


def target(name):
    f = os.path.join(DATA, "targets", name + ".target.gz")
    a = [line.split() for line in gzip.open(f, "rt") if line.strip() and line[0] != "#"]
    return np.array([int(s[0]) for s in a], int), np.array([[float(x) for x in s[1:4]] for s in a]).reshape(-1, 3)


def shaped(sex, old=0.0, muscle=0.5, weight=0.5, height=0.5, ideal=0.5, race=(0, 0, 1), more=()):
    """The base mesh as a grown-up of that sex. `old` 0 is about 25 years and 1 about 90, the others run from 0 to 1 with 0.5 in the middle; `race` mixes three sets of
    features; `more` holds single targets with their amounts."""
    V = base()[0].copy()

    def add(name, w):
        if w > 1e-4:
            i, d = target(name)
            V[i] += d * w

    ages = {"young": 1 - old, "old": old}
    two = lambda x, lo, mid, hi: {lo: max(0, 1 - 2 * x), mid: 1 - abs(2 * x - 1), hi: max(0, 2 * x - 1)}
    M, W = two(muscle, "minmuscle", "averagemuscle", "maxmuscle"), two(weight, "minweight", "averageweight", "maxweight")
    for a, wa in ages.items():
        for r, wr in zip(("african", "asian", "caucasian"), race):
            add(f"macrodetails/{r}-{sex}-{a}", wa * wr)
        for m, wm in M.items():
            for g, wg in W.items():
                k = wa * wm * wg
                add(f"macrodetails/universal-{sex}-{a}-{m}-{g}", k)
                if height != 0.5:
                    add(f"macrodetails/height/{sex}-{a}-{m}-{g}-{'max' if height > 0.5 else 'min'}height", k * abs(height - 0.5) * 2)
                if ideal != 0.5:
                    add(f"macrodetails/proportions/{sex}-{a}-{m}-{g}-{'ideal' if ideal > 0.5 else 'uncommon'}proportions", k * abs(ideal - 0.5) * 2)
    for n, w in more:
        add(n, w)
    return V


def joints(V):
    """where every bone of the rig starts, in the shaped mesh's own units"""
    r = json.load(open(os.path.join(DATA, "rigs", "standard", "rig.mixamo.json")))
    P, _, F, _, G = base()
    groups = {}
    for f, g in zip(F, G):
        if g.startswith("joint-"):
            groups.setdefault(g, set()).update(f)

    def spot(h):
        if h["strategy"] == "CUBE":
            return V[sorted(groups[h["cube_name"]])].mean(0)
        if h["strategy"] == "MEAN":
            return V[h["vertex_indices"]].mean(0)
        if h["strategy"] == "VERTEX":
            return V[h["vertex_index"]]
        raise ValueError(h["strategy"])

    out = {}
    for n, b in r["bones"].items():
        out[n.split(":")[1]] = spot(b["head"])
        out[n.split(":")[1] + "_end"] = spot(b["tail"])
    return out


def weights():
    w = json.load(open(os.path.join(DATA, "rigs", "standard", "weights.mixamo.json")))["weights"]
    names = [n.split(":")[1] for n in w]
    W = np.zeros((len(base()[0]), len(names)))
    for k, v in enumerate(w.values()):
        for i, x in v:
            W[i, k] = x
    s = W.sum(1, keepdims=True)
    W /= np.where(s > 0, s, 1)
    # The mesh is the same on both sides but its weights were painted by hand and are not, which gives one shoulder a dent: both sides get the mean.
    P = turned(base()[0])
    from scipy.spatial import cKDTree

    far, twin = cKDTree(P).query(P * [1, 1, -1])
    flip = [names.index(n.replace("Left", "#").replace("Right", "Left").replace("#", "Right")) for n in names]
    return names, np.where((far < 1e-3)[:, None], (W + W[twin][:, flip]) / 2, W)


class Wear:
    """A piece of clothing: which three points of the body each of its points hangs on, and which points of the body it hides."""

    def __init__(self, path):
        self.path = path
        n = os.path.basename(path)
        _, self.T, self.F, self.FT, self.G = obj(os.path.join(path, n + ".obj"))
        self.scale, self.hide, I, K, O, mode = {}, [], [], [], [], ""
        for line in open(os.path.join(path, n + ".mhclo")):
            s = line.split()
            if not s or s[0][0] == "#":
                continue
            if s[0] in ("x_scale", "y_scale", "z_scale"):
                self.scale[s[0][0]] = (int(s[1]), int(s[2]), float(s[3]))
            elif s[0] == "verts":
                mode = "verts"
            elif s[0] == "delete_verts":
                mode = "hide"
            elif mode == "verts" and s[0].lstrip("-").isdigit():
                if len(s) == 1:
                    I.append([int(s[0])] * 3), K.append([1, 0, 0]), O.append([0, 0, 0])
                elif len(s) >= 9:
                    I.append([int(x) for x in s[:3]]), K.append([float(x) for x in s[3:6]]), O.append([float(x) for x in s[6:9]])
            elif mode == "hide" and (s[0].isdigit()):
                k = 0
                while k < len(s):
                    if k + 2 < len(s) and s[k + 1] == "-":
                        self.hide += range(int(s[k]), int(s[k + 2]) + 1)
                        k += 3
                    else:
                        self.hide.append(int(s[k]))
                        k += 1
        self.I, self.K, self.O = np.array(I), np.array(K), np.array(O)

    def on(self, V):
        s = [abs(V[a][i] - V[b][i]) / z if (a, b) else 1 for i, (a, b, z) in enumerate(self.scale[k] for k in "xyz")]
        return np.einsum("ij,ijk->ik", self.K, V[self.I]) + self.O * s

    def carry(self, W):
        """what a point of the body has, handed on to the points that hang on it"""
        k = np.clip(self.K, 0, None)
        k /= k.sum(1, keepdims=True)
        return np.einsum("ij,ijk->ik", k, W[self.I])


wear = lambda kind, name: Wear(os.path.join(SRC, "sys", kind, name))


def triangles(F):
    return np.array([(f[0], f[i], f[i + 1]) for f in F for i in range(1, len(f) - 1)])
