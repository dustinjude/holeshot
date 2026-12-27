import ctypes, numpy as np, os
from PIL import Image

L = ctypes.CDLL(os.path.abspath("libras.so"))
f = lambda a: np.ascontiguousarray(a, np.float32)
P = lambda a: a.ctypes.data_as(ctypes.c_void_p)


def normals(p, F):
    n = np.zeros_like(p)
    c = np.cross(p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]])
    for i in range(3):
        np.add.at(n, F[:, i], c)
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))


def render(meshes, eye, at, fov=35, size=(500, 600), sun=(-0.3, 0.8, 0.5), ss=2, cull=False):
    """meshes: dicts with P, F and maybe N, UV, C (colour or per-vertex), R (roughness), T (uint8 HxWx3)"""
    W, H = size[0] * ss, size[1] * ss
    zb = np.zeros(W * H, np.float32)
    im = np.zeros(W * H * 3, np.float32)
    L.clearbuf(P(zb), P(im), W, H)
    e, a, s = f(eye), f(at), f(sun)
    for m in meshes:
        p = f(m["P"])
        F = np.ascontiguousarray(m["F"], np.int32)
        n = f(m["N"] if "N" in m else normals(np.asarray(m["P"], float), m["F"]))
        nv = len(p)
        uv = f(m.get("UV", np.zeros((nv, 2))))
        C = f(np.broadcast_to(np.asarray(m.get("C", (1, 1, 1)), float), (nv, 3)))
        R = f(np.broadcast_to(np.asarray(m.get("R", 0.6), float), (nv,)))
        T = m.get("T")
        T = None if T is None else np.ascontiguousarray(T, np.uint8)
        L.draw(
            P(p),
            P(n),
            P(uv),
            P(C),
            P(R),
            nv,
            P(F),
            len(F),
            None if T is None else P(T),
            0 if T is None else T.shape[1],
            0 if T is None else T.shape[0],
            P(e),
            P(a),
            ctypes.c_float(fov),
            P(s),
            P(zb),
            P(im),
            W,
            H,
            int(cull),
        )
    im = im.reshape(H, ss and size[1] * 0 + W, 3) if False else im.reshape(H, W, 3)
    im = im.reshape(size[1], ss, size[0], ss, 3).mean((1, 3))
    im = np.clip(im * 0.9, 0, None)
    im = im * (1 + im / 6) / (1 + im)
    return Image.fromarray((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def sheet(ims, cols, path):
    w, h = ims[0].size
    s = Image.new("RGB", (w * cols, h * -(-len(ims) // cols)))
    for i, m in enumerate(ims):
        s.paste(m, (i % cols * w, i // cols * h))
    s.save(path, quality=90)
