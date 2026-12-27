# evens out the creases the closing of the fist left in the fingers: python rider_smooth.py name rounds
import numpy as np, sys, shutil, os
import scipy.sparse as sp

NM = sys.argv[1]
k = int(sys.argv[2])
f = NM + "-high.npz"
if not os.path.exists(NM + "-high0.npz"):
    shutil.copy(f, NM + "-high0.npz")
D = dict(np.load(NM + "-high0.npz"))
inv = np.unique(np.round(D["TO"] * 20000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
n = inv.max() + 1
P = np.zeros((n, 3))
P[inv] = D["P"]
F = inv[D["F"]]
w = np.zeros(n)
w[inv] = D["w"][:, [9, 10, 11, 12, 16, 17, 18, 19]].sum(1)
w = np.clip((w - 0.5) * 3, 0, 1)
e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
A.data[:] = 1
d = np.asarray(A.sum(1)).ravel() + 1e-9
print("verts", int((w > 0.5).sum()))
for i in range(k):
    for l in (0.55, -0.57):
        P = P + (A @ P / d[:, None] - P) * l * w[:, None]
D["P"] = P[inv].astype(D["P"].dtype)
np.savez(f, **D)
