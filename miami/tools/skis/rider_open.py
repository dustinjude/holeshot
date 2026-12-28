# Gives a rider's hands a second shape: flat, as they were before rider_bind.py closed them round the grips. Every corner of the fingers gets the way from the fist to
# the flat hand, and what its slope changes by; the shader goes as far along it as the hand is open.
#   python rider_open.py name        reads and writes name.glb, from the files the other steps left behind
import sys, json, struct, numpy as np
from scipy.spatial import cKDTree
import export, ras

NM = sys.argv[1]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(path):
    b = open(path, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + n])
    bn = b[20 + n + 8 :]

    def acc(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        t, c = CT[a["componentType"]], NC[a["type"]]
        r = np.frombuffer(bn, t, a["count"] * c, v["byteOffset"]).reshape(-1, c)
        return r / np.iinfo(t).max if a.get("normalized") else r

    names = {"POSITION": "P", "NORMAL": "N", "TEXCOORD_0": "UV", "COLOR_0": "C", "JOINTS_0": "J", "WEIGHTS_0": "W"}
    out = []
    for m in j["meshes"]:
        p = m["primitives"][0]
        d = {names.get(k, k): acc(i) for k, i in p["attributes"].items() if not k.startswith("_OPEN")}
        d["F"] = acc(p["indices"]).reshape(-1, 3).astype(int)
        out.append((m["name"], d))
    return out, j["scenes"][0]["extras"]


meshes, extras = read(NM + ".glb")
D = np.load(NM + "-l0.npz")
B = json.load(open(NM + "-bind.json"))
M = np.array(B["m"]).reshape(-1, 4, 4)
HP, TO, Hw, HF = D["HP"], D["HTO"], D["Hw"], D["HF"]
hn, tn = ras.normals(HP, HF), ras.normals(TO, HF)
near = dict(meshes)["near"]
P, N = near["P"].astype(float), near["N"].astype(float)
off, turn = np.zeros_like(P), np.zeros_like(P)
for s, first in enumerate((9, 16)):
    hand = M[first]
    fingers = Hw[:, first + 1 : first + 4].sum(1)
    pool = np.nonzero(Hw[:, first : first + 4].sum(1) > 0.5)[0]
    kd = cKDTree(HP[pool])
    mine = np.nonzero((P[:, 2] * (1 if s else -1) > 0.2) & (kd.query(P)[0] < 0.006))[0]
    for v in mine:
        d, i = kd.query(P[v], k=min(48, len(pool)))
        i = pool[i]
        # in a fist the skin of a finger lies on the skin of the palm: only what faces the same way belongs here
        same = hn[i] @ N[v] > 0.35
        if not same.any():
            continue
        d, i = d[same], i[same]
        one = np.linalg.norm(TO[i] - TO[i[0]], axis=1) < 0.009
        d, i = d[one][:6], i[one][:6]
        w = 1 / (d + 0.0004) ** 2
        w /= w.sum()
        share = min(1.0, (fingers[i] @ w) * 1.6)
        if share < 0.01:
            continue
        flat = hand[:3, :3] @ (TO[i].T @ w) + hand[:3, 3]
        n = hand[:3, :3] @ (tn[i].T @ w)
        n /= np.linalg.norm(n) + 1e-9
        off[v] = (flat - P[v]) * share
        turn[v] = (n - N[v]) * share
print(NM, "finger corners", int((np.abs(off).sum(1) > 0).sum()), "of", len(P), "furthest", round(float(np.linalg.norm(off, axis=1).max()), 3))
near["_OPEN"], near["_OPENN"] = off, turn
export.write(NM + ".glb", meshes, extras)
