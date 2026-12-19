#!/usr/bin/env node
// HOLESHOT Tripo3D Ultra-8K Static Prop Pipeline (v3.1-20260211, geometry_quality=detailed, texture_quality=extreme)
// Usage:
//   node tools/tripo-prop.mjs --id floating-cabana --image /path/to/ref.jpg --dest models/sandbar/floating-cabana [--faces 24000] [--tex-size 1024] [--scale-w 5.0]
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
  process.env.TRIPO_PROP_CACHE ||
  "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d/scratch/tripo_prop_cache";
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
      await new Promise(r => setTimeout(r, 4000 * (attempt + 1)));
      continue;
    }
    throw new Error(`Tripo ${method} ${endpoint} -> HTTP ${res.status}: ${txt.slice(0, 400)}`);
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

async function pollTask(taskId, label) {
  const t0 = Date.now();
  let lastPct = -1;
  while (Date.now() - t0 < 600000) {
    const res = await apiJson("GET", `/task/${taskId}`);
    const d = res.data || {};
    const pct = d.progress ?? 0;
    if (pct !== lastPct || d.status !== "running") {
      console.log(`  [${label}] ${d.status} (${pct}%)`);
      lastPct = pct;
    }
    if (d.status === "success") return d;
    if (["failed", "cancelled", "banned", "expired"].includes(d.status)) {
      throw new Error(`Tripo ${label} ${d.status}: ${JSON.stringify(d).slice(0, 400)}`);
    }
    await new Promise(r => setTimeout(r, 3500));
  }
  throw new Error(`Tripo ${label} timed out`);
}

const args = process.argv.slice(2);
const getArg = (k, def = null) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : def;
};

const propId = getArg("--id");
const imgPath = getArg("--image");
const destDir = getArg("--dest", `models/sandbar/${propId}`);
const faceLimit = Number(getArg("--faces", "24000"));
const texSize = Number(getArg("--tex-size", "1024"));
const modelVersion = getArg("--model", "v3.1-20260211");
const texQuality = getArg("--tex", "extreme");

if (!propId || !imgPath) {
  console.error("Usage: node tools/tripo-prop.mjs --id <id> --image <ref.jpg> [--dest models/sandbar/<id>] [--faces 24000] [--tex-size 1024]");
  process.exit(1);
}

const propCache = path.join(CACHE_ROOT, propId);
fs.mkdirSync(propCache, { recursive: true });
const stateFile = path.join(propCache, "state.json");
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : { propId };
const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));

console.log(`\n=== [TRIPO PROP ${propId}] model=${modelVersion} tex=${texQuality} faces=${faceLimit} ===`);

if (!state.taskId) {
  const tok = await uploadImage(path.resolve(imgPath));
  const payload = {
    type: "image_to_model",
    model_version: modelVersion,
    file: { type: "jpg", file_token: tok },
    texture: true,
    pbr: true,
    texture_quality: texQuality,
    geometry_quality: "detailed",
    face_limit: faceLimit,
    texture_alignment: "original_image",
    auto_size: true,
  };
  let created;
  try {
    created = await apiJson("POST", "/task", payload);
  } catch (e) {
    console.warn(`[${propId}] extreme fallback -> detailed:`, e.message.slice(0, 140));
    payload.texture_quality = "detailed";
    created = await apiJson("POST", "/task", payload);
  }
  state.taskId = created.data.task_id;
  saveState();
  console.log(`[${propId}] Submitted -> ${state.taskId}`);
}

const rawGlb = path.join(propCache, "tripo_raw.glb");
if (!fs.existsSync(rawGlb)) {
  const task = await pollTask(state.taskId, propId);
  const url = task.output?.pbr_model || task.output?.model || task.output?.base_model;
  if (!url) throw new Error(`No output model URL for ${propId}`);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download failed ${r.status}`);
  fs.writeFileSync(rawGlb, Buffer.from(await r.arrayBuffer()));
  console.log(`[${propId}] Downloaded raw GLB (${(fs.statSync(rawGlb).size / 1e6).toFixed(2)} MB)`);
}

// Convert to game-ready quantized GLTF + progressive JPEGs in destDir (centered XZ, base at y=0)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `hs-prop-${propId}-`));
const gt = (...a) => execFileSync("npx", ["-y", "@gltf-transform/cli@4.1.1", ...a], { stdio: "inherit" });

const s1 = path.join(tmp, "s1.glb");
gt("resize", rawGlb, s1, "--width", String(texSize), "--height", String(texSize));
const s2 = path.join(tmp, "s2.glb");
gt("center", s1, s2, "--pivot", "below");
const s3 = path.join(tmp, "s3.glb");
gt("quantize", s2, s3);

const outTmp = path.join(tmp, "out");
fs.mkdirSync(outTmp, { recursive: true });
gt("copy", s3, path.join(outTmp, "model.gltf"));

const g = JSON.parse(fs.readFileSync(path.join(outTmp, "model.gltf"), "utf8"));
for (const b of g.buffers || []) {
  b.uri = "data:application/octet-stream;base64," + fs.readFileSync(path.join(outTmp, b.uri)).toString("base64");
}

const absDest = path.resolve(destDir);
fs.rmSync(absDest, { recursive: true, force: true });
fs.mkdirSync(absDest, { recursive: true });

(g.images || []).forEach((im, k) => {
  const srcImg = path.join(outTmp, im.uri);
  const dstJpg = path.join(absDest, `tex${k}.jpg`);
  execFileSync("python3", [
    "-c",
    `from PIL import Image; Image.open(${JSON.stringify(srcImg)}).convert("RGB").save(${JSON.stringify(dstJpg)}, "JPEG", quality=88, optimize=True)`,
  ]);
  im.uri = `tex${k}.jpg`;
  im.mimeType = "image/jpeg";
});

fs.writeFileSync(path.join(absDest, "model.json"), JSON.stringify(g));
fs.rmSync(tmp, { recursive: true, force: true });

const tris = (g.meshes || [])
  .flatMap(m => m.primitives)
  .reduce((a, p) => a + (p.indices != null ? g.accessors[p.indices].count : g.accessors[p.attributes.POSITION].count) / 3, 0);
const bytes = fs.readdirSync(absDest).reduce((a, f) => a + fs.statSync(path.join(absDest, f)).size, 0);
console.log(`READY -> ${destDir}/ : ${Math.round(tris).toLocaleString()} tris | ${(bytes / 1048576).toFixed(2)} MB`);
