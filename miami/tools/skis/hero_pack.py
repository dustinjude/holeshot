# packs a rider: skin weights for the cut meshes, normal map in the shader's own frame, pictures and .glb:  python man4.py name colour-size normal-size
import sys, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import bake, ras, export, subprocess, os

NM = sys.argv[1]
cs, ns = int(sys.argv[2]), int(sys.argv[3])
D = np.load(NM + "-l0.npz")
Z = np.load(NM + "-maps.npz")
Q = np.load(NM + "-paint.npz")
m = Z["m"]
OUT = os.path.dirname(os.path.abspath(__file__)) + "/../../public/skis/"
T, B, N, nw = Z["T"][m], Z["B"][m], Z["N"][m], Q["nw"][m]
M = np.stack([T, B, N], 2)
c = np.linalg.solve(M, nw[..., None])[..., 0]
c /= np.linalg.norm(c, axis=1, keepdims=True) + 1e-9
c[:, 2] = np.maximum(c[:, 2], 0.25)
c /= np.linalg.norm(c, axis=1, keepdims=True)
img = np.zeros(m.shape + (3,), np.float32)
img[m] = c
img = bake.spread(img, m)
im = Image.fromarray(((img * 0.5 + 0.5) * 255).round().clip(0, 255).astype(np.uint8))
im.resize((ns, ns), Image.LANCZOS).save(OUT + NM + "-n.webp", quality=90, method=6)
ao = Z["ao"]
col = Q["col"] * (0.35 + 0.65 * ao[..., None])
a = np.where(True, Q["rough"], 0)
C = np.clip(col, 0, 1) ** (1 / 2.2) * 255
C = bake.spread(C, m)
a = bake.spread(a * 255, m)
rgba = Image.fromarray(np.concatenate([C, a[..., None]], -1).round().clip(0, 255).astype(np.uint8), "RGBA")
rgba.resize((cs, cs), Image.LANCZOS).save(OUT + NM + "-c.webp", quality=88, alpha_quality=70, method=6)
kd = cKDTree(D["HP"])


def weights(P):
    d, i = kd.query(P, k=6)
    w = 1 / (d + 0.0006) ** 2
    w /= w.sum(1, keepdims=True)
    W = (D["Hw"][i] * w[..., None]).sum(1)
    J = np.argsort(-W, 1)[:, :4]
    w4 = np.take_along_axis(W, J, 1)
    return J, w4 / w4.sum(1, keepdims=True)


meshes = []
J, W = weights(D["P"])
meshes.append(("near", dict(P=D["P"], N=np.load(NM + "-l0n.npy"), UV=D["UV"], F=D["F"], J=J, W=W)))
if os.path.exists(NM + "-l2.npz"):
    E = np.load(NM + "-l2.npz")
    n = ras.normals(E["Q"], E["QF"])
    J, W = weights(E["Q"])
    # colours of the far one: the near one's paint, averaged round each corner
    ys, xs = np.nonzero(m)
    sub = np.random.default_rng(1).permutation(len(ys))[:200000]
    pp = (D["P"][D["F"][bake.raster(D["UV"], D["F"], m.shape[0])[0][m][sub]]]).mean(1)
    dd, ii = cKDTree(pp).query(E["Q"], k=24)
    cc = col[m][sub][ii].mean(1)
    meshes.append(("far", dict(P=E["Q"], N=n, F=E["QF"], C=np.sqrt(np.clip(cc, 0, 1)), J=J, W=W)))
H = np.load(NM + "-high.npz")
jo = json.load(open(NM + "-joints.json"))
ex = {"joints": {k: [round(x, 5) for x in v] for k, v in jo.items() if any(v)}, "knuckles": [[round(float(x), 5) for x in v] for v in H["KN"]]}
export.write(NM + ".glb", meshes, ex)
print(NM, [(a, len(b["F"])) for a, b in meshes], os.path.getsize(NM + ".glb"))
