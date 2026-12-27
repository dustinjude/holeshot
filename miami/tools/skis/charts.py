import numpy as np, heapq


def charts(P, F, K, smooth=12, its=8, seed=1, keep=None):
    """splits a mesh into K patches that each face one way, after its small bumps have been smoothed out of the normals"""
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    A = np.linalg.norm(n, axis=1)
    c = P[F].mean(1)
    E = {}
    for i, f in enumerate(F):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            E.setdefault((min(a, b), max(a, b)), []).append(i)
    nb = [[] for _ in F]
    for v in E.values():
        for x in v:
            for y in v:
                if x != y:
                    nb[x].append(y)
    mx = max(1, max(map(len, nb)))
    I = np.full((len(F), mx), -1)
    for i, l in enumerate(nb):
        I[i, : len(l)] = l
    n = n.copy()
    pad = lambda z: np.concatenate([z, np.zeros((1, 3))])
    for _ in range(smooth):
        z = pad(n)
        n = n * 1 + z[I].sum(1) * 0.7
    u = n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))
    rng = np.random.default_rng(seed)
    size = np.ptp(P, axis=0).max()
    s = [int(np.argmax(c[:, 1]))]
    d = np.full(len(F), 9.0)
    for _ in range(K - 1):
        d = np.minimum(d, np.linalg.norm(c - c[s[-1]], axis=1) / size * 1.5 + (1 - u @ u[s[-1]]) * 0.35)
        s.append(int(d.argmax()))
    N = u[s]
    C = c[s]
    for it in range(its):
        L = np.full(len(F), -1)
        h = [(0.0, int(f), k) for k, f in enumerate(s)]
        heapq.heapify(h)
        while h:
            e, f, k = heapq.heappop(h)
            if L[f] >= 0:
                continue
            L[f] = k
            for g in nb[f]:
                if L[g] < 0:
                    w = 1 - float(u[g] @ N[k])
                    heapq.heappush(
                        h,
                        (
                            e * 0.0
                            + w
                            + max(0, w - 0.35) * 6
                            + float(np.linalg.norm(c[g] - C[k])) / size * 0.9
                            + (0 if keep is None or keep[g] == keep[f] else 0.5),
                            g,
                            k,
                        ),
                    )
        for q in np.nonzero(L < 0)[0]:
            L[q] = L.max() + 1
        if it == its - 1:
            break
        s = []
        for k in range(K):
            m = np.nonzero(L == k)[0]
            if not len(m):
                m = np.array([rng.integers(len(F))])
            z = (n[m]).sum(0)
            z /= np.linalg.norm(z) + 1e-12
            N[k] = z
            C[k] = (c[m] * A[m, None]).sum(0) / A[m].sum()
            s.append(int(m[np.argmin((1 - u[m] @ z) + np.linalg.norm(c[m] - C[k], axis=1) / size)]))
    return L
