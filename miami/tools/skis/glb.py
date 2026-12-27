# reads a skinned .glb into arrays: positions, normals, uvs, triangles, joints, weights, joint names, parents and rest matrices
import json, struct, numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def load(p):
    b = open(p, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + n])
    bn = b[20 + n + 8 :]

    def acc(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        c = NC[a["type"]]
        t = CT[a["componentType"]]
        o = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        st = v.get("byteStride") or c * t().itemsize
        r = np.ndarray((a["count"], c), t, bn, o, (st, t().itemsize)).copy()
        if a.get("normalized"):
            r = r / np.iinfo(t).max
        return r

    q = j["meshes"][0]["primitives"][0]
    A = q["attributes"]
    out = {
        "P": acc(A["POSITION"]).astype(float),
        "N": acc(A["NORMAL"]).astype(float),
        "UV": acc(A["TEXCOORD_0"]).astype(float),
        "F": acc(q["indices"]).reshape(-1, 3).astype(int),
    }
    if j.get("skins"):
        s = j["skins"][0]
        out["J"] = acc(A["JOINTS_0"]).astype(int)
        out["W"] = acc(A["WEIGHTS_0"]).astype(float)
        out["names"] = [j["nodes"][k]["name"].replace("mixamorig:", "") for k in s["joints"]]
        ibm = acc(s["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        out["bind"] = np.linalg.inv(ibm)
        par = {}
        for i, nd in enumerate(j["nodes"]):
            for c in nd.get("children") or []:
                par[c] = i
        out["parent"] = [s["joints"].index(par[k]) if par.get(k) in s["joints"] else -1 for k in s["joints"]]
    return out
