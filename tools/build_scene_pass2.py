"""
HOLESHOT — Backwave-Style Blender Pass 2 Scene Architecture Pipeline
Builds 6 sculpted, UV-mapped, PBR mobile-ready glTF hero assets:
  1. models/hub/sound-stage/     (East Jetty Live Sound Stage + PA stacks + DJ deck)
  2. models/hub/pit-east/        (East Paddock Pro Blue Hospitality Canopy + Tire Rack + Cooler)
  3. models/hub/marina-yacht/    (Lofted Luxury Sport Yacht — shared by 3D Marina & Race Courses!)
  4. models/hub/team-hauler/     (Factory Race Team Semi-Hauler w/ PLATE ONE RACING #40 wrap)
  5. models/hub/miami-skyline/   (Sculpted Art-Deco Miami Bayfront Skyline Cluster)
  6. models/race/finish-gantry/  (Pro Motorsport Floating Race Finish Gantry w/ HOLESHOT FINISH)

And renders a Blender Cycles showcase preview PNG so we visually inspect every UV,
signage crop, silhouette, and material BEFORE loading anything into Three.js.

Run:
  blender --background --python tools/build_scene_pass2.py
"""
import os
import math
import json
import bpy
import bmesh
from mathutils import Vector

REPO = "/home/antigravity/dustinjude/holeshot"
ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d"
HUB_ROOT = os.path.join(REPO, "models", "hub")
RACE_ROOT = os.path.join(REPO, "models", "race")
PREVIEW_OUT = os.path.join(ART_DIR, "pass2_blender_render.png")
PREVIEW_GANTRY_OUT = os.path.join(ART_DIR, "pass2_gantry_skyline_render.png")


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


def add_sphere(name, radius, segs, rings, loc, mat, parent=None, scale=(1, 1, 1)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale != (1, 1, 1):
        bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return link_obj(name, mesh, mat, parent, loc)


def add_torus(name, major_r, minor_r, maj_segs, min_segs, loc, mat, parent=None, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(maj_segs):
        theta = (i / maj_segs) * 2.0 * math.pi
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(min_segs):
            phi = (j / min_segs) * 2.0 * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            ring.append(bm.verts.new((r * ct, r * st, minor_r * sp)))
        rings.append(ring)
    for i in range(maj_segs):
        r0 = rings[i]
        r1 = rings[(i + 1) % maj_segs]
        for j in range(min_segs):
            jn = (j + 1) % min_segs
            bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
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
# 1. EAST JETTY WATERFRONT SOUND STAGE (faces Blender -X = Three.js -X)
# ==============================================================================
def build_sound_stage(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("SoundStage", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    deck_m = make_mat("StageDeck", (0.14, 0.16, 0.20, 1.0), metallic=0.45, roughness=0.42)
    cab_m = make_mat("SpeakerCab", (0.07, 0.08, 0.10, 1.0), metallic=0.18, roughness=0.60)
    cone_m = make_mat("WooferCone", (0.18, 0.21, 0.26, 1.0), metallic=0.35, roughness=0.42)
    alu_m = make_mat("StageTrussAlu", (0.76, 0.80, 0.85, 1.0), metallic=0.84, roughness=0.25)
    chrome_m = make_mat("StageChrome", (0.86, 0.90, 0.94, 1.0), metallic=0.92, roughness=0.14)
    cyan_m = make_mat("StageNeonCyan", (0.18, 0.88, 0.98, 1.0), metallic=0.1, roughness=0.2,
                      emission=(0.18, 0.88, 0.98), emission_strength=1.0)
    coral_m = make_mat("StageNeonCoral", (1.0, 0.30, 0.50, 1.0), metallic=0.1, roughness=0.2,
                       emission=(1.0, 0.28, 0.48), emission_strength=0.95)
    warm_m = make_mat("StageSpotWarm", (1.0, 0.92, 0.78, 1.0), roughness=0.2,
                      emission=(1.0, 0.90, 0.72), emission_strength=1.0)
    sign_m = make_mat("StageBackdropMat", image_path=sign_img_path, roughness=0.32, metallic=0.06,
                      emissive_image=True, emission_strength=0.46)

    # Raised dark brushed aluminum stage riser deck
    add_box("StageDeck", (1.95, 3.80, 0.24), (0.35, 0.0, 0.12), deck_m, root, bevel=0.025)
    add_box("StageFrontLip", (0.06, 3.74, 0.06), (-0.63, 0.0, 0.22), alu_m, root)
    add_box("StageFrontNeon", (0.04, 3.60, 0.055), (-0.64, 0.0, 0.11), cyan_m, root)
    add_box("StageSideNeonL", (1.80, 0.04, 0.05), (0.35, 1.91, 0.11), coral_m, root)
    add_box("StageSideNeonR", (1.80, 0.04, 0.05), (0.35, -1.91, 0.11), coral_m, root)

    # Twin vertical PA speaker line-array stacks flanking the backdrop
    for side, sy in [("L", 1.48), ("R", -1.48)]:
        # Sub-bass floor bin
        add_box(f"Sub_{side}", (0.82, 0.74, 0.86), (0.28, sy, 0.24 + 0.43), cab_m, root, bevel=0.03)
        add_cyl(f"SubCone_{side}", 0.25, 0.21, 0.05, 14, (-0.14, sy, 0.24 + 0.43), cone_m, root, rot=(0, math.pi / 2, 0))
        add_cyl(f"SubDust_{side}", 0.09, 0.09, 0.06, 10, (-0.16, sy, 0.24 + 0.43), cab_m, root, rot=(0, math.pi / 2, 0))
        # Mid-high cabinet stacked cleanly on top
        add_box(f"TopCab_{side}", (0.68, 0.66, 0.76), (0.30, sy, 0.24 + 0.86 + 0.40), cab_m, root, bevel=0.025)
        add_cyl(f"MidCone_{side}", 0.19, 0.16, 0.05, 14, (-0.05, sy, 0.24 + 1.14), cone_m, root, rot=(0, math.pi / 2, 0))
        add_box(f"Horn_{side}", (0.05, 0.34, 0.14), (-0.05, sy, 0.24 + 1.46), cone_m, root)
        # Neon vertical accent bar on outer PA edge
        add_box(f"PaNeon_{side}", (0.04, 0.04, 1.56), (-0.10, sy + (0.35 if sy > 0 else -0.35), 0.24 + 0.82),
                cyan_m if sy > 0 else coral_m, root)

    # Overhead aluminum goalpost truss frame (cleanly above backdrop + spotlights)
    tx = 0.86
    ty = 1.66
    z_top_lo, z_top_hi = 3.28, 3.58
    for side, sy in [("L", ty), ("R", -ty)]:
        for dx in (-0.11, 0.11):
            add_cyl(f"TrussLeg_{side}_{dx}", 0.026, 0.026, 3.36, 7, (tx + dx, sy, 0.24 + 1.68), alu_m, root)
        for lv in range(6):
            z0 = 0.30 + lv * 0.51
            z1 = z0 + 0.51
            add_strut(f"LegBrace_{side}_{lv}", (tx - 0.11, sy, z0), (tx + 0.11, sy, z1), 0.015, alu_m, root)
    # Top horizontal truss span
    for dx in (-0.11, 0.11):
        for dz in (z_top_lo, z_top_hi):
            add_strut(f"TopChord_{dx}_{dz}", (tx + dx, -ty, dz), (tx + dx, ty, dz), 0.026, alu_m, root)
    for s in range(10):
        y0 = -ty + (2 * ty) * (s / 10)
        y1 = -ty + (2 * ty) * ((s + 1) / 10)
        add_strut(f"TopDiagF_{s}", (tx - 0.11, y0, z_top_lo), (tx - 0.11, y1, z_top_hi), 0.015, alu_m, root)
        add_strut(f"TopDiagB_{s}", (tx + 0.11, y0, z_top_hi), (tx + 0.11, y1, z_top_lo), 0.015, alu_m, root)

    # 4 overhead par-can stage spotlights hanging forward from the top truss
    for si, sy in enumerate([-1.15, -0.38, 0.38, 1.15]):
        add_cyl(f"SpotCan_{si}", 0.09, 0.07, 0.22, 10, (tx - 0.24, sy, z_top_lo - 0.12), cab_m, root,
                rot=(0, math.radians(-125), 0))
        lmat = cyan_m if si in (0, 3) else (coral_m if si == 1 else warm_m)
        add_cyl(f"SpotLens_{si}", 0.075, 0.075, 0.03, 10, (tx - 0.32, sy, z_top_lo - 0.18), lmat, root,
                rot=(0, math.radians(-125), 0))

    # Crisp 16:9 EAST JETTY LIVE backlit backdrop panel (strictly BELOW truss bridge, zero clipping!)
    bhw, bhh = 1.24, 0.70
    bcz = 2.16
    bx_frame = 0.78
    add_box("BackdropBezel", (0.10, bhw * 2 + 0.14, bhh * 2 + 0.14), (bx_frame, 0.0, bcz), cab_m, root, bevel=0.02)
    add_box("BackdropTopGlow", (0.04, bhw * 2 + 0.12, 0.04), (bx_frame - 0.06, 0.0, bcz + bhh + 0.07), cyan_m, root)
    add_box("BackdropBotGlow", (0.04, bhw * 2 + 0.12, 0.04), (bx_frame - 0.06, 0.0, bcz - bhh - 0.07), coral_m, root)
    # Twin support bars down to deck
    for sy in (-0.85, 0.85):
        add_cyl(f"BackdropPost_{sy}", 0.028, 0.028, bcz - bhh - 0.24, 8, (bx_frame, sy, 0.24 + (bcz - bhh - 0.24) * 0.5), alu_m, root)
    # UV quad facing -X: viewer's left = +Y, right = -Y
    qx = bx_frame - 0.056
    add_uv_quad(
        "StageBackdropArt",
        (qx, bhw, bcz - bhh),
        (qx, -bhw, bcz - bhh),
        (qx, -bhw, bcz + bhh),
        (qx, bhw, bcz + bhh),
        sign_m, root
    )

    # DJ / Live Performance Mixer Console in center foreground of stage
    add_box("DjPedestal", (0.52, 1.32, 0.92), (-0.16, 0.05, 0.24 + 0.46), cab_m, root, bevel=0.02)
    add_box("DjFrontAccent", (0.03, 1.18, 0.07), (-0.43, 0.05, 0.24 + 0.78), cyan_m, root)
    add_box("DjDeckTop", (0.58, 1.42, 0.07), (-0.16, 0.05, 0.24 + 0.94), deck_m, root, bevel=0.015)
    # Dual CDJ jog wheels + center mixer panel
    for dy in (-0.42, 0.42):
        add_cyl(f"JogWheel_{dy}", 0.16, 0.16, 0.035, 14, (-0.16, 0.05 + dy, 0.24 + 0.99), chrome_m, root)
        add_torus(f"JogRing_{dy}", 0.165, 0.014, 16, 6, (-0.16, 0.05 + dy, 0.24 + 0.99), cyan_m if dy < 0 else coral_m, root)
    add_box("MixerCenter", (0.34, 0.36, 0.04), (-0.16, 0.05, 0.24 + 0.99), cab_m, root)

    # Chrome performance boom microphone stand at (-1.05, -0.72) in Blender (= (-1.05, +0.72) in Three.js)
    mx, my = -1.05, -0.72
    add_cyl("MicBase", 0.20, 0.18, 0.04, 14, (mx, my, 0.02), cab_m, root)
    add_cyl("MicPole", 0.016, 0.014, 1.38, 8, (mx, my, 0.71), chrome_m, root)
    add_strut("MicBoom", (mx + 0.16, my, 1.36), (mx - 0.16, my, 1.48), 0.010, chrome_m, root)
    add_sphere("MicHead", 0.042, 10, 8, (mx - 0.18, my, 1.49), chrome_m, root)

    return root


# ==============================================================================
# 2. EAST PADDOCK PRO HOSPITALITY & TIRE CANOPY (sits at (3.9, 0, -7.0))
# ==============================================================================
def build_pit_east(loc=(0, 0, 0)):
    root = bpy.data.objects.new("PitEast", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    alu_m = make_mat("EastPitAlu", (0.78, 0.82, 0.86, 1.0), metallic=0.84, roughness=0.25)
    blue_m = make_mat("EastCanopyBlue", (0.09, 0.36, 0.74, 1.0), metallic=0.04, roughness=0.68)
    cyan_m = make_mat("EastTrimCyan", (0.16, 0.84, 0.96, 1.0), metallic=0.1, roughness=0.35,
                      emission=(0.14, 0.78, 0.92), emission_strength=0.45)
    white_m = make_mat("EastWhite", (0.92, 0.94, 0.96, 1.0), metallic=0.05, roughness=0.40)
    dark_m = make_mat("EastDarkSteel", (0.12, 0.15, 0.19, 1.0), metallic=0.62, roughness=0.40)
    rubber_m = make_mat("EastTireRubber", (0.08, 0.09, 0.10, 1.0), metallic=0.04, roughness=0.82)
    cooler_m = make_mat("MarineCoolerBlue", (0.11, 0.46, 0.78, 1.0), metallic=0.08, roughness=0.34)
    led_m = make_mat("EastWorkLed", (0.94, 0.98, 1.0, 1.0), roughness=0.2,
                     emission=(0.90, 0.97, 1.0), emission_strength=1.0)

    # 4 anodized aluminum legs + cast-iron base anchor plates
    lx, ly, lh = 1.82, 1.82, 2.60
    for sx in (-lx, lx):
        for sy in (-ly, ly):
            add_box(f"Anchor_{sx}_{sy}", (0.34, 0.34, 0.08), (sx, sy, 0.04), dark_m, root, bevel=0.015)
            add_box(f"Leg_{sx}_{sy}", (0.075, 0.075, lh), (sx, sy, lh * 0.5), alu_m, root, bevel=0.008)

    # Perimeter aluminum truss valance beams & diagonal corner braces
    for sy in (-ly, ly):
        add_box(f"ValX_{sy}", (lx * 2 + 0.12, 0.07, 0.30), (0, sy, 2.52), blue_m, root, bevel=0.01)
        add_box(f"ValTrimX_{sy}", (lx * 2 + 0.14, 0.08, 0.05), (0, sy, 2.38), cyan_m, root)
    for sx in (-lx, lx):
        add_box(f"ValY_{sx}", (0.07, ly * 2 + 0.12, 0.30), (sx, 0, 2.52), blue_m, root, bevel=0.01)
        add_box(f"ValTrimY_{sx}", (0.08, ly * 2 + 0.14, 0.05), (sx, 0, 2.38), cyan_m, root)

    # Sculpted pyramidal tensioned canopy roof (custom bmesh w/ slight concave catenary drape!)
    rmesh = bpy.data.meshes.new("EastCanopyRoof")
    bm = bmesh.new()
    eave = 1.94
    z_eave = 2.66
    z_peak = 3.52
    c_verts = [
        bm.verts.new((-eave, -eave, z_eave)),
        bm.verts.new((eave, -eave, z_eave)),
        bm.verts.new((eave, eave, z_eave)),
        bm.verts.new((-eave, eave, z_eave)),
    ]
    m_verts = [
        bm.verts.new((-eave * 0.48, -eave * 0.48, (z_eave + z_peak) * 0.5 - 0.06)),
        bm.verts.new((eave * 0.48, -eave * 0.48, (z_eave + z_peak) * 0.5 - 0.06)),
        bm.verts.new((eave * 0.48, eave * 0.48, (z_eave + z_peak) * 0.5 - 0.06)),
        bm.verts.new((-eave * 0.48, eave * 0.48, (z_eave + z_peak) * 0.5 - 0.06)),
    ]
    peak = bm.verts.new((0.0, 0.0, z_peak))
    for i in range(4):
        ni = (i + 1) % 4
        bm.faces.new((c_verts[i], c_verts[ni], m_verts[ni], m_verts[i]))
        bm.faces.new((m_verts[i], m_verts[ni], peak))
    bm.normal_update()
    bm.to_mesh(rmesh)
    bm.free()
    for p in rmesh.polygons:
        p.use_smooth = False
    link_obj("EastCanopyRoof", rmesh, blue_m, root)
    add_cyl("PeakFinial", 0.05, 0.015, 0.24, 8, (0, 0, z_peak + 0.10), alu_m, root)

    # Overhead LED pit work light bar
    add_box("WorkLightHousing", (1.25, 0.16, 0.07), (0, 0, 2.52), dark_m, root, bevel=0.01)
    add_box("WorkLightLed", (1.16, 0.12, 0.03), (0, 0, 2.48), led_m, root)

    # East-side tubular spare tire rack + 3 sculpted race tires w/ aluminum hubs (tucked cleanly inside bay)
    rx, ry = 1.24, 0.68
    for dy in (-0.56, 0.56):
        add_cyl(f"RackPost_{dy}", 0.025, 0.025, 1.05, 8, (rx, ry + dy, 0.525), dark_m, root)
    add_strut("RackBarBot", (rx, ry - 0.56, 0.22), (rx, ry + 0.56, 0.22), 0.022, dark_m, root)
    add_strut("RackBarTop", (rx, ry - 0.56, 0.96), (rx, ry + 0.56, 0.96), 0.022, dark_m, root)
    for ti, ty in enumerate([-0.34, 0.0, 0.34]):
        add_torus(f"Tire_{ti}", 0.28, 0.11, 16, 8, (rx, ry + ty, 0.42), rubber_m, root, rot=(math.pi / 2, 0, 0))
        add_cyl(f"TireRim_{ti}", 0.17, 0.17, 0.12, 12, (rx, ry + ty, 0.42), alu_m, root, rot=(math.pi / 2, 0, 0))

    # Brushed aluminum folding paddock diagnostic table + glowing telemetry laptop
    tbx, tby = -0.35, 0.95
    add_box("TableTop", (1.42, 0.68, 0.06), (tbx, tby, 0.84), white_m, root, bevel=0.012)
    add_box("TableApron", (1.34, 0.60, 0.05), (tbx, tby, 0.79), alu_m, root)
    for dx in (-0.62, 0.62):
        for dy in (-0.26, 0.26):
            add_cyl(f"TableLeg_{dx}_{dy}", 0.018, 0.018, 0.80, 6, (tbx + dx, tby + dy, 0.40), alu_m, root)
    # Diagnostic laptop facing pier (-Y)
    add_box("LaptopBase", (0.36, 0.26, 0.02), (tbx - 0.15, tby, 0.88), dark_m, root)
    add_box("LaptopLid", (0.36, 0.02, 0.24), (tbx - 0.15, tby + 0.13, 1.00), dark_m, root, rot=(math.radians(-18), 0, 0))
    add_box("LaptopScreen", (0.32, 0.015, 0.20), (tbx - 0.15, tby + 0.118, 1.00), cyan_m, root, rot=(math.radians(-18), 0, 0))
    # Two sport hydration jugs on table
    for bi, (bx, col) in enumerate([(tbx + 0.36, cyan_m), (tbx + 0.50, white_m)]):
        add_cyl(f"Bottle_{bi}", 0.042, 0.042, 0.22, 10, (bx, tby - 0.08, 0.98), col, root)

    # Sculpted marine ice cooler near front-west leg
    cx, cy = -0.78, -0.58
    add_box("CoolerBody", (0.76, 0.46, 0.42), (cx, cy, 0.21), cooler_m, root, bevel=0.03)
    add_box("CoolerLid", (0.80, 0.50, 0.09), (cx, cy, 0.45), white_m, root, bevel=0.025)
    add_box("CoolerLatch", (0.12, 0.04, 0.07), (cx, cy - 0.25, 0.40), alu_m, root)

    return root


# ==============================================================================
# 3. SLEEK SCULPTED LUXURY SPORT YACHT (bow along Blender -Y = Three.js +Z!)
# ==============================================================================
def build_marina_yacht(loc=(0, 0, 0)):
    root = bpy.data.objects.new("MarinaYacht", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    hull_w = make_mat("YachtGelcoatWhite", (0.94, 0.96, 0.98, 1.0), metallic=0.08, roughness=0.16)
    navy_m = make_mat("YachtNavyStripe", (0.06, 0.14, 0.28, 1.0), metallic=0.22, roughness=0.20)
    bottom_m = make_mat("YachtAntiFoul", (0.09, 0.11, 0.15, 1.0), metallic=0.10, roughness=0.45)
    teak_m = make_mat("YachtTeakDeck", (0.52, 0.35, 0.20, 1.0), metallic=0.02, roughness=0.58)
    glass_m = make_mat("YachtTintedGlass", (0.05, 0.12, 0.18, 1.0), metallic=0.72, roughness=0.08)
    chrome_m = make_mat("YachtChrome", (0.90, 0.93, 0.96, 1.0), metallic=0.94, roughness=0.12)
    cream_m = make_mat("YachtCushionCream", (0.90, 0.87, 0.80, 1.0), metallic=0.02, roughness=0.68)
    nav_w = make_mat("YachtAnchorLight", (1.0, 0.94, 0.78, 1.0), roughness=0.15,
                     emission=(1.0, 0.92, 0.72), emission_strength=1.0)
    cyan_u = make_mat("YachtUnderGlow", (0.14, 0.86, 0.96, 1.0), roughness=0.2,
                      emission=(0.14, 0.86, 0.96), emission_strength=0.8)

    # Lofted flared V-hull from stern (y = +4.8) to pointed raked bow (y = -5.6)
    # Each station: (y, half_beam_deck, half_beam_chine, z_keel, z_chine, z_sheer)
    stations = [
        (4.80, 1.56, 1.38, -0.36, 0.08, 1.02),
        (3.80, 1.62, 1.44, -0.38, 0.08, 1.06),
        (2.40, 1.68, 1.48, -0.40, 0.09, 1.12),
        (0.80, 1.68, 1.46, -0.42, 0.10, 1.18),
        (-0.80, 1.58, 1.34, -0.42, 0.12, 1.24),
        (-2.20, 1.36, 1.08, -0.36, 0.16, 1.30),
        (-3.50, 1.00, 0.72, -0.22, 0.24, 1.36),
        (-4.60, 0.52, 0.32, 0.04, 0.42, 1.42),
        (-5.55, 0.04, 0.02, 0.62, 0.86, 1.48),
    ]

    mesh = bpy.data.meshes.new("YachtHull")
    bm = bmesh.new()
    rings = []
    for (y, hb_d, hb_c, zk, zc, zs) in stations:
        # 7 profile points left-to-right across hull cross-section
        pts = [
            (-hb_d, y, zs),           # 0: port sheer
            (-hb_c, y, zc),           # 1: port chine
            (-hb_c * 0.42, y, (zk + zc) * 0.52),  # 2: port lower V
            (0.0, y, zk),             # 3: keel
            (hb_c * 0.42, y, (zk + zc) * 0.52),   # 4: stbd lower V
            (hb_c, y, zc),            # 5: stbd chine
            (hb_d, y, zs),            # 6: stbd sheer
        ]
        rings.append([bm.verts.new(p) for p in pts])

    # Create hull outer skin + deck top cap
    # Material indices: 0 = hull_w, 1 = bottom_m, 2 = navy_m, 3 = teak_m
    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for k in range(6):
            f = bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))
            if k in (1, 2, 3, 4):
                f.material_index = 1  # dark lower hull below chine
            else:
                f.material_index = 0  # glossy white topsides
        # Deck surface closing top of hull
        fd = bm.faces.new((r0[6], r0[0], r1[0], r1[6]))
        fd.material_index = 3 if i < 2 else 0  # teak aft cockpit, white foredeck

    # Transom stern closing face
    rs = rings[0]
    for k in range(3):
        ft = bm.faces.new((rs[k], rs[6 - k], rs[5 - k], rs[k + 1])) if (5 - k) != (k + 1) else bm.faces.new((rs[k], rs[6 - k], rs[k + 1]))
        ft.material_index = 0

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    hull_o = link_obj("YachtHull", mesh, None, root)
    hull_o.data.materials.append(hull_w)
    hull_o.data.materials.append(bottom_m)
    hull_o.data.materials.append(navy_m)
    hull_o.data.materials.append(teak_m)

    # Navy hull sheer stripe & chrome rub rail following station profile
    for side in (-1.0, 1.0):
        for i in range(len(stations) - 1):
            y0, d0, c0, _, zc0, zs0 = stations[i]
            y1, d1, c1, _, zc1, zs1 = stations[i + 1]
            # Stripe mid-height between chine and sheer
            p0 = (side * (d0 * 0.72 + c0 * 0.28 + 0.02), y0, zs0 * 0.72 + zc0 * 0.28)
            p1 = (side * (d1 * 0.72 + c1 * 0.28 + 0.02), y1, zs1 * 0.72 + zc1 * 0.28)
            add_strut(f"NavyStripe_{side}_{i}", p0, p1, 0.11, navy_m, root, segs=6)
            # Chrome rub rail right along sheer
            r0 = (side * (d0 + 0.02), y0, zs0)
            r1 = (side * (d1 + 0.02), y1, zs1)
            add_strut(f"RubRail_{side}_{i}", r0, r1, 0.032, chrome_m, root, segs=6)

    # Teak aft swim platform + underwater cyan stern accent bar
    add_box("SwimPlatform", (3.02, 0.85, 0.16), (0.0, 5.18, 0.18), teak_m, root, bevel=0.03)
    add_box("SwimTrim", (3.08, 0.88, 0.06), (0.0, 5.18, 0.12), hull_w, root, bevel=0.015)
    add_box("TransomUnderGlow", (2.40, 0.05, 0.06), (0.0, 5.58, 0.06), cyan_u, root)

    # Sleek tapered main deckhouse cabin + panoramic wraparound tinted glass
    # Main cabin core
    add_box("CabinBase", (2.68, 4.95, 0.96), (0.0, 0.45, 1.54), hull_w, root, bevel=0.14)
    # Raked aerodynamic windshield nose block
    add_box("CabinGlassFront", (2.42, 1.35, 0.74), (0.0, -1.78, 1.66), glass_m, root,
            rot=(math.radians(34), 0, 0), bevel=0.08)
    # Panoramic dark side salon windows
    add_box("CabinGlassSides", (2.76, 3.85, 0.46), (0.0, 0.55, 1.68), glass_m, root, bevel=0.04)
    # Sculpted overhanging cabin hardtop roof
    add_box("CabinRoof", (2.72, 5.35, 0.16), (0.0, 0.78, 2.08), hull_w, root, bevel=0.06)

    # Upper Flybridge Helm & Sundeck
    add_box("FlybridgeBase", (2.10, 2.85, 0.56), (0.0, 0.82, 2.38), hull_w, root, bevel=0.10)
    add_box("FlybridgeScreen", (1.92, 0.45, 0.42), (0.0, -0.58, 2.66), glass_m, root,
            rot=(math.radians(40), 0, 0), bevel=0.03)
    add_box("FlybridgeCushion", (1.82, 1.65, 0.22), (0.0, 1.25, 2.64), cream_m, root, bevel=0.05)
    add_box("HelmConsole", (0.72, 0.42, 0.44), (0.36, -0.18, 2.68), navy_m, root, bevel=0.03)
    add_torus("HelmWheel", 0.16, 0.02, 12, 6, (0.36, 0.06, 2.84), chrome_m, root, rot=(math.radians(65), 0, 0))

    # Sweeping fiberglass radar arch + satcom dome + masthead anchor light
    for side in (-1.0, 1.0):
        add_strut(f"ArchLeg_{side}", (side * 1.08, 1.35, 2.10), (side * 0.88, 1.88, 3.44), 0.12, hull_w, root, segs=8)
    add_box("RadarArchTop", (1.92, 0.46, 0.16), (0.0, 1.88, 3.46), hull_w, root, bevel=0.05)
    add_sphere("SatDome", 0.22, 12, 8, (0.0, 1.88, 3.68), hull_w, root, scale=(1.0, 1.0, 0.78))
    add_cyl("NavMast", 0.025, 0.018, 0.92, 8, (0.0, 2.02, 3.96), chrome_m, root)
    add_sphere("AnchorLight", 0.085, 10, 8, (0.0, 2.02, 4.46), nav_w, root)

    # Bow foredeck sunpad cushion + stainless bow pulpit handrails
    add_box("BowSunpad", (1.44, 1.75, 0.14), (0.0, -3.15, 1.40), cream_m, root, bevel=0.04)
    add_box("AftLoungeBench", (2.30, 0.78, 0.44), (0.0, 4.10, 1.22), cream_m, root, bevel=0.05)
    for side in (-1.0, 1.0):
        rail_pts = [
            (side * 1.36, -1.60, 1.74),
            (side * 1.02, -3.20, 1.84),
            (side * 0.42, -4.65, 1.94),
            (0.0, -5.42, 1.98),
        ]
        for ri in range(len(rail_pts) - 1):
            add_strut(f"BowRail_{side}_{ri}", rail_pts[ri], rail_pts[ri + 1], 0.020, chrome_m, root, segs=6)
        for ri in range(3):
            rp = rail_pts[ri]
            add_strut(f"BowStanchion_{side}_{ri}", (rp[0], rp[1], rp[2] - 0.50), rp, 0.016, chrome_m, root, segs=6)

    return root


# ==============================================================================
# 4. FACTORY RACE TEAM SEMI-HAULER (PLATE ONE RACING #40, cab toward +X)
# ==============================================================================
def build_team_hauler(wrap_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("TeamHauler", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    carbon_m = make_mat("HaulerCarbon", (0.09, 0.11, 0.15, 1.0), metallic=0.35, roughness=0.32)
    cab_m = make_mat("HaulerCabDark", (0.07, 0.10, 0.16, 1.0), metallic=0.48, roughness=0.22)
    chrome_m = make_mat("HaulerChrome", (0.88, 0.91, 0.95, 1.0), metallic=0.95, roughness=0.10)
    rubber_m = make_mat("HaulerTire", (0.07, 0.08, 0.09, 1.0), metallic=0.05, roughness=0.84)
    glass_m = make_mat("HaulerWindshield", (0.06, 0.12, 0.18, 1.0), metallic=0.75, roughness=0.08)
    cyan_m = make_mat("HaulerCyan", (0.14, 0.88, 0.98, 1.0), roughness=0.2,
                      emission=(0.14, 0.86, 0.96), emission_strength=0.85)
    head_m = make_mat("HaulerHeadlight", (1.0, 0.96, 0.86, 1.0), roughness=0.15,
                      emission=(1.0, 0.96, 0.86), emission_strength=1.0)
    amber_m = make_mat("HaulerAmber", (1.0, 0.62, 0.12, 1.0), roughness=0.2,
                       emission=(1.0, 0.58, 0.10), emission_strength=0.9)
    red_m = make_mat("HaulerTailRed", (1.0, 0.14, 0.12, 1.0), roughness=0.2,
                     emission=(1.0, 0.12, 0.10), emission_strength=0.9)
    wrap_m = make_mat("HaulerWrapMat", image_path=wrap_img_path, roughness=0.24, metallic=0.12,
                      emissive_image=True, emission_strength=0.18)

    # 53-foot race transporter trailer body (x = -6.9 .. +4.5, y = -1.28 .. +1.28, z = 1.02 .. 3.96)
    add_box("TrailerBox", (11.4, 2.56, 2.94), (-1.20, 0.0, 2.49), carbon_m, root, bevel=0.06)
    # Brushed chrome top/bottom side rub rails
    for sy in (-1.29, 1.29):
        add_box(f"TrailerTopRail_{sy}", (11.35, 0.05, 0.09), (-1.20, sy, 3.92), chrome_m, root)
        add_box(f"TrailerBotRail_{sy}", (11.35, 0.05, 0.09), (-1.20, sy, 1.04), chrome_m, root)
    # Under-trailer aerodynamic side skirts / belly storage boxes
    add_box("BellyBox", (5.8, 2.38, 0.62), (-0.4, 0.0, 0.72), carbon_m, root, bevel=0.03)
    # Rear liftgate vertical ribs & glowing red tail lights
    for ry in (-0.8, 0.8):
        add_box(f"RearLight_{ry}", (0.06, 0.42, 0.16), (-6.92, ry, 1.24), red_m, root)
    # Crisp UV-mapped PLATE ONE RACING #40 side wraps on BOTH sides of trailer!
    # -Y side (Three.js +Z, facing marina pier): viewer left = -X, viewer right = +X
    add_uv_quad(
        "TrailerWrapFront",
        (-6.75, -1.30, 1.10),
        (4.35, -1.30, 1.10),
        (4.35, -1.30, 3.84),
        (-6.75, -1.30, 3.84),
        wrap_m, root
    )
    # +Y side (Three.js -Z, back side): viewer left = +X, viewer right = -X
    add_uv_quad(
        "TrailerWrapBack",
        (4.35, 1.30, 1.10),
        (-6.75, 1.30, 1.10),
        (-6.75, 1.30, 3.84),
        (4.35, 1.30, 3.84),
        wrap_m, root
    )

    # Tractor chassis frame rails linking trailer kingpin to cab
    add_box("ChassisRails", (4.5, 1.15, 0.34), (6.1, 0.0, 0.78), carbon_m, root)
    # Sleeper cab + curved aero roof wind fairing
    add_box("SleeperCab", (2.45, 2.38, 2.25), (5.85, 0.0, 2.02), cab_m, root, bevel=0.14)
    add_box("AeroFairing", (2.15, 2.18, 0.74), (5.65, 0.0, 3.38), cab_m, root,
            rot=(0, math.radians(16), 0), bevel=0.14)
    add_box("CabStripeL", (2.30, 0.04, 0.18), (5.85, -1.20, 1.72), cyan_m, root)
    add_box("CabStripeR", (2.30, 0.04, 0.18), (5.85, 1.20, 1.72), cyan_m, root)
    # Wraparound tinted windshield + side cab windows
    add_box("CabWindshield", (0.12, 2.06, 0.78), (7.08, 0.0, 2.48), glass_m, root,
            rot=(0, math.radians(-14), 0), bevel=0.02)
    for sy in (-1.20, 1.20):
        add_box(f"CabSideWin_{sy}", (0.95, 0.05, 0.66), (6.40, sy, 2.46), glass_m, root)
    # Sloped aerodynamic engine hood & fenders
    add_box("CabHood", (1.62, 1.72, 1.18), (7.78, 0.0, 1.56), cab_m, root,
            rot=(0, math.radians(7), 0), bevel=0.12)
    for sy in (-1.04, 1.04):
        add_box(f"FrontFender_{sy}", (1.35, 0.42, 0.62), (7.75, sy, 1.18), cab_m, root, bevel=0.08)
    # Slotted chrome radiator grille + chrome bumper + glowing LED headlights
    add_box("ChromeGrille", (0.14, 1.46, 1.12), (8.60, 0.0, 1.48), chrome_m, root, bevel=0.03)
    add_box("FrontBumper", (0.34, 2.46, 0.42), (8.68, 0.0, 0.64), chrome_m, root, bevel=0.06)
    for sy in (-0.94, 0.94):
        add_box(f"Headlight_{sy}", (0.10, 0.34, 0.18), (8.56, sy, 1.08), head_m, root, bevel=0.02)
    # Amber cab roof clearance marker lights
    for ay in (-0.70, -0.35, 0.0, 0.35, 0.70):
        add_box(f"RoofMarker_{ay}", (0.10, 0.10, 0.07), (6.95, ay, 3.16), amber_m, root)
    # Twin vertical chrome exhaust stacks + cylindrical chrome fuel tanks
    for sy in (-1.26, 1.26):
        add_cyl(f"ExhaustStack_{sy}", 0.085, 0.085, 3.15, 10, (4.72, sy, 2.45), chrome_m, root)
        add_cyl(f"FuelTank_{sy}", 0.30, 0.30, 1.55, 12, (6.05, sy * 0.88, 0.76), chrome_m, root, rot=(0, math.pi / 2, 0))

    # 5 heavy axles (2 trailer tandem + 2 tractor drive + 1 front steer) with rubber tires & chrome rims
    for wx in (-5.55, -4.35, 4.45, 5.65, 7.80):
        for sy in (-1.14, 1.14):
            add_cyl(f"Tire_{wx}_{sy}", 0.52, 0.52, 0.34, 14, (wx, sy, 0.52), rubber_m, root, rot=(math.pi / 2, 0, 0))
            add_cyl(f"Rim_{wx}_{sy}", 0.28, 0.28, 0.37, 12, (wx, sy, 0.52), chrome_m, root, rot=(math.pi / 2, 0, 0))

    return root


# ==============================================================================
# 5. SCULPTED ART-DECO MIAMI BAYFRONT SKYLINE CLUSTER (5 luxury waterfront towers)
# ==============================================================================
def build_miami_skyline(loc=(0, 0, 0)):
    root = bpy.data.objects.new("MiamiSkyline", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    stucco_w = make_mat("MiaStuccoWhite", (0.90, 0.93, 0.96, 1.0), metallic=0.05, roughness=0.55)
    stucco_p = make_mat("MiaStuccoCoral", (0.95, 0.78, 0.80, 1.0), metallic=0.04, roughness=0.58)
    stucco_m = make_mat("MiaStuccoMint", (0.76, 0.90, 0.90, 1.0), metallic=0.05, roughness=0.52)
    glass_b = make_mat("MiaCurtainGlass", (0.16, 0.34, 0.48, 1.0), metallic=0.68, roughness=0.14)
    dark_m = make_mat("MiaSteelTrim", (0.18, 0.24, 0.30, 1.0), metallic=0.55, roughness=0.35)
    cyan_g = make_mat("MiaNeonCyan", (0.20, 0.90, 1.0, 1.0), roughness=0.2,
                      emission=(0.20, 0.88, 1.0), emission_strength=0.95)
    pink_g = make_mat("MiaNeonPink", (1.0, 0.36, 0.66, 1.0), roughness=0.2,
                      emission=(1.0, 0.34, 0.64), emission_strength=0.95)
    gold_g = make_mat("MiaWindowGold", (1.0, 0.84, 0.52, 1.0), roughness=0.25,
                      emission=(1.0, 0.82, 0.48), emission_strength=0.75)

    # Tower 1 (Center Hero Brickell Ziggurat Spire, h=42m at x=0, y=0)
    add_box("T1_Core", (7.6, 6.4, 30.0), (0, 0, 15.0), glass_b, root)
    add_box("T1_Piers", (8.2, 5.2, 29.0), (0, 0, 14.5), stucco_w, root)
    add_box("T1_Setback1", (5.8, 5.0, 7.5), (0, 0, 33.5), stucco_w, root, bevel=0.15)
    add_box("T1_Crown", (3.6, 3.4, 4.2), (0, 0, 39.2), glass_b, root)
    add_cyl("T1_Spire", 0.24, 0.05, 8.0, 8, (0, 0, 45.2), stucco_w, root)
    add_box("T1_NeonSpine", (0.45, 0.22, 34.0), (0, -3.32, 19.5), cyan_g, root)
    add_box("T1_CrownBand", (6.1, 5.2, 0.55), (0, 0, 37.1), cyan_g, root)
    for bz in range(5, 29, 4):
        add_box(f"T1_Balc_{bz}", (8.5, 6.9, 0.38), (0, 0, bz), stucco_w, root)

    # Tower 2 (West Curved Glass Condo, h=33m at x=-10.2, y=2.5)
    t2x, t2y = -10.2, 2.5
    add_cyl("T2_Core", 3.4, 3.4, 31.0, 14, (t2x, t2y, 15.5), glass_b, root)
    for bz in range(4, 31, 3):
        add_cyl(f"T2_Balc_{bz}", 3.85, 3.85, 0.34, 14, (t2x, t2y, bz), stucco_w, root)
    add_cyl("T2_Penthouse", 2.6, 2.6, 3.2, 12, (t2x, t2y, 32.6), dark_m, root)
    add_cyl("T2_CrownGlow", 3.9, 3.9, 0.45, 14, (t2x, t2y, 31.2), gold_g, root)

    # Tower 3 (East Coral Art-Deco Hotel, h=27m at x=+10.0, y=1.8)
    t3x, t3y = 10.0, 1.8
    add_box("T3_Body", (7.4, 5.8, 22.0), (t3x, t3y, 11.0), stucco_p, root, bevel=0.12)
    add_box("T3_GlassBay", (4.8, 6.1, 20.0), (t3x, t3y, 11.0), glass_b, root)
    add_box("T3_Setback", (5.0, 4.4, 5.0), (t3x, t3y, 24.5), stucco_p, root, bevel=0.12)
    add_box("T3_NeonFin", (0.55, 4.8, 6.2), (t3x, t3y, 26.8), pink_g, root)
    add_box("T3_Eyebrow", (7.8, 6.4, 0.55), (t3x, t3y, 22.1), pink_g, root)
    for bz in (6, 11, 16):
        add_box(f"T3_WinGlow_{bz}", (4.4, 0.16, 1.1), (t3x, t3y - 3.12, bz), gold_g, root)

    # Tower 4 (Far-West Alabaster Marina Tower, h=29m at x=-19.5, y=4.5)
    t4x, t4y = -19.5, 4.5
    add_box("T4_Body", (6.4, 5.6, 25.0), (t4x, t4y, 12.5), stucco_w, root, bevel=0.22)
    add_box("T4_Glass", (4.6, 5.9, 23.0), (t4x, t4y, 12.2), glass_b, root)
    add_box("T4_Crown", (4.2, 4.0, 4.2), (t4x, t4y, 27.1), stucco_w, root, bevel=0.12)
    add_box("T4_Band", (6.6, 5.8, 0.50), (t4x, t4y, 24.9), cyan_g, root)

    # Tower 5 (Far-East Seafoam Waterfront Condo, h=24m at x=+19.2, y=4.0)
    t5x, t5y = 19.2, 4.0
    add_box("T5_Body", (6.8, 5.4, 21.0), (t5x, t5y, 10.5), stucco_m, root, bevel=0.15)
    add_box("T5_Glass", (5.2, 5.7, 19.2), (t5x, t5y, 10.2), glass_b, root)
    for bz in range(5, 21, 4):
        add_box(f"T5_Balc_{bz}", (7.2, 6.0, 0.36), (t5x, t5y, bz), stucco_w, root)
    add_box("T5_Top", (4.4, 3.8, 3.2), (t5x, t5y, 22.6), dark_m, root)
    add_box("T5_Glow", (4.6, 4.0, 0.48), (t5x, t5y, 21.1), gold_g, root)

    return root


# ==============================================================================
# 6. PRO MOTORSPORT FLOATING RACE FINISH GANTRY (canonical half-span = 50 units!)
# ==============================================================================
def build_finish_gantry(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("FinishGantry", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    alu_m = make_mat("FinTrussAlu", (0.80, 0.84, 0.88, 1.0), metallic=0.84, roughness=0.26)
    dark_m = make_mat("FinDarkSteel", (0.09, 0.12, 0.16, 1.0), metallic=0.58, roughness=0.38)
    pontoon_m = make_mat("FinPontoonBlack", (0.10, 0.12, 0.14, 1.0), metallic=0.12, roughness=0.54)
    orange_m = make_mat("FinSafetyOrange", (0.96, 0.32, 0.10, 1.0), metallic=0.14, roughness=0.35)
    gold_m = make_mat("FinLedGold", (1.0, 0.80, 0.22, 1.0), roughness=0.18,
                      emission=(1.0, 0.78, 0.18), emission_strength=1.0)
    cyan_m = make_mat("FinLedCyan", (0.14, 0.88, 1.0, 1.0), roughness=0.18,
                      emission=(0.14, 0.88, 1.0), emission_strength=1.0)
    flood_m = make_mat("FinFloodLamp", (1.0, 0.96, 0.88, 1.0), roughness=0.15,
                       emission=(1.0, 0.95, 0.85), emission_strength=1.0)
    sign_m = make_mat("FinBannerMat", image_path=sign_img_path, roughness=0.28, metallic=0.06,
                      emissive_image=True, emission_strength=0.42)

    span = 50.0  # Left & right tower centers at bx = -50 and +50 (scaled in r3.js to exact lane w!)
    tw = 2.6     # Half-width of square truss tower
    tower_h = 68.0

    # Twin inflatable floating catamaran pontoons + box-truss towers at bx = ±50
    for side, sx in [("L", -span), ("R", span)]:
        # Twin side-by-side cylindrical pontoon floats extending below water (z = -3..+4)
        for px in (-3.6, 3.6):
            add_cyl(f"Pontoon_{side}_{px}", 2.8, 2.8, 24.0, 12, (sx + px, 0.0, 0.4), pontoon_m, root, rot=(math.pi / 2, 0, 0))
            add_sphere(f"PontoonCapF_{side}_{px}", 2.8, 10, 8, (sx + px, -12.0, 0.4), orange_m, root)
            add_sphere(f"PontoonCapB_{side}_{px}", 2.8, 10, 8, (sx + px, 12.0, 0.4), orange_m, root)
        # Heavy steel deck bridging twin pontoons
        add_box(f"PontoonDeck_{side}", (12.4, 18.0, 2.2), (sx, 0, 3.4), dark_m, root, bevel=0.3)
        add_box(f"PontoonTrim_{side}", (12.8, 18.4, 0.8), (sx, 0, 4.2), orange_m, root)

        # 4 main vertical aluminum chords
        corners = [(-tw, -tw), (tw, -tw), (tw, tw), (-tw, tw)]
        for ci, (dx, dy) in enumerate(corners):
            add_cyl(f"TowerChord_{side}_{ci}", 0.45, 0.45, tower_h, 8, (sx + dx, dy, 4.5 + tower_h * 0.5), alu_m, root)

        # Diagonal cross-bracing up all 4 faces
        levels = 8
        for lv in range(levels):
            z0 = 5.0 + (tower_h - 2.0) * (lv / levels)
            z1 = 5.0 + (tower_h - 2.0) * ((lv + 1) / levels)
            for ci in range(4):
                c0 = corners[ci]
                c1 = corners[(ci + 1) % 4]
                if (lv + ci) % 2 == 0:
                    add_strut(f"TBrace_{side}_{lv}_{ci}", (sx + c0[0], c0[1], z0), (sx + c1[0], c1[1], z1), 0.24, alu_m, root)
                else:
                    add_strut(f"TBrace_{side}_{lv}_{ci}", (sx + c1[0], c1[1], z0), (sx + c0[0], c0[1], z1), 0.24, alu_m, root)
                add_strut(f"TRing_{side}_{lv}_{ci}", (sx + c0[0], c0[1], z1), (sx + c1[0], c1[1], z1), 0.22, alu_m, root)

        # Glowing vertical LED race strips facing both approaches (-Y and +Y)
        for ny in (-tw - 0.55, tw + 0.55):
            add_box(f"TowerLed_{side}_{ny}", (0.65, 0.55, 48.0), (sx, ny, 34.0), cyan_m, root)

    # Overhead box-truss bridge strictly ABOVE the suspended HOLESHOT FINISH banner
    z_lo, z_hi = 66.5, 72.5
    for dy in (-tw, tw):
        for dz in (z_lo, z_hi):
            add_strut(f"SpanChord_{dy}_{dz}", (-span - tw, dy, dz), (span + tw, dy, dz), 0.46, alu_m, root)
    segs = 14
    for s in range(segs):
        x0 = -span + (2 * span) * (s / segs)
        x1 = -span + (2 * span) * ((s + 1) / segs)
        for dy in (-tw, tw):
            if s % 2 == 0:
                add_strut(f"SpanDiag_{s}_{dy}", (x0, dy, z_lo), (x1, dy, z_hi), 0.24, alu_m, root)
            else:
                add_strut(f"SpanDiag_{s}_{dy}", (x0, dy, z_hi), (x1, dy, z_lo), 0.24, alu_m, root)
        add_strut(f"SpanVert_{s}", (x1, -tw, z_lo), (x1, -tw, z_hi), 0.22, alu_m, root)
        add_strut(f"SpanVertB_{s}", (x1, tw, z_lo), (x1, tw, z_hi), 0.22, alu_m, root)

    # 6 bright overhead motorsport floodlights crowning the bridge
    for fx in (-36, -22, -8, 8, 22, 36):
        add_box(f"FloodHousing_{fx}", (3.2, 2.2, 1.8), (fx, 0, z_hi + 1.4), dark_m, root, bevel=0.2)
        add_box(f"FloodFaceF_{fx}", (2.6, 0.3, 1.2), (fx, -1.15, z_hi + 1.4), flood_m, root)
        add_box(f"FloodFaceB_{fx}", (2.6, 0.3, 1.2), (fx, 1.15, z_hi + 1.4), flood_m, root)

    # Suspended HOLESHOT · FINISH banner cabinet (bx = -45..+45, bz = 42..64, cleanly under z_lo=66.5!)
    bhw = 43.0
    bhh = 11.2
    bcz = 53.0
    # Suspension hanger struts from bridge to banner top
    for hx in (-34, -14, 14, 34):
        add_cyl(f"Hanger_{hx}", 0.32, 0.32, z_lo - (bcz + bhh), 8, (hx, 0, (bcz + bhh + z_lo) * 0.5), dark_m, root)
    # Sleek dark steel cabinet + gold/cyan top & bottom race LED bars
    add_box("BannerCabinet", (bhw * 2 + 2.4, 2.2, bhh * 2 + 2.0), (0, 0, bcz), dark_m, root, bevel=0.3)
    add_box("BannerTopGold", (bhw * 2 + 2.0, 2.5, 0.9), (0, 0, bcz + bhh + 1.1), gold_m, root)
    add_box("BannerBotCyan", (bhw * 2 + 2.0, 2.5, 0.9), (0, 0, bcz - bhh - 1.1), cyan_m, root)

    # Front UV quad (-Y in Blender = +Z in Three.js, facing approaching racers!)
    add_uv_quad(
        "FinishBannerFront",
        (-bhw, -1.18, bcz - bhh),
        (bhw, -1.18, bcz - bhh),
        (bhw, -1.18, bcz + bhh),
        (-bhw, -1.18, bcz + bhh),
        sign_m, root
    )
    # Back UV quad (+Y in Blender = -Z in Three.js, facing reverse direction!)
    add_uv_quad(
        "FinishBannerBack",
        (bhw, 1.18, bcz - bhh),
        (-bhw, 1.18, bcz - bhh),
        (-bhw, 1.18, bcz + bhh),
        (bhw, 1.18, bcz + bhh),
        sign_m, root
    )

    return root


# ==============================================================================
# CYCLES SHOWCASE RENDERER HELPER
# ==============================================================================
def setup_cycles_world(out_path, cam_loc, cam_target, lens=30, samples=24):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.filepath = out_path
    scene.view_settings.view_transform = (
        "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
        else "Filmic"
    )
    scene.view_settings.exposure = 0.15

    world = bpy.data.worlds.new("CoastalWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.28, 0.50, 0.74, 1.0)
        bg.inputs[1].default_value = 0.85

    sun_d = bpy.data.lights.new("Sun", "SUN")
    sun_d.energy = 3.8
    sun_d.color = (1.0, 0.94, 0.84)
    sun_o = bpy.data.objects.new("Sun", sun_d)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(52), math.radians(14), math.radians(-35))

    cam_d = bpy.data.cameras.new("PreviewCam")
    cam_d.lens = lens
    cam_d.clip_end = 1000.0
    cam_o = bpy.data.objects.new("PreviewCam", cam_d)
    bpy.context.collection.objects.link(cam_o)
    cam_o.location = cam_loc
    direction = Vector(cam_target) - Vector(cam_loc)
    cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o
    return scene


def main():
    stage_dir = os.path.join(HUB_ROOT, "sound-stage")
    pit_dir = os.path.join(HUB_ROOT, "pit-east")
    yacht_dir = os.path.join(HUB_ROOT, "marina-yacht")
    hauler_dir = os.path.join(HUB_ROOT, "team-hauler")
    sky_dir = os.path.join(HUB_ROOT, "miami-skyline")
    fin_dir = os.path.join(RACE_ROOT, "finish-gantry")

    stage_sign = os.path.join(stage_dir, "sign_stage.jpg")
    hauler_wrap = os.path.join(hauler_dir, "sign_hauler.jpg")
    fin_sign = os.path.join(fin_dir, "sign_finish.jpg")

    # Export each asset cleanly at origin (0,0,0)
    clear_scene()
    export_model(build_sound_stage(stage_sign), stage_dir)

    clear_scene()
    export_model(build_pit_east(), pit_dir)

    clear_scene()
    export_model(build_marina_yacht(), yacht_dir)

    clear_scene()
    export_model(build_team_hauler(hauler_wrap), hauler_dir)

    clear_scene()
    export_model(build_miami_skyline(), sky_dir)

    clear_scene()
    export_model(build_finish_gantry(fin_sign), fin_dir)

    if os.environ.get("SKIP_CYCLES") != "1":
        # Render Preview 1: Full Marina Pass 2 Showcase (FULL Sport Yacht in foreground + East Pit + Hauler + Sound Stage!)
        clear_scene()
        setup_cycles_world(PREVIEW_OUT, cam_loc=(-0.5, -24.0, 5.2), cam_target=(0.0, 0.5, 2.0), lens=28, samples=22)
        wood_gnd = make_mat("PreviewDeck", (0.32, 0.24, 0.17, 1.0), roughness=0.65)
        water_m = make_mat("PreviewWater", (0.04, 0.34, 0.45, 1.0), metallic=0.1, roughness=0.07)
        add_box("PreviewDeck", (28.0, 14.0, 0.2), (0.0, 4.5, -0.1), wood_gnd)
        add_box("PreviewWater", (200.0, 200.0, 0.1), (0.0, 0.0, -0.55), water_m)

        # Sound stage angled so -X front faces camera clearly
        stg = build_sound_stage(stage_sign, loc=(8.6, 1.2, 0.0))
        stg.rotation_euler = (0, 0, math.radians(65))
        # East Pit canopy mid-left
        build_pit_east(loc=(-6.4, 1.2, 0.0))
        # Team hauler parked along back apron
        build_team_hauler(hauler_wrap, loc=(-0.5, 7.6, 0.0))
        # FULL Luxury sport yacht framed cleanly in foreground turquoise water!
        yc = build_marina_yacht(loc=(-2.0, -9.2, -0.45))
        yc.rotation_euler = (0, 0, math.radians(108))

        bpy.ops.render.render(write_still=True)

        # Render Preview 2: Race Finish Gantry (fixed twin catamaran pontoons!) + un-occluded Miami Art-Deco Skyline!
        clear_scene()
        setup_cycles_world(PREVIEW_GANTRY_OUT, cam_loc=(18.0, -155.0, 32.0), cam_target=(0.0, 15.0, 38.0), lens=25, samples=20)
        water_m2 = make_mat("RaceWater", (0.04, 0.36, 0.50, 1.0), metallic=0.1, roughness=0.06)
        add_box("RaceWater", (900.0, 900.0, 0.2), (0.0, 0.0, -0.1), water_m2)

        build_finish_gantry(fin_sign, loc=(0.0, 0.0, 0.0))
        sky = build_miami_skyline(loc=(26.0, 125.0, 0.0))
        sky.scale = (2.6, 2.6, 2.4)

        bpy.ops.render.render(write_still=True)

    for label, d in [
        ("models/hub/sound-stage", stage_dir),
        ("models/hub/pit-east", pit_dir),
        ("models/hub/marina-yacht", yacht_dir),
        ("models/hub/team-hauler", hauler_dir),
        ("models/hub/miami-skyline", sky_dir),
        ("models/race/finish-gantry", fin_dir),
    ]:
        sz = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d))
        print(f"Exported {label}/ ({sz / 1024:.1f} KB):", sorted(os.listdir(d)))
    print("Rendered Cycles previews:", PREVIEW_OUT, PREVIEW_GANTRY_OUT)


if __name__ == "__main__":
    main()
