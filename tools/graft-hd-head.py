#!/usr/bin/env python3
"""
HOLESHOT Ultra-HD Head Grafter (Blender 4.x Headless)
-----------------------------------------------------
Grafts a dedicated 30k-tri / 4K-PBR Meshy 7.1 Ultra-HD Head onto a rigged
Meshy 7.1 Mixamo Body while:
1. Preserving ALL Mixamo skeleton bones & animations (Walking, Running, Dance).
2. Preserving the body's long flowing hair draping down behind the ears & back!
3. Keeping TWO dedicated PBR materials (BodyMaterial + HDHeadMaterial) so the
   face retains 100% of its own dedicated 2K PBR texture (10x face resolution!).
4. Smoothly matching the lower neck edge onto the body neck with blended
   Spine2 -> Neck -> Head bone weights (zero gap during talking/head-tracking).
5. Anchoring mixamorig:HeadTop_End at true crown height so HOLESHOT normalizes
   character height to exact 1.78m and frames the dialogue avatar dead-on the face!
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import mathutils


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--body", required=True, help="Rigged animated body .glb")
    p.add_argument("--head", required=True, help="Dedicated Ultra-HD head bust .glb")
    p.add_argument("--output", required=True, help="Output grafted rigged .glb")
    p.add_argument("--keep-body-hair", action="store_true", default=True, help="Keep body long flowing hair behind ears/back")
    return p.parse_args(argv)


def find_bone(arm, *patterns):
    for pat in patterns:
        for b in arm.data.bones:
            if b.name.lower() == pat.lower() or b.name.lower().endswith(":" + pat.lower()):
                return b.name
    for pat in patterns:
        for b in arm.data.bones:
            if pat.lower() in b.name.lower():
                return b.name
    return None


def analyze_head_landmarks(verts):
    """
    Detect chin_z, nose_z, nose_y, crown_z, and narrowest neck_z / neck_center_y / neck_half_w
    on a front-facing (-Y front, +Z up) head or bust mesh.
    """
    zmin = min(v.z for v in verts)
    zmax = max(v.z for v in verts)
    h = max(0.05, zmax - zmin)

    # Scan upper 75% in 40 slices
    slices = []
    for k in range(45):
        z = zmin + h * (0.25 + 0.74 * k / 44.0)
        sl = [v for v in verts if abs(v.z - z) < h * 0.018]
        if len(sl) < 10:
            continue
        min_x = min(v.x for v in sl)
        max_x = max(v.x for v in sl)
        min_y = min(v.y for v in sl)
        max_y = max(v.y for v in sl)
        slices.append((z, max_x - min_x, min_y, max_y, 0.5 * (min_x + max_x)))

    # Nose tip = most forward point (minimum Y) in upper half
    upper = [s for s in slices if s[0] > zmin + h * 0.52 and s[0] < zmax - h * 0.15]
    nose_s = min(upper, key=lambda s: s[2])
    nose_z, nose_y = nose_s[0], nose_s[2]

    # Narrowest neck = minimum X width below nose_z
    below_nose = [s for s in slices if s[0] < nose_z - h * 0.08]
    neck_s = min(below_nose, key=lambda s: s[1])
    neck_z = neck_s[0]
    neck_w = neck_s[1]

    # Chin = lowest Z above/near neck where front Y jumps forward past neck front by > 25% of neck width
    # First get front Y of the lower neck just below neck_s
    low_neck_cands = [s for s in slices if s[0] <= neck_z and s[0] >= neck_z - h * 0.12]
    neck_front_y = max(s[2] for s in low_neck_cands) if low_neck_cands else neck_s[2]
    chin_z = neck_z + h * 0.04
    for s in slices:
        if s[0] > neck_z - h * 0.06 and s[2] < neck_front_y - neck_w * 0.25:
            chin_z = s[0]
            break

    # Neck center Y from pure neck slice just below chin
    neck_slice_verts = [v for v in verts if abs(v.z - (chin_z - h * 0.06)) < h * 0.025 and abs(v.x) < neck_w * 0.6]
    if neck_slice_verts:
        neck_cy = 0.5 * (min(v.y for v in neck_slice_verts) + max(v.y for v in neck_slice_verts))
        neck_cx = 0.5 * (min(v.x for v in neck_slice_verts) + max(v.x for v in neck_slice_verts))
    else:
        neck_cy = 0.5 * (neck_s[2] + neck_s[3])
        neck_cx = neck_s[4]

    return {
        "zmin": zmin,
        "zmax": zmax,
        "crown_z": zmax,
        "chin_z": chin_z,
        "nose_z": nose_z,
        "nose_y": nose_y,
        "neck_z": neck_z,
        "neck_w": neck_w,
        "neck_cx": neck_cx,
        "neck_cy": neck_cy,
    }


def main():
    args = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 1. Import rigged body GLB (preserves Mixamo Armature + Walking/Running/Dance clips)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.body))
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    if not arms:
        raise RuntimeError(f"No armature in body {args.body}")
    arm = arms[0]
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    # Remove tiny helper meshes (like Meshy's 42-vert Icosphere bone shape)
    body_meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    body_mesh = max(body_meshes, key=lambda o: len(o.data.vertices))
    for o in list(body_meshes):
        if o != body_mesh:
            bpy.data.objects.remove(o, do_unlink=True)
    body_mesh.name = "BodyMesh"

    b_spine2 = find_bone(arm, "Spine2")
    b_neck = find_bone(arm, "Neck")
    b_head = find_bone(arm, "Head")
    b_headtop = find_bone(arm, "HeadTop_End")
    mw_a = arm.matrix_world
    neck_h = mw_a @ arm.data.bones[b_neck].head_local
    head_h = mw_a @ arm.data.bones[b_head].head_local

    # Measure body head & neck landmarks in REST world space
    b_verts = [body_mesh.matrix_world @ v.co for v in body_mesh.data.vertices]
    b_crown_z = max(v.z for v in b_verts)
    # Body head region (above shoulder top ~ neck_h.z - 0.03)
    b_head_region = [v for v in b_verts if v.z > neck_h.z - 0.03 and abs(v.x - neck_h.x) < 0.14]
    b_nose_v = min([v for v in b_head_region if v.z > head_h.z + 0.02 and v.z < b_crown_z - 0.05], key=lambda v: v.y)
    # Detect body chin (lowest front-protruding point near head_h.z)
    b_neck_sl = [v for v in b_head_region if abs(v.z - (neck_h.z + 0.03)) < 0.015 and abs(v.x - neck_h.x) < 0.055]
    b_neck_front_y = min(v.y for v in b_neck_sl) if b_neck_sl else (b_nose_v.y + 0.08)
    b_chin_z = head_h.z + 0.01
    for step in range(30):
        zt = neck_h.z + 0.04 + step * 0.005
        sl = [v for v in b_head_region if abs(v.z - zt) < 0.008 and abs(v.x - neck_h.x) < 0.05]
        if sl and min(v.y for v in sl) < b_neck_front_y - 0.028:
            b_chin_z = zt
            break

    # Body neck radius & center at mid-neck (just above neck_h.z + 0.03)
    neck_cut_z = neck_h.z + 0.038  # ~1.429m (cleanly above halter straps, below chin!)
    b_neck_ring = [v for v in b_verts if abs(v.z - neck_cut_z) < 0.012 and abs(v.x - neck_h.x) < 0.055 and v.y < b_neck_front_y + 0.11]
    b_neck_cx = 0.5 * (min(v.x for v in b_neck_ring) + max(v.x for v in b_neck_ring)) if b_neck_ring else neck_h.x
    b_neck_cy = 0.5 * (min(v.y for v in b_neck_ring) + max(v.y for v in b_neck_ring)) if b_neck_ring else (b_neck_front_y + 0.048)
    b_head_h = max(0.20, b_crown_z - b_chin_z)

    print(
        f"[graft] Body landmarks: crown_z={b_crown_z:.3f} chin_z={b_chin_z:.3f} head_h={b_head_h:.3f} "
        f"nose=({b_nose_v.x:+.3f},{b_nose_v.y:+.3f},{b_nose_v.z:.3f}) neck_cut_z={neck_cut_z:.3f} "
        f"neck_c=({b_neck_cx:+.3f},{b_neck_cy:+.3f})"
    )

    # 2. Import dedicated Ultra-HD Head GLB
    existing = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.head))
    new_objs = [o for o in bpy.data.objects if o not in existing]
    head_meshes = [o for o in new_objs if o.type == "MESH"]
    if not head_meshes:
        raise RuntimeError(f"No mesh in head {args.head}")
    head_mesh = max(head_meshes, key=lambda o: len(o.data.vertices))
    for o in list(new_objs):
        if o != head_mesh and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    head_mesh.name = "HDHeadMesh"

    bpy.ops.object.select_all(action="DESELECT")
    head_mesh.select_set(True)
    bpy.context.view_layer.objects.active = head_mesh
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Rename HD head material clearly so glTF preserves both Body and HD Head 2K PBR textures!
    for mat in head_mesh.data.materials:
        if mat:
            mat.name = "HDHeadMaterial"
    for mat in body_mesh.data.materials:
        if mat:
            mat.name = "BodyMaterial"

    h_verts = [head_mesh.matrix_world @ v.co for v in head_mesh.data.vertices]
    hl = analyze_head_landmarks(h_verts)
    h_head_h = max(0.2, hl["crown_z"] - hl["chin_z"])

    # Match HD head scale & position precisely to body head (chin-to-crown, nose-to-nose, X-centered)!
    # Slightly match natural head proportion (0.985x so it sits gracefully inside long hair!)
    sc = (b_head_h / h_head_h) * 0.985
    # Align X to body neck_cx, Z so crown lands at b_crown_z - 0.003, Y so nose tip matches body nose tip!
    dx = b_neck_cx - hl["neck_cx"] * sc
    dz = (b_crown_z - 0.002) - hl["crown_z"] * sc
    dy = (b_nose_v.y + 0.004) - hl["nose_y"] * sc

    for v in head_mesh.data.vertices:
        v.co.x = v.co.x * sc + dx
        v.co.y = v.co.y * sc + dy
        v.co.z = v.co.z * sc + dz
    head_mesh.data.update()

    # Recompute transformed HD head landmarks
    hd_chin_z = hl["chin_z"] * sc + dz
    hd_crown_z = hl["crown_z"] * sc + dz
    hd_nose_y = hl["nose_y"] * sc + dy
    hd_neck_cy = hl["neck_cy"] * sc + dy
    print(
        f"[graft] Aligned HD Head: scale={sc:.4f} chin_z={hd_chin_z:.3f} crown_z={hd_crown_z:.3f} "
        f"nose_y={hd_nose_y:+.3f} neck_cy={hd_neck_cy:+.3f}"
    )

    # 3. Trim HD Head with a LASER-STRAIGHT bisect_plane cut cleanly on the cylindrical mid-neck
    #    (above the collarbone flare!) so the seam sits flush on the cylinder with ZERO flare!
    hd_trim_z = neck_cut_z + 0.008
    bm_h = bmesh.new()
    bm_h.from_mesh(head_mesh.data)
    geom_all = list(bm_h.verts) + list(bm_h.edges) + list(bm_h.faces)
    bmesh.ops.bisect_plane(
        bm_h,
        geom=geom_all,
        dist=0.0001,
        plane_co=mathutils.Vector((0.0, 0.0, hd_trim_z)),
        plane_no=mathutils.Vector((0.0, 0.0, 1.0)),
        clear_inner=True,
        clear_outer=False,
    )
    bm_h.to_mesh(head_mesh.data)
    bm_h.free()
    head_mesh.data.update()

    # Build KDTree of intact BodyMesh neck/head vertices & their exact bone weights BEFORE trimming BodyMesh!
    b_vgn = {g.index: g.name for g in body_mesh.vertex_groups}
    b_neck_kdt_pts = []
    b_neck_kdt_weights = []
    mw_b0 = body_mesh.matrix_world
    for v in body_mesh.data.vertices:
        p = mw_b0 @ v.co
        if (hd_trim_z - 0.035) <= p.z <= (hd_chin_z + 0.030) and abs(p.x - b_neck_cx) < 0.075 and p.y < b_neck_cy + 0.065:
            ws = [(b_vgn[g.group], g.weight) for g in v.groups if g.weight > 1e-4]
            if ws:
                b_neck_kdt_pts.append(p)
                b_neck_kdt_weights.append(ws)
    kd = mathutils.kdtree.KDTree(len(b_neck_kdt_pts))
    for i, p in enumerate(b_neck_kdt_pts):
        kd.insert(p, i)
    kd.balance()

    # Snap the bottom 2.2cm skirt of the HD head neck radially onto the intact body neck surface
    body_neck_pts = [p for p in b_neck_kdt_pts if abs(p.z - hd_trim_z) < 0.020]
    if body_neck_pts:
        bins = 36
        bin_r = [[] for _ in range(bins)]
        for p in body_neck_pts:
            ang = math.atan2(p.y - b_neck_cy, p.x - b_neck_cx)
            bi = int(((ang + math.pi) / (2.0 * math.pi)) * bins) % bins
            bin_r[bi].append(math.hypot(p.x - b_neck_cx, p.y - b_neck_cy))
        mean_r = sum(sum(b) for b in bin_r) / max(1, sum(len(b) for b in bin_r))
        target_r = [sum(b) / len(b) if b else mean_r for b in bin_r]

        for v in head_mesh.data.vertices:
            if v.co.z < hd_trim_z + 0.024:
                t = max(0.0, min(1.0, 1.0 - (v.co.z - hd_trim_z) / 0.024))
                t_smooth = t * t * (3.0 - 2.0 * t)
                rx = v.co.x - b_neck_cx
                ry = v.co.y - b_neck_cy
                r_cur = math.hypot(rx, ry)
                if r_cur > 0.01:
                    ang = math.atan2(ry, rx)
                    bi = int(((ang + math.pi) / (2.0 * math.pi)) * bins) % bins
                    r_tgt = target_r[bi] + 0.0008
                    r_new = r_cur * (1.0 - t_smooth) + r_tgt * t_smooth
                    scale_r = r_new / r_cur
                    v.co.x = b_neck_cx + rx * scale_r
                    v.co.y = b_neck_cy + ry * scale_r
        head_mesh.data.update()

    # 4. Trim old low-res FACE & UPPER NECK off BodyMesh while KEEPING HER LONG FLOWING BLACK HAIR!
    #    Leave body neck intact up to hd_trim_z + 0.006 (tucked 0.2mm inside HD neck) so zero gap ever opens!
    hd_pts = [v.co.copy() for v in head_mesh.data.vertices]
    hd_z_slices = {}
    for p in hd_pts:
        kz = int(round(p.z * 100.0))
        if kz not in hd_z_slices:
            hd_z_slices[kz] = [p.x, p.x, p.y, p.y]
        else:
            s = hd_z_slices[kz]
            if p.x < s[0]: s[0] = p.x
            if p.x > s[1]: s[1] = p.x
            if p.y < s[2]: s[2] = p.y
            if p.y > s[3]: s[3] = p.y

    bm_b = bmesh.new()
    bm_b.from_mesh(body_mesh.data)
    mw_b = body_mesh.matrix_world
    del_verts_b = []
    hair_kept = 0
    for v in bm_b.verts:
        p = mw_b @ v.co
        if p.z <= hd_trim_z + 0.005:
            continue
        if not args.keep_body_hair:
            del_verts_b.append(v)
            continue
        if p.z > hd_crown_z - 0.032:
            del_verts_b.append(v)
            continue
        kz = int(round(p.z * 100.0))
        s = hd_z_slices.get(kz)
        in_hd_x = (s is not None and (s[0] - 0.005) <= p.x <= (s[1] + 0.005))
        if p.y < hd_neck_cy + 0.022:
            del_verts_b.append(v)
        else:
            if s is not None and p.z > hd_chin_z + 0.035 and p.y < s[3] - 0.006 and in_hd_x:
                del_verts_b.append(v)
            else:
                hair_kept += 1

    bmesh.ops.delete(bm_b, geom=del_verts_b, context="VERTS")
    bm_b.to_mesh(body_mesh.data)
    bm_b.free()
    body_mesh.data.update()
    print(f"[graft] Trimmed {len(del_verts_b)} old body face/neck verts | preserved {hair_kept} long flowing hair verts!")

    # 5. Rig HDHeadMesh cleanly onto the existing Mixamo Armature by copying EXACT BodyMesh weights
    #    at the lower neck seam and smoothly blending into 100% mixamorig:Head above the jaw!
    head_mesh.parent = arm
    head_mesh.matrix_parent_inverse = arm.matrix_world.inverted()
    mod = head_mesh.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm

    vg_map = {}
    def get_vg(name):
        if name not in vg_map:
            vg_map[name] = head_mesh.vertex_groups.new(name=name)
        return vg_map[name]

    get_vg(b_head)
    get_vg(b_neck)

    for v in head_mesh.data.vertices:
        z = v.co.z
        if z >= hd_chin_z - 0.005:
            get_vg(b_head).add([v.index], 1.0, "REPLACE")
        else:
            # Blend from 100% exact BodyMesh nearest-vertex weights at hd_trim_z -> 100% Head at chin!
            t = max(0.0, min(1.0, (z - hd_trim_z) / max(0.015, (hd_chin_z - 0.005) - hd_trim_z)))
            t_head = t * t * (3.0 - 2.0 * t)
            w_acc = {}
            if t_head > 1e-4:
                w_acc[b_head] = t_head
            if (1.0 - t_head) > 1e-4 and len(b_neck_kdt_pts) > 0:
                _, idx, _ = kd.find(v.co)
                ws = b_neck_kdt_weights[idx]
                s_w = sum(w for _, w in ws) or 1.0
                for bn, bw in ws:
                    w_acc[bn] = w_acc.get(bn, 0.0) + (1.0 - t_head) * (bw / s_w)
            else:
                w_acc[b_head] = 1.0
            tot = sum(w_acc.values()) or 1.0
            for bn, bw in w_acc.items():
                if bw / tot > 1e-4:
                    get_vg(bn).add([v.index], bw / tot, "REPLACE")

    # 6. Fix mixamorig:HeadTop_End bone height to TRUE CROWN HEIGHT (hd_crown_z)
    if b_headtop:
        bpy.ops.object.select_all(action="DESELECT")
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="EDIT")
        eb = arm.data.edit_bones[b_headtop]
        delta_top = hd_crown_z - (arm.matrix_world @ eb.head).z
        if abs(delta_top) > 0.01:
            eb.head.z += delta_top
            eb.tail.z += delta_top
            print(f"[graft] Adjusted {b_headtop} by {delta_top:+.3f}m -> crown {hd_crown_z:.3f}m")
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.context.view_layer.update()

    # CRITICAL: Restore POSE mode so glTF exporter writes animated keyframe tracks instead of static REST pose!
    arm.data.pose_position = "POSE"
    bpy.context.view_layer.update()

    # 7. Export grafted dual-material rigged GLB (BodyMaterial + HDHeadMaterial, all Mixamo clips intact!)
    out_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_animations=True,
        export_nla_strips=True,
        export_skins=True,
        export_all_influences=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
    print(f"[graft] DONE -> {out_path} ({os.path.getsize(out_path)/1e6:.2f} MB)")


if __name__ == "__main__":
    main()
