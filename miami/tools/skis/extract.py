import json, struct, sys, os

p, out = sys.argv[1:3]
b = open(p, "rb").read()
n = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20 : 20 + n])
bn = b[20 + n + 8 :]
for i, im in enumerate(j["images"]):
    v = j["bufferViews"][im["bufferView"]]
    o = v.get("byteOffset", 0)
    open(os.path.join(out, f"img{i}.{im['mimeType'].split('/')[1]}"), "wb").write(bn[o : o + v["byteLength"]])
