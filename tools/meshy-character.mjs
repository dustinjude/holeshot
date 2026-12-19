#!/usr/bin/env node
// HOLESHOT Meshy 7.1 Automated Character Generator + Native Mixamo Rigger + Animator
// Usage: node tools/meshy-character.mjs <char-id> <4view-sheet.jpg> [female|male]
// Requires MESHY_API_KEY env var.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const [charId, sheetPath, genderArg] = process.argv.slice(2);
if (!charId || !sheetPath) {
  console.error("Usage: node tools/meshy-character.mjs <char-id> <4view-sheet.jpg> [female|male]");
  process.exit(1);
}

const API_KEY = process.env.MESHY_API_KEY;
if (!API_KEY) {
  console.error("Missing MESHY_API_KEY in environment.");
  process.exit(1);
}

const maleIds = new Set([
  "nico", "mateo", "rory", "yoyi", "teo", "ari", "boyd", "hap",
  "vos", "rafael", "kiko", "hero", "hero-casual", "hero-club", "hero-race", "hero-m2"
]);
const isMale = genderArg ? /^m/i.test(genderArg) : maleIds.has(charId);
const heightMeters = isMale ? 1.80 : 1.72;
// Female: Walking Woman (1), Run 2 (14), All Night Dance (64)
// Male:   Casual Walk (30), Run 2 (14), All Night Dance (64)
const actionIds = isMale ? [30, 14, 64] : [1, 14, 64];

const BASE = "https://api.meshy.ai";

async function api(method, endpoint, body) {
  const res = await fetch(BASE + endpoint, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const txt = await res.text();
  let json;
  try { json = JSON.parse(txt); } catch { json = { raw: txt }; }
  if (!res.ok) {
    throw new Error(`Meshy ${method} ${endpoint} -> ${res.status}: ${txt.slice(0, 400)}`);
  }
  return json;
}

async function poll(endpoint, label, intervalMs = 5000, maxWaitMs = 900000) {
  const t0 = Date.now();
  let lastPct = -1;
  while (Date.now() - t0 < maxWaitMs) {
    const task = await api("GET", endpoint);
    const st = task.status;
    const pct = task.progress ?? 0;
    if (pct !== lastPct || st !== "IN_PROGRESS") {
      console.log(`[meshy:${charId}] ${label}: ${st} (${pct}%)`);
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

// 1. Slice 4-view turnaround sheet (6336x2688 or 4-across sheet) into 4 clean square-padded 1024x1024 JPEGs (Front first!)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `hs-meshy-${charId}-`));
const slicePy = `
import sys, os
from PIL import Image

src = Image.open(sys.argv[1]).convert("RGB")
out_dir = sys.argv[2]
w, h = src.size

# Standard 6336x2688 ComfyUI 4-view sheet boxes (Front, Left, Back, Right)
if w == 6336 and h == 2688:
    boxes = [(0,0,1669,2688), (1652,0,1652+1492,2688), (3182,0,3182+1476,2688), (4728,0,4728+1608,2688)]
elif w > h * 1.8:
    qw = w // 4
    boxes = [(i*qw, 0, (i+1)*qw, h) for i in range(4)]
else:
    boxes = [(0, 0, w, h)]

bg = src.getpixel((10, 10))
for i, b in enumerate(boxes):
    crop = src.crop(b)
    cw, ch = crop.size
    side = max(cw, ch)
    sq = Image.new("RGB", (side, side), bg)
    sq.paste(crop, ((side - cw)//2, (side - ch)//2))
    sq = sq.resize((1024, 1024), Image.LANCZOS)
    sq.save(os.path.join(out_dir, f"view_{i}.jpg"), "JPEG", quality=92, optimize=True)
print(len(boxes))
`;

const viewCount = Number(execFileSync("python3", ["-c", slicePy, path.resolve(sheetPath), tmp]).toString().trim());
const imageUrls = [];
for (let i = 0; i < viewCount; i++) {
  const b64 = fs.readFileSync(path.join(tmp, `view_${i}.jpg`)).toString("base64");
  imageUrls.push(`data:image/jpeg;base64,${b64}`);
}
console.log(`[meshy:${charId}] Prepared ${imageUrls.length} square 1024x1024 views (${isMale ? "male" : "female"})`);

// 2. Create Meshy 7.1 Multi-Image to 3D (or Image to 3D if single view)
const genEndpoint = imageUrls.length > 1 ? "/openapi/v1/multi-image-to-3d" : "/openapi/v1/image-to-3d";
const genPayload = {
  ...(imageUrls.length > 1 ? { image_urls: imageUrls } : { image_url: imageUrls[0] }),
  ai_model: "meshy-7.1",
  geometry_resolution: "2k",
  should_texture: true,
  texture_model: "meshy-7",
  enable_pbr: true,
  texture_resolution: "4k",
  pose_mode: "a-pose",
  should_remesh: true,
  target_polycount: 50000,
  topology: "triangle",
  image_enhancement: false,
  target_formats: ["glb"]
};

const created = await api("POST", genEndpoint, genPayload);
const genTaskId = created.result;
console.log(`[meshy:${charId}] Submitted ${genEndpoint} -> task ${genTaskId}`);
const genTask = await poll(`${genEndpoint}/${genTaskId}`, "3D generation", 6000);
console.log(`[meshy:${charId}] 3D mesh ready! Thumbnail: ${genTask.thumbnail_url || "n/a"}`);

// Save raw unrigged GLB backup just in case
const rawGlbUrl = genTask.model_urls?.glb;
if (!rawGlbUrl) throw new Error("No GLB URL returned from 3D generation!");

// 3. Rig natively on Meshy with Mixamo skeleton!
console.log(`[meshy:${charId}] Submitting native Mixamo rigging (height=${heightMeters}m)...`);
const rigCreated = await api("POST", "/openapi/v1/rigging", {
  input_task_id: genTaskId,
  animation_type: "biped",
  skeleton_template: "mixamo",
  height_meters: heightMeters
});
const rigTaskId = rigCreated.result;
console.log(`[meshy:${charId}] Rigging task ${rigTaskId}`);
const rigTask = await poll(`/openapi/v1/rigging/${rigTaskId}`, "Mixamo rigging", 4000);

// 4. Apply merged Walking + Running + Dance animation clips in ONE GLB!
console.log(`[meshy:${charId}] Applying animation pack ${JSON.stringify(actionIds)}...`);
const animCreated = await api("POST", "/openapi/v1/animations", {
  rig_task_id: rigTaskId,
  action_ids: actionIds
});
const animTaskId = animCreated.result;
console.log(`[meshy:${charId}] Animation task ${animTaskId}`);
const animTask = await poll(`/openapi/v1/animations/${animTaskId}`, "Animations", 4000);

const finalGlbUrl = animTask.result?.animation_glb_url || rigTask.result?.rigged_character_glb_url;
if (!finalGlbUrl) throw new Error("No animated GLB URL returned!");

const outGlb = `/tmp/meshy_${charId}_rigged.glb`;
console.log(`[meshy:${charId}] Downloading merged animated GLB -> ${outGlb}...`);
const glbRes = await fetch(finalGlbUrl);
if (!glbRes.ok) throw new Error(`Download failed: ${glbRes.status}`);
fs.writeFileSync(outGlb, Buffer.from(await glbRes.arrayBuffer()));
console.log(`[meshy:${charId}] Downloaded ${(fs.statSync(outGlb).size / 1e6).toFixed(2)} MB -> ${outGlb}`);

// Also save metadata for debugging / reuse
fs.writeFileSync(`/tmp/meshy_${charId}_meta.json`, JSON.stringify({
  charId, isMale, genTaskId, rigTaskId, animTaskId,
  thumbnail: genTask.thumbnail_url,
  rawGlbUrl,
  riggedGlbUrl: rigTask.result?.rigged_character_glb_url,
  animatedGlbUrl: finalGlbUrl
}, null, 2));

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`[meshy:${charId}] COMPLETE! Ready to preview & import: ${outGlb}`);
