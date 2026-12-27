# takes colour, normal, roughness and position from the full mesh onto the cut-down one: python rider_bake.py name size img-colour img-normal img-rm
import sys, numpy as np, time
from PIL import Image
import bake, ras

NM, n = sys.argv[1], int(sys.argv[2])
D = np.load(NM + "-l0.npz")
H = np.load(NM + "-high.npz")
P, F, UV = D["P"], D["F"], D["UV"]
t0 = time.time()
# smooth normals of the cut mesh over welded corners, and of the full one
Nq = ras.normals(D["Q"], D["QF"])
N = Nq[D["V"]]
hp = H["P"]
k = np.round(H["TO"] * 20000).astype(np.int64)
inv = np.unique(k, axis=0, return_inverse=True)[1].reshape(-1)
W = np.zeros((inv.max() + 1, 3))
W[inv] = hp
HNw = ras.normals(W, inv[H["F"]])
HN = HNw[inv]
tri, ba = bake.raster(UV, F, n)
m = tri >= 0
t = tri[m]
b = ba[m]
print("texels", m.mean().round(3), round(time.time() - t0, 1))
p = (P[F[t]] * b[..., None]).sum(1)
T, Bt, nn = bake.frame(P, F, UV, N, t, b)
bake.init(hp, H["F"])
far = 0.03
ti, uv, tt = bake.cast(p + nn * far, -nn, 0, 2 * far, 1)
d = np.where(ti >= 0, np.abs(tt - far), 9)
t2, uv2, q2 = bake.cast(p + nn * 0.004, -nn, 0, 0.034, 1)
d2 = np.where(t2 >= 0, np.abs(q2 - 0.004), 9)
u = d2 <= d + 0.002
ti = np.where(u, t2, ti)
uv = np.where(u[:, None], uv2, uv)
bad = ti < 0
print("missed", bad.mean().round(4))
if bad.any():
    from scipy.spatial import cKDTree

    c = hp[H["F"]].mean(1)
    ti[bad] = cKDTree(c).query(p[bad])[1]
    uv[bad] = 1 / 3
hb = np.stack([1 - uv.sum(1), uv[:, 0], uv[:, 1]], 1)
hf = H["F"][ti]
HU = H["UV"][hf]
hu = (HU * hb[..., None]).sum(1)
to = (H["TO"][hf] * hb[..., None]).sum(1)
hn = (HN[hf] * hb[..., None]).sum(1)
hn /= np.linalg.norm(hn, axis=1, keepdims=True)


def samp(im, uv):
    h, w = im.shape[:2]
    x = uv[:, 0] % 1 * w - 0.5
    y = uv[:, 1].clip(0, 1) * h - 0.5
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - i)[:, None], (y - j)[:, None]
    g = lambda a, b: im[np.clip(b, 0, h - 1), a % w].astype(np.float32)
    return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy


C = np.array(Image.open(sys.argv[3]).convert("RGB"))
NMAP = np.array(Image.open(sys.argv[4]).convert("RGB"))
RM = np.array(Image.open(sys.argv[5]).convert("RGB"))
col = samp(C, hu)
ro = samp(RM, hu)[:, 1]
nm = samp(NMAP, hu) / 127.5 - 1
# the full mesh's own tangents (glTF: v runs down, green up)
E1, E2 = hp[hf[:, 1]] - hp[hf[:, 0]], hp[hf[:, 2]] - hp[hf[:, 0]]
d1, d2 = HU[:, 1] - HU[:, 0], HU[:, 2] - HU[:, 0]
det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]
det = np.where(abs(det) < 1e-14, 1e-14, det)[:, None]
hT = (E1 * d2[:, 1:] - E2 * d1[:, 1:]) / det
hB = -(E2 * d1[:, :1] - E1 * d2[:, :1]) / det
hT -= hn * (hT * hn).sum(1, keepdims=True)
hT /= np.linalg.norm(hT, axis=1, keepdims=True) + 1e-12
hB -= hn * (hB * hn).sum(1, keepdims=True)
hB /= np.linalg.norm(hB, axis=1, keepdims=True) + 1e-12
g = hT * nm[:, :1] + hB * nm[:, 1:2] + hn * np.maximum(0.2, nm[:, 2:])
g /= np.linalg.norm(g, axis=1, keepdims=True)
s = 512 if n < 1024 else n // 2
step = n // s
ys, xs = np.nonzero(m)
pick = ((ys % step) == step // 2) & ((xs % step) == step // 2)
a = bake.ao(p[pick] + nn[pick] * 0.002, nn[pick], 40, 0.28)
A = np.ones((s, s), np.float32)
mk = np.zeros((s, s), bool)
A[ys[pick] // step, xs[pick] // step] = a
mk[ys[pick] // step, xs[pick] // step] = True
A = bake.spread(A, mk)
A = np.array(Image.fromarray(A).resize((n, n), Image.BICUBIC))
f = lambda v, c: (lambda z: (z.__setitem__(m, v), z)[1])(np.zeros((n, n) + ((c,) if c > 1 else ()), np.float32))
np.savez(NM + "-maps.npz", m=m, col=f(col, 3), ro=f(ro, 1), nw=f(g, 3), to=f(to, 3), ao=A, T=f(T, 3), B=f(Bt, 3), N=f(nn, 3))
np.save(NM + "-l0n.npy", N)
im = bake.spread(f(col, 3), m)
Image.fromarray(im.clip(0, 255).astype(np.uint8)).save("pics/%s-atlas.png" % NM)
Image.fromarray((A * 255).clip(0, 255).astype(np.uint8)).save("pics/%s-ao.png" % NM)
print("done", round(time.time() - t0, 1))
