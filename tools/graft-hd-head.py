#!/usr/bin/env python3
"""
HOLESHOT Ultra-HD Head Grafter v2 (Blender 4.0+ Headless — Seamless Neck Edition)
---------------------------------------------------------------------------------
Grafts a dedicated 30k-tri / 4K-PBR Meshy 7.1 Ultra-HD Head onto a rigged
Meshy 7.1 Mixamo Body (~35k tris) -> ~60-65k total tris while:
1. Preserving ALL Mixamo skeleton bones & animations (Walking, Running, Dance).
2. Dynamically choosing a collar-safe mid-neck cut height (works on open necks,
   shirts, blazers, vests, and beards).
3. Supporting both long shoulder-draping hair (--keep-body-hair) and clean full
   head replacement (default for short hair / ponytails / men).
4. Transferring EXACT custom normals from intact BodyMesh onto the lower 2.4cm
   neck skirt of HDHeadMesh via Blender DATA_TRANSFER (eliminates dark collar seam!).
5. Automatically matching HD head neck skin-tone & exposure to the body neck
   albedo texture (eliminates skin color step at the neck!).
6. Copying exact BodyMesh neck bone weights and smoothly blending to 100% Head
   above the jaw, plus anchoring mixamorig:HeadTop_End to true crown height.
"""

import argparse
import math
import os
import statistics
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
    p.add_argument("--keep-body-hair", action="store_true", default=False, help="Keep body long flowing hair behind ears/back")
    p.add_argument("--no-skin-match", action="store_true", default=False, help="Disable automatic neck skin-tone matching")
    p.add_argument("--neck-offset", type=float, default=0.0, help="Optional vertical meters offset for mid-neck cut height")
    p.add_argument("--scale-mult", type=float, default=1.0, help="Optional multiplier on computed HD head scale")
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
    Detect chin_z, nose_z, nose_y, crown_z, and narrowest neck_z / neck_center
    on a front-facing (-Y front, +Z up) head or bust mesh.
    """
    zmin = min(v.z for v in verts)
    zmax = max(v.z for v in verts)
    h = max(0.05, zmax - zmin)

    slices = []
    for k in range(48):
        z = zmin + h * (0.20 + 0.78 * k / 47.0)
        sl = [v for v in verts if abs(v.z - z) < h * 0.018]
        if len(sl) < 10:
            continue
        min_x = min(v.x for v in sl)
        max_x = max(v.x for v in sl)
        min_y = min(v.y for v in sl)
        max_y = max(v.y for v in sl)
        slices.append((z, max_x - min_x, min_y, max_y, 0.5 * (min_x + max_x)))

    upper = [s for s in slices if s[0] > zmin + h * 0.48 and s[0] < zmax - h * 0.14]
    if not upper:
        upper = slices
    nose_s = min(upper, key=lambda s: s[2])
    nose_z, nose_y = nose_s[0], nose_s[2]
    cn = max(0.05, zmax - nose_z)

    # Anatomically, the narrowest neck sits ~0.60x..1.20x crown-to-nose below the nose tip
    # (prevents wide bare bust shoulders or long hanging hair from pulling chin_z down onto the chest!)
    below_nose = [s for s in slices if nose_z - cn * 1.25 <= s[0] <= nose_z - cn * 0.48]
    if not below_nose:
        below_nose = [s for s in slices if s[0] < nose_z - h * 0.08]
    neck_s = min(below_nose, key=lambda s: s[1]) if below_nose else slices[0]
    neck_z = neck_s[0]
    neck_w = neck_s[1]

    low_neck_cands = [s for s in slices if s[0] <= neck_z and s[0] >= neck_z - cn * 0.25]
    neck_front_y = max(s[2] for s in low_neck_cands) if low_neck_cands else neck_s[2]
    chin_z = neck_z + cn * 0.18
    for s in slices:
        if s[0] > neck_z - cn * 0.10 and s[0] < nose_z - cn * 0.25 and s[2] < neck_front_y - neck_w * 0.22:
            chin_z = s[0]
            break
    # Strict anatomical clamp: nose-to-chin cannot exceed 0.85x crown-to-nose or be less than 0.38x
    chin_z = max(nose_z - cn * 0.85, min(nose_z - cn * 0.38, chin_z))

    neck_slice_verts = [
        v for v in verts
        if abs(v.z - (chin_z - h * 0.07)) < h * 0.025 and abs(v.x) < max(0.05, neck_w * 0.6)
    ]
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


def get_base_color_image(mesh_obj):
    for mat in mesh_obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            if node.type == "BSDF_PRINCIPLED":
                bc = node.inputs.get("Base Color")
                if bc and bc.is_linked:
                    src = bc.links[0].from_node
                    if src.type == "TEX_IMAGE" and src.image:
                        return src.image
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                return node.image
    return None


def sample_front_neck_rgb(mesh_obj, img, z_lo, z_hi, cx, cy, max_dx=0.055):
    """Sample median RGB from front-neck vertices via active UV layer."""
    uv_layer = mesh_obj.data.uv_layers.active
    if not uv_layer or not img:
        return None
    w, h = img.size[0], img.size[1]
    if w < 16 or h < 16:
        return None
    px = img.pixels[:]
    mw = mesh_obj.matrix_world
    rs, gs, bs = [], [], []
    verts = mesh_obj.data.vertices
    uv_data = uv_layer.data
    for poly in mesh_obj.data.polygons:
        for li in poly.loop_indices:
            v = verts[mesh_obj.data.loops[li].vertex_index]
            p = mw @ v.co
            if z_lo <= p.z <= z_hi and abs(p.x - cx) < max_dx and p.y < cy - 0.004:
                uv = uv_data[li].uv
                u = uv.x % 1.0
                vv = uv.y % 1.0
                ix = min(w - 1, max(0, int(u * (w - 1))))
                iy = min(h - 1, max(0, int(vv * (h - 1))))
                idx = (iy * w + ix) * 4
                r, g, b = px[idx], px[idx + 1], px[idx + 2]
                # Skip very dark hair/shadow or collar fabric outliers
                if r > 0.10 and g > 0.06 and b > 0.04 and (r >= b * 0.92):
                    rs.append(r)
                    gs.append(g)
                    bs.append(b)
    if len(rs) < 25:
        return None
    return (statistics.median(rs), statistics.median(gs), statistics.median(bs))


def match_head_skin_to_body(body_mesh, head_mesh, z_seam, cx, cy):
    """Gently match HDHeadMaterial base color exposure & warmth to BodyMaterial neck."""
    try:
        b_img = get_base_color_image(body_mesh)
        h_img = get_base_color_image(head_mesh)
        if not b_img or not h_img:
            return
        b_rgb = sample_front_neck_rgb(body_mesh, b_img, z_seam - 0.022, z_seam + 0.004, cx, cy)
        h_rgb = sample_front_neck_rgb(head_mesh, h_img, z_seam + 0.001, z_seam + 0.024, cx, cy)
        if not b_rgb or not h_rgb:
            print("[graft] Skin match skipped (insufficient clean neck samples)")
            return
        gains = []
        for bc, hc in zip(b_rgb, h_rgb):
            raw = bc / max(0.05, hc)
            # Blend 75% toward exact match, conservatively clamped so hair/eyes never shift harshly
            g = 1.0 + (raw - 1.0) * 0.78
            gains.append(max(0.82, min(1.22, g)))
        if all(abs(g - 1.0) < 0.015 for g in gains):
            print(f"[graft] Skin tone already matched (body={[round(x,3) for x in b_rgb]}, head={[round(x,3) for x in h_rgb]})")
            return
        import numpy as np
        gr, gg, gb = gains
        arr = np.empty(len(h_img.pixels), dtype=np.float32)
        h_img.pixels.foreach_get(arr)
        rgba = arr.reshape((-1, 4))
        r, g, b = rgba[:, 0], rgba[:, 1], rgba[:, 2]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        skin_w = np.clip((lum - 0.08) / 0.18, 0.0, 1.0)
        skin_w = np.where(r < b * 0.90, skin_w * 0.35, skin_w)
        rgba[:, 0] = np.clip(r * (1.0 + (gr - 1.0) * skin_w), 0.0, 1.0)
        rgba[:, 1] = np.clip(g * (1.0 + (gg - 1.0) * skin_w), 0.0, 1.0)
        rgba[:, 2] = np.clip(b * (1.0 + (gb - 1.0) * skin_w), 0.0, 1.0)
        h_img.pixels.foreach_set(arr)
        h_img.update()
        h_img.pack()
        print(
            f"[graft] Matched HD head skin tone to body neck: gains=({gr:.3f},{gg:.3f},{gb:.3f}) "
            f"body={[round(x,3) for x in b_rgb]} head={[round(x,3) for x in h_rgb]}"
        )
    except Exception as e:
        print(f"[graft] Skin match warning (non-fatal): {e}")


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

    b_neck = find_bone(arm, "Neck")
    b_head = find_bone(arm, "Head")
    b_headtop = find_bone(arm, "HeadTop_End")
    mw_a = arm.matrix_world
    neck_h = mw_a @ arm.data.bones[b_neck].head_local
    head_h = mw_a @ arm.data.bones[b_head].head_local

    # Measure body head & neck landmarks in REST world space
    b_verts = [body_mesh.matrix_world @ v.co for v in body_mesh.data.vertices]
    b_crown_z = max(v.z for v in b_verts)
    b_head_region = [v for v in b_verts if v.z > neck_h.z - 0.03 and abs(v.x - neck_h.x) < 0.15]
    nose_cands = [v for v in b_head_region if v.z > head_h.z + 0.015 and v.z < b_crown_z - 0.045]
    b_nose_v = min(nose_cands or b_head_region, key=lambda v: v.y)

    b_neck_sl = [v for v in b_head_region if abs(v.z - (neck_h.z + 0.03)) < 0.016 and abs(v.x - neck_h.x) < 0.06]
    b_neck_front_y = min(v.y for v in b_neck_sl) if b_neck_sl else (b_nose_v.y + 0.08)
    b_chin_z = head_h.z + 0.01
    for step in range(32):
        zt = neck_h.z + 0.035 + step * 0.005
        sl = [v for v in b_head_region if abs(v.z - zt) < 0.008 and abs(v.x - neck_h.x) < 0.055]
        if sl and min(v.y for v in sl) < b_neck_front_y - 0.025:
            b_chin_z = zt
            break

    # Dynamic collar-safe mid-neck cut height (smooth mid-neck cylinder cleanly above open collars/vests, below chin/beard)
    neck_span = max(0.060, b_chin_z - neck_h.z)
    neck_cut_z = max(neck_h.z + max(0.036, min(0.062, neck_span * 0.52)), b_chin_z - 0.044) + args.neck_offset

    b_neck_ring = [
        v for v in b_verts
        if abs(v.z - neck_cut_z) < 0.014 and abs(v.x - neck_h.x) < 0.068 and v.y < b_neck_front_y + 0.12
    ]
    b_neck_cx = 0.5 * (min(v.x for v in b_neck_ring) + max(v.x for v in b_neck_ring)) if b_neck_ring else neck_h.x
    b_neck_cy = 0.5 * (min(v.y for v in b_neck_ring) + max(v.y for v in b_neck_ring)) if b_neck_ring else (b_neck_front_y + 0.05)
    b_head_h = max(0.19, b_crown_z - b_chin_z)

    print(
        f"[graft] Body landmarks: crown_z={b_crown_z:.3f} chin_z={b_chin_z:.3f} head_h={b_head_h:.3f} "
        f"nose=({b_nose_v.x:+.3f},{b_nose_v.y:+.3f},{b_nose_v.z:.3f}) neck_cut_z={neck_cut_z:.3f} "
        f"neck_c=({b_neck_cx:+.3f},{b_neck_cy:+.3f}) keep_hair={args.keep_body_hair}"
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

    for mat in head_mesh.data.materials:
        if mat:
            mat.name = "HDHeadMaterial"
    for mat in body_mesh.data.materials:
        if mat:
            mat.name = "BodyMaterial"

    h_verts = [head_mesh.matrix_world @ v.co for v in head_mesh.data.vertices]
    hl = analyze_head_landmarks(h_verts)
    h_head_h = max(0.18, hl["crown_z"] - hl["chin_z"])

    # Match HD head scale & position precisely to body head
    sc = (b_head_h / h_head_h) * (0.985 if args.keep_body_hair else 1.00) * args.scale_mult
    dx = b_neck_cx - hl["neck_cx"] * sc
    dz = (b_crown_z - 0.002) - hl["crown_z"] * sc
    dy = (b_nose_v.y + 0.003) - hl["nose_y"] * sc

    for v in head_mesh.data.vertices:
        v.co.x = v.co.x * sc + dx
        v.co.y = v.co.y * sc + dy
        v.co.z = v.co.z * sc + dz
    head_mesh.data.update()

    hd_chin_z = hl["chin_z"] * sc + dz
    hd_crown_z = hl["crown_z"] * sc + dz
    hd_nose_y = hl["nose_y"] * sc + dy
    hd_neck_cy = hl["neck_cy"] * sc + dy
    print(
        f"[graft] Aligned HD Head: scale={sc:.4f} chin_z={hd_chin_z:.3f} crown_z={hd_crown_z:.3f} "
        f"nose_y={hd_nose_y:+.3f} neck_cy={hd_neck_cy:+.3f}"
    )

    # 3. Laser-straight bisect_plane trim of HD Head at mid-neck
    hd_trim_z = neck_cut_z + 0.005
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

    # Build KDTree of intact BodyMesh neck/head vertices & bone weights BEFORE trimming BodyMesh
    b_vgn = {g.index: g.name for g in body_mesh.vertex_groups}
    b_neck_kdt_pts = []
    b_neck_kdt_weights = []
    mw_b0 = body_mesh.matrix_world
    for v in body_mesh.data.vertices:
        p = mw_b0 @ v.co
        if (hd_trim_z - 0.035) <= p.z <= (hd_chin_z + 0.030) and abs(p.x - b_neck_cx) < 0.080 and p.y < b_neck_cy + 0.075:
            ws = [(b_vgn[g.group], g.weight) for g in v.groups if g.weight > 1e-4]
            if ws:
                b_neck_kdt_pts.append(p)
                b_neck_kdt_weights.append(ws)
    kd = mathutils.kdtree.KDTree(len(b_neck_kdt_pts))
    for i, p in enumerate(b_neck_kdt_pts):
        kd.insert(p, i)
    kd.balance()

    # Snap bottom 2.4cm skirt of HD head flush onto intact body neck cylinder (strict 6mm slice avoids shirt collars/traps!)
    body_neck_pts = [p for p in b_neck_kdt_pts if abs(p.z - hd_trim_z) < 0.006]
    if len(body_neck_pts) < 24:
        body_neck_pts = [p for p in b_neck_kdt_pts if abs(p.z - hd_trim_z) < 0.012]
    if body_neck_pts:
        bins = 48
        bin_r = [[] for _ in range(bins)]
        all_r = []
        for p in body_neck_pts:
            ang = math.atan2(p.y - b_neck_cy, p.x - b_neck_cx)
            bi = int(((ang + math.pi) / (2.0 * math.pi)) * bins) % bins
            r_pt = math.hypot(p.x - b_neck_cx, p.y - b_neck_cy)
            bin_r[bi].append(r_pt)
            all_r.append(r_pt)
        med_r = statistics.median(all_r) if all_r else 0.055
        # Use median per angular bin and clamp to 1.14x overall neck median so shirt collars/traps never cause cobra flare!
        raw_r = [min(statistics.median(b), med_r * 1.14) if b else med_r for b in bin_r]
        target_r = [
            0.25 * raw_r[(i - 1) % bins] + 0.50 * raw_r[i] + 0.25 * raw_r[(i + 1) % bins]
            for i in range(bins)
        ]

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
                    # Clamp max outward pull (+6mm) so HD neck keeps crisp anatomical cylinder contour
                    r_tgt = min(target_r[bi] + 0.0003, r_cur + 0.006)
                    r_new = r_cur * (1.0 - t_smooth) + r_tgt * t_smooth
                    scale_r = r_new / r_cur
                    v.co.x = b_neck_cx + rx * scale_r
                    v.co.y = b_neck_cy + ry * scale_r
        head_mesh.data.update()

    # 3b. SEAMLESS C1 NECK NORMALS via Blender DATA_TRANSFER (while BodyMesh neck is still intact!)
    try:
        if hasattr(head_mesh.data, "use_auto_smooth"):
            head_mesh.data.use_auto_smooth = True
        if hasattr(body_mesh.data, "use_auto_smooth"):
            body_mesh.data.use_auto_smooth = True
        for poly in head_mesh.data.polygons:
            poly.use_smooth = True
        for poly in body_mesh.data.polygons:
            poly.use_smooth = True

        vg_nb = head_mesh.vertex_groups.new(name="NeckNormalBlend")
        nb_count = 0
        for v in head_mesh.data.vertices:
            if v.co.z < hd_trim_z + 0.030:
                t = max(0.0, min(1.0, 1.0 - (v.co.z - hd_trim_z) / 0.030))
                w_nb = t * t * (3.0 - 2.0 * t)
                if w_nb > 1e-4:
                    vg_nb.add([v.index], w_nb, "REPLACE")
                    nb_count += 1

        if nb_count > 0:
            bpy.ops.object.select_all(action="DESELECT")
            head_mesh.select_set(True)
            bpy.context.view_layer.objects.active = head_mesh
            dt_mod = head_mesh.modifiers.new(name="NeckNormalTransfer", type="DATA_TRANSFER")
            dt_mod.object = body_mesh
            dt_mod.use_loop_data = True
            dt_mod.data_types_loops = {"CUSTOM_NORMAL"}
            dt_mod.loop_mapping = "POLYINTERP_NEAREST"
            dt_mod.vertex_group = vg_nb.name
            bpy.context.view_layer.update()
            bpy.ops.object.modifier_apply(modifier=dt_mod.name)
            vg_rm = head_mesh.vertex_groups.get("NeckNormalBlend")
            if vg_rm:
                head_mesh.vertex_groups.remove(vg_rm)
            print(f"[graft] Applied C1 DATA_TRANSFER custom normals across {nb_count} neck verts!")
    except Exception as e:
        print(f"[graft] DATA_TRANSFER normal blend warning (non-fatal): {e}")

    # 3c. AUTOMATIC NECK SKIN-TONE COLOR MATCH (while BodyMesh neck is still intact!)
    if not args.no_skin_match:
        match_head_skin_to_body(body_mesh, head_mesh, hd_trim_z, b_neck_cx, b_neck_cy)

    # 4. Trim old low-res head off BodyMesh with a 1.4cm tucked internal neck collar (ZERO gap, ZERO z-fighting!)
    bm_b = bmesh.new()
    bm_b.from_mesh(body_mesh.data)
    mw_b = body_mesh.matrix_world
    mw_b_inv = mw_b.inverted()
    hair_kept = 0
    trimmed_count = 0

    if not args.keep_body_hair:
        # Clean horizontal bisect 1.2cm ABOVE hd_trim_z -> solid 1.2cm internal overlap!
        cut_z = hd_trim_z + 0.012
        local_co = mw_b_inv @ mathutils.Vector((b_neck_cx, b_neck_cy, cut_z))
        local_no = (mw_b_inv.to_3x3() @ mathutils.Vector((0.0, 0.0, 1.0))).normalized()
        geom_b = list(bm_b.verts) + list(bm_b.edges) + list(bm_b.faces)
        bmesh.ops.bisect_plane(
            bm_b,
            geom=geom_b,
            dist=0.0001,
            plane_co=local_co,
            plane_no=local_no,
            clear_inner=False,
            clear_outer=True,
        )
        # Gently tuck the overlapping 1.2cm internal body collar inward by up to 2.2mm so it NEVER pokes through HD skin
        for v in bm_b.verts:
            p = mw_b @ v.co
            if p.z > hd_trim_z - 0.001 and abs(p.x - b_neck_cx) < 0.080:
                t = max(0.0, min(1.0, (p.z - (hd_trim_z - 0.001)) / 0.010))
                rx = p.x - b_neck_cx
                ry = p.y - b_neck_cy
                r = math.hypot(rx, ry)
                if r > 0.01:
                    s_in = (r - 0.0022 * t) / r
                    p_new = mathutils.Vector((b_neck_cx + rx * s_in, b_neck_cy + ry * s_in, p.z))
                    v.co = mw_b_inv @ p_new
        trimmed_count = len(body_mesh.data.vertices) - len(bm_b.verts)
    else:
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

        # NEVER delete any vertex below hd_trim_z + 0.018 so no face touching the neck seam can ever rip open!
        del_verts_b = []
        for v in bm_b.verts:
            p = mw_b @ v.co
            if p.z <= hd_trim_z + 0.018:
                # Tuck the overlapping neck cylinder (front/sides) slightly inward so it backs the seam cleanly
                if p.z > hd_trim_z - 0.001 and abs(p.x - b_neck_cx) < 0.072 and p.y < hd_neck_cy + 0.042:
                    t = max(0.0, min(1.0, (p.z - (hd_trim_z - 0.001)) / 0.010))
                    rx = p.x - b_neck_cx
                    ry = p.y - b_neck_cy
                    r = math.hypot(rx, ry)
                    if r > 0.01:
                        s_in = (r - 0.0022 * t) / r
                        p_new = mathutils.Vector((b_neck_cx + rx * s_in, b_neck_cy + ry * s_in, p.z))
                        v.co = mw_b_inv @ p_new
                continue
            if p.z > hd_crown_z - 0.035:
                del_verts_b.append(v)
                continue
            kz = int(round(p.z * 100.0))
            s = hd_z_slices.get(kz)
            in_hd_x = (s is not None and (s[0] - 0.008) <= p.x <= (s[1] + 0.008))
            # Delete all front face/jaw/side-neck verts cleanly up to behind the ear line
            if p.y < hd_neck_cy + 0.036:
                del_verts_b.append(v)
            else:
                if s is not None and p.z > hd_chin_z + 0.020 and p.y < s[3] - 0.004 and in_hd_x:
                    del_verts_b.append(v)
                else:
                    hair_kept += 1
        trimmed_count = len(del_verts_b)
        bmesh.ops.delete(bm_b, geom=del_verts_b, context="VERTS")

    bm_b.to_mesh(body_mesh.data)
    bm_b.free()
    body_mesh.data.update()
    print(f"[graft] Trimmed {trimmed_count} old body face/neck verts | preserved {hair_kept} long hair verts")

    # 5. Rig HDHeadMesh cleanly onto the existing Mixamo Armature with exact lower-neck weight continuity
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

    # 6. Fix mixamorig:HeadTop_End bone height in TRUE WORLD Z (converting via armature inverse matrix!)
    if b_headtop:
        bpy.ops.object.select_all(action="DESELECT")
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="EDIT")
        eb = arm.data.edit_bones[b_headtop]
        delta_top = hd_crown_z - (arm.matrix_world @ eb.head).z
        if abs(delta_top) > 0.01:
            delta_local = arm.matrix_world.inverted().to_3x3() @ mathutils.Vector((0.0, 0.0, delta_top))
            eb.head += delta_local
            eb.tail += delta_local
            print(f"[graft] Adjusted {b_headtop} by world_z={delta_top:+.3f}m (local={tuple(round(x,3) for x in delta_local)}) -> crown {hd_crown_z:.3f}m")
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.context.view_layer.update()

    # CRITICAL: Restore POSE mode so glTF exporter writes animated keyframe tracks!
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
