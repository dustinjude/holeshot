import ctypes, numpy as np, os

L = ctypes.CDLL(os.path.abspath("libbvh.so"))
f = lambda a: np.ascontiguousarray(a, np.float32)
p = lambda a: a.ctypes.data_as(ctypes.c_void_p)


def init(P, F):
    L.init(p(f(P)), p(np.ascontiguousarray(F, np.int32)), len(F))


def cast(O, D, t0, t1, face=0):
    n = len(O)
    ti = np.zeros(n, np.int32)
    uv = np.zeros((n, 2), np.float32)
    t = np.zeros(n, np.float32)
    L.cast(p(f(O)), p(f(D)), n, ctypes.c_float(t0), ctypes.c_float(t1), face, p(ti), p(uv), p(t))
    return ti, uv, t


def ao(O, N, s=32, d=0.3):
    o = np.zeros(len(O), np.float32)
    L.ao(p(f(O)), p(f(N)), len(O), s, ctypes.c_float(d), p(o))
    return o


def raster(UV, F, n):
    """for every texel of an n x n picture: which triangle and where in it. UV origin at the top left."""
    tri = -np.ones((n, n), np.int32)
    ba = np.zeros((n, n, 3), np.float32)
    T = UV[F] * n
    for i, t in enumerate(T):
        x0, y0 = np.floor(t.min(0) - 0.5).astype(int).clip(0, n - 1)
        x1, y1 = np.ceil(t.max(0) + 0.5).astype(int).clip(0, n - 1)
        d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(d) < 1e-12:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        a = ((t[1, 0] - X) * (t[2, 1] - Y) - (t[2, 0] - X) * (t[1, 1] - Y)) / d
        b = ((t[2, 0] - X) * (t[0, 1] - Y) - (t[0, 0] - X) * (t[2, 1] - Y)) / d
        c = 1 - a - b
        m = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6)
        if m.any():
            s = tri[y0 : y1 + 1, x0 : x1 + 1]
            s[m] = i
            ba[y0 : y1 + 1, x0 : x1 + 1][m] = np.stack([a, b, c], -1)[m]
    return tri, ba


def spread(img, mask, n=16):
    """fills the empty texels round the islands with the nearest filled one"""
    from scipy import ndimage as nd

    i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return img[i[0], i[1]]


def frame(P, F, UV, N, tri, ba):
    """the tangent frame the library's shader builds, for every filled texel: T, B, N in rows"""
    t = F[tri]
    n = (N[t] * ba[..., None]).sum(-2)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    e1 = P[t[:, 1]] - P[t[:, 0]]
    e2 = P[t[:, 2]] - P[t[:, 0]]
    d1 = UV[t[:, 1]] - UV[t[:, 0]]
    d2 = UV[t[:, 2]] - UV[t[:, 0]]
    a = np.cross(e2, n)
    b = np.cross(n, e1)
    T = a * d1[:, :1] + b * d2[:, :1]
    B = a * d1[:, 1:] + b * d2[:, 1:]
    s = 1 / np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)) + 1e-30)[:, None]
    return T * s, B * s, n
