# writes the parts of a rider as a .glb with everything in one buffer: python export.py out.glb extras.json mesh.npz[,mesh2.npz...]   npz: P N F [UV C J W]
import numpy as np, json, struct, sys


def write(out, meshes, extras):
    bv = []
    ac = []
    bn = b""
    ms = []
    nodes = []

    def add(a, typ, ct, target, norm=False, mm=False):
        nonlocal bn
        while len(bn) % 4:
            bn += b"\0"
        b = a.tobytes()
        v = {"buffer": 0, "byteOffset": len(bn), "byteLength": len(b), "target": target}
        if target == 34962:
            v["byteStride"] = len(b) // len(a)
        bv.append(v)
        bn += b
        c = {"bufferView": len(bv) - 1, "componentType": ct, "count": len(a) if typ != "SCALAR" else a.size, "type": typ}
        if norm:
            c["normalized"] = True
        if mm:
            c["min"] = [float(x) for x in a.min(0)]
            c["max"] = [float(x) for x in a.max(0)]
        ac.append(c)
        return len(ac) - 1

    for name, m in meshes:
        A = {"POSITION": add(m["P"].astype(np.float32), "VEC3", 5126, 34962, mm=True), "NORMAL": add(m["N"].astype(np.float32), "VEC3", 5126, 34962)}
        if "UV" in m:
            A["TEXCOORD_0"] = add(m["UV"].astype(np.float32), "VEC2", 5126, 34962)
        for k in m:
            if k.startswith("_"):
                a = m[k].astype(np.float32)
                A[k] = add(a, {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4"}[a.shape[1]], 5126, 34962)
        if "C" in m:
            c = np.concatenate([m["C"], np.ones((len(m["C"]), 4 - m["C"].shape[1]))], 1)
            A["COLOR_0"] = add((c.clip(0, 1) * 255).round().astype(np.uint8), "VEC4", 5121, 34962, True)
        if "J" in m:
            A["JOINTS_0"] = add(m["J"].astype(np.uint8), "VEC4", 5121, 34962)
            w = (m["W"] * 255).round().astype(int)
            w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
            A["WEIGHTS_0"] = add(w.astype(np.uint8), "VEC4", 5121, 34962, True)
        i = m["F"].reshape(-1)
        ix = add(i.astype(np.uint16) if i.max() < 65535 else i.astype(np.uint32), "SCALAR", 5123 if i.max() < 65535 else 5125, 34963)
        ms.append({"name": name, "primitives": [{"attributes": A, "indices": ix}]})
        nodes.append({"name": name, "mesh": len(ms) - 1})
    j = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes))), "extras": extras}],
        "nodes": nodes,
        "meshes": ms,
        "accessors": ac,
        "bufferViews": bv,
        "buffers": [{"byteLength": len(bn)}],
    }
    s = json.dumps(j, separators=(",", ":")).encode()
    s += b" " * (-len(s) % 4)
    bn += b"\0" * (-len(bn) % 4)
    open(out, "wb").write(
        struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(s) + 8 + len(bn))
        + struct.pack("<II", len(s), 0x4E4F534A)
        + s
        + struct.pack("<II", len(bn), 0x004E4942)
        + bn
    )
