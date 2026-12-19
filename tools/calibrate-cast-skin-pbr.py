#!/usr/bin/env python3
"""
Fast C-speed PBR metallicRoughness texture calibration across all 42 HOLESHOT 3D cast models.
Eliminates candle-wax / plastic shine on human skin & swimwear while preserving metallic glint
on genuine gold/silver chains, hoops, and buckles, and fills black UV gutters with matte neutral.
"""
import json
import os
import shutil
import time
from PIL import Image, ImageMath, ImageStat

REPO = "/home/antigravity/dustinjude/holeshot"
LOD_BASE = os.path.join(REPO, "models/people-lod")
BACKUP_BASE = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d/scratch/pbr_backup"


def clamp(v, lo, hi):
    return lo if v < lo else (hi if v > hi else v)


LUT_AO = [255 if v <= 10 else max(180, v) for v in range(256)]
LUT_HEAD_R = [int(round((0.78 + 0.12 * clamp((v / 255.0 - 0.12) / 0.76, 0.0, 1.0)) * 255)) for v in range(256)]
LUT_SKIN_R = [int(round((0.78 + 0.12 * clamp((v / 255.0 - 0.18) / 0.72, 0.0, 1.0)) * 255)) for v in range(256)]
LUT_CLOTH_R = [int(round((0.66 + 0.26 * clamp((v / 255.0 - 0.16) / 0.76, 0.0, 1.0)) * 255)) for v in range(256)]
LUT_METAL_R = [int(round(clamp(v / 255.0, 0.32, 0.52) * 255)) for v in range(256)]
LUT_METAL_M = [int(round(clamp(v / 255.0, 0.68, 0.88) * 255)) for v in range(256)]
LUT_HEAD_METAL_MASK = [255 if v > 184 else 0 for v in range(256)]
LUT_BODY_METAL_MASK = [255 if v > 158 else 0 for v in range(256)]


def backup_once(src_path, cid, fname):
    dst_dir = os.path.join(BACKUP_BASE, cid)
    os.makedirs(dst_dir, exist_ok=True)
    dst = os.path.join(dst_dir, fname)
    if not os.path.exists(dst):
        shutil.copy2(src_path, dst)
    return dst


def calibrate_mr_texture(mr_path, albedo_path, is_head, cid):
    fname = os.path.basename(mr_path)
    orig_mr_path = backup_once(mr_path, cid, fname)
    mr_img = Image.open(orig_mr_path).convert("RGB")
    w, h = mr_img.size
    ao, g, b = mr_img.split()

    zero = Image.new("L", (w, h), 0)
    full = Image.new("L", (w, h), 255)
    matte_gutter = Image.new("L", (w, h), 214)

    gutter_mask = ImageMath.lambda_eval(
        lambda d: d["convert"](((d["a"] + d["g"] + d["b"]) <= 6) * 255, "L"),
        a=ao, g=g, b=b,
    )
    new_ao = ao.point(LUT_AO)

    if is_head:
        metal_mask = b.point(LUT_HEAD_METAL_MASK)
        base_r = g.point(LUT_HEAD_R)
        metal_r = g.point(LUT_METAL_R)
        metal_m = b.point(LUT_METAL_M)
        new_r = Image.composite(metal_r, base_r, metal_mask)
        new_m = Image.composite(metal_m, zero, metal_mask)
    else:
        if albedo_path and os.path.exists(albedo_path):
            alb = Image.open(albedo_path).convert("RGB")
            if alb.size != (w, h):
                alb = alb.resize((w, h), Image.Resampling.BILINEAR)
            ar, ag, ab = alb.split()
            skin_mask = ImageMath.lambda_eval(
                lambda d: d["convert"](
                    (
                        (d["max"](d["r"], d["max"](d["g"], d["b"])) >= 30)
                        & (d["max"](d["r"], d["max"](d["g"], d["b"])) <= 250)
                        & ((d["max"](d["r"], d["max"](d["g"], d["b"])) - d["min"](d["r"], d["min"](d["g"], d["b"]))) * 100 >= d["max"](d["r"], d["max"](d["g"], d["b"])) * 9)
                        & ((d["max"](d["r"], d["max"](d["g"], d["b"])) - d["min"](d["r"], d["min"](d["g"], d["b"]))) * 100 <= d["max"](d["r"], d["max"](d["g"], d["b"])) * 72)
                        & (d["r"] * 100 > d["b"] * 105)
                        & (d["r"] * 100 >= d["g"] * 95)
                        & (d["g"] * 100 >= d["b"] * 86)
                    ) * 255,
                    "L",
                ),
                r=ar, g=ag, b=ab,
            )
        else:
            skin_mask = zero

        raw_metal = b.point(LUT_BODY_METAL_MASK)
        metal_mask = ImageMath.lambda_eval(
            lambda d: d["convert"](((d["m"] > 0) & (d["s"] == 0)) * 255, "L"),
            m=raw_metal, s=skin_mask,
        )
        cloth_r = g.point(LUT_CLOTH_R)
        skin_r = g.point(LUT_SKIN_R)
        metal_r = g.point(LUT_METAL_R)
        metal_m = b.point(LUT_METAL_M)

        non_metal_r = Image.composite(skin_r, cloth_r, skin_mask)
        new_r = Image.composite(metal_r, non_metal_r, metal_mask)
        new_m = Image.composite(metal_m, zero, metal_mask)

    final_ao = Image.composite(full, new_ao, gutter_mask)
    final_r = Image.composite(matte_gutter, new_r, gutter_mask)
    final_m = Image.composite(zero, new_m, gutter_mask)

    out = Image.merge("RGB", (final_ao, final_r, final_m))
    out.save(mr_path, "JPEG", quality=92, subsampling=0)
    return ImageStat.Stat(final_r).mean[0] / 255.0


def main():
    t0 = time.time()
    done = set()
    summary = []
    for cid in sorted(os.listdir(LOD_BASE)):
        p = os.path.join(LOD_BASE, cid, "25k", "model.json")
        if not os.path.exists(p):
            continue
        g = json.load(open(p))
        imgs = g.get("images", [])
        texs = g.get("textures", [])
        row = []
        for m in g.get("materials", []):
            mname = m.get("name", "")
            is_head = "head" in mname.lower()
            pbr = m.get("pbrMetallicRoughness", {})
            mr = pbr.get("metallicRoughnessTexture")
            bc = pbr.get("baseColorTexture")
            if mr is None:
                continue
            mr_uri = imgs[texs[mr["index"]]["source"]]["uri"]
            mr_abs = os.path.normpath(os.path.join(os.path.dirname(p), mr_uri))
            alb_abs = None
            if bc is not None:
                bc_uri = imgs[texs[bc["index"]]["source"]]["uri"]
                alb_abs = os.path.normpath(os.path.join(os.path.dirname(p), bc_uri))
            if mr_abs in done or not os.path.exists(mr_abs):
                continue
            done.add(mr_abs)
            avg_r = calibrate_mr_texture(mr_abs, alb_abs, is_head, cid)
            row.append(f"{'HEAD' if is_head else 'BODY'}({os.path.basename(mr_abs)})->avgR={avg_r:.2f}")
        if row:
            summary.append(f"{cid:12s} | " + " | ".join(row))
    print(f"Calibrated {len(done)} PBR maps across {len(summary)} characters in {time.time()-t0:.1f}s:")
    for line in summary[:12]:
        print(" ", line)
    print(f"  ... ({len(summary)} total)")


if __name__ == "__main__":
    main()
