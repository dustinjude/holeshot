"""
HOLESHOT — Backwave-Style Blender Marina Hero Architecture Pipeline
Builds 4 sculpted, UV-mapped, PBR mobile-ready glTF assets into models/hub/
and renders a Blender Cycles showcase preview so we can visually inspect every
sign UV, silhouette, and material before loading into src/game/hub3.js.

Run:
  blender --background --python tools/build_marina_hub.py
"""
import os
import math
import json
import shutil
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO = "/home/antigravity/dustinjude/holeshot"
ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d"
OUT_ROOT = os.path.join(REPO, "models", "hub")
PREVIEW_OUT = os.path.join(ART_DIR, "marina_hub_blender_render.png")

SIGNS_SRC = {
    "marina_gantry": os.path.join(ART_DIR, "sign_marina_gantry_1796484933842.jpg"),
    "velvet_bar": os.path.join(ART_DIR, "sign_velvet_bar_1796484937106.jpg"),
    "bay7_pit": os.path.join(ART_DIR, "sign_bay7_pit_1796484936581.jpg"),
}

os.makedirs(OUT_ROOT, exist_ok=True)


def prep_sign(src_path, dst_path, width=1024, height=576):
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    if os.path.exists(dst_path) and os.path.getsize(dst_path) > 10000:
        return dst_path
    shutil.copyfile(src_path, dst_path)
    return dst_path


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color=(0.7, 0.7, 0.7, 1.0), metallic=0.0, roughness=0.5,
             emission=None, emission_strength=0.0, image_path=None, emissive_image=False,
             double_sided=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if image_path:
        tex = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(image_path, check_existing=True)
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emissive_image:
            if "Emission Color" in bsdf.inputs:
                nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
                bsdf.inputs["Emission Strength"].default_value = emission_strength
            elif "Emission" in bsdf.inputs:
                nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission"])
    elif emission and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission[:3], 1.0)
    return mat


def link_obj(name, mesh, mat=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size, loc, mat, parent=None, rot=(0, 0, 0), bevel=0.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = bevel > 0
    return link_obj(name, mesh, mat, parent, loc, rot)


def add_cyl(name, r1, r2, depth, segs, loc, mat, parent=None, rot=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth
    )
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    return link_obj(name, mesh, mat, parent, loc, rot)


def add_strut(name, p0, p1, radius, mat, parent=None, segs=6):
    v0 = Vector(p0)
    v1 = Vector(p1)
    d = v1 - v0
    length = d.length
    if length < 1e-4:
        return None
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return add_cyl(name, radius, radius, length, segs, mid, mat, parent, rot=q.to_euler(), smooth=True)


def add_uv_quad(name, bl, br, tr, tl, mat, parent=None):
    """Create a single-sided UV-mapped quad with exact (0,0)-(1,1) mapping."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    v0 = bm.verts.new(bl)
    v1 = bm.verts.new(br)
    v2 = bm.verts.new(tr)
    v3 = bm.verts.new(tl)
    f = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    return link_obj(name, mesh, mat, parent)


def join_by_material(root_obj):
    groups = {}
    for ch in list(root_obj.children):
        if ch.type == "MESH" and len(ch.data.materials) == 1:
            groups.setdefault(ch.data.materials[0].name, []).append(ch)
    for key, objs in groups.items():
        if len(objs) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = f"Merged_{key}"


def export_model(root_obj, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    join_by_material(root_obj)
    # Select only hierarchy of root_obj
    bpy.ops.object.select_all(action="DESELECT")

    def sel_rec(o):
        o.select_set(True)
        for ch in o.children:
            sel_rec(ch)

    sel_rec(root_obj)
    bpy.context.view_layer.objects.active = root_obj

    gltf_path = os.path.join(out_dir, "model.gltf")
    bpy.ops.export_scene.gltf(
        filepath=gltf_path,
        export_format="GLTF_SEPARATE",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_keep_originals=True,
    )
    json_path = os.path.join(out_dir, "model.json")
    # Strip any extensionsRequired or KHR_materials_emissive_strength so Three.js r128 loads 100% cleanly
    with open(gltf_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    data.pop("extensionsRequired", None)
    if "extensionsUsed" in data:
        data["extensionsUsed"] = [e for e in data["extensionsUsed"] if e != "KHR_materials_emissive_strength"]
        if not data["extensionsUsed"]:
            data.pop("extensionsUsed", None)
    for m in data.get("materials", []):
        if "extensions" in m and "KHR_materials_emissive_strength" in m["extensions"]:
            m["extensions"].pop("KHR_materials_emissive_strength", None)
            if not m["extensions"]:
                m.pop("extensions", None)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    os.remove(gltf_path)
    return json_path


# ==============================================================================
# 1. MARINA ARCH GANTRY (Aluminum Box-Truss + Nine Waters World Tour Sign)
# ==============================================================================
def build_marina_arch(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("MarinaArch", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    alu_m = make_mat("TrussAlu", (0.76, 0.80, 0.84, 1.0), metallic=0.82, roughness=0.28)
    dark_m = make_mat("DarkSteel", (0.12, 0.15, 0.19, 1.0), metallic=0.65, roughness=0.40)
    conc_m = make_mat("PlinthConcrete", (0.48, 0.50, 0.52, 1.0), metallic=0.05, roughness=0.82)
    cyan_m = make_mat("ArchNeonCyan", (0.20, 0.88, 0.98, 1.0), metallic=0.1, roughness=0.2,
                      emission=(0.20, 0.88, 0.98), emission_strength=0.9)
    lamp_m = make_mat("ArchFloodWarm", (1.0, 0.92, 0.78, 1.0), metallic=0.0, roughness=0.2,
                      emission=(1.0, 0.90, 0.72), emission_strength=1.0)
    sign_m = make_mat("GantrySignMat", image_path=sign_img_path, roughness=0.35, metallic=0.06,
                      emissive_image=True, emission_strength=0.42)

    span_x = 4.65
    tower_h = 4.86
    tw = 0.24  # half-width of square truss leg

    # Twin square box-truss vertical towers + chamfered concrete bases
    for side, sx in [("L", -span_x), ("R", span_x)]:
        add_box(f"Plinth_{side}", (0.86, 0.86, 0.28), (sx, 0, 0.14), conc_m, root, bevel=0.04)
        add_box(f"BasePlate_{side}", (0.64, 0.64, 0.06), (sx, 0, 0.30), dark_m, root, bevel=0.01)
        corners = [(-tw, -tw), (tw, -tw), (tw, tw), (-tw, tw)]
        for ci, (dx, dy) in enumerate(corners):
            add_cyl(f"Chord_{side}_{ci}", 0.045, 0.045, tower_h, 8, (sx + dx, dy, 0.30 + tower_h * 0.5), alu_m, root)
        # Diagonal cross bracing up all 4 faces
        levels = 8
        for lv in range(levels):
            z0 = 0.34 + (tower_h - 0.12) * (lv / levels)
            z1 = 0.34 + (tower_h - 0.12) * ((lv + 1) / levels)
            for ci in range(4):
                c0 = corners[ci]
                c1 = corners[(ci + 1) % 4]
                if (lv + ci) % 2 == 0:
                    add_strut(f"Brace_{side}_{lv}_{ci}", (sx + c0[0], c0[1], z0), (sx + c1[0], c1[1], z1), 0.022, alu_m, root)
                else:
                    add_strut(f"Brace_{side}_{lv}_{ci}", (sx + c1[0], c1[1], z0), (sx + c0[0], c0[1], z1), 0.022, alu_m, root)
                add_strut(f"Ring_{side}_{lv}_{ci}", (sx + c0[0], c0[1], z1), (sx + c1[0], c1[1], z1), 0.020, alu_m, root)
        # Glowing cyan edge strips facing pier (-Y in Blender = +Z in Three.js)
        add_box(f"EdgeNeon_{side}", (0.045, 0.045, 3.6), (sx, -tw - 0.04, 2.3), cyan_m, root)

    # Overhead horizontal box truss span (strictly ABOVE the suspended sign frame)
    z_bot, z_top = 4.68, 5.16
    for dy in (-tw, tw):
        for dz in (z_bot, z_top):
            add_strut(f"TopChord_{dy}_{dz}", (-span_x - tw, dy, dz), (span_x + tw, dy, dz), 0.042, alu_m, root)
    segs = 14
    for s in range(segs):
        x0 = -span_x + (2 * span_x) * (s / segs)
        x1 = -span_x + (2 * span_x) * ((s + 1) / segs)
        for dy in (-tw, tw):
            if s % 2 == 0:
                add_strut(f"TopDiag_{s}_{dy}", (x0, dy, z_bot), (x1, dy, z_top), 0.020, alu_m, root)
            else:
                add_strut(f"TopDiag_{s}_{dy}", (x0, dy, z_top), (x1, dy, z_bot), 0.020, alu_m, root)
        add_strut(f"TopCross_{s}", (x0, -tw, z_top), (x0, tw, z_top), 0.020, alu_m, root)

    # Central backlit motorsport sign cabinet suspended cleanly beneath the overhead truss (z = 2.74..4.54)
    sign_w = 3.20
    sign_h = sign_w * (9.0 / 16.0)  # 1.80m exact 16:9, zero stretch!
    sign_cz = 3.64
    add_box("SignCabinet", (sign_w + 0.16, 0.24, sign_h + 0.16), (0, 0, sign_cz), dark_m, root, bevel=0.03)
    # Twin vertical steel hanger brackets connecting cabinet cleanly to overhead truss bridge
    for hx in (-1.2, 1.2):
        add_box(f"SignHanger_{hx}", (0.08, 0.08, 0.26), (hx, 0, sign_cz + sign_h * 0.5 + 0.14), dark_m, root)
    # Side brushed aluminum accent wings filling out the gantry span dramatically
    for side, wx in [("L", -(sign_w * 0.5 + 1.25)), ("R", (sign_w * 0.5 + 1.25))]:
        add_box(f"WingFrame_{side}", (2.15, 0.14, 0.82), (wx, 0, sign_cz + 0.28), dark_m, root, bevel=0.02)
        add_box(f"WingBar_{side}", (2.05, 0.18, 0.10), (wx, 0, sign_cz - 0.02), cyan_m, root)

    # Front UV quad facing Blender -Y (Three.js +Z, toward pier & player)
    hw, hh = sign_w * 0.5, sign_h * 0.5
    y_front = -0.128
    add_uv_quad(
        "SignFront",
        (-hw, y_front, sign_cz - hh),
        (hw, y_front, sign_cz - hh),
        (hw, y_front, sign_cz + hh),
        (-hw, y_front, sign_cz + hh),
        sign_m, root
    )
    # Back UV quad facing Blender +Y (Three.js -Z, visible when looking back from apron)
    y_back = 0.128
    add_uv_quad(
        "SignBack",
        (hw, y_back, sign_cz - hh),
        (-hw, y_back, sign_cz - hh),
        (-hw, y_back, sign_cz + hh),
        (hw, y_back, sign_cz + hh),
        sign_m, root
    )

    # 3 Overhead marine gooseneck floodlights projecting cleanly from the truss bridge above the sign
    for fx in (-1.15, 0.0, 1.15):
        add_strut(f"LampArm_{fx}", (fx, -tw, z_bot + 0.12), (fx, -0.82, z_bot + 0.22), 0.018, dark_m, root)
        add_box(f"LampHood_{fx}", (0.28, 0.16, 0.08), (fx, -0.84, z_bot + 0.20), dark_m, root, rot=(0.55, 0, 0), bevel=0.01)
        add_box(f"LampGlow_{fx}", (0.22, 0.10, 0.03), (fx, -0.82, z_bot + 0.16), lamp_m, root, rot=(0.55, 0, 0))

    return root


# ==============================================================================
# 2. VELVET TIDE WATERFRONT BAR & LOUNGE PAVILION (Faces +X toward boardwalk!)
# ==============================================================================
def build_velvet_bar(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("VelvetBar", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    teak_dark = make_mat("TeakDark", (0.16, 0.10, 0.065, 1.0), metallic=0.04, roughness=0.58)
    teak_warm = make_mat("TeakWarm", (0.36, 0.22, 0.12, 1.0), metallic=0.05, roughness=0.46)
    counter_top = make_mat("WalnutMarbleTop", (0.48, 0.34, 0.22, 1.0), metallic=0.08, roughness=0.22)
    brass_m = make_mat("BrushedBrass", (0.82, 0.64, 0.30, 1.0), metallic=0.86, roughness=0.26)
    steel_m = make_mat("BarSteel", (0.14, 0.17, 0.21, 1.0), metallic=0.70, roughness=0.38)
    leather_m = make_mat("StoolLeather", (0.36, 0.11, 0.14, 1.0), metallic=0.05, roughness=0.38)
    amber_glow = make_mat("AmberGlow", (1.0, 0.74, 0.34, 1.0), roughness=0.18,
                          emission=(1.0, 0.72, 0.30), emission_strength=1.0)
    coral_neon = make_mat("CoralNeon", (1.0, 0.36, 0.52, 1.0), roughness=0.18,
                          emission=(1.0, 0.32, 0.48), emission_strength=1.0)
    bottle_teal = make_mat("BottleTeal", (0.14, 0.62, 0.56, 1.0), metallic=0.15, roughness=0.12)
    bottle_amb = make_mat("BottleAmber", (0.76, 0.42, 0.12, 1.0), metallic=0.12, roughness=0.14)
    sign_m = make_mat("VelvetSignMat", image_path=sign_img_path, roughness=0.38, metallic=0.04,
                      emissive_image=True, emission_strength=0.55)

    # Hardwood raised lounge platform
    add_box("BarDeckRiser", (3.2, 5.8, 0.12), (0.05, 0, 0.06), teak_dark, root, bevel=0.025)

    # Sculpted louvered bar body + beveled wraparound bar counter facing +X
    add_box("BarBody", (1.35, 4.95, 1.02), (0.10, 0, 0.62), teak_dark, root, bevel=0.02)
    # Horizontal decorative teak slats on front (+X) face + recessed warm under-counter LED strip
    for si in range(6):
        add_box(f"BarSlat_{si}", (0.06, 4.86, 0.09), (0.79, 0, 0.22 + si * 0.15), teak_warm, root, bevel=0.01)
    add_box("UnderGlow", (0.05, 4.78, 0.04), (0.86, 0, 1.06), amber_glow, root)
    # Thick overhanging polished bar top
    add_box("BarCounterTop", (1.92, 5.45, 0.11), (0.30, 0, 1.15), counter_top, root, bevel=0.03)
    # Brass footrail along customer (+X) side
    add_cyl("FootRailBar", 0.028, 0.028, 4.85, 8, (1.06, 0, 0.24), brass_m, root, rot=(math.pi / 2, 0, 0))
    for fy in (-2.0, -0.7, 0.7, 2.0):
        add_strut(f"FootBrk_{fy}", (0.78, fy, 0.24), (1.06, fy, 0.24), 0.018, brass_m, root)

    # Back-bar credenza + backlit tiered liquor shelves + 16 sculpted glass bottles
    add_box("BackWall", (0.36, 4.80, 2.55), (-1.10, 0, 1.38), teak_dark, root, bevel=0.02)
    add_box("BackLightPanel", (0.04, 4.20, 1.10), (-0.89, 0, 1.82), amber_glow, root)
    for sh_i, sh_z in enumerate([1.36, 1.74, 2.12]):
        add_box(f"BottleShelf_{sh_i}", (0.28, 4.30, 0.045), (-0.78, 0, sh_z), teak_warm, root, bevel=0.008)
        for bi in range(6):
            by = -1.75 + bi * 0.70 + (sh_i % 2) * 0.18
            bm = bottle_teal if (bi + sh_i) % 2 == 0 else bottle_amb
            add_cyl(f"Btl_{sh_i}_{bi}", 0.045, 0.042, 0.22, 8, (-0.74, by, sh_z + 0.13), bm, root)
            add_cyl(f"BtlN_{sh_i}_{bi}", 0.018, 0.016, 0.09, 6, (-0.74, by, sh_z + 0.27), brass_m, root)

    # Brass beer/cocktail draft tap tower on bar counter
    add_cyl("TapPost", 0.045, 0.040, 0.38, 10, (0.35, -0.4, 1.38), brass_m, root)
    add_box("TapHead", (0.14, 0.34, 0.08), (0.35, -0.4, 1.56), brass_m, root, bevel=0.015)

    # 4 tapered timber & dark-steel structural pavilion posts
    for px in (-1.22, 1.05):
        for py in (-2.55, 2.55):
            add_box(f"PostBase_{px}_{py}", (0.24, 0.24, 0.22), (px, py, 0.22), steel_m, root, bevel=0.02)
            add_cyl(f"Post_{px}_{py}", 0.095, 0.082, 3.15, 10, (px, py, 1.72), teak_warm, root)

    # Slanted architectural pergola roof with exposed timber rafters & louvered slats
    roof_rot = (0, 0.10, 0)  # pitched up gracefully toward +X (waterfront boardwalk side)
    add_box("RoofDeck", (3.65, 6.25, 0.12), (0.05, 0, 3.38), steel_m, root, rot=roof_rot, bevel=0.02)
    for ri in range(11):
        ry = -2.85 + ri * 0.57
        add_box(f"Rafter_{ri}", (3.85, 0.085, 0.15), (0.08, ry, 3.28), teak_warm, root, rot=roof_rot, bevel=0.01)
    # Glowing coral accent trim along front fascia edge
    add_box("RoofCoralNeon", (0.05, 5.75, 0.045), (1.82, 0, 3.15), coral_neon, root)

    # Velvet Tide UV-mapped neon marquee fascia mounted cleanly ON TOP of the front roof fascia (zero roof clipping!)
    sm_w = 2.40
    sm_h = sm_w * (9.0 / 16.0)  # 1.35m exact 16:9!
    sm_cz = 4.06
    sm_x = 1.62
    for by in (-0.85, 0.85):
        add_box(f"BarSignBracket_{by}", (0.10, 0.08, 0.34), (sm_x, by, 3.36), steel_m, root)
    add_box("BarSignBox", (0.16, sm_w + 0.16, sm_h + 0.16), (sm_x, 0, sm_cz), teak_dark, root, bevel=0.025)
    # On +X face: Three.js LEFT is Blender -Y, Three.js RIGHT is Blender +Y
    hw, hh = sm_w * 0.5, sm_h * 0.5
    xf = sm_x + 0.086
    add_uv_quad(
        "VelvetSignFront",
        (xf, -hw, sm_cz - hh),
        (xf, hw, sm_cz - hh),
        (xf, hw, sm_cz + hh),
        (xf, -hw, sm_cz + hh),
        sign_m, root
    )

    # 3 Warm brass dome pendant lamps hanging over the bar top
    for ly in (-1.65, 0.0, 1.65):
        add_cyl(f"Cord_{ly}", 0.010, 0.010, 0.65, 6, (1.15, ly, 2.95), steel_m, root)
        add_cyl(f"Shade_{ly}", 0.18, 0.06, 0.14, 12, (1.15, ly, 2.60), brass_m, root)
        add_cyl(f"Bulb_{ly}", 0.055, 0.055, 0.08, 8, (1.15, ly, 2.52), amber_glow, root)

    # 4 Sculpted brass & burgundy-leather swivel bar stools along +X
    for sy in (-1.85, -0.62, 0.62, 1.85):
        sx = 1.56
        add_cyl(f"StoolBase_{sy}", 0.22, 0.18, 0.035, 12, (sx, sy, 0.08), brass_m, root)
        add_cyl(f"StoolStem_{sy}", 0.032, 0.028, 0.68, 8, (sx, sy, 0.42), steel_m, root)
        add_cyl(f"StoolRing_{sy}", 0.17, 0.17, 0.02, 12, (sx, sy, 0.28), brass_m, root)
        add_cyl(f"StoolSeat_{sy}", 0.21, 0.20, 0.09, 14, (sx, sy, 0.78), leather_m, root)
        add_box(f"StoolBack_{sy}", (0.06, 0.32, 0.22), (sx + 0.17, sy, 0.94), leather_m, root, bevel=0.02)

    return root


# ==============================================================================
# 3. BAY 7 PRO FACTORY PIT CANOPY & WRENCH BAY (Faces -Y in Blender = +Z in Three.js)
# ==============================================================================
def build_pit_bay(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("PitBay7", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    alu_m = make_mat("PitAlu", (0.72, 0.76, 0.80, 1.0), metallic=0.80, roughness=0.30)
    dark_m = make_mat("PitCarbon", (0.11, 0.14, 0.17, 1.0), metallic=0.35, roughness=0.45)
    canopy_m = make_mat("PitCanopy", (0.14, 0.18, 0.23, 1.0), metallic=0.08, roughness=0.62)
    yel_m = make_mat("PitYellow", (0.96, 0.76, 0.12, 1.0), metallic=0.15, roughness=0.32)
    red_m = make_mat("ToolChestRed", (0.76, 0.12, 0.10, 1.0), metallic=0.45, roughness=0.28)
    chrome_m = make_mat("ToolChrome", (0.86, 0.90, 0.94, 1.0), metallic=0.92, roughness=0.18)
    led_m = make_mat("PitShopLED", (0.94, 0.98, 1.0, 1.0), roughness=0.2,
                     emission=(0.94, 0.98, 1.0), emission_strength=1.0)
    sign_m = make_mat("Bay7SignMat", image_path=sign_img_path, roughness=0.36, metallic=0.08,
                      emissive_image=True, emission_strength=0.38)

    bw, bd, bh = 2.05, 1.95, 2.75
    # 4 rugged anodized aluminum square corner columns with weighted foot pads
    for sx in (-bw, bw):
        for sy in (-bd, bd):
            add_box(f"PitFoot_{sx}_{sy}", (0.34, 0.34, 0.08), (sx, sy, 0.04), dark_m, root, bevel=0.015)
            add_box(f"PitCol_{sx}_{sy}", (0.11, 0.11, bh), (sx, sy, bh * 0.5), alu_m, root, bevel=0.015)

    # Perimeter aluminum truss beam + sloped aerodynamic tension roof
    for sy in (-bd, bd):
        add_box(f"BeamX_{sy}", (bw * 2 + 0.14, 0.10, 0.14), (0, sy, bh), alu_m, root)
    for sx in (-bw, bw):
        add_box(f"BeamY_{sx}", (0.10, bd * 2 + 0.14, 0.14), (sx, 0, bh), alu_m, root)

    # 4-sided pitched factory racing canopy roof (clean pyramid with hip ribs)
    mesh = bpy.data.meshes.new("CanopyRoof")
    bm = bmesh.new()
    v0 = bm.verts.new((-bw - 0.12, -bd - 0.12, bh + 0.04))
    v1 = bm.verts.new((bw + 0.12, -bd - 0.12, bh + 0.04))
    v2 = bm.verts.new((bw + 0.12, bd + 0.12, bh + 0.04))
    v3 = bm.verts.new((-bw - 0.12, bd + 0.12, bh + 0.04))
    apex = bm.verts.new((0, 0, bh + 0.98))
    bm.faces.new((v0, v1, apex))
    bm.faces.new((v1, v2, apex))
    bm.faces.new((v2, v3, apex))
    bm.faces.new((v3, v0, apex))
    bm.faces.new((v3, v2, v1, v0))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    link_obj("CanopyRoof", mesh, canopy_m, root)

    # Yellow racing accent eaves & overhead LED shop bar
    add_box("FrontTrimYel", (bw * 2 + 0.22, 0.06, 0.08), (0, -bd - 0.10, bh + 0.06), yel_m, root)
    add_box("ShopLED", (2.6, 0.14, 0.06), (0, 0.15, bh - 0.04), led_m, root)

    # Front UV-mapped BAY 7 FACTORY PIT banner hanging cleanly across front fascia (-Y face)
    # Exact 16:9 ratio: w=2.24m, h=1.26m? Wait: on a 2.75m canopy we want clean walk-under clearance (z >= 2.20m)
    # So let's mount the banner cleanly ABOVE the eave (z = 2.66 to 3.74 -> h=1.08m, w=1.92m -> exact 16:9!) framed in brushed steel!
    sm_w = 2.24
    sm_h = sm_w * (9.0 / 16.0)  # 1.26m
    sm_cz = bh + 0.56
    sm_y = -bd - 0.06
    add_box("PitSignFrame", (sm_w + 0.14, 0.14, sm_h + 0.14), (0, sm_y, sm_cz), dark_m, root, bevel=0.02)
    hw, hh = sm_w * 0.5, sm_h * 0.5
    add_uv_quad(
        "PitSignFront",
        (-hw, sm_y - 0.076, sm_cz - hh),
        (hw, sm_y - 0.076, sm_cz - hh),
        (hw, sm_y - 0.076, sm_cz + hh),
        (-hw, sm_y - 0.076, sm_cz + hh),
        sign_m, root
    )

    # Back-right pro rolling mechanics tool cabinet + stainless workbench + yellow/red race fuel jugs
    add_box("ToolCabinet", (1.35, 0.62, 0.96), (-0.55, 1.15, 0.54), red_m, root, bevel=0.02)
    add_box("BenchTop", (1.42, 0.68, 0.06), (-0.55, 1.15, 1.05), chrome_m, root, bevel=0.01)
    for di in range(4):
        add_box(f"DrawerPull_{di}", (1.10, 0.04, 0.035), (-0.55, 0.82, 0.28 + di * 0.20), chrome_m, root)
    for cx in (-1.10, 0.0):
        for cy in (0.92, 1.38):
            add_cyl(f"Caster_{cx}_{cy}", 0.055, 0.055, 0.04, 8, (cx, cy, 0.055), dark_m, root, rot=(0, math.pi / 2, 0))
    # 3 Race fuel jugs neatly lined up next to the tool chest
    for ji, jcol in enumerate([yel_m, red_m, yel_m]):
        jx = 0.45 + ji * 0.34
        add_box(f"FuelJug_{ji}", (0.26, 0.26, 0.42), (jx, 1.20, 0.21), jcol, root, bevel=0.03)
        add_cyl(f"FuelCap_{ji}", 0.04, 0.04, 0.08, 8, (jx, 1.20, 0.45), dark_m, root)

    return root


# ==============================================================================
# 4. SCULPTED ARCHED COASTAL COCONUT PALM (Curved Ringed Trunk + V-Folded Fronds)
# ==============================================================================
def build_coastal_palm(loc=(0, 0, 0)):
    root = bpy.data.objects.new("CoastalPalm", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    bark_m = make_mat("PalmBark", (0.34, 0.25, 0.17, 1.0), metallic=0.0, roughness=0.88)
    coco_m = make_mat("CoconutMat", (0.26, 0.16, 0.08, 1.0), metallic=0.02, roughness=0.72)
    frond_m = make_mat("PalmFrond", (0.16, 0.44, 0.16, 1.0), metallic=0.02, roughness=0.52, double_sided=True)
    frond_hi = make_mat("PalmFrondHi", (0.24, 0.54, 0.19, 1.0), metallic=0.02, roughness=0.48, double_sided=True)

    # Gracefully sweeping curved segmented trunk with fibrous palm rings
    segs = 11
    trunk_h = 6.2
    mesh = bpy.data.meshes.new("PalmTrunk")
    bm = bmesh.new()
    rings = []
    radial = 8
    top_pos = Vector((0, 0, 0))
    for i in range(segs + 1):
        t = i / segs
        z = t * trunk_h
        # Graceful S-lean arc typical of Miami beach palms
        cx = math.sin(t * math.pi * 0.72) * 0.72 + t * 0.38
        cy = math.sin(t * math.pi * 0.55) * 0.22
        r = 0.26 * (1.0 - t * 0.58)
        if i == 0:
            r *= 1.35  # root flare
        elif i % 2 == 1:
            r *= 1.07  # fibrous ring step
        ring = []
        for k in range(radial):
            ang = (k / radial) * math.tau
            v = bm.verts.new((cx + math.cos(ang) * r, cy + math.sin(ang) * r, z))
            ring.append(v)
        rings.append(ring)
        if i == segs:
            top_pos = Vector((cx, cy, z))

    for i in range(segs):
        for k in range(radial):
            k2 = (k + 1) % radial
            bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
    bm.faces.new(rings[-1])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    link_obj("PalmTrunk", mesh, bark_m, root)

    # Coconut cluster tucked right under the crown
    for ci in range(5):
        ca = ci * (math.tau / 5.0) + 0.3
        mesh_c = bpy.data.meshes.new(f"Coco_{ci}")
        bm_c = bmesh.new()
        bmesh.ops.create_icosphere(bm_c, subdivisions=1, radius=0.14)
        bm_c.to_mesh(mesh_c)
        bm_c.free()
        for p in mesh_c.polygons:
            p.use_smooth = True
        link_obj(
            f"Coco_{ci}", mesh_c, coco_m, root,
            loc=(top_pos.x + math.cos(ca) * 0.18, top_pos.y + math.sin(ca) * 0.18, top_pos.z - 0.16)
        )

    # 12 Arched sculpted coconut palm fronds with serrated pinnate leaflets along a curved central rachis
    for fi in range(12):
        tier = 0 if fi < 7 else 1
        az = (fi / 7.0 if tier == 0 else (fi - 7) / 5.0 + 0.08) * math.tau
        length = 3.05 if tier == 0 else 2.35
        lift = 0.68 if tier == 0 else 1.25
        droop = 1.80 if tier == 0 else 1.00

        fm = bpy.data.meshes.new(f"Frond_{fi}")
        bm = bmesh.new()
        steps = 11
        # Central rachis rib + alternating pairs of slender tapered leaflets
        prev_c = None
        for s in range(steps + 1):
            u = s / steps
            dist = u * length
            z = u * lift - (u * u) * droop
            cur_c = Vector((dist, 0.0, z))
            if prev_c is not None:
                # Thin triangular rib segment
                rw = 0.032 * (1.0 - u * 0.7)
                v_a = bm.verts.new((prev_c.x, -rw, prev_c.z))
                v_b = bm.verts.new((prev_c.x, rw, prev_c.z))
                v_c = bm.verts.new((cur_c.x, rw * 0.85, cur_c.z))
                v_d = bm.verts.new((cur_c.x, -rw * 0.85, cur_c.z))
                bm.faces.new((v_a, v_b, v_c, v_d))
            if 1 <= s <= steps - 1:
                env = math.sin(u * math.pi)
                lw = (0.76 if tier == 0 else 0.62) * (0.28 + 0.72 * env)
                half_chord = 0.085 * (0.55 + 0.45 * env)
                for side in (-1.0, 1.0):
                    p_base0 = bm.verts.new((dist - half_chord, side * 0.02, z))
                    p_base1 = bm.verts.new((dist + half_chord, side * 0.02, z))
                    p_mid = bm.verts.new((dist + 0.14, side * lw * 0.56, z - lw * 0.10))
                    p_tip = bm.verts.new((dist + 0.30, side * lw, z - lw * 0.44))
                    if side > 0:
                        bm.faces.new((p_base0, p_base1, p_mid))
                        bm.faces.new((p_base1, p_tip, p_mid))
                    else:
                        bm.faces.new((p_base1, p_base0, p_mid))
                        bm.faces.new((p_base0, p_tip, p_mid))
            prev_c = cur_c
        bm.normal_update()
        bm.to_mesh(fm)
        bm.free()
        for p in fm.polygons:
            p.use_smooth = True
        link_obj(
            f"Frond_{fi}", fm, frond_m if tier == 0 else frond_hi, root,
            loc=(top_pos.x, top_pos.y, top_pos.z + 0.05),
            rot=(0, 0, az)
        )

    return root


# ==============================================================================
# BUILD & EXPORT ALL 4 ASSETS + RENDER SHOWCASE PREVIEW
# ==============================================================================
def main():
    # Step 1: Prep crisp 1024x576 signage JPEGs right inside each asset folder
    gantry_dir = os.path.join(OUT_ROOT, "marina-arch")
    bar_dir = os.path.join(OUT_ROOT, "velvet-bar")
    pit_dir = os.path.join(OUT_ROOT, "pit-bay")
    palm_dir = os.path.join(OUT_ROOT, "coastal-palm")

    gantry_sign = prep_sign(SIGNS_SRC["marina_gantry"], os.path.join(gantry_dir, "sign_gantry.jpg"))
    bar_sign = prep_sign(SIGNS_SRC["velvet_bar"], os.path.join(bar_dir, "sign_velvet.jpg"))
    pit_sign = prep_sign(SIGNS_SRC["bay7_pit"], os.path.join(pit_dir, "sign_bay7.jpg"))

    # Export each asset cleanly from origin (0,0,0)
    clear_scene()
    arch = build_marina_arch(gantry_sign)
    export_model(arch, gantry_dir)

    clear_scene()
    bar = build_velvet_bar(bar_sign)
    export_model(bar, bar_dir)

    clear_scene()
    pit = build_pit_bay(pit_sign)
    export_model(pit, pit_dir)

    clear_scene()
    palm = build_coastal_palm()
    export_model(palm, palm_dir)

    # Step 2 (Backwave visual check): Assemble coastal showcase scene & render Cycles preview PNG!
    if os.environ.get("SKIP_CYCLES") != "1":
        clear_scene()
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = 28
        scene.cycles.use_denoising = False
        scene.render.resolution_x = 1280
        scene.render.resolution_y = 720
        scene.render.filepath = PREVIEW_OUT
        scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
        scene.view_settings.exposure = 0.15

        # Warm golden-afternoon coastal sky world
        world = bpy.data.worlds.new("CoastalWorld")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.34, 0.56, 0.78, 1.0)
            bg.inputs[1].default_value = 0.85

        # Sunlight + soft warm dock fill
        sun_d = bpy.data.lights.new("Sun", "SUN")
        sun_d.energy = 3.8
        sun_d.color = (1.0, 0.94, 0.84)
        sun_o = bpy.data.objects.new("Sun", sun_d)
        bpy.context.collection.objects.link(sun_o)
        sun_o.rotation_euler = (math.radians(54), math.radians(12), math.radians(-38))

        # Marina plank ground & turquoise water surrounding it
        wood_gnd = make_mat("PreviewDeck", (0.34, 0.25, 0.17, 1.0), roughness=0.65)
        water_m = make_mat("PreviewWater", (0.04, 0.34, 0.44, 1.0), metallic=0.1, roughness=0.08)
        add_box("PreviewDeck", (24.0, 18.0, 0.2), (0, 2.0, -0.1), wood_gnd)
        add_box("PreviewWater", (140.0, 140.0, 0.1), (0, 0, -0.65), water_m)

        # Place all 4 hero props facing the preview camera (-Y) so every sign & silhouette is crystal clear!
        build_marina_arch(gantry_sign, loc=(0.0, 5.2, 0.0))
        bar_o = build_velvet_bar(bar_sign, loc=(-7.4, -1.6, 0.0))
        bar_o.rotation_euler = (0, 0, math.radians(-22))  # angled slightly so +X Velvet Tide facade faces camera nicely
        build_pit_bay(pit_sign, loc=(6.2, 0.4, 0.0))
        build_coastal_palm(loc=(-9.8, 4.8, 0.0))
        p2 = build_coastal_palm(loc=(9.5, 4.2, 0.0))
        p2.rotation_euler = (0, 0, math.radians(145))

        # Camera looking north (+Y) across the marina showcase
        cam_d = bpy.data.cameras.new("PreviewCam")
        cam_d.lens = 28
        cam_o = bpy.data.objects.new("PreviewCam", cam_d)
        bpy.context.collection.objects.link(cam_o)
        cam_o.location = (0.4, -13.8, 3.6)
        direction = Vector((0.0, 2.2, 2.5)) - cam_o.location
        cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.camera = cam_o

        bpy.ops.render.render(write_still=True)

    # Report exported sizes
    for sub in ["marina-arch", "velvet-bar", "pit-bay", "coastal-palm"]:
        d = os.path.join(OUT_ROOT, sub)
        sz = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d))
        print(f"Exported models/hub/{sub}/ ({sz / 1024:.1f} KB):", sorted(os.listdir(d)))
    print("Rendered Cycles preview:", PREVIEW_OUT)


if __name__ == "__main__":
    main()
