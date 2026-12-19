import bpy
import bmesh
import math
import os
import json
import base64
import shutil
import subprocess
import tempfile
from mathutils import Vector

ROOT = "/home/antigravity/dustinjude/holeshot"
OUT_LOFT = os.path.join(ROOT, "models", "hub", "home-loft-furniture")
OUT_BISTRO = os.path.join(ROOT, "models", "hub", "bistro-dinner-set")
TMP_DIR = tempfile.mkdtemp(prefix="hs_home_loft_")


def to_bl(gx, gy, gz):
    """Game (X-right, Y-up, Z-forward/South) -> Blender (X-right, Y-into-screen/-Z, Z-up/+Y)."""
    return (gx, -gz, gy)


# ---------------------------------------------------------------------------
# 1. Generate high-craft 512x512 seamless textures via system python3 + PIL
# ---------------------------------------------------------------------------
TEX_GEN_CODE = r'''
import os, math, random
from PIL import Image, ImageDraw

out = %r
random.seed(42)

def save(img, name):
    img.save(os.path.join(out, name), "PNG")

# 1) Cream / Oatmeal Boucle Upholstery (Sofa, Stools, Chaise)
w, h = 512, 512
img = Image.new("RGB", (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        weave = ((x * 3 + y * 5) %% 11 < 4) * 5 - ((x * 7 - y * 3) %% 13 < 4) * 4
        slub = int(4 * math.sin(x * 0.24) * math.cos(y * 0.21))
        n = random.randint(-5, 5)
        r = max(0, min(255, 228 + weave + slub + n))
        g = max(0, min(255, 221 + weave + slub + n))
        b = max(0, min(255, 209 + weave + slub + n))
        px[x, y] = (r, g, b)
save(img, "boucle.png")

# 2) Woven Herringbone / Linen Area Rug with tailored charcoal-sand border
img = Image.new("RGB", (w, h), (218, 207, 191))
px = img.load()
for y in range(h):
    for x in range(w):
        edge = min(x, w - 1 - x, y, h - 1 - y)
        chevron = ((x // 4 + (y // 4 if (x // 8) %% 2 == 0 else -y // 4)) %% 4)
        base = 216 if chevron < 2 else 206
        if edge < 28:
            base = int(base * 0.62)
        elif edge < 34:
            base = int(base * 0.85)
        n = random.randint(-5, 5)
        px[x, y] = (
            max(0, min(255, base + 6 + n)),
            max(0, min(255, base - 2 + n)),
            max(0, min(255, base - 14 + n)),
        )
save(img, "rug.png")

# 3) Rich Warm American Walnut Wood Grain (Cabinetry, Dining Table, Bed Plinth, Shelves)
img = Image.new("RGB", (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        grain = math.sin(x * 0.09 + 2.4 * math.sin(y * 0.015)) * 12 + math.sin(x * 0.35) * 4
        plank = -6 if (x %% 128 < 2) else 0
        n = random.randint(-3, 3)
        r = max(0, min(255, int(102 + grain + plank + n)))
        g = max(0, min(255, int(68 + grain * 0.72 + plank + n)))
        b = max(0, min(255, int(44 + grain * 0.45 + plank + n)))
        px[x, y] = (r, g, b)
save(img, "walnut.png")

# 4) Honed Calacatta Veined Marble (Bar Countertop & Coffee Table Top)
img = Image.new("RGB", (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        v1 = abs(math.sin((x * 0.018 + y * 0.025) + 1.8 * math.sin(y * 0.032) + 0.9 * math.cos(x * 0.029)))
        v2 = abs(math.sin((x * 0.041 - y * 0.019) + 1.2 * math.cos(x * 0.021)))
        vein = max(0.0, 1.0 - min(v1, v2) * 8.5)
        warm_gold = max(0.0, 1.0 - v2 * 14.0) * 0.45
        cloud = math.sin(x * 0.015) * math.cos(y * 0.017) * 5
        n = random.randint(-2, 2)
        r = int(max(0, min(255, 241 - vein * 72 + warm_gold * 18 + cloud + n)))
        g = int(max(0, min(255, 238 - vein * 75 + warm_gold * 4 + cloud + n)))
        b = int(max(0, min(255, 232 - vein * 72 - warm_gold * 14 + cloud + n)))
        px[x, y] = (r, g, b)
save(img, "marble.png")

# 5) Travertine Natural Stone (Spa Shell, Coffee Table Plinth, Bistro Pedestal)
img = Image.new("RGB", (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        band = math.sin(y * 0.14 + math.sin(x * 0.03) * 2.0) * 8 + math.cos(y * 0.42) * 3
        pore = -14 if ((x * 13 + y * 29) %% 197 < 3 and abs(math.sin(x * 0.2)) > 0.7) else 0
        n = random.randint(-4, 4)
        px[x, y] = (
            int(max(0, min(255, 212 + band + pore + n))),
            int(max(0, min(255, 198 + band * 0.9 + pore + n))),
            int(max(0, min(255, 174 + band * 0.8 + pore + n))),
        )
save(img, "travertine.png")

# 6) Quilted Charcoal-Slate Linen Duvet / Bistro Chair Cushion
img = Image.new("RGB", (w, h))
px = img.load()
for y in range(h):
    for x in range(w):
        diag = ((x + y) %% 64 < 3) or ((x - y) %% 64 < 3)
        seam = -12 if diag else 0
        weave = ((x * 2 + y) %% 5 == 0) * 4 - 2
        n = random.randint(-3, 3)
        px[x, y] = (
            max(0, min(255, 48 + seam + weave + n)),
            max(0, min(255, 62 + seam + weave + n)),
            max(0, min(255, 82 + seam + weave + n)),
        )
save(img, "linen_navy.png")
''' % TMP_DIR

subprocess.run(["python3", "-c", TEX_GEN_CODE], check=True)


# ---------------------------------------------------------------------------
# 2. Material & Mesh Helpers in Blender 4.0
# ---------------------------------------------------------------------------
def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)
    for img in list(bpy.data.images):
        bpy.data.images.remove(img, do_unlink=True)


def make_mat(name, base_color=(0.8, 0.8, 0.8, 1.0), roughness=0.65, metallic=0.0,
             tex_file=None, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 0.99:
        mat.blend_method = "BLEND"
        bsdf.inputs["Alpha"].default_value = alpha
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if tex_file:
        img = bpy.data.images.load(os.path.join(TMP_DIR, tex_file), check_existing=True)
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_beveled_box(bm, cx, gy_center, cz, sx, sy, sz, mat_idx=0, bevel=0.025, segments=2,
                     rot_x=0.0, rot_y=0.0, rot_z=0.0, uv_scale=1.0):
    """Creates a clean beveled box in game space inside the given BMesh."""
    prev_verts = set(bm.verts)
    ret = bmesh.ops.create_cube(bm, size=1.0)
    verts = ret["verts"]
    bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=verts)

    vset = set(verts)
    edges = [e for e in bm.edges if e.verts[0] in vset and e.verts[1] in vset]
    if bevel > 0.001:
        max_b = min(sx, sy, sz) * 0.35
        b = min(bevel, max_b)
        bmesh.ops.bevel(
            bm, geom=edges, offset=b, offset_type="OFFSET",
            segments=segments, profile=0.5, affect="EDGES"
        )

    new_verts = [v for v in bm.verts if v.is_valid and v not in prev_verts]
    new_set = set(new_verts)

    from mathutils import Euler
    rot_m = Euler((rot_x, -rot_z, rot_y), "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=rot_m, verts=new_verts)
    bx, by, bz = to_bl(cx, gy_center, cz)
    bmesh.ops.translate(bm, vec=(bx, by, bz), verts=new_verts)

    uv_layer = bm.loops.layers.uv.verify()
    if uv_scale <= 0:
        xs = [v.co.x for v in new_verts]
        ys = [v.co.y for v in new_verts]
        dx = max(1e-4, max(xs) - min(xs))
        dy = max(1e-4, max(ys) - min(ys))
        x0, y0 = min(xs), min(ys)
    for f in bm.faces:
        if all(v in new_set for v in f.verts):
            f.material_index = mat_idx
            f.smooth = True
            f.normal_update()
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for l in f.loops:
                co = l.vert.co
                if uv_scale <= 0:
                    u = (co.x - x0) / dx
                    v = (co.y - y0) / dy
                elif az >= ax and az >= ay:
                    u, v = co.x * uv_scale, co.y * uv_scale
                elif ax >= ay:
                    u, v = co.y * uv_scale, co.z * uv_scale
                else:
                    u, v = co.x * uv_scale, co.z * uv_scale
                l[uv_layer].uv = (u if uv_scale <= 0 else (u % 1.0), v if uv_scale <= 0 else (v % 1.0))


def make_cylinder(bm, cx, gy_center, cz, r1, r2, height, mat_idx=0, segments=20,
                  cap_ends=True, rot_x=0.0, rot_y=0.0, rot_z=0.0, uv_scale=1.0):
    ret = bmesh.ops.create_cone(
        bm, cap_ends=cap_ends, cap_tris=False, segments=segments,
        radius1=r1, radius2=r2, depth=height
    )
    verts = ret["verts"]
    vset = set(verts)
    from mathutils import Euler
    if rot_x or rot_y or rot_z:
        rot_m = Euler((rot_x, -rot_z, rot_y), "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=rot_m, verts=verts)
    bx, by, bz = to_bl(cx, gy_center, cz)
    bmesh.ops.translate(bm, vec=(bx, by, bz), verts=verts)

    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        if all(v in vset for v in f.verts):
            f.material_index = mat_idx
            f.smooth = True
            for l in f.loops:
                co = l.vert.co
                u = (math.atan2(co.y - by, co.x - bx) / (2 * math.pi) + 0.5)
                v = (co.z * uv_scale) % 1.0
                l[uv_layer].uv = (u, v)


def finalize_bm(name, bm, materials):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for m in materials:
        obj.data.materials.append(m)
    return obj


def export_model_bundle(tag, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    raw_glb = os.path.join(TMP_DIR, f"{tag}_raw.glb")
    q_glb = os.path.join(TMP_DIR, f"{tag}_q.glb")
    gltf_dir = os.path.join(TMP_DIR, f"{tag}_gltf")
    os.makedirs(gltf_dir, exist_ok=True)

    bpy.ops.export_scene.gltf(
        filepath=raw_glb,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4.1.1", "quantize", raw_glb, q_glb], check=True)
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4.1.1", "copy", q_glb, os.path.join(gltf_dir, "model.gltf")], check=True)

    with open(os.path.join(gltf_dir, "model.gltf"), "r", encoding="utf-8") as f:
        g = json.load(f)

    for b in g.get("buffers", []):
        with open(os.path.join(gltf_dir, b["uri"]), "rb") as bf:
            b["uri"] = "data:application/octet-stream;base64," + base64.b64encode(bf.read()).decode("ascii")

    for fn in os.listdir(out_dir):
        p = os.path.join(out_dir, fn)
        if os.path.isfile(p):
            os.remove(p)

    for idx, im_entry in enumerate(g.get("images", [])):
        src_img = os.path.join(gltf_dir, im_entry["uri"])
        dst_jpg = os.path.join(out_dir, f"tex{idx}.jpg")
        subprocess.run([
            "python3", "-c",
            f'from PIL import Image; Image.open({src_img!r}).convert("RGB").save({dst_jpg!r}, "JPEG", quality=90, optimize=True)'
        ], check=True)
        im_entry["uri"] = f"tex{idx}.jpg"
        im_entry["mimeType"] = "image/jpeg"

    with open(os.path.join(out_dir, "model.json"), "w", encoding="utf-8") as f:
        json.dump(g, f)

    tris = sum(
        (g["accessors"][p["indices"]]["count"] if "indices" in p else g["accessors"][p["attributes"]["POSITION"]]["count"]) // 3
        for m in g.get("meshes", [])
        for p in m.get("primitives", [])
    )
    size_kb = sum(os.path.getsize(os.path.join(out_dir, fn)) for fn in os.listdir(out_dir)) / 1024.0
    print(f"BUILT {out_dir}/ : {tris:,} tris | {size_kb:.0f} KB")


# ===========================================================================
# BUNDLE 1: BISTRO DINNER SET (Balcony + Pier + Sandbar + Stiltsville)
# ===========================================================================
def build_bistro_dinner_set():
    reset_scene()
    M_WALNUT = make_mat("mat_bistro_walnut", roughness=0.42, tex_file="walnut.png")
    M_BRASS = make_mat("mat_bistro_brass", (0.82, 0.65, 0.28, 1.0), roughness=0.26, metallic=0.88)
    M_LINEN = make_mat("mat_bistro_linen", (0.96, 0.94, 0.90, 1.0), roughness=0.78, tex_file="boucle.png")
    M_CUSHION = make_mat("mat_bistro_cushion", (0.22, 0.28, 0.36, 1.0), roughness=0.72, tex_file="linen_navy.png")
    M_PORCELAIN = make_mat("mat_bistro_porcelain", (0.97, 0.96, 0.94, 1.0), roughness=0.18, metallic=0.04)
    M_GLASS = make_mat("mat_bistro_glass", (0.84, 0.94, 0.98, 1.0), roughness=0.08, metallic=0.12, alpha=0.45)
    M_FLAME = make_mat("mat_lantern_flame", (1.0, 0.68, 0.28, 1.0), roughness=0.3, emission=(1.0, 0.62, 0.22), emission_strength=2.6)
    M_WINE = make_mat("mat_champagne", (0.94, 0.78, 0.24, 1.0), roughness=0.15, emission=(0.95, 0.78, 0.22), emission_strength=0.45)
    M_SALMON = make_mat("mat_entree_salmon", (0.86, 0.45, 0.28, 1.0), roughness=0.42)
    M_HERBS = make_mat("mat_entree_greens", (0.24, 0.56, 0.28, 1.0), roughness=0.58)
    mats = [M_WALNUT, M_BRASS, M_LINEN, M_CUSHION, M_PORCELAIN, M_GLASS, M_FLAME, M_WINE, M_SALMON, M_HERBS]

    bm = bmesh.new()

    # Pedestal & tabletop
    make_cylinder(bm, 0, 0.022, 0, 0.34, 0.30, 0.044, mat_idx=1, segments=24)
    make_cylinder(bm, 0, 0.056, 0, 0.14, 0.09, 0.028, mat_idx=1, segments=20)
    make_cylinder(bm, 0, 0.39, 0, 0.062, 0.052, 0.65, mat_idx=1, segments=16)
    make_cylinder(bm, 0, 0.42, 0, 0.075, 0.075, 0.032, mat_idx=1, segments=16)
    make_cylinder(bm, 0, 0.728, 0, 0.635, 0.625, 0.046, mat_idx=0, segments=28, uv_scale=0.65)
    make_cylinder(bm, 0, 0.756, 0, 0.535, 0.542, 0.014, mat_idx=2, segments=28, uv_scale=0.9)

    # Sculpted Brass & Hurricane Lantern
    make_cylinder(bm, 0, 0.774, 0, 0.088, 0.078, 0.024, mat_idx=1, segments=18)
    make_cylinder(bm, 0, 0.825, 0, 0.034, 0.032, 0.082, mat_idx=4, segments=14)
    make_cylinder(bm, 0, 0.878, 0, 0.018, 0.008, 0.042, mat_idx=6, segments=10)
    make_cylinder(bm, 0, 0.875, 0, 0.072, 0.072, 0.17, mat_idx=5, segments=18, cap_ends=False)
    make_cylinder(bm, 0, 0.968, 0, 0.082, 0.068, 0.022, mat_idx=1, segments=18)

    # Two Place Settings (x = +-0.32) & Two Bentwood Upholstered Chairs (x = +-0.66)
    for d in (-1, 1):
        px = d * 0.325
        # Gold rim + porcelain dinner plate
        make_cylinder(bm, px, 0.768, 0, 0.148, 0.138, 0.012, mat_idx=1, segments=22)
        make_cylinder(bm, px, 0.773, 0, 0.140, 0.122, 0.012, mat_idx=4, segments=22)
        # Seared salmon + grilled greens
        make_beveled_box(bm, px - d * 0.018, 0.788, -0.02, 0.11, 0.026, 0.065, mat_idx=8, bevel=0.011, segments=2, rot_y=0.25 * d)
        make_cylinder(bm, px + d * 0.032, 0.785, 0.035, 0.028, 0.024, 0.022, mat_idx=9, segments=10)
        # Folded linen napkin + silver cutlery
        make_beveled_box(bm, px + d * 0.06, 0.771, 0.18, 0.065, 0.014, 0.15, mat_idx=2, bevel=0.004, segments=1)
        make_beveled_box(bm, px - d * 0.02, 0.768, -0.18, 0.014, 0.006, 0.17, mat_idx=1, bevel=0.002, segments=1)

        # Champagne / white wine flute
        gx = d * 0.21
        gz = d * 0.17
        make_cylinder(bm, gx, 0.768, gz, 0.033, 0.028, 0.008, mat_idx=1, segments=12)
        make_cylinder(bm, gx, 0.818, gz, 0.0055, 0.0055, 0.095, mat_idx=5, segments=8)
        make_cylinder(bm, gx, 0.896, gz, 0.020, 0.034, 0.088, mat_idx=5, segments=14)
        make_cylinder(bm, gx, 0.888, gz, 0.016, 0.028, 0.056, mat_idx=7, segments=12)

        # Bentwood & Charcoal-Linen Bistro Chair centered at x = d * 0.66
        cx = d * 0.66
        # Tapered splayed walnut legs
        for lx in (-0.175, 0.175):
            for lz in (-0.175, 0.175):
                make_cylinder(bm, cx + lx, 0.205, lz, 0.016, 0.022, 0.41, mat_idx=0, segments=10,
                              rot_z=-lx * 0.14, rot_x=lz * 0.14)
                make_cylinder(bm, cx + lx * 1.03, 0.02, lz * 1.03, 0.015, 0.016, 0.04, mat_idx=1, segments=8)
        # Beveled chair base frame & plush seat cushion (top gy = 0.455)
        make_beveled_box(bm, cx, 0.405, 0, 0.43, 0.035, 0.43, mat_idx=0, bevel=0.012, segments=2)
        make_beveled_box(bm, cx, 0.438, 0, 0.41, 0.048, 0.41, mat_idx=3, bevel=0.018, segments=2, uv_scale=1.6)
        # Outer backrest stiles + curved bentwood upper rail + inner spindles
        bx_back = cx + d * 0.205
        for sz in (-0.175, 0.175):
            make_cylinder(bm, bx_back + d * 0.025, 0.65, sz, 0.017, 0.015, 0.48, mat_idx=0, segments=10,
                          rot_z=-d * 0.11)
        for sz in (-0.09, 0.0, 0.09):
            make_cylinder(bm, bx_back + d * 0.032, 0.64, sz, 0.009, 0.009, 0.42, mat_idx=0, segments=8,
                          rot_z=-d * 0.11)
        make_beveled_box(bm, bx_back + d * 0.045, 0.855, 0, 0.045, 0.075, 0.41, mat_idx=0, bevel=0.014, segments=2,
                         rot_z=-d * 0.12)

    finalize_bm("BistroDinnerSet", bm, mats)
    export_model_bundle("bistro", OUT_BISTRO)


# ===========================================================================
# BUNDLE 2: HOME LOFT ARCHITECTURAL FURNITURE SUITE
# ===========================================================================
def build_home_loft_furniture():
    reset_scene()
    M_BOUCLE = make_mat("mat_sofa", (1.0, 1.0, 1.0, 1.0), roughness=0.84, tex_file="boucle.png")
    M_RUG = make_mat("mat_rug", (1.0, 1.0, 1.0, 1.0), roughness=0.92, tex_file="rug.png")
    M_WALNUT = make_mat("mat_bar_body", (1.0, 1.0, 1.0, 1.0), roughness=0.45, tex_file="walnut.png")
    M_MARBLE = make_mat("mat_bar_top", (1.0, 1.0, 1.0, 1.0), roughness=0.22, tex_file="marble.png")
    M_TRAV = make_mat("mat_travertine", (1.0, 1.0, 1.0, 1.0), roughness=0.58, tex_file="travertine.png")
    M_DUVET = make_mat("mat_duvet", (1.0, 1.0, 1.0, 1.0), roughness=0.78, tex_file="linen_navy.png")
    M_SHEET = make_mat("mat_sheet", (0.96, 0.95, 0.93, 1.0), roughness=0.74, tex_file="boucle.png")
    M_PIL_TERRA = make_mat("mat_pillow_a", (0.71, 0.41, 0.32, 1.0), roughness=0.78)
    M_PIL_SAGE = make_mat("mat_pillow_b", (0.43, 0.55, 0.54, 1.0), roughness=0.78)
    M_BRASS = make_mat("mat_brass", (0.82, 0.65, 0.30, 1.0), roughness=0.26, metallic=0.88)
    M_STEEL = make_mat("mat_steel", (0.76, 0.78, 0.80, 1.0), roughness=0.20, metallic=0.92)
    M_MIRROR = make_mat("mat_mirror", (0.88, 0.94, 0.98, 1.0), roughness=0.04, metallic=0.95)
    M_DARK_SLATE = make_mat("mat_dark_slate", (0.11, 0.13, 0.16, 1.0), roughness=0.42, metallic=0.25)
    M_EMERALD_GLASS = make_mat("mat_bottle_emerald", (0.04, 0.24, 0.14, 1.0), roughness=0.14, metallic=0.12)
    M_COVE_LED = make_mat("mat_cove_led", (1.0, 0.78, 0.46, 1.0), roughness=0.35, emission=(1.0, 0.74, 0.40), emission_strength=1.45)
    M_SPA_WATER = make_mat("mat_spa_water", (0.12, 0.86, 0.84, 1.0), roughness=0.10, emission=(0.08, 0.78, 0.76), emission_strength=0.95)
    mats = [
        M_BOUCLE, M_RUG, M_WALNUT, M_MARBLE, M_TRAV, M_DUVET, M_SHEET,
        M_PIL_TERRA, M_PIL_SAGE, M_BRASS, M_STEEL, M_MIRROR, M_DARK_SLATE,
        M_EMERALD_GLASS, M_COVE_LED, M_SPA_WATER,
    ]
    I_BOUCLE, I_RUG, I_WALNUT, I_MARBLE, I_TRAV, I_DUVET, I_SHEET, I_TERRA, I_SAGE, I_BRASS, I_STEEL, I_MIRROR, I_SLATE, I_EMERALD, I_LED, I_SPA = range(16)

    # ---------- 1. LoftAreaRug (-2.85, 0.012, -0.05) ----------
    bm = bmesh.new()
    make_beveled_box(bm, -2.85, 0.012, -0.05, 4.55, 0.024, 3.65, mat_idx=I_RUG, bevel=0.008, segments=1, uv_scale=0.0)
    finalize_bm("LoftAreaRug", bm, mats)

    # ---------- 2. SectionalSofa (x:-4.85..-1.35, z:-1.42..+0.90, cushion top gy = 0.43m) ----------
    bm = bmesh.new()
    # Recessed walnut plinth + brushed brass feet
    make_beveled_box(bm, -2.95, 0.135, -0.82, 3.32, 0.085, 1.04, mat_idx=I_WALNUT, bevel=0.015, segments=2, uv_scale=0.6)
    make_beveled_box(bm, -4.38, 0.135, -0.18, 0.96, 0.085, 2.28, mat_idx=I_WALNUT, bevel=0.015, segments=2, uv_scale=0.6)
    for fx, fz in [(-4.80, -1.28), (-4.80, 0.86), (-3.92, 0.86), (-1.40, -1.28), (-1.40, -0.34), (-3.92, -0.34)]:
        make_cylinder(bm, fx, 0.048, fz, 0.022, 0.018, 0.096, mat_idx=I_BRASS, segments=10)

    # Upholstered deck base (gy = 0.175 -> 0.25)
    make_beveled_box(bm, -2.95, 0.215, -0.80, 3.36, 0.085, 1.06, mat_idx=I_BOUCLE, bevel=0.022, segments=2, uv_scale=0.9)
    make_beveled_box(bm, -4.38, 0.215, -0.16, 0.98, 0.085, 2.30, mat_idx=I_BOUCLE, bevel=0.022, segments=2, uv_scale=0.9)

    # 3 individual plush seat cushions across sofa span (top = 0.430m! Front rim z = -0.30, back z = -1.22)
    for sx in (-3.28, -2.28):
        make_beveled_box(bm, sx, 0.342, -0.76, 0.96, 0.176, 0.92, mat_idx=I_BOUCLE, bevel=0.045, segments=3, uv_scale=1.1)
    # Left chaise continuous deep cushion (x = -4.35, z = -1.22..+0.92)
    make_beveled_box(bm, -4.32, 0.342, -0.15, 0.98, 0.176, 2.12, mat_idx=I_BOUCLE, bevel=0.045, segments=3, uv_scale=1.1)

    # Sculpted Track Armrests & Back Frame
    make_beveled_box(bm, -4.88, 0.40, -0.20, 0.22, 0.48, 2.26, mat_idx=I_BOUCLE, bevel=0.04, segments=3, uv_scale=1.0)
    make_beveled_box(bm, -1.66, 0.40, -0.82, 0.24, 0.48, 1.06, mat_idx=I_BOUCLE, bevel=0.04, segments=3, uv_scale=1.0)
    make_beveled_box(bm, -3.26, 0.47, -1.33, 3.44, 0.62, 0.22, mat_idx=I_BOUCLE, bevel=0.04, segments=3, uv_scale=1.0)

    # Plush Reclined Backrest Cushions (z = -1.11..-0.95, safely behind seated hips at z = -0.66)
    for sx in (-4.32, -3.28, -2.28):
        make_beveled_box(bm, sx, 0.61, -1.10, 0.96, 0.38, 0.22, mat_idx=I_BOUCLE, bevel=0.055, segments=3, rot_x=-0.16, uv_scale=1.2)

    # Tasteful muted coastal-editorial accent pillows tucked neatly at corners (never neon boxes!)
    make_beveled_box(bm, -4.55, 0.56, -0.96, 0.38, 0.34, 0.15, mat_idx=I_TERRA, bevel=0.05, segments=3, rot_y=0.45, rot_x=-0.22)
    make_beveled_box(bm, -3.96, 0.55, -0.98, 0.35, 0.32, 0.14, mat_idx=I_SAGE, bevel=0.05, segments=3, rot_y=0.22, rot_x=-0.18)
    make_beveled_box(bm, -1.88, 0.56, -0.94, 0.38, 0.34, 0.15, mat_idx=I_TERRA, bevel=0.05, segments=3, rot_y=-0.38, rot_x=-0.22)
    finalize_bm("SectionalSofa", bm, mats)

    # ---------- 3. CoffeeTable (-2.75, 0, +0.86) ----------
    bm = bmesh.new()
    # Sculptural twin travertine & fluted walnut architectural drums
    for dx in (-0.42, 0.42):
        make_cylinder(bm, -2.75 + dx, 0.165, 0.86, 0.21, 0.22, 0.33, mat_idx=I_TRAV, segments=22, uv_scale=1.1)
    # Recessed walnut stretcher frame
    make_beveled_box(bm, -2.75, 0.29, 0.86, 1.32, 0.055, 0.42, mat_idx=I_WALNUT, bevel=0.012, segments=2)
    # Chamfered honed Calacatta marble top (top at gy = 0.385m)
    make_beveled_box(bm, -2.75, 0.356, 0.86, 1.64, 0.058, 0.80, mat_idx=I_MARBLE, bevel=0.018, segments=3, uv_scale=0.6)
    # Art books + travertine candle tray + matte ceramic espresso saucer
    make_beveled_box(bm, -3.14, 0.402, 0.84, 0.30, 0.032, 0.22, mat_idx=I_SLATE, bevel=0.005, segments=1, rot_y=0.14)
    make_beveled_box(bm, -3.13, 0.428, 0.85, 0.27, 0.022, 0.19, mat_idx=I_SHEET, bevel=0.004, segments=1, rot_y=0.06)
    make_cylinder(bm, -2.55, 0.394, 0.85, 0.16, 0.15, 0.018, mat_idx=I_WALNUT, segments=20)
    make_cylinder(bm, -2.59, 0.438, 0.84, 0.042, 0.040, 0.072, mat_idx=I_BRASS, segments=14)
    make_cylinder(bm, -2.59, 0.476, 0.84, 0.016, 0.010, 0.018, mat_idx=I_LED, segments=10)
    make_cylinder(bm, -2.47, 0.422, 0.89, 0.032, 0.026, 0.042, mat_idx=I_SHEET, segments=12)
    finalize_bm("CoffeeTable", bm, mats)

    # ---------- 4. KingBed (-4.45, 0, -4.95) ----------
    bm = bmesh.new()
    # Brass corner feet + walnut architectural platform deck
    for bx in (-5.92, -2.98):
        for bz in (-6.18, -3.72):
            make_cylinder(bm, bx, 0.048, bz, 0.025, 0.020, 0.096, mat_idx=I_BRASS, segments=10)
    make_beveled_box(bm, -4.45, 0.21, -4.95, 3.16, 0.25, 2.58, mat_idx=I_WALNUT, bevel=0.02, segments=2, uv_scale=0.55)
    # Channel-tufted headboard (12 plush vertical flutes) + subtle warm LED cove top wash
    make_beveled_box(bm, -4.45, 0.72, -6.38, 3.40, 1.38, 0.10, mat_idx=I_WALNUT, bevel=0.018, segments=2)
    for fi in range(12):
        fx = -4.45 - 1.54 + fi * 0.28
        make_beveled_box(bm, fx, 0.84, -6.28, 0.265, 1.08, 0.11, mat_idx=I_BOUCLE, bevel=0.035, segments=2, uv_scale=1.2)
    make_beveled_box(bm, -4.45, 1.43, -6.35, 3.24, 0.04, 0.05, mat_idx=I_LED, bevel=0.008, segments=1)
    # Deep white tufted mattress + quilted charcoal-navy linen duvet + terracotta bed runner
    make_beveled_box(bm, -4.45, 0.47, -4.95, 2.86, 0.27, 2.26, mat_idx=I_SHEET, bevel=0.04, segments=3, uv_scale=0.8)
    make_beveled_box(bm, -4.45, 0.495, -4.52, 2.92, 0.27, 1.48, mat_idx=I_DUVET, bevel=0.05, segments=3, uv_scale=0.9)
    make_beveled_box(bm, -4.45, 0.515, -4.02, 2.95, 0.24, 0.42, mat_idx=I_TERRA, bevel=0.035, segments=2, uv_scale=1.1)
    # Crisp European + King pillows propped against headboard
    for px in (-5.10, -3.80):
        make_beveled_box(bm, px, 0.72, -5.98, 0.68, 0.42, 0.18, mat_idx=I_SHEET, bevel=0.05, segments=3, rot_x=-0.34)
        make_beveled_box(bm, px, 0.65, -5.78, 0.58, 0.34, 0.16, mat_idx=I_DUVET, bevel=0.045, segments=3, rot_x=-0.38)
    finalize_bm("KingBed", bm, mats)

    # ---------- 5. WardrobeMirror (-6.60, 0, -2.35) ----------
    bm = bmesh.new()
    make_beveled_box(bm, -6.64, 1.12, -2.35, 0.04, 2.18, 1.16, mat_idx=I_LED, bevel=0.008, segments=1)
    make_beveled_box(bm, -6.60, 1.12, -2.35, 0.075, 2.14, 1.10, mat_idx=I_BRASS, bevel=0.015, segments=2)
    make_beveled_box(bm, -6.565, 1.12, -2.35, 0.025, 2.00, 0.96, mat_idx=I_MIRROR, bevel=0.005, segments=1)
    finalize_bm("WardrobeMirror", bm, mats)

    # ---------- 6. WetBarIsland (3.85, 0, -1.15) ----------
    bm = bmesh.new()
    # Brass recessed toe-kick + under-cabinet cove glow
    make_beveled_box(bm, 3.88, 0.04, -1.15, 1.14, 0.08, 3.10, mat_idx=I_SLATE, bevel=0.01, segments=1)
    make_beveled_box(bm, 3.24, 0.06, -1.15, 0.04, 0.04, 3.04, mat_idx=I_LED, bevel=0.006, segments=1)
    # Main walnut cabinetry + architectural vertical tambour flutes along West customer side
    make_beveled_box(bm, 3.85, 0.52, -1.15, 1.24, 0.88, 3.20, mat_idx=I_WALNUT, bevel=0.018, segments=2, uv_scale=0.55)
    for zi in range(28):
        fz = -2.68 + zi * 0.112
        make_cylinder(bm, 3.22, 0.52, fz, 0.024, 0.024, 0.86, mat_idx=I_WALNUT, segments=8, uv_scale=0.8)
    # Honed Calacatta waterfall marble countertop (top = 1.04m)
    make_beveled_box(bm, 3.82, 1.00, -1.15, 1.44, 0.082, 3.36, mat_idx=I_MARBLE, bevel=0.02, segments=3, uv_scale=0.5)
    # Commercial Stainless & Brass Dual-Group Espresso Machine (4.06, 1.04, -2.06)
    make_beveled_box(bm, 4.10, 1.21, -2.06, 0.36, 0.34, 0.44, mat_idx=I_STEEL, bevel=0.025, segments=2)
    make_beveled_box(bm, 3.96, 1.08, -2.06, 0.30, 0.055, 0.42, mat_idx=I_SLATE, bevel=0.01, segments=1)
    make_cylinder(bm, 3.90, 1.24, -1.96, 0.036, 0.036, 0.065, mat_idx=I_BRASS, segments=12)
    make_cylinder(bm, 3.90, 1.24, -2.16, 0.036, 0.036, 0.065, mat_idx=I_BRASS, segments=12)
    make_cylinder(bm, 3.81, 1.21, -1.96, 0.010, 0.010, 0.12, mat_idx=I_WALNUT, segments=8, rot_z=math.pi / 2)
    make_cylinder(bm, 3.81, 1.21, -2.16, 0.010, 0.010, 0.12, mat_idx=I_WALNUT, segments=8, rot_z=math.pi / 2)
    make_cylinder(bm, 4.08, 1.40, -1.98, 0.026, 0.032, 0.045, mat_idx=I_SHEET, segments=12)
    make_cylinder(bm, 4.08, 1.40, -2.14, 0.026, 0.032, 0.045, mat_idx=I_SHEET, segments=12)
    # Brushed Stainless Champagne Chiller + Emerald Vintage Bottle + Glasses (3.74, 1.04, -0.42)
    make_cylinder(bm, 3.74, 1.155, -0.42, 0.115, 0.155, 0.23, mat_idx=I_STEEL, segments=18)
    make_cylinder(bm, 3.74, 1.29, -0.42, 0.046, 0.046, 0.22, mat_idx=I_EMERALD, segments=14)
    make_cylinder(bm, 3.74, 1.43, -0.42, 0.018, 0.045, 0.10, mat_idx=I_EMERALD, segments=12)
    make_cylinder(bm, 3.74, 1.49, -0.42, 0.019, 0.017, 0.045, mat_idx=I_BRASS, segments=10)
    for gz in (-0.68, -0.18):
        make_cylinder(bm, 3.45, 1.05, gz, 0.032, 0.028, 0.008, mat_idx=I_BRASS, segments=12)
        make_cylinder(bm, 3.45, 1.105, gz, 0.006, 0.006, 0.105, mat_idx=I_STEEL, segments=8)
        make_cylinder(bm, 3.45, 1.185, gz, 0.022, 0.046, 0.068, mat_idx=I_MARBLE, segments=14)

    # Two Tailored Brass & Boucle Bar Stools (2.86, 0, -1.75 & -0.55)
    for sz in (-1.75, -0.55):
        for lx, lz in [(-0.14, -0.14), (0.14, -0.14), (-0.14, 0.14), (0.14, 0.14)]:
            make_cylinder(bm, 2.86 + lx, 0.33, sz + lz, 0.015, 0.019, 0.66, mat_idx=I_BRASS, segments=10,
                          rot_z=-lx * 0.14, rot_x=lz * 0.14)
        make_cylinder(bm, 2.86, 0.24, sz, 0.165, 0.165, 0.016, mat_idx=I_BRASS, segments=18)
        make_cylinder(bm, 2.86, 0.675, sz, 0.21, 0.20, 0.065, mat_idx=I_BOUCLE, segments=20, uv_scale=1.8)
        make_beveled_box(bm, 2.70, 0.77, sz, 0.055, 0.15, 0.32, mat_idx=I_BOUCLE, bevel=0.02, segments=2, uv_scale=1.6)
    finalize_bm("WetBarIsland", bm, mats)

    # ---------- 7. TrophyCabinet (3.75, 0, -6.32) — preserves shelf Y = 0.76 & 1.53 (world 1.48 & 2.25) ----------
    bm = bmesh.new()
    # Lower fluted credenza (0.0 -> 0.68)
    make_beveled_box(bm, 3.75, 0.34, -6.18, 4.46, 0.68, 0.56, mat_idx=I_WALNUT, bevel=0.018, segments=2, uv_scale=0.5)
    # Recessed walnut back paneling + side piers (0.68 -> 2.42)
    make_beveled_box(bm, 3.75, 1.56, -6.48, 4.46, 1.76, 0.12, mat_idx=I_WALNUT, bevel=0.015, segments=2, uv_scale=0.5)
    for px in (1.56, 3.75, 5.94):
        make_beveled_box(bm, px, 1.56, -6.22, 0.10, 1.76, 0.48, mat_idx=I_WALNUT, bevel=0.015, segments=2)
    # Floating gallery shelves (exact local Y: 0.76 and 1.53 -> world Y 1.48 and 2.25!)
    make_beveled_box(bm, 3.75, 0.735, -6.16, 4.28, 0.052, 0.48, mat_idx=I_MARBLE, bevel=0.012, segments=2, uv_scale=0.6)
    make_beveled_box(bm, 3.75, 1.505, -6.16, 4.28, 0.052, 0.48, mat_idx=I_MARBLE, bevel=0.012, segments=2, uv_scale=0.6)
    # Upper cornice + warm gallery LED strip
    make_beveled_box(bm, 3.75, 2.40, -6.16, 4.48, 0.10, 0.54, mat_idx=I_WALNUT, bevel=0.016, segments=2)
    make_beveled_box(bm, 3.75, 2.34, -5.98, 4.18, 0.032, 0.06, mat_idx=I_LED, bevel=0.006, segments=1)
    finalize_bm("TrophyCabinet", bm, mats)

    # ---------- 8. WestTerraceLounge (Tier 1) & TerraceSpa (Tier 2/3) ----------
    bm_lounge = bmesh.new()
    make_beveled_box(bm_lounge, -4.35, 0.12, 5.35, 1.04, 0.14, 1.92, mat_idx=I_WALNUT, bevel=0.02, segments=2, uv_scale=0.7)
    make_beveled_box(bm_lounge, -4.35, 0.27, 5.35, 0.94, 0.16, 1.82, mat_idx=I_BOUCLE, bevel=0.035, segments=2, uv_scale=1.0)
    make_beveled_box(bm_lounge, -4.35, 0.44, 6.02, 0.90, 0.22, 0.44, mat_idx=I_BOUCLE, bevel=0.04, segments=2, rot_x=0.42)
    finalize_bm("WestTerraceLounge", bm_lounge, mats)

    bm_spa = bmesh.new()
    make_beveled_box(bm_spa, -4.35, 0.30, 5.35, 2.88, 0.60, 2.28, mat_idx=I_TRAV, bevel=0.035, segments=3, uv_scale=0.6)
    make_beveled_box(bm_spa, -4.35, 0.585, 5.35, 2.44, 0.04, 1.84, mat_idx=I_SPA, bevel=0.01, segments=1)
    make_beveled_box(bm_spa, -2.78, 0.16, 5.35, 0.28, 0.30, 1.35, mat_idx=I_WALNUT, bevel=0.015, segments=2)
    finalize_bm("TerraceSpa", bm_spa, mats)

    export_model_bundle("loft", OUT_LOFT)


if __name__ == "__main__":
    try:
        build_bistro_dinner_set()
        build_home_loft_furniture()
    finally:
        shutil.rmtree(TMP_DIR, ignore_errors=True)
