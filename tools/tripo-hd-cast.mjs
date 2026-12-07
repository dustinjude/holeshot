#!/usr/bin/env node
// HOLESHOT Tripo3D Ultra-HD Character Pipeline (Tripo H3.5 / H3.1 Multiview + Extreme 8K PBR + Mixamo Auto-Rig & Retarget)
// Usage:
//   node tools/tripo-hd-cast.mjs --id paloma_tripo --body <4view_sheet.jpg> [--model v3.5-20261108] [--tex extreme] [--faces 55000] [--rig-v3]
// Resumable: caches Tripo task IDs & downloaded GLBs in CACHE_DIR so retries spend 0 duplicate credits!

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const API_KEY = process.env.TRIPO_API_KEY;
if (!API_KEY) {
  console.error("Missing TRIPO_API_KEY in environment.");
  process.exit(1);
}

const CACHE_ROOT =
  process.env.TRIPO_CAST_CACHE ||
  "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d/scratch/tripo_hd_cache";
fs.mkdirSync(CACHE_ROOT, { recursive: true });

const BASE = "https://api.tripo3d.ai/v2/openapi";

async function apiJson(method, endpoint, body) {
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
    try { json = JSON.parse(txt); } catch { json = { raw: txt }; }
    if (res.ok && (json.code === 0 || json.code === undefined)) return json;
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const waitMs = 4000 * (attempt + 1);
      console.warn(`[tripo] ${res.status} on ${endpoint}, retrying in ${waitMs}ms...`);
      await new Promise(r => setTimeout(r, waitMs));
      continue;
    }
    throw new Error(`Tripo ${method} ${endpoint} -> HTTP ${res.status}: ${txt.slice(0, 500)}`);
  }
}

async function uploadImage(filePath) {
  const bytes = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase() === ".png" ? "png" : "jpeg";
  const fd = new FormData();
  fd.append("file", new Blob([bytes], { type: `image/${ext}` }), path.basename(filePath));
  const res = await fetch(BASE + "/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${API_KEY}` },
    body: fd,
  });
  const txt = await res.text();
  let json;
  try { json = JSON.parse(txt); } catch { json = { raw: txt }; }
  if (!res.ok || json.code !== 0) {
    throw new Error(`Tripo upload failed (${res.status}): ${txt.slice(0, 400)}`);
  }
  return json.data.image_token || json.data.file_token;
}

async function pollTask(taskId, label, intervalMs = 4000, maxWaitMs = 900000) {
  const t0 = Date.now();
  let lastPct = -1;
  while (Date.now() - t0 < maxWaitMs) {
    const res = await apiJson("GET", `/task/${taskId}`);
    const d = res.data || {};
    const st = d.status;
    const pct = d.progress ?? 0;
    if (pct !== lastPct || st !== "running") {
      console.log(`  [${label}] ${st} (${pct}%)`);
      lastPct = pct;
    }
    if (st === "success") return d;
    if (st === "failed" || st === "cancelled" || st === "banned" || st === "expired") {
      throw new Error(`Tripo ${label} ${st}: ${JSON.stringify(d).slice(0, 500)}`);
    }
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new Error(`Tripo ${label} timed out`);
}

function sliceSheetToFiles(sheetPath, outDir, views = 4) {
  fs.mkdirSync(outDir, { recursive: true });
  const py = `
import sys, os
from PIL import Image
src = Image.open(sys.argv[1]).convert("RGB")
out_dir = sys.argv[2]
n = int(sys.argv[3])
w, h = src.size
bg = src.getpixel((min(8, w-1), min(h//2, h-1)))
pw = w // n
for i in range(n):
    x0, x1 = i * pw, (i + 1) * pw
    pad_x = max(2, int((x1 - x0) * 0.015))
    crop = src.crop((x0 + pad_x, 0, x1 - pad_x, h))
    cw, ch = crop.size
    pix = crop.load()
    gap_y = None
    for yy in range(int(ch * 0.03), int(ch * 0.08)):
        row_diff = sum(1 for xx in range(0, cw, 4) if abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 45)
        if row_diff == 0:
            gap_y = yy
            break
    if gap_y is not None:
        has_hdr = any(abs(pix[xx, yy][0]-bg[0])+abs(pix[xx, yy][1]-bg[1])+abs(pix[xx, yy][2]-bg[2]) > 60 for yy in range(2, gap_y) for xx in range(0, cw, 4))
        if has_hdr:
            for yy in range(0, gap_y):
                for xx in range(cw):
                    pix[xx, yy] = bg
    side = max(cw, ch)
    sq = Image.new("RGB", (side, side), bg)
    sq.paste(crop, ((side - cw)//2, (side - ch)//2))
    sq = sq.resize((1536, 1536), Image.LANCZOS)
    sq.save(os.path.join(out_dir, f"view_{i}.jpg"), "JPEG", quality=95, optimize=True)
print(n)
`;
  const count = Number(execFileSync("python3", ["-c", py, path.resolve(sheetPath), outDir, String(views)]).toString().trim());
  return Array.from({ length: count }, (_, i) => path.join(outDir, `view_${i}.jpg`));
}

async function downloadFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

const args = process.argv.slice(2);
const getArg = (k, def = null) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : def;
};

const charId = getArg("--id");
const bodySheet = getArg("--body");
const views = Number(getArg("--views", "4"));
const modelVersion = getArg("--model", "v3.1-20260211");
const texQuality = getArg("--tex", "extreme");
const geoQuality = getArg("--geo", "detailed");
const faceLimit = Number(getArg("--faces", "55000"));
const mode = getArg("--mode", "single"); // "single" (zero back-face artifacts) | "multiview"
const importId = getArg("--import");
const gender = getArg("--gender", "f");
const skipRig = args.includes("--no-rig");
const rigModel = args.includes("--rig-v3") ? "v3.0-20260909" : "v1.0-20240301";

if (!charId || !bodySheet) {
  console.error("Usage: node tools/tripo-hd-cast.mjs --id <id> --body <sheet.jpg> [--mode single|multiview] [--model v3.1-20260211] [--tex extreme] [--faces 55000] [--import <charId> --gender f|m]");
  process.exit(1);
}

const charCache = path.join(CACHE_ROOT, charId);
fs.mkdirSync(charCache, { recursive: true });
const stateFile = path.join(charCache, "state.json");
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : { charId, modelVersion, mode };
const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));

console.log(`\n========== [TRIPO ${charId}] mode=${mode} model=${modelVersion} geo=${geoQuality} tex=${texQuality} faces=${faceLimit} ==========`);

// 1. Slice & upload views
if (!state.genTaskId) {
  const viewFiles = sliceSheetToFiles(bodySheet, path.join(charCache, "views"), views);
  let payload;
  if (mode === "single") {
    const frontTok = await uploadImage(viewFiles[0]);
    console.log(`[${charId}] Uploaded crisp front view token`);
    payload = {
      type: "image_to_model",
      model_version: modelVersion,
      file: { type: "jpg", file_token: frontTok },
      texture: true,
      pbr: true,
      texture_quality: texQuality,
      geometry_quality: geoQuality,
      face_limit: faceLimit,
      texture_alignment: "original_image",
      auto_size: true,
    };
  } else {
    const tokens = [];
    for (const vf of viewFiles) {
      const tok = await uploadImage(vf);
      tokens.push(tok);
    }
    console.log(`[${charId}] Uploaded ${tokens.length} view tokens`);
    // Swap panels 1 and 3 if needed: our sheet is [front, facing-right(character-left), back, facing-left(character-right)]
    const ordered = tokens.length === 4 ? [tokens[0], tokens[3], tokens[2], tokens[1]] : tokens;
    const filesArr = ordered.map(tok => ({ type: "jpg", file_token: tok }));
    while (filesArr.length < 4) filesArr.push({});
    payload = {
      type: "multiview_to_model",
      model_version: modelVersion,
      files: filesArr,
      texture: true,
      pbr: true,
      texture_quality: texQuality,
      geometry_quality: geoQuality,
      face_limit: faceLimit,
      texture_alignment: "original_image",
      auto_size: true,
    };
  }
  let created;
  const attempts = [
    { model_version: modelVersion, texture_quality: texQuality, upscale: modelVersion === "v3.5-20261108" ? true : undefined },
    { model_version: "v3.1-20260211", texture_quality: texQuality },
    { model_version: "v3.1-20260211", texture_quality: "detailed" },
    { model_version: "v3.0-20250812", texture_quality: "detailed" },
  ];
  let lastErr;
  for (const att of attempts) {
    const p = { ...payload, model_version: att.model_version, texture_quality: att.texture_quality };
    if (att.upscale) p.upscale = true; else delete p.upscale;
    try {
      created = await apiJson("POST", "/task", p);
      payload.model_version = p.model_version;
      payload.texture_quality = p.texture_quality;
      break;
    } catch (e) {
      lastErr = e;
      console.warn(`[${charId}] Attempt (${att.model_version}, tex=${att.texture_quality}) rejected: ${e.message.slice(0, 180)}`);
    }
  }
  if (!created) throw lastErr;
  state.genTaskId = created.data.task_id;
  state.usedModel = payload.model_version;
  state.usedTex = payload.texture_quality;
  saveState();
  console.log(`[${charId}] Submitted ${payload.type} (${state.usedModel}, tex=${state.usedTex}) -> ${state.genTaskId}`);
}

const genTask = await pollTask(state.genTaskId, `${charId}:gen`);
const rawUrl = genTask.output?.pbr_model || genTask.output?.model || genTask.output?.base_model;
const rawGlb = path.join(charCache, "tripo_raw.glb");
if (rawUrl && !fs.existsSync(rawGlb)) {
  await downloadFile(rawUrl, rawGlb);
  console.log(`[${charId}] Raw Tripo GLB saved (${(fs.statSync(rawGlb).size / 1e6).toFixed(2)} MB) | credits=${genTask.consumed_credit ?? "n/a"}`);
}
if (genTask.output?.rendered_image) {
  await downloadFile(genTask.output.rendered_image, path.join(charCache, "tripo_preview.webp")).catch(() => {});
}

if (!skipRig) {
  if (!state.rigTaskId) {
    const rigPayload = {
      type: "animate_rig",
      original_model_task_id: state.genTaskId,
      model_version: rigModel,
      rig_type: "biped",
      spec: "mixamo",
      out_format: "glb",
    };
    const rigCreated = await apiJson("POST", "/task", rigPayload);
    state.rigTaskId = rigCreated.data.task_id;
    saveState();
    console.log(`[${charId}] Submitted Auto-Rig (${rigModel}, mixamo) -> ${state.rigTaskId}`);
  }
  const rigTask = await pollTask(state.rigTaskId, `${charId}:rig`);
  const rigUrl = rigTask.output?.model;
  const rigGlb = path.join(charCache, "tripo_rigged.glb");
  if (rigUrl && !fs.existsSync(rigGlb)) {
    await downloadFile(rigUrl, rigGlb);
    console.log(`[${charId}] Rigged GLB saved (${(fs.statSync(rigGlb).size / 1e6).toFixed(2)} MB)`);
  }

  if (!state.animTaskId) {
    const anims = rigModel === "v3.0-20260909"
      ? ["preset:walk", "preset:run", "preset:idle"]
      : ["preset:biped:walk", "preset:biped:run", "preset:biped:dance_01"];
    const animCreated = await apiJson("POST", "/task", {
      type: "animate_retarget",
      original_model_task_id: state.rigTaskId,
      animations: anims,
      out_format: "glb",
      animate_in_place: true,
    });
    state.animTaskId = animCreated.data.task_id;
    saveState();
    console.log(`[${charId}] Submitted Retarget ${JSON.stringify(anims)} -> ${state.animTaskId}`);
  }
  const animTask = await pollTask(state.animTaskId, `${charId}:anim`);
  const animUrl = animTask.output?.model;
  const animGlb = path.join(charCache, "tripo_animated.glb");
  if (animUrl) {
    await downloadFile(animUrl, animGlb);
    console.log(`[${charId}] Animated GLB saved (${(fs.statSync(animGlb).size / 1e6).toFixed(2)} MB)`);
  }

  if (importId && fs.existsSync(animGlb)) {
    const { NodeIO } = await import("@gltf-transform/core");
    const readyGlb = path.join(charCache, "tripo_ready.glb");
    const doc = await new NodeIO().read(animGlb);
    const root = doc.getRoot();
    const arm = root.listScenes()[0]?.listChildren()[0];
    if (arm) {
      arm.setRotation([0, -Math.SQRT1_2, 0, Math.SQRT1_2]); // Align Tripo +X forward -> +Z game forward
      arm.setTranslation([0, 0, 0]);
    }
    for (const a of root.listAnimations()) {
      const ch = a.listChannels().find(c => /hips/i.test(c.getTargetNode()?.getName() || "") && c.getTargetPath() === "translation");
      if (!ch) continue;
      const acc = ch.getSampler().getOutput();
      const arr = new Float32Array(acc.getArray());
      const n = arr.length / 3;
      let sx = 0, sy = 0;
      for (let i = 0; i < n; i++) { sx += arr[i * 3]; sy += arr[i * 3 + 1]; }
      const mx = sx / n, my = sy / n;
      for (let i = 0; i < n; i++) { arr[i * 3] -= mx; arr[i * 3 + 1] -= my; }
      acc.setArray(arr);
    }
    await new NodeIO().write(readyGlb, doc);
    execFileSync("node", ["tools/import-tripo.mjs", readyGlb, importId, gender], { stdio: "inherit" });
    execFileSync("node", ["tools/next/lod.mjs", importId], { stdio: "inherit" });
  }
}

const bal = await apiJson("GET", "/user/balance").catch(() => null);
console.log(`[TRIPO ${charId}] DONE! Remaining Tripo credits:`, bal?.data?.balance ?? "n/a");
