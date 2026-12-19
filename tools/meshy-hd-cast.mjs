#!/usr/bin/env node
// HOLESHOT Photoreal HD Character Pipeline (Meshy 7.1 Dual-Pass Body + Ultra-HD Head + Seamless Blender Graft)
// Usage:
//   Single: node tools/meshy-hd-cast.mjs --id camille --body <sheet.jpg> --head <head.jpg> --gender female [--keep-body-hair]
//   Batch : node tools/meshy-hd-cast.mjs --batch <manifest.json> [--concurrency 4]
// Resumable: caches Meshy task IDs & downloaded GLBs in CACHE_DIR so retries spend 0 duplicate credits!

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const API_KEY = process.env.MESHY_API_KEY;
if (!API_KEY) {
  console.error("Missing MESHY_API_KEY in environment.");
  process.exit(1);
}

const ROOT = process.cwd();
const CACHE_ROOT =
  process.env.HD_CAST_CACHE ||
  "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d/scratch/meshy_hd_cache";
fs.mkdirSync(CACHE_ROOT, { recursive: true });

const BASE = "https://api.meshy.ai";

async function api(method, endpoint, body) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(BASE + endpoint, {
      method,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const txt = await res.text();
    let json;
    try {
      json = JSON.parse(txt);
    } catch {
      json = { raw: txt };
    }
    if (res.ok) return json;
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const waitMs = 4000 * (attempt + 1);
      console.warn(`[meshy] ${res.status} on ${endpoint}, retrying in ${waitMs}ms...`);
      await new Promise(r => setTimeout(r, waitMs));
      continue;
    }
    throw new Error(`Meshy ${method} ${endpoint} -> ${res.status}: ${txt.slice(0, 400)}`);
  }
}

async function poll(endpoint, label, intervalMs = 5000, maxWaitMs = 960000) {
  const t0 = Date.now();
  let lastPct = -1;
  while (Date.now() - t0 < maxWaitMs) {
    const task = await api("GET", endpoint);
    const st = task.status;
    const pct = task.progress ?? 0;
    if (pct !== lastPct || st !== "IN_PROGRESS") {
      console.log(`  [${label}] ${st} (${pct}%)`);
      lastPct = pct;
    }
    if (st === "SUCCEEDED") return task;
    if (st === "FAILED" || st === "CANCELED" || st === "EXPIRED") {
      throw new Error(`Meshy ${label} ${st}: ${JSON.stringify(task.task_error || task).slice(0, 400)}`);
    }
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new Error(`Meshy ${label} timed out`);
}

function sliceSheetToDataUrls(sheetPath, maxViews = 4) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hs-slice-"));
  const py = `
import sys, os
from PIL import Image

src = Image.open(sys.argv[1]).convert("RGB")
out_dir = sys.argv[2]
max_v = int(sys.argv[3])
w, h = src.size

# Detect 4-across, 3-across, or single image cleanly
ratio = w / max(1, h)
if max_v == 4 and w == 6336 and h == 2688:
    boxes = [(0,0,1669,2688), (1652,0,1652+1492,2688), (3182,0,3182+1476,2688), (4728,0,4728+1608,2688)]
elif max_v >= 4 and ratio >= 1.75:
    qw = w // 4
    boxes = [(i*qw, 0, (i+1)*qw, h) for i in range(4)]
elif max_v == 3 and ratio >= 1.45:
    tw = w // 3
    boxes = [(i*tw, 0, (i+1)*tw, h) for i in range(3)]
elif ratio >= 1.55 and max_v >= 2:
    tw = w // 2
    boxes = [(i*tw, 0, (i+1)*tw, h) for i in range(2)]
else:
    boxes = [(0, 0, w, h)]

# Sample border background color safely
bg = src.getpixel((min(8, w-1), min(h//2, h-1)))
for i, b in enumerate(boxes):
    x0, y0, x1, y1 = b
    pad_x = max(2, int((x1 - x0) * 0.015))
    crop = src.crop((x0 + pad_x, y0, x1 - pad_x, y1))
    # Auto-erase isolated header text in the top 6.5% band (only if a clean gap separates it from the head)
    cw, ch = crop.size
    pix = crop.load()
    gap_y = None
    for yy in range(int(ch * 0.03), int(ch * 0.08)):
        row_diff = sum(1 for xx in range(0, cw, 4) if abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 45)
        if row_diff == 0:
            gap_y = yy
            break
    if gap_y is not None:
        # Check if there is non-bg content above gap_y (header text)
        has_hdr = any(
            abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 60
            for yy in range(2, gap_y) for xx in range(0, cw, 4)
        )
        if has_hdr:
            for yy in range(0, gap_y):
                for xx in range(cw):
                    pix[xx, yy] = bg
    # Also auto-erase isolated footer text in bottom 5.5% band (if clean gap separates it from shoes)
    gap_bot = None
    for yy in range(int(ch * 0.96), int(ch * 0.90), -1):
        row_diff = sum(1 for xx in range(0, cw, 4) if abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 45)
        if row_diff == 0:
            gap_bot = yy
            break
    if gap_bot is not None:
        has_ftr = any(
            abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 60
            for yy in range(gap_bot, ch - 2) for xx in range(0, cw, 4)
        )
        if has_ftr:
            for yy in range(gap_bot, ch):
                for xx in range(cw):
                    pix[xx, yy] = bg
    side = max(cw, ch)
    sq = Image.new("RGB", (side, side), bg)
    sq.paste(crop, ((side - cw)//2, (side - ch)//2))
    sq = sq.resize((1024, 1024), Image.LANCZOS)
    sq.save(os.path.join(out_dir, f"view_{i}.jpg"), "JPEG", quality=93, optimize=True)
print(len(boxes))
`;
  const count = Number(execFileSync("python3", ["-c", py, path.resolve(sheetPath), tmp, String(maxViews)]).toString().trim());
  const urls = [];
  for (let i = 0; i < count; i++) {
    const b64 = fs.readFileSync(path.join(tmp, `view_${i}.jpg`)).toString("base64");
    urls.push(`data:image/jpeg;base64,${b64}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return urls;
}

async function downloadFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

async function buildBody(charId, bodySheet, isMale, charCache, state, bodyViews = 4) {
  const bodyGlb = path.join(charCache, "body_rigged.glb");
  if (fs.existsSync(bodyGlb) && fs.statSync(bodyGlb).size > 200_000) {
    console.log(`[${charId}] Reusing cached rigged body GLB`);
    return bodyGlb;
  }

  const heightMeters = isMale ? 1.8 : 1.72;
  // Female: Walking Woman (1), Run 2 (14), All Night Dance (64)
  // Male:   Casual Walk (30), Run 2 (14), All Night Dance (64)
  const actionIds = isMale ? [30, 14, 64] : [1, 14, 64];

  if (!state.bodyGenTaskId) {
    const imageUrls = sliceSheetToDataUrls(bodySheet, bodyViews);
    const endpoint = imageUrls.length > 1 ? "/openapi/v1/multi-image-to-3d" : "/openapi/v1/image-to-3d";
    const payload = {
      ...(imageUrls.length > 1 ? { image_urls: imageUrls } : { image_url: imageUrls[0] }),
      ai_model: "meshy-7.1",
      geometry_resolution: "2k",
      should_texture: true,
      texture_model: "meshy-7",
      enable_pbr: true,
      texture_resolution: "4k",
      pose_mode: "a-pose",
      should_remesh: true,
      target_polycount: 35000,
      topology: "triangle",
      image_enhancement: false,
      target_formats: ["glb"],
    };
    const created = await api("POST", endpoint, payload);
    state.bodyGenEndpoint = endpoint;
    state.bodyGenTaskId = created.result;
    fs.writeFileSync(path.join(charCache, "state.json"), JSON.stringify(state, null, 2));
    console.log(`[${charId}] Submitted Body (${imageUrls.length} views) -> ${state.bodyGenTaskId}`);
  }
  await poll(`${state.bodyGenEndpoint}/${state.bodyGenTaskId}`, `${charId}:body-3d`, 6000);

  if (!state.rigTaskId) {
    const rigCreated = await api("POST", "/openapi/v1/rigging", {
      input_task_id: state.bodyGenTaskId,
      animation_type: "biped",
      skeleton_template: "mixamo",
      height_meters: heightMeters,
    });
    state.rigTaskId = rigCreated.result;
    fs.writeFileSync(path.join(charCache, "state.json"), JSON.stringify(state, null, 2));
    console.log(`[${charId}] Submitted Mixamo Rig -> ${state.rigTaskId}`);
  }
  const rigTask = await poll(`/openapi/v1/rigging/${state.rigTaskId}`, `${charId}:rig`, 4000);

  if (!state.animTaskId) {
    const animCreated = await api("POST", "/openapi/v1/animations", {
      rig_task_id: state.rigTaskId,
      action_ids: actionIds,
    });
    state.animTaskId = animCreated.result;
    fs.writeFileSync(path.join(charCache, "state.json"), JSON.stringify(state, null, 2));
    console.log(`[${charId}] Submitted Animations ${JSON.stringify(actionIds)} -> ${state.animTaskId}`);
  }
  const animTask = await poll(`/openapi/v1/animations/${state.animTaskId}`, `${charId}:anim`, 4000);

  const finalUrl = animTask.result?.animation_glb_url || rigTask.result?.rigged_character_glb_url;
  if (!finalUrl) throw new Error(`[${charId}] No animated body GLB URL returned`);
  await downloadFile(finalUrl, bodyGlb);
  console.log(`[${charId}] Body GLB saved (${(fs.statSync(bodyGlb).size / 1e6).toFixed(2)} MB)`);
  return bodyGlb;
}

async function buildHead(charId, headSheet, charCache, state, headViews = 3) {
  const headGlb = path.join(charCache, "head_hd.glb");
  if (fs.existsSync(headGlb) && fs.statSync(headGlb).size > 150_000) {
    console.log(`[${charId}] Reusing cached HD head GLB`);
    return headGlb;
  }

  if (!state.headGenTaskId) {
    const imageUrls = sliceSheetToDataUrls(headSheet, headViews);
    const endpoint = imageUrls.length > 1 ? "/openapi/v1/multi-image-to-3d" : "/openapi/v1/image-to-3d";
    const payload = {
      ...(imageUrls.length > 1 ? { image_urls: imageUrls } : { image_url: imageUrls[0] }),
      ai_model: "meshy-7.1",
      geometry_resolution: "2k",
      should_texture: true,
      texture_model: "meshy-7",
      enable_pbr: true,
      texture_resolution: "4k",
      should_remesh: true,
      target_polycount: 30000,
      topology: "triangle",
      image_enhancement: false,
      target_formats: ["glb"],
    };
    const created = await api("POST", endpoint, payload);
    state.headGenEndpoint = endpoint;
    state.headGenTaskId = created.result;
    fs.writeFileSync(path.join(charCache, "state.json"), JSON.stringify(state, null, 2));
    console.log(`[${charId}] Submitted HD Head (${imageUrls.length} views) -> ${state.headGenTaskId}`);
  }
  const headTask = await poll(`${state.headGenEndpoint}/${state.headGenTaskId}`, `${charId}:head-3d`, 6000);
  const url = headTask.model_urls?.glb;
  if (!url) throw new Error(`[${charId}] No HD head GLB URL returned`);
  await downloadFile(url, headGlb);
  console.log(`[${charId}] HD Head GLB saved (${(fs.statSync(headGlb).size / 1e6).toFixed(2)} MB)`);
  return headGlb;
}

let localQueue = Promise.resolve();
function runLocalLocked(fn) {
  const next = localQueue.then(fn, fn);
  localQueue = next.catch(() => {});
  return next;
}

const MESHY_ONLY = process.argv.includes("--meshy-only");
const GRAFT_ONLY = process.argv.includes("--graft-only");

async function processCharacter(spec) {
  const { id: charId, cacheKey, body: bodySheet, head: headSheet, gender = "female", keepBodyHair = false, bodyViews = 4, headViews = 3 } = spec;
  const isMale = /^m/i.test(gender);
  const charCache = path.join(CACHE_ROOT, cacheKey || charId);
  fs.mkdirSync(charCache, { recursive: true });
  const stateFile = path.join(charCache, "state.json");
  const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : { charId, gender, keepBodyHair };

  console.log(`\n========== [${charId}] START (${gender}, keepBodyHair=${keepBodyHair}, bodyViews=${bodyViews}, headViews=${headViews}, cache=${cacheKey || charId}) ==========`);
  const bodyGlb = path.join(charCache, "body_rigged.glb");
  const headGlb = path.join(charCache, "head_hd.glb");

  if (!GRAFT_ONLY) {
    // Run Meshy 7.1 Body (+Rig+Anim) AND Dedicated Ultra-HD Head IN PARALLEL in the cloud!
    await Promise.all([
      buildBody(charId, bodySheet, isMale, charCache, state, bodyViews),
      buildHead(charId, headSheet, charCache, state, headViews),
    ]);
    if (MESHY_ONLY) {
      console.log(`========== [${charId}] MESHY CLOUD READY (${charCache}) ==========\n`);
      return;
    }
  }

  // Serialize local Blender + gltf-transform so parallel cloud batches never spike VM RAM!
  await runLocalLocked(async () => {
    const graftedGlb = path.join(charCache, "grafted.glb");
    const graftArgs = [
      "--background",
      "--python",
      path.join(ROOT, "tools", "graft-hd-head.py"),
      "--",
      "--body",
      bodyGlb,
      "--head",
      headGlb,
      "--output",
      graftedGlb,
    ];
    if (keepBodyHair) graftArgs.push("--keep-body-hair");
    console.log(`[${charId}] Running Blender seamless HD head graft...`);
    execFileSync("blender", graftArgs, { stdio: "inherit" });

    console.log(`[${charId}] Importing into models/people/${charId}/...`);
    execFileSync("node", [path.join(ROOT, "tools", "import-tripo.mjs"), graftedGlb, charId, gender], {
      stdio: "inherit",
      cwd: ROOT,
    });
    console.log(`========== [${charId}] COMPLETE -> models/people/${charId}/ ==========\n`);
  });
}

// CLI argument parsing
const args = process.argv.slice(2);
const getArg = k => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : null;
};

const batchPath = getArg("--batch");
if (batchPath) {
  const specs = JSON.parse(fs.readFileSync(path.resolve(batchPath), "utf8"));
  const concurrency = Math.max(1, Number(getArg("--concurrency") || 4));
  let nextIdx = 0;
  const failures = [];
  async function worker() {
    while (nextIdx < specs.length) {
      const spec = specs[nextIdx++];
      try {
        await processCharacter(spec);
      } catch (e) {
        console.error(`[${spec.id}] FAILED:`, e.message);
        failures.push({ id: spec.id, error: e.message });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, specs.length) }, () => worker()));
  const bal = await api("GET", "/openapi/v1/balance").catch(() => null);
  console.log("Batch complete! Remaining Meshy credits:", bal?.balance ?? "n/a");
  if (failures.length) {
    console.error("Failures:", JSON.stringify(failures, null, 2));
    process.exit(1);
  }
} else {
  const id = getArg("--id");
  const body = getArg("--body");
  const head = getArg("--head");
  const gender = getArg("--gender") || "female";
  const keepBodyHair = args.includes("--keep-body-hair");
  if (!id || !body || !head) {
    console.error("Usage: node tools/meshy-hd-cast.mjs --id <id> --body <sheet.jpg> --head <head.jpg> --gender <male|female> [--keep-body-hair]");
    process.exit(1);
  }
  await processCharacter({ id, body, head, gender, keepBodyHair });
  const bal = await api("GET", "/openapi/v1/balance").catch(() => null);
  console.log("Remaining Meshy credits:", bal?.balance ?? "n/a");
}
