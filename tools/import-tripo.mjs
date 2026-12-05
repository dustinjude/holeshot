// Ultra 2K PBR Character Importer for Tripo / Mixamo / CGTrader (.glb or .zip)
// Usage: node tools/import-tripo.mjs <path-to.glb-or.zip> <character-id>
// Example: node tools/import-tripo.mjs ~/Downloads/nico.zip nico
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const [inputPath, charId] = process.argv.slice(2);
if (!inputPath || !charId || !/^[a-z0-9-]+$/.test(charId)) {
  console.error("Usage: node tools/import-tripo.mjs <file.glb|file.zip> <char-id>");
  process.exit(1);
}

const root = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hs-ultra-import-"));
let glbPath = path.resolve(inputPath);

if (glbPath.toLowerCase().endsWith(".zip") || execFileSync("file", [glbPath]).toString().includes("Zip archive")) {
  const unz = path.join(tmp, "unzipped");
  fs.mkdirSync(unz, { recursive: true });
  execFileSync("unzip", ["-o", glbPath, "-d", unz], { stdio: "inherit" });
  const found = fs.readdirSync(unz).find(f => f.toLowerCase().endsWith(".glb"));
  if (!found) throw new Error("No .glb found inside zip!");
  glbPath = path.join(unz, found);
}

// Inspect triangle count and rig state
const rawBuf = fs.readFileSync(glbPath);
const jl = rawBuf.readUInt32LE(12);
const headerJson = JSON.parse(rawBuf.subarray(20, 20 + jl).toString());
const rawTris = (headerJson.meshes || [])
  .flatMap(m => m.primitives)
  .reduce((a, p) => a + (p.indices != null ? headerJson.accessors[p.indices].count : headerJson.accessors[p.attributes.POSITION].count) / 3, 0);
const hasRig = (headerJson.skins || []).length > 0;
console.log(`Source ${charId}: ${Math.round(rawTris).toLocaleString()} tris | rigged: ${hasRig ? "YES" : "NO"} | clips: ${(headerJson.animations || []).length}`);

const gt = (...a) => execFileSync("npx", ["-y", "@gltf-transform/cli@4.1.1", ...a], { stdio: "inherit" });
let cur = glbPath;

// Auto-rig static ComfyUI meshes locally via Blender headless when available (keeps Walking/Running/Strut animations!)
const maleIds = new Set(["nico", "mateo", "rory", "yoyi", "teo", "ari", "boyd", "hap", "vos", "rafael", "kiko", "hero", "hero-casual", "hero-club", "hero-race", "hero-m2"]);
const genderArg = process.argv[4];
const isMale = genderArg ? /^m/i.test(genderArg) : maleIds.has(charId);
const donorFile = path.join(root, "tools", "rig-templates", isMale ? "male-mixamo.gltf" : "female-mixamo.gltf");
const autorigPy = path.join(root, "tools", "autorig-comfyui.py");
let didAutoRig = false;
if (!hasRig && fs.existsSync(autorigPy) && fs.existsSync(donorFile)) {
  try {
    execFileSync("which", ["blender"], { stdio: "ignore" });
    const riggedOut = path.join(tmp, "autorigged.glb");
    console.log(`Auto-rigging static ${charId} (${isMale ? "male" : "female"}) via Blender + ${path.basename(donorFile)}...`);
    execFileSync("blender", [
      "--background", "--python", autorigPy, "--",
      "--input", cur, "--donor", donorFile, "--output", riggedOut, "--target-faces", "55000"
    ], { stdio: "inherit" });
    cur = riggedOut;
    didAutoRig = true;
  } catch (e) {
    console.warn("Local Blender auto-rig skipped:", e.message);
  }
}

// Simplify ultra-heavy static meshes cleanly to ~45k-50k game-ready tris (never crush pre-rigged Ultra-HD faces!)
if (!didAutoRig && !hasRig && rawTris > 85000) {
  const ratio = Math.max(0.12, Math.min(0.65, 45000 / rawTris)).toFixed(3);
  const s1 = path.join(tmp, "s1.glb");
  gt("simplify", cur, s1, "--ratio", ratio, "--error", "0.0005");
  cur = s1;
}

const s2 = path.join(tmp, "s2.glb");
gt("resize", cur, s2, "--width", "2048", "--height", "2048");
const s3 = path.join(tmp, "s3.glb");
gt("quantize", s2, s3);

const outDir = path.join(tmp, "out");
fs.mkdirSync(outDir, { recursive: true });
gt("copy", s3, path.join(outDir, "model.gltf"));

const g = JSON.parse(fs.readFileSync(path.join(outDir, "model.gltf"), "utf8"));
for (const b of g.buffers) {
  b.uri = "data:application/octet-stream;base64," + fs.readFileSync(path.join(outDir, b.uri)).toString("base64");
}

const dest = path.join(root, "models", "people", charId);
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

// Identify occlusionTexture (ORM) image indices so we can gently lift overly dark baked eye-socket AO
const occImgIndices = new Set();
for (const mat of (g.materials || [])) {
  const oi = mat?.occlusionTexture?.index;
  if (oi != null && g.textures?.[oi]?.source != null) {
    occImgIndices.add(g.textures[oi].source);
  }
}

// Convert PNG textures to crisp 90% progressive 2K JPEGs (keeps BaseColor, Normal & Metallic/Roughness sharp at ~3.5MB total)
(g.images || []).forEach((im, k) => {
  const srcImg = path.join(outDir, im.uri);
  const dstJpg = path.join(dest, `tex${k}.jpg`);
  const liftAo = occImgIndices.has(k);
  const py = liftAo
    ? `from PIL import Image; im = Image.open(${JSON.stringify(srcImg)}).convert("RGB"); r, g, b = im.split(); r = r.point(lambda x: int(105 + x * 150 / 255)); Image.merge("RGB", (r, g, b)).save(${JSON.stringify(dstJpg)}, "JPEG", quality=90, optimize=True)`
    : `from PIL import Image; Image.open(${JSON.stringify(srcImg)}).convert("RGB").save(${JSON.stringify(dstJpg)}, "JPEG", quality=90, optimize=True)`;
  execFileSync("python3", ["-c", py]);
  im.uri = `tex${k}.jpg`;
  im.mimeType = "image/jpeg";
});

fs.writeFileSync(path.join(dest, "model.json"), JSON.stringify(g));
fs.rmSync(tmp, { recursive: true, force: true });

const finalTris = g.meshes
  .flatMap(m => m.primitives)
  .reduce((a, p) => a + (p.indices != null ? g.accessors[p.indices].count : g.accessors[p.attributes.POSITION].count) / 3, 0);
const totalBytes = fs.readdirSync(dest).reduce((a, f) => a + fs.statSync(path.join(dest, f)).size, 0);
console.log(`READY -> models/people/${charId}/ : ${Math.round(finalTris).toLocaleString()} tris | ${(totalBytes / 1048576).toFixed(2)} MB | rigged: ${hasRig || didAutoRig}`);
